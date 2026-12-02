import { Router } from 'express';
import * as reportController from '../controllers/reportController.js';
import {
  authenticate,
  requireReportExport,
  requireReportView,
} from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import { reportQuerySchema } from '../validators/schemas.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.use(authenticate);

router.get(
  '/history',
  requireReportView,
  validate(reportQuerySchema, 'query'),
  asyncHandler(reportController.history),
);
router.get(
  '/history/export',
  requireReportExport,
  validate(reportQuerySchema, 'query'),
  asyncHandler(reportController.exportExcel),
);

export default router;
