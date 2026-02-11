const mongoose = require('mongoose');

const RegistrationDetailsSchema = new mongoose.Schema({
  // --- LINK TO USER ---
  user: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true, 
    unique: true 
  },

  // --- 1. REGISTRATION DETAILS ---
  personal: {
    fullName: { type: String, required: true },
    gender: { type: String, enum: ['M', 'F'] },
    dob: { type: Date },
    mobile: { type: String, required: true },
    adhaarUrl: { type: String, required: true } // <--- Image URL from AWS S3
  },

  college: {
    name: { type: String, required: true },
    state: { type: String },    
    district: { type: String },
    department: { type: String },
    yearOfStudy: { type: Number, enum: [1, 2, 3, 4] },
    idCardUrl: { type: String, required: true }, // Image URL from AWS S3
  },

  // --- 2. EVENT PASS & ACCOMMODATION ---
  selection: {
    // Day Pass Logic (13th & 14th March)
    dayPass: {
      is13March: { type: Boolean, default: false },
      is14March: { type: Boolean, default: false }
    },
    
    // Accommodation Logic
    accommodation: {
      required: { type: Boolean, default: false },
      checkIn: { type: Date }, 
      checkOut: { type: Date }
    }
  },

  // --- 3. PAYMENT (Single Whole Payment) ---
  payment: {
    // Razorpay Fields
    orderId: { type: String },      
    paymentId: { type: String },
    signature: { type: String }, // Important for verification

    // Money Logic
    totalAmount: { type: Number, required: true }, // The "Whole" amount
    
    // To know what they paid for (Internal Audit)
    breakdown: {
      passCost: { type: Number, default: 0 },
      accommodationCost: { type: Number, default: 0 }
    },

    status: { 
      type: String, 
      enum: ['pending', 'paid', 'failed', 'refunded'], 
      default: 'pending' 
    },
    transactionDate: { type: Date }
  }

}, { timestamps: true });

module.exports = mongoose.model('Registration', RegistrationDetails);