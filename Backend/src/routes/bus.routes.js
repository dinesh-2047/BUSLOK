import express from "express";
import {
  addBus,
  getAllBuses,
  getBusById,
  updateBus,
  deleteBus,
  assignBus,
  unassignBus,
} from "../controllers/bus.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";

const router = express.Router();

router.use(verifyJWT)

// Creation endpoints (support legacy /add and RESTful root POST)
router.post("/add", addBus);
router.post("/", addBus); // frontend uses POST /api/v1/buses
router.get("/", getAllBuses); // GET /api/buses
router.get("/:id", getBusById); // GET /api/buses/:id
router.put("/update/:id", updateBus); // PUT /api/buses/:id
router.delete("/delete/:id", deleteBus); // legacy delete
router.delete("/:id", deleteBus); // DELETE /api/buses/:id (alias for admin UI)
router.post('/:id/assign', assignBus);
router.post('/:id/unassign', unassignBus);

// Real-time location update
import { updateBusLocation } from "../controllers/bus.controller.js";
router.post("/:id/location", updateBusLocation); // POST /api/buses/:id/location

export default router;
