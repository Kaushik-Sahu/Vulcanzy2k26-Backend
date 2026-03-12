const Event = require('../models/event.model');
const User = require('../models/user.model');
const EventRegistration = require('../models/eventsregistration.model');
const Vote = require('../models/vote.model');
const Visitor = require('../models/visitor.model');

const addInterested = async (req, res) => {
  try {
    console.log("[EventController] Adding interested user...");
    const { eventId } = req.body;
    const userId = req.user.Id; // Extracted from JWT via authMiddleware

    if (!eventId) {
      return res.status(400).json({ message: "eventId is required" });
    }

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: "User not found" });
    if (user.role !== 'Outsider') {
      return res.status(403).json({ message: "Access denied. Only Outsiders can add interest." });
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

const registerForEvent = async (req, res) => {
  try {
    console.log("[EventController] Registering user for event...");
    const { eventId, roleCode } = req.body;
    const userId = req.user.Id; // Extracted from JWT via authMiddleware

    if (!eventId || !roleCode) {
      return res.status(400).json({ message: "eventId and roleCode are required" });
    }

    // Check if event exists
    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }

    // Fetch user to check email domain
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const email = user.email;
    if (!email.endsWith('@student.nitandhra.ac.in') && !email.endsWith('@nitandhra.ac.in')) {
      return res.status(403).json({ message: "Access denied. Only NIT Andhra students can register." });
    }

    // Extract Roll No from email (prefix before @)
    const rollNo = email.split('@')[0];

    const registration = await EventRegistration.create({ eventId, userId, roleCode, rollNo });

    res.status(201).json({ message: "Event registration successful", registration });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "You are already registered for this event" });
    }
    res.status(500).json({ message: "Error registering for event", error: error.message });
  }
};

const getParticipantCount = async (req, res) => {
  try {
    console.log("[EventController] Fetching participant counts (roleCode 4)...");
    const { ids } = req.query;

    if (!ids || typeof ids !== 'string') {
      return res.status(400).json({ message: "Event IDs are required" });
    }

    // Split comma-separated string into an array
    const idArray = ids.split(',');

    const participants = await EventRegistration.aggregate([
      { $match: { eventId: { $in: idArray }, roleCode: 4 } },
      { $group: { _id: "$eventId", count: { $sum: 1 } } }
    ]);

    // Map results to an object for easy lookup: { eventId: count }
    const counts = idArray.reduce((acc, id) => {
      const found = participants.find(p => p._id === id);
      acc[id] = found ? found.count : 0;
      return acc;
    }, {});

    res.status(200).json(counts);
  } catch (error) {
    res.status(500).json({ message: "Error fetching participant count", error: error.message });
  }
};

const voteForEvent = async (req, res) => {
  try {
    console.log("[EventController] Processing vote for event...");
    const { eventId, score } = req.body;
    const userId = req.user.Id; // Extracted from JWT

    // 1. Validate input
    if (!eventId || !score) {
      return res.status(400).json({ message: "eventId and score are required" });
    }
    const numericScore = Number(score);
    if (isNaN(numericScore) || numericScore < 1 || numericScore > 5) {
      return res.status(400).json({ message: "Score must be a number between 1 and 5" });
    }

    // 2. Find User and Event
    const [user, event] = await Promise.all([
      User.findById(userId),
      Event.findById(eventId)
    ]);

    if (!user) return res.status(404).json({ message: "User not found" });
    if (!event) return res.status(404).json({ message: "Event not found" });

    // 3. Authorization Logic
    if (user.role === 'Outsider') {
      const visitor = await Visitor.findOne({ user: userId });
      if (!visitor) {
        return res.status(403).json({ message: "Outsider registration not found. You must be registered to vote." });
      }
      const dayPassConfirmed = visitor.selection?.dayPass?.payment?.confirmed === true;
      const accommodationConfirmed = visitor.selection?.accommodation?.payment?.confirmed === true;

      if (!dayPassConfirmed && !accommodationConfirmed) {
        return res.status(403).json({ message: "Your payment must be confirmed to vote." });
      }
    } 
    else {
      const email = user.email || "";
      if (!email.endsWith('@student.nitandhra.ac.in') && !email.endsWith('@nitandhra.ac.in')) {
        return res.status(403).json({ message: "You do not have permission to vote. Institute email required." });
      }
    }

    // 4. Create Vote and Update Event atomically
    await Vote.create({ user: userId, event: eventId, score: numericScore });

    // CONVERSION LOGIC: Convert 1-5 star rating to a 0-100 point scale
    // Formula: Score * 20 (e.g., 5 stars = 100 pts, 4 stars = 80 pts)
    const points = numericScore * 20;

    // Atomically calculate and update the average score.
    // The 'totalScore' field will now store the running average (0-100),
    // preventing it from ever exceeding 100.
    await Event.updateOne({ _id: eventId }, [
      {
        $set: {
          "ratingStats": {
            $let: {
              vars: {
                // To calculate the new average, we first need the old sum of points.
                // oldSum = oldAverage * oldVoteCount
                oldTotalPoints: { $multiply: [ "$ratingStats.totalScore", "$ratingStats.voteCount" ] },
                newVoteCount: { $add: [ "$ratingStats.voteCount", 1 ] }
              },
              in: {
                voteCount: "$$newVoteCount",
                // newAverage = (oldSum + newPoints) / newVoteCount
                totalScore: {
                  $divide: [
                    { $add: [ "$$oldTotalPoints", points ] },
                    "$$newVoteCount"
                  ]
                }
              }
            }
          }
        }
      }
    ]);

    res.status(201).json({ message: "Your vote has been recorded successfully." });
  } catch (error) {
    if (error.code === 11000) { // Handle unique index violation for duplicate votes
      return res.status(409).json({ message: "You have already voted for this event." });
    }
    console.error("[EventController] Error recording vote:", error);
    res.status(500).json({ message: "An error occurred while recording your vote.", error: error.message });
  }
};

module.exports = {
  addInterested,
  removeInterested,
  getInterestedCount,
  registerForEvent,
  getParticipantCount,
  voteForEvent
};