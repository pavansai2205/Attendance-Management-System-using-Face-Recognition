const Mark = require('../models/Mark');

// @desc    Add a mark
// @route   POST /api/marks
// @access  Public (for now)
const addMark = async (req, res) => {
    try {
        const { studentId, courseId, assignmentName, score, totalScore } = req.body;

        const mark = await Mark.create({
            student: studentId,
            course: courseId,
            assignmentName,
            score,
            totalScore
        });

        res.status(201).json(mark);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get all marks
// @route   GET /api/marks
// @access  Public
const getMarks = async (req, res) => {
    try {
        const { courseId, studentId } = req.query;
        let query = {};

        if (courseId) query.course = courseId;
        if (studentId) query.student = studentId;

        const marks = await Mark.find(query)
            .populate('student', 'firstName lastName email')
            .populate('course', 'name code')
            .sort({ createdAt: -1 });

        // Transform for frontend if needed, but raw is fine usually
        // The frontend expects: _id, studentId (implied from populate?), courseId...
        // Let's ensure the frontend can handle the populated fields or we might need to adjust.
        // The frontend uses `mark.studentId` and `mark.courseId` in the map, causing issues if populate changes structure?
        // Wait, marks-page.tsx uses `mark.studentId` and `mark.courseId` to find in collections.
        // If we populate, `mark.student` becomes an object.
        // Let's NOT populate for now to match exactly what the frontend expects based on `mark.studentId`. 
        // BUT wait, Mongoose `find` returns `student` as ObjectId if not populated. 
        // Frontend `Mark` type in `types.ts` suggests what?
        // I should check `types.ts` to be sure.
        // For now, let's keep it simple: return the objects.
        // If frontend expects `studentId`, I should probably return that field specifically or ensure frontend uses `student._id` if populated.
        // Re-reading marks-page.tsx:
        // `const student = students?.find(s => s._id === mark.studentId);`
        // So it expects `mark.studentId` to be the ID string.
        // Mongoose result will have `student` as the field name, not `studentId`. 
        // I should map the result to match the expected interface or change the frontend.
        // Let's map it here to be safe and clean.

        const formattedMarks = marks.map(mark => ({
            _id: mark._id,
            studentId: mark.student._id || mark.student, // Handle both populated and unpopulated just in case
            courseId: mark.course._id || mark.course,
            assignmentName: mark.assignmentName,
            score: mark.score,
            totalScore: mark.totalScore,
            timestamp: mark.timestamp
        }));

        res.json(formattedMarks);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = {
    addMark,
    getMarks
};
