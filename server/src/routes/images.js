const express = require('express');
const imageController = require('../controllers/imageController');
const { requireAuth } = require('../middleware/auth');
const { uploadImage } = require('../middleware/upload');

const router = express.Router();

router.use(requireAuth);

router.get('/:imageId/file', imageController.getImageFile);
router.get('/:entityType/:entityId', imageController.listImages);
router.post('/:entityType/:entityId/:category', imageController.authorizeUpload, uploadImage, imageController.uploadImage);
router.delete('/:imageId', imageController.deleteImage);

module.exports = router;
