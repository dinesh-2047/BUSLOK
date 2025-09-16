import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Leaf, User, Crown, Trophy, Info, Ticket, X, MapPin, Calendar, Clock, Bus as BusIcon, CheckCircle2 } from 'lucide-react';
import axios from 'axios';
import { SERVER } from '../api/api';
import { toast } from 'react-toastify';

const Leaderboard = () => {
  const [leaders, setLeaders] = useState([]);
  const [me, setMe] = useState(null);
  const [myRank, setMyRank] = useState(null);
  const [myPoints, setMyPoints] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showRules, setShowRules] = useState(false);
  const [showTicketForm, setShowTicketForm] = useState(false);
  const [buses, setBuses] = useState([]);
  const [isMatching, setIsMatching] = useState(false);
  const [matchResult, setMatchResult] = useState(null); // {matched:boolean, count:number, points:number}
  // Ticket form state
  const [tFrom, setTFrom] = useState('');
  const [tTo, setTTo] = useState('');
  const [tDate, setTDate] = useState(''); // set via OCR
  const [tTime, setTTime] = useState(''); // set via OCR
  const [tNumber, setTNumber] = useState('');
  const [ticketImage, setTicketImage] = useState(null);
  const [ticketPreview, setTicketPreview] = useState('');
  const [ocrStatus, setOcrStatus] = useState('idle'); // idle | processing | done | error
  const [ocrText, setOcrText] = useState('');
  const [allowManual, setAllowManual] = useState(false);

  useEffect(() => {
    const fetchLeaders = async () => {
      setLoading(true);
      try {
        const [meRes, lbRes, ptsRes] = await Promise.all([
          axios.get(`${SERVER}/api/v1/users/current-user`, { withCredentials: true }),
          axios.get(`${SERVER}/api/v1/users/leaderboard`, { withCredentials: true }),
          axios.get(`${SERVER}/api/v1/rewards/points`, { withCredentials: true }),
        ]);
        setMe(meRes.data.data || null);
        setMyPoints(ptsRes.data?.data?.total || 0);
        if (lbRes.data.data && lbRes.data.data.length > 0) {
          setLeaders(lbRes.data.data);
          let mine = lbRes.data.data.find(x=> String(x._id) === String(meRes.data.data?._id));
          if (!mine) {
            try {
              const meRankRes = await axios.get(`${SERVER}/api/v1/users/leaderboard?me=true`, { withCredentials: true });
              mine = meRankRes.data?.data?.[0];
            } catch {}
          }
          setMyRank(mine ? mine.rank : null);
        } else {
          // Dummy data fallback
          setLeaders([
            { _id: '1', fullName: 'Ajay Kumar', co2Saved: 120, avatar: '', username: 'ajay' },
            { _id: '2', fullName: 'Sourabh Kumar', co2Saved: 110, avatar: '', username: 'sourabh' },
            { _id: '3', fullName: 'Sahil Chota', co2Saved: 95, avatar: '', username: 'sahil' },
            { _id: '4', fullName: 'Gangster', co2Saved: 80, avatar: '', username: 'gangster' },
            { _id: '5', fullName: 'Hello World', co2Saved: 75, avatar: '', username: 'hello' },
          ]);
        }
      } catch (err) {
        // Dummy data fallback on error
        setLeaders([
          { _id: '1', fullName: 'Ajay Kumar', co2Saved: 120, avatar: '', username: 'ajay' },
            { _id: '2', fullName: 'Sourabh Kumar', co2Saved: 110, avatar: '', username: 'sourabh' },
            { _id: '3', fullName: 'Sahil Chota', co2Saved: 95, avatar: '', username: 'sahil' },
            { _id: '4', fullName: 'Gangster', co2Saved: 80, avatar: '', username: 'gangster' },
            { _id: '5', fullName: 'Hello World', co2Saved: 75, avatar: '', username: 'hello' },
        ]);
        setError('');
      } finally {
        setLoading(false);
      }
    };
    fetchLeaders();
  }, []);

  // Helpers to analyze buses similar to BusTrack
  const normalizeStop = (s) => (s ?? '').toString().trim().toLowerCase().replace(/\s+/g, ' ');
  const extractStops = (bus) => {
    if (Array.isArray(bus?.stops) && bus.stops.length) return bus.stops.map((s)=> s?.toString?.() ?? '').filter(Boolean);
    const routeStr = (bus?.route ?? '').toString();
    if (!routeStr) return [];
    return routeStr.split(/(?:->|→|=>|—|–|-|to|,\s*|\||>)/gi).map((p)=> p.trim()).filter(Boolean);
  };
  const parseTimeRange = (str) => {
    // expects like "20:10 - 23:10"
    if (!str) return null;
    const m = String(str).match(/(\d{1,2}:\d{2})\s*[-–]\s*(\d{1,2}:\d{2})/);
    if (!m) return null;
    return { start: m[1], end: m[2] };
  };
  // OCR text parsers
  const parseDateFromText = (text) => {
    if (!text) return '';
    // Try yyyy-mm-dd
    let m = text.match(/\b(20\d{2})[-\/.](1[0-2]|0?\d)[-\/.](3[01]|[0-2]?\d)\b/);
    if (m) return `${m[1]}-${m[2].padStart(2,'0')}-${m[3].padStart(2,'0')}`;
    // Try dd-mm-yyyy or dd/mm/yy(yy)
    m = text.match(/\b(3[01]|[0-2]?\d)[-\/.](1[0-2]|0?\d)[-\/.](\d{2,4})\b/);
    if (m) {
      const y = m[3].length===2 ? `20${m[3]}` : m[3];
      return `${y}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`;
    }
    // Try formats with month names (e.g., 17 Sep 2025)
    m = text.match(/\b(3[01]|[0-2]?\d)\s*(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\s*(20\d{2})\b/i);
    if (m) {
      const months = {jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,sept:9,oct:10,nov:11,dec:12};
      const mon = months[m[2].slice(0,3).toLowerCase()];
      return `${m[3]}-${String(mon).padStart(2,'0')}-${String(m[1]).padStart(2,'0')}`;
    }
    return '';
  };
  const parseTimeFromText = (text) => {
    if (!text) return '';
    // hh:mm with optional AM/PM
    const m = text.match(/\b(\d{1,2}):(\d{2})\s*(AM|PM|am|pm)?\b/);
    if (!m) return '';
    let h = parseInt(m[1],10); const min = m[2]; const ap = (m[3]||'').toLowerCase();
    if (ap === 'pm' && h < 12) h += 12; if (ap === 'am' && h === 12) h = 0;
    if (h>23) h = h%24;
    return `${String(h).padStart(2,'0')}:${min}`;
  };

  const runOcr = async (file) => {
    try {
      setOcrStatus('processing'); setOcrText(''); setTDate(''); setTTime('');
      const { default: Tesseract } = await import('tesseract.js');
      const { data } = await Tesseract.recognize(file, 'eng');
      const text = data?.text || '';
      setOcrText(text);
      const d = parseDateFromText(text);
      const t = parseTimeFromText(text);
      if (d) setTDate(d);
      if (t) setTTime(t);
      setOcrStatus('done');
      if (!d || !t) setAllowManual(true);
    } catch (e) {
      console.error('OCR failed', e);
      setOcrStatus('error');
      setAllowManual(true);
    }
  };
  const allStops = useMemo(() => {
    const map = new Map();
    for (const b of buses) for (const s of extractStops(b)) { const k = normalizeStop(s); if (k && !map.has(k)) map.set(k, s.trim()); }
    return Array.from(map.values()).sort((a,b)=> a.localeCompare(b));
  }, [buses]);

  const ensureBuses = async () => {
    if (buses.length) return;
    try { const res = await axios.get(`${SERVER}/api/v1/buses`, { withCredentials: true }); setBuses(res.data.data || []); }
    catch { /* silent */ }
  };

  const coversSegment = (bus, src, dst) => {
    const stops = extractStops(bus).map(normalizeStop);
    const iSrc = stops.indexOf(normalizeStop(src));
    const iDst = stops.indexOf(normalizeStop(dst));
    return iSrc > -1 && iDst > -1 && iSrc < iDst;
  };

  const withinWindow = (ticketDate, ticketTime, bus) => {
    const rng = parseTimeRange(bus?.timing);
    if (!rng) return true; // if unknown timing, don't block
    const baseDate = ticketDate || new Date().toISOString().slice(0,10);
    const tdt = new Date(`${baseDate}T${ticketTime || rng.start}:00`);
    const start = new Date(`${baseDate}T${rng.start}:00`);
    const end = new Date(`${baseDate}T${rng.end}:00`);
    const startWindow = new Date(start.getTime() - 60*60*1000); // -1h
    const endWindow = new Date(end.getTime() + 30*60*1000); // +30m
    return tdt >= startWindow && tdt <= endWindow;
  };

  const tryMatchTicket = async () => {
    setIsMatching(true); setMatchResult(null);
    await ensureBuses();
    const srcOk = allStops.some((s)=> normalizeStop(s)===normalizeStop(tFrom));
    const dstOk = allStops.some((s)=> normalizeStop(s)===normalizeStop(tTo));
    if (!srcOk || !dstOk) { toast.error('Please choose valid stops from suggestions.'); setIsMatching(false); return; }
    if (!tDate || !tTime) { toast.error('Could not read date/time from ticket. You can enable manual entry.'); setIsMatching(false); return; }
    const candidates = (buses || []).filter(b=> coversSegment(b, tFrom, tTo) && withinWindow(tDate, tTime, b));
    const points = candidates.length ? Math.min(20, 5 * candidates.length) : 0; // 5 points per match up to 20
    setMatchResult({ matched: candidates.length>0, count: candidates.length, points, buses: candidates });
    setIsMatching(false);
  };

  const claimPoints = async () => {
    if (!matchResult?.points) return;
    try {
      const meta = { from: tFrom, to: tTo, date: tDate, time: tTime, ticketNumber: tNumber, matchedBusIds: (matchResult.buses||[]).map(b=> b._id||b.id) };
      await axios.post(`${SERVER}/api/v1/rewards/ticket/award`, { points: matchResult.points, meta }, { withCredentials: true });
      toast.success(`Claimed ${matchResult.points} points!`);
      setShowTicketForm(false);
      // refresh my points and leaderboard rank
      try {
        const [lbRes, ptsRes] = await Promise.all([
          axios.get(`${SERVER}/api/v1/users/leaderboard`, { withCredentials: true }),
          axios.get(`${SERVER}/api/v1/rewards/points`, { withCredentials: true }),
        ]);
        setLeaders(lbRes.data?.data || []);
        setMyPoints(ptsRes.data?.data?.total || 0);
        if (me) {
          const mine = (lbRes.data?.data || []).find(x=> String(x._id) === String(me._id));
          setMyRank(mine ? mine.rank : myRank);
        }
      } catch {}
    } catch (e) {
      toast.error(e.response?.data?.message || 'Failed to claim points');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 via-orange-50 to-white text-black py-10 px-2 md:px-0 mt-12 flex items-center justify-center">
      <motion.div
        className="w-full max-w-4xl mx-auto"
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7 }}
      >
        <motion.h1
          className="text-4xl md:text-5xl font-extrabold mb-10 bg-gradient-to-r from-red-500 to-orange-500 bg-clip-text text-transparent text-center drop-shadow-lg tracking-tight animate-pulse"
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.7, type: 'spring' }}
        >
          CO₂ Savings Leaderboard
        </motion.h1>
        {/* My Rank & Actions */}
        <div className="mb-6 flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
          <div className="flex-1">
            <div className="rounded-xl bg-white/80 border border-orange-200 px-4 py-3 flex items-center justify-between">
              <div className="text-sm text-gray-700">{me ? `Hello, ${me.fullName || me.username}` : 'Welcome'}</div>
              <div className="flex items-center gap-4">
                <div className="text-sm"><span className="text-gray-500">Your Rank:</span> <span className="font-bold text-orange-600">{myRank ?? '—'}</span></div>
                <div className="text-sm"><span className="text-gray-500">Your Points:</span> <span className="font-bold text-green-600">{myPoints}</span></div>
              </div>
            </div>
          </div>
          
          <div className="flex gap-3 sm:items-center sm:justify-center">
          <button onClick={()=>{setShowRules(true);}} className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border bg-white hover:bg-gray-50">
            <Info className="w-4 h-4 text-red-500" /> Rules
          </button>
          <button onClick={async ()=>{await ensureBuses(); setShowTicketForm(true);}} className="inline-flex items-center gap-2 px-5 py-2 rounded-lg text-white bg-gradient-to-r from-red-600 to-orange-600 shadow">
            <Ticket className="w-4 h-4" /> Submit your ticket to earn points
          </button>
          </div>
        </div>
        {loading ? (
          <div className="text-gray-500">Loading...</div>
        ) : error ? (
          <div className="text-red-500">{error}</div>
        ) : (
          <motion.div
            className="overflow-x-auto rounded-[2.5rem] shadow-2xl border border-orange-300/60 bg-white/90 backdrop-blur-xl p-2 md:p-8 relative"
            style={{ boxShadow: '0 8px 40px 0 rgba(255, 87, 34, 0.13), 0 1.5px 0 0 #fb923c' }}
            initial={{ scale: 0.98, y: 20, opacity: 0.98 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            transition={{ duration: 0.5, type: 'spring' }}
          >
            <div className="absolute -top-4 left-1/2 -translate-x-1/2 w-32 h-2 bg-gradient-to-r from-red-400 via-orange-400 to-yellow-300 rounded-full blur opacity-80 animate-pulse" />
            <table className="min-w-full w-full divide-y divide-orange-200 text-base md:text-lg">
              <thead>
                <tr>
                  <th className="px-2 md:px-4 py-2 text-left text-xs md:text-sm font-semibold text-gray-600">Rank</th>
                  <th className="px-2 md:px-4 py-2 text-left text-xs md:text-sm font-semibold text-gray-600">User</th>
                  <th className="px-2 md:px-4 py-2 text-left text-xs md:text-sm font-semibold text-gray-600">CO₂ Saved (kg)</th>
                </tr>
              </thead>
              <tbody>
                {leaders.map((u, i) => {
                  let rowClass = '';
                  let iconClass = '';
                  let textClass = '';
                  let trophy = null;
                  if (i === 0) {
                    rowClass = 'bg-yellow-100/90 shadow-lg';
                    iconClass = 'text-yellow-500';
                    textClass = 'font-extrabold text-yellow-700';
                    trophy = <Crown className="w-7 h-7 text-yellow-400 animate-bounce mr-2" title="1st Place" />;
                  } else if (i === 1) {
                    rowClass = 'bg-gray-100/90 shadow-md';
                    iconClass = 'text-gray-400';
                    textClass = 'font-bold text-gray-700';
                    trophy = <Trophy className="w-6 h-6 text-gray-400 animate-bounce mr-2" title="2nd Place" />;
                  } else if (i === 2) {
                    rowClass = 'bg-orange-100/90 shadow-md';
                    iconClass = 'text-orange-400';
                    textClass = 'font-bold text-orange-700';
                    trophy = <Trophy className="w-6 h-6 text-orange-400 animate-bounce mr-2" title="3rd Place" />;
                  }
                  return (
                    <motion.tr
                      key={u._id}
                      initial={{ opacity: 0, y: 30, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{ delay: i * 0.08, type: 'spring', stiffness: 120 }}
                      whileHover={{ scale: 1.04, boxShadow: '0 8px 32px 0 rgba(255,87,34,0.15)' }}
                      className={`transition-all duration-300 ${rowClass}`}
                      style={{ zIndex: 10 - i }}
                    >
                      <td className={`px-2 md:px-4 py-3 font-bold text-center text-lg ${textClass}`}>{i + 1}</td>
                      <td className="px-2 md:px-4 py-3">
                        <div className="flex items-center gap-2">
                          {trophy}
                          {u.avatar ? (
                            <img src={u.avatar} alt="avatar" className="w-8 h-8 rounded-full border-2 border-orange-200" />
                          ) : (
                            <User className={`w-8 h-8 ${iconClass}`} />
                          )}
                          <span className={`truncate ${textClass}`}>{u.fullName || u.username}</span>
                        </div>
                      </td>
                      <td className={`px-2 md:px-4 py-3 text-green-700 font-semibold ${textClass}`}> <span className="flex items-center gap-1"><Leaf className="w-4 h-4" /> {u.co2Saved}</span></td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
          </motion.div>
        )}
      </motion.div>

      {/* Rules Modal */}
      {showRules && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full p-5 relative">
            <button className="absolute top-2 right-2 p-1 rounded hover:bg-gray-100" onClick={()=> setShowRules(false)} title="Close"><X className="w-5 h-5" /></button>
            <h3 className="text-xl font-bold mb-3 flex items-center gap-2"><Info className="w-5 h-5 text-red-500"/> Points & CO₂ Rules</h3>
            <ul className="list-disc ml-6 space-y-2 text-gray-700 text-sm">
              <li>Submit a valid public bus ticket with date and time.</li>
              <li>Your ticket route must match a BUSLOK route segment (sub-source → sub-destination) on the same day.</li>
              <li>Time tolerance: ticket time must fall between bus start−1h and end+30m of that route.</li>
              <li>Each verified match awards points; higher points unlock rewards like free tickets.</li>
              <li>Fraudulent submissions may lead to deduction or ban.</li>
            </ul>
          </div>
        </div>
      )}

      {/* Ticket Submit Modal */}
      {showTicketForm && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full p-5 relative">
            <button className="absolute top-2 right-2 p-1 rounded hover:bg-gray-100" onClick={()=> setShowTicketForm(false)} title="Close"><X className="w-5 h-5" /></button>
            <h3 className="text-xl font-bold mb-4 flex items-center gap-2"><Ticket className="w-5 h-5 text-red-500"/> Submit Ticket</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-gray-600">From stop</label>
                <input list="stopsList" value={tFrom} onChange={e=> setTFrom(e.target.value)} className="w-full border rounded-lg px-3 py-2" placeholder="e.g. Amritsar" />
              </div>
              <div>
                <label className="text-xs text-gray-600">To stop</label>
                <input list="stopsList" value={tTo} onChange={e=> setTTo(e.target.value)} className="w-full border rounded-lg px-3 py-2" placeholder="e.g. Chandigarh" />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs text-gray-600">Upload ticket image (PNG/JPG)</label>
                <input type="file" accept="image/*" onChange={(e)=>{const f=e.target.files?.[0]; setTicketImage(f||null); if (f){ setTicketPreview(URL.createObjectURL(f)); runOcr(f);} }} className="w-full border rounded-lg px-3 py-2" />
                {ticketPreview && (
                  <div className="mt-2 flex items-start gap-3">
                    <img src={ticketPreview} alt="ticket" className="w-32 h-24 object-contain border rounded" />
                    <div className="text-xs text-gray-600">
                      <div>OCR: <span className={`font-medium ${ocrStatus==='error'?'text-red-600':ocrStatus==='done'?'text-green-700':'text-gray-700'}`}>{ocrStatus}</span></div>
                      {!!tDate && <div className="mt-1">Date: <span className="font-semibold">{tDate}</span></div>}
                      {!!tTime && <div>Time: <span className="font-semibold">{tTime}</span></div>}
                      {ocrText && <details className="mt-1"><summary className="cursor-pointer">View OCR text</summary><pre className="whitespace-pre-wrap text-[10px] max-h-28 overflow-auto">{ocrText}</pre></details>}
                    </div>
                  </div>
                )}
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs text-gray-600">Ticket number (optional)</label>
                <input value={tNumber} onChange={e=> setTNumber(e.target.value)} className="w-full border rounded-lg px-3 py-2" placeholder="PNR / Ticket ID" />
              </div>
            </div>

            <datalist id="stopsList">
              {allStops.map((s)=> <option key={s} value={s} />)}
            </datalist>

            <div className="mt-4 flex flex-col sm:flex-row gap-2 sm:items-center sm:justify-between">
              <div className="text-xs text-gray-500 flex items-center gap-2"><MapPin className="w-4 h-4 text-red-500"/> We match against known BUSLOK routes.</div>
              <div className="flex gap-2">
                <button onClick={tryMatchTicket} disabled={isMatching} className="px-4 py-2 rounded-lg bg-gradient-to-r from-red-600 to-orange-600 text-white disabled:opacity-60">{isMatching? 'Checking...' : 'Check & Calculate Points'}</button>
                <button onClick={()=> setShowTicketForm(false)} className="px-4 py-2 rounded-lg border">Close</button>
              </div>
            </div>

            {(!tDate || !tTime) && (
              <div className="mt-3 text-xs text-gray-600">
                Couldn’t read date/time? <button className="text-red-600 underline" onClick={()=> setAllowManual((v)=>!v)}>{allowManual? 'Hide manual entry' : 'Enter manually'}</button>
              </div>
            )}
            {allowManual && (
              <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-gray-600">Date (manual)</label>
                  <div className="relative">
                    <Calendar className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2"/>
                    <input type="date" value={tDate} onChange={e=> setTDate(e.target.value)} className="w-full border rounded-lg pl-9 pr-3 py-2" />
                  </div>
                </div>
                <div>
                  <label className="text-xs text-gray-600">Time (manual)</label>
                  <div className="relative">
                    <Clock className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2"/>
                    <input type="time" value={tTime} onChange={e=> setTTime(e.target.value)} className="w-full border rounded-lg pl-9 pr-3 py-2" />
                  </div>
                </div>
              </div>
            )}

            {matchResult && (
              <div className="mt-4 rounded-lg border p-3 bg-green-50 border-green-200 text-sm">
                {matchResult.matched ? (
                  <div className="flex items-start gap-2 text-green-800">
                    <CheckCircle2 className="w-5 h-5"/>
                    <div>
                      <div>Matched <strong>{matchResult.count}</strong> bus route{matchResult.count>1?'s':''}. You can earn <strong>{matchResult.points}</strong> points.</div>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {matchResult.buses.slice(0,4).map((b)=> <span key={b._id || b.id} className="px-2 py-0.5 rounded-full bg-white border text-gray-700 text-xs inline-flex items-center gap-1"><BusIcon className="w-3.5 h-3.5 text-red-500"/> {b.busNumber || b.number || 'Bus'}</span>)}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-red-700">No route matches found for the selected segment/time.</div>
                )}
                <div className="mt-3 flex gap-2">
                  <button disabled={!matchResult.points} onClick={claimPoints} className="px-4 py-2 rounded-lg bg-green-600 text-white disabled:opacity-50">Claim Points</button>
                  <button className="px-4 py-2 rounded-lg border" onClick={()=> setMatchResult(null)}>Change Details</button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Leaderboard;
