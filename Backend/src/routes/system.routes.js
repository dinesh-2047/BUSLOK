import { Router } from "express";
import { getSystemStats } from "../controllers/system.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";

const router = Router();
router.use(verifyJWT);
router.get('/stats', getSystemStats);

export default router;
