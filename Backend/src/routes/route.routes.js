import { Router } from "express";
import {
  createRoute,
  getAllRoutes,
  updateRoute,
  deleteRoute,
  getRouteById
} from "../controllers/route.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";

const router = Router();

router.use(verifyJWT)

router.post("/create", createRoute); // Add Route
router.post("/:id", getRouteById); 
router.get("/", getAllRoutes); // Get Routes
router.put("/update/:id", updateRoute); // Update Route
router.delete("/delete/:id", deleteRoute); // Delete Route

export default router;
