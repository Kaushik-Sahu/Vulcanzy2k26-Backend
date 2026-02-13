const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema({
  // --- Basic Info ---
  name: { type: String, required: true },
  description: { type: String },
  poster: { type: String },
  
  // --- Organization ---
  organizer: { type: String, required: true, index: true }, // Indexed for fast grouping
  
  // --- Schedule ---
  schedule: [{
    startTime: { type: Date },
    endTime: { type: Date },
    location: { type: String } 
  }],

  // --- 1. PR METRICS (External Popularity) ---
  // Used for Analytics only.
  likedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  likesCount: { type: Number, default: 0 },

  // --- 2. LEADERBOARD METRICS (Internal Judging) ---
  // Used for the "Winners" page.
  ratingStats: {
    totalScore: { type: Number, default: 0 },   // Sum of all stars 
    voteCount: { type: Number, default: 0 },    // Number of voters 
    averageRating: { type: Number, default: 0 }, // totalScore / voteCount
    weightedScore: { type: Number, default: 0 }
  }

}, { timestamps: true });

// Remove the likes index. 
// Add an index on averageRating for the Leaderboard.
eventSchema.index({ 'ratingStats.weightedScore': -1 });

module.exports = mongoose.model('Event', eventSchema);