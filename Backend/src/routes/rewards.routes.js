import { Router } from 'express';
import { verifyJWT } from '../middlewares/auth.middleware.js';
import { getMyPoints, listRewards, claimReward, myClaims, myComplaints, awardTicketPoints } from '../controllers/rewards.controller.js';

const router = Router();
router.use(verifyJWT);

router.get('/points', getMyPoints);
router.get('/list', listRewards);
router.post('/claim', claimReward);
router.get('/claims', myClaims);
router.get('/my-complaints', myComplaints);
router.post('/ticket/award', awardTicketPoints);

export default router;
