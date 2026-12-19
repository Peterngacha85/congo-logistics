const Image = require('../models/Image');
const Trip = require('../models/Trip');
const Truck = require('../models/Truck');
const Transporter = require('../models/Transporter');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const auditService = require('../services/auditService');
const imageService = require('../services/imageService');
const { ROLES, TRIP_STATUS, AUDIT_ACTIONS, SOCKET_EVENTS, IMAGE_CATEGORIES } = require('../config/constants');
const { emitToAdminsAndBranch } = require('../config/socket');

const MAX_IMAGES_PER_CATEGORY = 10;

const MODELS = { TRIP: Trip, TRUCK: Truck, TRANSPORTER: Transporter, USER: User };

const sameId = (a, b) => !!a && !!b && String(a) === String(b);

// Mirrors who can already see / submit each kind of record: trips are scoped to
// the branch, trucks and drivers follow their list endpoints' visibility rule.
function getPermissions(user, entityType, entity) {
  if (user.role === ROLES.SUPER_ADMIN) return { canView: true, canUpload: true };

  if (entityType === 'TRIP') {
    const own = sameId(entity.branchId, user.branchId);
    return { canView: own, canUpload: own };
  }
  if (entityType === 'USER') {
    const self = sameId(entity._id, user.userId);
    return { canView: self || sameId(entity.branchId, user.branchId), canUpload: self };
  }

  const branchIds = entityType === 'TRUCK' ? [entity.branchId].filter(Boolean) : entity.branchIds;
  const isCreator = sameId(entity.createdBy, user.userId);
  const isApproved = entity.approvalStatus === 'APPROVED';
  const inBranch = branchIds.some((id) => sameId(id, user.branchId));
  return {
    canView: isCreator || (isApproved && (inBranch || branchIds.length === 0)),
    canUpload: isCreator || (isApproved && inBranch)
  };
}

function getUploadCategories(entityType, entity, canUpload) {
  if (!canUpload) return [];
  return IMAGE_CATEGORIES[entityType].filter(
    (category) =>
      category !== 'PAYMENT_PROOF' || [TRIP_STATUS.INVOICED, TRIP_STATUS.PAID].includes(entity.status)
  );
}

// Managers can remove their own uploads, but a paid trip's documents are kept as
// evidence - only a Super Admin can remove those.
function canDeleteImage(user, image, entity, canUpload) {
  if (user.role === ROLES.SUPER_ADMIN) return true;
  if (image.entityType === 'USER') return canUpload;
  if (image.entityType === 'TRIP' && entity.status === TRIP_STATUS.PAID) return false;
  return canUpload && sameId(image.uploadedBy, user.userId);
}

async function loadEntity(req, entityType, entityId) {
  if (!Object.hasOwn(MODELS, entityType)) {
    throw ApiError.badRequest('INVALID_ENTITY_TYPE', 'Images are not supported for this record');
  }
  const entity = await MODELS[entityType].findById(entityId);
  if (!entity || entity.isDeleted) throw ApiError.notFound('RECORD_NOT_FOUND', 'Record not found');

  const permissions = getPermissions(req.user, entityType, entity);
  if (!permissions.canView) {
    throw ApiError.forbidden('CROSS_BRANCH_ACCESS', "You don't have access to this data");
  }
  return { entity, ...permissions };
}

async function loadImage(req) {
  const image = await Image.findById(req.params.imageId);
  if (!image) throw ApiError.notFound('IMAGE_NOT_FOUND', 'Image not found');
  return { image, ...(await loadEntity(req, image.entityType, image.entityId)) };
}

function toJSON(image, canDelete) {
  return {
    _id: image._id,
    category: image.category,
    uploadedByName: image.uploadedByName,
    createdAt: image.createdAt,
    canDelete
  };
}

async function recordChange(req, image, entity, verb) {
  const { entityType, entityId, category } = image;
  await auditService.log({
    entityType,
    entityId,
    action: AUDIT_ACTIONS.UPDATE,
    user: req.user,
    branchId: entity.branchId || entity.branchIds?.[0] || null,
    description: `Image ${verb}: ${category.replace('_', ' ').toLowerCase()}`
  });
  if (entityType === 'TRIP') {
    emitToAdminsAndBranch(entity.branchId, SOCKET_EVENTS.TRIP_UPDATED, {
      tripId: entity._id,
      tripNumber: entity.tripNumber,
      branchId: entity.branchId
    });
  }
}

// GET /images/:entityType/:entityId
const listImages = asyncHandler(async (req, res) => {
  const { entityType, entityId } = req.params;
  const { entity, canUpload } = await loadEntity(req, entityType, entityId);
  const images = await Image.find({ entityType, entityId }).sort({ createdAt: 1 });
  res.json({
    success: true,
    data: images.map((image) => toJSON(image, canDeleteImage(req.user, image, entity, canUpload))),
    uploadCategories: getUploadCategories(entityType, entity, canUpload)
  });
});

// Runs before the file is parsed, so unauthorized uploads are never buffered.
const authorizeUpload = asyncHandler(async (req, res, next) => {
  const { entityType, entityId, category } = req.params;
  const { entity, canUpload } = await loadEntity(req, entityType, entityId);

  if (!canUpload) {
    throw ApiError.forbidden('INSUFFICIENT_PERMISSION', "You don't have permission to add images here");
  }
  if (!getUploadCategories(entityType, entity, canUpload).includes(category)) {
    throw ApiError.badRequest('INVALID_IMAGE_CATEGORY', 'This type of image cannot be added to this record');
  }
  if (category !== 'PROFILE_PHOTO') {
    const count = await Image.countDocuments({ entityType, entityId, category });
    if (count >= MAX_IMAGES_PER_CATEGORY) {
      throw ApiError.badRequest('TOO_MANY_IMAGES', `You can add up to ${MAX_IMAGES_PER_CATEGORY} images of this type`);
    }
  }
  req.imageEntity = entity;
  next();
});

// POST /images/:entityType/:entityId/:category (multipart, field "image")
const uploadImage = asyncHandler(async (req, res) => {
  const { entityType, entityId, category } = req.params;
  const entity = req.imageEntity;
  const file = await imageService.uploadBuffer(req.file.buffer, entityType);

  let image;
  try {
    image = await Image.create({
      entityType,
      entityId,
      category,
      publicId: file.public_id,
      version: file.version,
      format: file.format,
      bytes: file.bytes,
      uploadedBy: req.user.userId,
      uploadedByName: `${req.user.firstName || ''} ${req.user.lastName || ''}`.trim()
    });
  } catch (error) {
    await imageService.destroyFile(file.public_id).catch(() => {});
    throw error;
  }

  // A user has a single profile photo: point at the new one, then drop the old.
  if (category === 'PROFILE_PHOTO') {
    await User.updateOne({ _id: entityId }, { profileImageId: image._id });
    const previous = await Image.find({ entityType, entityId, category, _id: { $ne: image._id } });
    await Promise.allSettled(previous.map(imageService.removeImage));
  }

  await recordChange(req, image, entity, 'added');
  res.status(201).json({ success: true, message: 'Image uploaded', data: toJSON(image, true) });
});

// GET /images/:imageId/file?size=thumb
const getImageFile = asyncHandler(async (req, res) => {
  const { image } = await loadImage(req);
  const { contentType, body } = await imageService.fetchFile(image, { thumbnail: req.query.size === 'thumb' });
  res.set({
    'Content-Type': contentType,
    'Cache-Control': 'private, max-age=3600',
    // Lets the dev client (localhost:3000) show images served from localhost:5000.
    'Cross-Origin-Resource-Policy': 'same-site'
  });
  res.send(body);
});

// DELETE /images/:imageId
const deleteImage = asyncHandler(async (req, res) => {
  const { image, entity, canUpload } = await loadImage(req);
  if (!canDeleteImage(req.user, image, entity, canUpload)) {
    throw ApiError.forbidden('INSUFFICIENT_PERMISSION', "You don't have permission to delete this image");
  }

  await imageService.removeImage(image);
  if (image.category === 'PROFILE_PHOTO') {
    await User.updateOne({ _id: image.entityId, profileImageId: image._id }, { profileImageId: null });
  }

  await recordChange(req, image, entity, 'deleted');
  res.json({ success: true, message: 'Image deleted' });
});

module.exports = { listImages, authorizeUpload, uploadImage, getImageFile, deleteImage };
