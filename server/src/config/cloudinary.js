const { v2: cloudinary } = require('cloudinary');
const ApiError = require('../utils/ApiError');

// Image uploads are optional: the app runs without these keys, and only the
// image upload/view/delete actions report that storage is not configured.
function getCloudinary() {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    throw new ApiError(503, 'IMAGES_NOT_CONFIGURED', 'Image storage is not set up yet. Please contact the administrator.');
  }
  cloudinary.config({
    cloud_name: CLOUDINARY_CLOUD_NAME,
    api_key: CLOUDINARY_API_KEY,
    api_secret: CLOUDINARY_API_SECRET,
    secure: true
  });
  return cloudinary;
}

module.exports = { getCloudinary };
