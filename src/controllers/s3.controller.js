const { S3Client, GetObjectCommand } = require("@aws-sdk/client-s3");
const { createPresignedPost } = require("@aws-sdk/s3-presigned-post");
const { getSignedUrl } = require("@aws-sdk/s3-request-presigner");
const crypto = require("crypto");
const Visitor = require('../models/visitor.model');
const UploadUsage = require('../models/uploadUsage.model');
const User = require('../models/user.model');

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

    // Check if user is already registered
    const existingVisitor = await Visitor.findOne({ user: userId });
    if (existingVisitor) {
      return res.status(409).json({ message: "You have already registered. Cannot upload new files." });
    }

    // Check Daily Upload Limit (30 per day)
    const today = new Date().toISOString().split('T')[0];
    const usage = await UploadUsage.findOne({ user: userId, date: today });
    if (usage && usage.count >= 30) {
      return res.status(429).json({ message: "Daily upload limit reached (30 files/day)." });
    }

    const { fileName } = req.body || {};

    if (!fileName || typeof fileName !== 'string') {
      return res.status(400).json({ message: "fileName is required" });
    }

    // Validate file extension and determine Content-Type
    const extension = fileName.split('.').pop().toLowerCase();
    const allowedTypes = { 'jpg': 'image/jpeg', 'jpeg': 'image/jpeg', 'png': 'image/png', 'webp': 'image/webp', 'pdf': 'application/pdf' };
    const contentType = allowedTypes[extension];

    if (!contentType) {
      return res.status(400).json({ message: "Invalid file type. Only JPG, PNG, WEBP, and PDF are allowed." });
    }

    // SANITIZE FILENAME: Remove spaces and special chars to prevent S3 issues
    const sanitizedFileName = fileName.replace(/\s+/g, '_').replace(/[^a-zA-Z0-9.\-_]/g, '');

    // 2. Generate Key with User ID (Sandbox Strategy)
    // We include userId to track ownership and ensure uniqueness
    const key = `uploads/${userId}-${Date.now()}-${crypto.randomBytes(8).toString("hex")}-${sanitizedFileName}`;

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

    // Increment usage count
    await UploadUsage.findOneAndUpdate(
      { user: userId, date: today },
      { $inc: { count: 1 } },
      { upsert: true, new: true }
    );

    console.log("[S3Controller] URL generated successfully for:", fileName);
    res.status(200).json({ url, fields, key });
  } catch (error) {
    console.error("[S3Controller] Error:", error.message);
    res.status(500).json({ message: "Error generating presigned URL", error: error.message });
  }
};

exports.getPresignedViewUrl = async (req, res) => {
  console.log("[S3Controller] Generating View URL...");
  try {
    // Security Check: Only Admin or Security can view documents
    const requesterId = req.user.Id;
    const requester = await User.findById(requesterId);
    if (!requester || !['admin', 'Security'].includes(requester.role)) {
      return res.status(403).json({ message: "Access denied. Only Security and Admin can view documents." });
    }

    const { fileUrl, userId } = req.body || {};

    // If userId is provided, return payment URLs for that user
    if (userId) {
      const visitor = await Visitor.findOne({ user: userId });
      if (!visitor) {
        return res.status(404).json({ message: "Visitor registration not found" });
      }

      const generateSigned = async (fullUrl) => {
        if (!fullUrl) return null;
        // Handle potential multiple .com occurrences in email based keys
        const urlParts = fullUrl.split('.com/');
        if (urlParts.length < 2) return null;
        const key = decodeURIComponent(urlParts.slice(1).join('.com/'));
        const command = new GetObjectCommand({ Bucket: process.env.AWS_S3_BUCKET_NAME, Key: key });
        return await getSignedUrl(s3Client, command, { expiresIn: 3600 });
      };

      // Common for Admin and Security
      const adhaarUrl = await generateSigned(visitor.personal?.adhaarUrl);
      const idCardUrl = await generateSigned(visitor.college?.idCardUrl);
      const dayPassUrl = await generateSigned(visitor.selection?.dayPass?.payment?.url);
      const accommodationUrl = await generateSigned(visitor.selection?.accommodation?.payment?.url);

      let response = { adhaarUrl, idCardUrl, dayPassUrl, accommodationUrl };

      return res.status(200).json(response);
    }

    if (!fileUrl || typeof fileUrl !== 'string') {
      return res.status(400).json({ message: "File URL or User ID is required" });
    }

    let key;
    if (fileUrl.startsWith('http')) {
      // Case 1: Full URL (Standard S3)
      const urlParts = fileUrl.split('.com/');
      if (urlParts.length < 2) return res.status(400).json({ message: "Invalid S3 URL" });
      key = decodeURIComponent(urlParts.slice(1).join('.com/'));
    } else {
      // Case 2: Partial Path (e.g., /ks6800141@gmail.com/adhaar.jpg)
      let path = fileUrl.startsWith('/') ? fileUrl.substring(1) : fileUrl;
      // If path doesn't explicitly start with 'documents/' or 'uploads/', prepend 'documents/'
      if (!path.startsWith('documents/') && !path.startsWith('uploads/')) {
        path = `documents/${path}`;
      }
      key = decodeURIComponent(path);
    }

    const command = new GetObjectCommand({ Bucket: process.env.AWS_S3_BUCKET_NAME, Key: key });
    const url = await getSignedUrl(s3Client, command, { expiresIn: 3600 }); // URL valid for 1 hour

    res.status(200).json({ url });
  } catch (error) {
    console.error("[S3Controller] Error generating view URL:", error.message);
    res.status(500).json({ message: "Error generating view URL", error: error.message });
  }
};