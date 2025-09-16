import mongoose from 'mongoose';

const rewardSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String },
  costPoints: { type: Number, required: true, min: 1 },
  active: { type: Boolean, default: true },
}, { timestamps: true });

export const Reward = mongoose.model('Reward', rewardSchema);

const claimedRewardSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  reward: { type: mongoose.Schema.Types.ObjectId, ref: 'Reward', required: true },
  costPoints: { type: Number, required: true },
  status: { type: String, enum: ['pending','approved','rejected'], default: 'pending' },
}, { timestamps: true });

export const ClaimedReward = mongoose.model('ClaimedReward', claimedRewardSchema);
