const express = require('express');
const asyncHandler = require('../utils/async-handler');
const { authenticate, allowRoles } = require('../middleware/auth');
const invoicesController = require('../controllers/invoices.controller');

const router = express.Router();

router.use(authenticate);
router.use((req, res, next) => {
  const roles = ['GET', 'HEAD'].includes(req.method) ? ['admin', 'manager', 'cashier'] : ['admin', 'manager', 'cashier'];
  return allowRoles(...roles)(req, res, next);
});


router.get('/', asyncHandler(invoicesController.listInvoices));
router.get('/unpaid', asyncHandler(invoicesController.listUnpaidInvoices));
router.post('/monthly', asyncHandler(invoicesController.createMonthlyInvoice));
router.put('/:id', asyncHandler(invoicesController.updateInvoice));
router.delete('/:id', asyncHandler(invoicesController.deleteInvoice));
router.post('/mark-late', asyncHandler(invoicesController.markLateInvoices));

module.exports = router;
