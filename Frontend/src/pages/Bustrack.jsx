import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  Search, MapPin, Clock, Bus as BusIcon, Users, AlertCircle, Loader2,
  Filter, CheckCircle2, XCircle
} from 'lucide-react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { SERVER } from '../api/api';

const normalizeStop = (s) =>
  (s ?? '')
    .toString()
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');

const extractStops = (bus) => {
  // Prefer array of stops if available
  if (Array.isArray(bus?.stops) && bus.stops.length) {
    return bus.stops.map((s) => s?.toString?.() ?? '').filter(Boolean);
  }
  // Fallback: split route string by common delimiters
  const routeStr = (bus?.route ?? '').toString();
  if (!routeStr) return [];
  return routeStr
    .split(/(?:->|→|=>|—|–|-|to|,|\||>)/gi)
    .map((p) => p.trim())
    .filter(Boolean);
};

// Fuzzy helpers
const tokenize = (s) => normalizeStop(s).split(/[^a-z0-9]+/).filter(Boolean);
const levenshtein = (a, b) => {
  if (a === b) return 0;
  const m = a.length, n = b.length;
  if (m === 0) return n; if (n === 0) return m;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }
  return dp[m][n];
};
const fuzzyMatch = (stopName, query) => {
  const k = normalizeStop(stopName);
  const q = normalizeStop(query);
  if (!q) return false;
  if (k.includes(q)) return true; // substring match
  const kTokens = tokenize(k);
  const qTokens = tokenize(q);
  // each query token should approximately match some stop token
  const THRESH = 2; // allow small typos
  let matched = 0;
  for (const qt of qTokens) {
    const ok = kTokens.some(kt => kt.startsWith(qt) || kt.includes(qt) || levenshtein(kt, qt) <= THRESH);
    if (ok) matched++;
  }
  // require at least half the tokens to match for multi-token queries; otherwise single token match
  return qTokens.length <= 1 ? matched >= 1 : matched >= Math.ceil(qTokens.length / 2);
};

const BusTrack = () => {
  const [source, setSource] = useState('');
  const [destination, setDestination] = useState('');
  const [sourceOpen, setSourceOpen] = useState(false);
  const [destOpen, setDestOpen] = useState(false);

  const [buses, setBuses] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [searchResults, setSearchResults] = useState([]);
  const [filteredBuses, setFilteredBuses] = useState([]);

  const [filterStatus, setFilterStatus] = useState('all'); // 'all' | 'active' | 'inactive'
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const containerVariants = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { duration: 0.5 } } };
  const itemVariants = { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0, transition: { duration: 0.3 } } };

  // Fetch all buses (active + inactive)
  useEffect(() => {
    const fetchBuses = async () => {
      setIsLoading(true);
      setError('');
      try {
        const response = await axios.get(`${SERVER}/api/v1/buses`, { withCredentials: true });
        if (response.data.statusCode === 200) {
          const all = response.data.data || [];
          setBuses(all);
          setSearchResults(all);
        } else {
          setError('Failed to fetch buses');
        }
      } catch (err) {
        console.error('Fetch Buses Error:', err.response?.data || err.message);
        setError('Error fetching buses. Please try again later.');
      } finally {
        setIsLoading(false);
      }
    };
    fetchBuses();
  }, []);

  // Fetch routes (to get populated stop names for accurate suggestions)
  useEffect(() => {
    const fetchRoutes = async () => {
      try {
        const res = await axios.get(`${SERVER}/api/v1/routes`, { withCredentials: true });
        if (res.data?.statusCode === 200) {
          setRoutes(res.data.data || []);
        }
      } catch (err) {
        // Non-fatal; fall back to bus-provided route strings if route fetch fails
        console.warn('Fetch Routes Warning:', err.response?.data || err.message);
      }
    };
    fetchRoutes();
  }, []);

  // Build routeId -> [stopName] map from populated routes
  const routeStopsById = useMemo(() => {
    const map = new Map();
    for (const r of routes || []) {
      const id = r?._id || r?.id;
      if (!id) continue;
      const stops = Array.isArray(r?.stops)
        ? r.stops.map((s) => s?.stop?.name).filter(Boolean)
        : [];
      map.set(id, stops);
    }
    return map;
  }, [routes]);

  // Prefer route-populated stops when available
  const getBusStops = (bus) => {
    const rid = bus?.routeId;
    const fromRoute = rid ? routeStopsById.get(rid) : null;
    if (fromRoute && fromRoute.length) return fromRoute;
    return extractStops(bus);
  };

  // Build unique stops list from all routes
  const allStops = useMemo(() => {
    const map = new Map(); // key: normalized, value: original case
    for (const b of buses) {
      for (const s of getBusStops(b)) {
        const key = normalizeStop(s);
        if (key && !map.has(key)) map.set(key, s.trim());
      }
    }
    return Array.from(map.values()).sort((a, b) => a.localeCompare(b));
  }, [buses, routeStopsById]);

  const isValidStop = (val) => allStops.some((s) => normalizeStop(s) === normalizeStop(val));

  // Suggestions
  const buildSuggestions = (query) => {
    const q = normalizeStop(query);
    if (!q) return [];
    const enriched = allStops.map((s) => {
      const k = normalizeStop(s);
      const kTokens = tokenize(k);
      const qTokens = tokenize(q);
      const starts = k.startsWith(q) || kTokens.some(t => t.startsWith(qTokens[0] || ''));
      // distance score: best token distance vs first q token
      const firstQ = qTokens[0] || '';
      const bestDist = Math.min(...kTokens.map(t => levenshtein(t, firstQ)), 10);
      return { s, k, starts, bestDist, ok: fuzzyMatch(s, query) };
    });
    const ranked = enriched
      .filter(x => x.ok)
      .sort((a, b) => {
        // prioritize startsWith, then lower distance, then alpha
        if (a.starts !== b.starts) return a.starts ? -1 : 1;
        if (a.bestDist !== b.bestDist) return a.bestDist - b.bestDist;
        return a.s.localeCompare(b.s);
      })
      .slice(0, 12)
      .map(x => x.s);
    return ranked;
  };

  const sourceSuggestions = useMemo(() => buildSuggestions(source), [allStops, source]);
  const destSuggestions = useMemo(() => buildSuggestions(destination), [allStops, destination]);

  // Apply status filter to current search results
  useEffect(() => {
    const applyStatus = (arr) => {
      if (filterStatus === 'active') return arr.filter((b) => b.rideActive);
      if (filterStatus === 'inactive') return arr.filter((b) => !b.rideActive);
      return arr;
    };
    setFilteredBuses(applyStatus(searchResults));
  }, [searchResults, filterStatus]);

  const coversSegment = (bus, src, dst) => {
    const stops = getBusStops(bus).map(normalizeStop);
    const iSrc = stops.indexOf(normalizeStop(src));
    const iDst = stops.indexOf(normalizeStop(dst));
    return iSrc > -1 && iDst > -1 && iSrc < iDst;
  };

  const handleSearch = (e) => {
    e?.preventDefault?.();
    if (!source || !destination) {
      setError('Please select both source and destination.');
      return;
    }
    if (!isValidStop(source) || !isValidStop(destination)) {
      setError('Please choose stops from the suggestions.');
      return;
    }
    if (normalizeStop(source) === normalizeStop(destination)) {
      setError('Source and destination must be different.');
      return;
    }
    setError('');
    const results = buses.filter((b) => coversSegment(b, source, destination));
    setSearchResults(results);
    setSourceOpen(false);
    setDestOpen(false);
  };

  const handleViewOnMap = (busId) => {
    navigate(`/bus-on-map?busId=${busId}`);
  };

  const handleViewAllOnMap = () => {
    navigate('/bus-on-map');
  };

  const resetSearch = () => {
    setSource('');
    setDestination('');
    setSearchResults(buses);
    setError('');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 via-orange-50 to-white text-black relative pt-20 pb-12">
      <motion.div className="container mx-auto px-4" variants={containerVariants} initial="hidden" animate="visible">
        {/* Search Section */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-red-500 to-orange-500 bg-clip-text text-transparent mb-6">
            Bus Tracking
          </h1>

          <form onSubmit={handleSearch} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Source */}
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <MapPin className="h-5 w-5 text-gray-400" />
              </div>
              <input
                type="text"
                value={source}
                onChange={(e) => setSource(e.target.value)}
                onFocus={() => setSourceOpen(true)}
                onBlur={() => setTimeout(() => setSourceOpen(false), 150)}
                placeholder="Select Source stop"
                className={`w-full pl-10 pr-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-red-400 ${
                  source && !isValidStop(source) ? 'border-red-400' : 'border-gray-300'
                }`}
                autoComplete="off"
              />
              {sourceOpen && source.trim().length > 0 && sourceSuggestions.length > 0 && (
                <div className="absolute z-50 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-auto">
                  {sourceSuggestions.map((s) => (
                    <button
                      key={s}
                      type="button"
                      className="w-full text-left px-3 py-2 hover:bg-red-50"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        setSource(s);
                        setSourceOpen(false);
                      }}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Destination */}
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <MapPin className="h-5 w-5 text-gray-400" />
              </div>
              <input
                type="text"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                onFocus={() => setDestOpen(true)}
                onBlur={() => setTimeout(() => setDestOpen(false), 150)}
                placeholder="Select Destination stop"
                className={`w-full pl-10 pr-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-400 ${
                  destination && !isValidStop(destination) ? 'border-red-400' : 'border-gray-300'
                }`}
                autoComplete="off"
              />
              {destOpen && destination.trim().length > 0 && destSuggestions.length > 0 && (
                <div className="absolute z-50 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-auto">
                  {destSuggestions.map((s) => (
                    <button
                      key={s}
                      type="button"
                      className="w-full text-left px-3 py-2 hover:bg-orange-50"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        setDestination(s);
                        setDestOpen(false);
                      }}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="flex gap-3">
              <motion.button
                type="submit"
                className="flex-1 bg-gradient-to-r from-red-600 to-orange-600 text-white font-bold px-4 py-3 sm:py-2 h-11 sm:h-auto rounded-lg text-sm sm:text-base flex items-center justify-center gap-2"
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.98 }}
                disabled={isLoading}
              >
                {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Search className="w-5 h-5" />}
                Search
              </motion.button>
              <button
                type="button"
                className="px-4 py-3 sm:py-2 h-11 sm:h-auto rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 text-sm sm:text-base"
                onClick={resetSearch}
              >
                Clear
              </button>
            </div>
          </form>

          {/* Filter row */}
          <div className="mt-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-gray-600" />
              <div className="inline-flex rounded-lg border border-gray-200 overflow-hidden">
                {[
                  { key: 'all', label: 'All' },
                  { key: 'active', label: 'Active' },
                  { key: 'inactive', label: 'Inactive' },
                ].map(({ key, label }) => (
                  <button
                    key={key}
                    onClick={() => setFilterStatus(key)}
                    className={`px-3 py-1 text-sm ${
                      filterStatus === key
                        ? 'bg-gradient-to-r from-red-500 to-orange-500 text-white'
                        : 'bg-white hover:bg-gray-50 text-gray-700'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <motion.button
              className="w-full sm:w-auto bg-gradient-to-r from-red-500 to-orange-500 text-white py-2 px-6 rounded-lg flex items-center justify-center gap-2"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleViewAllOnMap}
            >
              <MapPin className="w-5 h-5" />
              View All on Map
            </motion.button>
          </div>

          {error && <p className="text-red-500 mt-3">{error}</p>}
        </div>

        {/* Bus List */}
        {isLoading ? (
          <div className="flex justify-center items-center h-64">
            <Loader2 className="w-12 h-12 text-red-500 animate-spin" />
          </div>
        ) : filteredBuses.length === 0 ? (
          <p className="text-gray-600 text-center text-xl">No buses match your selection.</p>
        ) : (
          <motion.div
            className="grid grid-cols-1 gap-5"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
          >
            {filteredBuses.map((bus, index) => {
              const isActive = !!bus.rideActive;
              const busStops = getBusStops(bus);
              const routeText = bus.route || busStops.join(' • ');
              return (
                <motion.div
                  key={bus._id || bus.id || index}
                  className="group overflow-hidden rounded-2xl border border-red-100/60 bg-white/80 backdrop-blur-sm shadow-sm hover:shadow-lg transition-shadow"
                  variants={itemVariants}
                  whileHover={{ y: -2 }}
                >
                  {/* Horizontal Card Layout */}
                  <div className="flex flex-row items-stretch max-w-full">
                    {/* Left Accent with Bus Image */}
                    <div className="relative shrink-0 w-24 sm:w-28 md:w-36 lg:w-40 min-h-[112px] bg-white">
                      <img
                        src="/bus-image.png"
                        alt="Bus"
                        className="absolute inset-0 w-full h-full object-contain p-2 pointer-events-none select-none"
                        loading="lazy"
                      />
                      <div className="absolute top-2 left-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white/95 text-red-600 shadow-sm">
                        <BusIcon className="w-3.5 h-3.5" /> {bus.busNumber || bus.number || '—'}
                      </div>
                      <div className="absolute bottom-2 left-2">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            isActive ? 'bg-green-600 text-white' : 'bg-gray-400 text-white'
                          }`}
                        >
                          {isActive ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                          {isActive ? 'Active' : 'Inactive'}
                        </span>
                      </div>
                    </div>

                    {/* Main Content */}
                    <div className="flex-1 min-w-0 p-4">
                      <div className="flex items-center gap-2 text-gray-800">
                        <h3 className="text-base sm:text-lg font-semibold truncate">{bus.route || bus.busNumber || 'Route'}</h3>
                        <span className="text-xs text-gray-500">•</span>
                        <p className="text-xs sm:text-sm text-gray-600 truncate">{routeText || '—'}</p>
                      </div>
                      <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-[12px] sm:text-[13px] text-gray-700">
                        <div className="inline-flex items-center gap-2">
                          <MapPin className="w-3.5 h-3.5 text-red-500" />
                          <span>Route: {bus.route || 'N/A'}</span>
                        </div>
                        <div className="inline-flex items-center gap-2">
                          <Clock className="w-3.5 h-3.5 text-orange-500" />
                          <span>Timing: {bus.timing || '—'}</span>
                        </div>
                        <div className="inline-flex items-center gap-2">
                          <Users className="w-3.5 h-3.5 text-blue-600" />
                          <span>Capacity: {bus.capacity ?? '—'}</span>
                        </div>
                        {bus.delay !== undefined && bus.delay !== null && (() => {
                          const d = Number(bus.delay) || 0;
                          const isOnTime = d === 0;
                          const isLate = d > 0;
                          const color = isOnTime ? 'text-green-600' : isLate ? 'text-red-600' : 'text-yellow-600';
                          const label = isOnTime ? 'On Time' : isLate ? `+${d} min` : `${d} min`;
                          return (
                            <div className={`inline-flex items-center gap-2 ${color}`}>
                              <AlertCircle className="w-3.5 h-3.5" />
                              <span>Delay: {label}</span>
                            </div>
                          );
                        })()}
                      </div>

                      {/* Stops chips */}
                      {busStops.length > 0 && (
                        <div className="mt-3 flex items-center gap-2 overflow-x-auto scrollbar-thin pb-1">
                          {busStops.map((s, i) => (
                            <span key={i} className="shrink-0 px-2 py-0.5 rounded-full text-[11px] bg-gray-100 border text-gray-700">
                              {s}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Right Action */}
                    <div className="relative shrink-0 w-24 sm:w-28 md:w-36 lg:w-40 p-3 sm:p-4 flex flex-col gap-2 items-stretch justify-center border-l border-red-100/60">
                      <motion.button
                        className={`w-full py-2 rounded-lg font-medium text-sm sm:text-base flex items-center justify-center gap-2 transition ${
                          isActive ? 'bg-gradient-to-r from-red-500 to-orange-500 text-white' : 'bg-gray-200 text-gray-600 cursor-not-allowed'
                        }`}
                        whileHover={isActive ? { scale: 1.02 } : {}}
                        whileTap={isActive ? { scale: 0.98 } : {}}
                        disabled={!isActive}
                        onClick={() => isActive && handleViewOnMap(bus._id || bus.id)}
                        title={isActive ? 'View on map' : 'Only active buses can be viewed on map'}
                      >
                        <MapPin className="w-5 h-5" />
                        Map
                      </motion.button>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        )}
      </motion.div>
    </div>
  );
};

export default BusTrack;