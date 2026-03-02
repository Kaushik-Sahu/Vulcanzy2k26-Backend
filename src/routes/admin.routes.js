const express = require('express');
const router = express.Router();
const adminController = require('../controllers/admin.controller');

// Import authMiddleware safely (handles both default export and named export)
const authMiddleware = require('../middleware/authMiddleware');
const verifyToken = authMiddleware.verifyToken || authMiddleware;
const User = require('../models/user.model');

// Middleware to check roles
const checkRole = (roles) => {
  return async (req, res, next) => {
    try {
      const userId = req.user.Id;
      const user = await User.findById(userId);
      if (!user || !roles.includes(user.role)) {
        return res.status(403).json({ message: "Access denied. Insufficient permissions." });
      }
      next();
    } catch (error) {
      res.status(500).json({ message: "Error checking permissions" });
    }
  };
};

// Admin Routes
router.get('/payments/partial', verifyToken, checkRole(['admin']), adminController.getPaymentStatus);
router.get('/payments/confirmed', verifyToken, checkRole(['admin']), adminController.getFullyConfirmedUsers);
router.post('/user/details', verifyToken, checkRole(['admin']), adminController.getUserDetailsById);
router.post('/payments/confirm', verifyToken, checkRole(['admin']), adminController.confirmPayment);

// Security Routes (Accessible by Admin too)
router.post('/search', verifyToken, checkRole(['admin', 'Security']), adminController.searchUser);

module.exports = router;