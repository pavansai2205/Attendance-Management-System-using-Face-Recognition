const Course = require('../models/Course');
const ClassSession = require('../models/ClassSession');

// @desc    Create a new course
// @route   POST /api/courses
// @access  Private (Instructor/Admin)
const createCourse = async (req, res) => {
    try {
        const { name, code, instructorId, description } = req.body;

        const course = new Course({
            name,
            code,
            instructor: instructorId,
            description
        });

        const createdCourse = await course.save();
        res.status(201).json(createdCourse);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get all courses
// @route   GET /api/courses
// @access  Public
const getCourses = async (req, res) => {
    try {
        const { instructorId } = req.query;
        let query = {};

        if (instructorId) {
            query.instructor = instructorId;
        }

        const courses = await Course.find(query).populate('instructor', 'firstName lastName email');
        res.json(courses);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Create class session
// @route   POST /api/courses/:id/sessions
// @access  Private
const createClassSession = async (req, res) => {
    try {
        const { startTime, endTime, topic } = req.body;
        const courseId = req.params.id;

        if (new Date(startTime) >= new Date(endTime)) {
            return res.status(400).json({ message: 'Start time must be before end time' });
        }

        const session = new ClassSession({
            course: courseId,
            startTime,
            endTime,
            topic
        });

        const createdSession = await session.save();
        res.status(201).json(createdSession);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get sessions for a course
// @route   GET /api/courses/:id/sessions
// @access  Public
const getClassSessions = async (req, res) => {
    try {
        const courseId = req.params.id;
        const sessions = await ClassSession.find({ course: courseId }).sort({ startTime: 1 });
        res.json(sessions);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = {
    createCourse,
    getCourses,
    createClassSession,
    getClassSessions
};
