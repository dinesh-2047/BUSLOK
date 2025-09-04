import { Route } from "../models/route.model.js";
import { Stop } from "../models/stop.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { ApiError } from "../utils/ApiError.js";

// ---------------- Utility: Haversine formula to calculate distance ----------------
const toRad = (value) => (value * Math.PI) / 180;

const getDistanceKm = (lat1, lon1, lat2, lon2) => {
  const R = 6371; // Earth radius in km
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c; // Distance in KM
};

// ---------------- Utility: Time distribution ----------------
const distributeTimes = async (stops, sourceTime, destinationTime) => {
  if (!stops || stops.length < 2) {
    throw new ApiError(400, "At least 2 stops are required");
  }

  // convert times to minutes
  const [sh, sm] = sourceTime.split(":").map(Number);
  const [dh, dm] = destinationTime.split(":").map(Number);

  const startMins = sh * 60 + sm;
  const endMins = dh * 60 + dm;

  if (endMins <= startMins) {
    throw new ApiError(400, "Destination time must be after source time");
  }

  const totalMins = endMins - startMins;

  // get stop details (lat/lng)
  const stopIds = stops.map((s) => s.stop);
  const stopDocs = await Stop.find({ _id: { $in: stopIds } });

  if (stopDocs.length !== stopIds.length) {
    throw new ApiError(400, "Some stops not found in database");
  }

  // create a map for quick lookup
  const stopMap = {};
  stopDocs.forEach((s) => (stopMap[s._id.toString()] = s));

  // calculate distances between consecutive stops
  let distances = [];
  let totalDistance = 0;

  for (let i = 0; i < stops.length - 1; i++) {
    const curr = stopMap[stops[i].stop.toString()];
    const next = stopMap[stops[i + 1].stop.toString()];

    if (!curr || !next) continue;

    const dist = getDistanceKm(curr.lat, curr.lng, next.lat, next.lng);
    distances.push(dist);
    totalDistance += dist;
  }

  if (totalDistance === 0) {
    throw new ApiError(400, "Invalid stops or same location for all stops");
  }

  // assign times
  let result = [];
  let elapsed = 0;

  result.push({ stop: stops[0].stop, time: sourceTime }); // source

  for (let i = 1; i < stops.length - 1; i++) {
    elapsed += distances[i - 1];
    const proportion = elapsed / totalDistance;
    const stopMins = startMins + Math.round(proportion * totalMins);

    const h = String(Math.floor(stopMins / 60)).padStart(2, "0");
    const m = String(stopMins % 60).padStart(2, "0");

    result.push({ stop: stops[i].stop, time: `${h}:${m}` });
  }

  result.push({ stop: stops[stops.length - 1].stop, time: destinationTime }); // destination
  return result;
};

// ---------------- Controllers ----------------

// Create route
export const createRoute = asyncHandler(async (req, res) => {
  if (req?.user?.role !== "admin") {
    throw new ApiError(403, "Only admin can create routes");
  }
  let { name, stops, sourceTime, destinationTime, isActive } = req.body;

  if (!name || !stops || stops.length < 2) {
    throw new ApiError(400, "Route must have a name and at least 2 stops");
  }

  if (!sourceTime || !destinationTime) {
    throw new ApiError(400, "Source and destination times are required");
  }

  // Calculate times for each stop
  const distributedStops = await distributeTimes(stops, sourceTime, destinationTime);

  // Merge times into stops array with order
  stops = distributedStops.map((s, index) => ({
    stop: s.stop,
    order: index + 1,
    time: s.time
  }));

  const route = await Route.create({
    name,
    stops,
    sourceTime,
    destinationTime,
    isActive
  });

  res
    .status(201)
    .json(new ApiResponse(201, route, "Route created successfully"));
});

// Get all routes
export const getAllRoutes = asyncHandler(async (req, res) => {
  const routes = await Route.find().populate("stops.stop", "name lat lng");
  res
    .status(200)
    .json(new ApiResponse(200, routes, "Routes fetched successfully"));
});

// Get single route
export const getRouteById = asyncHandler(async (req, res) => {
  const route = await Route.findById(req.params.id).populate(
    "stops.stop",
    "name lat lng"
  );
  if (!route) throw new ApiError(404, "Route not found");

  res.status(200).json(new ApiResponse(200, route, "Route fetched successfully"));
});

// Update route
export const updateRoute = asyncHandler(async (req, res) => {
  if (req?.user?.role !== "admin") {
    throw new ApiError(403, "Only admin can update routes");
  }
  const { name, stops, sourceTime, destinationTime, isActive } = req.body;

  let route = await Route.findById(req.params.id);
  if (!route) throw new ApiError(404, "Route not found");

  if (stops && stops.length >= 2 && sourceTime && destinationTime) {
    const distributedStops = await distributeTimes(stops, sourceTime, destinationTime);

    // Merge times into stops array with order
    route.stops = distributedStops.map((s, index) => ({
      stop: s.stop,
      order: index + 1,
      time: s.time
    }));

    route.sourceTime = sourceTime;
    route.destinationTime = destinationTime;
  } else {
    if (name) route.name = name;
    if (isActive !== undefined) route.isActive = isActive;
  }

  await route.save();

  res
    .status(200)
    .json(new ApiResponse(200, route, "Route updated successfully"));
});

// Delete route
export const deleteRoute = asyncHandler(async (req, res) => {
  if (req?.user?.role !== "admin") {
    throw new ApiError(403, "Only admin can delete routes");
  }
  const route = await Route.findByIdAndDelete(req.params.id);
  if (!route) throw new ApiError(404, "Route not found");

  res.status(200).json(new ApiResponse(200, {}, "Route deleted successfully"));
});
