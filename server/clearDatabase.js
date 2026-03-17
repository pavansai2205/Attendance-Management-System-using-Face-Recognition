const mongoose = require('mongoose');
require('dotenv').config({ path: __dirname + '/.env' });

const User = require('./models/User');
const Course = require('./models/Course');
const ClassSession = require('./models/ClassSession');
const AttendanceRecord = require('./models/AttendanceRecord');
const Mark = require('./models/Mark');

const clearDatabase = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/attendancedb');
        console.log('✅ Connected to MongoDB');

        console.log('🗑️  Clearing all collections...');
        const results = await Promise.all([
            User.deleteMany({}),
            Course.deleteMany({}),
            ClassSession.deleteMany({}),
            AttendanceRecord.deleteMany({}),
            Mark.deleteMany({})
        ]);

        console.log(`   Users deleted:             ${results[0].deletedCount}`);
        console.log(`   Courses deleted:           ${results[1].deletedCount}`);
        console.log(`   Class Sessions deleted:    ${results[2].deletedCount}`);
        console.log(`   Attendance Records deleted: ${results[3].deletedCount}`);
        console.log(`   Marks deleted:             ${results[4].deletedCount}`);

        console.log('\n🎉 Database cleared successfully!');
    } catch (error) {
        console.error('❌ Error clearing database:', error);
    } finally {
        mongoose.connection.close();
        console.log('🔌 Database connection closed.');
    }
};

clearDatabase();
