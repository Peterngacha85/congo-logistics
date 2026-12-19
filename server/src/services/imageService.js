const Image = require('../models/Image');
const ApiError = require('../utils/ApiError');
const { getCloudinary } = require('../config/cloudinary');

const THUMBNAIL = { width: 320, height: 320, crop: 'fill', quality: 'auto' };

function storageError(error) {
  console.error('Cloudinary error:', error?.message || error);
  return new ApiError(502, 'IMAGE_STORAGE_ERROR', 'Image storage is unavailable. Please try again.');
}

function uploadBuffer(buffer, entityType) {
  const cloudinary = getCloudinary();
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        type: 'authenticated',
        resource_type: 'image',
        folder: `congo-logistics/${entityType.toLowerCase()}`,
        allowed_formats: ['jpg', 'png', 'webp'],
        timeout: 60000
      },
      (error, result) => (error ? reject(storageError(error)) : resolve(result))
    );
    stream.end(buffer);
  });
}

async function destroyFile(publicId) {
  const cloudinary = getCloudinary();
  let response;
  try {
    response = await cloudinary.uploader.destroy(publicId, { type: 'authenticated', invalidate: true });
  } catch (error) {
    throw storageError(error);
  }
  if (!['ok', 'not found'].includes(response.result)) throw storageError(response.result);
}

async function fetchFile(image, { thumbnail = false } = {}) {
  const url = getCloudinary().url(image.publicId, {
    type: 'authenticated',
    sign_url: true,
    secure: true,
    version: image.version,
    format: image.format,
    ...(thumbnail ? { transformation: [THUMBNAIL] } : {})
  });

  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(20000) });
    const contentType = response.headers.get('content-type') || '';
    if (!response.ok || !contentType.startsWith('image/')) throw new Error(`Unexpected response ${response.status}`);
    return { contentType, body: Buffer.from(await response.arrayBuffer()) };
  } catch (error) {
    throw storageError(error);
  }
}

async function removeImage(image) {
  await destroyFile(image.publicId);
  await image.deleteOne();
}

// Best-effort cleanup once the owning record is gone: a storage hiccup must not
// fail a delete that already happened.
async function removeAllFor(entityType, entityId) {
  try {
    const images = await Image.find({ entityType, entityId });
    const results = await Promise.allSettled(images.map(removeImage));
    const failed = results.filter((r) => r.status === 'rejected').length;
    if (failed) console.error(`${failed} image(s) not removed for ${entityType} ${entityId}`);
  } catch (error) {
    console.error(`Image cleanup failed for ${entityType} ${entityId}:`, error.message);
  }
}

// Maps each record id to its first photo of that category, using one query for
// the whole list.
async function findPhotoIds(entityIds, entityType, category) {
  const images = await Image.find({ entityType, category, entityId: { $in: entityIds.filter(Boolean) } })
    .sort({ createdAt: 1 })
    .select('entityId')
    .lean();
  const photoIds = new Map();
  images.forEach((image) => {
    const key = String(image.entityId);
    if (!photoIds.has(key)) photoIds.set(key, image._id);
  });
  return photoIds;
}

async function withPhotoIds(records, entityType, category) {
  const photoIds = await findPhotoIds(records.map((r) => r._id), entityType, category);
  return records.map((r) => ({ ...r.toObject(), photoId: photoIds.get(String(r._id)) || null }));
}

// Adds the photos of each trip's truck and driver.
async function withTripPhotoIds(trips) {
  const [truckPhotos, driverPhotos] = await Promise.all([
    findPhotoIds(trips.map((t) => t.truckId), 'TRUCK', 'TRUCK_PHOTO'),
    findPhotoIds(trips.map((t) => t.transporterId), 'TRANSPORTER', 'DRIVER_PHOTO')
  ]);
  return trips.map((t) => ({
    ...t.toObject(),
    truckPhotoId: truckPhotos.get(String(t.truckId)) || null,
    driverPhotoId: driverPhotos.get(String(t.transporterId)) || null
  }));
}

module.exports = {
  withPhotoIds,
  withTripPhotoIds,
  uploadBuffer,
  destroyFile,
  fetchFile,
  removeImage,
  removeAllFor
};
