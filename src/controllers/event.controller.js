const Event = require('../models/event.model');

const addInterested = async (req, res) => {
  try {
    console.log("[EventController] Adding interested user...");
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

    console.log(`[EventController] User ${userId} interested in event ${eventId}`);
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
    console.log("[EventController] Removing interested user...");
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

    console.log(`[EventController] User ${userId} removed from event ${eventId}`);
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
    console.log("[EventController] Fetching interested counts...");
    const { ids } = req.query;

    if (!ids || typeof ids !== 'string') {
      return res.status(400).json({ message: "Event IDs are required" });
    }

    // Split comma-separated string into an array
    const idArray = ids.split(',');

    const events = await Event.find({ _id: { $in: idArray } }).select('IntrestedCount');

    // Map results to an object for easy lookup: { eventId: count }
    const counts = events.reduce((acc, event) => {
      acc[event._id] = event.IntrestedCount;
      return acc;
    }, {});

    res.status(200).json(counts);
  } catch (error) {
    res.status(500).json({ message: "Error fetching count", error: error.message });
  }
};

module.exports = {
  addInterested,
  removeInterested,
  getInterestedCount
};