const express = require('express');
const asyncHandler = require('../utils/async-handler');
const { authenticate, allowRoles } = require('../middleware/auth');
const paymentsController = require('../controllers/payments.controller');

const router = express.Router();

router.use(authenticate);
router.use((req, res, next) => {
  const roles = ['GET', 'HEAD'].includes(req.method) ? ['admin', 'manager', 'cashier'] : ['admin', 'manager', 'cashier'];
  return allowRoles(...roles)(req, res, next);
});


router.get('/', asyncHandler(paymentsController.listPayments));
router.post('/', asyncHandler(paymentsController.registerPayment));
router.put('/:id', asyncHandler(paymentsController.updatePayment));
router.delete('/:id', asyncHandler(paymentsController.deletePayment));

module.exports = router;
