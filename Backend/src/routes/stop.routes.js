import { Router } from "express";
import {
  addStop,
  getAllStops,
  updateStop,
  deleteStop,
  getStopById
} from "../controllers/stop.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";



const router = Router();
router.use(verifyJWT);


router.post("/", addStop); // POST /api/stops
router.get("/", getAllStops); // GET /api/stops
router.get("/:id", getStopById); // GET /api/stops/:id
router.put("/:id", updateStop); // PUT /api/stops/:id
router.delete("/:id", deleteStop); // DELETE /api/stops/:id

export default router;
