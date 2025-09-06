import express from "express";
import {
  addBus,
  getAllBuses,
  getBusById,
  updateBus,
  deleteBus,
} from "../controllers/bus.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";

const router = express.Router();

router.use(verifyJWT)

// Create a new bus
router.post("/add-bus", addBus);
router.get("/buses", getAllBuses);
router.get("/:id", getBusById);
router.put("/udpate/:id", updateBus);
router.delete("/delete/:id", deleteBus);

export default router;
