const express = require('express');
const asyncHandler = require('../utils/async-handler');
const { authenticate, allowRoles } = require('../middleware/auth');
const documentsController = require('../controllers/documents.controller');

const router = express.Router();

router.use(authenticate);
router.use((req, res, next) => {
  const roles = ['GET', 'HEAD'].includes(req.method) ? ['admin', 'manager', 'technician'] : ['admin', 'manager', 'technician'];
  return allowRoles(...roles)(req, res, next);
});


router.get('/', asyncHandler(documentsController.listDocuments));
router.post('/', asyncHandler(documentsController.createDocument));

module.exports = router;
