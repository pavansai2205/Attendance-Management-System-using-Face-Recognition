const express = require('express');
const router = express.Router();
const {
    getUsers,
    getUserById,
    registerUser,
    updateFaceTemplate,
    authUser,
    updateUserProfile
} = require('../controllers/userController');

router.route('/').get(getUsers).post(registerUser);
router.route('/:id').get(getUserById).put(updateUserProfile);
router.post('/login', authUser);
router.route('/:id/face-template').put(updateFaceTemplate);

module.exports = router;
