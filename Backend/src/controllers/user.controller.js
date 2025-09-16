import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { User } from "../models/user.model.js";
import { uploadOnCloudinary } from "../utils/cloudinary.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { sendMail } from "../utils/mailSender.js";
import { Points } from "../models/points.model.js";
// In-memory store for pending registrations
const pendingRegistrations = {};
import { generateOTP } from "../utils/generateOTP.js";
import jwt from "jsonwebtoken";
import fs from "fs";

// Generate access and refresh tokens
const generateAccessAndRefreshToken = async (userId) => {
  try {
    const user = await User.findById(userId);
    const accessToken = user.generateAccessToken();
    const refreshToken = user.generateRefreshToken();

    user.refreshToken = refreshToken; // save refresh token in database
    await user.save({ validateBeforeSave: false });

    return { accessToken, refreshToken };
  } catch (error) {
    throw new ApiError(500, "Something went wrong while generating tokens");
  }
};

// REGISTER USER
const registerUser = asyncHandler(async (req, res) => {
  const { fullName, email, username, password, role, contactNumber } = req.body;

  if (!fullName || !email || !username || !password || !contactNumber) {
    throw new ApiError(400, "All fields are required");
  }

  const existedUser = await User.findOne({ $or: [{ username }, { email }] });
  if (existedUser) {
    if (existedUser.isVerified === false) {
      // Resend OTP
      const otpCode = generateOTP(6);
      const otpExpiry = new Date(Date.now() + 10 * 60 * 1000);
      const bcrypt = (await import('bcrypt')).default;
      const hashedOtp = await bcrypt.hash(otpCode, 10);
      existedUser.otp = { code: hashedOtp, expiresAt: otpExpiry };
      await existedUser.save({ validateBeforeSave: false });
      await sendMail(existedUser.email, "Your OTP for BUSLOK Registration", `Your OTP is: ${otpCode}`);
      return res.status(200).json(new ApiResponse(200, { userId: existedUser._id, email: existedUser.email }, "OTP resent. Please verify your email."));
    }
    if (req.files?.avatar) fs.unlinkSync(req.files.avatar[0].path);
    if (req.files?.coverImage) fs.unlinkSync(req.files.coverImage[0].path);
    throw new ApiError(409, "User already exists and is verified");
  }

  // Upload avatar if provided
  let avatarUrl = null;
  if (req.files?.avatar?.length > 0) {
    const avatarUpload = await uploadOnCloudinary(req.files.avatar[0].path);
    avatarUrl = avatarUpload?.secure_url || null;
  }

  // Upload cover image if provided
  let coverImageUrl = null;
  if (req.files?.coverImage?.length > 0) {
    const coverUpload = await uploadOnCloudinary(req.files.coverImage[0].path);
    coverImageUrl = coverUpload?.secure_url || null;
  }

  // Generate numeric OTP and expiry
  const otpCode = generateOTP(6); // ensure numeric only
  const otpExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 min expiry
  const bcrypt = (await import('bcrypt')).default;
  const hashedOtp = await bcrypt.hash(otpCode, 10);

  // Create user in DB with isVerified: false and hashed OTP
  const user = await User.create({
    fullName,
    email,
    username: username.toLowerCase(),
    password,
    avatar: avatarUrl,
    coverImage: coverImageUrl,
    role: role || "user",
    contactNumber,
    isVerified: false,
    otp: { code: hashedOtp, expiresAt: otpExpiry }
  });

  // Send OTP email
  await sendMail(email, "Your OTP for BUSLOK Registration", `Your OTP is: ${otpCode}`);

  return res.status(200).json(new ApiResponse(200, { userId: user._id, email }, "OTP sent to your email. Please verify."));
});



// VERIFY OTP
const verifyOtp = asyncHandler(async (req, res) => {
  const { email, otp } = req.body;
  if (!email || !otp) throw new ApiError(400, "Email and OTP are required");
  const user = await User.findOne({ email });
  if (!user) throw new ApiError(404, "User not found");
  if (!user.otp || !user.otp.code || !user.otp.expiresAt) throw new ApiError(400, "No OTP found for user");
  if (user.otp.expiresAt < new Date()) throw new ApiError(400, "OTP expired");
  const bcrypt = (await import('bcrypt')).default;
  const isValid = await bcrypt.compare(otp, user.otp.code);
  if (!isValid) throw new ApiError(400, "Invalid OTP");
  user.isVerified = true;
  user.otp = undefined;
  await user.save({ validateBeforeSave: false });
  // Auto-login: generate tokens and set cookies
  const { accessToken, refreshToken } = await generateAccessAndRefreshToken(user._id);
  const loggedInUser = await User.findById(user._id).select("-password -refreshToken");
  const options = {
  httpOnly: true,
  secure: true,      // required for HTTPS (your Render backend is HTTPS)
  sameSite: "none",  // required for cross-origin (Vercel <-> Render)
};

  res
    .cookie("accessToken", accessToken, options)
    .cookie("refreshToken", refreshToken, options)
    .status(200)
  .json(new ApiResponse(200, { user: loggedInUser, refreshToken, pendingRoleApproval: !loggedInUser.roleApproved }, loggedInUser.roleApproved ? "OTP verified. You are now logged in." : "OTP verified. Awaiting admin role approval."));
});





// LOGIN USER
const loginUser = asyncHandler(async (req, res) => {
 
  const { email, username, password } = req.body;

  if (!(username || email)) throw new ApiError(400, "Username or email is required");

  let user = await User.findOne({ $or: [{ email }, { username }] });
  if (!user) throw new ApiError(404, "User does not exist");
  if (!user.isVerified) throw new ApiError(403, "Please verify your account with OTP before logging in.");

  const isPasswordValid = await user.isPasswordCorrect(password);
  if (!isPasswordValid) throw new ApiError(401, "Incorrect password");

  const { accessToken, refreshToken } = await generateAccessAndRefreshToken(user._id);
  const loggedInUser = await User.findById(user._id).select("-password -refreshToken");

  const options = {
  httpOnly: true,
  secure: true,      // required for HTTPS (your Render backend is HTTPS)
  sameSite: "none",  // required for cross-origin (Vercel <-> Render)
};

  return res
    .status(200)
    .cookie("accessToken", accessToken, options)
    .cookie("refreshToken", refreshToken, options)
    .json(new ApiResponse(200, { user: loggedInUser, refreshToken, pendingRoleApproval: !loggedInUser.roleApproved }, loggedInUser.roleApproved ? "User logged in successfully" : "Login successful. Awaiting admin role approval."));
});



// LOGOUT USER
const logoutUser = asyncHandler(async (req, res) => {
  await User.findByIdAndUpdate(req.user._id, { $unset: { refreshToken: 1 } }, { new: true });
  const options = {
  httpOnly: true,
  secure: true,      // required for HTTPS (your Render backend is HTTPS)
  sameSite: "none",  // required for cross-origin (Vercel <-> Render)
};

  return res.status(200).clearCookie("accessToken", options).clearCookie("refreshToken", options)
    .json(new ApiResponse(200, {}, "User logged out successfully"));
});



// REFRESH ACCESS TOKEN
const refreshAccessToken = asyncHandler(async (req, res) => {
  try {
    const incomingRefreshToken = req.cookies.refreshToken || req.body.refreshToken;
    if (!incomingRefreshToken) throw new ApiError(401, "Unauthorized request");

    const decodedToken = jwt.verify(incomingRefreshToken, process.env.REFRESH_TOKEN_SECRET);
    const user = await User.findById(decodedToken?._id);
    if (!user) throw new ApiError(401, "Invalid refresh token");

    if (incomingRefreshToken !== user.refreshToken) {
      throw new ApiError(401, "Refresh token is expired or used");
    }

    const options = {
  httpOnly: true,
  secure: true,      // required for HTTPS (your Render backend is HTTPS)
  sameSite: "none",  // required for cross-origin (Vercel <-> Render)
};

    const { accessToken, refreshToken: newRefreshToken } = await generateAccessAndRefreshToken(user._id);

    return res.status(200)
      .cookie("accessToken", accessToken, options)
      .cookie("refreshToken", newRefreshToken, options)
      .json(new ApiResponse(200, { accessToken, refreshToken: newRefreshToken }, "Access token refreshed successfully"));
  } catch (error) {
    throw new ApiError(401, error?.message || "Invalid refresh token");
  }
});



// CHANGE PASSWORD
const changeCurrentPassword = asyncHandler(async (req, res) => {
  const { oldPassword, newPassword, confirmPassword } = req.body;
  if (newPassword !== confirmPassword) throw new ApiError(400, "Passwords do not match");

  const user = await User.findById(req.user._id);
  const isPasswordCorrect = await user.isPasswordCorrect(oldPassword);
  if (!isPasswordCorrect) throw new ApiError(400, "Invalid old password");

  user.password = newPassword;
  await user.save({ validateBeforeSave: false });

  return res.status(200).json(new ApiResponse(200, {}, "Password changed successfully"));
});

// ADMIN: List users pending role approval
const listPendingRoleApprovals = asyncHandler(async (req, res) => {
  const pending = await User.find({ role: { $in: ['driver','conductor'] }, roleApproved: false, isVerified: true }).select('-password -refreshToken');
  return res.status(200).json(new ApiResponse(200, pending, 'Pending role approvals fetched'));
});

// ADMIN: Approve or reject a user's role
const approveUserRole = asyncHandler(async (req, res) => {
  const { userId, approve } = req.body;
  if (!userId || typeof approve === 'undefined') throw new ApiError(400, 'userId and approve are required');
  const user = await User.findById(userId);
  if (!user) throw new ApiError(404, 'User not found');
  if (!['driver','conductor'].includes(user.role)) throw new ApiError(400, 'Role does not require approval');
  if (!user.isVerified) throw new ApiError(400, 'User email/OTP not yet verified');
  user.roleApproved = !!approve;
  await user.save({ validateBeforeSave: false });
  return res.status(200).json(new ApiResponse(200, { userId: user._id, roleApproved: user.roleApproved }, user.roleApproved ? 'Role approved' : 'Role marked unapproved'));
});


// GET CURRENT USER
const getCurrentUser = asyncHandler(async (req, res) => {
  const user = req.user;
  return res.status(200).json(new ApiResponse(200, user, "Current user fetched successfully"));
});


// UPDATE ACCOUNT DETAILS
const updateAccountDetails = asyncHandler(async (req, res) => {
  const { fullName, email } = req.body;
  if (!fullName || !email) throw new ApiError(400, "All fields are required");

  const user = await User.findByIdAndUpdate(
    req.user._id,
    { $set: { fullName, email } },
    { new: true }
  ).select("-password");

  return res.status(200).json(new ApiResponse(200, user, "Account details updated successfully"));
});


// UPDATE USER AVATAR
const updateUserAvatar = asyncHandler(async (req, res) => {
  const avatarLocalPath = req.file?.path;
  if (!avatarLocalPath) throw new ApiError(400, "Avatar file is missing");

  const avatar = await uploadOnCloudinary(avatarLocalPath);
  if (!avatar.url) throw new ApiError(400, "Error uploading avatar");

  const user = await User.findByIdAndUpdate(req.user._id, { $set: { avatar: avatar.url } }, { new: true })
    .select("-password");

  return res.status(200).json(new ApiResponse(200, user, "Avatar updated successfully"));
});


// UPDATE USER COVER IMAGE
const updateUserCoverImage = asyncHandler(async (req, res) => {
  const coverImageLocalPath = req.file?.path;
  if (!coverImageLocalPath) throw new ApiError(400, "Cover image file is missing");

  const coverImage = await uploadOnCloudinary(coverImageLocalPath);
  if (!coverImage.url) throw new ApiError(400, "Error uploading cover image");

  const user = await User.findByIdAndUpdate(req.user._id, { $set: { coverImage: coverImage.url } }, { new: true })
    .select("-password");

  return res.status(200).json(new ApiResponse(200, user, "Cover image updated successfully"));
});

// List users (admin/moderator) with optional role filter (driver/conductor)
const listUsers = asyncHandler( async (req,res) => {
  const { role } = req.query;
  const filter = {};
  if (role) {
    if (!['driver','conductor','user','admin','moderator'].includes(role)) throw new ApiError(400,'Invalid role');
    filter.role = role;
  }
  const users = await User.find(filter).select('_id fullName role roleApproved');
  return res.status(200).json(new ApiResponse(200, users, 'Users fetched'));
});

// Export block will be at the end to include extra handlers

// Leaderboard and History additions
const leaderboard = asyncHandler(async (req, res) => {
  if (String(req.query.me).toLowerCase() === 'true') {
    const aggMine = await Points.aggregate([
      { $match: { user: req.user._id } },
      { $group: { _id: '$user', total: { $sum: '$points' } } },
    ]);
    const myTotal = aggMine?.[0]?.total || 0;
    const rankAgg = await Points.aggregate([
      { $group: { _id: '$user', total: { $sum: '$points' } } },
      { $match: { total: { $gt: myTotal } } },
      { $count: 'higher' },
    ]);
    const higher = rankAgg?.[0]?.higher || 0;
    const meUser = await User.findById(req.user._id).select('_id fullName username avatar').lean();
    const mine = [{ _id: req.user._id, rank: higher + 1, co2Saved: Math.max(0, myTotal), fullName: meUser?.fullName || '', username: meUser?.username || '', avatar: meUser?.avatar || '' }];
    return res.status(200).json(new ApiResponse(200, mine, 'My rank'));
  }

  // Top 100 leaderboard
  const totals = await Points.aggregate([
    { $group: { _id: '$user', total: { $sum: '$points' } } },
    { $sort: { total: -1 } },
    { $limit: 100 },
  ]);
  const users = await User.find({ _id: { $in: totals.map(t => t._id) } }).select('_id fullName username avatar').lean();
  const userMap = new Map(users.map(u => [String(u._id), u]));
  const result = totals.map((t, idx) => ({
    _id: t._id,
    rank: idx + 1,
    co2Saved: Math.max(0, t.total),
    fullName: userMap.get(String(t._id))?.fullName || '',
    username: userMap.get(String(t._id))?.username || '',
    avatar: userMap.get(String(t._id))?.avatar || '',
  }));
  return res.status(200).json(new ApiResponse(200, result, 'Leaderboard'));
});

const myHistory = asyncHandler(async (req, res) => {
  // Use positive ticket points entries as travel events
  const entries = await Points.find({ user: req.user._id, source: 'ticket', points: { $gt: 0 } })
    .sort({ createdAt: -1 })
    .lean();
  const history = entries.map(e => ({
    date: e.meta?.date ? new Date(`${e.meta.date}T${(e.meta.time||'00:00')}:00`) : e.createdAt,
    from: e.meta?.from || '',
    to: e.meta?.to || '',
    ticketNumber: e.meta?.ticketNumber || '',
    points: e.points,
    routeName: e.meta?.from && e.meta?.to ? `${e.meta.from} → ${e.meta.to}` : 'Ticket Ride',
    busNumber: e.meta?.busNumber || '',
  }));
  return res.status(200).json(new ApiResponse(200, history, 'Travel history'));
});

export {
  registerUser,
  verifyOtp,
  loginUser,
  logoutUser,
  refreshAccessToken,
  changeCurrentPassword,
  getCurrentUser,
  updateAccountDetails,
  updateUserAvatar,
  updateUserCoverImage,
  listPendingRoleApprovals,
  approveUserRole,
  listUsers,
  leaderboard,
  myHistory,
};
