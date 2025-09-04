
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { Bus } from "../models/bus.model.js";
import { Route } from "../models/route.model.js";
import { User } from "../models/user.model.js";

/**
 * @desc Create a new bus
 * @route POST /api/buses
 */
export const addBus = asyncHandler(async (req, res) => {
  if (req?.user?.role !== "admin") {
    throw new ApiError(403, "Only admin can add buses");
  }
  const { number, route, driver, conductor, capacity } = req.body;

  if (!number || !route || !driver || !conductor) {
    throw new ApiError(400, "Bus number, route, driver, and conductor are required");
  }

  // Check if route exists
  const routeExists = await Route.findById(route);
  if (!routeExists) throw new ApiError(404, "Route not found");

  // Check if driver & conductor exist
  const driverUser = await User.findById(driver);
  if (!driverUser) throw new ApiError(404, "Driver not found");

  const conductorUser = await User.findById(conductor);
  if (!conductorUser) throw new ApiError(404, "Conductor not found");

  // Create bus
  const bus = await Bus.create({
    number,
    route,
    driver,
    conductor,
    capacity,
  });

  res.status(201).json(new ApiResponse(201, bus, "Bus created successfully"));
});



/**
 * @desc Get all buses
 * @route GET /api/buses
 */
export const getAllBuses = asyncHandler(async (req, res) => {
  const buses = await Bus.find()
    .populate("route", "name sourceTime destinationTime")
    .populate("driver", "name email role")
    .populate("conductor", "name email role");

  res.status(200).json(new ApiResponse(200, buses, "Buses fetched successfully"));
});




/**
 * @desc Get a single bus by ID
 * @route GET /api/buses/:id
 */
export const getBusById = asyncHandler(async (req, res) => {
  const bus = await Bus.findById(req.params.id)
    .populate("route", "name stops sourceTime destinationTime")
    .populate("driver", "name email role")
    .populate("conductor", "name email role");

  if (!bus) throw new ApiError(404, "Bus not found");

  res.status(200).json(new ApiResponse(200, bus, "Bus fetched successfully"));
});




/**
 * @desc Update bus
 * @route PUT /api/buses/:id
 */
export const updateBus = asyncHandler(async (req, res) => {
  if (req?.user?.role !== "admin") {
    throw new ApiError(403, "Only admin can update buses");
  }
  const { number, route, driver, conductor, capacity, isActive } = req.body;

  const bus = await Bus.findById(req.params.id);
  if (!bus) throw new ApiError(404, "Bus not found");

  if (number) bus.number = number;
  if (route) {
    const routeExists = await Route.findById(route);
    if (!routeExists) throw new ApiError(404, "Route not found");
    bus.route = route;
  }
  if (driver) {
    const driverUser = await User.findById(driver);
    if (!driverUser) throw new ApiError(404, "Driver not found");
    bus.driver = driver;
  }
  if (conductor) {
    const conductorUser = await User.findById(conductor);
    if (!conductorUser) throw new ApiError(404, "Conductor not found");
    bus.conductor = conductor;
  }
  if (capacity !== undefined) bus.capacity = capacity;
  if (isActive !== undefined) bus.isActive = isActive;

  await bus.save();

  res.status(200).json(new ApiResponse(200, bus, "Bus updated successfully"));
});




/**
 * @desc Delete bus
 * @route DELETE /api/buses/:id
 */
export const deleteBus = asyncHandler(async (req, res) => {
  if (req?.user?.role !== "admin") {
    throw new ApiError(403, "Only admin can delete buses");
  }
  const bus = await Bus.findById(req.params.id);
  if (!bus) throw new ApiError(404, "Bus not found");

  await bus.deleteOne();

  res.status(200).json(new ApiResponse(200, {}, "Bus deleted successfully"));
});





/**
 * @desc Update bus real-time location
 * @route POST /api/buses/:id/location
 */
export const updateBusLocation = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { lat, lng } = req.body;
  if (!lat || !lng) {
    throw new ApiError(400, "Latitude and longitude are required");
  }
  const bus = await Bus.findById(id);
  if (!bus) throw new ApiError(404, "Bus not found");
  bus.currentLocation = { lat, lng, updatedAt: new Date() };
  await bus.save();
  res.status(200).json(new ApiResponse(200, bus.currentLocation, "Bus location updated"));
});