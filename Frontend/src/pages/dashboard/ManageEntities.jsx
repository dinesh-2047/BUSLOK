import React, { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
// Modal component
function Modal({ open, onClose, children }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30" onClick={onClose}>
      <div
        className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-md relative"
        style={{ top: '50%', left: '50%', transform: 'translate(-50%, -50%)', position: 'fixed' }}
        onClick={e => e.stopPropagation()}
      >
        <button onClick={onClose} className="absolute top-2 right-2 text-gray-400 hover:text-red-500 text-2xl font-bold">×</button>
        {children}
      </div>
    </div>
  );
}
import { motion, AnimatePresence } from 'framer-motion';
import { Bus, MapPin, Route, PlusCircle, Edit, Trash2, Clock, Eye } from 'lucide-react';
import axios from 'axios';
import { SERVER } from '../../api/api';

// Confirmation dialog (missing previously)
function ConfirmDialog({ open, title, message, onCancel, onConfirm, confirmLabel='Delete', destructive=true }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-xl shadow-lg p-6 w-full max-w-sm animate-fadeIn">
        <h3 className="text-lg font-bold mb-2">{title}</h3>
        <p className="text-sm text-gray-600 mb-4 whitespace-pre-line">{message}</p>
        <div className="flex justify-end gap-3">
          <button onClick={onCancel} className="px-4 py-2 rounded border font-semibold text-gray-600 hover:bg-gray-100">Cancel</button>
          <button onClick={onConfirm} className={`px-4 py-2 rounded font-semibold text-white ${destructive? 'bg-red-600 hover:bg-red-700':'bg-blue-600 hover:bg-blue-700'}`}>{confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}

const ManageEntities = () => {
  const [buses, setBuses] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [stops, setStops] = useState([]);
  // Pagination and search
  const [stopPage, setStopPage] = useState(1);
  const [busPage, setBusPage] = useState(1);
  const [routePage, setRoutePage] = useState(1);
  const [stopSearch, setStopSearch] = useState('');
  const [busSearch, setBusSearch] = useState('');
  const [routeSearch, setRouteSearch] = useState('');
  const stopsPerPage = 8;
  const busesPerPage = 8;
  const routesPerPage = 8;
  const [expandedRoute, setExpandedRoute] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showStopForm, setShowStopForm] = useState(false);
  const [showBusForm, setShowBusForm] = useState(false);
  const [showRouteForm, setShowRouteForm] = useState(false);
  const [newStop, setNewStop] = useState({ name: '', pinCode: '' });
  const [newBus, setNewBus] = useState({ busNumber: '', busStandId: '' });
  const [newRoute, setNewRoute] = useState({ name: '', stopIds: [], startTime: '', reachTime: '' });
  const [stopLoading, setStopLoading] = useState(false);
  const [busLoading, setBusLoading] = useState(false);
  const [routeLoading, setRouteLoading] = useState(false);
  const [confirmState, setConfirmState] = useState({ open:false, entityType:null, id:null, name:'', payload:null });
  const undoCacheRef = React.useRef([]); // {entityType, payload}
  const UNDO_MS = 8000;
  const [selectedStops, setSelectedStops] = useState([]);
  const [selectedBuses, setSelectedBuses] = useState([]);
  const [selectedRoutes, setSelectedRoutes] = useState([]);
  const [detailsRoute, setDetailsRoute] = useState(null); // route selected for details modal
  const [editStop, setEditStop] = useState(null); // stop object being edited
  const [editStopLoading, setEditStopLoading] = useState(false);
  const [editBus, setEditBus] = useState(null);
  const [editBusLoading, setEditBusLoading] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const busRes = await axios.get(`${SERVER}/api/v1/buses`, { withCredentials: true });
        setBuses(busRes.data.data || []);
        const routeRes = await axios.get(`${SERVER}/api/v1/routes`, { withCredentials: true });
        setRoutes(routeRes.data.data || []);
        const stopRes = await axios.get(`${SERVER}/api/v1/stops`, { withCredentials: true });
        setStops(stopRes.data.data || []);
      } catch (err) {
        setError('Failed to load buses/routes/stops.');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // Add Stop
  const handleAddStop = async (e) => {
    e.preventDefault();
    setStopLoading(true);
    try {
      await axios.post(`${SERVER}/api/v1/stops`, newStop, { withCredentials: true });
      const stopRes = await axios.get(`${SERVER}/api/v1/stops`, { withCredentials: true });
      setStops(stopRes.data.data || []);
      setShowStopForm(false);
      setNewStop({ name: '', pinCode: '' });
    } catch (err) {
  toast.error('Failed to add stop');
    } finally {
      setStopLoading(false);
    }
  };

  const requestDelete = (entityType, entity) => {
    setConfirmState({ open:true, entityType, id: entity._id, name: entity.name || entity.busNumber || '', payload: entity });
  };

  const toggleSelect = (type, id, checked) => {
    const mapper = {
      stop: [selectedStops, setSelectedStops],
      bus: [selectedBuses, setSelectedBuses],
      route: [selectedRoutes, setSelectedRoutes]
    }; const [arr, setArr] = mapper[type];
    setArr(prev => checked ? [...prev, id] : prev.filter(x=> x!==id));
  };
  const toggleSelectAll = (type, visibleIds, checked) => {
    const mapper = {
      stop: setSelectedStops,
      bus: setSelectedBuses,
      route: setSelectedRoutes
    }; mapper[type](checked ? [...visibleIds] : []);
  };

  const bulkDelete = (type) => {
    const ids = type==='stop'? selectedStops : type==='bus'? selectedBuses : selectedRoutes;
    if (!ids.length) { toast.info('Nothing selected'); return; }
    // collect minimal payloads
    const payloads = (type==='stop'? stops : type==='bus'? buses : routes).filter(e=> ids.includes(e._id));
    setConfirmState({ open:true, entityType: type, id: null, name: `${ids.length} selected`, payload: payloads });
  };

  const performHardDelete = async ({ entityType, id, payload }) => {
    try {
      if (Array.isArray(payload)) { // bulk
        for (const ent of payload) {
          if (entityType==='stop') { await axios.delete(`${SERVER}/api/v1/stops/${ent._id}`, { withCredentials:true }); }
          else if (entityType==='bus') { await axios.delete(`${SERVER}/api/v1/buses/${ent._id}`, { withCredentials:true }); }
          else if (entityType==='route') { await axios.delete(`${SERVER}/api/v1/routes/${ent._id}`, { withCredentials:true }); }
          undoCacheRef.current.push({ ts: Date.now(), entityType, payload: ent });
        }
        if (entityType==='stop') setStops(prev=> prev.filter(s=> !payload.some(p=> p._id===s._id)));
        if (entityType==='bus') setBuses(prev=> prev.filter(b=> !payload.some(p=> p._id===b._id)));
        if (entityType==='route') setRoutes(prev=> prev.filter(r=> !payload.some(p=> p._id===r._id)));
        if (entityType==='stop') setSelectedStops([]);
        if (entityType==='bus') setSelectedBuses([]);
        if (entityType==='route') setSelectedRoutes([]);
        toast.success(`${payload.length} ${entityType}(s) deleted. Undo available`, { autoClose: 3000 });
        return;
      }
      // single delete (existing logic)
      if (entityType === 'stop') {
        await axios.delete(`${SERVER}/api/v1/stops/${id}`, { withCredentials:true });
        setStops(prev => prev.filter(s=> s._id!==id));
        setSelectedStops(prev=> prev.filter(x=> x!==id));
      } else if (entityType === 'bus') {
        await axios.delete(`${SERVER}/api/v1/buses/${id}`, { withCredentials:true });
        setBuses(prev => prev.filter(b=> b._id!==id));
        setSelectedBuses(prev=> prev.filter(x=> x!==id));
      } else if (entityType === 'route') {
        await axios.delete(`${SERVER}/api/v1/routes/${id}`, { withCredentials:true });
        setRoutes(prev => prev.filter(r=> r._id!==id));
        setSelectedRoutes(prev=> prev.filter(x=> x!==id));
      }
      undoCacheRef.current.push({ ts: Date.now(), entityType, payload });
      toast.success(`${entityType} deleted. Undo available`, { autoClose: 3000 });
    } catch (e) {
      toast.error(`Failed to delete ${entityType}`);
    }
  };

  const handleUndo = () => {
    const last = undoCacheRef.current.pop();
    if (!last) { toast.info('Nothing to undo'); return; }
    const { entityType, payload, ts } = last;
    if (Date.now() - ts > UNDO_MS) { toast.warning('Undo window expired'); return; }
    // Recreate (best-effort minimal fields)
    (async() => {
      try {
        if (entityType === 'stop') {
          await axios.post(`${SERVER}/api/v1/stops`, { name: payload.name, pinCode: payload.pinCode }, { withCredentials:true });
          const stopRes = await axios.get(`${SERVER}/api/v1/stops`, { withCredentials:true });
          setStops(stopRes.data.data||[]);
        } else if (entityType === 'bus') {
          await axios.post(`${SERVER}/api/v1/buses`, { busNumber: payload.busNumber, busStandId: payload.busStandId || payload.busStand?._id }, { withCredentials:true });
          const busRes = await axios.get(`${SERVER}/api/v1/buses`, { withCredentials:true });
          setBuses(busRes.data.data||[]);
        } else if (entityType === 'route') {
          if (payload.stops?.length >=2) {
            const manualStops = payload.stops.map(s=> ({ stop: s.stop?._id||s.stop, time: s.time, distanceFromStartKm: s.distanceFromStartKm||0 }));
            await axios.post(`${SERVER}/api/v1/routes`, { name: payload.name, manualStops, startTime: payload.sourceTime, reachTime: payload.destinationTime, totalDistance: payload.distance }, { withCredentials:true });
          } else {
            await axios.post(`${SERVER}/api/v1/routes`, { name: payload.name, stopIds: (payload.stops||[]).map(s=> s.stop?._id||s.stop), startTime: payload.sourceTime, reachTime: payload.destinationTime }, { withCredentials:true });
          }
          const routeRes = await axios.get(`${SERVER}/api/v1/routes`, { withCredentials:true });
          setRoutes(routeRes.data.data||[]);
        }
        toast.success(`${entityType} restored`);
      } catch { toast.error('Failed to restore'); }
    })();
  };

  const confirmDelete = () => {
    const info = { ...confirmState };
    setConfirmState({ open:false, entityType:null, id:null, name:'', payload:null });
    performHardDelete(info);
  };

  // Delete Stop
  const handleDeleteStop = (id) => {
    const entity = stops.find(s=> s._id===id); requestDelete('stop', entity);
  };
  const openEditStop = (stop) => {
    setEditStop({ ...stop, pinCode: stop.pinCode || '' });
  };
  const closeEditStop = () => setEditStop(null);
  const submitEditStop = async (e) => {
    e.preventDefault();
    if (!editStop) return;
    setEditStopLoading(true);
    try {
      await axios.put(`${SERVER}/api/v1/stops/${editStop._id}`, { name: editStop.name, pinCode: editStop.pinCode }, { withCredentials:true });
      const stopRes = await axios.get(`${SERVER}/api/v1/stops`, { withCredentials:true });
      setStops(stopRes.data.data || []);
      toast.success('Stop updated');
      closeEditStop();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to update stop');
    } finally { setEditStopLoading(false); }
  };
  // Handlers for edit/delete (to be implemented)
  const handleEditBus = (bus) => {};
  const handleDeleteBus = (busId) => {
    const entity = buses.find(b=> b._id===busId); requestDelete('bus', entity);
  };
  const openEditBus = (bus) => {
    setEditBus({ ...bus, busStandId: '', busStandName: bus.busStandName });
  };
  const closeEditBus = () => setEditBus(null);
  const submitEditBus = async (e) => {
    e.preventDefault();
    if (!editBus) return;
    setEditBusLoading(true);
    try {
      await axios.put(`${SERVER}/api/v1/buses/update/${editBus._id}`, { number: editBus.busNumber, busStandId: editBus.busStandId || undefined }, { withCredentials:true });
      const busRes = await axios.get(`${SERVER}/api/v1/buses`, { withCredentials:true });
      setBuses(busRes.data.data || []);
      toast.success('Bus updated');
      closeEditBus();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to update bus');
    } finally { setEditBusLoading(false); }
  };
  const handleEditRoute = (route) => {};
  const handleDeleteRoute = (routeId) => {
    const entity = routes.find(r=> r._id===routeId); requestDelete('route', entity);
  };
  const openRouteDetails = (route) => {
    setDetailsRoute(route);
  };
  const closeRouteDetails = () => setDetailsRoute(null);

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 via-orange-50 to-white text-black py-10 px-2 md:px-0 mt-12">
      <motion.div className="max-w-6xl mx-auto" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>
        <h1 className="text-4xl font-bold mb-6 bg-gradient-to-r from-red-500 to-orange-500 bg-clip-text text-transparent">Manage Buses, Routes & Stops</h1>
        <div className="flex justify-end mb-6 gap-3">
          <a href="/dashboard/assign-bus-route" className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded font-bold transition">Assign Bus to Route</a>
          <button onClick={handleUndo} className="bg-gray-200 hover:bg-gray-300 px-4 py-2 rounded font-bold text-sm">Undo Delete</button>
        </div>
        {/* Add New Buttons */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
          <div className="bg-white/80 rounded-2xl shadow-lg border border-red-100/20 p-6 flex flex-col items-center">
            <Bus className="w-10 h-10 text-red-500 mb-2" />
            <button className="bg-gradient-to-r from-red-500 to-orange-500 text-white px-4 py-2 rounded-lg font-bold mt-2" onClick={() => setShowBusForm(true)}>Add New Bus</button>
            <Modal open={showBusForm} onClose={() => setShowBusForm(false)}>
              <h3 className="text-xl font-bold mb-4 text-center">Add New Bus</h3>
              <form onSubmit={async e => {
                e.preventDefault();
                setBusLoading(true);
                try {
                  await axios.post(`${SERVER}/api/v1/buses`, newBus, { withCredentials: true });
                  const busRes = await axios.get(`${SERVER}/api/v1/buses`, { withCredentials: true });
                  setBuses(busRes.data.data || []);
                  setShowBusForm(false);
                  setNewBus({ busNumber: '', busStandId: '' });
                } catch {
                  toast.error('Failed to add bus');
                } finally {
                  setBusLoading(false);
                }
              }} className="flex flex-col gap-3">
                <input type="text" placeholder="Bus Number" className="border rounded px-2 py-1" value={newBus.busNumber} onChange={e => setNewBus({ ...newBus, busNumber: e.target.value })} required />
                <select className="border rounded px-2 py-1" value={newBus.busStandId} onChange={e => setNewBus({ ...newBus, busStandId: e.target.value })} required>
                  <option value="">Select Bus Stand</option>
                  {stops.map(stop => <option key={stop._id} value={stop._id}>{stop.name}</option>)}
                </select>
                <button type="submit" className="bg-gradient-to-r from-red-500 to-orange-500 text-white px-3 py-1 rounded font-bold mt-2" disabled={busLoading}>{busLoading ? 'Adding...' : 'Add Bus'}</button>
              </form>
            </Modal>
          </div>
          <div className="bg-white/80 rounded-2xl shadow-lg border border-red-100/20 p-6 flex flex-col items-center">
            <Route className="w-10 h-10 text-orange-500 mb-2" />
            <a className="bg-gradient-to-r from-orange-500 to-yellow-400 text-white px-4 py-2 rounded-lg font-bold mt-2" href="/dashboard/routes/new">Add New Route</a>
          </div>
          <div className="bg-white/80 rounded-2xl shadow-lg border border-red-100/20 p-6 flex flex-col items-center">
            <MapPin className="w-10 h-10 text-blue-500 mb-2" />
            <button className="bg-gradient-to-r from-blue-500 to-cyan-400 text-white px-4 py-2 rounded-lg font-bold mt-2" onClick={() => setShowStopForm(true)}>Add New Stop</button>
            {showStopForm && (
              <form onSubmit={handleAddStop} className="mt-4 w-full flex flex-col gap-2">
                <input type="text" placeholder="Stop Name" className="border rounded px-2 py-1" value={newStop.name} onChange={e => setNewStop({ ...newStop, name: e.target.value })} required />
                <input type="text" placeholder="Pin Code" className="border rounded px-2 py-1" value={newStop.pinCode} onChange={e => setNewStop({ ...newStop, pinCode: e.target.value })} required />
                <div className="flex gap-2 mt-2">
                  <button type="submit" className="bg-blue-500 text-white px-3 py-1 rounded" disabled={stopLoading}>{stopLoading ? 'Adding...' : 'Add Stop'}</button>
                  <button type="button" className="bg-gray-300 px-3 py-1 rounded" onClick={() => setShowStopForm(false)}>Cancel</button>
                </div>
              </form>
            )}
          </div>
        </div>

        {/* Stops Table with Search & Pagination */}
        <div className="bg-white/80 rounded-2xl shadow-lg border border-blue-100/20 p-6 mb-10 w-full">
          <h2 className="text-2xl font-bold text-blue-600 mb-4">All Stops</h2>
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2 mb-2">
            <input type="text" placeholder="Search stop by name..." className="border rounded px-2 py-1 w-full md:w-64" value={stopSearch} onChange={e => { setStopSearch(e.target.value); setStopPage(1); }} />
          </div>
          {stopLoading ? (
            <div className="text-gray-500">Loading...</div>
          ) : (
            <motion.div className="overflow-x-auto rounded-xl border border-blue-100">
              <table className="min-w-full divide-y divide-blue-100 text-sm md:text-base">
                <thead className="bg-blue-50">
                  <tr>
                    <th className="px-2 py-2"><input type="checkbox" onChange={e=> toggleSelectAll('stop', stops.filter(s=> s.name.toLowerCase().includes(stopSearch.toLowerCase())).slice((stopPage-1)*stopsPerPage, stopPage*stopsPerPage).map(s=> s._id), e.target.checked)} checked={stops.filter(s=> s.name.toLowerCase().includes(stopSearch.toLowerCase())).slice((stopPage-1)*stopsPerPage, stopPage*stopsPerPage).every(s=> selectedStops.includes(s._id)) && selectedStops.length>0} /></th>
                    <th className="px-2 py-2 text-left font-semibold text-gray-600">Name</th>
                    <th className="px-2 py-2 text-left font-semibold text-gray-600">Pin Code</th>
                    <th className="px-2 py-2 text-left font-semibold text-gray-600">Lat</th>
                    <th className="px-2 py-2 text-left font-semibold text-gray-600">Lng</th>
                    <th className="px-2 py-2 text-left font-semibold text-gray-600">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {stops
                    .filter(s => s.name.toLowerCase().includes(stopSearch.toLowerCase()))
                    .slice((stopPage-1)*stopsPerPage, stopPage*stopsPerPage)
                    .map((stop, i) => (
                    <motion.tr key={stop._id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }} className="hover:bg-blue-50 transition-colors">
                      <td className="px-2 py-2"><input type="checkbox" checked={selectedStops.includes(stop._id)} onChange={e => toggleSelect('stop', stop._id, e.target.checked)} /></td>
                      <td className="px-2 py-2 font-semibold">{stop.name}</td>
                      <td className="px-2 py-2">{stop.pinCode || '-'}</td>
                      <td className="px-2 py-2">{stop.lat}</td>
                      <td className="px-2 py-2">{stop.lng}</td>
                      <td className="px-2 py-2 flex gap-2">
                        <button onClick={() => openEditStop(stop)} className="bg-yellow-500 hover:bg-yellow-600 text-white px-3 py-1 rounded flex items-center gap-1"><Edit className="w-4 h-4" />Edit</button>
                        <button onClick={() => handleDeleteStop(stop._id)} className="bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded flex items-center gap-1"><Trash2 className="w-4 h-4" />Delete</button>
                      </td>
                    </motion.tr>
                  ))}

                </tbody>
              </table>
              {/* Pagination */}
              <div className="flex justify-between items-center mt-2">
                <button className="px-3 py-1 rounded bg-blue-100 text-blue-700 font-bold disabled:opacity-50" disabled={stopPage===1} onClick={()=>setStopPage(p=>p-1)}>Prev</button>
                <span className="text-xs md:text-sm">Page {stopPage} of {Math.max(1, Math.ceil(stops.filter(s => s.name.toLowerCase().includes(stopSearch.toLowerCase())).length / stopsPerPage))}</span>
                <button className="px-3 py-1 rounded bg-blue-100 text-blue-700 font-bold disabled:opacity-50" disabled={stopPage>=Math.ceil(stops.filter(s => s.name.toLowerCase().includes(stopSearch.toLowerCase())).length / stopsPerPage)} onClick={()=>setStopPage(p=>p+1)}>Next</button>
              </div>
              {selectedStops.length>0 && <div className="mt-3 flex justify-end"><button onClick={()=> bulkDelete('stop')} className="bg-red-600 hover:bg-red-700 text-white text-xs px-3 py-1 rounded">Delete Selected ({selectedStops.length})</button></div>}
            </motion.div>
          )}
        </div>

        {/* Buses Table */}
        <div className="bg-white/80 rounded-2xl shadow-lg border border-red-100/20 p-6 mb-10 w-full">
          <h2 className="text-2xl font-bold text-red-600 mb-4">All Buses</h2>
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2 mb-2">
            <input type="text" placeholder="Search bus by number..." className="border rounded px-2 py-1 w-full md:w-64" value={busSearch} onChange={e => { setBusSearch(e.target.value); setBusPage(1); }} />
          </div>
          {loading ? (
            <div className="text-gray-500">Loading...</div>
          ) : error ? (
            <div className="text-red-500">{error}</div>
          ) : (
            <motion.div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-red-100">
                  <thead>
                    <tr>
                      <th className="px-4 py-2"><input type="checkbox" onChange={e=> toggleSelectAll('bus', buses.filter(b => (b.busNumber||'').toLowerCase().includes(busSearch.toLowerCase())).slice((busPage-1)*busesPerPage, busPage*busesPerPage).map(b=> b._id), e.target.checked)} checked={buses.filter(b => (b.busNumber||'').toLowerCase().includes(busSearch.toLowerCase())).slice((busPage-1)*busesPerPage, busPage*busesPerPage).every(b=> selectedBuses.includes(b._id)) && selectedBuses.length>0} /></th>
                      <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600">Bus No</th>
                      <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600">Belongs to Bus Stand</th>
                      <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {buses
                      .filter(b => (b.busNumber||'').toLowerCase().includes(busSearch.toLowerCase()))
                      .slice((busPage-1)*busesPerPage, busPage*busesPerPage)
                      .map((bus, i) => (
                      <motion.tr key={bus._id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }} className="hover:bg-blue-50 transition-colors">
                        <td className="px-4 py-2"><input type="checkbox" checked={selectedBuses.includes(bus._id)} onChange={e => toggleSelect('bus', bus._id, e.target.checked)} /></td>
                        <td className="px-4 py-2 font-semibold">{bus.busNumber}</td>
                        <td className="px-4 py-2">{bus.busStandName || '-'}</td>
                        <td className="px-4 py-2 flex gap-2">
                          <button onClick={() => openEditBus(bus)} className="bg-yellow-500 hover:bg-yellow-600 text-white px-3 py-1 rounded flex items-center gap-1"><Edit className="w-4 h-4" />Edit</button>
                          <button onClick={() => handleDeleteBus(bus._id)} className="bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded flex items-center gap-1"><Trash2 className="w-4 h-4" />Delete</button>
                        </td>
                      </motion.tr>
                    ))}

                  </tbody>
                </table>
                {/* Pagination */}
                <div className="flex justify-between items-center mt-2">
                  <button className="px-3 py-1 rounded bg-blue-100 text-blue-700 font-bold disabled:opacity-50" disabled={busPage===1} onClick={()=>setBusPage(p=>p-1)}>Prev</button>
                  <span className="text-xs md:text-sm">Page {busPage} of {Math.max(1, Math.ceil(buses.filter(b => b.busNumber.toLowerCase().includes(busSearch.toLowerCase())).length / busesPerPage))}</span>
                  <button className="px-3 py-1 rounded bg-blue-100 text-blue-700 font-bold disabled:opacity-50" disabled={busPage>=Math.ceil(buses.filter(b => b.busNumber.toLowerCase().includes(busSearch.toLowerCase())).length / busesPerPage)} onClick={()=>setBusPage(p=>p+1)}>Next</button>
                </div>
                {selectedBuses.length>0 && <div className="mt-3 flex justify-end"><button onClick={()=> bulkDelete('bus')} className="bg-red-600 hover:bg-red-700 text-white text-xs px-3 py-1 rounded">Delete Selected ({selectedBuses.length})</button></div>}
              </motion.div>
          )}
        </div>

        {/* Routes Table */}
        <div className="bg-white/80 rounded-2xl shadow-lg border border-red-100/20 p-6 mb-10 w-full">
          <h2 className="text-2xl font-bold text-orange-600 mb-4">All Routes</h2>
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2 mb-2">
            <input type="text" placeholder="Search route by name..." className="border rounded px-2 py-1 w-full md:w-64" value={routeSearch} onChange={e => { setRouteSearch(e.target.value); setRoutePage(1); }} />
          </div>
          {loading ? (
            <div className="text-gray-500">Loading...</div>
          ) : error ? (
            <div className="text-red-500">{error}</div>
          ) : (
            <motion.div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-red-100">
                  <thead>
                    <tr>
                      <th className="px-4 py-2"><input type="checkbox" onChange={e=> toggleSelectAll('route', routes.filter(r => r.name.toLowerCase().includes(routeSearch.toLowerCase())).slice((routePage-1)*routesPerPage, routePage*routesPerPage).map(r=> r._id), e.target.checked)} checked={routes.filter(r => r.name.toLowerCase().includes(routeSearch.toLowerCase())).slice((routePage-1)*routesPerPage, routePage*routesPerPage).every(r=> selectedRoutes.includes(r._id)) && selectedRoutes.length>0} /></th>
                      <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600">Route Name</th>
                      <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600">Stops</th>
                      <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600">Distance (km)</th>
                      <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {routes
                      .filter(r => r.name.toLowerCase().includes(routeSearch.toLowerCase()))
                      .slice((routePage-1)*routesPerPage, routePage*routesPerPage)
                      .map((route, i) => (
                      <motion.tr key={route._id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }} className="hover:bg-blue-50 transition-colors">
                        <td className="px-4 py-2"><input type="checkbox" checked={selectedRoutes.includes(route._id)} onChange={e => toggleSelect('route', route._id, e.target.checked)} /></td>
                        <td className="px-4 py-2 font-semibold">{route.name}</td>
                        <td className="px-4 py-2">{route.stops?.length || 0}</td>
                        <td className="px-4 py-2">{route.distance ? route.distance.toFixed(2) : '-'}</td>
                        <td className="px-4 py-2 flex gap-2">
                          <button onClick={() => openRouteDetails(route)} className="bg-indigo-500 hover:bg-indigo-600 text-white px-3 py-1 rounded flex items-center gap-1"><Eye className="w-4 h-4" />Details</button>
                          <a href={`/dashboard/routes/${route._id}/edit`} className="bg-yellow-500 hover:bg-yellow-600 text-white px-3 py-1 rounded flex items-center gap-1"><Edit className="w-4 h-4" />Edit</a>
                          <button onClick={() => handleDeleteRoute(route._id)} className="bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded flex items-center gap-1"><Trash2 className="w-4 h-4" />Delete</button>
                        </td>
                      </motion.tr>
                    ))}
                  </tbody>
                </table>
                {/* Pagination */}
                <div className="flex justify-between items-center mt-2">
                  <button className="px-3 py-1 rounded bg-blue-100 text-blue-700 font-bold disabled:opacity-50" disabled={routePage===1} onClick={()=>setRoutePage(p=>p-1)}>Prev</button>
                  <span className="text-xs md:text-sm">Page {routePage} of {Math.max(1, Math.ceil(routes.filter(r => r.name.toLowerCase().includes(routeSearch.toLowerCase())).length / routesPerPage))}</span>
                  <button className="px-3 py-1 rounded bg-blue-100 text-blue-700 font-bold disabled:opacity-50" disabled={routePage>=Math.ceil(routes.filter(r => r.name.toLowerCase().includes(routeSearch.toLowerCase())).length / routesPerPage)} onClick={()=>setRoutePage(p=>p+1)}>Next</button>
                </div>
                {selectedRoutes.length>0 && <div className="mt-3 flex justify-end"><button onClick={()=> bulkDelete('route')} className="bg-red-600 hover:bg-red-700 text-white text-xs px-3 py-1 rounded">Delete Selected ({selectedRoutes.length})</button></div>}
              </motion.div>
          )}
        </div>
      </motion.div>

      <ConfirmDialog
        open={confirmState.open}
        title={`Delete ${confirmState.entityType}?`}
        message={`Are you sure you want to delete "${confirmState.name}"?\nThis cannot be undone (except temporary restore).`}
        onCancel={()=> setConfirmState({ open:false, entityType:null, id:null, name:'', payload:null })}
        onConfirm={confirmDelete}
      />

      {/* Route Details Modal */}
      <Modal open={!!detailsRoute} onClose={closeRouteDetails}>
        {detailsRoute && (
          <div className="max-h-[70vh] overflow-y-auto pr-1">
            <h3 className="text-xl font-bold mb-1 text-indigo-600">Route: {detailsRoute.name}</h3>
            <div className="text-sm text-gray-700 mb-3 space-y-1">
              <p><span className="font-semibold">Stops:</span> {detailsRoute.stops?.length || 0}</p>
              <p><span className="font-semibold">Start Time:</span> {detailsRoute.sourceTime || detailsRoute.startTime || '-'}</p>
              <p><span className="font-semibold">Destination Time:</span> {detailsRoute.destinationTime || detailsRoute.reachTime || '-'}</p>
              <p><span className="font-semibold">Total Distance:</span> {detailsRoute.distance ? `${detailsRoute.distance.toFixed(2)} km` : '-'}</p>
            </div>
            <div className="border rounded-lg overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-indigo-50">
                  <tr className="text-left text-indigo-700">
                    <th className="px-2 py-2">#</th>
                    <th className="px-2 py-2">Stop</th>
                    <th className="px-2 py-2">Time</th>
                    <th className="px-2 py-2">Distance (km)</th>
                  </tr>
                </thead>
                <tbody>
                  {(detailsRoute.stops || []).map((s, idx) => {
                    const stopName = s.stop?.name || s.stop?.stopName || s.stop?.title || s.stop?.toString?.() || '—';
                    const time = s.time || s.arrivalTime || '-';
                    const dist = (s.distanceFromStartKm !== undefined && s.distanceFromStartKm !== null) ? s.distanceFromStartKm : (s.cumulativeDistanceKm || s.distance || null);
                    return (
                      <tr key={idx} className={idx % 2 ? 'bg-white' : 'bg-indigo-50/40'}>
                        <td className="px-2 py-1 font-medium">{idx+1}</td>
                        <td className="px-2 py-1">{stopName}</td>
                        <td className="px-2 py-1 tabular-nums font-mono">{time}</td>
                        <td className="px-2 py-1 tabular-nums font-mono">{dist !== null && dist !== undefined ? Number(dist).toFixed(2) : '-'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="flex justify-end mt-4">
              <button onClick={closeRouteDetails} className="px-4 py-2 rounded bg-indigo-600 hover:bg-indigo-700 text-white font-semibold">Close</button>
            </div>
          </div>
        )}
      </Modal>

      {/* Stop Edit Modal */}
      <Modal open={!!editStop} onClose={closeEditStop}>
        {editStop && (
          <form onSubmit={submitEditStop} className="flex flex-col gap-3">
            <h3 className="text-xl font-bold text-yellow-600">Edit Stop</h3>
            <label className="text-sm font-semibold">Name</label>
            <input type="text" className="border rounded px-2 py-1" value={editStop.name} onChange={e=> setEditStop(s=> ({...s, name:e.target.value}))} required />
            <label className="text-sm font-semibold">Pin Code</label>
            <input type="text" className="border rounded px-2 py-1" value={editStop.pinCode} onChange={e=> setEditStop(s=> ({...s, pinCode:e.target.value}))} required />
            <div className="flex justify-end gap-2 mt-2">
              <button type="button" onClick={closeEditStop} className="px-4 py-2 rounded border font-semibold">Cancel</button>
              <button type="submit" disabled={editStopLoading} className="px-4 py-2 rounded bg-yellow-600 hover:bg-yellow-700 text-white font-semibold disabled:opacity-60">{editStopLoading? 'Saving...' : 'Save'}</button>
            </div>
            <p className="text-xs text-gray-500">Coordinates auto-updated from name + pin code.</p>
          </form>
        )}
      </Modal>

      {/* Bus Edit Modal */}
      <Modal open={!!editBus} onClose={closeEditBus}>
        {editBus && (
          <form onSubmit={submitEditBus} className="flex flex-col gap-3">
            <h3 className="text-xl font-bold text-yellow-600">Edit Bus</h3>
            <label className="text-sm font-semibold">Bus Number</label>
            <input type="text" className="border rounded px-2 py-1" value={editBus.busNumber} onChange={e=> setEditBus(b=> ({...b, busNumber: e.target.value}))} required />
            <label className="text-sm font-semibold">Change Bus Stand (optional)</label>
            <select className="border rounded px-2 py-1" value={editBus.busStandId} onChange={e=> setEditBus(b=> ({...b, busStandId: e.target.value}))}>
              <option value="">(keep current: {editBus.busStandName || 'None'})</option>
              {stops.map(s=> <option key={s._id} value={s._id}>{s.name}</option>)}
            </select>
            <div className="flex justify-end gap-2 mt-2">
              <button type="button" onClick={closeEditBus} className="px-4 py-2 rounded border font-semibold">Cancel</button>
              <button type="submit" disabled={editBusLoading} className="px-4 py-2 rounded bg-yellow-600 hover:bg-yellow-700 text-white font-semibold disabled:opacity-60">{editBusLoading? 'Saving...' : 'Save'}</button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};

export default ManageEntities;
