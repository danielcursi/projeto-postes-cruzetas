import { Router } from 'express';
import * as countController from '../controllers/countController.js';
import { authenticate } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import {
  countListQuerySchema,
  createCountSchema,
  idParamSchema,
} from '../validators/schemas.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.use(authenticate);

router.get('/', validate(countListQuerySchema, 'query'), asyncHandler(countController.list));
router.post('/', validate(createCountSchema), asyncHandler(countController.create));
router.get('/:id', validate(idParamSchema, 'params'), asyncHandler(countController.detail));

export default router;
