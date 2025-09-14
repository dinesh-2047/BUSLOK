import { Router } from 'express';
import { verifyJWT } from '../middlewares/auth.middleware.js';
import { getConductorDashboard, updatePassengerCount } from '../controllers/conductor.controller.js';

const router = Router();
router.get('/dashboard', verifyJWT, getConductorDashboard);
router.post('/update-count', verifyJWT, updatePassengerCount);
export default router;
