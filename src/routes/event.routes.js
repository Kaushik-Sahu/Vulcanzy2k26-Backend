const express = require('express');
const router = express.Router();
const eventController = require('../controllers/event.controller');
const authMiddleware = require('../middleware/authMiddleware');

router.get('/get-interested-count', eventController.getInterestedCount);
router.post('/add-interested', authMiddleware, eventController.addInterested);
router.post('/remove-interested', authMiddleware, eventController.removeInterested);

module.exports = router;
