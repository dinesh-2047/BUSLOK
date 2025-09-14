import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { ApiError } from '../utils/ApiError.js';
import { Bus } from '../models/bus.model.js';

export const getConductorDashboard = asyncHandler(async (req,res) => {
  if (!req.user) throw new ApiError(401,'Unauthorized');
  if (req.user.role !== 'conductor') throw new ApiError(403,'Only conductors can access this dashboard');
  const bus = await Bus.findOne({ conductor: req.user._id })
    .populate('route','name sourceTime destinationTime')
    .lean();
  const payload = {
    bus: bus ? { _id: bus._id, number: bus.number, route: bus.route?.name || '', rideActive: bus.rideActive, passengerCount: bus.passengerCount, passengerLevel: bus.passengerLevel } : null,
    rideActive: !!bus?.rideActive,
    verified: !!req.user.roleApproved
  };
  return res.status(200).json(new ApiResponse(200, payload, 'Conductor dashboard data'));
});

export const updatePassengerCount = asyncHandler(async (req,res) => {
  if (req.user.role !== 'conductor') throw new ApiError(403,'Only conductors');
  const { count, level } = req.body;
  const bus = await Bus.findOne({ conductor: req.user._id });
  if(!bus) throw new ApiError(404,'Bus not assigned');
  if(!bus.rideActive) throw new ApiError(400,'Ride not active');
  if (typeof count === 'number') bus.passengerCount = Math.max(0, count);
  if (level) bus.passengerLevel = level;
  await bus.save();
  return res.status(200).json(new ApiResponse(200,{ busId: bus._id, passengerCount: bus.passengerCount, passengerLevel: bus.passengerLevel },'Passenger data updated'));
});
