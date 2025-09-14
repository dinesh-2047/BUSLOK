import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { SERVER } from '../../api/api';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';

const AssignBusToRoute = () => {
  const [buses, setBuses] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [conductors, setConductors] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ busId: '', routeId: '', driverId: '', conductorId: '' });

  const loadData = async () => {
    setLoading(true); setError('');
    try {
      const [busRes, routeRes, driverRes, conductorRes] = await Promise.all([
        axios.get(`${SERVER}/api/v1/buses`, { withCredentials:true }),
        axios.get(`${SERVER}/api/v1/routes`, { withCredentials:true }),
        axios.get(`${SERVER}/api/v1/users?role=driver`, { withCredentials:true }),
        axios.get(`${SERVER}/api/v1/users?role=conductor`, { withCredentials:true }),
      ]);
      setBuses(busRes.data.data || []);
      setRoutes(routeRes.data.data || []);
      setDrivers(driverRes.data.data || []);
      setConductors(conductorRes.data.data || []);
    } catch (e) {
      setError('Failed to load data');
    } finally { setLoading(false); }
  };

  useEffect(()=> { loadData(); }, []);

  const handleChange = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const handleAssign = async e => {
    e.preventDefault();
    if (!form.busId || !form.routeId || !form.driverId || !form.conductorId) return;
    setLoading(true); setError('');
    try {
      await axios.post(`${SERVER}/api/v1/buses/${form.busId}/assign`, {
        routeId: form.routeId,
        driverId: form.driverId,
        conductorId: form.conductorId
      }, { withCredentials:true });
      await loadData();
      setForm({ busId:'', routeId:'', driverId:'', conductorId:'' });
    } catch (e) {
      setError(e.response?.data?.message || 'Assign failed');
    } finally { setLoading(false); }
  };

  const currentAssignments = buses.filter(b => b.route && b.route !== '').map(b => ({
    busId: b._id,
    busNumber: b.busNumber,
    route: b.route,
    driverName: b.driverName,
    conductorName: b.conductorName
  }));

  const handleUnassign = async (busId) => {
    setLoading(true); setError('');
    try {
      await axios.post(`${SERVER}/api/v1/buses/${busId}/unassign`, {}, { withCredentials:true });
      await loadData();
    } catch (e) { setError(e.response?.data?.message || 'Unassign failed'); }
    finally { setLoading(false); }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-blue-50 text-black flex flex-col">
      <Navbar />
      <main className="flex-1 w-full flex justify-center items-start py-6 px-1 sm:px-2 md:px-0 mt-16">
        <div className="w-full max-w-3xl px-1 sm:px-4">
            <h2 className="text-3xl sm:text-4xl font-bold mb-6 sm:mb-8 bg-gradient-to-r from-red-500 to-orange-500 bg-clip-text text-transparent text-center">Assign Bus to Route</h2>
          <form className="bg-white/80 rounded-2xl shadow-lg border border-blue-100/20 p-4 sm:p-6 flex flex-col gap-4 mb-10" onSubmit={handleAssign}>
            <div className="flex flex-col sm:flex-row gap-4">
              <select name="busId" value={form.busId} onChange={handleChange} className="border rounded px-2 py-1 w-full" required>
                <option value="">Select Bus</option>
                {buses.map(bus => <option key={bus._id} value={bus._id}>{bus.busNumber}</option>)}
              </select>
              <select name="routeId" value={form.routeId} onChange={handleChange} className="border rounded px-2 py-1 w-full" required>
                <option value="">Select Route</option>
                {routes.map(route => <option key={route._id} value={route._id}>{route.name}</option>)}
              </select>
            </div>
            <div className="flex flex-col sm:flex-row gap-4">
              <select name="driverId" value={form.driverId} onChange={handleChange} className="border rounded px-2 py-1 w-full" required>
                <option value="">Select Driver</option>
                {drivers.map(driver => <option key={driver._id} value={driver._id}>{driver.fullName}</option>)}
              </select>
              <select name="conductorId" value={form.conductorId} onChange={handleChange} className="border rounded px-2 py-1 w-full" required>
                <option value="">Select Conductor</option>
                {conductors.map(conductor => <option key={conductor._id} value={conductor._id}>{conductor.fullName}</option>)}
              </select>
            </div>
            {error && <div className="text-red-600 text-sm">{error}</div>}
            <button type="submit" className="bg-gradient-to-r from-orange-500 to-yellow-400 text-white px-4 py-2 rounded font-bold shadow hover:scale-105 transition-transform" disabled={loading}>{loading ? 'Assigning...' : 'Assign'}</button>
          </form>
            <h3 className="text-lg sm:text-2xl font-semibold mb-2 sm:mb-4 text-blue-700">Current Assignments</h3>
          <div className="overflow-x-auto bg-white/80 rounded-2xl shadow border border-blue-100/20">
            <table className="min-w-full divide-y divide-blue-100">
              <thead className="bg-blue-50">
                <tr>
                  <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600">Bus</th>
                  <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600">Route</th>
                  <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600">Driver</th>
                  <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600">Conductor</th>
                  <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600">Action</th>
                </tr>
              </thead>
              <tbody>
                {currentAssignments.length === 0 && (
                  <tr><td colSpan={5} className="px-4 py-4 text-center text-sm text-gray-500">No current assignments</td></tr>
                )}
                {currentAssignments.map(a => (
                  <tr key={a.busId} className="hover:bg-blue-50 transition-colors">
                    <td className="px-4 py-2">{a.busNumber}</td>
                    <td className="px-4 py-2">{a.route}</td>
                    <td className="px-4 py-2">{a.driverName || '-'}</td>
                    <td className="px-4 py-2">{a.conductorName || '-'}</td>
                    <td className="px-4 py-2">
                      <button onClick={()=>handleUnassign(a.busId)} className="text-xs bg-red-500 text-white px-2 py-1 rounded" disabled={loading}>Unassign</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default AssignBusToRoute;
