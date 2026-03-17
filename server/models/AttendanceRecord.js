const mongoose = require('mongoose');

const attendanceRecordSchema = mongoose.Schema({
    student: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: 'User'
    },
    classSession: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: 'ClassSession'
    },
    timestamp: {
        type: Date,
        default: Date.now
    },
    status: {
        type: String,
        enum: ['Present', 'Absent', 'Late', 'Excused'],
        default: 'Present'
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('AttendanceRecord', attendanceRecordSchema);
