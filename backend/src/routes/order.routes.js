import { Router } from 'express';
import * as controller from '../controllers/order.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { authorize } from '../middleware/role.middleware.js';
import { validateBody } from '../middleware/validate.middleware.js';
import { ROLES, STAFF_ROLES, ORDER_STATUS } from '../config/constants.js';

const router = Router();

router.use(authenticate);

// The service scopes this to the caller's own orders when they are a CUSTOMER.
router.get('/', controller.list);
router.get('/:id', controller.getOne);
router.get('/:id/invoice', controller.invoice);

router.post('/', authorize(ROLES.CUSTOMER), controller.create);

router.patch(
  '/:id/status',
  authorize(...STAFF_ROLES),
  validateBody({ status: { required: true, enum: Object.values(ORDER_STATUS) } }),
  controller.updateStatus
);

export default router;
