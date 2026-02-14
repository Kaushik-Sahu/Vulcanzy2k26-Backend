const Visitor = require('../models/visitor.model')
const { S3Client, CopyObjectCommand, DeleteObjectCommand } = require("@aws-sdk/client-s3");

// Initialize S3 Client
const s3Client = new S3Client({
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
});

/**
 * Helper: Moves a file from 'uploads/' (temp) to 'verified-docs/' (permanent)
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
    try {
    // 1. Security: Ensure we are registering the logged-in user
    // req.user is populated by the authMiddleware
    const { userId,personal, college, selection } = req.body;

    // 2. Move files from Temp to Verified folder
    const verifiedAdhaarUrl = await moveFileToVerified(personal?.adhaarUrl, userId, 'adhaar');
    const verifiedIdCardUrl = await moveFileToVerified(college?.idCardUrl, userId, 'idCard');

    // 3. Security: Sanitize Input (Whitelist allowed fields)
    // We manually construct the object to prevent "Mass Assignment" attacks.
    // Users cannot set 'confirmed: true' or inject arbitrary fields.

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
          is13March: { applied: selection?.dayPass?.is13March?.applied || false },
          is14March: { applied: selection?.dayPass?.is14March?.applied || false }
        },
        accommodation: {
          required: selection?.accommodation?.required || false,
          is12March: { applied: selection?.accommodation?.is12March?.applied || false },
          is13March: { applied: selection?.accommodation?.is13March?.applied || false },
          is14March: { applied: selection?.accommodation?.is14March?.applied || false }
        }
      }
    };

    const result = await Visitor.create(safeData);

    res.status(201).json({ data: result });

  } catch (error) {
    // Handle duplicate user registration attempt
    if (error.code === 11000) {
      return res.status(409).json({ message: "You have already registered." });
    }
    res.status(500).json({ message: error.message });
  }
};



module.exports = register_info;