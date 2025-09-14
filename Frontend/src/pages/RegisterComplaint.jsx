import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AlertTriangle, User, FileText, Image, Mic, Bus, MapPin, Clock, Loader2, Play, Pause } from 'lucide-react';
import axios from 'axios';
import { SERVER } from '../api/api';
import { toast } from 'react-toastify';

const RegisterComplaintPage = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  // If editing, fetch complaint data
  useEffect(() => {
    if (id) {
      const fetchComplaint = async () => {
        try {
          const response = await axios.get(`${SERVER}/api/v1/complaints/${id}`, { withCredentials: true });
          if (response.data.statusCode === 200 && response.data.data) {
            setFormData({
              type: response.data.data.type || 'lost-and-found',
              fullName: response.data.data.fullName || '',
              description: response.data.data.description || '',
              busNumber: response.data.data.busNumber || '',
              place: response.data.data.place || '',
              busRoute: response.data.data.busRoute || '',
              busTiming: response.data.data.busTiming || '',
            });
            // Optionally set itemPhoto/audioRecording preview if needed
          }
        } catch (err) {
          setError('Failed to fetch complaint data.');
        }
      };
      fetchComplaint();
    }
  }, [id]);
  const [formData, setFormData] = useState({
    type: 'lost-and-found',
    fullName: '',
    description: '',
    busNumber: '',
    place: '',
    busRoute: '',
    busTiming: '',
  });
  const [itemPhoto, setItemPhoto] = useState(null);
  const [audioRecording, setAudioRecording] = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  const [mediaRecorder, setMediaRecorder] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const audioRef = useRef(null);
  const timerRef = useRef(null);
  const recordingStartRef = useRef(null);

  // Complaint types
  const complaintTypes = [
    { value: 'lost-and-found', label: 'Lost and Found' },
    { value: 'bad-behavior', label: 'Bad Behavior in Bus' },
    { value: 'other', label: 'Other' },
  ];

  // Set audio source and handle metadata
  useEffect(() => {
    const audio = audioRef.current;
    if (audio && audioRecording) {
      const url = URL.createObjectURL(audioRecording);
      audio.src = url;
      audio.load();

      const handleLoadedMetadata = () => {
        const audioDuration = Math.round(audio.duration);
        if (audioDuration !== Infinity && audioDuration > 0) {
          setDuration(prev => (prev === 0 ? audioDuration : prev));
        }
      };
      audio.addEventListener('loadedmetadata', handleLoadedMetadata);

      return () => {
        audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
        URL.revokeObjectURL(url);
        audio.src = '';
      };
    }
  }, [audioRecording]);

  // Handle audio ended event
  useEffect(() => {
    const audio = audioRef.current;
    if (audio) {
      const handleEnded = () => {
        setIsPlaying(false); // Reset to play state when audio ends
        audio.currentTime = 0;
      };
      audio.addEventListener('ended', handleEnded);
      return () => audio.removeEventListener('ended', handleEnded);
    }
  }, []);

  // Start recording timer
  const startTimer = () => {
    setDuration(0); // UI shows counting seconds
    timerRef.current = setInterval(() => {
      setDuration((prev) => prev + 1);
    }, 1000);
  };

  // Stop recording timer
  const stopTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  // Handle input changes
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  // Handle file changes
  const handleFileChange = (e) => {
    setItemPhoto(e.target.files[0]);
  };

  // Start/stop audio recording with permission check
  const handleStartRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!stream) throw new Error('Microphone access denied');
      const recorder = new MediaRecorder(stream);
      recorder.start(1000); // Collect data in 1-second chunks
      setMediaRecorder(recorder);
      setIsRecording(true);
      recordingStartRef.current = Date.now();
      startTimer(); // Start the duration counter
      const audioChunks = [];

      recorder.ondataavailable = (e) => audioChunks.push(e.data);
      recorder.onstop = () => {
        stopTimer(); // Stop the live counter
        const blob = new Blob(audioChunks, { type: 'audio/webm' });
        setAudioRecording(blob);
        // Final duration based on actual elapsed time (fallback if metadata fails)
        if (recordingStartRef.current) {
          const elapsed = Math.round((Date.now() - recordingStartRef.current) / 1000);
          if (elapsed > 0) setDuration(elapsed);
        }
        setIsPlaying(false);
        setIsRecording(false);
        stream.getTracks().forEach(track => track.stop());
      };
    } catch (err) {
      console.error('Recording Error:', err);
      setError('Failed to start recording. Please allow microphone access and try again.');
      stopTimer();
      setIsRecording(false);
    }
  };

  const handleStopRecording = () => {
    if (mediaRecorder) {
      mediaRecorder.stop();
    }
  };

  // Toggle audio playback
  const togglePlayPause = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      audio.play()
        .then(() => setIsPlaying(true))
        .catch((err) => {
          console.error('Playback Error:', err);
          setError('Failed to play audio. Ensure the recording is valid.');
        });
    }
  };

  // Reset recording with confirmation
  const handleResetRecording = () => {
    if (window.confirm('Are you sure you want to re-record? This will delete the current recording.')) {
      setAudioRecording(null);
      setIsPlaying(false);
      setDuration(0);
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      }
      stopTimer(); // Ensure timer is stopped on reset
    }
  };

  // Submit form (create or update)
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setIsLoading(true);

    try {
      const submitFormData = new FormData();
      submitFormData.append('type', formData.type);
      submitFormData.append('fullName', formData.fullName);
      submitFormData.append('description', formData.description);
      if (formData.busNumber) submitFormData.append('busNumber', formData.busNumber);
      submitFormData.append('place', formData.place);
      submitFormData.append('busRoute', formData.busRoute);
      submitFormData.append('busTiming', formData.busTiming);
      if (itemPhoto) submitFormData.append('itemPhoto', itemPhoto);
      if (audioRecording) submitFormData.append('audioRecording', audioRecording, 'recording.webm');

      let response;
      if (id) {
        // Edit mode
        response = await axios.put(
          `${SERVER}/api/v1/complaints/update/${id}`,
          submitFormData,
          {
            withCredentials: true,
            headers: { 'Content-Type': 'multipart/form-data' },
          }
        );
        if (response.data.statusCode === 200) {
          setSuccess('Complaint updated successfully');
          toast.success('Complaint updated successfully!');
          setTimeout(() => navigate('/complaints'), 1200);
        }
      } else {
        // Create mode
        response = await axios.post(
          `${SERVER}/api/v1/complaints/create`,
          submitFormData,
          {
            withCredentials: true,
            headers: { 'Content-Type': 'multipart/form-data' },
          }
        );
        if (response.data.statusCode === 201) {
          setSuccess('Complaint registered successfully');
          toast.success('Complaint registered successfully!');
          setTimeout(() => navigate('/complaints'), 1200);
        }
      }
    } catch (err) {
      const msg = err.response?.data?.message || (id ? 'Failed to update complaint.' : 'Failed to register complaint. Please try again.');
      setError(msg);
      toast.error(msg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 via-orange-50 to-white text-black relative pt-20 pb-12">
      <motion.div 
        className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-4xl"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold bg-gradient-to-r from-red-500 to-orange-500 bg-clip-text text-transparent">
            {id ? 'Edit Complaint' : 'Register Complaint'}
          </h1>
        </div>

        {/* Form */}
        <motion.form
          onSubmit={handleSubmit}
          className="bg-white/80 backdrop-blur-xl rounded-2xl p-6 sm:p-8 border border-red-100/20 shadow-lg space-y-6"
          initial={{ scale: 0.98 }}
          animate={{ scale: 1 }}
        >
          {/* Complaint Type Selector */}
          <div>
            <label className="flex items-center justify-center sm:justify-start gap-3 text-gray-600 mb-2">
              <AlertTriangle className="w-5 h-5" />
              <span className="text-sm sm:text-base">Complaint Type</span>
            </label>
            <select
              name="type"
              value={formData.type}
              onChange={handleInputChange}
              className="w-full p-3 rounded-lg bg-white/80 border border-red-300 focus:outline-none focus:border-red-400 text-sm sm:text-base"
              required
            >
              {complaintTypes.map(option => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </div>

          {/* Audio Recording (Optional) */}
          <div>
            <label className="flex items-center justify-center sm:justify-start gap-3 text-gray-600 mb-2">
              <Mic className="w-5 h-5" />
              <span className="text-sm sm:text-base">Audio Recording (Optional)</span>
            </label>
            <div className="space-y-4">
              {!audioRecording ? (
                <div className="flex flex-col sm:flex-row gap-4">
                  <button
                    type="button"
                    onClick={isRecording ? handleStopRecording : handleStartRecording}
                    className={`py-2 px-4 rounded-full ${isRecording ? 'bg-red-500' : 'bg-red-600'} text-white font-medium text-sm sm:text-base`}
                  >
                    {isRecording ? 'Stop Recording' : 'Start Recording'}
                  </button>
                </div>
              ) : (
                <div className="flex flex-col sm:flex-row gap-4 items-center">
                  <button
                    type="button"
                    onClick={togglePlayPause}
                    className="py-2 px-4 bg-orange-500 text-white rounded-full text-sm sm:text-base"
                    disabled={!audioRecording || duration === 0}
                  >
                    {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                  </button>
                  <span className="text-gray-700 text-sm sm:text-base">
                    {isFinite(duration) ? duration : 0} sec {isPlaying && '(Playing)'}
                  </span>
                  <button
                    type="button"
                    onClick={handleResetRecording}
                    className="py-2 px-4 bg-red-500 text-white rounded-full text-sm sm:text-base"
                  >
                    Re-record
                  </button>
                  {/* Hidden audio element for playback & metadata */}
                  <audio ref={audioRef} className="hidden" preload="metadata" />
                </div>
              )}
            </div>
          </div>

          {/* Full Name */}
          <div>
            <label className="flex items-center justify-center sm:justify-start gap-3 text-gray-600 mb-2">
              <User className="w-5 h-5" />
              <span className="text-sm sm:text-base">Full Name</span>
            </label>
            <input
              type="text"
              name="fullName"
              value={formData.fullName}
              onChange={handleInputChange}
              required
              className="w-full p-3 rounded-lg bg-white/80 border border-red-300 focus:outline-none focus:border-red-400 text-sm sm:text-base"
            />
          </div>

          {/* Description */}
          <div>
            <label className="flex items-center justify-center sm:justify-start gap-3 text-gray-600 mb-2">
              <FileText className="w-5 h-5" />
              <span className="text-sm sm:text-base">Description</span>
            </label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              required
              className="w-full p-3 rounded-lg bg-white/80 border border-red-300 focus:outline-none focus:border-red-400 h-24 sm:h-32 text-sm sm:text-base"
            />
          </div>

          {/* Item Photo */}
          <div>
            <label className="flex items-center justify-center sm:justify-start gap-3 text-gray-600 mb-2">
              <Image className="w-5 h-5" />
              <span className="text-sm sm:text-base">Item Photo</span>
            </label>
            <input
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="w-full p-3 rounded-lg bg-white/80 border border-red-300 focus:outline-none focus:border-red-400 text-sm sm:text-base"
            />
          </div>

          {/* Removed duplicate Audio Recording section */}

          {/* Bus Number (Optional) */}
          <div>
            <label className="flex items-center justify-center sm:justify-start gap-3 text-gray-600 mb-2">
              <Bus className="w-5 h-5" />
              <span className="text-sm sm:text-base">Bus Number (Optional)</span>
            </label>
            <input
              type="text"
              name="busNumber"
              value={formData.busNumber}
              onChange={handleInputChange}
              className="w-full p-3 rounded-lg bg-white/80 border border-red-300 focus:outline-none focus:border-red-400 text-sm sm:text-base"
            />
          </div>

          {/* Place */}
          <div>
            <label className="flex items-center justify-center sm:justify-start gap-3 text-gray-600 mb-2">
              <MapPin className="w-5 h-5" />
              <span className="text-sm sm:text-base">Place</span>
            </label>
            <input
              type="text"
              name="place"
              value={formData.place}
              onChange={handleInputChange}
              required
              className="w-full p-3 rounded-lg bg-white/80 border border-red-300 focus:outline-none focus:border-red-400 text-sm sm:text-base"
            />
          </div>

          {/* Bus Route */}
          <div>
            <label className="flex items-center justify-center sm:justify-start gap-3 text-gray-600 mb-2">
              <Bus className="w-5 h-5" />
              <span className="text-sm sm:text-base">Bus Route</span>
            </label>
            <input
              type="text"
              name="busRoute"
              value={formData.busRoute}
              onChange={handleInputChange}
              required
              className="w-full p-3 rounded-lg bg-white/80 border border-red-300 focus:outline-none focus:border-red-400 text-sm sm:text-base"
            />
          </div>

          {/* Bus Timing */}
          <div>
            <label className="flex items-center justify-center sm:justify-start gap-3 text-gray-600 mb-2">
              <Clock className="w-5 h-5" />
              <span className="text-sm sm:text-base">Bus Timing</span>
            </label>
            <input
              type="text"
              name="busTiming"
              value={formData.busTiming}
              onChange={handleInputChange}
              required
              className="w-full p-3 rounded-lg bg-white/80 border border-red-300 focus:outline-none focus:border-red-400 text-sm sm:text-base"
              placeholder="e.g., 10:00 AM"
            />
          </div>

          {/* Submit Button and Feedback */}
          <div className="space-y-4 text-center">
            <motion.button
              type="submit"
              className="w-full sm:w-auto px-6 bg-gradient-to-r from-red-600 to-orange-600 text-white font-bold py-3 rounded-full flex items-center justify-center gap-2 mx-auto"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              disabled={isLoading}
            >
              {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <AlertTriangle className="w-5 h-5" />}
              Submit Complaint
            </motion.button>
            {error && <p className="text-red-500 text-sm sm:text-base">{error}</p>}
            {success && <p className="text-green-500 text-sm sm:text-base">{success}</p>}
          </div>
        </motion.form>
      </motion.div>
    </div>
  );
};

export default RegisterComplaintPage;