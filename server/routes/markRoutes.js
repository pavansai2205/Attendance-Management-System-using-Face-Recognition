const express = require('express');
const router = express.Router();
const { addMark, getMarks } = require('../controllers/markController');

router.route('/').post(addMark).get(getMarks);

module.exports = router;
