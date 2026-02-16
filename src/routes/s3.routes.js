const express = require('express');
const router = express.Router();
const s3Controller = require('../controllers/s3.controller');
const authMiddleware = require('../middleware/authMiddleware');

/**
 * @route POST /api/s3/generate-url
 * @desc Generate a pre-signed URL for S3 upload
 */
router.post('/generate-url', authMiddleware, s3Controller.getPresignedUrl);

/**
 * @route POST /api/s3/view-url
 * @desc Generate a pre-signed GET URL to view a private file
 */
router.post('/view-url', authMiddleware, s3Controller.getPresignedViewUrl);

module.exports = router;

/*
Expected Request JSON for POST /s3/generate-url:
{
  "fileName": "String (e.g., 'profile.jpg')"
}

Expected Request JSON for POST /s3/view-url:
{
  "fileUrl": "String (The full S3 URL stored in DB)"
}
*/