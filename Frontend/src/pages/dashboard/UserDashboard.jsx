
import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, FileText, Clock, CheckCircle, XCircle, User, Leaf } from 'lucide-react';
import axios from 'axios';
import { SERVER } from '../../api/api';
import { toast } from 'react-toastify';

const UserDashboard = () => {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [user, setUser] = useState(null);
  const [co2Saved, setCo2Saved] = useState(0);
  const [history, setHistory] = useState([]); // buses traveled
  const [rewards, setRewards] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const userRes = await axios.get(`${SERVER}/api/v1/users/current-user`, { withCredentials: true });
        setUser(userRes.data.data);
        const complaintsRes = await axios.get(`${SERVER}/api/v1/complaints/user`, { withCredentials: true });
        setComplaints(complaintsRes.data.data || []);
        // TODO: Replace with real CO2 saved API or calculation
        setCo2Saved(userRes.data.data?.co2Saved || 0);
        // Fetch travel history (buses traveled)
        const historyRes = await axios.get(`${SERVER}/api/v1/users/history`, { withCredentials: true });
        setHistory(historyRes.data.data || []);
        // Fetch rewards for CO2 saved
        const rewardsRes = await axios.get(`${SERVER}/api/v1/users/rewards`, { withCredentials: true });
        setRewards(rewardsRes.data.data || []);
      } catch (err) {
        setError('Failed to load dashboard data.');
        toast.error('Failed to load dashboard data.');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // Stats
  const total = complaints.length;
  const resolved = complaints.filter(c => c.status === 'resolved').length;
  const pending = complaints.filter(c => c.status === 'pending' || c.status === 'in-progress').length;

  return (
  <div className="min-h-screen bg-gradient-to-br from-red-50 via-orange-50 to-white text-black py-10 px-2 md:px-0 mt-12">
      <motion.div className="max-w-5xl mx-auto" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>
        <h1 className="text-4xl font-bold mb-6 bg-gradient-to-r from-red-500 to-orange-500 bg-clip-text text-transparent">User Dashboard</h1>
        {/* Profile Card */}
        {user && (
          <motion.div className="flex flex-col md:flex-row items-center gap-6 bg-white/80 rounded-2xl shadow-lg border border-red-100/20 p-6 mb-8" initial={{ scale: 0.98 }} animate={{ scale: 1 }}>
            <div className="flex-shrink-0">
              {user.avatar ? (
                <img src={user.avatar} alt="avatar" className="w-20 h-20 rounded-full border-4 border-red-200 shadow" />
              ) : (
                <div className="w-20 h-20 rounded-full bg-red-100 flex items-center justify-center text-3xl text-red-500"><User /></div>
              )}
            </div>
            <div>
              <div className="text-2xl font-bold mb-1">{user.fullName || user.username}</div>
              <div className="text-gray-600 mb-1">{user.email}</div>
              <div className="text-sm text-orange-600 font-semibold capitalize">{user.role || 'user'}</div>
            </div>
          </motion.div>
        )}

        {/* Animated Stats */}
        <motion.div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-10" initial="hidden" animate="visible" variants={{ visible: { transition: { staggerChildren: 0.2 } } }}>
          <motion.div className="bg-gradient-to-r from-red-500 to-orange-500 text-white rounded-xl p-6 flex flex-col items-center shadow-lg" whileHover={{ scale: 1.05 }}>
            <FileText className="w-8 h-8 mb-2" />
            <div className="text-3xl font-bold">{total}</div>
            <div className="text-sm">Total Complaints</div>
          </motion.div>
          <motion.div className="bg-gradient-to-r from-green-400 to-emerald-500 text-white rounded-xl p-6 flex flex-col items-center shadow-lg" whileHover={{ scale: 1.05 }}>
            <CheckCircle className="w-8 h-8 mb-2" />
            <div className="text-3xl font-bold">{resolved}</div>
            <div className="text-sm">Resolved</div>
          </motion.div>
          <motion.div className="bg-gradient-to-r from-yellow-400 to-orange-400 text-white rounded-xl p-6 flex flex-col items-center shadow-lg" whileHover={{ scale: 1.05 }}>
            <Clock className="w-8 h-8 mb-2" />
            <div className="text-3xl font-bold">{pending}</div>
            <div className="text-sm">Pending/In Progress</div>
          </motion.div>
          <motion.div className="bg-gradient-to-r from-emerald-500 to-green-400 text-white rounded-xl p-6 flex flex-col items-center shadow-lg" whileHover={{ scale: 1.05 }}>
            <Leaf className="w-8 h-8 mb-2" />
            <div className="text-3xl font-bold">{co2Saved} kg</div>
            <div className="text-sm">CO₂ Saved</div>
          </motion.div>
        </motion.div>

        {/* Travel History & Rewards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
          {/* Travel History */}
          <div className="bg-white/80 rounded-2xl shadow-lg border border-orange-100/20 p-6">
            <h2 className="text-xl font-bold text-orange-600 mb-3">Travel History</h2>
            {loading ? <div className="text-gray-500">Loading...</div> : history.length === 0 ? <div className="text-gray-500">No travel history found.</div> : (
              <ul className="list-disc list-inside text-gray-700 max-h-40 overflow-y-auto">
                {history.map((h, i) => (
                  <li key={i}>Bus #{h.busNumber} on route <span className="font-semibold text-orange-600">{h.routeName}</span> ({new Date(h.date).toLocaleDateString()})</li>
                ))}
              </ul>
            )}
          </div>
          {/* Rewards */}
          <div className="bg-white/80 rounded-2xl shadow-lg border border-green-100/20 p-6">
            <h2 className="text-xl font-bold text-green-600 mb-3">Your Rewards</h2>
            {loading ? <div className="text-gray-500">Loading...</div> : rewards.length === 0 ? <div className="text-gray-500">No rewards yet. Save more CO₂ to earn rewards!</div> : (
              <ul className="list-disc list-inside text-gray-700 max-h-40 overflow-y-auto">
                {rewards.map((r, i) => (
                  <li key={i}><span className="font-semibold text-green-700">{r.title}</span> - {r.description}</li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Complaints List */}
        <div className="bg-white/80 rounded-2xl shadow-lg border border-red-100/20 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-bold text-red-600">Your Complaints</h2>
            {/* Add filter/search here if needed */}
          </div>
          {loading ? (
            <div className="flex justify-center items-center py-10"><span className="text-lg text-gray-500">Loading...</span></div>
          ) : error ? (
            <div className="text-red-500">{error}</div>
          ) : complaints.length === 0 ? (
            <div className="text-gray-500">No complaints found.</div>
          ) : (
            <motion.div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-red-100">
                <thead>
                  <tr>
                    <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600">Type</th>
                    <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600">Description</th>
                    <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600">Status</th>
                    <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {complaints.map((c, i) => (
                    <motion.tr key={c._id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="hover:bg-orange-50 transition-colors">
                      <td className="px-4 py-2 capitalize flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 text-red-400" />
                        {c.type.replace(/-/g, ' ')}
                      </td>
                      <td className="px-4 py-2 max-w-xs truncate" title={c.description}>{c.description}</td>
                      <td className="px-4 py-2">
                        {c.status === 'resolved' ? (
                          <span className="inline-flex items-center gap-1 text-green-600 font-semibold"><CheckCircle className="w-4 h-4" /> Resolved</span>
                        ) : c.status === 'pending' ? (
                          <span className="inline-flex items-center gap-1 text-yellow-600 font-semibold"><Clock className="w-4 h-4" /> Pending</span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-orange-600 font-semibold"><Clock className="w-4 h-4" /> In Progress</span>
                        )}
                      </td>
                      <td className="px-4 py-2 text-xs text-gray-500">{new Date(c.createdAt).toLocaleString()}</td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </motion.div>
          )}
        </div>
      </motion.div>
    </div>
  );
};

export default UserDashboard;
