const express = require('express');
const router = express.Router();
const eventController = require('../controllers/event.controller');
const authMiddleware = require('../middleware/authMiddleware');
const limiter = require('../middleware/rateLimiter');

router.get('/get-interested-count', eventController.getInterestedCount);
router.get('/get-participant-count', eventController.getParticipantCount);
router.post('/add-interested', authMiddleware, limiter, eventController.addInterested);
router.post('/remove-interested', authMiddleware, limiter, eventController.removeInterested);
router.post('/register', authMiddleware, limiter, eventController.registerForEvent);
router.post('/vote', authMiddleware, limiter, eventController.voteForEvent);

module.exports = router;
