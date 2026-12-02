import { Router } from 'express';
import * as userController from '../controllers/userController.js';
import { authenticate, requireAdmin } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import {
  createUserSchema,
  idParamSchema,
  statusSchema,
  updateUserSchema,
  userListQuerySchema,
} from '../validators/schemas.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.use(authenticate, requireAdmin);

router.get('/', validate(userListQuerySchema, 'query'), asyncHandler(userController.list));
router.post('/', validate(createUserSchema), asyncHandler(userController.create));
router.put(
  '/:id',
  validate(idParamSchema, 'params'),
  validate(updateUserSchema),
  asyncHandler(userController.update),
);
router.patch(
  '/:id/status',
  validate(idParamSchema, 'params'),
  validate(statusSchema),
  asyncHandler(userController.setStatus),
);

export default router;
