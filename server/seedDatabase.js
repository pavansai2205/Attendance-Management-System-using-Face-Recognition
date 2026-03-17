const mongoose = require('mongoose');
const { faker } = require('@faker-js/faker');
require('dotenv').config({ path: __dirname + '/.env' });

// Load models
const User = require('./models/User');
const Course = require('./models/Course');
const ClassSession = require('./models/ClassSession');
const AttendanceRecord = require('./models/AttendanceRecord');
const Mark = require('./models/Mark');

// ─── Configuration ────────────────────────────────────────────────────────────
const NUM_EXTRA_STUDENTS = 97;   // Real Kaggle students (3) + these = 100 total
const NUM_INSTRUCTORS    = 8;
const NUM_COURSES        = 12;
const SESSIONS_PER_COURSE = 8;
const MARKS_PER_COURSE   = 3;

// ─── Real students from Kaggle dataset ───────────────────────────────────────
// Source: huzaifa10/face-recognition-attendance-system-using-svm (name.pkl)
const KAGGLE_STUDENTS = [
    { firstName: 'Huzaifa', lastName: 'Rashid',  studentId: 'STU00001', email: 'huzaifa.rashid@university.edu'  },
    { firstName: 'Ahad',    lastName: 'Sultan',   studentId: 'STU00002', email: 'ahad.sultan@university.edu'    },
    { firstName: 'Faizan',  lastName: 'Ranjha',   studentId: 'STU00003', email: 'faizan.ranjha@university.edu'  },
];

// ─── Realistic course catalogue ───────────────────────────────────────────────
const COURSE_CATALOGUE = [
    { name: 'Introduction to Computer Science', code: 'CS101' },
    { name: 'Data Structures and Algorithms',   code: 'CS201' },
    { name: 'Database Management Systems',      code: 'CS301' },
    { name: 'Operating Systems',                code: 'CS302' },
    { name: 'Computer Networks',                code: 'CS303' },
    { name: 'Software Engineering',             code: 'CS401' },
    { name: 'Artificial Intelligence',          code: 'CS402' },
    { name: 'Machine Learning',                 code: 'CS403' },
    { name: 'Web Technologies',                 code: 'CS404' },
    { name: 'Discrete Mathematics',             code: 'MTH201' },
    { name: 'Linear Algebra',                   code: 'MTH202' },
    { name: 'Statistics for Computing',         code: 'MTH301' },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────
const generateFaceTemplate = () =>
    Array.from({ length: 128 }, () => faker.number.float({ min: -1, max: 1 }));

const generateStudentId = (index) =>
    `STU${String(index + 10).padStart(5, '0')}`;

// ─── Main seed function ───────────────────────────────────────────────────────
const seedDatabase = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/attendancedb');
        console.log('✅ Connected to MongoDB');

        // ── 1. Clear existing data ──────────────────────────────────────────
        console.log('🗑️  Clearing existing collections...');
        await Promise.all([
            User.deleteMany({}),
            Course.deleteMany({}),
            ClassSession.deleteMany({}),
            AttendanceRecord.deleteMany({}),
            Mark.deleteMany({}),
        ]);
        console.log('✅ Collections cleared');

        // ── 2. Create instructors ───────────────────────────────────────────
        console.log(`👨‍🏫 Creating instructors...`);
        const demoInstructor = await new User({
            firstName: 'Demo',
            lastName:  'Instructor',
            email:     'instructor@demo.com',
            password:  'password123',
            role:      'instructor',
        }).save();

        const extraInstructors = Array.from({ length: NUM_INSTRUCTORS - 1 }, () => ({
            firstName: faker.person.firstName(),
            lastName:  faker.person.lastName(),
            email:     faker.internet.email(),
            password:  'password123',
            role:      'instructor',
        }));
        await User.insertMany(extraInstructors);
        const savedInstructors = await User.find({ role: 'instructor' });
        console.log(`✅ ${savedInstructors.length} instructors created`);

        // ── 3. Create students (Kaggle real + generated) ────────────────────
        console.log(`🎓 Creating students (3 from Kaggle + ${NUM_EXTRA_STUDENTS} generated)...`);

        // Demo student (login testing)
        const demoStudent = await new User({
            firstName:    'Demo',
            lastName:     'Student',
            studentId:    'STU99999',
            email:        'student@demo.com',
            password:     'password123',
            role:         'student',
            faceTemplate: generateFaceTemplate(),
        }).save();

        // Real Kaggle students
        const kaggleStudentDocs = KAGGLE_STUDENTS.map((s) => ({
            firstName:    s.firstName,
            lastName:     s.lastName,
            studentId:    s.studentId,
            email:        s.email,
            password:     'password123',
            role:         'student',
            faceTemplate: generateFaceTemplate(),
        }));
        await User.insertMany(kaggleStudentDocs);

        // Additional generated students
        const generatedStudents = Array.from({ length: NUM_EXTRA_STUDENTS }, (_, i) => ({
            firstName:    faker.person.firstName(),
            lastName:     faker.person.lastName(),
            studentId:    generateStudentId(i + 10),
            email:        faker.internet.email(),
            password:     'password123',
            role:         'student',
            faceTemplate: generateFaceTemplate(),
        }));
        await User.insertMany(generatedStudents);

        const savedStudents = await User.find({ role: 'student' });
        console.log(`✅ ${savedStudents.length} students created`);

        // ── 4. Create courses ───────────────────────────────────────────────
        console.log(`📚 Creating ${NUM_COURSES} courses...`);
        const courseDocs = COURSE_CATALOGUE.slice(0, NUM_COURSES).map((c, i) => ({
            name:        c.name,
            code:        c.code,
            // First 4 courses belong to demo instructor so dashboard has data
            instructor:  i < 4 ? demoInstructor._id : faker.helpers.arrayElement(savedInstructors)._id,
            description: faker.lorem.paragraph(),
        }));
        const savedCourses = await Course.insertMany(courseDocs);
        console.log(`✅ ${savedCourses.length} courses created`);

        // ── 5. Enrol students in courses (each student in 3-5 courses) ──────
        console.log(`📋 Building enrolment map...`);
        // For attendance we need student-course pairs.
        // We'll store this as a Map: courseId -> [studentIds]
        const enrolment = new Map();
        for (const course of savedCourses) {
            const classSize = Math.floor(savedStudents.length * (0.4 + Math.random() * 0.4)); // 40-80%
            const enrolled  = faker.helpers.arrayElements(savedStudents, classSize).map(s => s._id);
            enrolment.set(String(course._id), enrolled);
        }

        // ── 6. Create class sessions (last 60 days) ─────────────────────────
        console.log(`📅 Creating class sessions...`);
        const sessionDocs = [];
        const lectureTopics = [
            'Introduction & Overview', 'Core Concepts', 'Practical Applications',
            'Problem Solving', 'Case Studies', 'Lab Session', 'Review & Q&A', 'Assessment Prep',
        ];
        for (const course of savedCourses) {
            for (let i = 0; i < SESSIONS_PER_COURSE; i++) {
                const start = faker.date.recent({ days: 60 });
                const end   = new Date(start.getTime() + 90 * 60 * 1000); // 90 min session
                sessionDocs.push({
                    course:    course._id,
                    startTime: start,
                    endTime:   end,
                    topic:     `Lecture ${i + 1}: ${lectureTopics[i % lectureTopics.length]}`,
                });
            }
        }
        const savedSessions = await ClassSession.insertMany(sessionDocs);
        console.log(`✅ ${savedSessions.length} class sessions created`);

        // ── 7. Create attendance records ────────────────────────────────────
        console.log(`📊 Creating attendance records...`);
        const statuses = ['Present', 'Present', 'Present', 'Late', 'Absent', 'Excused'];
        // Weighted: ~50% Present, ~17% each Late/Absent/Excused

        let attendanceBatch = [];
        let totalAttendance = 0;

        for (const session of savedSessions) {
            const enrolledStudents = enrolment.get(String(session.course)) || [];

            for (const studentId of enrolledStudents) {
                // Real Kaggle students always marked Present (they have face data)
                const isKaggleStudent = KAGGLE_STUDENTS.some(
                    k => `${k.firstName} ${k.lastName}` &&
                    savedStudents.find(s => String(s._id) === String(studentId) &&
                        KAGGLE_STUDENTS.some(ks => s.email === ks.email))
                );
                const status = isKaggleStudent
                    ? (Math.random() > 0.1 ? 'Present' : 'Late')
                    : faker.helpers.arrayElement(statuses);

                attendanceBatch.push({
                    student:      studentId,
                    classSession: session._id,
                    status:       status,
                    timestamp:    faker.date.between({ from: session.startTime, to: session.endTime }),
                });
                totalAttendance++;

                if (attendanceBatch.length >= 5000) {
                    await AttendanceRecord.insertMany(attendanceBatch);
                    attendanceBatch = [];
                    console.log(`   ...${totalAttendance} attendance records inserted`);
                }
            }
        }
        if (attendanceBatch.length > 0) {
            await AttendanceRecord.insertMany(attendanceBatch);
        }
        console.log(`✅ ${totalAttendance} attendance records created`);

        // ── 8. Create marks ─────────────────────────────────────────────────
        console.log(`📝 Creating marks...`);
        const assignmentTypes = ['Assignment', 'Quiz', 'Midterm', 'Lab Report', 'Project'];
        let marksBatch  = [];
        let totalMarks  = 0;

        for (const course of savedCourses) {
            const enrolled = enrolment.get(String(course._id)) || [];
            for (let i = 0; i < MARKS_PER_COURSE; i++) {
                const assignmentName = `${faker.helpers.arrayElement(assignmentTypes)} ${i + 1}: ${faker.commerce.productName()}`;
                const totalScore     = [20, 25, 50, 100][i % 4];

                for (const studentId of enrolled) {
                    marksBatch.push({
                        student:        studentId,
                        course:         course._id,
                        assignmentName: assignmentName,
                        score:          faker.number.int({ min: Math.floor(totalScore * 0.4), max: totalScore }),
                        totalScore:     totalScore,
                        timestamp:      faker.date.recent({ days: 90 }),
                    });
                    totalMarks++;

                    if (marksBatch.length >= 5000) {
                        await Mark.insertMany(marksBatch);
                        marksBatch = [];
                        console.log(`   ...${totalMarks} marks inserted`);
                    }
                }
            }
        }
        if (marksBatch.length > 0) {
            await Mark.insertMany(marksBatch);
        }
        console.log(`✅ ${totalMarks} marks created`);

        // ── Summary ─────────────────────────────────────────────────────────
        console.log('\n════════════════════════════════════════');
        console.log('🎉 Database seeding completed!');
        console.log('════════════════════════════════════════');
        console.log('🔑 Demo Accounts:');
        console.log('   Instructor → instructor@demo.com / password123');
        console.log('   Student    → student@demo.com    / password123');
        console.log('\n🌍 Kaggle Students (real data):');
        KAGGLE_STUDENTS.forEach(s => console.log(`   ${s.firstName} ${s.lastName} → ${s.email} / password123`));
        console.log('════════════════════════════════════════');

    } catch (error) {
        console.error('❌ Error seeding database:', error);
    } finally {
        mongoose.connection.close();
        console.log('🔌 Database connection closed.');
    }
};

seedDatabase();
