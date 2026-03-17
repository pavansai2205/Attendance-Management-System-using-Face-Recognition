const express = require('express');
const router = express.Router();
const {
    markAttendance,
    getAttendanceReport,
    getAttendanceRecords,
    getAllAttendance,
    recognizeFace,
    verifyFace,
    generateQrToken,
    markQrAttendance,
    getStudentDashboardData
} = require('../controllers/attendanceController');

// Define specific routes first so they don't get caught by dynamic ones like /:studentId
router.route('/report').get(getAttendanceReport);
router.route('/recognize').post(recognizeFace);
router.route('/verify').post(verifyFace);
router.route('/session/:sessionId/qr').get(generateQrToken);
router.route('/qr').post(markQrAttendance);

router.get('/student-dashboard/:studentId', getStudentDashboardData);

// Dynamic routes
router.route('/:studentId').get(getAttendanceRecords);

router.route('/')
    .post(markAttendance)
    .get(getAllAttendance);

module.exports = router;
