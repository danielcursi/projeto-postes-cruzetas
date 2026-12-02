import { Router } from 'express';
import * as regionController from '../controllers/regionController.js';
import { authenticate, requireAdmin } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import {
  idParamSchema,
  listQuerySchema,
  regionSchema,
  regionUpdateSchema,
  statusSchema,
} from '../validators/schemas.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.get(
  '/',
  authenticate,
  validate(listQuerySchema, 'query'),
  asyncHandler(regionController.list),
);
router.post('/', authenticate, requireAdmin, validate(regionSchema), asyncHandler(regionController.create));
router.put(
  '/:id',
  authenticate,
  requireAdmin,
  validate(idParamSchema, 'params'),
  validate(regionUpdateSchema),
  asyncHandler(regionController.update),
);
router.patch(
  '/:id/status',
  authenticate,
  requireAdmin,
  validate(idParamSchema, 'params'),
  validate(statusSchema),
  asyncHandler(regionController.setStatus),
);

export default router;
