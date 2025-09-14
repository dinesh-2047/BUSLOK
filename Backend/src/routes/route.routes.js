import { Router } from "express";
import {
  createRoute,
  getAllRoutes,
  updateRoute,
  deleteRoute,
  getRouteById,
  getRoutePolyline
} from "../controllers/route.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";

const router = Router();

router.use(verifyJWT)


router.post("/", createRoute); // POST /api/routes
router.get("/", getAllRoutes); // GET /api/routes
router.get("/:id", getRouteById); // GET /api/routes/:id
router.get("/:id/polyline", getRoutePolyline); // GET /api/routes/:id/polyline
router.put("/:id", updateRoute); // PUT /api/routes/:id
router.delete("/:id", deleteRoute); // DELETE /api/routes/:id

export default router;
