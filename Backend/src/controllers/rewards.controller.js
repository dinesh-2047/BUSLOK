import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { Points } from '../models/points.model.js';
import { Reward, ClaimedReward } from '../models/reward.model.js';
import { Complaint } from '../models/complaint.model.js';

// Sum user points
export const getMyPoints = asyncHandler(async (req, res) => {
  const agg = await Points.aggregate([
    { $match: { user: req.user._id } },
    { $group: { _id: '$user', total: { $sum: '$points' } } },
  ]);
  const total = agg?.[0]?.total || 0;
  return res.status(200).json(new ApiResponse(200, { total }, 'Points summary'));
});

// List active rewards
export const listRewards = asyncHandler(async (_req, res) => {
  const rewards = await Reward.find({ active: true }).sort({ costPoints: 1 });
  return res.status(200).json(new ApiResponse(200, rewards, 'Rewards list'));
});

// Claim a reward (deduct points by creating a negative entry)
export const claimReward = asyncHandler(async (req, res) => {
  const { rewardId } = req.body;
  if (!rewardId) throw new ApiError(400, 'rewardId required');
  const reward = await Reward.findById(rewardId);
  if (!reward || !reward.active) throw new ApiError(404, 'Reward not available');
  const agg = await Points.aggregate([
    { $match: { user: req.user._id } },
    { $group: { _id: '$user', total: { $sum: '$points' } } },
  ]);
  const total = agg?.[0]?.total || 0;
  if (total < reward.costPoints) throw new ApiError(400, 'Not enough points');
  await Points.create({ user: req.user._id, points: -reward.costPoints, source: 'ticket', meta: { reason: 'reward-claim', reward: reward._id } });
  const claim = await ClaimedReward.create({ user: req.user._id, reward: reward._id, costPoints: reward.costPoints, status: 'pending' });
  return res.status(200).json(new ApiResponse(200, { claimId: claim._id }, 'Reward claimed. Pending approval'));
});

// My claimed rewards
export const myClaims = asyncHandler(async (req, res) => {
  const claims = await ClaimedReward.find({ user: req.user._id }).populate('reward').sort({ createdAt: -1 });
  return res.status(200).json(new ApiResponse(200, claims, 'My claims'));
});

// (Optional) My complaints
export const myComplaints = asyncHandler(async (req, res) => {
  const items = await Complaint.find({ userId: req.user._id }).sort({ createdAt: -1 });
  return res.status(200).json(new ApiResponse(200, items, 'My complaints'));
});

// Ticket verification result posted from frontend OCR (trust-light)
export const awardTicketPoints = asyncHandler(async (req, res) => {
  const { points, meta } = req.body;
  if (!points || points <= 0) throw new ApiError(400, 'points must be > 0');
  await Points.create({ user: req.user._id, points, source: 'ticket', meta });
  return res.status(200).json(new ApiResponse(200, { points }, 'Points added'));
});
