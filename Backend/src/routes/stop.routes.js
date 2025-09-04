import { Router } from "express";
import {
  addStop,
  getAllStops,
  updateStop,
  deleteStop,
} from "../controllers/stop.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";



const router = Router();
router.use(verifyJWT);

router.post("/add", addStop); // Add Stop
router.get("/", getAllStops); // Get Stops
router.put("/update/:id", updateStop); // Update Stop
router.delete("/delete/:id", deleteStop); // Delete Stop

export default router;
