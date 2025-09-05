import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { AlertTriangle, FileText, Image as ImageIcon, Mic, MapPin, Bus, Clock, User, Loader2, ThumbsUp, ThumbsDown, MessageCircle, Filter, Search } from 'lucide-react';
import axios from 'axios';
import { SERVER } from '../api/api';

const Complaints = () => {
  const [timeFilter, setTimeFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [complaints, setComplaints] = useState([]);
  const [filteredComplaints, setFilteredComplaints] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const timeOptions = ['All', '24 Hours', '1 Week'];
  const typeOptions = ['All', 'Lost and Found', 'Bad Behavior', 'Road Complaints', 'Other'];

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
    const fetchComplaints = async () => {
      setIsLoading(true);
      setError('');
      try {
  const response = await axios.get(`${SERVER}/api/v1/complaints`, {
          withCredentials: true,
        });
        if (response.data.statusCode === 200) {
          setComplaints(response.data.data || []);
          setFilteredComplaints(response.data.data || []);
        } else {
          setError('Failed to fetch complaints');
        }
      } catch (err) {
        console.error('Fetch Complaints Error:', err.response?.data || err.message);
        setError('Error fetching complaints. Please try again later.');
      } finally {
        setIsLoading(false);
      }
    };
    fetchComplaints();
  }, []);

  const handleFilter = () => {
    const now = new Date();
    let filtered = [...complaints];
    if (timeFilter === '24 Hours') {
      const twentyFourHoursAgo = new Date(now - 24 * 60 * 60 * 1000);
      filtered = filtered.filter(complaint => new Date(complaint.createdAt) >= twentyFourHoursAgo);
    } else if (timeFilter === '1 Week') {
      const oneWeekAgo = new Date(now - 7 * 24 * 60 * 60 * 1000);
      filtered = filtered.filter(complaint => new Date(complaint.createdAt) >= oneWeekAgo);
    }
    if (typeFilter !== 'All') {
      filtered = filtered.filter(complaint => complaint.type === typeFilter.toLowerCase().replace(/\s/g, '-'));
    }
    if (searchTerm) {
      filtered = filtered.filter(complaint =>
        complaint.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        complaint.place.toLowerCase().includes(searchTerm.toLowerCase()) ||
        complaint.busNumber?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    setFilteredComplaints(filtered);
  };

  useEffect(() => {
    handleFilter();
  }, [timeFilter, typeFilter, searchTerm, complaints]);

  const getTypeColor = (type) => {
    switch (type.toLowerCase()) {
      case 'lost-and-found': return 'bg-red-600';
      case 'bad-behavior': return 'bg-yellow-500';
      case 'road-complaints': return 'bg-blue-500';
      case 'other': return 'bg-gray-500';
      default: return 'bg-gray-500';
    }
  };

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
          <div className="relative w-full md:w-1/4">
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
          <div className="relative w-full md:w-1/4">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Filter className="h-5 w-5 text-red-500" />
            </div>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="w-full pl-10 pr-3 py-2 bg-white border border-gray-300 rounded-lg text-black focus:outline-none focus:ring-2 focus:ring-red-500 appearance-none"
            >
              {typeOptions.map(option => (
                <option key={option} value={option} className="bg-white">{option}</option>
              ))}
            </select>
          </div>
          <div className="relative w-full md:w-1/2">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-5 w-5 text-red-500" />
            </div>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search complaints..."
              className="w-full pl-10 pr-3 py-2 bg-white border border-gray-300 rounded-lg text-black focus:outline-none focus:ring-2 focus:ring-red-500"
            />
          </div>
          <Link
            to="/register-complaint"
            className="bg-gradient-to-r from-red-600 to-orange-600 text-white font-bold py-3 px-6 rounded-full flex items-center gap-2 whitespace-nowrap"
          >
            <AlertTriangle className="w-5 h-5" />
            Register Complaint
          </Link>
        </div>

        {/* Complaints Feed */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          <div className="lg:col-span-3">
            {isLoading ? (
              <div className="flex justify-center items-center h-64">
                <Loader2 className="w-12 h-12 text-red-500 animate-spin" />
              </div>
            ) : error ? (
              <p className="text-red-500 text-center text-xl">{error}</p>
            ) : filteredComplaints.length === 0 ? (
              <p className="text-gray-600 text-center text-xl">No complaints found.</p>
            ) : (
              <motion.div 
                className="space-y-6"
                variants={containerVariants}
                initial="hidden"
                animate="visible"
              >
                {filteredComplaints.map((complaint, index) => (
                  <motion.div
                    key={index}
                    className="bg-white/80 backdrop-blur-md rounded-xl p-6 border border-red-100/20 shadow-lg hover:shadow-xl transition-shadow"
                    variants={cardVariants}
                    whileHover={{ scale: 1.03, boxShadow: '0 10px 20px rgba(255, 99, 71, 0.3)' }}
                  >
                    {complaint.itemPhoto && (
                      <div className="mb-4 overflow-hidden rounded-lg">
                        <img src={complaint.itemPhoto} alt="Complaint Item" className="w-full h-48 object-cover transform hover:scale-105 transition-transform duration-300" />
                      </div>
                    )}
                    <div className="flex items-center gap-3 mb-3">
                      <AlertTriangle className="w-6 h-6 text-red-500" />
                      <h3 className="text-xl font-semibold text-black">{complaint.type.replace(/-/g, ' ')}</h3>
                    </div>
                    <div className="space-y-3 text-gray-700">
                      <div className="flex items-center gap-2">
                        <User className="w-5 h-5" />
                        <span>{complaint.fullName}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <FileText className="w-5 h-5" />
                        <span>{complaint.description}</span>
                      </div>
                      {complaint.audioRecording && (
                        <div className="flex items-center gap-2">
                          <Mic className="w-5 h-5" />
                          <span>Audio Recording Available</span>
                        </div>
                      )}
                      {complaint.busNumber && (
                        <div className="flex items-center gap-2">
                          <Bus className="w-5 h-5" />
                          <span>Bus Number: {complaint.busNumber}</span>
                        </div>
                      )}
                      {complaint.place && (
                        <div className="flex items-center gap-2">
                          <MapPin className="w-5 h-5" />
                          <span>Place: {complaint.place}</span>
                        </div>
                      )}
                      {complaint.busRoute && (
                        <div className="flex items-center gap-2">
                          <MapPin className="w-5 h-5" />
                          <span>Bus Route: {complaint.busRoute}</span>
                        </div>
                      )}
                      {complaint.busTiming && (
                        <div className="flex items-center gap-2">
                          <Clock className="w-5 h-5" />
                          <span>Bus Timing: {complaint.busTiming}</span>
                        </div>
                      )}
                    </div>
                    <div className="flex gap-6 mt-4 text-gray-600">
                      <button className="flex items-center gap-2 hover:text-red-500 transition-colors">
                        <ThumbsUp className="w-5 h-5" /> {complaint.upvotes || 0}
                      </button>
                      <button className="flex items-center gap-2 hover:text-red-500 transition-colors">
                        <ThumbsDown className="w-5 h-5" /> {complaint.downvotes || 0}
                      </button>
                      <button className="flex items-center gap-2 hover:text-red-500 transition-colors">
                        <MessageCircle className="w-5 h-5" /> {complaint.comments || 0}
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
                <Filter className="w-5 h-5" /> Complaint Overview
              </h3>
              <div className="space-y-5">
                <p className="text-gray-700">Active Complaints: <span className="text-red-600 font-semibold">{filteredComplaints.filter(c => c.status === 'active').length}</span></p>
                <p className="text-gray-700">Resolved Complaints: <span className="text-green-600 font-semibold">{filteredComplaints.filter(c => c.status === 'resolved').length}</span></p>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

// Helper function for type color
const getTypeColor = (type) => {
  switch (type.toLowerCase()) {
    case 'lost-and-found': return 'bg-red-600';
    case 'bad-behavior': return 'bg-yellow-500';
    case 'road-complaints': return 'bg-blue-500';
    case 'other': return 'bg-gray-500';
    default: return 'bg-gray-500';
  }
};

export default Complaints;