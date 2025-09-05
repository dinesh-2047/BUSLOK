import React from 'react';
import { motion } from 'framer-motion';
import { Bus, Users, Zap, Globe, AlertTriangle, Lightbulb, CheckCircle, DollarSign, MapPin, MessageCircle, Camera, Phone, Clock, Settings, Mountain } from 'lucide-react';
import BusLokLogo from '/buslok-logo.png';
import busImage from '/bus-image.png';

const About = () => {
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { 
      opacity: 1,
      transition: { staggerChildren: 0.2, duration: 0.8 }
    }
  };

  const sectionVariants = {
    hidden: { opacity: 0, y: 50 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.6 } }
  };

  const cardVariants = {
    hidden: { opacity: 0, scale: 0.95 },
    visible: { opacity: 1, scale: 1, transition: { duration: 0.5 } },
    hover: { scale: 1.05, boxShadow: '0 10px 20px rgba(239, 68, 68, 0.3)' }
  };

  const zigZagVariants = {
    hidden: { opacity: 0, x: -100 },
    visible: { opacity: 1, x: 0, transition: { duration: 0.8 } },
    hover: { x: 10 }
  };

  const reverseZigZagVariants = {
    hidden: { opacity: 0, x: 100 },
    visible: { opacity: 1, x: 0, transition: { duration: 0.8 } },
    hover: { x: -10 }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 via-orange-50 to-white text-black relative overflow-hidden pt-20 pb-12">
      <motion.div 
        className="container mx-auto px-4 relative z-10"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {/* Hero Section */}
        <motion.div 
          className="text-center mb-16 relative"
          variants={sectionVariants}
        >
          <motion.img 
            src={BusLokLogo} 
            alt="BusLok Logo"
            className="mx-auto w-64 h-auto mb-6 rounded-lg shadow-lg"
            variants={zigZagVariants}
            whileHover="hover"
          />
          <h1 className="text-4xl md:text-5xl font-bold mb-4 bg-gradient-to-r from-red-500 to-orange-500 bg-clip-text text-transparent">
            About BusLok
          </h1>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            BusLok is your ultimate companion for navigating public transport with ease, designed by the ITERATORS team for Smart India Hackathon 2025.
          </p>
        </motion.div>

        {/* Features Section with Zig-Zag */}
        <motion.div 
          className="mb-12 space-y-12"
          variants={sectionVariants}
        >
          <motion.div className="flex flex-col md:flex-row items-center gap-8" variants={zigZagVariants}>
            <div className="md:w-1/2">
              <h3 className="text-2xl font-semibold mb-2 text-red-600 flex items-center gap-2"><MapPin className="w-6 h-6" /> Real-Time Bus Tracking</h3>
              <p className="text-gray-600">Follow your bus live with accurate location and ETA updates on an interactive map.</p>
            </div>
            <motion.img 
              src={busImage} 
              alt="BusLok Tracking"
              className="md:w-1/2 h-80  rounded-lg shadow-md bg-cover"
              whileHover={{ rotate: 5 }}
            />
          </motion.div>

          <motion.div className="flex flex-col md:flex-row-reverse items-center gap-8" variants={reverseZigZagVariants}>
            <div className="md:w-1/2">
              <h3 className="text-2xl font-semibold mb-2 text-red-600 flex items-center gap-2"><AlertTriangle className="w-6 h-6" /> Instant Road Alerts</h3>
              <p className="text-gray-600">Stay informed with real-time notifications about traffic, roadblocks, and diversions.</p>
            </div>
            <motion.div 
              className="md:w-1/2 h-48 bg-red-100 rounded-lg flex items-center justify-center"
              whileHover={{ scale: 1.02 }}
            >
              <AlertTriangle className="w-20 h-20 text-red-500 opacity-20" />
            </motion.div>
          </motion.div>

          <motion.div className="flex flex-col md:flex-row items-center gap-8" variants={zigZagVariants}>
            <div className="md:w-1/2">
              <h3 className="text-2xl font-semibold mb-2 text-red-600 flex items-center gap-2"><Users className="w-6 h-6" /> Passenger Capacity Insights</h3>
              <p className="text-gray-600">View live occupancy to avoid crowded buses and plan your trip smartly.</p>
            </div>
            <motion.div 
              className="md:w-1/2 h-48 bg-orange-100 rounded-lg flex items-center justify-center"
              whileHover={{ scale: 1.02 }}
            >
              <Users className="w-20 h-20 text-orange-500 opacity-20" />
            </motion.div>
          </motion.div>

          <motion.div className="flex flex-col md:flex-row-reverse items-center gap-8" variants={reverseZigZagVariants}>
            <div className="md:w-1/2">
              <h3 className="text-2xl font-semibold mb-2 text-red-600 flex items-center gap-2"><MessageCircle className="w-6 h-6" /> Complaint & Feedback System</h3>
              <p className="text-gray-600">Report issues like lost items or bad behavior and track resolutions with ease.</p>
            </div>
            <motion.div 
              className="md:w-1/2 h-48 bg-red-100 rounded-lg flex items-center justify-center"
              whileHover={{ scale: 1.02 }}
            >
              <MessageCircle className="w-20 h-20 text-red-500 opacity-20" />
            </motion.div>
          </motion.div>

          <motion.div className="flex flex-col md:flex-row items-center gap-8" variants={zigZagVariants}>
            <div className="md:w-1/2">
              <h3 className="text-2xl font-semibold mb-2 text-red-600 flex items-center gap-2"><Camera className="w-6 h-6" /> Lost & Found Tracker</h3>
              <p className="text-gray-600">Log lost items with photos and get notified if they’re found.</p>
            </div>
            <motion.div 
              className="md:w-1/2 h-48 bg-orange-100 rounded-lg flex items-center justify-center"
              whileHover={{ scale: 1.02 }}
            >
              <Camera className="w-20 h-20 text-orange-500 opacity-20" />
            </motion.div>
          </motion.div>

          <motion.div className="flex flex-col md:flex-row-reverse items-center gap-8" variants={reverseZigZagVariants}>
            <div className="md:w-1/2">
              <h3 className="text-2xl font-semibold mb-2 text-red-600 flex items-center gap-2"><Phone className="w-6 h-6" /> Smart Chatbot Support</h3>
              <p className="text-gray-600">Get instant help with an AI-powered chatbot for queries and guidance.</p>
            </div>
            <motion.div 
              className="md:w-1/2 h-48 bg-red-100 rounded-lg flex items-center justify-center"
              whileHover={{ scale: 1.02 }}
            >
              <Phone className="w-20 h-20 text-red-500 opacity-20" />
            </motion.div>
          </motion.div>

          <motion.div className="flex flex-col md:flex-row items-center gap-8" variants={zigZagVariants}>
            <div className="md:w-1/2">
              <h3 className="text-2xl font-semibold mb-2 text-red-600 flex items-center gap-2"><Clock className="w-6 h-6" /> Custom Schedules & Routes</h3>
              <p className="text-gray-600">Access and manage personalized bus schedules and routes.</p>
            </div>
            <motion.div 
              className="md:w-1/2 h-48 bg-orange-100 rounded-lg flex items-center justify-center"
              whileHover={{ scale: 1.02 }}
            >
              <Clock className="w-20 h-20 text-orange-500 opacity-20" />
            </motion.div>
          </motion.div>

          <motion.div className="flex flex-col md:flex-row-reverse items-center gap-8" variants={reverseZigZagVariants}>
            <div className="md:w-1/2">
              <h3 className="text-2xl font-semibold mb-2 text-red-600 flex items-center gap-2"><Settings className="w-6 h-6" /> Admin Dashboard</h3>
              <p className="text-gray-600">Authorities can monitor operations and optimize transport networks.</p>
            </div>
            <motion.div 
              className="md:w-1/2 h-48 bg-red-100 rounded-lg flex items-center justify-center"
              whileHover={{ scale: 1.02 }}
            >
              <Settings className="w-20 h-20 text-red-500 opacity-20" />
            </motion.div>
          </motion.div>
        </motion.div>

        {/* Benefits Section */}
        <motion.div 
          className="mb-12"
          variants={sectionVariants}
        >
          <h2 className="text-3xl font-bold mb-6 bg-gradient-to-r from-red-500 to-orange-500 bg-clip-text text-transparent flex items-center gap-2">
            <CheckCircle className="w-8 h-8 text-red-500" /> What You Gain
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { icon: Zap, title: 'Speedy Commutes', desc: 'Cut waiting times with live updates.' },
              { icon: Globe, title: 'City-Wide Coverage', desc: 'Works across small cities effortlessly.' },
              { icon: DollarSign, title: 'Cost-Effective', desc: 'Save money with optimized travel.' },
              { icon: Mountain, title: 'Green Travel', desc: 'Reduce your carbon footprint.' },
              { icon: Lightbulb, title: 'Innovative Tech', desc: 'Powered by cutting-edge solutions.' },
              { icon: Users, title: 'Community Safety', desc: 'Enhance safety with real-time alerts.' }
            ].map((item, index) => (
              <motion.div
                key={index}
                className="bg-white/80 backdrop-blur-xl rounded-xl p-4 border border-red-100/10 text-center"
                variants={cardVariants}
                whileHover="hover"
              >
                <item.icon className="w-12 h-12 mx-auto mb-2 text-red-500" />
                <h3 className="text-lg font-semibold mb-2">{item.title}</h3>
                <p className="text-gray-600 text-sm">{item.desc}</p>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* Who We Serve */}
        <motion.div 
          className="mb-12"
          variants={sectionVariants}
        >
          <h2 className="text-3xl font-bold mb-6 bg-gradient-to-r from-red-500 to-orange-500 bg-clip-text text-transparent flex items-center gap-2">
            <Users className="w-8 h-8 text-red-500" /> Who Benefits
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { icon: Bus, title: 'Commuters', desc: 'Enjoy stress-free travel with live tracking.' },
              { icon: Settings, title: 'Authorities / Municipal Corporation', desc: 'Manage fleets with powerful analytics.' },
              { icon: Users, title: 'Drivers / Conductors', desc: 'Stay updated with route and alert tools.' }
            ].map((item, index) => (
              <motion.div
                key={index}
                className="bg-white/80 backdrop-blur-xl rounded-xl p-6 border border-red-100/10"
                variants={cardVariants}
                whileHover="hover"
              >
                <item.icon className="w-12 h-12 mx-auto mb-2 text-red-500" />
                <h3 className="text-lg font-semibold mb-2">{item.title}</h3>
                <p className="text-gray-600">{item.desc}</p>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* Vision Section */}
        <motion.div 
          variants={sectionVariants}
        >
          <h2 className="text-3xl font-bold mb-6 bg-gradient-to-r from-red-500 to-orange-500 bg-clip-text text-transparent flex items-center gap-2">
            <Lightbulb className="w-8 h-8 text-red-500" /> Our Mission
          </h2>
          <p className="text-gray-600 mb-4">
            BusLok aims to revolutionize public transport in small cities, making it safe, efficient, and accessible for all, crafted by TEAM <strong>ITERATORS</strong>.
          </p>
        </motion.div>
      </motion.div>
    </div>
  );
};

export default About;