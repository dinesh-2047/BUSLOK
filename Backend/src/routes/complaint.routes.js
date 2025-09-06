
import express from 'express';
import {
  createComplaint,
  updateComplaint,
  deleteComplaint,
  getComplaint,
  getAllComplaints
} from '../controllers/complaint.controller.js';
import { upload } from '../middlewares/multer.middleware.js';
import { verifyJWT } from '../middlewares/auth.middleware.js';

const router = express.Router();

router.use(verifyJWT)

// Create a new complaint (with file upload)
router.post(
  '/create',
  upload.fields([
    { name: 'itemPhoto', maxCount: 1 },
    { name: 'audioRecording', maxCount: 1 }
  ]),
  createComplaint
);

// Update a complaint by ID (with file upload)
router.put(
  '/update/:id',
  upload.fields([
    { name: 'itemPhoto', maxCount: 1 },
    { name: 'audioRecording', maxCount: 1 }
  ]),
  updateComplaint
);


router.delete('/delete/:id', deleteComplaint);
router.get('/:id', getComplaint);
router.get('/', getAllComplaints);

export default router;
