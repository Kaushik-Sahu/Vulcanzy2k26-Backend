const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  // --- 1. CORE AUTH (Google OAuth) ---
  googleId: { type: String, required: true, unique: true },
  email: { type: String, required: true, unique: true },
  displayName: { type: String }, 
  avatar: { type: String },

  // --- 2. ROLE MANAGEMENT ---
  role: { 
    type: String, 
    enum: ['Outsider','Insider','admin','Security'] 
  },
  
  // Link to the detailed profile 
  participantProfile: { type: mongoose.Schema.Types.ObjectId, ref: 'RegistrationDetails' }

}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);
