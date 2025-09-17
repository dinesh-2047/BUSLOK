import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Bus, MapPin, Users, Clock, AlertTriangle, ArrowLeft, Navigation2 } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import axios from 'axios';
import { SERVER } from '../api/api';

const BusOnMap = () => {
  const mapRef = useRef(null); // For the DOM node
  const leafletMapRef = useRef(null); // For the Leaflet map instance
  const [selectedBus, setSelectedBus] = useState(null);
  const [mapInitialized, setMapInitialized] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const searchParams = new URLSearchParams(location.search);
  let busId = searchParams.get('busId') || null;
  const [buses, setBuses] = useState([]); // fetched list (active only)
  const [userRole, setUserRole] = useState('');
  const [userId, setUserId] = useState('');
  const markersRef = useRef({});
  const socketRef = useRef(null);
  const userMarkerRef = useRef(null);
  const routePolylineRef = useRef(null); // only current -> destination line
  const lastRouteComputeRef = useRef({ ts: 0, lat: null, lng: null });
  const initialSelectionDoneRef = useRef(false);
  const destinationMarkerRef = useRef(null);
  const containerRef = useRef(null);
  const [isMinimized, setIsMinimized] = useState(false);
  const safeSetView = (lat, lng, zoom=15) => {
    if (!leafletMapRef.current) return;
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      // console.warn('Skipping setView invalid coords', lat, lng);
      return;
    }
    try { leafletMapRef.current.setView([lat, lng], zoom, { animate: true }); }
    catch(e){ /* console.error('setView error', e); */ }
  };

  // Function to fetch route from OpenRouteService
  // Compute ORS route from current bus location to destination stop (last stop of route polyline)
  const computeCurrentToDestination = async (bus, force=false) => {
    if (!bus?.routeId) return;
    if (!Number.isFinite(bus.lat) || !Number.isFinite(bus.lng)) return; // no live location yet
    const now = Date.now();
    const last = lastRouteComputeRef.current;
    const movedMeters = last.lat && last.lng ? Math.hypot(bus.lat - last.lat, bus.lng - last.lng) * 111000 : Infinity;
    if (!force && now - last.ts < 10000 && movedMeters < 10) return; // throttle, more frequent for smoothness
    try {
      // Always fetch route polyline to get ordered stops; destination = last stop in coordinates list
      const poly = await axios.get(`${SERVER}/api/v1/routes/${bus.routeId}/polyline`, { withCredentials:true });
      const stopCoords = poly.data?.data?.coordinates || [];
      if (stopCoords.length < 2) return;
      const lastStop = stopCoords[stopCoords.length -1];
      // Place/update destination pin at last stop (exact stop location)
      if (leafletMapRef.current) {
        const destHtml = '<div style="position:relative;width:24px;height:24px;transform:rotate(-45deg);">'+
          '<div style="position:absolute;inset:0;background:#dc2626;border-radius:50% 50% 50% 0;box-shadow:0 0 3px rgba(0,0,0,0.35);"></div>'+
          '<div style="position:absolute;top:6px;left:6px;width:8px;height:8px;background:#fff;border-radius:50%;z-index:2;"></div>'+
        '</div>';
        const icon = L.divIcon({ html: destHtml, className: 'destination-pin-icon', iconSize: [24,24], iconAnchor: [12,24] });
        if (!destinationMarkerRef.current) {
          destinationMarkerRef.current = L.marker([lastStop.lat, lastStop.lng], { icon }).addTo(leafletMapRef.current).bindPopup(lastStop.name || 'Destination');
        } else {
          destinationMarkerRef.current.setLatLng([lastStop.lat, lastStop.lng]);
        }
      }

      // Use OSRM for route calculation
      // OSRM expects lon,lat order
      const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${bus.lng},${bus.lat};${lastStop.lng},${lastStop.lat}?overview=full&geometries=geojson`;
      let routeCoords = null, distance = null, duration = null;
      try {
        const osrmRes = await axios.get(osrmUrl);
        const route = osrmRes.data?.routes?.[0];
        if (route?.geometry?.coordinates) {
          routeCoords = route.geometry.coordinates.map(c => [c[1], c[0]]); // [lat, lng]
          distance = route.distance / 1000; // km
          duration = route.duration / 60; // min
        }
      } catch {}

      // Manual straight-line calculation
      const toRad = deg => deg * Math.PI / 180;
      const haversine = (lat1, lon1, lat2, lon2) => {
        const R = 6371; // km
        const dLat = toRad(lat2-lat1);
        const dLon = toRad(lon2-lon1);
        const a = Math.sin(dLat/2)*Math.sin(dLat/2)+Math.cos(toRad(lat1))*Math.cos(toRad(lat2))*Math.sin(dLon/2)*Math.sin(dLon/2);
        return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
      };
      const straightDistance = haversine(bus.lat, bus.lng, lastStop.lat, lastStop.lng);

      // Animate polyline update: only update points, don't remove/re-add
      if (!routePolylineRef.current) {
        // First time, draw polyline
        routePolylineRef.current = L.polyline(routeCoords || [[bus.lat,bus.lng],[lastStop.lat,lastStop.lng]], { color:'#ef4444', weight:5, opacity:0.85 }).addTo(leafletMapRef.current);
      } else {
        // Update polyline points for smooth movement
        routePolylineRef.current.setLatLngs(routeCoords || [[bus.lat,bus.lng],[lastStop.lat,lastStop.lng]]);
      }

      // Update bus info with both distances and ETA
      setSelectedBus(prev => prev && prev.id === bus.id ? {
        ...prev,
        remainingDistanceKm: distance ?? straightDistance,
        etaMinutes: duration ?? null,
        straightDistanceKm: straightDistance
      } : prev);
      setBuses(prev => prev.map(b => b.id === bus.id ? {
        ...b,
        remainingDistanceKm: distance ?? straightDistance,
        etaMinutes: duration ?? null,
        straightDistanceKm: straightDistance
      } : b));

      // If user location available, calculate ETA from user to destination
      if (userMarkerRef.current) {
        const userLatLng = userMarkerRef.current.getLatLng();
        const userOsrmUrl = `https://router.project-osrm.org/route/v1/driving/${userLatLng.lng},${userLatLng.lat};${lastStop.lng},${lastStop.lat}?overview=false`;
        try {
          const userOsrmRes = await axios.get(userOsrmUrl);
          const userRoute = userOsrmRes.data?.routes?.[0];
          if (userRoute) {
            setSelectedBus(prev => prev && prev.id === bus.id ? {
              ...prev,
              userEtaMinutes: userRoute.duration / 60,
              userDistanceKm: userRoute.distance / 1000
            } : prev);
          }
        } catch {}
      }

      lastRouteComputeRef.current = { ts: now, lat: bus.lat, lng: bus.lng };
    } catch {/* swallow errors */}
  };

  // Initialize map and add layers
  const initializeMap = async () => {
    if (!mapRef.current || leafletMapRef.current) return;

    const map = L.map(mapRef.current).setView([30.7333, 76.7794], 10); // Centered on Chandigarh
    leafletMapRef.current = map;
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
    }).addTo(map);

    // Custom icons
    const busIcon = L.divIcon({
      className: 'custom-bus-icon',
      html: '<div class="bg-red-500 rounded-full w-6 h-6 flex items-center justify-center text-white">B</div>',
      iconSize: [36, 36]
    });
    const destIcon = L.divIcon({
      className: 'custom-dest-icon',
      html: '<div class="bg-green-500 rounded-full w-6 h-6 flex items-center justify-center text-white">D</div>',
      iconSize: [36, 36]
    });

    // After buses fetched we will add markers

    map.invalidateSize();
    setMapInitialized(true);
  };

  // Initialize map on mount
  useEffect(() => {
    initializeMap();
    // fetch buses initial
    const loadBuses = async () => {
      try {
        // current user for role filtering
        try {
          const me = await axios.get(`${SERVER}/api/v1/users/current-user`, { withCredentials:true });
          setUserRole(me.data?.data?.role || '');
          setUserId(me.data?.data?._id || '');
        } catch {}
  const res = await axios.get(`${SERVER}/api/v1/buses`, { withCredentials:true });
        const list = res.data.data || [];
        // Only include buses with valid numeric coords (not dummy)
        const shapedAll = list.map(b => ({
          id: b._id,
          number: b.busNumber,
          route: b.route,
          routeId: b.routeId || b.route?._id || b.routeId, // attempt to capture id if backend adds later
          capacity: b.capacity,
            delay: (b.delay ?? 0) + ' min',
          timing: b.timing || '',
          lat: b.currentLocation?.lat,
          lng: b.currentLocation?.lng,
          heading: b.heading || 0,
          driverName: b.driverName,
          driverId: b.driverId,
          trail: b.trail || [],
          passengerCount: b.passengerCount || 0,
          routeDistance: b.routeDistance || 0,
          routeSourceTime: b.routeSourceTime || '',
          routeDestinationTime: b.routeDestinationTime || '',
          rideActive: b.rideActive || false,
          remainingDistanceKm: null,
          etaMinutes: null
        }));
  setBuses(shapedAll); // Show all buses, not just active
      } catch {}
    };
    loadBuses();
  const interval = setInterval(loadBuses, 10000); // slower refresh; socket covers live location

  // setup socket
    socketRef.current = io(SERVER, { withCredentials:true });
    socketRef.current.on('bus-location', payload => {
      const { busId: incomingId, lat, lng, heading } = payload;
      if (!leafletMapRef.current) return;
      const map = leafletMapRef.current;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return; // skip until location valid
  if (!markersRef.current[incomingId]) {
        const busIcon = L.divIcon({
          className: 'custom-bus-icon',
          html: '<div class="bg-red-500 rounded-full w-6 h-6 flex items-center justify-center text-white rotate-marker" style="transition:transform 0.3s linear;">B</div>',
          iconSize: [36,36]
        });
        const marker = L.marker([lat, lng], { icon: busIcon }).addTo(map).on('click', () => {
          try {
            const found = buses.find(b => b.id === incomingId);
            if (found) {
              setSelectedBus(found);
              computeCurrentToDestination(found, true);
              safeSetView(found.lat, found.lng, 15);
            }
          } catch(e) { /* swallow */ }
        });
        markersRef.current[incomingId] = marker;
      } else {
        markersRef.current[incomingId].setLatLng([lat, lng]);
        const el = markersRef.current[incomingId].getElement();
        if (el) el.style.transform = `rotate(${heading||0}deg)`;
      }
      // update local buses state
  setBuses(prev => prev.map(b => b.id === incomingId ? { ...b, lat, lng, heading: heading ?? b.heading } : b));
      // If this is the selected bus update dynamic route if needed
      if (selectedBus && selectedBus.id === incomingId) {
        const updated = { ...selectedBus, lat, lng, heading: heading ?? selectedBus.heading };
        setSelectedBus(updated); // keep popup data fresh without resetting
        computeCurrentToDestination(updated, false);
      }
    });
    // user current location marker (one time and watch)
  if (userRole !== 'driver' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(pos => {
        if (!leafletMapRef.current) return;
        const { latitude, longitude } = pos.coords;
        const map = leafletMapRef.current;
        const userIcon = L.divIcon({
          className: 'user-location-icon',
          html: '<div class="bg-blue-500 w-4 h-4 rounded-full border-2 border-white shadow"></div>',
          iconSize: [16,16]
        });
        userMarkerRef.current = L.marker([latitude, longitude], { icon: userIcon }).addTo(map).bindPopup('You are here');
      });
      navigator.geolocation.watchPosition(pos => {
        if (!userMarkerRef.current) return;
        const { latitude, longitude } = pos.coords;
        userMarkerRef.current.setLatLng([latitude, longitude]);
      }, () => {}, { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 });
    }

    // Cleanup on unmount
    return () => {
      if (leafletMapRef.current) {
        leafletMapRef.current.remove();
        leafletMapRef.current = null;
      }
      clearInterval(interval);
    };
  }, []);

  // Update map view when busId changes
  // add markers when buses list changes
  useEffect(() => {
    if(!leafletMapRef.current) return;
    const map = leafletMapRef.current;
  const displayBuses = (userRole === 'driver' ? buses.filter(b => b.driverId) : buses); // Show all buses
    displayBuses.forEach(bus => {
      if (markersRef.current[bus.id]) return;
      if (!Number.isFinite(bus.lat) || !Number.isFinite(bus.lng)) return; // no marker yet
      const markerIcon = L.divIcon({
        className: 'custom-bus-icon',
        html: `<div class="bg-red-500 rounded-full w-6 h-6 flex items-center justify-center text-white rotate-marker" style="transition:transform 0.3s linear; transform:rotate(${bus.heading||0}deg);">B</div>` ,
        iconSize: [36,36]
      });
      const m = L.marker([bus.lat, bus.lng], { icon: markerIcon })
        .addTo(map)
        .on('click', () => {
          try {
            setSelectedBus(bus);
            computeCurrentToDestination(bus, true);
            safeSetView(bus.lat, bus.lng, 15);
          } catch(e) { /* ignore */ }
        });
      markersRef.current[bus.id] = m;
    });
  }, [buses, userRole]);

  useEffect(() => {
    if (!leafletMapRef.current || !mapInitialized || !busId || initialSelectionDoneRef.current) return;
    const target = buses.find(b => b.id === busId);
    if (target) {
      setSelectedBus(target);
      safeSetView(target.lat, target.lng, 15);
      computeCurrentToDestination(target, true);
      initialSelectionDoneRef.current = true;
    }
  }, [busId, mapInitialized, buses]);

  const popupVariants = {
    hidden: { y: '100%', opacity: 0 },
    visible: { y: 0, opacity: 1, transition: { duration: 0.3 } },
    exit: { y: '100%', opacity: 0, transition: { duration: 0.3 } }
  };

  return (
  <div ref={containerRef} className="min-h-screen bg-gradient-to-br from-red-50 via-orange-50 to-white text-black relative overflow-hidden">
      <div className="container mx-auto px-4 relative z-10 h-full mt-24 pb-6">
        {/* Header with separate Back Button and Title */}
        <div className="mb-4">
          <motion.button
            className="bg-red-500 text-white p-2 rounded-full mr-4"
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={() => navigate(-1)}
          >
            <ArrowLeft className="w-6 h-6" />
          </motion.button>
        </div>
        <div className="text-center mb-4">
          <h1 className="text-3xl font-bold bg-gradient-to-r from-red-500 to-orange-500 bg-clip-text text-transparent">
            BusLok Live Map
          </h1>
        </div>

     {/* Map Section */}
     <div ref={mapRef} className="w-full rounded-lg shadow-lg z-20"
       style={{ height: 'calc(100vh - 240px)', position: 'relative', margin: '0 auto' }} />

        {/* Bottom Popup for Bus Info */}
        {selectedBus && (
          <motion.div
            drag
            dragMomentum={false}
            dragElastic={0.12}
            dragConstraints={containerRef}
            className={`fixed bottom-4 left-1/2 -translate-x-1/2 w-[94%] sm:w-[500px] bg-white/95 backdrop-blur-md rounded-2xl shadow-2xl z-30 border border-red-200 ${isMinimized ? 'cursor-grab px-4 py-3' : 'p-5'} overflow-hidden`}
            style={{ touchAction: 'none' }}
            variants={popupVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
          >
            {/* Header (drag handle) */}
            <div className="flex items-center gap-3 mb-4 select-none">
              <div className="bg-red-100 text-red-600 p-3 rounded-xl"><Bus className="w-7 h-7" /></div>
              <div className="flex-1">
                <div className="text-lg sm:text-xl font-semibold text-red-600 truncate">Bus {selectedBus.number}</div>
                {!isMinimized && <div className="text-xs sm:text-sm text-gray-500">{selectedBus.routeSourceTime} - {selectedBus.routeDestinationTime}</div>}
              </div>
              <button
                onClick={() => setIsMinimized(m => !m)}
                className="text-red-500 border border-red-200 rounded-md px-2 py-1 text-xs hover:bg-red-50"
              >{isMinimized ? 'Expand' : 'Minimize'}</button>
              <button
                onClick={() => { setSelectedBus(null); if(routePolylineRef.current){ routePolylineRef.current.remove(); routePolylineRef.current=null; } if(destinationMarkerRef.current){ destinationMarkerRef.current.remove(); destinationMarkerRef.current=null; } }}
                className="ml-2 text-gray-400 hover:text-red-500 text-sm"
                title="Close"
              >✕</button>
            </div>
            {!isMinimized && (
              <>
                <div className="grid grid-cols-2 gap-4 text-sm text-gray-700">
                  <div><div className="font-medium">Route</div><div className="text-gray-600">{selectedBus.route || 'N/A'}</div></div>
                  <div><div className="font-medium">Distance (Route)</div><div className="text-gray-600">{selectedBus.remainingDistanceKm ? selectedBus.remainingDistanceKm.toFixed(2) : 'N/A'} km</div></div>
                  <div><div className="font-medium">Distance (Straight)</div><div className="text-gray-600">{selectedBus.straightDistanceKm ? selectedBus.straightDistanceKm.toFixed(2) : 'N/A'} km</div></div>
                  <div><div className="font-medium">Passengers</div><div className="text-gray-600">{selectedBus.passengerCount} / {selectedBus.capacity}</div></div>
                  <div><div className="font-medium">Delay</div><div className="text-gray-600">{selectedBus.delay}</div></div>
                  <div><div className="font-medium">Heading</div><div className="text-gray-600">{Math.round(selectedBus.heading || 0)}°</div></div>
                  <div><div className="font-medium">Status</div><div className="text-green-600 font-semibold">Active</div></div>
                  {selectedBus.etaMinutes != null && <div><div className="font-medium">ETA (Route)</div><div className="text-gray-600">{Math.round(selectedBus.etaMinutes)} min</div></div>}
                  {selectedBus.userEtaMinutes != null && <div><div className="font-medium">Your ETA</div><div className="text-gray-600">{Math.round(selectedBus.userEtaMinutes)} min</div></div>}
                  {selectedBus.userDistanceKm != null && <div><div className="font-medium">Your Distance</div><div className="text-gray-600">{selectedBus.userDistanceKm.toFixed(2)} km</div></div>}
                  {!Number.isFinite(selectedBus.lat) && <div className="col-span-2 text-xs text-orange-500">Location not yet available for this bus.</div>}
                </div>
                <motion.button className="mt-4 w-full bg-gradient-to-r from-red-500 to-orange-500 text-white py-2 rounded-lg" whileHover={{ scale:1.05 }} whileTap={{ scale:0.95 }} onClick={() => { 
                  setSelectedBus(null); 
                  if(routePolylineRef.current){ routePolylineRef.current.remove(); routePolylineRef.current=null; }
                  if(destinationMarkerRef.current){ destinationMarkerRef.current.remove(); destinationMarkerRef.current=null; }
                }}>Close</motion.button>
              </>
            )}
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default BusOnMap;