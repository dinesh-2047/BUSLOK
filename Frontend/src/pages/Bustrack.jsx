import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Search, MapPin, Clock, Bus, Users, AlertCircle, Loader2 } from 'lucide-react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { SERVER } from '../api/api';

const BusTrack = () => {
  const [source, setSource] = useState('');
  const [destination, setDestination] = useState('');
  const [buses, setBuses] = useState([]);
  const [filteredBuses, setFilteredBuses] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { 
      opacity: 1,
      transition: { duration: 0.5 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.3 } }
  };

  useEffect(() => {
    const fetchBuses = async () => {
      setIsLoading(true);
      setError('');
      try {
  const response = await axios.get(`${SERVER}/api/v1/buses`, {
          withCredentials: true,
        });
        if (response.data.statusCode === 200) {
          const all = response.data.data || [];
          const active = all.filter(b => b.rideActive); // only show active rides
          setBuses(active);
          setFilteredBuses(active);
        } else {
          setError('Failed to fetch buses');
        }
      } catch (err) {
        console.error('Fetch Buses Error:', err.response?.data || err.message);
        setError('Error fetching buses. Please try again later.');
      } finally {
        setIsLoading(false);
      }
    };
    fetchBuses();
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    if (!source || !destination) {
      setError('Please enter both source and destination');
      return;
    }
    setError('');
    const filtered = buses.filter(bus => 
      bus.route?.toLowerCase().includes(source.toLowerCase()) && 
      bus.route?.toLowerCase().includes(destination.toLowerCase())
    );
    setFilteredBuses(filtered);
  };

  const handleViewOnMap = (busId) => {
    navigate(`/bus-on-map?busId=${busId}`);
  };

  const handleViewAllOnMap = () => {
    navigate('/bus-on-map');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 via-orange-50 to-white text-black relative pt-20 pb-12">
      <motion.div 
        className="container mx-auto px-4"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {/* Search Section */}
        <div className="mb-12">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-red-500 to-orange-500 bg-clip-text text-transparent mb-6">
            Bus Tracking
          </h1>
          <form onSubmit={handleSearch} className="space-y-4">
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <MapPin className="h-5 w-5 text-gray-400" />
              </div>
              <input
                type="text"
                value={source}
                onChange={(e) => setSource(e.target.value)}
                placeholder="Enter Source"
                className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-400"
              />
            </div>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <MapPin className="h-5 w-5 text-gray-400" />
              </div>
              <input
                type="text"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder="Enter Destination"
                className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-400"
              />
            </div>
            <motion.button
              type="submit"
              className="w-full bg-gradient-to-r from-red-600 to-orange-600 text-white font-bold py-2 rounded-lg flex items-center justify-center gap-2"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              disabled={isLoading}
            >
              {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Search className="w-5 h-5" />}
              Search Buses
            </motion.button>
          </form>
          {error && <p className="text-red-500 text-center mt-2">{error}</p>}
        </div>

        {/* View All Buses on Map Button */}
        <motion.div className="mb-6" variants={itemVariants}>
          <motion.button
            className="w-full md:w-auto bg-gradient-to-r from-red-500 to-orange-500 text-white py-2 px-6 rounded-lg flex items-center justify-center gap-2"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleViewAllOnMap}
          >
            <MapPin className="w-5 h-5" />
            View All Buses on Map
          </motion.button>
        </motion.div>

        {/* Bus List */}
        {isLoading ? (
          <div className="flex justify-center items-center h-64">
            <Loader2 className="w-12 h-12 text-red-500 animate-spin" />
          </div>
        ) : error && !filteredBuses.length ? (
          <p className="text-red-500 text-center text-xl">{error}</p>
        ) : filteredBuses.length === 0 ? (
          <p className="text-gray-600 text-center text-xl">No buses found for this route.</p>
        ) : (
          <motion.div 
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
          >
            {filteredBuses.map((bus, index) => (
              <motion.div
                key={index}
                className="bg-white/40 backdrop-blur-xl rounded-2xl p-6 border border-red-100/20 cursor-pointer"
                variants={itemVariants}
                whileHover={{ scale: 1.02 }}
              >
                <div className="flex items-center gap-2 mb-4">
                  <Bus className="w-6 h-6 text-red-500" />
                  <h3 className="text-xl font-bold text-red-600">Bus {bus.busNumber}</h3>
                </div>
                <div className="space-y-2 text-gray-700">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-5 h-5" />
                    <span>Route: {bus.route}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="w-5 h-5" />
                    <span>Timing: {bus.timing}</span>
                  </div>
                  {bus.delay !== undefined && bus.delay !== null && (
                    (() => {
                      const d = Number(bus.delay) || 0;
                      const isOnTime = d === 0;
                      const isLate = d > 0;
                      const color = isOnTime ? 'text-green-600' : (isLate ? 'text-red-600' : 'text-yellow-600');
                      const label = isOnTime ? 'On Time' : (isLate ? `+${d} min` : `${d} min`);
                      return (
                        <div className={`flex items-center gap-2 ${color}`}>
                          <AlertCircle className="w-5 h-5" />
                          <span>Delay: {label}</span>
                        </div>
                      );
                    })()
                  )}
                  <div className="flex items-center gap-2">
                    <Users className="w-5 h-5" />
                    <span>Capacity: {bus.capacity}</span>
                  </div>
                </div>
                <motion.button
                  className="mt-4 w-full bg-gradient-to-r from-red-500 to-orange-500 text-white py-2 rounded-lg"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => handleViewOnMap(bus._id || bus.id)}
                >
                  View on Map
                </motion.button>
              </motion.div>
            ))}
          </motion.div>
        )}
      </motion.div>
    </div>
  );
};

export default BusTrack;