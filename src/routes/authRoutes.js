const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const authMiddleware = require('../middleware/authMiddleware');

router.get('/google', authController.getGoogleAuthUrl);
router.get('/google/login', authController.getGoogleLoginUrl);
router.get('/google/signup-callback', authController.googleSignUpCallback);
router.get('/google/login-callback', authController.googleLogInCallback);
router.get('/me', authMiddleware, authController.getMe);

module.exports = router;

/*
GET /auth/google
- Initiates Google OAuth for Signup.
- No JSON Body required.

GET /auth/google/login
- Initiates Google OAuth for Login.
- No JSON Body required.

GET /auth/google/signup-callback
- Google redirects here with ?code=...
- No JSON Body required.

GET /auth/google/login-callback
- Google redirects here with ?code=...
- No JSON Body required.

GET /auth/me
- Returns current user details (ID, Role, Email).
- Includes event registrations for Insiders.
- Auth Required: Yes.
*/