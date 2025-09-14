import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { User } from "../models/user.model.js";
import { Bus } from "../models/bus.model.js";
import { Route } from "../models/route.model.js";
import { Stop } from "../models/stop.model.js";
import { Complaint } from "../models/complaint.model.js";

export const getSystemStats = asyncHandler(async (req, res) => {
  // Basic counts; for performance we can run in parallel
  const [totalUsers, drivers, conductors, buses, activeBuses, routes, stops, complaints] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ role: "driver" }),
    User.countDocuments({ role: "conductor" }),
    Bus.countDocuments(),
    Bus.countDocuments({ isActive: true }),
    Route.countDocuments(),
    Stop.countDocuments(),
    Complaint.countDocuments()
  ]);

  return res.status(200).json(new ApiResponse(200, {
    users: totalUsers,
    drivers,
    conductors,
    buses,
    activeBuses,
    routes,
    stops,
    complaints
  }, "System stats fetched"));
});
