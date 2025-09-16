import mongoose from 'mongoose';

const pointsSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  points: { type: Number, required: true, min: 0 },
  source: { type: String, enum: ['ticket','bonus','admin'], default: 'ticket' },
  meta: { type: mongoose.Schema.Types.Mixed },
}, { timestamps: true });

export const Points = mongoose.model('Points', pointsSchema);
