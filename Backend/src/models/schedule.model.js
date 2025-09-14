import mongoose from 'mongoose';

const perStopTimeSchema = new mongoose.Schema({
  stop: { type: mongoose.Schema.Types.ObjectId, ref: 'Stop', required: true },
  order: { type: Number, required: true },
  arrivalTime: { type: String, required: true }, // HH:mm
  distanceFromStartKm: { type: Number, required: true },
}, { _id: false });

const scheduleSchema = new mongoose.Schema({
  route: { type: mongoose.Schema.Types.ObjectId, ref: 'Route', required: true },
  label: { type: String, trim: true },
  startTime: { type: String, required: true },
  endTime: { type: String, required: true },
  perStop: [perStopTimeSchema],
  totalDistanceKm: { type: Number, required: true },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

export const Schedule = mongoose.model('Schedule', scheduleSchema);