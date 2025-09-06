import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import { 
  Bus, 
  MapPin, 
  AlertTriangle, 
  BarChart3, 
  Bell, 
  Globe, 
  Users, 
  Clock, 
  Earth,
  Rocket,
  ArrowRight,
  Download,
  Play,
  Sparkles,
  Zap 
} from 'lucide-react';

// Assume bus image is available; use the shared red bus cartoon
import busImage from '/bus-image.png'; // Placeholder for the shared red bus image
import BusLokLogo from '/buslok-logo.png';

const Home = () => {
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const [activeFeature, setActiveFeature] = useState(0);

  useEffect(() => {
    const handleMouseMove = (e) => {
      setMousePosition({ x: e.clientX, y: e.clientY });
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveFeature((prev) => (prev + 1) % 6);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  const features = [
    {
      icon: Bus,
      title: "Real-Time Bus Tracking",
      description: "Monitor bus locations, ETA, bus number, driver and conductor details instantly.",
      color: "from-green-500 to-lime-600",
      delay: 0, 
      link : "/bus-tracking",
      linkTitle: "Track Your Bus",
    },
    {
      icon: AlertTriangle,
      title: "Emergency Alerts",
      description: "Instant notifications for breakdowns, accidents, or roadblocks.",
      color: "from-red-500 to-orange-600",
      delay: 0.2
    },
    {
      icon: MapPin,
      title: "Road Condition Monitoring",
      description: "Live updates on road works, blocks, and alternative routes.",
      color: "from-blue-500 to-cyan-600",
      delay: 0.4,
      link : "road-alerts",
      linkTitle : "Check Road Alerts"

    },
    {
      icon: Bell,
      title: "Lost Item Reporting",
      description: "Quick system to report and track lost belongings on buses.",
      color: "from-purple-500 to-violet-600",
      delay: 0.6,
      link: "/lost-found",
      linkTitle : "View More"
    },
    {
      icon: Users,
      title: "Complaint Portal",
      description: "Report bad behavior or issues with easy resolution tracking.",
      color: "from-yellow-500 to-amber-600",
      delay: 0.8,
      link: "/register-complaint",
      linkTitle : "Check Complaints"
    },
    {
      icon: Globe,
      title: "Multi-Region Support",
      description: "Coverage across Punjab with localized alerts and tracking.",
      color: "from-emerald-500 to-teal-600",
      delay: 1.0
    }
  ];

  const stats = [
    { value: 500, display: "500+", label: "Active Buses", icon: Bus },
    { value: 100, display: "100K+", label: "Users", icon: Users },
    { value: 1, display: "<1s", label: "Alert Time", icon: Zap },
    { value: 24, display: "24/7", label: "Support", icon: Earth }
  ];

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const slideUpVariants = {
    hidden: { opacity: 0, y: 40 },
    visible: { 
      opacity: 1, 
      y: 0,
      transition: { duration: 0.8, ease: "easeOut" }
    }
  };

  const floatVariants = {
    initial: { y: 0, rotate: 0 },
    animate: { 
      y: [-20, 0, -20], 
      rotate: [0, 5, 0],
      transition: {
        duration: 6,
        repeat: Infinity,
        ease: "easeInOut"
      }
    }
  };

  const pulseGlowVariants = {
    initial: { boxShadow: "0 0 30px rgba(239, 68, 68, 0.5)" },
    animate: {
      boxShadow: [
        "0 0 30px rgba(239, 68, 68, 0.5)",
        "0 0 50px rgba(239, 68, 68, 0.8)",
        "0 0 30px rgba(239, 68, 68, 0.5)"
      ],
      transition: {
        duration: 3,
        repeat: Infinity,
        ease: "easeInOut"
      }
    }
  };

  const busMoveVariants = {
    initial: { x: "-100vw", opacity: 0 },
    animate: {
      x: "100vw",
      opacity: [0, 1, 1, 0],
      transition: {
        duration: 15,
        repeat: Infinity,
        ease: "linear",
        times: [0, 0.1, 0.9, 1]
      }
    }
  };

  const logoVariants = {
    initial: { scale: 1 },
    animate: {
      scale: [1, 1.02, 1],
      textShadow: [
        "0 0 20px rgba(239, 68, 68, 0.5)",
        "0 0 30px rgba(239, 68, 68, 0.8)",
        "0 0 20px rgba(239, 68, 68, 0.5)"
      ],
      transition: {
        duration: 4,
        repeat: Infinity,
        ease: "easeInOut"
      }
    }
  };

  const busImageVariants = {
    initial: { x: -100, opacity: 0 },
    animate: {
      x: 0,
      opacity: 1,
      transition: { duration: 1, ease: "easeOut" }
    },
    hover: { scale: 1.05 }
  };

  return (
  <div className="min-h-screen bg-gradient-to-br from-red-50 via-orange-50 to-white text-black relative overflow-hidden mt-4">
      {/* Background Effects */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <motion.div 
          className="absolute inset-0 bg-[linear-gradient(rgba(239,68,68,0.1)_1px,transparent_1px),linear-gradient(90deg,rgba(239,68,68,0.1)_1px,transparent_1px)] bg-[size:50px_50px] [mask-image:radial-gradient(ellipse_at_center,white,transparent)]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 2 }}
        />
        
        {Array.from({ length: 8 }).map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-32 h-32 bg-gradient-to-r from-red-500/20 to-orange-600/20 rounded-full blur-xl"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
            }}
            variants={floatVariants}
            initial="initial"
            animate="animate"
            transition={{
              delay: i * 2,
              duration: 8 + i * 2,
              repeat: Infinity
            }}
          />
        ))}

        {Array.from({ length: 5 }).map((_, i) => (
          <motion.div
            key={i}
            className="absolute text-red-400/20 text-xs font-mono"
            style={{ left: `${20 + i * 15}%` }}
            variants={busMoveVariants}
            initial="initial"
            animate="animate"
            transition={{ delay: i * 3, repeat: Infinity }}
          >
            {['Bus #PB123', 'Route: Chandigarh-Ludhiana', 'ETA: 30min', 'Alert: Clear', 'Track Now'][i]}
          </motion.div>
        ))}

        <motion.div
          className="fixed w-96 h-96 pointer-events-none z-0 opacity-10"
          style={{
            left: mousePosition.x - 192,
            top: mousePosition.y - 192,
            background: 'radial-gradient(circle, rgba(239, 68, 68, 0.6) 0%, transparent 70%)'
          }}
          animate={{
            x: mousePosition.x - 192,
            y: mousePosition.y - 192
          }}
          transition={{ type: "spring", damping: 30, stiffness: 200 }}
        />
      </div>

      <motion.div 
        className="container mx-auto px-4 pt-24 pb-12 relative z-10"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {/* Hero Section with Red Bus Image and Animation */}
        <div className="text-center mb-32 flex flex-col md:flex-row items-center justify-between">
          {/* Left column: logo, text, buttons */}
          <motion.div className="mb-6 md:mb-0 md:w-1/2 flex flex-col items-center w-full" variants={slideUpVariants}>
            <motion.img 
              src={BusLokLogo}
              alt="BusLok"
              className="mx-auto h-20 w-auto mb-3 filter drop-shadow-2xl md:h-32 md:mb-6"
              variants={logoVariants}
              initial="initial"
              animate="animate"
            />
            {/* Bus image: show below logo on mobile only */}
            <motion.div 
              className="w-full md:hidden"
              variants={busImageVariants}
              initial="initial"
              animate="animate"
              whileHover="hover"
            >
              <img 
                src={busImage} 
                alt="Red Bus"
                className="w-52 h-auto max-w-xs mx-auto mb-2 sm:w-64 sm:mb-3 md:w-full md:max-w-md md:mb-6"
              />
            </motion.div>
            <p className="text-lg md:text-3xl lg:text-4xl mb-2 md:mb-3 font-light">
              Safe Journeys Through <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-500 to-orange-600 font-bold">Punjab</span>
            </p>
            <p className="text-xs sm:text-sm text-gray-600 mb-4 sm:mb-6 max-w-xs sm:max-w-md mx-auto leading-relaxed md:text-base md:max-w-2xl md:mb-8 lg:text-lg lg:max-w-4xl lg:mb-12">
              Track buses in real-time, get instant alerts for road issues, report problems, and ensure safe travel in Punjab.
            </p>
            <motion.div 
              className="flex flex-col sm:flex-row justify-center gap-3 sm:gap-4 mb-6 sm:mb-10 md:gap-6 md:mb-16 lg:mb-20"
              variants={slideUpVariants}
            >
              <Link to="/bus-tracking">
                <motion.button 
                  className="group relative bg-gradient-to-r from-red-600 to-orange-600 text-white font-bold py-2 px-5 rounded-lg text-sm sm:py-3 sm:px-6 sm:rounded-xl sm:text-base md:py-5 md:px-10 md:rounded-2xl md:text-xl"
                  variants={pulseGlowVariants}
                  initial="initial"
                  animate="animate"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <span className="relative z-10 flex items-center gap-2 md:gap-3">
                    <Rocket className="w-4 h-4 md:w-5 md:h-5" />
                    Start Tracking
                    <motion.div
                      whileHover={{ x: 4 }}
                      transition={{ type: "spring", stiffness: 400 }}
                    >
                      <ArrowRight className="w-4 h-4 md:w-5 md:h-5" />
                    </motion.div>
                  </span>
                </motion.button>
              </Link>
              <Link to="/bus-on-map">
                <motion.button 
                  className="group bg-transparent border-2 border-red-500/50 text-red-600 hover:text-black font-bold py-2 px-5 rounded-lg text-sm backdrop-blur-sm sm:py-3 sm:px-6 sm:rounded-xl sm:text-base md:py-5 md:px-10 md:rounded-2xl md:text-xl"
                  whileHover={{ 
                    scale: 1.05, 
                    backgroundColor: "rgba(239, 68, 68, 0.1)",
                    borderColor: "rgba(239, 68, 68, 0.8)"
                  }}
                  whileTap={{ scale: 0.95 }}
                >
                  <span className="flex items-center gap-2 md:gap-3">
                    <MapPin className="w-4 h-4 md:w-5 md:h-5" />
                    View Live Map
                    <motion.div
                      whileHover={{ rotate: 90 }}
                      transition={{ type: "spring", stiffness: 400 }}
                    >
                      <Download className="w-4 h-4 md:w-5 md:h-5" />
                    </motion.div>
                  </span>
                </motion.button>
              </Link>
            </motion.div>
          </motion.div>
          {/* Right column: bus image for desktop only */}
          <motion.div 
            className="hidden md:flex md:w-1/2 items-center justify-center"
            variants={busImageVariants}
            initial="initial"
            animate="animate"
            whileHover="hover"
          >
            <img 
              src={busImage} 
              alt="Red Bus"
              className="w-80 h-auto max-w-md mx-auto lg:w-full"
            />
          </motion.div>
        </div>

        {/* Stats Section */}
        <motion.div 
    className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6 max-w-5xl mx-auto mb-16 md:mb-24 lg:mb-32"
          variants={slideUpVariants}
        >
          {stats.map((stat, index) => (
            <motion.div 
              key={index} 
              className="p-6 bg-white/30 backdrop-blur-xl rounded-2xl border border-red-100/10"
              whileHover={{ 
                scale: 1.05,
                borderColor: "rgba(239, 68, 68, 0.5)"
              }}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <motion.div 
                className="text-3xl mb-2"
                animate={{ 
                  rotate: [0, 5, -5, 0],
                  scale: [1, 1.1, 1]
                }}
                transition={{ 
                  duration: 3,
                  repeat: Infinity,
                  delay: index * 0.5
                }}
              >
                <stat.icon className="w-8 h-8 text-red-500 mx-auto" />
              </motion.div>
              <motion.div 
                className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-red-500 to-orange-600 mb-1"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.5 + index * 0.1, type: "spring" }}
              >
                {stat.display}
              </motion.div>
              <div className="text-sm text-gray-600">{stat.label}</div>
            </motion.div>
          ))}
        </motion.div>

        {/* Features Section */}
  <div className="mb-16 md:mb-24 lg:mb-32">
          <motion.div 
            className="text-center mb-16"
            variants={slideUpVariants}
          >
            <h2 className="text-5xl font-bold mb-4 bg-gradient-to-r from-red-500 to-orange-600 bg-clip-text text-transparent">
              Key Features
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Advanced tools for safe and efficient bus travel in Punjab
            </p>
          </motion.div>
          
          <motion.div 
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
          >
            {features.map((feature, index) => (
              <motion.div
                key={index}
                className={`group p-8 bg-white/40 backdrop-blur-xl rounded-2xl border transition-colors duration-700 ${
                  activeFeature === index 
                    ? 'border-red-400/80 bg-red-900/20' 
                    : 'border-red-100/10'
                }`}
                variants={slideUpVariants}
                whileHover={{ 
                  scale: 1.05,
                  borderColor: "rgba(239, 68, 68, 0.4)"
                }}
                animate={activeFeature === index ? {
                  boxShadow: "0 0 40px rgba(239, 68, 68, 0.2)"
                } : {}}
              >
                <motion.div 
                  className={`p-4 rounded-xl bg-gradient-to-br ${feature.color} w-fit text-white`}
                  whileHover={{ scale: 1.1, rotate: 5 }}
                  transition={{ type: "spring", stiffness: 300 }}
                >
                  <feature.icon className="w-10 h-10" />
                </motion.div>
                
                <motion.h3 
                  className="text-2xl font-bold mb-4 text-black group-hover:text-red-600 transition-colors"
                  initial={{ x: -20, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: feature.delay }}
                >
                  {feature.title}
                </motion.h3>
                
                <motion.p 
                  className="text-gray-600 leading-relaxed group-hover:text-gray-800 transition-colors"
                  initial={{ x: -20, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: feature.delay + 0.1 }}
                >
                  {feature.description}
                </motion.p>

                <motion.div 
                  className="mt-6 flex items-center text-red-600 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                  whileHover={{ x: 5 }}
                >
                  {feature.link ? (
                    <Link 
                      to={feature.link}
                      className="text-sm font-semibold hover:underline flex items-center gap-2"
                    >
                      {feature.linkTitle}
                      <motion.div
                        animate={{ x: [0, 4, 0] }}
                        transition={{ duration: 2, repeat: Infinity }}
                      >
                        <ArrowRight className="w-4 h-4" />
                      </motion.div>
                    </Link>
                  ) : (
                    <>
                      <span className="text-sm font-semibold">Learn More</span>
                      <motion.div
                        animate={{ x: [0, 4, 0] }}
                        transition={{ duration: 2, repeat: Infinity }}
                      >
                        <ArrowRight className="w-4 h-4 ml-2" />
                      </motion.div>
                    </>
                  )}
                </motion.div>
              </motion.div>
            ))}
          </motion.div>
        </div>

        {/* Tracking Preview Section */}
        <motion.div 
          className="mb-16 md:mb-24 lg:mb-32 text-center"
          variants={slideUpVariants}
        >
          <h2 className="text-5xl font-bold mb-8 bg-gradient-to-r from-red-500 to-orange-600 bg-clip-text text-transparent">
            Live Tracking Preview
          </h2>
          <motion.div 
            className="max-w-6xl mx-auto bg-white/60 backdrop-blur-xl rounded-3xl p-8 border border-red-100/10"
            whileHover={{ scale: 1.02 }}
            transition={{ type: "spring", stiffness: 300 }}
          >
            <motion.div 
              className="bg-gray-100/80 rounded-2xl p-6 font-mono text-left"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
            >
              <div className="flex items-center gap-2 mb-4">
                <motion.div 
                  className="w-3 h-3 bg-red-500 rounded-full"
                  animate={{ opacity: [1, 0.5, 1] }}
                  transition={{ duration: 2, repeat: Infinity }}
                />
                <motion.div 
                  className="w-3 h-3 bg-yellow-500 rounded-full"
                  animate={{ opacity: [1, 0.5, 1] }}
                  transition={{ duration: 2, repeat: Infinity, delay: 0.3 }}
                />
                <motion.div 
                  className="w-3 h-3 bg-green-500 rounded-full"
                  animate={{ opacity: [1, 0.5, 1] }}
                  transition={{ duration: 2, repeat: Infinity, delay: 0.6 }}
                />
                <span className="ml-4 text-gray-500 text-sm">BusLok Tracker v1.0</span>
              </div>
              <motion.div 
                className="space-y-2 text-sm"
                variants={containerVariants}
                initial="hidden"
                animate="visible"
              >
                {[
                  { text: "⚡ Connecting to server...", color: "text-green-600", icon: Zap },
                  { text: "✅ Bus PB-123 located", color: "text-blue-600" },
                  { text: "✅ Driver: Raj Kumar, Conductor: Anil Sharma", color: "text-blue-600" },
                  { text: "🎯 Route: Chandigarh - Ludhiana, ETA: 45min", color: "text-cyan-600", icon: MapPin },
                  { text: "🔥 Road clear, no alerts", color: "text-emerald-600", icon: Sparkles }
                ].map((line, index) => (
                  <motion.div 
                    key={index}
                    className={`${line.color} flex items-center gap-2`}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.5 }}
                  >
                    {line.icon && <line.icon className="w-4 h-4" />}
                    <span>{line.text.replace(/^[⚡✅🎯🔥]\s/, '')}</span>
                  </motion.div>
                ))}
              </motion.div>
            </motion.div>
          </motion.div>
        </motion.div>

        {/* Final CTA */}
        <motion.div 
          className="text-center"
          variants={slideUpVariants}
        >
          <motion.div 
            className="inline-block p-12 bg-gradient-to-r from-red-900/60 to-orange-900/60 rounded-3xl backdrop-blur-xl border border-red-100/20 max-w-4xl"
            whileHover={{ 
              scale: 1.02,
              boxShadow: "0 0 50px rgba(239, 68, 68, 0.3)"
            }}
          >
            <h2 className="text-4xl font-bold mb-6 bg-gradient-to-r from-white to-gray-300 bg-clip-text text-transparent">
              Ready for Safe Travel?
            </h2>
            <p className="text-xl text-gray-300 mb-8 max-w-2xl mx-auto">
              Join thousands of travelers using BusLok for reliable bus tracking and safety in Punjab.
            </p>
            <div className="flex flex-col sm:flex-row gap-6 justify-center">
              <motion.button 
                className="bg-gradient-to-r from-red-500 to-orange-500 text-white font-bold py-4 px-10 rounded-2xl text-lg shadow-2xl flex items-center gap-3"
                whileHover={{ 
                  scale: 1.05,
                  backgroundImage: "linear-gradient(to right, #ef4444, #f97316)"
                }}
                whileTap={{ scale: 0.95 }}
              >
                <Zap className="w-5 h-5" />
                Start Now
              </motion.button>
              <motion.button 
                className="border-2 border-red-400 text-red-600 font-bold py-4 px-10 rounded-2xl text-lg backdrop-blur-sm flex items-center gap-3"
                whileHover={{ 
                  scale: 1.05,
                  backgroundColor: "rgba(239, 68, 68, 0.2)"
                }}
                whileTap={{ scale: 0.95 }}
              >
                <Play className="w-5 h-5" />
                Watch Demo
              </motion.button>
            </div>
          </motion.div>
        </motion.div>
      </motion.div>
    </div>
  );
};

export default Home;