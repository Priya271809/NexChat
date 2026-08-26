const cloudinary = require("cloudinary").v2;
const multer = require("multer");
const { PassThrough } = require("stream");

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// Keep the file in memory, then stream it up to Cloudinary ourselves.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 }, // 25MB cap
});

const resolveDestination = (mimetype) => {
  if (mimetype.startsWith("image/")) return { folder: "nexchat/images", resource_type: "image" };
  if (mimetype.startsWith("video/")) return { folder: "nexchat/videos", resource_type: "video" };
  if (mimetype.startsWith("audio/")) return { folder: "nexchat/audio", resource_type: "video" }; // cloudinary stores audio under 'video'
  if (mimetype === "application/pdf") return { folder: "nexchat/pdfs", resource_type: "raw" };
  return { folder: "nexchat/files", resource_type: "auto" };
};

// Uploads a Buffer (from multer memoryStorage) to Cloudinary and resolves with the result.
const uploadBufferToCloudinary = (file) => {
  const { folder, resource_type } = resolveDestination(file.mimetype);
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type,
        public_id: `${Date.now()}-${file.originalname.replace(/\s+/g, "_").split(".")[0]}`,
      },
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      }
    );
    const bufferStream = new PassThrough();
    bufferStream.end(file.buffer);
    bufferStream.pipe(uploadStream);
  });
};

module.exports = { cloudinary, upload, uploadBufferToCloudinary };
