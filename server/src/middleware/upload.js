const multer = require('multer');
const ApiError = require('../utils/ApiError');

const MAX_IMAGE_MB = 5;

const parseImage = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_MB * 1024 * 1024, files: 1, fields: 0 }
}).single('image');

// Checks the file's leading bytes, since the browser-supplied type can't be trusted.
function isSupportedImage(buffer) {
  const isJpeg = buffer.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]));
  const isPng = buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  const isWebp = buffer.toString('latin1', 0, 4) === 'RIFF' && buffer.toString('latin1', 8, 12) === 'WEBP';
  return isJpeg || isPng || isWebp;
}

function uploadImage(req, res, next) {
  parseImage(req, res, (error) => {
    if (error) {
      return next(
        error.code === 'LIMIT_FILE_SIZE'
          ? ApiError.badRequest('IMAGE_TOO_LARGE', `Image must be ${MAX_IMAGE_MB} MB or smaller`)
          : ApiError.badRequest('INVALID_UPLOAD', 'Could not read the uploaded image')
      );
    }
    if (!req.file) return next(ApiError.badRequest('MISSING_IMAGE', 'Please choose an image'));
    if (!isSupportedImage(req.file.buffer)) {
      return next(ApiError.badRequest('INVALID_IMAGE_TYPE', 'Only JPG, PNG and WebP images are allowed'));
    }
    next();
  });
}

module.exports = { uploadImage };
