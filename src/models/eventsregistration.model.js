const mongoose = require("mongoose");

const eventRegistrationSchema = new mongoose.Schema(
  {
    eventId: {
      type: String, // must match JSON event id
      required: true,
    },
    userId: {
      type: String,
      required: true,
    },
    roleCode: {
      type: Number, // 1 = Sec, 2 = CoSec, 3 = Exec, 4 = Participant
      required: true,
      enum: [1, 2, 3, 4],
    },
    rollNo: {
      type: String,
      required: true,
    },
  },
  { timestamps: true },
);

// Prevent duplicate registration for same event
eventRegistrationSchema.index(
  { eventId: 1, userId: 1 },
  { unique: true }
);

module.exports = mongoose.model(
  "EventRegistration",
  eventRegistrationSchema
);