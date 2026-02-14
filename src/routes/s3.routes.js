const express = require('express');
const router = express.Router();
const s3Controller = require('../controllers/s3.controller');
const authMiddleware = require('../middleware/auth.middleware'); // Adjust path to your actual auth middleware

/**
 * @route POST /api/s3/generate-url
 * @desc Generate a pre-signed URL for S3 upload
 */
router.post('/generate-url', authMiddleware, s3Controller.getPresignedUrl);

module.exports = router;