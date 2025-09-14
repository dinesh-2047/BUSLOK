import { Router } from 'express';
import { verifyJWT } from '../middlewares/auth.middleware.js';
import { getDriverDashboard, startRide, stopRide, reportCondition } from '../controllers/driver.controller.js';

const router = Router();

router.get('/dashboard', verifyJWT, getDriverDashboard);
router.post('/start-ride', verifyJWT, startRide);
router.post('/stop-ride', verifyJWT, stopRide);
router.post('/report-condition', verifyJWT, reportCondition);

export default router;
