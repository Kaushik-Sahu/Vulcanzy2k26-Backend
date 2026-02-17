const mongoose = require('mongoose');

const uploadUsageSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  date: { type: String, required: true }, // Format: YYYY-MM-DD
  count: { type: Number, default: 0 }
}, { timestamps: true });

// Compound index to ensure unique record per user per day
uploadUsageSchema.index({ user: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('UploadUsage', uploadUsageSchema);