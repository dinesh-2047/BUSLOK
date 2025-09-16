import React, { useState, useEffect, useRef } from 'react';
import { useEffect as useEffectProfile } from 'react';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
dayjs.extend(relativeTime);
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { AlertTriangle, MapPin, Bus, Clock, Loader2, ThumbsUp, ThumbsDown, MessageCircle, Filter, Search, Edit, Trash2 } from 'lucide-react';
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
  const [highlightId, setHighlightId] = useState(null);
  const cardRefs = useRef({});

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
    const params = new URLSearchParams(window.location.search);
    const h = params.get('highlight');
    if (h) setHighlightId(h);
  }, []);

  useEffect(() => {
    if (!highlightId) return;
    const el = cardRefs.current[highlightId];
    if (el) {
      setTimeout(() => {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.classList.add('ring-2','ring-orange-400');
        setTimeout(() => el.classList.remove('ring-2','ring-orange-400'), 2200);
      }, 300);
    }
  }, [highlightId, filteredComplaints]);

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
                className="flex flex-col gap-5"
                variants={containerVariants}
                initial="hidden"
                animate="visible"
              >
                {filteredComplaints.map((complaint) => (
                  <motion.div
                    key={complaint._id || complaint.id}
                    ref={el => { if (complaint._id) cardRefs.current[complaint._id] = el; }}
                    className="group bg-white/95 rounded-lg border border-red-100/50 shadow hover:shadow-md transition-all relative overflow-hidden flex flex-col h-full max-w-xl w-full mx-auto"
                    variants={cardVariants}
                    whileHover={{ scale: 1.01 }}
                  >
                    {/* Media: only show if available */}
                    {complaint.itemPhoto && (
                      <div className="w-full aspect-[5/4] bg-gray-100 border-b border-gray-200 flex items-center justify-center overflow-hidden">
                        <img
                          src={complaint.itemPhoto}
                          alt="Complaint"
                          className="object-cover w-full h-full"
                          loading="lazy"
                        />
                      </div>
                    )}

                    <div className="flex-1 flex flex-col px-3 py-2.5">
                      <div className="flex items-center gap-2 mb-0.5">
                        <div className="p-1 rounded-full bg-gradient-to-br from-red-500 to-orange-500 text-white shadow-sm">
                          <AlertTriangle className="w-3.5 h-3.5" />
                        </div>
                        <h3 className="text-sm font-semibold text-black truncate max-w-[10rem] md:max-w-[14rem]">
                          {complaint.fullName || 'User'}
                        </h3>
                        <span className="text-[11px] text-gray-500 ml-auto">
                          {complaint.createdAt ? dayjs(complaint.createdAt).fromNow() : 'Just now'}
                        </span>
                        {complaint.status && (
                          <span className={`inline-flex items-center gap-1 text-white text-[9px] font-semibold px-1.5 py-0.5 rounded-full ml-2 ${
                            complaint.status === 'pending' ? 'bg-yellow-500' :
                            complaint.status === 'in-progress' ? 'bg-blue-500' :
                            complaint.status === 'resolved' ? 'bg-green-600' :
                            complaint.status === 'rejected' ? 'bg-red-600' : 'bg-gray-500'
                          }`}>
                            {complaint.status.replace(/-/g, ' ')}
                          </span>
                        )}
                      </div>

                      <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-gray-600">
                        <span className={`inline-flex items-center px-1.5 py-0.5 rounded-full text-[9px] font-medium ${getTypeColor(complaint.type)} text-white`}>
                          {complaint.type?.replace(/-/g, ' ') || 'complaint'}
                        </span>
                        {complaint.busNumber && (
                          <span className="inline-flex items-center gap-1"><Bus className="w-3.5 h-3.5 text-red-500" />{complaint.busNumber}</span>
                        )}
                        {complaint.place && (
                          <span className="inline-flex items-center gap-1"><MapPin className="w-3.5 h-3.5 text-orange-500" />{complaint.place}</span>
                        )}
                        {complaint.busRoute && (
                          <span className="inline-flex items-center gap-1"><MapPin className="w-3.5 h-3.5 text-rose-500" />{complaint.busRoute}</span>
                        )}
                        {complaint.busTiming && (
                          <span className="inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5 text-amber-600" />{complaint.busTiming}</span>
                        )}
                      </div>

                      {complaint.description && (
                        <p className="mt-1 text-[13px] text-gray-700 leading-snug">
                          {complaint.description}
                        </p>
                      )}

                      {/* Audio (only if present) */}
                      {complaint.audioRecording && (
                        <div className="mt-2">
                          <audio controls preload="none" className="w-full h-8">
                            <source src={complaint.audioRecording} type="audio/mpeg" />
                            Your browser does not support the audio element.
                          </audio>
                        </div>
                      )}

                      {/* Actions */}
                      <div className="flex flex-wrap gap-2.5 mt-2 text-gray-600 items-center border-t border-red-100 pt-1.5 text-[11px]">
                        <button className="flex items-center gap-1 hover:text-red-500 transition-colors">
                          <ThumbsUp className="w-3.5 h-3.5" /> {complaint.upvotes || 0}
                        </button>
                        <button className="flex items-center gap-1 hover:text-red-500 transition-colors">
                          <ThumbsDown className="w-3.5 h-3.5" /> {complaint.downvotes || 0}
                        </button>
                        <button className="flex items-center gap-1 hover:text-red-500 transition-colors">
                          <MessageCircle className="w-4 h-4" /> {complaint.comments || 0}
                        </button>
                        {currentUserId && complaint.userId === currentUserId && (
                          <>
                            <button onClick={() => handleEditComplaint(complaint)} className="flex items-center gap-1 text-blue-600 hover:text-blue-700 font-semibold">
                              <Edit className="w-3.5 h-3.5" /> Edit
                            </button>
                            <button onClick={() => openDeleteModal(complaint._id)} className="flex items-center gap-1 text-red-600 hover:text-red-700 font-semibold">
                              <Trash2 className="w-3.5 h-3.5" /> Delete
                            </button>
                          </>
                        )}
                      </div>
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