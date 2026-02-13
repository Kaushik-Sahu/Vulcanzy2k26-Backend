const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');

router.get('/google', authController.getGoogleAuthUrl);
router.get('/google/signup-callback', authController.googleSignUpCallback);
router.get('/google/login-callback', authController.googleLogInCallback);

module.exports = router;