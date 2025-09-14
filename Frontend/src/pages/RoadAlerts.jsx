import { SERVER } from '../api/api';
import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { MapPin, Search, AlertTriangle, Clock, User, ThumbsUp, ThumbsDown, MessageCircle, Filter, Loader2, CheckCircle2, XCircle, Edit, PlusCircle, ShieldCheck } from 'lucide-react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const RoadAlerts = () => {
  const [location, setLocation] = useState('All');
  const [timeFilter, setTimeFilter] = useState('Today');
  const [searchTerm, setSearchTerm] = useState('');
  const [alerts, setAlerts] = useState([]);
  const [filteredAlerts, setFilteredAlerts] = useState([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [pageSize, setPageSize] = useState(6);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeFilter, setActiveFilter] = useState('All');
  const [lastUpdated, setLastUpdated] = useState(null);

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

  const fetchAlerts = async (overridePage = page) => {
    setIsLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ page: overridePage, limit: pageSize });
      if (activeFilter !== 'All') params.append('severity', activeFilter.toLowerCase());
      if (searchTerm) params.append('q', searchTerm.trim());
      const response = await axios.get(`${SERVER}/api/v1/road-alerts?${params.toString()}`, { withCredentials: true });
      if (response.data.statusCode === 200) {
        const payload = response.data.data;
        setAlerts(payload.items || []);
        setFilteredAlerts(payload.items || []);
        setPages(payload.pages || 1);
        setTotal(payload.total || (payload.items?.length || 0));
        setPage(payload.page || overridePage);
        setLastUpdated(new Date());
      } else setError('Failed to fetch road alerts');
    } catch (err) {
      console.error('Fetch Alerts Error:', err.response?.data || err.message);
      setError('Error fetching road alerts. Please try again later.');
    } finally { setIsLoading(false); }
  };

  useEffect(() => { fetchAlerts(1); }, [activeFilter, pageSize]);
  useEffect(() => { const debounce = setTimeout(()=> fetchAlerts(1), 400); return ()=> clearTimeout(debounce); }, [searchTerm]);

  // Auto-refresh disabled as per request; manual refresh via button only.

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
  const navigate = useNavigate();

  const [currentUserId, setCurrentUserId] = useState(null);
  const [currentUserRole, setCurrentUserRole] = useState(null);
  const isAuthority = ['admin','moderator'].includes(currentUserRole || '');

  useEffect(()=> {
    (async () => {
      try {
        const res = await axios.get(`${SERVER}/api/v1/users/current-user`, { withCredentials: true });
        if (res.data?.data?._id) {
          setCurrentUserId(res.data.data._id);
          setCurrentUserRole(res.data.data.role);
        }
      } catch { /* silent */ }
    })();
  }, []);

  const refresh = () => fetchAlerts(page);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this road alert?')) return;
    try { await axios.delete(`${SERVER}/api/v1/road-alerts/${id}`, { withCredentials: true }); refresh(); } catch(e){ console.error(e); }
  };

  const handleVerify = async (id) => {
    try { await axios.patch(`${SERVER}/api/v1/road-alerts/${id}/verify`, {}, { withCredentials: true }); refresh(); } catch(e){ console.error(e); }
  };

  const handleEdit = (alert) => {
    navigate('/road-alerts/create', { state: { edit: true, alert } });
  };

  const timeAgo = (dateStr) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const sec = Math.floor(diff/1000);
    if (sec < 60) return sec + 's ago';
    const min = Math.floor(sec/60);
    if (min < 60) return min + 'm ago';
    const hr = Math.floor(min/60);
    if (hr < 24) return hr + 'h ago';
    const day = Math.floor(hr/24);
    if (day < 7) return day + 'd ago';
    const wk = Math.floor(day/7);
    if (wk < 4) return wk + 'w ago';
    const mo = Math.floor(day/30);
    if (mo < 12) return mo + 'mo ago';
    const yr = Math.floor(day/365);
    return yr + 'y ago';
  };

  const vote = async (id, type) => {
    try {
      await axios.post(`${SERVER}/api/v1/road-alerts/${id}/${type}`, {}, { withCredentials: true });
      refresh();
    } catch(e) { console.error('vote failed', e); }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 via-orange-50 to-white text-black relative overflow-hidden pt-20 pb-12">
      <motion.div 
        className="container mx-auto px-4 relative z-10"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
  {/* Filter / Action Bar */}
  <div className="bg-gradient-to-r from-red-500/90 via-orange-400/90 to-rose-400/90 backdrop-blur-md rounded-xl p-6 mb-8 border border-red-200/30 shadow-lg flex flex-col md:flex-row gap-4 items-center justify-between text-white">
          <div className="relative w-full md:w-1/5">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <MapPin className="h-5 w-5 text-red-500" />
            </div>
            <select
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full pl-10 pr-3 py-2 bg-white/90 border border-white/40 rounded-lg text-black focus:outline-none focus:ring-2 focus:ring-red-500 appearance-none"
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
              className="w-full pl-10 pr-3 py-2 bg-white/90 border border-white/40 rounded-lg text-black focus:outline-none focus:ring-2 focus:ring-red-500 appearance-none"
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
              className="w-full pl-10 pr-3 py-2 bg-white/90 border border-white/40 rounded-lg text-black focus:outline-none focus:ring-2 focus:ring-red-500"
            />
          </div>
          <div className="w-full md:w-2/5 flex gap-2 flex-wrap justify-end">
            {severityFilters.map(filter => (
              <button
                key={filter}
                onClick={() => setActiveFilter(filter)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${activeFilter === filter ? 'bg-white text-red-600 shadow' : 'bg-white/30 text-white hover:bg-white/60 hover:text-red-700'}`}
              >
                {filter}
              </button>
            ))}
            <button
              onClick={() => navigate('/road-alerts/create')}
              className="flex items-center gap-2 bg-white text-red-600 px-4 py-2 rounded-lg text-sm font-semibold shadow hover:bg-red-50"
            >
              <PlusCircle className="w-4 h-4" /> Create Alert
            </button>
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
                {filteredAlerts.map((alert) => {
                  const owner = alert.createdBy?._id || alert.createdBy;
                  const canEdit = (owner && owner === currentUserId) || isAuthority;
                  const canDelete = canEdit || isAuthority;
                  const canVerify = isAuthority && !alert.isVerified;
                  return (
                  <motion.div
                    key={alert._id || alert.id}
                    className="group bg-white/90 backdrop-blur-md rounded-xl p-6 border border-red-100/40 shadow-lg hover:shadow-2xl transition-all relative overflow-hidden max-w-4xl lg:max-w-3xl mx-auto"
                    variants={cardVariants}
                    whileHover={{ scale: 1.03, boxShadow: '0 10px 20px rgba(255, 99, 71, 0.3)' }}
                  >
                    {alert.image && (
                      <div className="mb-4 overflow-hidden rounded-lg bg-gray-100" style={{ aspectRatio: '16 / 9' }}>
                        <img
                          src={alert.image}
                          alt="Alert"
                          className="w-full h-full object-contain md:object-cover transition-transform duration-300 group-hover:scale-105"
                          loading="lazy"
                        />
                      </div>
                    )}
                    <div className="flex items-start justify-between mb-3 flex-wrap gap-3">
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-full bg-gradient-to-br from-red-500 to-orange-500 text-white shadow">
                          <AlertTriangle className="w-4 h-4" />
                        </div>
                        <h3 className="text-xl font-semibold text-black tracking-tight">{alert.reason}</h3>
                      </div>
                      <div className="flex items-center gap-2 flex-wrap justify-end">
                        {alert.isVerified ? (
                          <span className="inline-flex items-center gap-1 text-green-600 text-xs font-semibold bg-green-100 px-2 py-1 rounded-full"><ShieldCheck className="w-3 h-3" />Verified</span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-yellow-700 text-xs font-semibold bg-yellow-100 px-2 py-1 rounded-full"><XCircle className="w-3 h-3" />Not Verified</span>
                        )}
                        <span className="text-[10px] uppercase tracking-wide text-gray-500 font-medium bg-gray-100 px-2 py-1 rounded-full">{timeAgo(alert.createdAt || alert.timing?.from)}</span>
                      </div>
                    </div>
                    <div className="space-y-3 text-gray-700 text-sm">
                      <div className="flex items-center gap-2">
                        <MapPin className="w-5 h-5 text-red-500" />
                        <span className="font-medium">{alert.location}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="w-5 h-5 text-orange-500" />
                        <span>{new Date(alert.timing.from).toLocaleString()} – {new Date(alert.timing.to).toLocaleString()}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getSeverityColor(alert.severity)} text-white`}>
                          {alert.severity}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <User className="w-5 h-5 text-rose-500" />
                        <span className="italic">Posted by: {alert.createdBy?.username || alert.createdBy?.fullName || 'User'}</span>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-4 mt-5 text-gray-600 items-center border-t border-red-100 pt-4 text-sm">
                      <button onClick={()=>vote(alert._id,'upvote')} className="flex items-center gap-1 hover:text-red-500 transition-colors">
                        <ThumbsUp className="w-4 h-4" /> {alert.upvotes || 0}
                      </button>
                      <button onClick={()=>vote(alert._id,'downvote')} className="flex items-center gap-1 hover:text-red-500 transition-colors">
                        <ThumbsDown className="w-4 h-4" /> {alert.downvotes || 0}
                      </button>
                      <button className="flex items-center gap-2 hover:text-red-500 transition-colors">
                        <MessageCircle className="w-5 h-5" /> {alert.commentsCount || 0}
                      </button>
                      {canEdit && (
                        <button onClick={()=>handleEdit(alert)} className="flex items-center gap-1 text-blue-600 hover:text-blue-700 text-xs font-semibold">
                          <Edit className="w-4 h-4" /> Edit
                        </button>
                      )}
                      {canVerify && (
                        <button onClick={()=>handleVerify(alert._id || alert.id)} className="flex items-center gap-1 text-green-600 hover:text-green-700 text-xs font-semibold">
                          <CheckCircle2 className="w-4 h-4" /> Verify
                        </button>
                      )}
                      {canDelete && (
                        <button onClick={()=>handleDelete(alert._id || alert.id)} className="flex items-center gap-1 text-red-600 hover:text-red-700 text-xs font-semibold">
                          <XCircle className="w-4 h-4" /> Delete
                        </button>
                      )}
                    </div>
                  </motion.div>
                )})}
              </motion.div>
            )}
            {/* Pagination */}
            <div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="text-xs text-gray-500 flex flex-col sm:flex-row gap-1 sm:items-center">
                <span>Showing page {page} of {pages} • {total} total alerts</span>
                <span className="opacity-70">Last updated: {lastUpdated ? lastUpdated.toLocaleTimeString() : '—'}</span>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <button disabled={page===1} onClick={()=> fetchAlerts(page-1)} className={`px-3 py-1.5 rounded-lg text-sm font-medium border ${page===1? 'opacity-40 cursor-not-allowed':'hover:bg-red-50'} `}>Prev</button>
                {Array.from({length: pages}).slice(0,6).map((_,i)=>{
                  const p = i+1; return <button key={p} onClick={()=> fetchAlerts(p)} className={`w-9 h-9 rounded-lg text-sm font-semibold border flex items-center justify-center ${p===page? 'bg-red-600 text-white border-red-600':'hover:bg-red-50'}`}>{p}</button>
                })}
                {pages>6 && <span className="text-sm px-2">...</span>}
                <button disabled={page===pages} onClick={()=> fetchAlerts(page+1)} className={`px-3 py-1.5 rounded-lg text-sm font-medium border ${page===pages? 'opacity-40 cursor-not-allowed':'hover:bg-red-50'} `}>Next</button>
                <select value={pageSize} onChange={e=>{setPageSize(Number(e.target.value)); setPage(1);}} className="ml-2 border rounded-lg text-sm px-2 py-1">
                  {[6,9,12,18].map(s=> <option key={s} value={s}>{s}/page</option>)}
                </select>
                <button onClick={()=> refresh()} disabled={isLoading} className={`px-3 py-1.5 rounded-lg text-sm font-medium border ${isLoading? 'opacity-50 cursor-not-allowed':'hover:bg-red-50'}`}>{isLoading? 'Loading...' : 'Refresh'}</button>
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-1">
            <div className="bg-white/90 backdrop-blur-md rounded-xl p-6 border border-red-200/40 shadow-lg sticky top-24 space-y-5">
              <h3 className="text-xl font-bold text-red-600 mb-4 flex items-center gap-2">
                <Filter className="w-5 h-5" /> Alert Overview
              </h3>
              <div className="grid grid-cols-2 gap-4 text-center text-xs">
                <div className="p-3 rounded-lg bg-gradient-to-br from-red-600 to-orange-500 text-white shadow">
                  <div className="font-bold text-lg">{filteredAlerts.filter(a => new Date(a.timing.to) > new Date()).length}</div>
                  <div className="uppercase tracking-wide">Active</div>
                </div>
                <div className="p-3 rounded-lg bg-gradient-to-br from-green-500 to-emerald-500 text-white shadow">
                  <div className="font-bold text-lg">{filteredAlerts.filter(a => new Date(a.timing.to) <= new Date()).length}</div>
                  <div className="uppercase tracking-wide">Resolved</div>
                </div>
              </div>
              <div className="flex flex-col gap-2 pt-2">
                <button onClick={()=> setActiveFilter('High')} className="w-full bg-red-600 text-white py-2 rounded-lg hover:bg-red-700 transition-colors text-sm">High Severity</button>
                <button onClick={()=> setActiveFilter('Medium')} className="w-full bg-yellow-500 text-white py-2 rounded-lg hover:bg-yellow-600 transition-colors text-sm">Medium Severity</button>
                <button onClick={()=> setActiveFilter('Low')} className="w-full bg-green-500 text-white py-2 rounded-lg hover:bg-green-600 transition-colors text-sm">Low Severity</button>
                <button onClick={()=> setActiveFilter('All')} className="w-full bg-gray-200 text-gray-700 py-2 rounded-lg hover:bg-gray-300 transition-colors text-sm">Reset Filter</button>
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