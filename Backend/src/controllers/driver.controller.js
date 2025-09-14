import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { ApiError } from '../utils/ApiError.js';
import { Bus } from '../models/bus.model.js';
import { Route } from '../models/route.model.js';

// Driver dashboard info: assigned bus, ride status placeholder, verification
export const getDriverDashboard = asyncHandler(async (req, res) => {
  if (!req.user) throw new ApiError(401, 'Unauthorized');
  if (req.user.role !== 'driver') throw new ApiError(403, 'Only drivers can access this dashboard');
  // Find a bus where driver matches
  const bus = await Bus.findOne({ driver: req.user._id })
    .populate('route', 'name sourceTime destinationTime')
    .lean();
  const payload = {
    bus: bus ? { _id: bus._id, number: bus.number, route: bus.route?.name || '', nextStop: null, rideActive: bus.rideActive, passengerCount: bus.passengerCount, passengerLevel: bus.passengerLevel } : null,
    rideActive: !!bus?.rideActive,
    verified: !!req.user.roleApproved,
    startDelayMinutes: bus?.startDelayMinutes || 0,
  };
  return res.status(200).json(new ApiResponse(200, payload, 'Driver dashboard data'));
});

export const startRide = asyncHandler(async (req,res) => {
  if (req.user.role !== 'driver') throw new ApiError(403,'Only drivers');
  const { busId } = req.body;
  if (!busId) throw new ApiError(400,'busId required');
  const bus = await Bus.findOne({ _id: busId, driver: req.user._id }).populate('route','sourceTime');
  if(!bus) throw new ApiError(404,'Bus not found or not assigned to driver');
  if (!bus.route) throw new ApiError(400,'Bus has no route assigned');
  if (bus.rideActive) return res.status(200).json(new ApiResponse(200,{ busId: bus._id },'Ride already active'));
  const now = new Date();
  // compute start delay vs scheduled sourceTime today
  let startDelay = 0;
  if (bus.route?.sourceTime) {
    const [h,m] = bus.route.sourceTime.split(':').map(Number);
    const sched = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m, 0, 0);
    startDelay = Math.round((now - sched)/60000);
  }
  bus.rideActive = true;
  bus.startedAt = now;
  bus.startDelayMinutes = startDelay;
  await bus.save();
  return res.status(200).json(new ApiResponse(200,{ busId: bus._id, startDelayMinutes: startDelay },'Ride started'));
});

export const stopRide = asyncHandler(async (req,res) => {
  if (req.user.role !== 'driver') throw new ApiError(403,'Only drivers');
  const { busId } = req.body;
  if (!busId) throw new ApiError(400,'busId required');
  const bus = await Bus.findOne({ _id: busId, driver: req.user._id });
  if(!bus) throw new ApiError(404,'Bus not found or not assigned to driver');
  if (!bus.rideActive) return res.status(200).json(new ApiResponse(200,{ busId: bus._id },'Ride already stopped'));
  bus.rideActive = false;
  bus.endedAt = new Date();
  await bus.save();
  return res.status(200).json(new ApiResponse(200,{ busId: bus._id },'Ride stopped'));
});

export const reportCondition = asyncHandler(async (req,res) => {
  if (req.user.role !== 'driver') throw new ApiError(403,'Only drivers');
  const { busId, condition, note } = req.body;
  if (!busId || !condition) throw new ApiError(400,'busId and condition required');
  const bus = await Bus.findOne({ _id: busId, driver: req.user._id });
  if(!bus) throw new ApiError(404,'Bus not found or not assigned to driver');
  bus.lastCondition = condition + (note ? ':'+note : '');
  await bus.save();
  return res.status(200).json(new ApiResponse(200,{ busId: bus._id },'Condition recorded'));
});
