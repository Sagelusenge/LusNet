const express = require('express');
const asyncHandler = require('../utils/async-handler');
const { authenticate, allowRoles } = require('../middleware/auth');
const controller = require('../controllers/correspondences.controller');

const router = express.Router();
router.use(authenticate, allowRoles('admin', 'manager'));
router.get('/', asyncHandler(controller.list));
router.post('/', asyncHandler(controller.create));
router.delete('/:id', asyncHandler(controller.remove));
module.exports = router;
