const AttendanceRecord = require('../models/AttendanceRecord');
const ClassSession = require('../models/ClassSession');
const Course = require('../models/Course');
const User = require('../models/User');
const fetch = require('node-fetch');
const jwt = require('jsonwebtoken');

// @desc    Mark attendance manually (or via verified process)
// @route   POST /api/attendance
// @access  Private
const markAttendance = async (req, res) => {
    try {
        const { studentId, classSessionId, status, timestamp } = req.body;

        // Check if already marked?
        // For now, let's allow updating or just create new
        // Ideally we should check if a record exists for this student and session

        // Find student by ID (MongoDB _id) or studentId (String)?
        // The frontend currently passes 'studentId' as the document ID (user._id).
        // Let's assume studentId is the MongoDB _id of the User.

        const existingRecord = await AttendanceRecord.findOne({
            student: studentId,
            classSession: classSessionId
        });

        if (existingRecord) {
            existingRecord.status = status || 'Present';
            existingRecord.timestamp = timestamp || Date.now();
            await existingRecord.save();
            return res.json(existingRecord);
        }

        const record = new AttendanceRecord({
            student: studentId,
            classSession: classSessionId,
            status: status || 'Present',
            timestamp: timestamp || Date.now()
        });

        const createdRecord = await record.save();
        res.status(201).json(createdRecord);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get attendance report for a course and date range
// @route   GET /api/attendance/report
// @access  Public (should be protected)
const getAttendanceReport = async (req, res) => {
    try {
        const { courseId, startDate, endDate } = req.query;

        // 1. Get class sessions for the course in range
        const query = { course: courseId };
        if (startDate || endDate) {
            query.startTime = {};
            if (startDate) query.startTime.$gte = new Date(startDate);
            if (endDate) query.startTime.$lte = new Date(endDate);
        }

        const sessions = await ClassSession.find(query);
        const sessionIds = sessions.map(s => s._id);

        // 2. Get attendance records for these sessions
        const records = await AttendanceRecord.find({
            classSession: { $in: sessionIds }
        }).populate('student', 'firstName lastName studentId')
            .populate('classSession', 'startTime');

        // 3. (Optional) We could also fetch all students to show 'Absent' ones, 
        // but for now let's return the records and let frontend or a service compile the full report.

        // But the original `handleGenerateReport` did compile it. 
        // Let's return the raw data and 'all students' so frontend can combine, 
        // or combine here. Combining here is better for MERN.

        // Fetch all students (role=student)
        // Ideally we should know which students are enrolled in the course, 
        // but the current model doesn't have enrollment. 
        // We'll assume all students in the system are candidate for the report 
        // (as per original code logic which fetched all users with role 'student').

        const students = await User.find({ role: 'student' });

        const report = [];

        // Map data for easier lookup
        const recordMap = {};
        records.forEach(r => {
            const key = `${r.student._id}-${r.classSession._id}`;
            recordMap[key] = r;
        });

        for (const student of students) {
            for (const session of sessions) {
                const key = `${student._id}-${session._id}`;
                const record = recordMap[key];

                report.push({
                    studentId: student._id,
                    studentName: `${student.firstName} ${student.lastName}`,
                    date: session.startTime,
                    status: record ? record.status : 'Absent',
                    courseId: courseId,
                    sessionId: session._id
                });
            }
        }

        res.json(report);

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get attendance records for a student
// @route   GET /api/attendance/:studentId
// @access  Public
const getAttendanceRecords = async (req, res) => {
    try {
        const { studentId } = req.params;
        const records = await AttendanceRecord.find({ student: studentId })
            .populate('classSession', 'startTime endTime topic')
            .sort({ timestamp: -1 });
        res.json(records);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get all attendance records
// @route   GET /api/attendance
// @access  Public
const getAllAttendance = async (req, res) => {
    try {
        const { studentId, classSessionId, date } = req.query;
        let query = {};

        if (studentId) {
            query.student = studentId;
        }
        if (classSessionId) {
            query.classSession = classSessionId;
        }
        if (date) {
            const start = new Date(date);
            start.setHours(0, 0, 0, 0);
            const end = new Date(date);
            end.setHours(23, 59, 59, 999);
            query.timestamp = { $gte: start, $lte: end };
        }

        const records = await AttendanceRecord.find(query)
            .populate('student', 'firstName lastName email studentId faceTemplate')
            .populate('classSession', 'startTime endTime topic')
            .sort({ timestamp: -1 });

        res.json(records);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Recognize face from image and mark attendance
// @route   POST /api/attendance/recognize
// @access  Private (Instructor)
const recognizeFace = async (req, res) => {
    try {
        const { image, classSessionId } = req.body;

        if (!image || !classSessionId) {
            return res.status(400).json({ message: 'Missing image or class session ID' });
        }

        // Fetch all students and their embeddings
        const students = await User.find({ role: 'student' }).select('_id faceTemplate');

        // Format for Python AI Service { "userId": [128-d vector] }
        const studentEmbeddings = {};
        students.forEach(student => {
            if (student.faceTemplate && student.faceTemplate.length > 0) {
                studentEmbeddings[student._id.toString()] = student.faceTemplate;
            }
        });

        // Call local Python service
        const aiResponse = await fetch('http://127.0.0.1:5000/recognize', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                image: image,
                students: studentEmbeddings
            })
        });

        const aiResult = await aiResponse.json();

        if (!aiResponse.ok || !aiResult.success) {
            return res.status(400).json({ message: aiResult.error || 'Failed to recognize face' });
        }

        if (!aiResult.isMatch || !aiResult.recognizedStudentId) {
            return res.status(404).json({ message: 'No matching student recognized' });
        }

        const studentId = aiResult.recognizedStudentId;

        // Mark Attendance since we found a match
        const existingRecord = await AttendanceRecord.findOne({
            student: studentId,
            classSession: classSessionId
        });

        let attendanceRecord;
        if (existingRecord) {
            existingRecord.status = 'Present';
            existingRecord.timestamp = Date.now();
            attendanceRecord = await existingRecord.save();
        } else {
            const record = new AttendanceRecord({
                student: studentId,
                classSession: classSessionId,
                status: 'Present',
                timestamp: Date.now()
            });
            attendanceRecord = await record.save();
        }

        // Fetch the user to return details
        const recognizedUser = await User.findById(studentId).select('firstName lastName studentId');

        res.status(200).json({
            message: 'Attendance marked successfully',
            student: recognizedUser,
            attendanceRecord,
            confidence: aiResult.distance // Lower is better in DeepFace distance
        });

    } catch (error) {
        console.error("recognizeFace Error:", error);
        res.status(500).json({ message: error.message });
    }
};

// @desc    Verify face for a single student and mark attendance
// @route   POST /api/attendance/verify
// @access  Private (Student)
const verifyFace = async (req, res) => {
    try {
        const { image, studentId, classSessionId } = req.body;

        if (!image || !studentId || !classSessionId) {
            return res.status(400).json({ message: 'Missing required parameters' });
        }

        const user = await User.findById(studentId).select('_id faceTemplate');

        if (!user || (!user.faceTemplate) || user.faceTemplate.length === 0) {
            return res.status(400).json({ message: 'Student does not have a registered face template' });
        }

        // Call local Python service
        const aiResponse = await fetch('http://127.0.0.1:5000/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                image: image,
                embedding: user.faceTemplate
            })
        });

        const aiResult = await aiResponse.json();

        if (!aiResponse.ok || !aiResult.success) {
            return res.status(400).json({ message: aiResult.error || 'Failed to verify face' });
        }

        if (!aiResult.isMatch) {
            return res.status(401).json({ message: 'Face verification failed' });
        }

        // Mark Attendance
        const existingRecord = await AttendanceRecord.findOne({
            student: studentId,
            classSession: classSessionId
        });

        let attendanceRecord;
        if (existingRecord) {
            existingRecord.status = 'Present';
            existingRecord.timestamp = Date.now();
            attendanceRecord = await existingRecord.save();
        } else {
            const record = new AttendanceRecord({
                student: studentId,
                classSession: classSessionId,
                status: 'Present',
                timestamp: Date.now()
            });
            attendanceRecord = await record.save();
        }

        res.status(200).json({
            message: 'Attendance marked successfully',
            isMatch: true,
            attendanceRecord
        });

    } catch (error) {
        console.error("verifyFace Error:", error);
        res.status(500).json({ message: error.message });
    }
};

// @desc    Generate a QR token for a class session
// @route   GET /api/attendance/session/:sessionId/qr
// @access  Private (Instructor)
const generateQrToken = async (req, res) => {
    try {
        const { sessionId } = req.params;
        const session = await ClassSession.findById(sessionId);
        
        if (!session) {
            return res.status(404).json({ message: 'Session not found' });
        }

        // Generate a token that expires in 10 minutes
        const secret = process.env.JWT_SECRET || 'secret';
        const token = jwt.sign(
            { sessionId: session._id, courseId: session.course },
            secret,
            { expiresIn: '10m' }
        );

        res.json({ token, expiresAt: new Date(Date.now() + 10 * 60000) });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Mark attendance via QR code scan
// @route   POST /api/attendance/qr
// @access  Private (Student)
const markQrAttendance = async (req, res) => {
    try {
        const { token, studentId } = req.body;

        if (!token || !studentId) {
            return res.status(400).json({ message: 'Token and studentId are required' });
        }

        const secret = process.env.JWT_SECRET || 'secret';
        let decoded;
        
        try {
            decoded = jwt.verify(token, secret);
        } catch (err) {
            return res.status(401).json({ message: 'QR Code is invalid or has expired' });
        }

        const classSessionId = decoded.sessionId;

        // Check if student exists
        const student = await User.findById(studentId);
        if (!student) {
            return res.status(404).json({ message: 'Student not found' });
        }

        // Check for existing record
        const existingRecord = await AttendanceRecord.findOne({
            student: studentId,
            classSession: classSessionId
        });

        if (existingRecord) {
            if (existingRecord.status !== 'Present') {
                existingRecord.status = 'Present';
                existingRecord.timestamp = Date.now();
                await existingRecord.save();
            }
            return res.status(200).json({
                message: 'Attendance marked as present',
                attendanceRecord: existingRecord
            });
        }

        // Create new record
        const record = new AttendanceRecord({
            student: studentId,
            classSession: classSessionId,
            status: 'Present',
            timestamp: Date.now()
        });

        const createdRecord = await record.save();
        res.status(201).json({
            message: 'Attendance marked successfully',
            attendanceRecord: createdRecord
        });
    } catch (error) {
        console.error("markQrAttendance Error:", error);
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get data for student dashboard
// @route   GET /api/attendance/student-dashboard/:studentId
// @access  Public (should be protected)
const getStudentDashboardData = async (req, res) => {
    try {
        const { studentId } = req.params;

        // 1. Fetch all courses with instructor details
        const courses = await Course.find({}).populate('instructor', 'firstName lastName email studentId');

        // 2. Fetch all class sessions for these courses
        const classSessions = await ClassSession.find({});

        // 3. Fetch all 'Present' attendance records for this student
        const attendanceRecords = await AttendanceRecord.find({
            student: studentId,
            status: 'Present'
        });

        const recordSessionIds = new Set(attendanceRecords.map(r => r.classSession.toString()));

        // 4. Calculate stats per course
        let totalClassesAll = 0;
        let attendedClassesAll = 0;

        const courseDetails = courses.map(course => {
            const courseSessions = classSessions.filter(cs => cs.course.toString() === course._id.toString());
            const totalClasses = courseSessions.length;
            
            const attendedClasses = courseSessions.filter(cs => recordSessionIds.has(cs._id.toString())).length;
            
            const attendancePercentage = totalClasses > 0 ? ((attendedClasses / totalClasses) * 100).toFixed(2) : 0;

            totalClassesAll += totalClasses;
            attendedClassesAll += attendedClasses;

            return {
                id: course._id,
                courseName: course.name,
                courseCode: course.code,
                instructorName: course.instructor ? `${course.instructor.firstName} ${course.instructor.lastName}` : 'Unknown',
                instructorId: course.instructor ? (course.instructor.studentId || course.instructor.email) : 'N/A',
                totalClasses,
                classesAttended: attendedClasses,
                attendancePercentage: parseFloat(attendancePercentage)
            };
        });

        const overallAttendancePercentage = totalClassesAll > 0 ? ((attendedClassesAll / totalClassesAll) * 100).toFixed(2) : 0;

        res.json({
            overallAttendancePercentage: parseFloat(overallAttendancePercentage),
            courses: courseDetails
        });

    } catch (error) {
        console.error("getStudentDashboardData Error:", error);
        res.status(500).json({ message: error.message });
    }
};

module.exports = {
    markAttendance,
    getAttendanceReport,
    getAttendanceRecords,
    getAllAttendance,
    recognizeFace,
    verifyFace,
    generateQrToken,
    markQrAttendance,
    getStudentDashboardData
};
