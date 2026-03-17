const User = require('../models/User');
const fetch = require('node-fetch');

// @desc    Get all users
// @route   GET /api/users
// @access  Public
const getUsers = async (req, res) => {
    try {
        const { role, studentId } = req.query;
        let query = {};

        if (role) {
            query.role = role;
        }
        if (studentId) {
            query.studentId = studentId;
        }

        // Avoid querying massive base64 image strings to speed up network and UI rendering
        const users = await User.find(query).select('-faceTemplate');
        res.json(users);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get user by ID
// @route   GET /api/users/:id
// @access  Public
const getUserById = async (req, res) => {
    try {
        const user = await User.findById(req.params.id);
        if (user) {
            res.json(user);
        } else {
            res.status(404).json({ message: 'User not found' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Register a new user
// @route   POST /api/users
// @access  Public
const registerUser = async (req, res) => {
    try {
        const { firstName, lastName, email, password, role, studentId } = req.body;

        const userExists = await User.findOne({ email });
        if (userExists) {
            return res.status(400).json({ message: 'User already exists' });
        }

        const user = await User.create({
            firstName,
            lastName,
            email,
            password, // Password hashing should be added here
            role,
            studentId
        });

        if (user) {
            res.status(201).json({
                _id: user._id,
                firstName: user.firstName,
                lastName: user.lastName,
                email: user.email,
                role: user.role,
                studentId: user.studentId
            });
        } else {
            res.status(400).json({ message: 'Invalid user data' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Auth user & get token
// @route   POST /api/users/login
// @access  Public
const authUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        const user = await User.findOne({ email });

        if (user && user.password === password) { // Plain text password for now, should hash later
            res.json({
                _id: user._id,
                firstName: user.firstName,
                lastName: user.lastName,
                email: user.email,
                role: user.role,
                studentId: user.studentId,
                faceTemplate: user.faceTemplate
            });
        } else {
            res.status(401).json({ message: 'Invalid email or password' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Update face template
// @route   PUT /api/users/:id/face-template
// @access  Public
const updateFaceTemplate = async (req, res) => {
    try {
        const { faceTemplate } = req.body;
        const user = await User.findById(req.params.id);

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        if (!faceTemplate) {
            user.faceTemplate = [];
            await user.save();
            return res.json(user);
        }

        // Send base64 image to local Python service
        const aiResponse = await fetch('http://127.0.0.1:5000/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ image: faceTemplate })
        });

        const aiResult = await aiResponse.json();

        if (!aiResponse.ok || !aiResult.success) {
            return res.status(400).json({ message: aiResult.error || 'Failed to detect face' });
        }

        user.faceTemplate = aiResult.embedding; // Save the 128-d vector
        const updatedUser = await user.save();
        res.json(updatedUser);

    } catch (error) {
        console.error("Face registration error:", error);
        res.status(500).json({ message: error.message });
    }
};

// @desc    Update user profile
// @route   PUT /api/users/:id
// @access  Public
const updateUserProfile = async (req, res) => {
    try {
        const user = await User.findById(req.params.id);

        if (user) {
            user.firstName = req.body.firstName || user.firstName;
            user.lastName = req.body.lastName || user.lastName;
            user.email = req.body.email || user.email;

            if (req.body.password) {
                user.password = req.body.password;
            }

            const updatedUser = await user.save();

            res.json({
                _id: updatedUser._id,
                firstName: updatedUser.firstName,
                lastName: updatedUser.lastName,
                email: updatedUser.email,
                role: updatedUser.role,
                studentId: updatedUser.studentId,
                faceTemplate: updatedUser.faceTemplate
            });
        } else {
            res.status(404).json({ message: 'User not found' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = {
    getUsers,
    getUserById,
    registerUser,
    updateFaceTemplate,
    authUser,
    updateUserProfile
};
