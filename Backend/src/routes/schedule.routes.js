import { Router } from 'express';
import { verifyJWT } from '../middlewares/auth.middleware.js';
import { createSchedule, listSchedules, getSchedule, deleteSchedule, searchBuses } from '../controllers/schedule.controller.js';

const router = Router();
router.use(verifyJWT);

router.post('/', createSchedule);
router.get('/', listSchedules);
router.get('/search/buses', searchBuses); // query params sourceStop,destStop,at
router.get('/:id', getSchedule);
router.delete('/:id', deleteSchedule);

export default router;