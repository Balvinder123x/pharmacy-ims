import { Router } from 'express';
import * as controller from '../controllers/auth.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { authorize } from '../middleware/role.middleware.js';
import { validateBody } from '../middleware/validate.middleware.js';
import { ROLES } from '../config/constants.js';

const router = Router();

router.post(
  '/register',
  validateBody({
    name: { required: true, min: 2, max: 100 },
    email: { required: true, email: true },
    password: { required: true, min: 8, max: 72 },
    phone: { max: 20 },
    address: { max: 255 },
  }),
  controller.register
);

router.post(
  '/login',
  validateBody({
    email: { required: true, email: true },
    password: { required: true },
  }),
  controller.login
);

router.get('/me', authenticate, controller.me);

router.post(
  '/staff',
  authenticate,
  authorize(ROLES.ADMIN),
  validateBody({
    name: { required: true, min: 2 },
    email: { required: true, email: true },
    password: { required: true, min: 8 },
    role: { required: true, enum: [ROLES.ADMIN, ROLES.PHARMACIST] },
  }),
  controller.createStaff
);

export default router;
