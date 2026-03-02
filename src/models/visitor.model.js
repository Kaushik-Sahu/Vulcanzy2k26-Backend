const mongoose = require('mongoose');

const RegistrationSchema = new mongoose.Schema({
  user: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true, 
    unique: true 
  },

  personal: {
    fullName: { type: String, required: true },
    gender: { type: String, enum: ['M', 'F'] },
    dob: { type: Date },
    mobile: { type: String, required: true },
    adhaarUrl: { type: String, required: true } // <--- Image URL from AWS S3
  },

  college: {
    name: { type: String, required: true },
    city: { type: String },
    state: { type: String },    
    district: { type: String },
    department: { type: String },
    yearOfStudy: { type: Number, enum: [1, 2, 3, 4] },
    idCardUrl: { type: String, required: true }, // Image URL from AWS S3
  },

  selection: {
    dayPass: {
        is13March: { 
        applied: { type: Boolean, default: false },
        confirmed: { type: Boolean, default: false }
      },
      is14March: { 
        applied: { type: Boolean, default: false },
        confirmed: { type: Boolean, default: false }
      },
      payment: { 
        url: { type: String ,required:true},
        confirmed: { type: Boolean, default: false },
        confirmedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        remark: { type: String }
      }
    },
    
    accommodation: {
      required:  { type: Boolean, default: false },
      is12March: { 
        applied: { type: Boolean, default: false },
        confirmed: { type: Boolean, default: false }
      },
      is13March: { 
        applied: { type: Boolean, default: false },
        confirmed: { type: Boolean, default: false }
      },
      is14March: { 
        applied: { type: Boolean, default: false },
        confirmed: { type: Boolean, default: false }
      },
      payment: { 
        url: { type: String 
          // , required:true
        },
        confirmed: { type: Boolean, default: false },
        confirmedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        remark: { type: String }
      }
    },
    totalAmount: { type: Number, default: 0 } // Calculated based on selection
  }
}, { timestamps: true });

module.exports = mongoose.model('Registration', RegistrationSchema);