import { Route } from "../models/route.model.js";
import { Stop } from "../models/stop.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { ApiError } from "../utils/ApiError.js";
import { getORSMatrix } from "../utils/openRouteService.js"; // retained for automated mode only
import axios from 'axios';
import { Schedule } from '../models/schedule.model.js';


// ---------------- Utility helpers ----------------
const parseTimeToMinutes = (t) => {
  if (!t) return null;
  // Accept formats: HH:mm, H:mm, HH:mm AM/PM, H:mm AM/PM
  let str = t.trim().toUpperCase();
  let ampm = null;
  if (str.endsWith('AM') || str.endsWith('PM')) {
    ampm = str.endsWith('AM') ? 'AM' : 'PM';
    str = str.replace(/\s?(AM|PM)$/i, '').trim();
  }
  const [hRaw, mRaw] = str.split(':');
  if (hRaw === undefined || mRaw === undefined) return null;
  let h = Number(hRaw); const m = Number(mRaw);
  if (Number.isNaN(h) || Number.isNaN(m) || h < 0 || h > 23 || m < 0 || m > 59) return null;
  if (ampm) {
    if (ampm === 'AM' && h === 12) h = 0;
    if (ampm === 'PM' && h < 12) h += 12;
  }
  return h * 60 + m;
};

const minutesToTime = (mins) => {
  mins = ((mins % (24*60)) + (24*60)) % (24*60); // normalize
  const h = String(Math.floor(mins/60)).padStart(2,'0');
  const m = String(mins%60).padStart(2,'0');
  return `${h}:${m}`;
};

// Distribute times using ORS durations; fallback to linear if ORS fails.
// If computed arrival at last stop exceeds provided destinationTime, extend destinationTime to match actual.
// Returns { distributed, finalDestinationTime }
const distributeTimes = async (stops, sourceTime, destinationTime) => {
  if (!stops || stops.length < 2) throw new ApiError(400, 'At least 2 stops are required');
  const startMins = parseTimeToMinutes(sourceTime);
  const endMinsRaw = parseTimeToMinutes(destinationTime);
  if (startMins === null || endMinsRaw === null) throw new ApiError(400,'Invalid time format (use HH:mm or HH:mm AM/PM)');
  // allow next-day wrap
  let providedEndMins = endMinsRaw <= startMins ? endMinsRaw + 24*60 : endMinsRaw;

  // retrieve stops
  const stopIds = stops.map(s=>s.stop);
  const stopDocs = await Stop.find({ _id: { $in: stopIds } });
  if (stopDocs.length !== stopIds.length) throw new ApiError(400,'Some stops not found in database');
  const stopMap = {}; stopDocs.forEach(s=> stopMap[s._id.toString()] = s);
  const locations = stops.map(s=> { const d = stopMap[s.stop.toString()]; return [d.lng, d.lat]; });

  let durations=[]; let totalDuration=0; let orsOk=true;
  try {
    const orsMatrix = await getORSMatrix(locations);
    for (let i=0;i<locations.length-1;i++) { const d = orsMatrix.durations[i][i+1]; durations.push(d); totalDuration += d; }
    if (totalDuration === 0) orsOk=false;
  } catch (e) { orsOk=false; }

  if (!orsOk) {
    // fallback linear segment durations
    durations = [];
    for (let i=0;i<locations.length-1;i++) durations.push(1);
    totalDuration = durations.length;
  }

  // If ORS ok, we map actual durations cumulatively; destination may shift.
  let finalEndMins = providedEndMins;
  if (orsOk) {
    const computedTripMinutes = Math.round(totalDuration / 60); // durations are in seconds per ORS API (matrix durations docs) -> convert
    if (startMins + computedTripMinutes > finalEndMins) {
      finalEndMins = startMins + computedTripMinutes; // extend destination to fit real travel time
    }
  }
  const totalAvailableMins = finalEndMins - startMins;
  const distributed=[]; distributed.push({ stop: stops[0].stop, time: minutesToTime(startMins) });
  let elapsed=0;
  for (let i=1;i<stops.length-1;i++) {
    elapsed += durations[i-1];
    const proportion = elapsed / totalDuration;
    const stopMins = startMins + Math.round(proportion * totalAvailableMins);
    distributed.push({ stop: stops[i].stop, time: minutesToTime(stopMins) });
  }
  distributed.push({ stop: stops[stops.length-1].stop, time: minutesToTime(finalEndMins) });
  return { distributed, finalDestinationTime: minutesToTime(finalEndMins % (24*60)) };
};

// Removed: computeRoadDistances for manual mode distance entry.

// ---------------- Controllers ----------------

// Create route
export const createRoute = asyncHandler(async (req, res) => {
  if (req?.user?.role !== 'admin') {
    throw new ApiError(403, 'Only admin can create routes');
  }
  let { name, stopIds, startTime, reachTime, isActive, createDefaultSchedule, scheduleLabel, manualStops, totalDistance: providedTotalDistance } = req.body;
  if (!name) throw new ApiError(400,'Route name required');
  let stops = [];
  let cumulativeDistances = [];
  let totalDistance = 0;
  let finalDestinationTime;
  let manualMode = false;

  if (Array.isArray(manualStops) && manualStops.length >= 2) {
    manualMode = true;
    // manualStops: [{stop: id OR stopId, time: 'HH:mm'}]
  const normalized = manualStops.map((ms, idx)=> ({ stop: ms.stop || ms.stopId, time: ms.time, order: idx+1, distanceFromStartKm: Number(ms.distanceFromStartKm || 0) }));
    for (const ms of normalized) {
      if (!ms.stop || !ms.time) throw new ApiError(400,'Each manual stop requires stop and time');
      if (parseTimeToMinutes(ms.time) === null) throw new ApiError(400,'Invalid time in manualStops');
    }
    // ensure unique stop ids
    const ids = normalized.map(s=> s.stop.toString());
    if (new Set(ids).size !== ids.length) throw new ApiError(400,'Duplicate stops not allowed');
  // startTime and reachTime must be provided explicitly now
  if (!startTime || !reachTime) throw new ApiError(400,'startTime and reachTime are required');
    finalDestinationTime = reachTime;
  // persist per-stop cumulative distance
  stops = normalized.map(s=> ({ stop: s.stop, order: s.order, time: s.time, distanceFromStartKm: s.distanceFromStartKm }));
    // use provided per-stop cumulative distances; if not strictly increasing throw error
    const distArray = normalized.map(s=> s.distanceFromStartKm);
    for (let i=1;i<distArray.length;i++) if (distArray[i] < distArray[i-1]) throw new ApiError(400,'distanceFromStartKm must be non-decreasing');
    cumulativeDistances = distArray;
    totalDistance = providedTotalDistance ? Number(providedTotalDistance) : distArray[distArray.length-1];
  } else {
    if (!Array.isArray(stopIds) || stopIds.length < 2) throw new ApiError(400,'At least 2 stops (stopIds) required');
    if (!startTime || !reachTime) throw new ApiError(400,'startTime and reachTime are required');
    const rawStops = stopIds.map(id => ({ stop: id }));
    const { distributed: distributedStops, finalDestinationTime: computedEnd } = await distributeTimes(rawStops, startTime, reachTime);
    finalDestinationTime = computedEnd;
  stops = distributedStops.map((s, index) => ({ stop: s.stop, order: index + 1, time: s.time, distanceFromStartKm: 0 }));
    // automated mode: we no longer auto compute distance here (admin wants manual). Set to 0 unless provided.
    cumulativeDistances = new Array(stops.length).fill(0); // placeholder
    totalDistance = Number(providedTotalDistance || 0);
  }

  const route = await Route.create({ name, stops, sourceTime: startTime, destinationTime: finalDestinationTime, reachTime: finalDestinationTime, isActive, distance: totalDistance });
  let schedule = null;
  if (createDefaultSchedule) {
    // reuse computed cumulativeDistances for schedule
    const perStop = route.stops.map((s,i)=> ({ stop: s.stop, order: s.order, arrivalTime: s.time, distanceFromStartKm: cumulativeDistances[i] || 0 }));
    schedule = await Schedule.create({
      route: route._id,
      label: scheduleLabel || 'Default',
      startTime,
  endTime: finalDestinationTime,
      perStop,
      totalDistanceKm: totalDistance
    });
  }
  res.status(201).json(new ApiResponse(201, { route, schedule, manualMode }, 'Route created successfully'));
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
  if (req?.user?.role !== 'admin') {
    throw new ApiError(403, 'Only admin can update routes');
  }
  const { name, stopIds, startTime, reachTime, isActive, manualStops, totalDistance: providedTotalDistance } = req.body;
  const route = await Route.findById(req.params.id);
  if (!route) throw new ApiError(404, 'Route not found');
  if (Array.isArray(manualStops) && manualStops.length >= 2) {
    // manual mode update
  const normalized = manualStops.map((ms, idx)=> ({ stop: ms.stop || ms.stopId, time: ms.time, order: idx+1, distanceFromStartKm: Number(ms.distanceFromStartKm || 0) }));
    const ids = normalized.map(s=> s.stop.toString());
    if (new Set(ids).size !== ids.length) throw new ApiError(400,'Duplicate stops not allowed');
    for (const ms of normalized) if (parseTimeToMinutes(ms.time) === null) throw new ApiError(400,'Invalid time in manualStops');
  if (!startTime || !reachTime) throw new ApiError(400,'startTime and reachTime are required');
  const newStart = startTime;
  const newEnd = reachTime;
  route.stops = normalized.map(s=> ({ stop: s.stop, order: s.order, time: s.time, distanceFromStartKm: s.distanceFromStartKm }));
    route.sourceTime = newStart;
    route.destinationTime = newEnd;
    route.reachTime = newEnd;
    const distArray = normalized.map(s=> s.distanceFromStartKm);
    for (let i=1;i<distArray.length;i++) if (distArray[i] < distArray[i-1]) throw new ApiError(400,'distanceFromStartKm must be non-decreasing');
    route.distance = providedTotalDistance ? Number(providedTotalDistance) : distArray[distArray.length-1];
  } else if (stopIds && stopIds.length >= 2 && startTime && reachTime) {
    const rawStops = stopIds.map(id => ({ stop: id }));
    const { distributed: distributedStops, finalDestinationTime } = await distributeTimes(rawStops, startTime, reachTime);
  route.stops = distributedStops.map((s, i) => ({ stop: s.stop, order: i + 1, time: s.time, distanceFromStartKm: 0 }));
    route.sourceTime = startTime;
    route.destinationTime = finalDestinationTime;
    route.reachTime = finalDestinationTime;
    // automated mode distance stays 0 unless user supplies providedTotalDistance
    route.distance = Number(providedTotalDistance || 0);
  }
  // Apply common updates (allow name/isActive to change regardless of branch)
  if (name) route.name = name;
  if (isActive !== undefined) route.isActive = isActive;
  await route.save();
  res.status(200).json(new ApiResponse(200, route, 'Route updated successfully'));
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

// Polyline endpoint: returns ordered stops as coordinates and simple line (no ORS smoothing here to avoid extra API cost)
export const getRoutePolyline = asyncHandler(async (req, res) => {
  const route = await Route.findById(req.params.id).populate('stops.stop','lat lng name');
  if (!route) throw new ApiError(404,'Route not found');
  const coords = route.stops
    .sort((a,b)=> a.order - b.order)
    .map(s => ({ lat: s.stop?.lat, lng: s.stop?.lng, name: s.stop?.name, order: s.order, time: s.time }));
  // Try to get ORS directions polyline for nicer road alignment
  let roadCoordinates = [];
  try {
    if (coords.length >= 2) {
      const apiKey = process.env.OPENROUTESERVICE_API_KEY;
      // Build multi-point directions by chaining segments (simpler: request start->end only). For full path, we can pass via parameter 'waypoints' but ORS free tier may limit; we'll approximate by just start-end for now.
      const start = `${coords[0].lng},${coords[0].lat}`;
      const end = `${coords[coords.length-1].lng},${coords[coords.length-1].lat}`;
      const url = `https://api.openrouteservice.org/v2/directions/driving-car?api_key=${apiKey}&start=${start}&end=${end}`;
      const ors = await axios.get(url);
      const feat = ors.data?.features?.[0];
      if (feat?.geometry?.coordinates) {
        roadCoordinates = feat.geometry.coordinates.map(c => ({ lat: c[1], lng: c[0] }));
      }
    }
  } catch (e) {
    // ignore ORS failure; fallback provided coords
  }
  res.status(200).json(new ApiResponse(200, { coordinates: coords, roadCoordinates }, 'Route polyline'));
});
