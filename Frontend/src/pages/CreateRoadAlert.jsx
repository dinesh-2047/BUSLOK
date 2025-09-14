import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate, useLocation } from 'react-router-dom';
import { SERVER } from '../api/api';
import { AlertTriangle, Loader2 } from 'lucide-react';

const CreateRoadAlert = () => {
  const navigate = useNavigate();
  const locationHook = useLocation();
  const searchParams = new URLSearchParams(locationHook.search);
  const editIdFromQuery = searchParams.get('edit');
  const editData = locationHook.state?.edit ? locationHook.state.alert : null;
  const [form, setForm] = useState({
    reason: '',
    description: '',
    location: '',
    severity: 'low',
    from: '',
    to: ''
  });
  const [image, setImage] = useState(null);
  const [coords, setCoords] = useState({ lat: '', lng: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [loadingExisting, setLoadingExisting] = useState(false);

  useEffect(()=>{
    const populate = (data) => {
      setForm({
        reason: data.reason || '',
        description: data.description || '',
        location: data.location || '',
        severity: data.severity || 'low',
        from: data.timing ? new Date(data.timing.from).toISOString().slice(0,16) : '',
        to: data.timing ? new Date(data.timing.to).toISOString().slice(0,16) : ''
      });
      if (data.coordinates?.coordinates?.length === 2) {
        setCoords({ lng: data.coordinates.coordinates[0], lat: data.coordinates.coordinates[1] });
      }
    };
    if (editData) {
      populate(editData);
    } else if (editIdFromQuery) {
      setLoadingExisting(true);
      axios.get(`${SERVER}/api/v1/road-alerts/${editIdFromQuery}`, { withCredentials: true })
        .then(res => {
          if (res.data?.data?._id) populate(res.data.data);
        })
        .catch(()=> setError('Failed to load existing alert'))
        .finally(()=> setLoadingExisting(false));
    }
  }, [editData, editIdFromQuery]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  };

  const grabLocation = () => {
    if (!navigator.geolocation) return setError('Geolocation not supported');
    navigator.geolocation.getCurrentPosition(pos => {
      setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
    }, () => setError('Failed to get location'));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setSuccess('');
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k,v]) => fd.append(k, v));
      if (coords.lat && coords.lng) { fd.append('lat', coords.lat); fd.append('lng', coords.lng); }
      if (image) fd.append('image', image);
      let res;
      const targetId = editData?._id || editIdFromQuery;
      if (targetId) {
        res = await axios.patch(`${SERVER}/api/v1/road-alerts/${targetId}`, fd, { withCredentials: true });
      } else {
        res = await axios.post(`${SERVER}/api/v1/road-alerts`, fd, { withCredentials: true });
      }
      if ([200,201].includes(res.data.statusCode)) {
        setSuccess(`Road alert ${targetId ? 'updated' : 'created'} successfully`);
        setTimeout(() => navigate('/road-alerts'), 800);
      } else setError('Operation failed');
    } catch (err) {
      setError(err.response?.data?.message || 'Error creating alert');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen pt-24 pb-16 bg-gradient-to-b from-gray-50 via-white to-white">
      <div className="relative max-w-3xl mx-auto bg-white border border-gray-100 rounded-2xl shadow-lg p-10">
        <div className="flex items-center gap-4 mb-8">
          <div className="p-3 rounded-xl bg-red-600 text-white shadow">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-red-700">
              {editData || editIdFromQuery ? 'Edit Road Alert' : 'Create Road Alert'}
            </h1>
            <p className="text-xs text-gray-500 mt-1">Provide accurate details to help commuters reroute efficiently.</p>
          </div>
        </div>
        <form onSubmit={handleSubmit} className="space-y-6">
          {loadingExisting && <p className="text-sm text-gray-500">Loading existing alert...</p>}
          <div>
            <label className="block text-sm font-medium mb-1">Reason *</label>
            <input name="reason" value={form.reason} onChange={handleChange} required className="w-full border border-red-100 focus:border-red-400 focus:ring-2 focus:ring-red-200 rounded-lg px-3 py-2 bg-white/70 transition" placeholder="e.g., Road Blockage" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Description</label>
            <textarea name="description" value={form.description} onChange={handleChange} rows={4} className="w-full border border-red-100 focus:border-red-400 focus:ring-2 focus:ring-red-200 rounded-lg px-3 py-2 bg-white/70 transition" placeholder="Describe the situation" />
          </div>
            <div>
            <label className="block text-sm font-medium mb-1">Location *</label>
            <input name="location" value={form.location} onChange={handleChange} required className="w-full border border-red-100 focus:border-red-400 focus:ring-2 focus:ring-red-200 rounded-lg px-3 py-2 bg-white/70 transition" placeholder="City / Area" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Severity *</label>
              <select name="severity" value={form.severity} onChange={handleChange} className="w-full border border-red-100 focus:border-red-400 focus:ring-2 focus:ring-red-200 rounded-lg px-3 py-2 bg-white/70 transition">
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Image (optional)</label>
              <input type="file" accept="image/*" onChange={(e)=> setImage(e.target.files[0])} className="w-full text-sm" />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Latitude</label>
              <input value={coords.lat} onChange={e=>setCoords(c=>({...c,lat:e.target.value}))} placeholder="Lat" className="w-full border border-red-100 focus:border-red-400 focus:ring-2 focus:ring-red-200 rounded-lg px-3 py-2 bg-white/70 transition" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Longitude</label>
              <input value={coords.lng} onChange={e=>setCoords(c=>({...c,lng:e.target.value}))} placeholder="Lng" className="w-full border border-red-100 focus:border-red-400 focus:ring-2 focus:ring-red-200 rounded-lg px-3 py-2 bg-white/70 transition" />
            </div>
            <div className="flex items-end">
              <button type="button" onClick={grabLocation} className="w-full bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-700 hover:to-cyan-600 text-white px-3 py-2 rounded-lg text-sm shadow">Use My Location</button>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">From (Start) *</label>
              <input type="datetime-local" name="from" value={form.from} onChange={handleChange} required className="w-full border border-red-100 focus:border-red-400 focus:ring-2 focus:ring-red-200 rounded-lg px-3 py-2 bg-white/70 transition" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">To (End) *</label>
              <input type="datetime-local" name="to" value={form.to} onChange={handleChange} required className="w-full border border-red-100 focus:border-red-400 focus:ring-2 focus:ring-red-200 rounded-lg px-3 py-2 bg-white/70 transition" />
            </div>
          </div>
          {error && <p className="text-red-600 text-sm">{error}</p>}
          {success && <p className="text-green-600 text-sm">{success}</p>}
          <div className="flex gap-3 justify-end pt-2">
            <button type="button" onClick={() => navigate(-1)} className="px-5 py-2 rounded-lg border border-red-200 bg-white hover:bg-red-50 text-sm font-medium transition">Cancel</button>
            <button disabled={submitting || loadingExisting} className="px-5 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white flex items-center gap-2 disabled:opacity-60 shadow text-sm font-semibold">
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />} {(editData || editIdFromQuery) ? 'Update Alert' : 'Submit Alert'}
            </button>
          </div>
        </form>
        <p className="text-xs text-gray-500 mt-6">User-submitted alerts require authority verification before being marked <span className="text-green-600 font-semibold">Verified</span>. Editing (as a non-authority) will reset verification.</p>
      </div>
    </div>
  );
};

export default CreateRoadAlert;
