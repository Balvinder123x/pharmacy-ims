import { Router } from 'express';
import * as controller from '../controllers/dashboard.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { authorize } from '../middleware/role.middleware.js';
import { STAFF_ROLES } from '../config/constants.js';

const router = Router();

router.get('/', authenticate, authorize(...STAFF_ROLES), controller.summary);

export default router;
