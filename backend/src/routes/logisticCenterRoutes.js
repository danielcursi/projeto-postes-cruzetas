import { Router } from 'express';
import * as centerController from '../controllers/logisticCenterController.js';
import { authenticate, requireAdmin } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import {
  centerListQuerySchema,
  idParamSchema,
  logisticCenterSchema,
  logisticCenterUpdateSchema,
  statusSchema,
} from '../validators/schemas.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.get(
  '/',
  authenticate,
  validate(centerListQuerySchema, 'query'),
  asyncHandler(centerController.list),
);
router.post(
  '/',
  authenticate,
  requireAdmin,
  validate(logisticCenterSchema),
  asyncHandler(centerController.create),
);
router.put(
  '/:id',
  authenticate,
  requireAdmin,
  validate(idParamSchema, 'params'),
  validate(logisticCenterUpdateSchema),
  asyncHandler(centerController.update),
);
router.patch(
  '/:id/status',
  authenticate,
  requireAdmin,
  validate(idParamSchema, 'params'),
  validate(statusSchema),
  asyncHandler(centerController.setStatus),
);

export default router;
