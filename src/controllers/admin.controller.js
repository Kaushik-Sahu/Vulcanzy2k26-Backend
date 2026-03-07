const Visitor = require('../models/visitor.model');
const User = require('../models/user.model');

// 1. Get users with pending payments (at least one uploaded but not confirmed)
exports.getPaymentStatus = async (req, res) => {
  try {
    // Find visitors where at least one payment is uploaded AND not confirmed
    const visitors = await Visitor.find({
      $or: [
        { 
          'selection.dayPass.payment.url': { $exists: true, $ne: null }, 
          'selection.dayPass.payment.confirmed': false 
        },
        { 
          'selection.accommodation.payment.url': { $exists: true, $ne: null }, 
          'selection.accommodation.payment.confirmed': false 
        }
      ]
    }).populate('user', 'email');

    const results = visitors.map(v => {
      const dpPayment = v.selection?.dayPass?.payment;
      const accPayment = v.selection?.accommodation?.payment;

      const getStatus = (p) => (!p || !p.url) ? 'Not Applied' : (p.confirmed ? 'Confirmed' : 'Not Confirmed');
      
      return {
        userId: v.user?._id,
        visitorId: v._id,
        name: v.personal.fullName,
        email: v.user?.email,
        phone: v.personal.mobile,
        college: v.college.name,
        updatedAt: v.updatedAt,
        paymentStatus: {
            dayPass: getStatus(dpPayment),
            accommodation: getStatus(accPayment)
        }
      };
    });

    res.status(200).json(results);
  } catch (error) {
    console.error("Error in getPaymentStatus:", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

// 2. Get users with BOTH payments confirmed (Admin Route 2)
exports.getFullyConfirmedUsers = async (req, res) => {
  try {
    const visitors = await Visitor.find({
      $or: [
        {
          'selection.dayPass.payment.confirmed': true,
          'selection.accommodation.payment.confirmed': true
        },
        {
          'selection.dayPass.payment.confirmed': true,
          'selection.accommodation.payment.url': null
        },
        {
          'selection.accommodation.payment.confirmed': true,
          'selection.dayPass.payment.url': null
        }
      ]
    }).populate('user', 'email');

    const results = visitors.map(v => ({
      userId: v.user?._id,
      visitorId: v._id,
      name: v.personal.fullName,
      email: v.user?.email,
      phone: v.personal.mobile,
      college: v.college.name,
      updatedAt: v.updatedAt
    }));

    res.status(200).json(results);
  } catch (error) {
    console.error("Error in getFullyConfirmedUsers:", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

// 3. Get specific user details by User ID (Admin Route 3)
exports.getUserDetailsById = async (req, res) => {
  try {
    const { userId } = req.body || {};
    if (!userId) return res.status(400).json({ message: "User ID is required" });

    const visitorDoc = await Visitor.findOne({ user: userId }).populate('user', 'email role mobile');
    
    if (!visitorDoc) return res.status(404).json({ message: "Visitor details not found" });

    // Convert to plain object to modify fields without affecting DB
    const visitor = visitorDoc.toObject();

    // Helper to strip domain and keep path after /documents/
    const stripDomain = (url) => {
      if (!url) return url;
      const parts = url.split('/documents/');
      return parts.length > 1 ? '/' + parts[1] : url;
    };

    // Modify URLs in the response
    if (visitor.personal) visitor.personal.adhaarUrl = stripDomain(visitor.personal.adhaarUrl);
    if (visitor.college) visitor.college.idCardUrl = stripDomain(visitor.college.idCardUrl);
    if (visitor.selection?.dayPass?.payment) {
      visitor.selection.dayPass.payment.url = stripDomain(visitor.selection.dayPass.payment.url);
    }
    if (visitor.selection?.accommodation?.payment) {
      visitor.selection.accommodation.payment.url = stripDomain(visitor.selection.accommodation.payment.url);
    }

    res.status(200).json(visitor);
  } catch (error) {
    console.error("Error in getUserDetailsById:", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

// 4. Search User by Email or Phone (Security Route 1)
exports.searchUser = async (req, res) => {
  try {
    const { query } = req.body || {}; // email or phone
    if (!query || typeof query !== 'string') return res.status(400).json({ message: "Search query (email or phone) is required" });

    let visitor;

    // Check if query looks like an email
    if (query.includes('@')) {
      const user = await User.findOne({ email: query });
      if (user) {
        visitor = await Visitor.findOne({ user: user._id }).populate('user', 'email role');
      }
    } else {
      // Assume phone number (Search in Visitor personal details)
      // Note: Assuming exact match. For partial, use regex: { $regex: query, $options: 'i' }
      visitor = await Visitor.findOne({ 'personal.mobile': query }).populate('user', 'email role');
    }

    if (!visitor) {
      // Fallback: Check if query is a User ID
      if (query.match(/^[0-9a-fA-F]{24}$/)) {
         visitor = await Visitor.findOne({ user: query }).populate('user', 'email role');
      }
    }

    if (!visitor) return res.status(404).json({ message: "User not found" });

    res.status(200).json(visitor);
  } catch (error) {
    console.error("Error in searchUser:", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

// 5. Confirm Payment (Admin Route)
exports.confirmPayment = async (req, res) => {
  try {
    const { visitorId, dayPass, accommodation } = req.body;
    const adminId = req.user.Id;

    if (!visitorId) {
      return res.status(400).json({ message: "visitorId is required" });
    }

    const visitor = await Visitor.findById(visitorId);
    if (!visitor) {
      return res.status(404).json({ message: "Visitor not found" });
    }

    let updatesMade = false;

    // Handle DayPass Update
    if (dayPass && typeof dayPass.status === 'boolean') {
        if (visitor.selection?.dayPass?.payment) {
            visitor.selection.dayPass.payment.confirmed = dayPass.status;
            visitor.selection.dayPass.payment.confirmedBy = adminId;
            visitor.selection.dayPass.payment.remark = dayPass.remark || "No remark";
            updatesMade = true;
        }
    }

    // Handle Accommodation Update
    if (accommodation && typeof accommodation.status === 'boolean') {
        if (visitor.selection?.accommodation?.payment) {
            visitor.selection.accommodation.payment.confirmed = accommodation.status;
            visitor.selection.accommodation.payment.confirmedBy = adminId;
            visitor.selection.accommodation.payment.remark = accommodation.remark || "No remark";
            updatesMade = true;
        }
    }

    if (!updatesMade) {
        return res.status(400).json({ message: "No valid payment updates provided or selection not found." });
    }

    await visitor.save();

    res.status(200).json({ 
        message: "Payment status updated successfully", 
        updatedSelection: {
            dayPass: visitor.selection?.dayPass?.payment,
            accommodation: visitor.selection?.accommodation?.payment
        }
    });
  } catch (error) {
    console.error("Error in confirmPayment:", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
};
