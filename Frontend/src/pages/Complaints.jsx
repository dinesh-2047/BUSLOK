import React, { useState, useEffect } from 'react';
import { useEffect as useEffectProfile } from 'react';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
dayjs.extend(relativeTime);
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { AlertTriangle, FileText, Image as ImageIcon, Mic, MapPin, Bus, Clock, User, Loader2, ThumbsUp, ThumbsDown, MessageCircle, Filter, Search, Edit, Trash2 } from 'lucide-react';
import axios from 'axios';
import { SERVER } from '../api/api';
import { toast } from 'react-toastify';

const Complaints = () => {
  const navigate = useNavigate();

  // Custom delete modal state
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [complaintIdToDelete, setComplaintIdToDelete] = useState(null);

  // Open modal
  const openDeleteModal = (id) => {
    setComplaintIdToDelete(id);
    setShowDeleteModal(true);
  };

  // Close modal
  const closeDeleteModal = () => {
    setComplaintIdToDelete(null);
    setShowDeleteModal(false);
  };

  // Confirm delete
  const confirmDeleteComplaint = async () => {
    if (!complaintIdToDelete) return;
    try {
      await axios.delete(`${SERVER}/api/v1/complaints/delete/${complaintIdToDelete}`, { withCredentials: true });
      setComplaints((prev) => prev.filter((c) => c._id !== complaintIdToDelete));
      setFilteredComplaints((prev) => prev.filter((c) => c._id !== complaintIdToDelete));
      toast.success('Complaint deleted successfully!');
    } catch (err) {
      setError('Failed to delete complaint.');
      toast.error('Failed to delete complaint.');
    } finally {
      closeDeleteModal();
    }
  };

  // Edit complaint (navigate to edit page or open modal)
  const handleEditComplaint = (complaint) => {
    // Example: navigate to an edit page (implement this page as needed)
    navigate(`/complaints/edit/${complaint._id}`);
  };
  const [timeFilter, setTimeFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [complaints, setComplaints] = useState([]);
  const [filteredComplaints, setFilteredComplaints] = useState([]);
  // Active problem count
  const activeCount = complaints.filter(c => c.status === 'pending' || c.status === 'in-progress').length;
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentUserId, setCurrentUserId] = useState(null);

  // Fetch current user ID on mount
  useEffectProfile(() => {
    const fetchUser = async () => {
      try {
        const response = await axios.get(`${SERVER}/api/v1/users/current-user`, { withCredentials: true });
        if (response.data.statusCode === 200 && response.data.data && response.data.data._id) {
          setCurrentUserId(response.data.data._id);
        }
      } catch (err) {
        setCurrentUserId(null);
      }
    };
    fetchUser();
  }, []);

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

  // const handleDelete = async (id) => {
  //   if (window.confirm('Are you sure you want to delete this complaint?')) {
  //     try {
  //       await axios.delete(`${SERVER}/api/v1/complaints/${id}`, { withCredentials: true });
  //       setComplaints(complaints.filter(c => c._id !== id));
  //       setFilteredComplaints(filteredComplaints.filter(c => c._id !== id));
  //     } catch (err) {
  //       console.error('Delete Complaint Error:', err.response?.data || err.message);
  //       setError('Error deleting complaint. Please try again.');
  //     }
  //   }
  // };

  const getTypeColor = (type) => {
    switch (type.toLowerCase()) {
      case 'lost-and-found': return 'bg-red-600';
      case 'bad-behavior': return 'bg-yellow-500';
      case 'road-complaints': return 'bg-blue-500';
      case 'other': return 'bg-gray-500';
      default: return 'bg-gray-500';
    }
  };

  // const isOwnComplaint = (complaint) => {
  //   return currentUserId && complaint.userId === currentUserId;
  // };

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

  {/* Active Problem Count removed */}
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
                    className="bg-white rounded-lg shadow-md border border-gray-200"
                    variants={cardVariants}
                    whileHover={{ scale: 1.03, boxShadow: '0 10px 20px rgba(0, 0, 0, 0.1)' }}
                  >
                    {/* Header */}
                    <div className="flex items-center p-3 border-b border-gray-200">
                      <User className="w-6 h-6 text-gray-600 mr-2" />
                      <span className="font-semibold text-gray-800">{complaint.fullName}</span>
                      <span className="ml-auto text-gray-500 text-sm">
                        {complaint.createdAt ? dayjs(complaint.createdAt).fromNow() : 'Just now'}
                      </span>
                      <span className={`ml-4 px-2 py-1 rounded text-xs font-bold ${
                        complaint.status === 'pending' ? 'bg-yellow-200 text-yellow-800' :
                        complaint.status === 'in-progress' ? 'bg-blue-200 text-blue-800' :
                        complaint.status === 'resolved' ? 'bg-green-200 text-green-800' :
                        complaint.status === 'rejected' ? 'bg-red-200 text-red-800' :
                        ''
                      }`}>
                        {complaint.status ? complaint.status.replace(/-/g, ' ').toUpperCase() : 'PENDING'}
                      </span>
                    </div>

                    {/* Image like Instagram post with placeholder */}
                    <div className="w-full">
                      {complaint.itemPhoto ? (
                        <img src={complaint.itemPhoto} alt="Complaint Item" className="w-full h-64 object-cover" />
                      ) : (
                        <div className="w-full h-64 bg-gray-200 flex items-center justify-center">
                          <ImageIcon className="w-16 h-16 text-gray-400" />
                        </div>
                      )}
                    </div>

                    {/* Content */}
                    <div className="p-3">
                      {currentUserId && complaint.userId === currentUserId && (
                        <div className="flex justify-end gap-2 mb-2">
                          <button
                            onClick={() => handleEditComplaint(complaint)}
                            className="text-blue-600 hover:text-blue-800"
                            title="Edit"
                          >
                            <Edit className="w-5 h-5" />
                          </button>
                          <button
                            onClick={() => openDeleteModal(complaint._id)}
                            className="text-red-600 hover:text-red-800"
                            title="Delete"
                          >
                            <Trash2 className="w-5 h-5" />
                          </button>
                        </div>
                      )}
                      <div className={`inline-block px-2 py-1 rounded-full text-white text-xs mb-2 ${getTypeColor(complaint.type)}`}>
                        {complaint.type.replace(/-/g, ' ').toUpperCase()}
                      </div>
                      <p className="text-gray-700 mb-2">{complaint.description}</p>

                      {/* Audio Player */}
                      {complaint.audioRecording && (
                        <div className="mb-2">
                          <audio controls className="w-full">
                            <source src={complaint.audioRecording} type="audio/mpeg" />
                            Your browser does not support the audio element.
                          </audio>
                        </div>
                      )}

                      {/* Details */}
                      <div className="text-gray-600 text-sm space-y-1">
                        {complaint.busNumber && (
                          <div className="flex items-center gap-1">
                            <Bus className="w-4 h-4" />
                            <span>Bus: {complaint.busNumber}</span>
                          </div>
                        )}
                        {complaint.place && (
                          <div className="flex items-center gap-1">
                            <MapPin className="w-4 h-4" />
                            <span>Place: {complaint.place}</span>
                          </div>
                        )}
                        {complaint.busRoute && (
                          <div className="flex items-center gap-1">
                            <MapPin className="w-4 h-4" />
                            <span>Route: {complaint.busRoute}</span>
                          </div>
                        )}
                        {complaint.busTiming && (
                          <div className="flex items-center gap-1">
                            <Clock className="w-4 h-4" />
                            <span>Time: {complaint.busTiming}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex justify-between items-center p-3 border-t border-gray-200">
                      <div className="flex space-x-4 text-gray-600">
                        <button className="flex items-center gap-1 hover:text-red-500">
                          <ThumbsUp className="w-5 h-5" /> {complaint.upvotes || 0}
                        </button>
                        <button className="flex items-center gap-1 hover:text-red-500">
                          <ThumbsDown className="w-5 h-5" /> {complaint.downvotes || 0}
                        </button>
                        <button className="flex items-center gap-1 hover:text-red-500">
                          <MessageCircle className="w-5 h-5" /> {complaint.comments || 0}
                        </button>
                      </div>
                      {/* Removed bottom edit/delete icons as requested */}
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
                <p className="text-gray-700">Active Complaints: <span className="text-red-600 font-semibold">{filteredComplaints.filter(c => c.status === 'pending' || c.status === 'in-progress').length}</span></p>
                <p className="text-gray-700">Resolved Complaints: <span className="text-green-600 font-semibold">{filteredComplaints.filter(c => c.status === 'resolved').length}</span></p>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    {/* Custom Delete Confirmation Modal */}
    {showDeleteModal && (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
        <div className="bg-white rounded-lg shadow-lg p-8 max-w-sm w-full text-center relative">
          <h2 className="text-xl font-bold mb-4 text-red-600">Delete Complaint</h2>
          <p className="mb-6 text-gray-700">Are you sure you want to delete this complaint? This action cannot be undone.</p>
          <div className="flex justify-center gap-4">
            <button
              onClick={confirmDeleteComplaint}
              className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 font-semibold"
            >
              Yes, Delete
            </button>
            <button
              onClick={closeDeleteModal}
              className="px-4 py-2 bg-gray-300 text-gray-800 rounded hover:bg-gray-400 font-semibold"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    )}
    </div>
  );
};

export default Complaints;