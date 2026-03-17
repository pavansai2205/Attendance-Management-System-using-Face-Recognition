const mongoose = require('mongoose');

const userSchema = mongoose.Schema({
    firstName: {
        type: String,
        required: true
    },
    lastName: {
        type: String,
        required: true
    },
    email: {
        type: String,
        required: true,
        unique: true
    },
    password: {
        type: String,
        required: true // Will need to handle auth later
    },
    role: {
        type: String,
        enum: ['student', 'instructor', 'admin'],
        default: 'student'
    },
    faceTemplate: {
        type: [Number], // 128-d embedding vector
        default: []
    },
    studentId: {
        type: String, // University ID
        unique: true,
        sparse: true // Only for students
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('User', userSchema);
