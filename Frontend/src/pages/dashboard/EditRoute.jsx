import React, { useEffect, useState, useRef } from 'react';
import axios from 'axios';
import { SERVER } from '../../api/api';
import { useNavigate, useParams } from 'react-router-dom';

export default function EditRoute() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [stopsRef, setStopsRef] = useState([]);
  const [name, setName] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [totalDistance, setTotalDistance] = useState('');
  const [rows, setRows] = useState([]);

  useEffect(()=> { (async()=> {
    try {
      const [stopsRes, routeRes] = await Promise.all([
        axios.get(`${SERVER}/api/v1/stops`, { withCredentials: true }),
        axios.get(`${SERVER}/api/v1/routes/${id}`, { withCredentials: true })
      ]);
      setStopsRef(stopsRes.data.data||[]);
      const r = routeRes.data.data;
      setName(r.name);
      setStartTime(r.sourceTime || '');
      setEndTime(r.destinationTime || r.reachTime || '');
      setTotalDistance(r.distance || '');
      setRows(r.stops.sort((a,b)=> a.order-b.order).map(s=> ({ stopId: s.stop?._id || s.stop, time: s.time, distanceFromStartKm: s.distanceFromStartKm ?? '' })));
    } catch (e) {
      setError('Failed to load route');
    } finally { setLoading(false); }
  })(); }, [id]);

  const updateRow = (idx, patch) => setRows(r=> r.map((row,i)=> i===idx? { ...row, ...patch } : row));
  const addRow = () => setRows(r=> [...r, { stopId:'', time:'', distanceFromStartKm:'' }]);
  const removeRow = (idx) => setRows(r=> r.length===1? r : r.filter((_,i)=> i!==idx));
  // Drag & Drop reorder
  const dragIndexRef = useRef(null);
  const overIndexRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const handleDragStart = (idx) => (e) => { dragIndexRef.current = idx; setDragging(true); e.dataTransfer?.setData('text/plain', String(idx)); };
  const handleDragEnter = (idx) => () => { overIndexRef.current = idx; };
  const handleDragEnd = () => { setDragging(false); const from = dragIndexRef.current; const to = overIndexRef.current; dragIndexRef.current=null; overIndexRef.current=null; if(from==null||to==null||from===to) return; setRows(r=> { const clone=[...r]; const [m]=clone.splice(from,1); clone.splice(to,0,m); return clone; }); };

  const usedStopIds = rows.map(r=> r.stopId).filter(Boolean);

  const handleSave = async (e) => {
    e.preventDefault(); setError('');
    const manualStops = rows.filter(r=> r.stopId && r.time).map(r=> ({ stop: r.stopId, time: r.time, distanceFromStartKm: Number(r.distanceFromStartKm||0) }));
    if (manualStops.length < 2) { setError('Need at least two valid stops'); return; }
    if (new Set(manualStops.map(s=> s.stop)).size !== manualStops.length) { setError('Duplicate stops not allowed'); return; }
    for (let i=1;i<manualStops.length;i++) if (manualStops[i].distanceFromStartKm < manualStops[i-1].distanceFromStartKm) { setError('Distances must be non-decreasing'); return; }
    if (!startTime || !endTime) { setError('Start Time and End Time are required'); return; }
    const payload = {
      name,
      manualStops,
      startTime,
      reachTime: endTime,
      totalDistance: totalDistance || manualStops[manualStops.length-1].distanceFromStartKm
    };
    setSaving(true);
    try {
      await axios.put(`${SERVER}/api/v1/routes/${id}`, payload, { withCredentials: true });
      navigate('/dashboard/manage');
    } catch (err) {
      const status = err?.response?.status;
      if (status === 403) {
        setError('Only admins can update routes. Please sign in with an admin account.');
      } else if (status === 400) {
        setError(err?.response?.data?.message || 'Validation error. Please verify times and distances.');
      } else {
        setError(err?.response?.data?.message || 'Failed to save route');
      }
    } finally { setSaving(false); }
  };


  if (loading) return <div className='mt-24 text-center text-gray-600'>Loading route...</div>;

  return (
    <div className="min-h-screen mt-16 px-4 py-10 bg-gradient-to-br from-orange-50 to-white">
      <div className="max-w-5xl mx-auto bg-white/80 rounded-2xl shadow p-6">
        <h1 className="text-3xl font-bold mb-4 bg-gradient-to-r from-orange-600 to-red-500 bg-clip-text text-transparent">Edit Route</h1>
        {error && <div className="mb-4 text-sm text-red-600 font-semibold">{error}</div>}
        <form onSubmit={handleSave} className='flex flex-col gap-6'>
          <div className='grid md:grid-cols-2 gap-4'>
            <div>
              <label className='block text-xs font-semibold mb-1 text-gray-600'>Route Name</label>
              <input value={name} onChange={e=> setName(e.target.value)} required className='w-full border rounded px-3 py-2'/>
            </div>
            <div>
              <label className='block text-xs font-semibold mb-1 text-gray-600'>Total Distance (km)</label>
              <input value={totalDistance} onChange={e=> setTotalDistance(e.target.value)} type='number' step='0.01' className='w-full border rounded px-3 py-2'/>
            </div>
            <div>
              <label className='block text-xs font-semibold mb-1 text-gray-600'>Start Time *</label>
              <input value={startTime} onChange={e=> setStartTime(e.target.value)} type='time' required className='w-full border rounded px-3 py-2'/>
            </div>
            <div>
              <label className='block text-xs font-semibold mb-1 text-gray-600'>End Time *</label>
              <input value={endTime} onChange={e=> setEndTime(e.target.value)} type='time' required className='w-full border rounded px-3 py-2'/>
            </div>
          </div>

          <div>
            <div className='flex items-center justify-between mb-2'>
              <h2 className='text-xl font-semibold text-orange-600'>Stops</h2>
              <button type='button' onClick={addRow} className='bg-orange-500 hover:bg-orange-600 text-white px-3 py-1 rounded text-sm font-bold'>Add Stop</button>
            </div>
            <div className='overflow-x-auto'>
              <table className='min-w-full text-sm border'>
                <thead className='bg-orange-100'>
                  <tr>
                    <th className='p-2 text-left'>Order</th>
                    <th className='p-2 text-left'>Stop</th>
                    <th className='p-2 text-left'>Arrival Time</th>
                    <th className='p-2 text-left'>Distance From Start (km)</th>
                    <th className='p-2'>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, idx)=> {
                    const duplicate = row.stopId && usedStopIds.filter(id=> id===row.stopId).length > 1;
                    return (
                      <tr key={idx} className={`border-t ${dragging? 'cursor-grabbing':'cursor-grab'}`} draggable onDragStart={handleDragStart(idx)} onDragEnter={handleDragEnter(idx)} onDragEnd={handleDragEnd}>
                        <td className='p-2 font-semibold text-gray-500 select-none'><span className='inline-block px-2 py-1 bg-gray-100 rounded text-xs font-mono'>{idx+1}</span></td>
                        <td className='p-2'>
                          <select value={row.stopId} onChange={e=> updateRow(idx,{ stopId: e.target.value })} className={`border rounded px-2 py-1 w-44 ${duplicate?'border-red-500':''}`}>
                            <option value=''>Select Stop</option>
                            {stopsRef.map(s=> <option disabled={usedStopIds.includes(s._id) && s._id!==row.stopId} key={s._id} value={s._id}>{s.name}</option>)}
                          </select>
                        </td>
                        <td className='p-2'>
                          <input type='time' value={row.time} onChange={e=> updateRow(idx,{ time: e.target.value })} className='border rounded px-2 py-1'/>
                        </td>
                        <td className='p-2'>
                          <input type='number' step='0.01' value={row.distanceFromStartKm} onChange={e=> updateRow(idx,{ distanceFromStartKm: e.target.value })} className='border rounded px-2 py-1 w-40'/>
                        </td>
                        <td className='p-2 whitespace-nowrap flex gap-2 items-center'>
                          <button type='button' onClick={()=> removeRow(idx)} disabled={rows.length===1} className='text-red-600 hover:underline text-xs'>Remove</button>
                          <span className='text-[10px] text-gray-400'>drag</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className='mt-2 text-xs text-gray-500'>Adjust times and distances; distances must be non-decreasing.</p>
          </div>

          <div className='flex gap-3'>
            <button disabled={saving} className='bg-gradient-to-r from-orange-500 to-red-500 disabled:opacity-60 text-white px-6 py-2 rounded font-bold'>{saving? 'Saving...' : 'Save Changes'}</button>
            <button type='button' onClick={()=> navigate('/dashboard/manage')} className='bg-gray-200 px-6 py-2 rounded font-semibold hover:bg-gray-300'>Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
}
