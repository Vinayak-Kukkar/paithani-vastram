import mongoose from 'mongoose';

const uploadedImageSchema = new mongoose.Schema(
  {
    filename: {
      type: String,
      required: true,
      unique: true,
      index: true
    },
    contentType: {
      type: String,
      required: true,
      default: 'image/jpeg'
    },
    data: {
      type: Buffer,
      required: true
    },
    size: {
      type: Number,
      default: 0
    }
  },
  {
    timestamps: true
  }
);

const UploadedImage =
  mongoose.models.UploadedImage || mongoose.model('UploadedImage', uploadedImageSchema);

export default UploadedImage;
