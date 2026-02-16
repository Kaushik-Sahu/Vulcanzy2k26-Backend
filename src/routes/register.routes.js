const express = require('express');
const { register_info, uploadPaymentScreenshot } = require('../controllers/register.controller');
const authMiddleware = require('../middleware/authMiddleware');
const limiter = require('../middleware/rateLimiter');

const router = express.Router();


router.post("/", authMiddleware, limiter, register_info);
router.post("/payment", authMiddleware, limiter, uploadPaymentScreenshot);

module.exports = router;

/*
Expected Request JSON for POST /register:
{
  "personal": {
    "fullName": "String",
    "gender": "String",
    "dob": "YYYY-MM-DD",
    "mobile": "String",
    "adhaarUrl": "String (S3 URL from /s3/generate-url)"
  },
  "college": {
    "name": "String",
    "city": "String",
    "state": "String",
    "district": "String",
    "department": "String",
    "yearOfStudy": "String",
    "idCardUrl": "String (S3 URL from /s3/generate-url)"
  },
  "selection": {
    "dayPass": {
      "is13March": { "applied": boolean },
      "is14March": { "applied": boolean }
    },
    "accommodation": {
      "required": boolean,
      "is12March": { "applied": boolean },
      "is13March": { "applied": boolean },
      "is14March": { "applied": boolean }
    }
  }
}

Expected Request JSON for POST /register/payment:
{
  "paymentUrl": "String (S3 URL from /s3/generate-url)"
}
*/