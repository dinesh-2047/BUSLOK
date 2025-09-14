import React, { useEffect, useState, useRef } from 'react';
import axios from 'axios';
import { SERVER } from '../../api/api';
import { useNavigate } from 'react-router-dom';

const emptyRow = { stopId: '', time: '', distanceFromStartKm: '' };

export default function CreateRoute() {
  const [name, setName] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [totalDistance, setTotalDistance] = useState('');
  const [rows, setRows] = useState([ { ...emptyRow } ]);
  const [stops, setStops] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef(null);
  const [importInfo, setImportInfo] = useState(null); // {lines, createdStops, warnings:[]}
  const navigate = useNavigate();

  useEffect(()=> { (async()=> {
    try { const res = await axios.get(`${SERVER}/api/v1/stops`, { withCredentials: true }); setStops(res.data.data||[]); } catch { setError('Failed to load stops'); }
  })(); }, []);

  const updateRow = (idx, patch) => {
    setRows(r => r.map((row,i)=> i===idx ? { ...row, ...patch } : row));
  };
  const addRow = () => setRows(r => [...r, { ...emptyRow }]);
  const removeRow = (idx) => setRows(r => r.length===1 ? r : r.filter((_,i)=> i!==idx));
  // Drag & Drop (pointer) reordering
  const dragIndexRef = useRef(null);
  const overIndexRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const handleDragStart = (idx) => (e) => {
    dragIndexRef.current = idx;
    setDragging(true);
    e.dataTransfer?.setData('text/plain', String(idx));
  };
  const handleDragEnter = (idx) => (e) => {
    overIndexRef.current = idx;
  };
  const handleDragEnd = () => {
    setDragging(false);
    const from = dragIndexRef.current;
    const to = overIndexRef.current;
    dragIndexRef.current = null; overIndexRef.current = null;
    if (from==null || to==null || from===to) return;
    setRows(r => {
      const clone = [...r];
      const [moved] = clone.splice(from,1);
      clone.splice(to,0,moved);
      return clone;
    });
  };

  const usedStopIds = rows.map(r=>r.stopId).filter(Boolean);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    // validate
    const manualStops = rows.filter(r=> r.stopId && r.time).map(r=> ({ stop: r.stopId, time: r.time, distanceFromStartKm: Number(r.distanceFromStartKm||0) }));
    if (manualStops.length < 2) { setError('Need at least two stop rows with stop and time'); return; }
    // ensure unique stops
    const ids = manualStops.map(s=> s.stop);
    if (new Set(ids).size !== ids.length) { setError('Duplicate stops not allowed'); return; }
    // distances non decreasing
    for (let i=1;i<manualStops.length;i++) if (manualStops[i].distanceFromStartKm < manualStops[i-1].distanceFromStartKm) { setError('Distances must be non-decreasing'); return; }
    // derive start/end if empty
    if (!startTime || !endTime) { setError('Start Time and End Time are required'); return; }
    const payload = {
      name,
      manualStops,
      startTime,
      reachTime: endTime,
      totalDistance: totalDistance || manualStops[manualStops.length-1].distanceFromStartKm,
      createDefaultSchedule: true,
      scheduleLabel: 'Default'
    };
    setLoading(true);
    try {
      await axios.post(`${SERVER}/api/v1/routes`, payload, { withCredentials: true });
      navigate('/dashboard/manage');
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to create route');
    } finally { setLoading(false); }
  };


  // ---------- Import Logic ----------
  const openFileDialog = () => fileInputRef.current?.click();
  const detectFormat = (text) => {
    const trimmed = text.trim();
    if (!trimmed) return 'unknown';
    if (trimmed.startsWith('{') || trimmed.startsWith('[')) return 'json';
    return 'csv';
  };

  const parseCSV = (text) => {
    const lines = text.split(/\r?\n/).filter(l=> l.trim().length>0);
    if (!lines.length) return [];
    const headerLine = lines[0];
    const headers = headerLine.split(',').map(h=> h.trim().toLowerCase());
    const dataLines = headers.includes('stopname') ? lines.slice(1) : lines; // no header fallback
    const infer = !headers.includes('stopname');
    const idx = (h) => headers.indexOf(h);
    return dataLines.map((raw,i)=> {
      const cols = raw.split(',');
      const rec = (name,pincode,time,distance) => ({ stopName: name, pinCode: pincode, time, distanceFromStartKm: distance });
      if (infer) {
        // assume order,stopName,pinCode,time,distance
        const [order, name, pc, t, d] = cols.map(c=> c.trim());
        return rec(name, pc, t, d);
      }
      const name = idx('stopname')>-1? cols[idx('stopname')].trim():'';
      const pc = idx('pincode')>-1? cols[idx('pincode')].trim():'';
      const t = idx('time')>-1? cols[idx('time')].trim():'';
      const d = idx('distancefromstartkm')>-1? cols[idx('distancefromstartkm')].trim(): (idx('distance')>-1? cols[idx('distance')].trim(): '');
      return rec(name, pc, t, d);
    });
  };

  const parseJSON = (text) => {
    try { const data = JSON.parse(text); if (Array.isArray(data)) return data; return []; } catch { return []; }
  };

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(''); setImportInfo(null);
    const text = await file.text();
    const fmt = detectFormat(text);
    let records = [];
    if (fmt==='json') records = parseJSON(text);
    else if (fmt==='csv') records = parseCSV(text);
    if (!records.length) { setError('No records parsed from file'); return; }
    // Normalize & filter invalid
    const norm = records.map(r=> ({
      stopName: (r.stopName||r.name||'').trim(),
      pinCode: (r.pinCode||r.pincode||'').trim(),
      time: (r.time||'').trim(),
      distanceFromStartKm: r.distanceFromStartKm !== undefined ? r.distanceFromStartKm : r.distance
    })).filter(r=> r.stopName);
    if (!norm.length) { setError('Parsed file but no stopName values found'); return; }
    // Match to existing stops by name (case-insensitive)
    const existingMap = {}; stops.forEach(s=> existingMap[s.name.toLowerCase()] = s);
    const newRows = []; const warnings=[];
    for (const r of norm) {
      const found = existingMap[r.stopName.toLowerCase()];
      if (!found) {
        warnings.push(`Stop not found: ${r.stopName} (create manually first if needed)`);
        continue; // skip absent stops (simplest path; enhancement: auto-create)
      }
      newRows.push({ stopId: found._id, time: r.time || '', distanceFromStartKm: r.distanceFromStartKm ?? '' });
    }
    if (!newRows.length) { setError('No stops matched existing database stops.'); return; }
    setRows(newRows);
    // derive start/end + totalDistance if blank
    if (!startTime && newRows[0].time) setStartTime(newRows[0].time);
    const last = newRows[newRows.length-1];
    if (!endTime && last.time) setEndTime(last.time);
    const lastDist = Number(last.distanceFromStartKm || 0);
    if (!totalDistance && lastDist>0) setTotalDistance(String(lastDist));
    setImportInfo({ lines: records.length, used: newRows.length, warnings });
  };

  return (
    <div className="min-h-screen mt-16 px-4 py-10 bg-gradient-to-br from-orange-50 to-white">
      <div className="max-w-4xl mx-auto bg-white/80 rounded-2xl shadow p-6">
        <h1 className="text-3xl font-bold mb-4 bg-gradient-to-r from-orange-600 to-red-500 bg-clip-text text-transparent">Create Route</h1>
        {error && <div className="mb-4 text-sm text-red-600 font-semibold">{error}</div>}
        <form onSubmit={handleSubmit} className="flex flex-col gap-6">
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Route Name</label>
              <input value={name} onChange={e=> setName(e.target.value)} required className="w-full border rounded px-3 py-2" placeholder="e.g. City Center Loop" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Total Distance (km) (optional)</label>
              <input value={totalDistance} onChange={e=> setTotalDistance(e.target.value)} type="number" step="0.01" className="w-full border rounded px-3 py-2" placeholder="Auto from last stop distance" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Start Time *</label>
              <input value={startTime} onChange={e=> setStartTime(e.target.value)} type="time" required className="w-full border rounded px-3 py-2" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">End Time *</label>
              <input value={endTime} onChange={e=> setEndTime(e.target.value)} type="time" required className="w-full border rounded px-3 py-2" />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-xl font-semibold text-orange-600">Stops</h2>
              <div className="flex gap-2">
                <button type="button" onClick={addRow} className="bg-orange-500 hover:bg-orange-600 text-white px-3 py-1 rounded text-sm font-bold">Add Stop</button>
                <button type="button" onClick={openFileDialog} className="bg-indigo-500 hover:bg-indigo-600 text-white px-3 py-1 rounded text-sm font-bold">Import</button>
                <input ref={fileInputRef} type="file" accept=".csv,.json,text/csv,application/json" className="hidden" onChange={handleFile} />
              </div>
            </div>
            {importInfo && (
              <div className="mb-3 text-xs bg-indigo-50 border border-indigo-200 rounded p-2 text-indigo-700">
                Imported {importInfo.used} stops (parsed {importInfo.lines} lines).{importInfo.warnings.length? ' Warnings:':''}
                {importInfo.warnings.slice(0,3).map((w,i)=>(<div key={i}>• {w}</div>))}
                {importInfo.warnings.length>3 && <div>• ... {importInfo.warnings.length-3} more</div>}
              </div>
            )}
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm border">
                <thead className="bg-orange-100">
                  <tr>
                    <th className="p-2 text-left">Order</th>
                    <th className="p-2 text-left">Stop</th>
                    <th className="p-2 text-left">Arrival Time</th>
                    <th className="p-2 text-left">Distance From Start (km)</th>
                    <th className="p-2">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, idx)=> {
                    const duplicate = row.stopId && usedStopIds.filter(id=> id===row.stopId).length > 1;
                    return (
                      <tr key={idx} className={`border-t ${dragging? 'cursor-grabbing':'cursor-grab'}`} draggable onDragStart={handleDragStart(idx)} onDragEnter={handleDragEnter(idx)} onDragEnd={handleDragEnd}>
                        <td className="p-2 font-semibold text-gray-500 select-none">
                          <span className="inline-block px-2 py-1 bg-gray-100 rounded text-xs font-mono">{idx+1}</span>
                        </td>
                        <td className="p-2">
                          <select value={row.stopId} onChange={e=> updateRow(idx,{ stopId: e.target.value })} className={`border rounded px-2 py-1 w-44 ${duplicate?'border-red-500':''}`}> 
                            <option value="">Select Stop</option>
                            {stops.map(s=> <option disabled={usedStopIds.includes(s._id) && s._id!==row.stopId} key={s._id} value={s._id}>{s.name}</option>)}
                          </select>
                        </td>
                        <td className="p-2">
                          <input type="time" value={row.time} onChange={e=> updateRow(idx,{ time: e.target.value })} className="border rounded px-2 py-1" />
                        </td>
                        <td className="p-2">
                          <input type="number" step="0.01" value={row.distanceFromStartKm} onChange={e=> updateRow(idx,{ distanceFromStartKm: e.target.value })} className="border rounded px-2 py-1 w-40" />
                        </td>
                        <td className="p-2 whitespace-nowrap flex gap-2 items-center">
                          <button type="button" onClick={()=> removeRow(idx)} className="text-red-600 hover:underline text-xs" disabled={rows.length===1}>Remove</button>
                          <span className="text-[10px] text-gray-400">drag</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-xs text-gray-500">Ensure times are in order and distances are non-decreasing. First and last stop times are used if start/end left blank.</p>
          </div>

          <div className="flex gap-3">
            <button disabled={loading} className="bg-gradient-to-r from-orange-500 to-red-500 disabled:opacity-60 text-white px-6 py-2 rounded font-bold">{loading? 'Saving...' : 'Create Route'}</button>
            <button type="button" onClick={()=> navigate('/dashboard/manage')} className="bg-gray-200 px-6 py-2 rounded font-semibold hover:bg-gray-300">Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
}
