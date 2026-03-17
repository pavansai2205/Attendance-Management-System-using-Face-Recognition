require('dotenv').config();
const mongoose = require('mongoose');

const User = require('./models/User');
const Course = require('./models/Course');
const ClassSession = require('./models/ClassSession');
const AttendanceRecord = require('./models/AttendanceRecord');
const Mark = require('./models/Mark');

const checkDB = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/attendancedb');
        
        const instructors = await User.countDocuments({ role: 'instructor' });
        const students = await User.countDocuments({ role: 'student' });
        const courses = await Course.countDocuments();
        const sessions = await ClassSession.countDocuments();
        const records = await AttendanceRecord.countDocuments();
        const marks = await Mark.countDocuments();

        console.log({ instructors, students, courses, sessions, records, marks });
    } catch (err) {
        console.error(err);
    } finally {
        mongoose.connection.close();
    }
}

checkDB();
