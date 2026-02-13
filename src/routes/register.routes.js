const express = require('express');
const register_visitor = require('../controllers/register.controller')

const router = express.Router();

router.post("/", register_visitor);

module.exports = router;