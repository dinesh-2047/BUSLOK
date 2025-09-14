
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
  if (req?.user?.role !== 'admin') {
    throw new ApiError(403, 'Only admin can add buses');
  }
  const { busNumber, busStandId } = req.body;
  if (!busNumber || !busStandId) {
    throw new ApiError(400, 'busNumber and busStandId are required');
  }
  const existing = await Bus.findOne({ number: busNumber });
  if (existing) throw new ApiError(409, 'Bus number already exists');
  // minimal creation; route/driver/conductor assigned later
  const bus = await Bus.create({ number: busNumber, busStand: busStandId });
  res.status(201).json(new ApiResponse(201, bus, 'Bus created successfully'));
});



/**
 * @desc Get all buses
 * @route GET /api/buses
 */
export const getAllBuses = asyncHandler(async (req, res) => {
  const buses = await Bus.find()
    .populate('busStand', 'name')
    .populate('route', 'name sourceTime destinationTime distance')
    .populate('driver', 'fullName name email role')
    .populate('conductor', 'fullName name email role');
  const shaped = buses.map(b => {
    const routeName = b.route?.name || '';
    const timing = b.route ? `${b.route.sourceTime || ''}${b.route.destinationTime ? ' - ' + b.route.destinationTime : ''}` : '';
    return {
      _id: b._id,
      busNumber: b.number,
      busStandName: b.busStand?.name || null,
      route: routeName,
  routeId: b.route?._id || null,
      timing,
      driverName: b.driver?.fullName || b.driver?.name || '',
      conductorName: b.conductor?.fullName || b.conductor?.name || '',
      capacity: b.capacity,
      delay: b.delay || 0,
      currentLocation: b.currentLocation || null,
      heading: b.heading || 0,
      rideActive: b.rideActive || false,
      driverId: b.driver?._id || null,
      trail: (b.trail || []).slice(-20).map(p => ({ lat: p.lat, lng: p.lng, ts: p.ts })),
      passengerCount: b.passengerCount || 0,
      routeDistance: b.route?.distance || 0,
      routeSourceTime: b.route?.sourceTime || '',
      routeDestinationTime: b.route?.destinationTime || ''
    };
  });
  res.status(200).json(new ApiResponse(200, shaped, 'Buses fetched successfully'));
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
  if (req?.user?.role !== 'admin') {
    throw new ApiError(403, 'Only admin can update buses');
  }
  const { number, route, driver, conductor, capacity, isActive, busStandId } = req.body;
  const bus = await Bus.findById(req.params.id);
  if (!bus) throw new ApiError(404, 'Bus not found');
  if (number) bus.number = number;
  if (busStandId) bus.busStand = busStandId;
  if (route) {
    const routeExists = await Route.findById(route);
    if (!routeExists) throw new ApiError(404, 'Route not found');
    bus.route = route;
  }
  if (driver) {
    const driverUser = await User.findById(driver);
    if (!driverUser) throw new ApiError(404, 'Driver not found');
    bus.driver = driver;
  }
  if (conductor) {
    const conductorUser = await User.findById(conductor);
    if (!conductorUser) throw new ApiError(404, 'Conductor not found');
    bus.conductor = conductor;
  }
  if (capacity !== undefined) bus.capacity = capacity;
  if (isActive !== undefined) bus.isActive = isActive;
  await bus.save();
  res.status(200).json(new ApiResponse(200, bus, 'Bus updated successfully'));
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
import { Stop } from "../models/stop.model.js";

export const updateBusLocation = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { lat, lng } = req.body;
  if (!lat || !lng) {
    throw new ApiError(400, "Latitude and longitude are required");
  }
  const bus = await Bus.findById(id).populate({
    path: "route",
    populate: { path: "stops.stop" }
  });
  if (!bus) throw new ApiError(404, "Bus not found");
  bus.currentLocation = { lat, lng, updatedAt: new Date() };

  // Find nearest stop on the route
  let minDist = Infinity;
  let nearestStop = null;
  for (const s of bus.route.stops) {
    const stop = s.stop;
    if (!stop) continue;
    const d = Math.sqrt(Math.pow(stop.lat - lat, 2) + Math.pow(stop.lng - lng, 2));
    if (d < minDist) {
      minDist = d;
      nearestStop = s;
    }
  }

  // Calculate delay: difference between scheduled and actual arrival time at nearest stop
  let delay = 0;
  if (nearestStop) {
    const scheduled = nearestStop.time;
    const now = new Date();
    // Parse scheduled time (HH:mm) to today's date
    const [h, m] = scheduled.split(":").map(Number);
    const scheduledDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m);
    delay = Math.round((now - scheduledDate) / 60000); // in minutes
  }
  bus.delay = delay;
  await bus.save();
  res.status(200).json(new ApiResponse(200, { currentLocation: bus.currentLocation, delay: bus.delay }, "Bus location and delay updated"));
});

// Assign bus to route + crew (simple current-state only)
export const assignBus = asyncHandler(async (req, res) => {
  if (req?.user?.role !== 'admin') throw new ApiError(403,'Only admin');
  const { id } = req.params;
  const { routeId, driverId, conductorId } = req.body;
  if(!routeId || !driverId || !conductorId) throw new ApiError(400,'routeId, driverId, conductorId required');
  const [bus, route, driver, conductor] = await Promise.all([
    Bus.findById(id), Route.findById(routeId), User.findById(driverId), User.findById(conductorId)
  ]);
  if(!bus) throw new ApiError(404,'Bus not found');
  if(!route) throw new ApiError(404,'Route not found');
  if(!driver) throw new ApiError(404,'Driver not found');
  if(!conductor) throw new ApiError(404,'Conductor not found');
  // basic conflict: ensure driver / conductor not already on another bus
  const conflict = await Bus.findOne({ _id: { $ne: bus._id }, $or: [ { driver: driverId }, { conductor: conductorId } ] });
  if(conflict) throw new ApiError(409,'Driver or conductor already assigned to another bus');
  bus.route = routeId; bus.driver = driverId; bus.conductor = conductorId;
  await bus.save();
  res.status(200).json(new ApiResponse(200, { busId: bus._id }, 'Bus assigned'));
});

// Unassign bus (manual or from auto sweep)
export const unassignBus = asyncHandler(async (req, res) => {
  if (req?.user?.role !== 'admin') throw new ApiError(403,'Only admin');
  const { id } = req.params;
  const bus = await Bus.findById(id);
  if(!bus) throw new ApiError(404,'Bus not found');
  bus.route = undefined; bus.driver = undefined; bus.conductor = undefined;
  await bus.save();
  res.status(200).json(new ApiResponse(200, { busId: bus._id }, 'Bus unassigned'));
});

// Auto-unassign sweep function (invoked from interval in app.js)
export const autoUnassignSweep = async () => {
  const now = new Date();
  const today = now.toISOString().slice(0,10); // YYYY-MM-DD
  // fetch buses with route populated
  const buses = await Bus.find({ route: { $ne: null } }).populate('route','destinationTime sourceTime');
  for (const b of buses) {
    if(!b.route?.destinationTime) continue;
    const [h,m] = b.route.destinationTime.split(':').map(Number);
    const destDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m, 0, 0);
    if (now >= destDate) {
      b.route = undefined; b.driver = undefined; b.conductor = undefined; await b.save();
    }
  }
};