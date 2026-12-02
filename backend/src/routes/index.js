import { Router } from 'express';
import authRoutes from './authRoutes.js';
import userRoutes from './userRoutes.js';
import regionRoutes from './regionRoutes.js';
import logisticCenterRoutes from './logisticCenterRoutes.js';
import cityRoutes from './cityRoutes.js';
import materialRoutes from './materialRoutes.js';
import countRoutes from './countRoutes.js';
import reportRoutes from './reportRoutes.js';
import dashboardRoutes from './dashboardRoutes.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/regions', regionRoutes);
router.use('/logistic-centers', logisticCenterRoutes);
router.use('/cities', cityRoutes);
router.use('/materials', materialRoutes);
router.use('/counts', countRoutes);
router.use('/reports', reportRoutes);
router.use('/dashboard', dashboardRoutes);

export default router;
