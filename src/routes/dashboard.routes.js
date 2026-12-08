const { authenticate, allowRoles } = require('../middleware/auth');
const express = require('express');
const asyncHandler = require('../utils/async-handler');
const dashboardController = require('../controllers/dashboard.controller');

const router = express.Router();

router.use(authenticate);
router.use((req, res, next) => {
  const roles = ['GET', 'HEAD'].includes(req.method) ? ['admin', 'manager', 'cashier'] : ['admin', 'manager'];
  return allowRoles(...roles)(req, res, next);
});


router.get('/summary', asyncHandler(dashboardController.getSummary));

module.exports = router;
