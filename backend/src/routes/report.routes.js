import { Router } from 'express';
import * as controller from '../controllers/report.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { authorize } from '../middleware/role.middleware.js';
import { STAFF_ROLES } from '../config/constants.js';

const router = Router();

router.use(authenticate, authorize(...STAFF_ROLES));

router.get('/sales', controller.sales);
router.get('/sales/export', controller.salesCsv);
router.get('/inventory', controller.inventory);
router.get('/inventory/export', controller.inventoryCsv);

export default router;
