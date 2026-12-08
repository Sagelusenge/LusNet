const express = require('express');
const asyncHandler = require('../utils/async-handler');
const { authenticate, allowRoles } = require('../middleware/auth');
const clientsController = require('../controllers/clients.controller');

const router = express.Router();

router.use(authenticate);
router.use((req, res, next) => {
  const roles = ['GET', 'HEAD'].includes(req.method) ? ['admin', 'manager', 'cashier', 'technician'] : ['admin', 'manager'];
  return allowRoles(...roles)(req, res, next);
});


router.get('/', asyncHandler(clientsController.listClients));
router.get('/:id', asyncHandler(clientsController.getClient));
router.post('/', asyncHandler(clientsController.createClient));
router.put('/:id', asyncHandler(clientsController.updateClient));
router.delete('/:id', asyncHandler(clientsController.deleteClient));

module.exports = router;
