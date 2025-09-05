import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Bus, MapPin, Users, Clock, AlertTriangle, ArrowLeft } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';

const BusOnMap = () => {
  const mapRef = useRef(null); // For the DOM node
  const leafletMapRef = useRef(null); // For the Leaflet map instance
  const [selectedBus, setSelectedBus] = useState(null);
  const [mapInitialized, setMapInitialized] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const searchParams = new URLSearchParams(location.search);
  const busId = searchParams.get('busId');

  // Sample bus data with source (Chandigarh) and destination (Amritsar) in Punjab
  const buses = [
    { id: 1, number: 'BH-01-1234', route: 'Route A', capacity: 50, delay: '5 min', timing: '08:00 PM', lat: 30.7333, lng: 76.7794, sourceLat: 30.7333, sourceLng: 76.7794, destLat: 31.6340, destLng: 74.8723 },
    { id: 2, number: 'BH-02-5678', route: 'Route B', capacity: 40, delay: '10 min', timing: '08:15 PM', lat: 30.7200, lng: 76.7600, sourceLat: 30.7333, sourceLng: 76.7794, destLat: 31.6340, destLng: 74.8723 },
    { id: 3, number: 'BH-03-9012', route: 'Route C', capacity: 60, delay: '0 min', timing: '08:30 PM', lat: 30.7400, lng: 76.8000, sourceLat: 30.7333, sourceLng: 76.7794, destLat: 31.6340, destLng: 74.8723 },
  ];

  // Function to fetch route from OpenRouteService
  const getRoute = async (startLat, startLng, endLat, endLng) => {
    const url = `https://api.openrouteservice.org/v2/directions/driving-car?api_key=${import.meta.env.VITE_OPENROUTE_API_KEY}&start=${startLng},${startLat}&end=${endLng},${endLat}`;
    try {
      const response = await fetch(url);
      const data = await response.json();
      if (data.features && data.features.length > 0) {
        const coordinates = data.features[0].geometry.coordinates.map(coord => [coord[1], coord[0]]);
        return coordinates;
      }
      console.error('No route features found:', data);
      return [];
    } catch (error) {
      console.error('Error fetching route:', error);
      return [];
    }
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

    // Add bus markers and routes
    for (const bus of buses) {
      // Current bus location marker
      const busMarker = L.marker([bus.lat, bus.lng], { icon: busIcon })
        .addTo(map)
        .bindPopup(`
          <div class="text-sm">
            <p><strong>${bus.number}</strong></p>
            <p>Route: ${bus.route}</p>
            <p>Capacity: ${bus.capacity} seats</p>
            <p>Timing: ${bus.timing}</p>
            <p>Delay: ${bus.delay}</p>
            <p>Status: Active</p>
          </div>
        `, { autoClose: false, closeOnClick: false })
        .on('mouseover', function (e) {
          this.openPopup();
        })
        .on('mouseout', function (e) {
          this.closePopup();
        })
        .on('click', () => setSelectedBus(bus));

      // Destination marker
      const destMarker = L.marker([bus.destLat, bus.destLng], { icon: destIcon })
        .addTo(map)
        .bindPopup(`<div class="text-sm"><p>Destination</p></div>`, { autoClose: false, closeOnClick: false });

      // Fetch and add road-based route
      const routeCoordinates = await getRoute(bus.sourceLat, bus.sourceLng, bus.destLat, bus.destLng);
      if (routeCoordinates.length > 0) {
        L.polyline(routeCoordinates, {
          color: 'red',
          weight: 5,
          opacity: 0.8,
        }).addTo(map);
      }
    }

    map.invalidateSize();
    setMapInitialized(true);
  };

  // Initialize map on mount
  useEffect(() => {
    initializeMap();

    // Cleanup on unmount
    return () => {
      if (leafletMapRef.current) {
        leafletMapRef.current.remove();
        leafletMapRef.current = null;
      }
    };
  }, []);

  // Update map view when busId changes
  useEffect(() => {
    if (!leafletMapRef.current || !mapInitialized) return;

    const selected = buses.find(bus => bus.id === parseInt(busId));
    if (selected) {
      leafletMapRef.current.setView([selected.lat, selected.lng], 12);
      setSelectedBus(selected);
    }
  }, [busId, mapInitialized]);

  const popupVariants = {
    hidden: { y: '100%', opacity: 0 },
    visible: { y: 0, opacity: 1, transition: { duration: 0.3 } },
    exit: { y: '100%', opacity: 0, transition: { duration: 0.3 } }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 via-orange-50 to-white text-black relative overflow-hidden">
      <div className="container mx-auto px-4 relative z-10 h-full mt-24">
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

        {/* Map Section - Full height on mobile, adjustable on larger screens */}
        <div ref={mapRef} className="w-full rounded-lg shadow-lg z-20" style={{ height: 'calc(100vh - 240px)', position: 'relative', margin: '0 auto' }} />

        {/* Bottom Popup for Bus Info */}
        {selectedBus && (
          <motion.div
            className="fixed bottom-0 left-0 w-full bg-white/95 backdrop-blur-md p-5 rounded-t-3xl shadow-2xl z-30 max-h-[50vh] overflow-y-auto border-t-2 border-red-200"
            variants={popupVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
          >
            <h2 className="text-2xl font-semibold text-red-600 mb-3">{selectedBus.number}</h2>
            <div className="space-y-3 text-gray-700">
              <p className="flex items-center gap-3"><MapPin className="w-6 h-6 text-red-500" /> <span className="font-medium">Route:</span> {selectedBus.route}</p>
              <p className="flex items-center gap-3"><Users className="w-6 h-6 text-red-500" /> <span className="font-medium">Capacity:</span> {selectedBus.capacity} seats</p>
              <p className="flex items-center gap-3"><Clock className="w-6 h-6 text-red-500" /> <span className="font-medium">Timing:</span> {selectedBus.timing}</p>
              <p className="flex items-center gap-3">
                <AlertTriangle className="w-6 h-6 text-yellow-500" /> <span className="font-medium">Delay:</span> {selectedBus.delay}
              </p>
              <p className="flex items-center gap-3"><Bus className="w-6 h-6 text-green-500" /> <span className="font-medium">Status:</span> Active</p>
            </div>
            <motion.button
              className="mt-5 w-full bg-gradient-to-r from-red-500 to-orange-500 text-white py-3 rounded-xl font-semibold"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setSelectedBus(null)}
            >
              Close
            </motion.button>
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default BusOnMap;