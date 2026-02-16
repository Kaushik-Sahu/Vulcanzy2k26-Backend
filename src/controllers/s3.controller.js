const { S3Client } = require("@aws-sdk/client-s3");
const { createPresignedPost } = require("@aws-sdk/s3-presigned-post");
const crypto = require("crypto");

const s3Client = new S3Client({
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
});

exports.getPresignedUrl = async (req, res) => {
  console.log("[S3Controller] Generating Presigned URL...");
  try {
    // 1. Get User ID from Middleware (Security)
    const userId = req.user.Id;

    const { fileName } = req.body;

    if (!fileName) {
      return res.status(400).json({ message: "fileName is required" });
    }

    // Validate file extension and determine Content-Type
    const extension = fileName.split('.').pop().toLowerCase();
    const allowedTypes = { 'jpg': 'image/jpeg', 'jpeg': 'image/jpeg', 'png': 'image/png', 'webp': 'image/webp' };
    const contentType = allowedTypes[extension];

    if (!contentType) {
      return res.status(400).json({ message: "Invalid file type. Only JPG, PNG, and WEBP are allowed." });
    }

    // 2. Generate Key with User ID (Sandbox Strategy)
    // We include userId to track ownership and ensure uniqueness
    const key = `uploads/${userId}-${Date.now()}-${crypto.randomBytes(8).toString("hex")}-${fileName}`;

    // 3. File Size & Type Limits (The Hard Block)
    const { url, fields } = await createPresignedPost(s3Client, {
      Bucket: process.env.AWS_S3_BUCKET_NAME,
      Key: key,
      Conditions: [
        ["content-length-range", 0, 5 * 1024 * 1024], // Limit: 0 to 5 MB
        ["eq", "$Content-Type", contentType],          // Strict MIME type check
        ["starts-with", "$key", "uploads/"]            // Ensure it goes to uploads folder
      ],
      Fields: {
        "Content-Type": contentType,
      },
      Expires: 600, // URL expires in 10 minutes
    });

    console.log("[S3Controller] URL generated successfully for:", fileName);
    res.status(200).json({ url, fields, key });
  } catch (error) {
    console.error("[S3Controller] Error:", error.message);
    res.status(500).json({ message: "Error generating presigned URL", error: error.message });
  }
};