
import React, { useEffect, useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { Bus, MapPin, Loader2, CheckCircle, XCircle } from 'lucide-react';
import axios from 'axios';
import { io } from 'socket.io-client';
import { SERVER } from '../../api/api';
import { toast } from 'react-toastify';

const DriverDashboard = () => {
  const [bus, setBus] = useState(null);
  const [rideActive, setRideActive] = useState(false);
  const [verified, setVerified] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [condition, setCondition] = useState('');
  const [conditionNote, setConditionNote] = useState('');
  const socketRef = useRef(null);
  const watchIdRef = useRef(null);

  // initialize socket once
  useEffect(() => {
    socketRef.current = io(SERVER, { withCredentials: true });
    socketRef.current.on('connect', () => {
      // console.log('[DriverDashboard] Socket connected id=', socketRef.current.id);
    });
    socketRef.current.on('connect_error', (err) => {
      // console.warn('[DriverDashboard] Socket connect_error', err.message);
    });
    return () => {
      if (watchIdRef.current && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
      socketRef.current && socketRef.current.disconnect();
    };
  }, []);
  // Start/stop ride handlers
  const consecutiveErrorsRef = useRef(0);

  const handleStartRide = async () => {
    if (!bus?._id) {
      // console.warn('[DriverDashboard] Cannot start ride: bus not loaded');
      return;
    }
    try {
      await axios.post(`${SERVER}/api/v1/driver/start-ride`, { busId: bus._id }, { withCredentials: true });
      setRideActive(true);
      toast.success('Ride started!');
      if (!navigator.geolocation) { toast.error('Geolocation not supported'); return; }
      // primary accurate watch
      let options = { enableHighAccuracy: true, maximumAge: 2000, timeout: 7000 };
      const success = (pos) => {
        consecutiveErrorsRef.current = 0;
        const { latitude, longitude } = pos.coords;
        if (!bus?._id) {
          // console.warn('[DriverDashboard] Missing bus._id when attempting to emit location');
          return;
        }
        // console.log('[DriverDashboard] Emitting bus-location', { busId: bus._id, lat: latitude, lng: longitude });
        socketRef.current && socketRef.current.emit('bus-location', { busId: bus._id, lat: latitude, lng: longitude, ts: Date.now() }, (ack) => {
          // if (!ack?.ok) { console.warn('[DriverDashboard] bus-location ack failure', ack); }
        });
      };
      const error = (err) => {
        consecutiveErrorsRef.current += 1; // console.warn('Geolocation error', err);
        // After 3 timeouts, relax accuracy (fallback)
        if (consecutiveErrorsRef.current === 3) {
          navigator.geolocation.clearWatch(watchIdRef.current);
          options = { enableHighAccuracy: false, maximumAge: 5000, timeout: 8000 };
          watchIdRef.current = navigator.geolocation.watchPosition(success, error, options);
        }
        if (consecutiveErrorsRef.current % 5 === 0) {
          toast.warn('GPS signal weak — trying lower accuracy');
        }
      };
      watchIdRef.current = navigator.geolocation.watchPosition(success, error, options);
    } catch {
      toast.error('Failed to start ride.');
    }
  };
  const handleStopRide = async () => {
    try {
      await axios.post(`${SERVER}/api/v1/driver/stop-ride`, { busId: bus._id }, { withCredentials: true });
      setRideActive(false);
      toast.success('Ride stopped!');
      if (watchIdRef.current && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
    } catch {
      toast.error('Failed to stop ride.');
    }
  };

  // Report bus condition
  const handleReportCondition = async () => {
    try {
      await axios.post(`${SERVER}/api/v1/driver/report-condition`, { busId: bus._id, condition, note: conditionNote }, { withCredentials: true });
      setCondition('');
      setConditionNote('');
      toast.success('Condition reported!');
    } catch {
      toast.error('Failed to report condition.');
    }
  };

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const res = await axios.get(`${SERVER}/api/v1/driver/dashboard`, { withCredentials: true });
        setBus(res.data.data.bus || null);
        setRideActive(res.data.data.rideActive || false);
        let v = res.data.data.verified || false;
        // fallback: fetch current user for roleApproved flag
        if (!v) {
          try {
            const me = await axios.get(`${SERVER}/api/v1/users/current-user`, { withCredentials: true });
            if (me.data?.data?.roleApproved) v = true;
          } catch { /* ignore */ }
        }
        setVerified(v);
      } catch (err) {
        setError('Failed to load dashboard data.');
        toast.error('Failed to load dashboard data.');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  return (
  <div className="min-h-screen bg-gradient-to-br from-red-50 via-orange-50 to-white text-black py-10 px-2 md:px-0 mt-12">
      <motion.div className="max-w-3xl mx-auto" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>
        <h1 className="text-4xl font-bold mb-6 bg-gradient-to-r from-red-500 to-orange-500 bg-clip-text text-transparent">Driver Dashboard</h1>
        {!verified ? (
          <div className="bg-yellow-100 border-l-4 border-yellow-500 text-yellow-700 p-4 rounded mb-8 flex items-center gap-2">
            <XCircle className="w-6 h-6" />
            <span>Your account is not verified by authority. Please wait for verification.</span>
          </div>
        ) : null}
        {loading ? (
          <div className="flex justify-center items-center py-10"><Loader2 className="animate-spin w-6 h-6 mr-2" /> <span className="text-lg text-gray-500">Loading...</span></div>
        ) : error ? (
          <div className="text-red-500">{error}</div>
        ) : !bus ? (
          <div className="text-gray-500">No bus assigned yet.</div>
        ) : (
          <motion.div className="bg-white/80 rounded-2xl shadow-lg border border-red-100/20 p-6 flex flex-col gap-6">
            <div className="flex flex-col md:flex-row gap-6 items-center">
              <div className="flex-shrink-0">
                <Bus className="w-16 h-16 text-red-500" />
              </div>
              <div>
                <div className="text-2xl font-bold mb-1">Bus #{bus.number}</div>
                <div className="text-gray-600 mb-1">Route: {bus.route}</div>
                <div className="text-sm text-orange-600 font-semibold">Status: {rideActive ? 'Active' : 'Inactive'}</div>
                <div className="flex items-center gap-2 mt-2">
                  <MapPin className="w-5 h-5 text-blue-500" />
                  <span className="text-gray-700">Next Stop: {bus.nextStop || 'N/A'}</span>
                </div>
              </div>
            </div>
            <div className="flex flex-col gap-4 mt-4">
              <div className="flex items-center gap-2">
                {rideActive ? <CheckCircle className="w-6 h-6 text-green-500" /> : <XCircle className="w-6 h-6 text-gray-400" />}
                <span className="font-semibold">Ride {rideActive ? 'Active' : 'Inactive'}</span>
                {!rideActive ? (
                  <motion.button whileTap={{ scale: 0.95 }} onClick={handleStartRide} disabled={!bus?._id} className="ml-4 bg-green-500 hover:bg-green-600 disabled:bg-green-300 disabled:cursor-not-allowed text-white px-4 py-2 rounded-lg font-bold shadow">Start Ride</motion.button>
                ) : (
                  <motion.button whileTap={{ scale: 0.95 }} onClick={handleStopRide} className="ml-4 bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg font-bold shadow">Stop Ride</motion.button>
                )}
              </div>
              <div className="flex flex-col md:flex-row gap-3 items-center mt-2">
                <label className="font-semibold text-sm">Report Bus Condition:</label>
                <select value={condition} onChange={e => setCondition(e.target.value)} className="border rounded px-2 py-1 text-sm">
                  <option value="">Select</option>
                  <option value="ok">OK</option>
                  <option value="tire">Tire Puncture</option>
                  <option value="engine">Engine Issue</option>
                  <option value="ac">AC Not Working</option>
                  <option value="other">Other</option>
                </select>
                {condition === 'other' && (
                  <input type="text" value={conditionNote} onChange={e => setConditionNote(e.target.value)} placeholder="Describe issue..." className="border rounded px-2 py-1 text-sm w-48" />
                )}
                <motion.button whileTap={{ scale: 0.95 }} onClick={handleReportCondition} disabled={!condition} className="bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-lg font-bold shadow disabled:opacity-50">Report</motion.button>
              </div>
            </div>
          </motion.div>
        )}
      </motion.div>
    </div>
  );
};

export default DriverDashboard;
