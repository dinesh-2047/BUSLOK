
import './App.css';
import Footer from './components/Footer';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import Login from './pages/Login';
import Signup from './pages/Signup';
import Profile from './pages/Profile';
import LostAndFound from './pages/LostAndFound';
import RegisterComplaint from './pages/RegisterComplaint';
import Bustrack from './pages/Bustrack';
import RoadAlerts from './pages/RoadAlerts';
import CreateRoadAlert from './pages/CreateRoadAlert';
import Complaints from './pages/Complaints'
import About from './pages/About';
import BusOnMap from './pages/BusOnMap';
import Leaderboard from './pages/Leaderboard';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import UserDashboard from './pages/dashboard/UserDashboard';
import AuthorityDashboard from './pages/dashboard/AuthorityDashboard';
import ConductorDashboard from './pages/dashboard/ConductorDashboard';
import DriverDashboard from './pages/dashboard/DriverDashboard';
import ManageEntities from './pages/dashboard/ManageEntities';
import AssignBusRoute from './pages/dashboard/AssignBusToRoute';
import CreateRoute from './pages/dashboard/CreateRoute';
import EditRoute from './pages/dashboard/EditRoute';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import './styles/buslok-toast.css';
import './styles/cursor-pointer.css';

function App() {
  return (
    <Router>
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
  <Route path="/dashboard/user" element={<UserDashboard />} />
  <Route path="/dashboard/authority" element={<AuthorityDashboard />} />
  <Route path="/dashboard/manage" element={<ManageEntities />} />
  <Route path="/dashboard/conductor" element={<ConductorDashboard />} />
  <Route path="/dashboard/driver" element={<DriverDashboard />} />
  <Route path="/dashboard/assign-bus-route" element={<AssignBusRoute />} />
  <Route path="/dashboard/routes/new" element={<CreateRoute />} />
  <Route path="/dashboard/routes/:id/edit" element={<EditRoute />} />

        <Route path="/profile" element={<Profile />} />
        <Route path="/about" element={<About />} />
        <Route path="/lost-found" element={<LostAndFound />} />
        <Route path="/register-complaint" element={<RegisterComplaint />} />
        <Route path="/bus-tracking" element={<Bustrack />} />
        <Route path="/road-alerts" element={<RoadAlerts />} />
  <Route path="/road-alerts/create" element={<CreateRoadAlert />} />
        <Route path="/complaints" element={<Complaints />} />
        <Route path="/bus-on-map" element={<BusOnMap />} />
  <Route path="/complaints/edit/:id" element={<RegisterComplaint />} />
  <Route path="/leaderboard" element={<Leaderboard />} />
  {/* Add more routes here, e.g. <Route path="/about" element={<About />} /> */}
      </Routes>
      <Footer />
      <ToastContainer
        position="top-right"
        autoClose={2000}
        hideProgressBar={false}
        newestOnTop
        closeOnClick
        pauseOnFocusLoss
        draggable
        pauseOnHover
        className="toast-buslok"
        toastClassName="toast-buslok"
      />
    </Router>
  );
}

export default App;
