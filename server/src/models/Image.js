const mongoose = require('mongoose');
const { IMAGE_CATEGORIES } = require('../config/constants');

// Metadata only - the file itself lives on Cloudinary as a private
// ("authenticated") asset and is served through GET /images/:imageId/file.
const imageSchema = new mongoose.Schema(
  {
    entityType: { type: String, enum: Object.keys(IMAGE_CATEGORIES), required: true },
    entityId: { type: mongoose.Schema.Types.ObjectId, required: true },
    category: { type: String, enum: Object.values(IMAGE_CATEGORIES).flat(), required: true },

    publicId: { type: String, required: true },
    version: Number,
    format: String,
    bytes: Number,

    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    uploadedByName: String
  },
  { timestamps: true }
);

imageSchema.index({ entityType: 1, entityId: 1, createdAt: 1 });

module.exports = mongoose.model('Image', imageSchema);
