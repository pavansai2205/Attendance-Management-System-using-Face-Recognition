const mongoose = require('mongoose');

const markSchema = mongoose.Schema({
    student: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: 'User'
    },
    course: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: 'Course'
    },
    assignmentName: {
        type: String,
        required: true
    },
    score: {
        type: Number,
        required: true
    },
    totalScore: {
        type: Number,
        required: true
    },
    timestamp: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});

const Mark = mongoose.model('Mark', markSchema);

module.exports = Mark;
