import mongoose from 'mongoose';

const complaintSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  type: {
    type: String,
    enum: ['lost-and-found', 'bad-behavior', 'road-complaint', 'other'],
    required: true
  },
  fullName: {
    type: String,
    required: true
  },
  description: {
    type: String,
    required: true
  },
  itemPhoto: {
    type: String // URL or path to the uploaded image
  },
  audioRecording: {
    type: String // URL or path to the uploaded audio
  },
  busNumber: {
    type: String
  },
  place: {
    type: String,
    required: true
  },
  busRoute: {
    type: String
  },
  busTiming: {
    type: String
  },
  status: {
    type: String,
    enum: ['pending', 'in-progress', 'resolved', 'rejected'],
    default: 'pending'
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
 }, {timestamps: true});

export const Complaint = mongoose.model("Complaint", complaintSchema);
