import { SERVER } from '../api/api';
import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { MapPin, Search, AlertTriangle, Image as ImageIcon, Clock, User, ThumbsUp, ThumbsDown, MessageCircle, Filter, Loader2 } from 'lucide-react';
import axios from 'axios';

const RoadAlerts = () => {
  const [location, setLocation] = useState('All');
  const [timeFilter, setTimeFilter] = useState('Today');
  const [searchTerm, setSearchTerm] = useState('');
  const [alerts, setAlerts] = useState([]);
  const [filteredAlerts, setFilteredAlerts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeFilter, setActiveFilter] = useState('All');

  const locations = ['All', 'Mumbai', 'Delhi', 'Bangalore', 'Chennai', 'Kolkata'];
  const timeOptions = ['Today', '24 Hours', '1 Week'];

  // Animation variants
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { 
      opacity: 1,
      transition: { duration: 0.8, ease: 'easeOut' }
    }
  };

  const cardVariants = {
    hidden: { opacity: 0, y: 50, scale: 0.9 },
    visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.6, ease: 'easeOut' } }
  };

  useEffect(() => {
    const fetchAlerts = async () => {
      setIsLoading(true);
      setError('');
      try {
  const response = await axios.get(`${SERVER}/api/v1/road-alerts`, {
          withCredentials: true,
        });
        if (response.data.statusCode === 200) {
          setAlerts(response.data.data || []);
          setFilteredAlerts(response.data.data || []);
        } else {
          setError('Failed to fetch road alerts');
        }
      } catch (err) {
        console.error('Fetch Alerts Error:', err.response?.data || err.message);
        setError('Error fetching road alerts. Please try again later.');
      } finally {
        setIsLoading(false);
      }
    };
    fetchAlerts();
  }, []);

  const handleFilter = () => {
    const now = new Date();
    let filtered = [...alerts];
    if (location !== 'All') {
      filtered = filtered.filter(alert => alert.location === location);
    }
    if (timeFilter === 'Today') {
      const startOfDay = new Date(now.setHours(0, 0, 0, 0));
      filtered = filtered.filter(alert => new Date(alert.timing.from) >= startOfDay);
    } else if (timeFilter === '24 Hours') {
      const twentyFourHoursAgo = new Date(now - 24 * 60 * 60 * 1000);
      filtered = filtered.filter(alert => new Date(alert.timing.from) >= twentyFourHoursAgo);
    } else if (timeFilter === '1 Week') {
      const oneWeekAgo = new Date(now - 7 * 24 * 60 * 60 * 1000);
      filtered = filtered.filter(alert => new Date(alert.timing.from) >= oneWeekAgo);
    }
    if (searchTerm) {
      filtered = filtered.filter(alert =>
        alert.reason.toLowerCase().includes(searchTerm.toLowerCase()) ||
        alert.location.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    if (activeFilter !== 'All') {
      filtered = filtered.filter(alert => alert.severity.toLowerCase() === activeFilter.toLowerCase());
    }
    setFilteredAlerts(filtered);
  };

  useEffect(() => {
    handleFilter();
  }, [location, timeFilter, searchTerm, activeFilter, alerts]);

  const getSeverityColor = (severity) => {
    switch (severity.toLowerCase()) {
      case 'high': return 'bg-red-600';
      case 'medium': return 'bg-yellow-500';
      case 'low': return 'bg-green-500';
      default: return 'bg-gray-500';
    }
  };

  const severityFilters = ['All', 'High', 'Medium', 'Low'];

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 via-orange-50 to-white text-black relative overflow-hidden pt-20 pb-12">
      <motion.div 
        className="container mx-auto px-4 relative z-10"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {/* Filter Bar */}
        <div className="bg-white/80 backdrop-blur-md rounded-xl p-6 mb-8 border border-red-100/20 shadow-lg flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="relative w-full md:w-1/5">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <MapPin className="h-5 w-5 text-red-500" />
            </div>
            <select
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full pl-10 pr-3 py-2 bg-white border border-gray-300 rounded-lg text-black focus:outline-none focus:ring-2 focus:ring-red-500 appearance-none"
            >
              {locations.map(loc => (
                <option key={loc} value={loc} className="bg-white">{loc}</option>
              ))}
            </select>
          </div>
          <div className="relative w-full md:w-1/5">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Clock className="h-5 w-5 text-red-500" />
            </div>
            <select
              value={timeFilter}
              onChange={(e) => setTimeFilter(e.target.value)}
              className="w-full pl-10 pr-3 py-2 bg-white border border-gray-300 rounded-lg text-black focus:outline-none focus:ring-2 focus:ring-red-500 appearance-none"
            >
              {timeOptions.map(option => (
                <option key={option} value={option} className="bg-white">{option}</option>
              ))}
            </select>
          </div>
          <div className="relative w-full md:w-2/5">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-5 w-5 text-red-500" />
            </div>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search alerts..."
              className="w-full pl-10 pr-3 py-2 bg-white border border-gray-300 rounded-lg text-black focus:outline-none focus:ring-2 focus:ring-red-500"
            />
          </div>
          <div className="w-full md:w-2/5 flex gap-2 flex-wrap justify-end">
            {severityFilters.map(filter => (
              <button
                key={filter}
                onClick={() => setActiveFilter(filter)}
                className={`px-4 py-2 rounded-lg text-sm font-medium ${activeFilter === filter ? 'bg-red-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`}
              >
                {filter}
              </button>
            ))}
          </div>
        </div>

        {/* Alerts Feed */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          <div className="lg:col-span-3">
            {isLoading ? (
              <div className="flex justify-center items-center h-64">
                <Loader2 className="w-12 h-12 text-red-500 animate-spin" />
              </div>
            ) : error ? (
              <p className="text-red-500 text-center text-xl">{error}</p>
            ) : filteredAlerts.length === 0 ? (
              <p className="text-gray-600 text-center text-xl">No alerts found.</p>
            ) : (
              <motion.div 
                className="space-y-6"
                variants={containerVariants}
                initial="hidden"
                animate="visible"
              >
                {filteredAlerts.map((alert, index) => (
                  <motion.div
                    key={index}
                    className="bg-white/80 backdrop-blur-md rounded-xl p-6 border border-red-100/20 shadow-lg hover:shadow-xl transition-shadow"
                    variants={cardVariants}
                    whileHover={{ scale: 1.03, boxShadow: '0 10px 20px rgba(255, 99, 71, 0.3)' }}
                  >
                    {alert.image && (
                      <div className="mb-4 overflow-hidden rounded-lg">
                        <img src={alert.image} alt="Alert" className="w-full h-48 object-cover transform hover:scale-105 transition-transform duration-300" />
                      </div>
                    )}
                    <div className="flex items-center gap-3 mb-3">
                      <AlertTriangle className="w-6 h-6 text-red-500" />
                      <h3 className="text-xl font-semibold text-black">{alert.reason}</h3>
                    </div>
                    <div className="space-y-3 text-gray-700">
                      <div className="flex items-center gap-2">
                        <MapPin className="w-5 h-5" />
                        <span>{alert.location}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="w-5 h-5" />
                        <span>{new Date(alert.timing.from).toLocaleString()} - {new Date(alert.timing.to).toLocaleString()}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getSeverityColor(alert.severity)} text-white`}>
                          {alert.severity}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <User className="w-5 h-5" />
                        <span>Posted by: {alert.postedBy}</span>
                      </div>
                    </div>
                    <div className="flex gap-6 mt-4 text-gray-600">
                      <button className="flex items-center gap-2 hover:text-red-500 transition-colors">
                        <ThumbsUp className="w-5 h-5" /> {alert.upvotes || 0}
                      </button>
                      <button className="flex items-center gap-2 hover:text-red-500 transition-colors">
                        <ThumbsDown className="w-5 h-5" /> {alert.downvotes || 0}
                      </button>
                      <button className="flex items-center gap-2 hover:text-red-500 transition-colors">
                        <MessageCircle className="w-5 h-5" /> {alert.comments || 0}
                      </button>
                    </div>
                  </motion.div>
                ))}
              </motion.div>
            )}
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-1">
            <div className="bg-white/80 backdrop-blur-md rounded-xl p-6 border border-red-100/20 shadow-lg sticky top-24">
              <h3 className="text-xl font-bold text-red-600 mb-4 flex items-center gap-2">
                <Filter className="w-5 h-5" /> Alert Overview
              </h3>
              <div className="space-y-5">
                <p className="text-gray-700">Active Alerts: <span className="text-red-600 font-semibold">{filteredAlerts.filter(a => new Date(a.timing.to) > new Date()).length}</span></p>
                <p className="text-gray-700">Resolved Alerts: <span className="text-green-600 font-semibold">{filteredAlerts.filter(a => new Date(a.timing.to) <= new Date()).length}</span></p>
                <div className="flex flex-col gap-2">
                  <button className="w-full bg-red-600 text-white py-2 rounded-lg hover:bg-red-700 transition-colors">Show High Alerts</button>
                  <button className="w-full bg-yellow-500 text-white py-2 rounded-lg hover:bg-yellow-600 transition-colors">Show Medium Alerts</button>
                  <button className="w-full bg-green-500 text-white py-2 rounded-lg hover:bg-green-600 transition-colors">Show Low Alerts</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

// Helper function for severity color
const getSeverityColor = (severity) => {
  switch (severity.toLowerCase()) {
    case 'high': return 'bg-red-600';
    case 'medium': return 'bg-yellow-500';
    case 'low': return 'bg-green-500';
    default: return 'bg-gray-500';
  }
};

export default RoadAlerts;