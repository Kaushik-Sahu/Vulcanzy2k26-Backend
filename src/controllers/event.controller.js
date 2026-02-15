const Event = require('../models/event.model');

const addInterested = async (req, res) => {
  try {
    const { eventId } = req.body;
    const userId = req.user.Id; // Extracted from JWT via authMiddleware

    if (!eventId) {
      return res.status(400).json({ message: "eventId is required" });
    }

    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }

    // Check if user is already in the interested list
    const isAlreadyInterested = event.IntrestedBy.some(id => id.toString() === userId);
    if (isAlreadyInterested) {
      return res.status(400).json({ message: "User already marked as interested" });
    }

    event.IntrestedBy.push(userId);
    event.IntrestedCount = event.IntrestedBy.length;
    await event.save();

    res.status(200).json({ 
      message: "Successfully added to interested list", 
      interestedCount: event.IntrestedCount 
    });
  } catch (error) {
    res.status(500).json({ message: "Error adding interested", error: error.message });
  }
};

const removeInterested = async (req, res) => {
};

const getInterestedCount = async (req, res) => {
};

module.exports = {
  addInterested,
  removeInterested,
  getInterestedCount
};