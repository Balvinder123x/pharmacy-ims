import { Router } from 'express';
import * as controller from '../controllers/category.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { authorize } from '../middleware/role.middleware.js';
import { validateBody } from '../middleware/validate.middleware.js';
import { STAFF_ROLES } from '../config/constants.js';

const router = Router();

const rules = { name: { required: true, min: 2, max: 80 }, description: { max: 255 } };

router.get('/', authenticate, controller.list);
router.post('/', authenticate, authorize(...STAFF_ROLES), validateBody(rules), controller.create);
router.put('/:id', authenticate, authorize(...STAFF_ROLES), validateBody(rules), controller.update);
router.delete('/:id', authenticate, authorize(...STAFF_ROLES), controller.remove);

export default router;
