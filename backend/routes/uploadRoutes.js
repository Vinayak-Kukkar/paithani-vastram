import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import mongoose from 'mongoose';
import { fileURLToPath } from 'url';
import UploadedImage from '../models/UploadedImage.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router = express.Router();

const uploadDir = path.join(__dirname, '..', 'uploads', 'sarees');
const frontendPublicDir = path.join(__dirname, '..', '..', 'frontend', 'public', 'sarees');

// Best-effort local directory creation
try {
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }
  if (!fs.existsSync(frontendPublicDir)) {
    fs.mkdirSync(frontendPublicDir, { recursive: true });
  }
} catch (dirErr) {
  // Harmless on read-only cloud instances
}

// Use memory storage so files can be persisted in MongoDB Atlas across restarts/deployments
const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const allowedExt = /\.(jpe?g|png|webp|jfif|avif)$/i;
  const allowedMime = /^image\/(jpe?g|pjpeg|png|webp|avif)$/i;
  const extOk = allowedExt.test(path.extname(file.originalname));
  const mimeOk = allowedMime.test(file.mimetype);
  if (extOk || mimeOk) {
    cb(null, true);
  } else {
    cb(new Error('Only image files (jpg, jpeg, png, webp, avif) are permitted!'));
  }
};

const upload = multer({
  storage,
  limits: { fileSize: 15 * 1024 * 1024 }, // 15MB limit
  fileFilter
});

function buildFilename(originalName, mimetype) {
  let ext = path.extname(originalName || '').toLowerCase();
  if (!ext || !/^\.(jpe?g|png|webp|jfif|avif)$/.test(ext)) {
    if (mimetype === 'image/png') ext = '.png';
    else if (mimetype === 'image/webp') ext = '.webp';
    else if (mimetype === 'image/avif') ext = '.avif';
    else ext = '.jpg';
  }
  return `personal_saree_${Date.now()}_${Math.round(Math.random() * 1e4)}${ext}`;
}

async function persistUploadedFile(file) {
  const filename = buildFilename(file.originalname, file.mimetype);
  const contentType = file.mimetype || 'image/jpeg';

  // 1. Persist to MongoDB Atlas so images survive Render restarts & work across environments
  if (mongoose.connection.readyState === 1) {
    await UploadedImage.findOneAndUpdate(
      { filename },
      {
        filename,
        contentType,
        data: file.buffer,
        size: file.buffer.length
      },
      { upsert: true, new: true }
    );
  }

  // 2. Also write to local disk cache (for local dev & fast static serving)
  try {
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    fs.writeFileSync(path.join(uploadDir, filename), file.buffer);
  } catch (diskErr) {
    // Harmless on read-only filesystems
  }

  try {
    if (fs.existsSync(frontendPublicDir)) {
      fs.writeFileSync(path.join(frontendPublicDir, filename), file.buffer);
    }
  } catch (copyErr) {
    // Harmless on isolated cloud instances like Render
  }

  return `/uploads/sarees/${filename}`;
}

// Single image upload
router.post('/', upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No image uploaded' });
    }

    const uploadUrl = await persistUploadedFile(req.file);
    const filename = path.basename(uploadUrl);

    res.json({
      success: true,
      message: 'Personal saree image uploaded successfully',
      imageUrl: uploadUrl,
      backendUrl: uploadUrl,
      filename
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ success: false, message: 'Upload failed', error: error.message });
  }
});

// Multiple images upload
router.post('/multiple', upload.array('images', 5), async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ success: false, message: 'No images uploaded' });
    }

    const urls = [];
    for (const file of req.files) {
      urls.push(await persistUploadedFile(file));
    }

    res.json({
      success: true,
      message: `${req.files.length} saree images uploaded successfully`,
      imageUrls: urls
    });
  } catch (error) {
    console.error('Multiple upload error:', error);
    res.status(500).json({ success: false, message: 'Upload failed', error: error.message });
  }
});

export default router;
