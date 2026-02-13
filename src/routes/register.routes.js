const express = require('express');
const register_info = require('../controllers/register.controller');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();


router.post("/", authMiddleware ,register_info);

module.exports = router;