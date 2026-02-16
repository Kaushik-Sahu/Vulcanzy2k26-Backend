const Visitor = require('../models/visitor.model')
const User = require('../models/user.model');
const { S3Client, CopyObjectCommand, DeleteObjectCommand } = require("@aws-sdk/client-s3");
const { checkDistanceEligibility } = require('../services/geoUtil.service');

// Initialize S3 Client
const s3Client = new S3Client({
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
});

/**
 * Helper: Moves a file from 'uploads/' (temp) to 'documents/' (permanent)
 * Returns the new URL.
 */
const moveFileToVerified = async (fileUrl, userId, docType) => {
  if (!fileUrl) return fileUrl;

  try {
    // 1. Extract Key from URL (Assumes standard S3 URL format)
    // Example: https://bucket.s3.region.amazonaws.com/uploads/key.jpg
    const urlParts = fileUrl.split('.com/');
    if (urlParts.length < 2) return fileUrl; // Not a standard S3 URL, return as is

    const oldKey = decodeURIComponent(urlParts[1]); // e.g., "uploads/user-123-file.jpg"

    // Only process if it is in the temp folder
    if (!oldKey.startsWith('uploads/')) return fileUrl;

    // 2. DEFINE PERMANENT PATH
    const extension = oldKey.split('.').pop();
    const newKey = `documents/${userId}/${docType}.${extension}`;
    const bucketName = process.env.AWS_S3_BUCKET_NAME;

    // 2. Copy Object to new location
    await s3Client.send(new CopyObjectCommand({
      Bucket: bucketName,
      CopySource: `${bucketName}/${oldKey}`, // Source format: Bucket/Key
      Key: newKey
    }));

    // 3. Delete original Object from temp
    await s3Client.send(new DeleteObjectCommand({
      Bucket: bucketName,
      Key: oldKey
    }));

    // 4. Return new URL
    return `${urlParts[0]}.com/${newKey}`;

  } catch (error) {
    console.error("Error moving S3 file:", error);
    // We throw an error to stop registration if file move fails (data integrity)
    throw new Error("Failed to process uploaded documents. Please try again.");
  }
};

const register_info = async (req, res) => {
    console.log("[RegisterController] Processing registration...");
    try {
    // 1. Security: Ensure we are registering the logged-in user
    // req.user is populated by the authMiddleware
    const userId = req.user.Id;

    // Check if user exists and is an Outsider
    const user = await User.findById(userId);
    if (!user) {
      console.log("[RegisterController] User not found in DB:", userId);
      return res.status(404).json({ message: "User not found." });
    }
    if (user.role !== 'Outsider') {
      console.log("[RegisterController] Non-Outsider tried to register:", user.role);
      return res.status(403).json({ message: "Only external participants (Outsiders) need to register." });
    }

    const { personal, college, selection } = req.body;

    // 2. Check Distance for Accommodation (Must be > 50km)
    if (selection?.accommodation?.required) {
      if (!college?.city) {
        return res.status(400).json({ message:"Invalid City Name" });
      }
      
      const isEligible = await checkDistanceEligibility(college.city);
      if (!isEligible) {
        return res.status(400).json({ message: "Accommodation is not provided for participants residing within 50km of the campus." });
      }
    }

    // 2. Move files from Temp to Verified folder
    const verifiedAdhaarUrl = await moveFileToVerified(personal?.adhaarUrl, userId, 'adhaar');
    const verifiedIdCardUrl = await moveFileToVerified(college?.idCardUrl, userId, 'idCard');

    // 3. Security: Sanitize Input (Whitelist allowed fields)
    // We manually construct the object to prevent "Mass Assignment" attacks.
    // Users cannot set 'confirmed: true' or inject arbitrary fields.

    // Calculate Total Amount
    const DAY_PASS_PRICE = 100;
    const ACCOMMODATION_PRICE = 500 ;

    const is13MarchPass = selection?.dayPass?.is13March?.applied || false;
    const is14MarchPass = selection?.dayPass?.is14March?.applied || false;

    const accRequired = selection?.accommodation?.required || false;
    const is12MarchAcc = selection?.accommodation?.is12March?.applied || false;
    const is13MarchAcc = selection?.accommodation?.is13March?.applied || false;
    const is14MarchAcc = selection?.accommodation?.is14March?.applied || false;

    let totalAmount = 0;
    if (is13MarchPass) totalAmount += DAY_PASS_PRICE;
    if (is14MarchPass) totalAmount += DAY_PASS_PRICE;

    if (accRequired) {
        if (is12MarchAcc) totalAmount += ACCOMMODATION_PRICE;
        if (is13MarchAcc) totalAmount += ACCOMMODATION_PRICE;
        if (is14MarchAcc) totalAmount += ACCOMMODATION_PRICE;
    }

    const safeData = {
      user: userId, // Force the user ID from the token
      
      personal: {
        fullName: personal?.fullName,
        gender: personal?.gender,
        dob: personal?.dob,
        mobile: personal?.mobile,
        adhaarUrl: verifiedAdhaarUrl 
      },

      college: {
        name: college?.name,
        city: college?.city,
        state: college?.state,
        district: college?.district,
        department: college?.department,
        yearOfStudy: college?.yearOfStudy,
        idCardUrl: verifiedIdCardUrl
      },

      // 4. Security: Prevent unauthorized status changes
      // Users can only set 'applied', never 'confirmed'.
      selection: {
        dayPass: {
          is13March: { applied: is13MarchPass },
          is14March: { applied: is14MarchPass }
        },
        accommodation: {
          required: accRequired,
          is12March: { applied: is12MarchAcc },
          is13March: { applied: is13MarchAcc },
          is14March: { applied: is14MarchAcc }
        },
        totalAmount: totalAmount
      }
    };

    const result = await Visitor.create(safeData);

    console.log("[RegisterController] Registration successful for user:", userId);
    res.status(201).json({ totalAmount: totalAmount, message: "Registration successful" });

  } catch (error) {
    // Handle duplicate user registration attempt
    if (error.code === 11000) {
      return res.status(409).json({ message: "You have already registered." });
    }
    console.error(error.message);
    res.status(500).json({ message: "Internal Server Error"});
  }
};

const uploadPaymentScreenshot = async (req, res) => {
  console.log("[RegisterController] Uploading payment screenshot...");
  try {
    const userId = req.user.Id;
    const { paymentUrl } = req.body;

    if (!paymentUrl) {
      return res.status(400).json({ message: "Payment URL is required" });
    }

    const visitor = await Visitor.findOne({ user: userId });
    if (!visitor) {
      return res.status(404).json({ message: "Registration not found. Please register first." });
    }

    const verifiedPaymentUrl = await moveFileToVerified(paymentUrl, userId, 'payment');

    visitor.selection.paymentUrl = verifiedPaymentUrl;
    await visitor.save();

    console.log("[RegisterController] Payment screenshot saved for user:", userId);
    res.status(200).json({ message: "Payment screenshot uploaded successfully", paymentUrl: verifiedPaymentUrl });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

module.exports = { register_info, uploadPaymentScreenshot };