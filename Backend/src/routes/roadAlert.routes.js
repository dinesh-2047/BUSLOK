import { Router } from 'express';
import { verifyJWT } from '../middlewares/auth.middleware.js';
import multer from 'multer';
import {
  createRoadAlert,
  listRoadAlerts,
  getRoadAlert,
  updateRoadAlert,
  deleteRoadAlert,
  verifyRoadAlert
} from '../controllers/roadAlert.controller.js';
import { upvoteRoadAlert, downvoteRoadAlert } from '../controllers/roadAlert.controller.js';

const upload = multer({ dest: 'public/temp' });
const router = Router();

router.get('/', listRoadAlerts);
router.get('/:id', getRoadAlert);

// Authenticated routes
router.post('/', verifyJWT, upload.single('image'), createRoadAlert);
router.patch('/:id', verifyJWT, upload.single('image'), updateRoadAlert);
router.delete('/:id', verifyJWT, deleteRoadAlert);
router.patch('/:id/verify', verifyJWT, verifyRoadAlert);
router.post('/:id/upvote', verifyJWT, upvoteRoadAlert);
router.post('/:id/downvote', verifyJWT, downvoteRoadAlert);

export default router;
