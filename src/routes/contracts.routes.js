const express = require('express');
const asyncHandler = require('../utils/async-handler');
const { authenticate, allowRoles } = require('../middleware/auth');
const contractsController = require('../controllers/contracts.controller');

const router = express.Router();

router.use(authenticate);
router.use((req, res, next) => {
  const roles = ['GET', 'HEAD'].includes(req.method) ? ['admin', 'manager', 'cashier', 'technician'] : ['admin', 'manager'];
  return allowRoles(...roles)(req, res, next);
});


router.get('/', asyncHandler(contractsController.listContracts));
router.get('/balances', asyncHandler(contractsController.listContractBalances));
router.get('/equipment-status', asyncHandler(contractsController.listEquipmentStatus));
router.get('/:id', asyncHandler(contractsController.getContract));
router.post('/', asyncHandler(contractsController.createContract));
router.put('/:id', asyncHandler(contractsController.updateContract));
router.delete('/:id', asyncHandler(contractsController.deleteContract));
router.delete('/:id/signature', allowRoles('admin'), asyncHandler(contractsController.clearClientSignature));
router.patch('/:id/status', asyncHandler(contractsController.updateContractStatus));
router.patch('/:id/deadline', allowRoles('admin', 'manager'), asyncHandler(async (req, res) => {
  await require('../services/deadline-correction.service').correctDeadline(req.params.id, req.body, req.user.id);
  res.json({ success: true, message: 'Échéance corrigée' });
}));
router.post('/:id/suspend', asyncHandler(contractsController.suspendContract));
router.post('/:id/restore', asyncHandler(contractsController.restoreContract));

module.exports = router;
