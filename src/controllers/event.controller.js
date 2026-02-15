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
  try {
    const { eventId } = req.body;
    const userId = req.user.Id;

    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }

    const initialLength = event.IntrestedBy.length;
    event.IntrestedBy = event.IntrestedBy.filter(id => id.toString() !== userId);

    if (event.IntrestedBy.length === initialLength) {
      return res.status(400).json({ message: "User not in interested list" });
    }

    event.IntrestedCount = event.IntrestedBy.length;
    await event.save();

    res.status(200).json({ 
      message: "Successfully removed from interested list", 
      interestedCount: event.IntrestedCount 
    });
  } catch (error) {
    res.status(500).json({ message: "Error removing interested", error: error.message });
  }
};

const getInterestedCount = async (req, res) => {
  try {
    const { eventId } = req.query;
    const event = await Event.findById(eventId).select('IntrestedCount');
    if (!event) return res.status(404).json({ message: "Event not found" });

    res.status(200).json({ interestedCount: event.IntrestedCount });
  } catch (error) {
    res.status(500).json({ message: "Error fetching count", error: error.message });
  }
};

module.exports = {
  addInterested,
  removeInterested,
  getInterestedCount
};