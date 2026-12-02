import { Router } from 'express';
import * as cityController from '../controllers/cityController.js';
import { authenticate, requireAdmin } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import {
  cityListQuerySchema,
  citySchema,
  cityUpdateSchema,
  idParamSchema,
  statusSchema,
} from '../validators/schemas.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.get(
  '/',
  authenticate,
  validate(cityListQuerySchema, 'query'),
  asyncHandler(cityController.list),
);
router.post('/', authenticate, requireAdmin, validate(citySchema), asyncHandler(cityController.create));
router.put(
  '/:id',
  authenticate,
  requireAdmin,
  validate(idParamSchema, 'params'),
  validate(cityUpdateSchema),
  asyncHandler(cityController.update),
);
router.patch(
  '/:id/status',
  authenticate,
  requireAdmin,
  validate(idParamSchema, 'params'),
  validate(statusSchema),
  asyncHandler(cityController.setStatus),
);

export default router;
