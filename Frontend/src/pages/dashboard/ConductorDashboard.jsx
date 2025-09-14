
import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Bus, Users, Loader2, CheckCircle, XCircle } from 'lucide-react';
import axios from 'axios';
import { SERVER } from '../../api/api';
import { toast } from 'react-toastify';

const ConductorDashboard = () => {
  const [bus, setBus] = useState(null);
  const [count, setCount] = useState(0);
  const [rideActive, setRideActive] = useState(false);
  const [verified, setVerified] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  // removed search UI / routes listing

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const res = await axios.get(`${SERVER}/api/v1/conductor/dashboard`, { withCredentials: true });
        setBus(res.data.data.bus || null);
        setCount(res.data.data.count || 0);
        setRideActive(res.data.data.rideActive || false);
        setVerified(res.data.data.verified || false);
      } catch (err) {
        setError('Failed to load dashboard data.');
        toast.error('Failed to load dashboard data.');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // removed search filter logic

  const [countMode, setCountMode] = useState('exact'); // 'exact' or 'level'
  const [level, setLevel] = useState('');

  const handleCountChange = async (delta) => {
    try {
      const newCount = Math.max(0, count + delta);
      setCount(newCount);
      await axios.post(`${SERVER}/api/v1/conductor/update-count`, { count: newCount }, { withCredentials: true });
      toast.success('Passenger count updated!');
    } catch {
      toast.error('Failed to update count.');
    }
  };

  const handleLevelChange = async (newLevel) => {
    setLevel(newLevel);
    let newCount = 0;
    if (newLevel === 'low') newCount = 10;           // approx low
    else if (newLevel === 'moderate') newCount = 30;  // mid load
    else if (newLevel === 'full') newCount = 60;      // near/full capacity (adjust if capacity known)
    setCount(newCount);
    try {
      await axios.post(`${SERVER}/api/v1/conductor/update-count`, { count: newCount, level: newLevel }, { withCredentials: true });
      toast.success('Passenger level updated!');
    } catch {
      toast.error('Failed to update level.');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 via-orange-50 to-white text-black py-10 px-2 md:px-0 mt-12">
      <motion.div className="max-w-3xl mx-auto" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>
        <h1 className="text-4xl font-bold mb-6 bg-gradient-to-r from-red-500 to-orange-500 bg-clip-text text-transparent">Conductor Dashboard</h1>

        {/* Search UI removed */}

        {/* ...existing code... */}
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
              </div>
            </div>
            <div className="flex flex-col md:flex-row gap-6 items-center justify-between">
              <div className="flex flex-col gap-2 md:gap-3">
                <div className="flex items-center gap-3">
                  <Users className="w-8 h-8 text-orange-500" />
                  <span className="text-lg font-semibold">Passenger Count:</span>
                </div>
                <div className="flex flex-col sm:flex-row gap-3 items-center mt-2">
                  <div className="flex gap-2 items-center">
                    <label className="font-medium text-sm">Mode:</label>
                    <select value={countMode} onChange={e => setCountMode(e.target.value)} className="border rounded px-2 py-1 text-sm">
                      <option value="exact">Exact</option>
                      <option value="level">Level</option>
                    </select>
                  </div>
                  {countMode === 'level' ? (
                    <div className="flex gap-2 items-center">
                      <label className="font-medium text-sm">Level:</label>
                      <select value={level} onChange={e => handleLevelChange(e.target.value)} className="border rounded px-2 py-1 text-sm">
                        <option value="">Select</option>
                        <option value="low">Low</option>
                        <option value="moderate">Moderate</option>
                        <option value="full">Full</option>
                      </select>
                      {level && <span className="text-orange-600 font-semibold ml-2">{level.charAt(0).toUpperCase() + level.slice(1)}</span>}
                    </div>
                  ) : (
                    <div className="flex gap-2 items-center">
                      <motion.button whileTap={{ scale: 0.9 }} onClick={() => handleCountChange(-1)} className="bg-red-500 text-white px-3 py-1 rounded-full text-xl font-bold">-</motion.button>
                      <input type="number" min="0" value={count} onChange={e => setCount(Number(e.target.value))} onBlur={async e => { try { await axios.post(`${SERVER}/api/v1/conductor/update-count`, { count: Number(e.target.value) }, { withCredentials: true }); toast.success('Passenger count updated!'); } catch { toast.error('Failed to update count.'); } }} className="w-20 px-2 py-1 border rounded text-center font-bold text-lg" />
                      <motion.button whileTap={{ scale: 0.9 }} onClick={() => handleCountChange(1)} className="bg-green-500 text-white px-3 py-1 rounded-full text-xl font-bold">+</motion.button>
                    </div>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2 mt-4 md:mt-0">
                {rideActive ? <CheckCircle className="w-6 h-6 text-green-500" /> : <XCircle className="w-6 h-6 text-gray-400" />}
                <span className="font-semibold">Ride {rideActive ? 'Active' : 'Inactive'}</span>
              </div>
            </div>
          </motion.div>
        )}
      </motion.div>
    </div>
  );
};

export default ConductorDashboard;
