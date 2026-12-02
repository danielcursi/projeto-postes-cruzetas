import { Router } from 'express';
import * as materialController from '../controllers/materialController.js';
import { authenticate, requireAdmin } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import {
  idParamSchema,
  materialListQuerySchema,
  materialSchema,
  materialUpdateSchema,
  statusSchema,
} from '../validators/schemas.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.get(
  '/',
  authenticate,
  validate(materialListQuerySchema, 'query'),
  asyncHandler(materialController.list),
);
router.post(
  '/',
  authenticate,
  requireAdmin,
  validate(materialSchema),
  asyncHandler(materialController.create),
);
router.put(
  '/:id',
  authenticate,
  requireAdmin,
  validate(idParamSchema, 'params'),
  validate(materialUpdateSchema),
  asyncHandler(materialController.update),
);
router.patch(
  '/:id/status',
  authenticate,
  requireAdmin,
  validate(idParamSchema, 'params'),
  validate(statusSchema),
  asyncHandler(materialController.setStatus),
);

export default router;
