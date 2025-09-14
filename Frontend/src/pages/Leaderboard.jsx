import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Leaf, User, Crown, Trophy } from 'lucide-react';
import axios from 'axios';
import { SERVER } from '../api/api';

const Leaderboard = () => {
  const [leaders, setLeaders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchLeaders = async () => {
      setLoading(true);
      try {
        const res = await axios.get(`${SERVER}/api/v1/users/leaderboard`, { withCredentials: true });
        if (res.data.data && res.data.data.length > 0) {
          setLeaders(res.data.data);
        } else {
          // Dummy data fallback
          setLeaders([
            { _id: '1', fullName: 'Ajay Kumar', co2Saved: 120, avatar: '', username: 'ajay' },
            { _id: '2', fullName: 'Sourabh Kumar', co2Saved: 110, avatar: '', username: 'sourabh' },
            { _id: '3', fullName: 'Sahil Chota', co2Saved: 95, avatar: '', username: 'sahil' },
            { _id: '4', fullName: 'Gangster', co2Saved: 80, avatar: '', username: 'gangster' },
            { _id: '5', fullName: 'Hello World', co2Saved: 75, avatar: '', username: 'hello' },
          ]);
        }
      } catch (err) {
        // Dummy data fallback on error
        setLeaders([
          { _id: '1', fullName: 'Ajay Kumar', co2Saved: 120, avatar: '', username: 'ajay' },
            { _id: '2', fullName: 'Sourabh Kumar', co2Saved: 110, avatar: '', username: 'sourabh' },
            { _id: '3', fullName: 'Sahil Chota', co2Saved: 95, avatar: '', username: 'sahil' },
            { _id: '4', fullName: 'Gangster', co2Saved: 80, avatar: '', username: 'gangster' },
            { _id: '5', fullName: 'Hello World', co2Saved: 75, avatar: '', username: 'hello' },
        ]);
        setError('');
      } finally {
        setLoading(false);
      }
    };
    fetchLeaders();
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 via-orange-50 to-white text-black py-10 px-2 md:px-0 mt-12 flex items-center justify-center">
      <motion.div
        className="w-full max-w-4xl mx-auto"
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7 }}
      >
        <motion.h1
          className="text-4xl md:text-5xl font-extrabold mb-10 bg-gradient-to-r from-red-500 to-orange-500 bg-clip-text text-transparent text-center drop-shadow-lg tracking-tight animate-pulse"
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.7, type: 'spring' }}
        >
          CO₂ Savings Leaderboard
        </motion.h1>
        {loading ? (
          <div className="text-gray-500">Loading...</div>
        ) : error ? (
          <div className="text-red-500">{error}</div>
        ) : (
          <motion.div
            className="overflow-x-auto rounded-[2.5rem] shadow-2xl border border-orange-300/60 bg-white/90 backdrop-blur-xl p-2 md:p-8 relative"
            style={{ boxShadow: '0 8px 40px 0 rgba(255, 87, 34, 0.13), 0 1.5px 0 0 #fb923c' }}
            initial={{ scale: 0.98, y: 20, opacity: 0.98 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            transition={{ duration: 0.5, type: 'spring' }}
          >
            <div className="absolute -top-4 left-1/2 -translate-x-1/2 w-32 h-2 bg-gradient-to-r from-red-400 via-orange-400 to-yellow-300 rounded-full blur opacity-80 animate-pulse" />
            <table className="min-w-full w-full divide-y divide-orange-200 text-base md:text-lg">
              <thead>
                <tr>
                  <th className="px-2 md:px-4 py-2 text-left text-xs md:text-sm font-semibold text-gray-600">Rank</th>
                  <th className="px-2 md:px-4 py-2 text-left text-xs md:text-sm font-semibold text-gray-600">User</th>
                  <th className="px-2 md:px-4 py-2 text-left text-xs md:text-sm font-semibold text-gray-600">CO₂ Saved (kg)</th>
                </tr>
              </thead>
              <tbody>
                {leaders.map((u, i) => {
                  let rowClass = '';
                  let iconClass = '';
                  let textClass = '';
                  let trophy = null;
                  if (i === 0) {
                    rowClass = 'bg-yellow-100/90 shadow-lg';
                    iconClass = 'text-yellow-500';
                    textClass = 'font-extrabold text-yellow-700';
                    trophy = <Crown className="w-7 h-7 text-yellow-400 animate-bounce mr-2" title="1st Place" />;
                  } else if (i === 1) {
                    rowClass = 'bg-gray-100/90 shadow-md';
                    iconClass = 'text-gray-400';
                    textClass = 'font-bold text-gray-700';
                    trophy = <Trophy className="w-6 h-6 text-gray-400 animate-bounce mr-2" title="2nd Place" />;
                  } else if (i === 2) {
                    rowClass = 'bg-orange-100/90 shadow-md';
                    iconClass = 'text-orange-400';
                    textClass = 'font-bold text-orange-700';
                    trophy = <Trophy className="w-6 h-6 text-orange-400 animate-bounce mr-2" title="3rd Place" />;
                  }
                  return (
                    <motion.tr
                      key={u._id}
                      initial={{ opacity: 0, y: 30, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{ delay: i * 0.08, type: 'spring', stiffness: 120 }}
                      whileHover={{ scale: 1.04, boxShadow: '0 8px 32px 0 rgba(255,87,34,0.15)' }}
                      className={`transition-all duration-300 ${rowClass}`}
                      style={{ zIndex: 10 - i }}
                    >
                      <td className={`px-2 md:px-4 py-3 font-bold text-center text-lg ${textClass}`}>{i + 1}</td>
                      <td className="px-2 md:px-4 py-3">
                        <div className="flex items-center gap-2">
                          {trophy}
                          {u.avatar ? (
                            <img src={u.avatar} alt="avatar" className="w-8 h-8 rounded-full border-2 border-orange-200" />
                          ) : (
                            <User className={`w-8 h-8 ${iconClass}`} />
                          )}
                          <span className={`truncate ${textClass}`}>{u.fullName || u.username}</span>
                        </div>
                      </td>
                      <td className={`px-2 md:px-4 py-3 text-green-700 font-semibold ${textClass}`}> <span className="flex items-center gap-1"><Leaf className="w-4 h-4" /> {u.co2Saved}</span></td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
          </motion.div>
        )}
      </motion.div>
    </div>
  );
};

export default Leaderboard;
