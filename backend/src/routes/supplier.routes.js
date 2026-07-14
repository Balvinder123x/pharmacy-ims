import { Router } from 'express';
import * as controller from '../controllers/supplier.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { authorize } from '../middleware/role.middleware.js';
import { validateBody } from '../middleware/validate.middleware.js';
import { STAFF_ROLES } from '../config/constants.js';

const router = Router();

const rules = {
  name: { required: true, min: 2, max: 120 },
  contactPerson: { max: 100 },
  email: { email: true },
  phone: { max: 20 },
  address: { max: 255 },
};

router.use(authenticate, authorize(...STAFF_ROLES)); // suppliers are staff-only

router.get('/', controller.list);
router.get('/:id', controller.getOne);
router.post('/', validateBody(rules), controller.create);
router.put('/:id', validateBody(rules), controller.update);
router.delete('/:id', controller.remove);

export default router;
