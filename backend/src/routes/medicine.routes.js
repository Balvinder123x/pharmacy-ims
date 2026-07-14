import { Router } from 'express';
import * as controller from '../controllers/medicine.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { authorize } from '../middleware/role.middleware.js';
import { uploadImage } from '../middleware/upload.middleware.js';
import { validateBody } from '../middleware/validate.middleware.js';
import { STAFF_ROLES } from '../config/constants.js';

const router = Router();

const medicineRules = {
  name: { required: true, min: 2, max: 150 },
  batchNumber: { required: true, min: 1, max: 60 },
  categoryId: { required: true, type: 'number', min: 1 },
  price: { required: true, type: 'number', min: 0 },
  expiryDate: { required: true },
};

// Every signed-in user can browse the catalogue; only staff can change it.
router.get('/', authenticate, controller.list);
router.get('/:id', authenticate, controller.getOne);

router.post(
  '/',
  authenticate,
  authorize(...STAFF_ROLES),
  uploadImage,                       // parses multipart/form-data before validation
  validateBody({ ...medicineRules, stock: { type: 'number', min: 0 } }),
  controller.create
);

router.put(
  '/:id',
  authenticate,
  authorize(...STAFF_ROLES),
  uploadImage,
  validateBody(medicineRules),
  controller.update
);

router.delete('/:id', authenticate, authorize(...STAFF_ROLES), controller.remove);

export default router;
