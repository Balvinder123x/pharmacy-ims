import { Router } from 'express';
import * as controller from '../controllers/inventory.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { authorize } from '../middleware/role.middleware.js';
import { validateBody } from '../middleware/validate.middleware.js';
import { STAFF_ROLES } from '../config/constants.js';

const router = Router();

const quantityRule = { quantity: { required: true, type: 'number' }, note: { max: 255 } };

router.use(authenticate, authorize(...STAFF_ROLES));

router.get('/history', controller.history);
router.get('/alerts', controller.alerts);
router.post('/:id/restock', validateBody(quantityRule), controller.restock);
router.post('/:id/adjust', validateBody(quantityRule), controller.adjust);
router.post('/:id/discard', validateBody(quantityRule), controller.discardExpired);

export default router;
