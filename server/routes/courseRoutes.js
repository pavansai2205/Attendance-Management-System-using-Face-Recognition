const express = require('express');
const router = express.Router();
const {
    createCourse,
    getCourses,
    createClassSession,
    getClassSessions
} = require('../controllers/courseController');

router.route('/').get(getCourses).post(createCourse);
router.route('/:id/sessions').get(getClassSessions).post(createClassSession);

module.exports = router;
