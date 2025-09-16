
import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, CheckCircle, UserCheck, UserX, FileText, Bus, Users, Loader2, PlusCircle, Edit3, ShieldCheck, XCircle, Search, RefreshCcw } from 'lucide-react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { SERVER } from '../../api/api';
import { toast } from 'react-toastify';

const AuthorityDashboard = () => {
  const [complaints, setComplaints] = useState([]);
  const [pendingVerifications, setPendingVerifications] = useState([]);
  const [buses, setBuses] = useState([]);
  const [stats, setStats] = useState({ users: null, buses: null, activeBuses: null, drivers: null, conductors: null, stops: null, routes: null, complaints: null });
  const [roadAlerts, setRoadAlerts] = useState([]);
  const [roadAlertsLoading, setRoadAlertsLoading] = useState(true);
  const [roadAlertSearch, setRoadAlertSearch] = useState('');
  const [complaintsLoading, setComplaintsLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);
  const [verificationsLoading, setVerificationsLoading] = useState(false);
  const [busesLoading, setBusesLoading] = useState(true);

  useEffect(() => {
    // Fetch complaints independently
    (async () => {
      try {
        const res = await axios.get(`${SERVER}/api/v1/complaints`, { withCredentials: true });
        const list = res.data.data || [];
        setComplaints(list);
        // Fallback: if stats failed or complaints count not set yet, derive it here
        setStats(prev => {
          if (prev && (prev.complaints === null || prev.complaints === undefined)) {
            return { ...prev, complaints: list.length };
          }
          return prev;
        });
      } catch (e) {
        toast.error('Failed to load complaints');
      } finally {
        setComplaintsLoading(false);
      }
    })();
    // Fetch pending role approvals
    (async () => {
      setVerificationsLoading(true);
      try {
        const res = await axios.get(`${SERVER}/api/v1/users/pending-role-approvals`, { withCredentials: true });
        setPendingVerifications(Array.isArray(res.data.data) ? res.data.data : []);
      } catch (e) {
        toast.error('Failed to load pending role approvals');
      } finally {
        setVerificationsLoading(false);
      }
    })();
    // Fetch stats
    (async () => {
      try {
        const res = await axios.get(`${SERVER}/api/v1/system/stats`, { withCredentials: true });
        if (res.data && res.data.data) setStats(res.data.data);
      } catch (e) {
        toast.error('Failed to load stats');
      } finally {
        setStatsLoading(false);
      }
    })();
    // Fetch buses for assignment dropdown
    (async () => {
      try {
        const res = await axios.get(`${SERVER}/api/v1/buses`, { withCredentials: true });
        setBuses(res.data.data || []);
      } catch (e) {
        toast.error('Failed to load buses');
      } finally {
        setBusesLoading(false);
      }
    })();
    // Fetch road alerts (may return paginated structure or raw array)
    (async () => {
      try {
        const res = await axios.get(`${SERVER}/api/v1/road-alerts?paginated=false`, { withCredentials: true });
        const data = res.data.data;
        if (Array.isArray(data)) setRoadAlerts(data);
        else if (data && Array.isArray(data.items)) setRoadAlerts(data.items);
        else setRoadAlerts([]);
      } catch (e) {
        toast.error('Failed to load road alerts');
      } finally {
        setRoadAlertsLoading(false);
      }
    })();
  }, []);
  // Update complaint status
  const handleStatusChange = async (complaintId, newStatus) => {
    try {
      await axios.patch(`${SERVER}/api/v1/complaints/${complaintId}/status`, { status: newStatus }, { withCredentials: true });
      setComplaints(complaints => complaints.map(c => c._id === complaintId ? { ...c, status: newStatus } : c));
      toast.success(`Status updated to ${newStatus}`);
    } catch {
      toast.error('Failed to update status.');
    }
  };

  // Assign bus to user
  const handleAssignBus = async (userId, busId) => {
    try {
      await axios.post(`${SERVER}/api/v1/buses/assign`, { userId, busId }, { withCredentials: true });
      setPendingVerifications(pendingVerifications => pendingVerifications.map(u => u._id === userId ? { ...u, assignedBus: busId } : u));
      toast.success('Bus assigned!');
    } catch {
      toast.error('Failed to assign bus.');
    }
  };

  const handleVerify = async (userId, approve) => {
    try {
      await axios.post(`${SERVER}/api/v1/users/approve-role`, { userId, approve }, { withCredentials: true });
      setPendingVerifications(pendingVerifications.filter(u => u._id !== userId));
      toast.success(approve ? 'User verified!' : 'User rejected!');
    } catch {
      toast.error('Failed to update verification.');
    }
  };

  // Road alert actions
  const refreshRoadAlerts = async () => {
    try {
      const res = await axios.get(`${SERVER}/api/v1/road-alerts?paginated=false`, { withCredentials: true });
      const data = res.data.data;
      if (Array.isArray(data)) setRoadAlerts(data);
      else if (data && Array.isArray(data.items)) setRoadAlerts(data.items);
      else setRoadAlerts([]);
    } catch {/* ignore */}
  };

  const handleVerifyAlert = async (id) => {
    try {
      await axios.patch(`${SERVER}/api/v1/road-alerts/${id}/verify`, {}, { withCredentials: true });
      toast.success('Alert verified');
      refreshRoadAlerts();
    } catch { toast.error('Failed to verify alert'); }
  };

  const handleDeleteAlert = async (id) => {
    if (!window.confirm('Delete this alert?')) return;
    try {
      await axios.delete(`${SERVER}/api/v1/road-alerts/${id}`, { withCredentials: true });
      toast.success('Alert deleted');
      setRoadAlerts(list => list.filter(a => a._id !== id));
    } catch { toast.error('Failed to delete alert'); }
  };

  const filteredRoadAlerts = Array.isArray(roadAlerts) ? roadAlerts.filter(a => {
    if (!roadAlertSearch) return true;
    const s = roadAlertSearch.toLowerCase();
    return a.reason?.toLowerCase().includes(s) || a.location?.toLowerCase().includes(s) || a.severity?.toLowerCase().includes(s);
  }) : [];

  return (
  <div className="min-h-screen bg-gradient-to-br from-red-50 via-orange-50 to-white text-black py-10 px-2 md:px-0 mt-12">
      <motion.div className="max-w-7xl mx-auto" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>
        <h1 className="text-4xl md:text-5xl font-extrabold mb-8 bg-gradient-to-r from-red-500 to-orange-500 bg-clip-text text-transparent text-center drop-shadow-lg tracking-tight animate-pulse">Authority Dashboard</h1>
        {/* Backend Management Links */}
        <div className="flex flex-wrap gap-4 mb-8 justify-center">
          <Link to="/dashboard/manage">
            <button className="flex items-center gap-2 bg-gradient-to-r from-red-500 to-orange-500 text-white px-5 py-2 rounded-lg font-bold shadow hover:from-red-600 hover:to-orange-600 transition-colors">
              <PlusCircle className="w-5 h-5" />
              Manage Buses, Routes & Stops
            </button>
          </Link>
          <Link to="/dashboard/assign-bus-route">
            <button className="flex items-center gap-2 bg-gradient-to-r from-blue-500 to-cyan-400 text-white px-5 py-2 rounded-lg font-bold shadow hover:from-blue-600 hover:to-cyan-500 transition-colors">
              <Edit3 className="w-5 h-5" />
              Assign Bus to Route
            </button>
          </Link>
        </div>
  {/* Animated Stats (show skeleton while loading, then numbers) */}
        {statsLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 mb-12">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="rounded-2xl p-6 h-36 bg-gradient-to-r from-gray-200 to-gray-100 animate-pulse flex flex-col gap-3" />
            ))}
          </div>
        ) : (
        <motion.div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 mb-12" initial="hidden" animate="visible" variants={{ visible: { transition: { staggerChildren: 0.15 } } }}>
          <motion.div className="bg-gradient-to-r from-red-500 to-orange-500 text-white rounded-2xl p-6 flex flex-col items-center shadow-xl backdrop-blur-xl" whileHover={{ scale: 1.05 }}>
            <Users className="w-8 h-8 mb-2" />
            <div className="text-3xl font-bold">{Number.isFinite(stats.users) ? stats.users : '-'}</div>
            <div className="text-sm">Total Users</div>
          </motion.div>
          <motion.div className="bg-gradient-to-r from-blue-400 to-cyan-500 text-white rounded-2xl p-6 flex flex-col items-center shadow-xl backdrop-blur-xl" whileHover={{ scale: 1.05 }}>
            <Bus className="w-8 h-8 mb-2" />
            <div className="text-3xl font-bold">{Number.isFinite(stats.buses) ? stats.buses : '-'}</div>
            <div className="text-sm">Total Buses</div>
          </motion.div>
          <motion.div className="bg-gradient-to-r from-green-400 to-emerald-500 text-white rounded-2xl p-6 flex flex-col items-center shadow-xl backdrop-blur-xl" whileHover={{ scale: 1.05 }}>
            <Bus className="w-8 h-8 mb-2" />
            <div className="text-3xl font-bold">{Number.isFinite(stats.activeBuses) ? stats.activeBuses : '-'}</div>
            <div className="text-sm">Active Buses</div>
          </motion.div>
          <motion.div className="bg-gradient-to-r from-yellow-400 to-orange-400 text-white rounded-2xl p-6 flex flex-col items-center shadow-xl backdrop-blur-xl" whileHover={{ scale: 1.05 }}>
            <FileText className="w-8 h-8 mb-2" />
            <div className="text-3xl font-bold">{Number.isFinite(stats.complaints) ? stats.complaints : '-'}</div>
            <div className="text-sm">Total Complaints</div>
          </motion.div>
          <motion.div className="bg-gradient-to-r from-pink-400 to-red-400 text-white rounded-2xl p-6 flex flex-col items-center shadow-xl backdrop-blur-xl" whileHover={{ scale: 1.05 }}>
            <Users className="w-8 h-8 mb-2" />
            <div className="text-3xl font-bold">{Number.isFinite(stats.drivers) ? stats.drivers : '-'}</div>
            <div className="text-sm">Total Drivers</div>
          </motion.div>
          <motion.div className="bg-gradient-to-r from-orange-400 to-yellow-300 text-white rounded-2xl p-6 flex flex-col items-center shadow-xl backdrop-blur-xl" whileHover={{ scale: 1.05 }}>
            <Users className="w-8 h-8 mb-2" />
            <div className="text-3xl font-bold">{Number.isFinite(stats.conductors) ? stats.conductors : '-'}</div>
            <div className="text-sm">Total Conductors</div>
          </motion.div>
          <motion.div className="bg-gradient-to-r from-cyan-400 to-blue-400 text-white rounded-2xl p-6 flex flex-col items-center shadow-xl backdrop-blur-xl" whileHover={{ scale: 1.05 }}>
            <Bus className="w-8 h-8 mb-2" />
            <div className="text-3xl font-bold">{Number.isFinite(stats.stops) ? stats.stops : '-'}</div>
            <div className="text-sm">Total Stops</div>
          </motion.div>
          <motion.div className="bg-gradient-to-r from-emerald-400 to-green-400 text-white rounded-2xl p-6 flex flex-col items-center shadow-xl backdrop-blur-xl" whileHover={{ scale: 1.05 }}>
            <Bus className="w-8 h-8 mb-2" />
            <div className="text-3xl font-bold">{Number.isFinite(stats.routes) ? stats.routes : '-'}</div>
            <div className="text-sm">Total Routes</div>
          </motion.div>
        </motion.div>
        )}

        {/* Pending Verifications */}
  <div className="bg-white/90 rounded-2xl shadow-xl border border-red-100/30 p-6 mb-10 backdrop-blur-xl">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-orange-600">Pending Role Verifications</h2>
            <button onClick={async ()=>{
              setVerificationsLoading(true);
              try {
                const res = await axios.get(`${SERVER}/api/v1/users/pending-role-approvals`, { withCredentials: true });
                setPendingVerifications(Array.isArray(res.data.data) ? res.data.data : []);
                toast.success('Refreshed');
              } catch { toast.error('Refresh failed'); } finally { setVerificationsLoading(false); }
            }} className="flex items-center gap-1 text-xs bg-orange-500 hover:bg-orange-600 text-white px-3 py-1 rounded">
              <RefreshCcw className="w-3 h-3" />Refresh
            </button>
          </div>
          {verificationsLoading ? (
            <div className="flex items-center gap-2 text-gray-500 text-sm"><Loader2 className="w-4 h-4 animate-spin" /> Loading verifications...</div>
          ) : Array.isArray(pendingVerifications) && pendingVerifications.length === 0 ? (
            <div className="text-gray-500">No pending verifications.</div>
          ) : Array.isArray(pendingVerifications) ? (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-red-100">
                <thead>
                  <tr>
                    <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600">Name</th>
                    <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600">Email</th>
                    <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600">Role</th>
                    <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600">Bus Assignment</th>
                    <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {pendingVerifications.map((u, i) => (
                    <motion.tr key={u._id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="hover:bg-orange-50 transition-colors">
                      <td className="px-4 py-2">{u.fullName || u.username}</td>
                      <td className="px-4 py-2">{u.email}</td>
                      <td className="px-4 py-2 capitalize">{u.role}</td>
                      <td className="px-4 py-2">
                        {u.role === 'conductor' || u.role === 'driver' ? (
                          <div className="flex items-center gap-2">
                            <select
                              className="border rounded px-2 py-1 text-sm"
                              value={u.assignedBus || ''}
                              onChange={e => handleAssignBus(u._id, e.target.value)}
                              disabled={!!u.assignedBus}
                            >
                              <option value="">{u.assignedBus ? 'Assigned' : (busesLoading ? 'Loading buses...' : 'Assign Bus')}</option>
                              {!busesLoading && buses.map(bus => (
                                <option key={bus._id} value={bus._id}>{bus.number} ({bus.routeName || bus.route})</option>
                              ))}
                            </select>
                            {u.assignedBus && <span className="text-green-600 text-xs font-semibold">Assigned</span>}
                          </div>
                        ) : <span className="text-gray-400 text-xs">N/A</span>}
                      </td>
                      <td className="px-4 py-2 flex gap-2">
                        <button onClick={() => handleVerify(u._id, true)} className="bg-green-500 hover:bg-green-600 text-white px-3 py-1 rounded flex items-center gap-1"><UserCheck className="w-4 h-4" />Approve</button>
                        <button onClick={() => handleVerify(u._id, false)} className="bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded flex items-center gap-1"><UserX className="w-4 h-4" />Unapprove</button>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-red-500">Failed to load verifications.</div>
          )}
        </div>

        {/* Complaints List */}
  <div className="bg-white/90 rounded-2xl shadow-xl border border-red-100/30 p-6 backdrop-blur-xl">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-bold text-red-600">All Complaints</h2>
          </div>
          {complaintsLoading ? (
            <div className="flex justify-center items-center py-10"><Loader2 className="animate-spin w-6 h-6 mr-2" /> <span className="text-lg text-gray-500">Loading...</span></div>
          ) : Array.isArray(complaints) && complaints.length === 0 ? (
            <div className="text-gray-500">No complaints found.</div>
          ) : Array.isArray(complaints) ? (
            <motion.div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-red-100">
                <thead>
                  <tr>
                    <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600">User</th>
                    <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600">Type</th>
                    <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600">Description</th>
                    <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600">Status</th>
                    <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600">Date</th>
                    <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {complaints.map((c, i) => (
                    <motion.tr key={c._id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="hover:bg-orange-50 transition-colors">
                      <td className="px-4 py-2">{c.fullName || c.username || c.userId}</td>
                      <td className="px-4 py-2 capitalize flex items-center gap-2"><AlertTriangle className="w-4 h-4 text-red-400" />{c.type.replace(/-/g, ' ')}</td>
                      <td className="px-4 py-2 max-w-xs truncate" title={c.description}>{c.description}</td>
                      <td className="px-4 py-2">
                        {c.status === 'resolved' ? (
                          <span className="inline-flex items-center gap-1 text-green-600 font-semibold"><CheckCircle className="w-4 h-4" /> Resolved</span>
                        ) : c.status === 'pending' ? (
                          <span className="inline-flex items-center gap-1 text-yellow-600 font-semibold"><Loader2 className="w-4 h-4 animate-spin" /> Pending</span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-orange-600 font-semibold"><Loader2 className="w-4 h-4 animate-spin" /> In Progress</span>
                        )}
                      </td>
                      <td className="px-4 py-2 text-xs text-gray-500">{new Date(c.createdAt).toLocaleString()}</td>
                      <td className="px-4 py-2 flex gap-2">
                        {c.status !== 'resolved' && (
                          <>
                            <button onClick={() => handleStatusChange(c._id, 'in-progress')} className="bg-orange-500 hover:bg-orange-600 text-white px-3 py-1 rounded flex items-center gap-1"><Edit3 className="w-4 h-4" />In Progress</button>
                            <button onClick={() => handleStatusChange(c._id, 'resolved')} className="bg-green-500 hover:bg-green-600 text-white px-3 py-1 rounded flex items-center gap-1"><CheckCircle className="w-4 h-4" />Resolve</button>
                          </>
                        )}
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </motion.div>
          ) : (
            <div className="text-red-500">Failed to load complaints.</div>
          )}
        </div>

        {/* Road Alerts Management */}
        <div className="bg-white/90 rounded-2xl shadow-xl border border-red-100/30 p-6 mt-10 backdrop-blur-xl">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-4">
            <h2 className="text-2xl font-bold text-red-600 flex items-center gap-2"><AlertTriangle className="w-6 h-6" /> Road Alerts</h2>
            <div className="relative w-full md:w-72">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-red-400" />
              <input value={roadAlertSearch} onChange={e=>setRoadAlertSearch(e.target.value)} placeholder="Search alerts..." className="w-full pl-9 pr-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-red-400" />
            </div>
          </div>
          {roadAlertsLoading ? (
            <div className="flex justify-center items-center py-10 text-gray-500 text-sm"><Loader2 className="w-5 h-5 animate-spin mr-2" /> Loading alerts...</div>
          ) : filteredRoadAlerts.length === 0 ? (
            <div className="text-gray-500">No road alerts found.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-red-100">
                <thead>
                  <tr>
                    <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600">Reason</th>
                    <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600">Location / Time</th>
                    <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600">Severity</th>
                    <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600">Status</th>
                    <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600">Created By</th>
                    <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRoadAlerts.map((a,i)=>(
                    <motion.tr key={a._id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }} className="hover:bg-orange-50">
                      <td className="px-4 py-2 font-medium text-sm max-w-xs truncate" title={a.reason}>{a.reason}</td>
                      <td className="px-4 py-2 text-xs text-gray-600">
                        <div>{a.location}</div>
                        <div>{new Date(a.timing.from).toLocaleString()} - {new Date(a.timing.to).toLocaleString()}</div>
                      </td>
                      <td className="px-4 py-2">
                        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-semibold ${a.severity==='high'?'bg-red-600 text-white':a.severity==='medium'?'bg-yellow-500 text-white':'bg-green-500 text-white'}`}>{a.severity}</span>
                      </td>
                      <td className="px-4 py-2 text-xs">
                        {a.isVerified ? (
                          <span className="inline-flex items-center gap-1 text-green-600 font-semibold"><ShieldCheck className="w-4 h-4" /> Verified</span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-yellow-600 font-semibold"><XCircle className="w-4 h-4" /> Pending</span>
                        )}
                      </td>
                      <td className="px-4 py-2 text-xs">{a.createdBy?.username || a.createdBy?.fullName || 'User'}</td>
                      <td className="px-4 py-2 flex gap-2 flex-wrap">
                        {!a.isVerified && <button onClick={()=>handleVerifyAlert(a._id)} className="bg-green-500 hover:bg-green-600 text-white px-3 py-1 rounded text-xs flex items-center gap-1"><ShieldCheck className="w-4 h-4" />Verify</button>}
                        <button onClick={()=> window.location.href = `/road-alerts/create?edit=${a._id}`} className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded text-xs flex items-center gap-1"><Edit3 className="w-4 h-4" />Edit</button>
                        <button onClick={()=>handleDeleteAlert(a._id)} className="bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded text-xs flex items-center gap-1"><XCircle className="w-4 h-4" />Delete</button>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};

export default AuthorityDashboard;
