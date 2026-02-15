const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema({
  // --- Basic Info ---
  name: { type: String, required: true },
  description: { type: String },
  
  // --- Organization ---
  organizer: { type: String, required: true, index: true }, // Indexed for fast grouping
  
  // --- Schedule ---
  schedule: [{
    startTime: { type: Date },
    endTime: { type: Date }
  }],

  location: { type: String },

  // --- 1. PR METRICS (External Popularity) ---
  // Used for Analytics only.
  IntrestedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  IntrestedCount: { type: Number, default: 0 },

  // --- 2. LEADERBOARD METRICS (Internal Judging) ---
  // Used for the "Winners" page.
  ratingStats: {
    totalScore: { type: Number, default: 0 },   // Sum of all stars 
    voteCount: { type: Number, default: 0 },    // Number of voters 
  }

}, { timestamps: true });

module.exports = mongoose.model('Event', eventSchema);

/*
Expected Initial Event Data (JSON):
{
  "name": "String (Required)",
  "description": "String",
  "organizer": "String (Required)",
  "schedule": [{
    "startTime": "Date",
    "endTime": "Date "
  }],

  "location": "String"
}
*/