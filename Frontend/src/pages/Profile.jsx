import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { User, Mail, Phone, Camera, Image, Lock, Save, Loader2, LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const Profile = () => {
  const [user, setUser] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    contactNumber: '',
  });
  const [avatarFile, setAvatarFile] = useState(null);
  const [coverImageFile, setCoverImageFile] = useState(null);
  const [passwordData, setPasswordData] = useState({
    oldPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  // Animation variants
  const containerVariants = {
    hidden: { opacity: 0, y: 40 },
    visible: { 
      opacity: 1, 
      y: 0,
      transition: { duration: 0.8, ease: 'easeOut' }
    }
  };

  const pulseGlowVariants = {
    initial: { boxShadow: '0 0 30px rgba(239, 68, 68, 0.5)' },
    animate: {
      boxShadow: [
        '0 0 30px rgba(239, 68, 68, 0.5)',
        '0 0 50px rgba(239, 68, 68, 0.8)',
        '0 0 30px rgba(239, 68, 68, 0.5)'
      ],
      transition: {
        duration: 3,
        repeat: Infinity,
        ease: 'easeInOut'
      }
    }
  };

  // Fetch user data
  useEffect(() => {
    const fetchUser = async () => {
      try {
        const response = await axios.get('http://localhost:5000/api/v1/users/current-user', {
          withCredentials: true,
        });
        if (response.data.statusCode === 200 && response.data.data) {
          setUser(response.data.data);
          setFormData({
            fullName: response.data.data.fullName,
            email: response.data.data.email,
            contactNumber: response.data.data.contactNumber,
          });
        } else {
          navigate('/login');
        }
      } catch (error) {
        console.error('Fetch User Error:', error.response?.data || error.message);
        if (error.response?.status === 401) {
          try {
            const refreshResponse = await axios.post(
              'http://localhost:5000/api/v1/users/refresh-token',
              {},
              { withCredentials: true }
            );
            if (refreshResponse.data.statusCode === 200) {
              const retryResponse = await axios.get('http://localhost:5000/api/v1/users/current-user', {
                withCredentials: true,
              });
              if (retryResponse.data.statusCode === 200 && retryResponse.data.data) {
                setUser(retryResponse.data.data);
                setFormData({
                  fullName: retryResponse.data.data.fullName,
                  email: retryResponse.data.data.email,
                  contactNumber: retryResponse.data.data.contactNumber,
                });
              } else {
                navigate('/login');
              }
            } else {
              navigate('/login');
            }
          } catch (refreshError) {
            console.error('Token Refresh Error:', refreshError.response?.data || refreshError.message);
            navigate('/login');
          }
        } else {
          navigate('/login');
        }
      }
    };
    fetchUser();
  }, [navigate]);

  // Handle form input changes
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  // Handle file input changes
  const handleFileChange = (e, type) => {
    const file = e.target.files[0];
    if (type === 'avatar') setAvatarFile(file);
    else if (type === 'coverImage') setCoverImageFile(file);
  };

  // Handle password input changes
  const handlePasswordChange = (e) => {
    const { name, value } = e.target;
    setPasswordData((prev) => ({ ...prev, [name]: value }));
  };

  // Update profile
  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setIsLoading(true);

    try {
      // Update text fields
      if (isEditing) {
        const response = await axios.patch(
          'http://localhost:5000/api/v1/users/update-account',
          formData,
          { withCredentials: true }
        );
        if (response.data.statusCode === 200) {
          setUser(response.data.data);
          setSuccess('Profile updated successfully');
          setIsEditing(false);
        }
      }

      // Update avatar
      if (avatarFile) {
        const formData = new FormData();
        formData.append('avatar', avatarFile);
        const response = await axios.patch(
          'http://localhost:5000/api/v1/users/update-avatar',
          formData,
          {
            withCredentials: true,
            headers: { 'Content-Type': 'multipart/form-data' },
          }
        );
        if (response.data.statusCode === 200) {
          setUser(response.data.data);
          setAvatarFile(null);
          setSuccess('Avatar updated successfully');
        }
      }

      // Update cover image
      if (coverImageFile) {
        const formData = new FormData();
        formData.append('coverImage', coverImageFile);
        const response = await axios.patch(
          'http://localhost:5000/api/v1/users/cover-image',
          formData,
          {
            withCredentials: true,
            headers: { 'Content-Type': 'multipart/form-data' },
          }
        );
        if (response.data.statusCode === 200) {
          setUser(response.data.data);
          setCoverImageFile(null);
          setSuccess('Cover image updated successfully');
        }
      }
    } catch (error) {
      console.error('Update Profile Error:', error.response?.data || error.message);
      setError(error.response?.data?.message || 'Failed to update profile');
    } finally {
      setIsLoading(false);
    }
  };

  // Change password
  const handleChangePassword = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setIsLoading(true);

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setError('New password and confirm password do not match');
      setIsLoading(false);
      return;
    }

    try {
      const response = await axios.post(
        'http://localhost:5000/api/v1/users/change-password',
        passwordData,
        { withCredentials: true }
      );
      if (response.data.statusCode === 200) {
        setSuccess('Password changed successfully');
        setPasswordData({ oldPassword: '', newPassword: '', confirmPassword: '' });
      }
    } catch (error) {
      console.error('Change Password Error:', error.response?.data || error.message);
      setError(error.response?.data?.message || 'Failed to change password');
    } finally {
      setIsLoading(false);
    }
  };

  // Handle logout
  const handleLogout = async () => {
    setError('');
    setSuccess('');
    setIsLoading(true);

    try {
      const response = await axios.post(
        'http://localhost:5000/api/v1/users/logout',
        {},
        { withCredentials: true }
      );
      if (response.data.statusCode === 200) {
        setUser(null);
        setSuccess('Logged out successfully');
        navigate('/');
      }
    } catch (error) {
      console.error('Logout Error:', error.response?.data || error.message);
      setError(error.response?.data?.message || 'Failed to logout');
    } finally {
      setIsLoading(false);
    }
  };

  if (!user) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 via-orange-50 to-white text-black relative overflow-hidden">
      <motion.div
        className="container mx-auto px-4 py-24 relative z-10"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {/* Cover Image */}
        <motion.div
          className="relative h-48 md:h-64 rounded-2xl overflow-hidden border border-red-100/20 mb-8"
          whileHover={{ scale: 1.02 }}
        >
          {user.coverImage ? (
            <img src={user.coverImage} alt="Cover" className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full bg-gradient-to-r from-red-500 to-orange-500 flex items-center justify-center">
              <span className="text-white text-xl">No Cover Image</span>
            </div>
          )}
          <label className="absolute bottom-4 right-4 bg-white/80 backdrop-blur-sm p-2 rounded-full cursor-pointer">
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => handleFileChange(e, 'coverImage')}
            />
            <Camera className="w-6 h-6 text-red-600" />
          </label>
        </motion.div>

        {/* Profile Header */}
        <div className="flex flex-col md:flex-row items-center gap-6 mb-12">
          <motion.div
            className="relative w-32 h-32 rounded-full border-4 border-red-400/50"
            whileHover={{ scale: 1.05 }}
          >
            {user.avatar ? (
              <img src={user.avatar} alt="Avatar" className="w-full h-full rounded-full object-cover" />
            ) : (
              <User className="w-full h-full p-4 text-red-400 bg-white/80 rounded-full" />
            )}
            <label className="absolute bottom-0 right-0 bg-white/80 backdrop-blur-sm p-2 rounded-full cursor-pointer">
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleFileChange(e, 'avatar')}
              />
              <Camera className="w-5 h-5 text-red-600" />
            </label>
          </motion.div>
          <div className="flex flex-col items-center md:items-start">
            <h1 className="text-4xl font-bold bg-gradient-to-r from-red-500 to-orange-500 bg-clip-text text-transparent">
              {user.fullName}
            </h1>
            <p className="text-gray-600">@{user.username}</p>
            <p className="text-gray-600 capitalize">{user.role}</p>
            <motion.button
              onClick={handleLogout}
              className="mt-4 bg-gradient-to-r from-red-600 to-red-500 text-white font-bold py-2 px-4 rounded-full flex items-center gap-2"
              variants={pulseGlowVariants}
              initial="initial"
              animate="animate"
              disabled={isLoading}
            >
              {isLoading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <LogOut className="w-5 h-5" />
              )}
              Logout
            </motion.button>
          </div>
        </div>

        {/* Profile Form */}
        <motion.div
          className="bg-white/40 backdrop-blur-xl rounded-2xl p-8 border border-red-100/20 mb-12"
          variants={containerVariants}
        >
          <h2 className="text-2xl font-bold mb-6 bg-gradient-to-r from-red-500 to-orange-500 bg-clip-text text-transparent">
            Profile Details
          </h2>
          <form onSubmit={handleUpdateProfile} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="flex items-center gap-2 text-gray-600 mb-2">
                  <User className="w-5 h-5" />
                  Full Name
                </label>
                <input
                  type="text"
                  name="fullName"
                  value={formData.fullName}
                  onChange={handleInputChange}
                  disabled={!isEditing}
                  className="w-full p-3 rounded-lg bg-white/80 border border-red-100/50 focus:outline-none focus:border-red-400"
                />
              </div>
              <div>
                <label className="flex items-center gap-2 text-gray-600 mb-2">
                  <Mail className="w-5 h-5" />
                  Email
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  disabled={!isEditing}
                  className="w-full p-3 rounded-lg bg-white/80 border border-red-100/50 focus:outline-none focus:border-red-400"
                />
              </div>
              <div>
                <label className="flex items-center gap-2 text-gray-600 mb-2">
                  <Phone className="w-5 h-5" />
                  Contact Number
                </label>
                <input
                  type="text"
                  name="contactNumber"
                  value={formData.contactNumber}
                  onChange={handleInputChange}
                  disabled={!isEditing}
                  className="w-full p-3 rounded-lg bg-white/80 border border-red-100/50 focus:outline-none focus:border-red-400"
                />
              </div>
            </div>
            {(isEditing || avatarFile || coverImageFile) && (
              <motion.button
                type="submit"
                className="bg-gradient-to-r from-red-600 to-orange-600 text-white font-bold py-3 px-6 rounded-full flex items-center gap-2"
                variants={pulseGlowVariants}
                initial="initial"
                animate="animate"
                disabled={isLoading}
              >
                {isLoading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <Save className="w-5 h-5" />
                )}
                Save Changes
              </motion.button>
            )}
            <button
              type="button"
              onClick={() => setIsEditing(!isEditing)}
              className="text-red-600 hover:text-red-800 font-medium"
            >
              {isEditing ? 'Cancel' : 'Edit Profile'}
            </button>
          </form>
          {error && <p className="text-red-500 mt-4">{error}</p>}
          {success && <p className="text-green-500 mt-4">{success}</p>}
        </motion.div>

        {/* Change Password Form */}
        <motion.div
          className="bg-white/40 backdrop-blur-xl rounded-2xl p-8 border border-red-100/20"
          variants={containerVariants}
        >
          <h2 className="text-2xl font-bold mb-6 bg-gradient-to-r from-red-500 to-orange-500 bg-clip-text text-transparent">
            Change Password
          </h2>
          <form onSubmit={handleChangePassword} className="space-y-6">
            <div>
              <label className="flex items-center gap-2 text-gray-600 mb-2">
                <Lock className="w-5 h-5" />
                Old Password
              </label>
              <input
                type="password"
                name="oldPassword"
                value={passwordData.oldPassword}
                onChange={handlePasswordChange}
                className="w-full p-3 rounded-lg bg-white/80 border border-red-100/50 focus:outline-none focus:border-red-400"
              />
            </div>
            <div>
              <label className="flex items-center gap-2 text-gray-600 mb-2">
                <Lock className="w-5 h-5" />
                New Password
              </label>
              <input
                type="password"
                name="newPassword"
                value={passwordData.newPassword}
                onChange={handlePasswordChange}
                className="w-full p-3 rounded-lg bg-white/80 border border-red-100/50 focus:outline-none focus:border-red-400"
              />
            </div>
            <div>
              <label className="flex items-center gap-2 text-gray-600 mb-2">
                <Lock className="w-5 h-5" />
                Confirm New Password
              </label>
              <input
                type="password"
                name="confirmPassword"
                value={passwordData.confirmPassword}
                onChange={handlePasswordChange}
                className="w-full p-3 rounded-lg bg-white/80 border border-red-100/50 focus:outline-none focus:border-red-400"
              />
            </div>
            <motion.button
              type="submit"
              className="bg-gradient-to-r from-red-600 to-orange-600 text-white font-bold py-3 px-6 rounded-full flex items-center gap-2"
              variants={pulseGlowVariants}
              initial="initial"
              animate="animate"
              disabled={isLoading}
            >
              {isLoading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Save className="w-5 h-5" />
              )}
              Change Password
            </motion.button>
            {error && <p className="text-red-500 mt-4">{error}</p>}
            {success && <p className="text-green-500 mt-4">{success}</p>}
          </form>
        </motion.div>
      </motion.div>
    </div>
  );
};

export default Profile;