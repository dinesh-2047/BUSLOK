import { RoadAlert } from '../models/roadAlert.model.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { uploadOnCloudinary } from '../utils/cloudinary.js';

const AUTHORITY_ROLES = ['admin', 'moderator'];

// Create alert
export const createRoadAlert = asyncHandler(async (req, res) => {
  let imageUrl = null;
  if (req.file?.path) {
    const uploaded = await uploadOnCloudinary(req.file.path);
    if (uploaded?.url) imageUrl = uploaded.url.replace(/^http:\/\//, 'https://');
  }

  const { reason, description, location, severity = 'low', from, to, lng, lat } = req.body;
  if (!reason || !location || !from || !to) throw new ApiError(400, 'reason, location, from, to are required');

  const fromDate = new Date(from);
  const toDate = new Date(to);
  if (isNaN(fromDate.getTime()) || isNaN(toDate.getTime())) {
    throw new ApiError(400, 'Invalid from/to datetime');
  }
  if (toDate < fromDate) throw new ApiError(400, 'End time must be after start time');

  const isAuthority = AUTHORITY_ROLES.includes(req.user.role);
  const doc = await RoadAlert.create({
    reason,
    description,
    location,
    severity: severity.toLowerCase(),
  timing: { from: fromDate, to: toDate },
    image: imageUrl,
    createdBy: req.user._id,
    isVerified: isAuthority,
    verifiedAt: isAuthority ? new Date() : null,
    verifiedBy: isAuthority ? req.user._id : null,
    coordinates: lng && lat ? { type: 'Point', coordinates: [parseFloat(lng), parseFloat(lat)] } : undefined
  });
  return res.status(201).json(new ApiResponse(201, doc, 'Road alert created'));
});

// List alerts with optional search & severity filter
export const listRoadAlerts = asyncHandler(async (req, res) => {
  const { q, severity, verified, page = 1, limit = 10, paginated = 'true', includeExpired = 'false' } = req.query;
  const now = new Date();
  const filter = {};
  if (includeExpired !== 'true') {
    filter['timing.to'] = { $gte: now }; // exclude expired alerts
  }
  if (severity) filter.severity = severity.toLowerCase();
  if (verified === 'true') filter.isVerified = true; else if (verified === 'false') filter.isVerified = false;
  if (q) {
    filter.$or = [
      { reason: { $regex: q, $options: 'i' } },
      { description: { $regex: q, $options: 'i' } },
      { location: { $regex: q, $options: 'i' } }
    ];
  }

  if (paginated === 'false') {
    const all = await RoadAlert.find(filter)
      .populate('createdBy', 'username fullName role')
      .populate('verifiedBy', 'username fullName role')
      .sort({ createdAt: -1 });
    return res.status(200).json(new ApiResponse(200, { items: all, total: all.length }, 'Road alerts fetched'));
  }

  const pageNum = parseInt(page, 10) || 1;
  const limitNum = Math.min(parseInt(limit, 10) || 10, 50);
  const skip = (pageNum - 1) * limitNum;
  const [items, total] = await Promise.all([
    RoadAlert.find(filter)
      .populate('createdBy', 'username fullName role')
      .populate('verifiedBy', 'username fullName role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum),
    RoadAlert.countDocuments(filter)
  ]);
  return res.status(200).json(new ApiResponse(200, { items, total, page: pageNum, pages: Math.ceil(total / limitNum) }, 'Road alerts fetched'));
});

// Scheduled cleanup utility (can be imported and started in app.js if desired)
export const purgeExpiredRoadAlerts = async () => {
  try {
    const now = new Date();
    await RoadAlert.deleteMany({ 'timing.to': { $lt: now } });
  } catch (e) {
    // silent fail; logging could be added
  }
};

// Get single
export const getRoadAlert = asyncHandler(async (req, res) => {
  const doc = await RoadAlert.findById(req.params.id)
    .populate('createdBy', 'username fullName role')
    .populate('verifiedBy', 'username fullName role');
  if (!doc) throw new ApiError(404, 'Road alert not found');
  return res.status(200).json(new ApiResponse(200, doc, 'Road alert fetched'));
});

// Update (owner or authority)
export const updateRoadAlert = asyncHandler(async (req, res) => {
  const existing = await RoadAlert.findById(req.params.id);
  if (!existing) throw new ApiError(404, 'Not found');
  const isAuthority = AUTHORITY_ROLES.includes(req.user.role);
  const isOwner = existing.createdBy.toString() === req.user._id.toString();
  if (!isAuthority && !isOwner) throw new ApiError(403, 'Not allowed');

  if (req.file?.path) {
    const uploaded = await uploadOnCloudinary(req.file.path);
    if (uploaded?.url) req.body.image = uploaded.url.replace(/^http:\/\//, 'https://');
  }

  // If authority updates, can mark verified
  if (isAuthority) {
    req.body.isVerified = true;
    req.body.verifiedAt = new Date();
    req.body.verifiedBy = req.user._id;
  } else if ('reason' in req.body || 'description' in req.body || 'location' in req.body || 'severity' in req.body) {
    // If user edits core fields, reset verification
    req.body.isVerified = false;
    req.body.verifiedAt = null;
    req.body.verifiedBy = null;
  }

  if (req.body.from || req.body.to) {
    req.body.timing = {
      from: req.body.from || existing.timing.from,
      to: req.body.to || existing.timing.to
    };
  }

  const updated = await RoadAlert.findByIdAndUpdate(existing._id, req.body, { new: true })
    .populate('createdBy', 'username fullName role')
    .populate('verifiedBy', 'username fullName role');
  return res.status(200).json(new ApiResponse(200, updated, 'Road alert updated'));
});

// Verify (authority only)
export const verifyRoadAlert = asyncHandler(async (req, res) => {
  if (!AUTHORITY_ROLES.includes(req.user.role)) throw new ApiError(403, 'Only authority can verify');
  const doc = await RoadAlert.findByIdAndUpdate(req.params.id, {
    isVerified: true,
    verifiedAt: new Date(),
    verifiedBy: req.user._id
  }, { new: true })
    .populate('createdBy', 'username fullName role')
    .populate('verifiedBy', 'username fullName role');
  if (!doc) throw new ApiError(404, 'Not found');
  return res.status(200).json(new ApiResponse(200, doc, 'Verified'));
});

// Delete (owner or authority)
export const deleteRoadAlert = asyncHandler(async (req, res) => {
  const doc = await RoadAlert.findById(req.params.id);
  if (!doc) throw new ApiError(404, 'Not found');
  const isAuthority = AUTHORITY_ROLES.includes(req.user.role);
  const isOwner = doc.createdBy.toString() === req.user._id.toString();
  if (!isAuthority && !isOwner) throw new ApiError(403, 'Not allowed');
  await doc.deleteOne();
  return res.status(200).json(new ApiResponse(200, {}, 'Road alert deleted'));
});

// Simple voting (no per-user uniqueness yet)
export const upvoteRoadAlert = asyncHandler(async (req, res) => {
  const updated = await RoadAlert.findByIdAndUpdate(
    req.params.id,
    { $inc: { upvotes: 1 } },
    { new: true }
  );
  if (!updated) throw new ApiError(404, 'Not found');
  return res.status(200).json(new ApiResponse(200, updated, 'Upvoted'));
});

export const downvoteRoadAlert = asyncHandler(async (req, res) => {
  const updated = await RoadAlert.findByIdAndUpdate(
    req.params.id,
    { $inc: { downvotes: 1 } },
    { new: true }
  );
  if (!updated) throw new ApiError(404, 'Not found');
  return res.status(200).json(new ApiResponse(200, updated, 'Downvoted'));
});
