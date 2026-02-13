const mongoose = require('mongoose');

const voteSchema = new mongoose.Schema({
  // --- WHO IS VOTING? ---
  // Changing ref to 'User' allows BOTH Internal & External to vote
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },

  // --- WHAT ARE THEY VOTING FOR? ---
  event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },

  // Copied for faster aggregation of "Best Organization"
  organizer: { type: String, required: true }, 

  // --- THE RATING ---
  score: { type: Number, required: true, min: 1, max: 5 },
  
  ipAddress: { type: String, select: false } 

}, { timestamps: true });

// COMPOUND INDEX: 
// "A single User can vote on a single Event only ONCE"
voteSchema.index({ user: 1, event: 1 }, { unique: true });

module.exports = mongoose.model('Vote', voteSchema);