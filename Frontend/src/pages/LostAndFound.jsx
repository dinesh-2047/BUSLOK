import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { AlertTriangle, FileText, Image, Mic, MapPin, Bus, Clock, User, Loader2 } from 'lucide-react';
import axios from 'axios';
import { SERVER } from '../api/api';

const LostAndFound = () => {
  const [complaints, setComplaints] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  // Animation variants
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.5 } }
  };

  useEffect(() => {
    const fetchComplaints = async () => {
      setIsLoading(true);
      setError('');
      try {
  const response = await axios.get(`${SERVER}/api/v1/complaints/lost-found`, {
          withCredentials: true,
        });
        if (response.data.statusCode === 200) {
          setComplaints(response.data.data || []);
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 via-orange-50 to-white text-black relative overflow-hidden pt-20 pb-12">
      <motion.div 
        className="container mx-auto px-4"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-center mb-12">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-red-500 to-orange-500 bg-clip-text text-transparent mb-4 md:mb-0">
            Lost and Found Complaints
          </h1>
          <Link
            to="/register-complaint"
            className="bg-gradient-to-r from-red-600 to-orange-600 text-white font-bold py-3 px-6 rounded-full flex items-center gap-2"
          >
            <motion.div
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <AlertTriangle className="w-5 h-5" />
            </motion.div>
            Register Complaint
          </Link>
        </div>

        {/* Complaints List */}
        {isLoading ? (
          <div className="flex justify-center items-center h-64">
            <Loader2 className="w-12 h-12 text-red-500 animate-spin" />
          </div>
        ) : error ? (
          <p className="text-red-500 text-center text-xl">{error}</p>
        ) : complaints.length === 0 ? (
          <p className="text-gray-600 text-center text-xl">No complaints found.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {complaints.map((complaint, index) => (
              <motion.div
                key={index}
                className="bg-white/40 backdrop-blur-xl rounded-2xl p-6 border border-red-100/20"
                variants={itemVariants}
                whileHover={{ scale: 1.02 }}
              >
                <div className="flex items-center gap-2 mb-4">
                  <AlertTriangle className="w-6 h-6 text-red-500" />
                  <h3 className="text-xl font-bold text-red-600">{complaint.type}</h3>
                </div>
                <div className="space-y-2 text-gray-700">
                  <div className="flex items-center gap-2">
                    <User className="w-5 h-5" />
                    <span>{complaint.fullName}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <FileText className="w-5 h-5" />
                    <span>{complaint.description}</span>
                  </div>
                  {complaint.itemPhoto && (
                    <div className="flex items-center gap-2">
                      <Image className="w-5 h-5" />
                      <span>Item Photo Available</span>
                    </div>
                  )}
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
              </motion.div>
            ))}
          </div>
        )}
      </motion.div>
    </div>
  );
};

export default LostAndFound;