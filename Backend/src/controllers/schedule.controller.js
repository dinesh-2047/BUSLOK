import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { Schedule } from '../models/schedule.model.js';
import { Route } from '../models/route.model.js';
import { Stop } from '../models/stop.model.js';

// Haversine distance in km
const haversineKm = (lat1, lon1, lat2, lon2) => {
  const toRad = d => d * Math.PI / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat/2)**2 + Math.cos(toRad(lat1))*Math.cos(toRad(lat2))*Math.sin(dLon/2)**2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
};

// Convert HH:mm to minutes
const toMinutes = t => { const [h,m]=t.split(':').map(Number); return h*60+m; };
const fromMinutes = mins => { const h=Math.floor(mins/60)%24; const m=mins%60; return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`; };

export const createSchedule = asyncHandler( async (req,res) => {
  if (req?.user?.role !== 'admin') throw new ApiError(403,'Only admin can create schedules');
  const { routeId, label, startTime, endTime, explicitTimes } = req.body;
  if (!routeId || !startTime || !endTime) throw new ApiError(400,'routeId, startTime, endTime required');
  const route = await Route.findById(routeId).populate('stops.stop');
  if (!route) throw new ApiError(404,'Route not found');
  if (!route.stops || route.stops.length < 2) throw new ApiError(400,'Route must have >=2 stops');
  const startMins = toMinutes(startTime); const endMins = toMinutes(endTime); if (endMins <= startMins) throw new ApiError(400,'endTime must be after startTime');

  // Build distances cumulatively
  let totalDistance = 0; const perStopDistance = [];
  for (let i=0;i<route.stops.length;i++) {
    if (i===0) { perStopDistance.push(0); continue; }
    const prev = route.stops[i-1].stop; const cur = route.stops[i].stop;
    totalDistance += haversineKm(prev.lat, prev.lng, cur.lat, cur.lng);
    perStopDistance.push(totalDistance);
  }

  // Determine times per stop
  let perStopTimes = [];
  if (Array.isArray(explicitTimes) && explicitTimes.length === route.stops.length) {
    // trust explicit times (validate ordering)
    let last = -1;
    explicitTimes.forEach((t,i)=>{ const mins = toMinutes(t); if (mins < last) throw new ApiError(400,'Times must be non-decreasing'); last = mins; });
    perStopTimes = explicitTimes;
  } else {
    // distribute proportionally by distance; fallback linear if totalDistance == 0
    const duration = endMins - startMins;
    perStopTimes = route.stops.map((_,i)=>{
      if (i===0) return startTime;
      if (i===route.stops.length-1) return endTime;
      if (totalDistance === 0) {
        const frac = i/(route.stops.length-1);
        return fromMinutes(startMins + Math.round(frac*duration));
      }
      const frac = perStopDistance[i]/totalDistance;
      return fromMinutes(startMins + Math.round(frac*duration));
    });
  }

  const perStop = route.stops.map((s,i)=> ({
    stop: s.stop._id,
    order: i+1,
    arrivalTime: perStopTimes[i],
    distanceFromStartKm: Number(perStopDistance[i]?.toFixed(3)) || 0
  }));

  const schedule = await Schedule.create({
    route: route._id,
    label,
    startTime,
    endTime,
    perStop,
    totalDistanceKm: Number(totalDistance.toFixed(3))
  });
  res.status(201).json(new ApiResponse(201, schedule,'Schedule created'));
});

export const listSchedules = asyncHandler( async (req,res) => {
  const { routeId } = req.query;
  const filter = {};
  if (routeId) filter.route = routeId;
  const schedules = await Schedule.find(filter).populate('route','name');
  res.status(200).json(new ApiResponse(200, schedules,'Schedules list'));
});

export const getSchedule = asyncHandler( async (req,res) => {
  const schedule = await Schedule.findById(req.params.id).populate('route','name');
  if (!schedule) throw new ApiError(404,'Schedule not found');
  res.status(200).json(new ApiResponse(200, schedule,'Schedule fetched'));
});

export const deleteSchedule = asyncHandler( async (req,res) => {
  if (req?.user?.role !== 'admin') throw new ApiError(403,'Only admin');
  const schedule = await Schedule.findByIdAndDelete(req.params.id);
  if (!schedule) throw new ApiError(404,'Schedule not found');
  res.status(200).json(new ApiResponse(200, {},'Schedule deleted'));
});

// Search buses between two stops (basic placeholder until bus-schedule link exists)
export const searchBuses = asyncHandler( async (req,res) => {
  const { sourceStop, destStop, at } = req.query;
  if (!sourceStop || !destStop) throw new ApiError(400,'sourceStop & destStop required');
  if (sourceStop === destStop) throw new ApiError(400,'Stops must differ');
  const schedules = await Schedule.find({ 'perStop.stop': { $all: [sourceStop, destStop] } })
    .populate('route','name');
  const results = [];
  schedules.forEach(sch => {
    const ps = sch.perStop;
    const src = ps.find(p=>p.stop.toString()===sourceStop);
    const dst = ps.find(p=>p.stop.toString()===destStop);
    if (!src || !dst) return;
    if (src.order >= dst.order) return; // wrong direction
    if (at) {
      const srcM = toMinutes(src.arrivalTime); const atM = toMinutes(at);
      if (srcM < atM) return; // departed already
    }
    const distanceKm = Number((dst.distanceFromStartKm - src.distanceFromStartKm).toFixed(3));
    results.push({
      scheduleId: sch._id,
      routeId: sch.route._id,
      routeName: sch.route.name,
      label: sch.label,
      sourceArrival: src.arrivalTime,
      destArrival: dst.arrivalTime,
      distanceKm,
      totalDistanceKm: sch.totalDistanceKm
    });
  });
  res.status(200).json(new ApiResponse(200, results,'Search results'));
});
