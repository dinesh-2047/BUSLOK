import { Complaint } from '../models/complaint.model.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { uploadOnCloudinary } from '../utils/cloudinary.js';
import fs from 'fs';

// Create a new complaint
const createComplaint = asyncHandler(async (req, res) => {
  let audioUrl = null;
  let itemPhotoUrl = null;
  // Upload audio if present
  if (req.files?.audioRecording?.length > 0) {
    const audioUpload = await uploadOnCloudinary(req.files.audioRecording[0].path);
    if (audioUpload?.secure_url) {
      audioUrl = audioUpload.secure_url;
    }
  }
  // Upload item photo if present
  if (req.files?.itemPhoto?.length > 0) {
    const photoUpload = await uploadOnCloudinary(req.files.itemPhoto[0].path);
    if (photoUpload?.secure_url) {
      itemPhotoUrl = photoUpload.secure_url;
    }
  }

  // Merge URLs into request body
  const complaintData = { ...req.body, userId: req.user._id };
  if (audioUrl) complaintData.audioRecording = audioUrl;
  if (itemPhotoUrl) complaintData.itemPhoto = itemPhotoUrl;

  const complaint = await Complaint.create(complaintData);
  return res.status(201).json(new ApiResponse(201, complaint, 'Complaint created successfully'));
});

// Update a complaint by ID (only owner can update, with file upload support)
const updateComplaint = asyncHandler(async (req, res) => {
  let audioUrl = null;
  let itemPhotoUrl = null;
  // Upload audio if present
  if (req.files?.audioRecording?.length > 0) {
    const audioUpload = await uploadOnCloudinary(req.files.audioRecording[0].path);
    if (audioUpload?.secure_url) {
      audioUrl = audioUpload.secure_url;
    }
  }
  // Upload item photo if present
  if (req.files?.itemPhoto?.length > 0) {
    const photoUpload = await uploadOnCloudinary(req.files.itemPhoto[0].path);
    if (photoUpload?.secure_url) {
      itemPhotoUrl = photoUpload.secure_url;
    }
  }

  // Build update object
  const updateData = { ...req.body };
  if (audioUrl) updateData.audioRecording = audioUrl;
  if (itemPhotoUrl) updateData.itemPhoto = itemPhotoUrl;

  const complaint = await Complaint.findOneAndUpdate(
    { _id: req.params.id, userId: req.user._id },
    updateData,
    { new: true }
  );
  if (!complaint) throw new ApiError(403, 'Not authorized or complaint not found');
  return res.status(200).json(new ApiResponse(200, complaint, 'Complaint updated successfully'));
});

// Delete a complaint by ID (only owner can delete)
const deleteComplaint = asyncHandler(async (req, res) => {
  const complaint = await Complaint.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
  if (!complaint) throw new ApiError(403, 'Not authorized or complaint not found');
  return res.status(200).json(new ApiResponse(200, {}, 'Complaint deleted successfully'));
});

// Get a single complaint by ID
const getComplaint = asyncHandler(async (req, res) => {
  const complaint = await Complaint.findById(req.params.id);
  if (!complaint) throw new ApiError(404, 'Complaint not found');
  return res.status(200).json(new ApiResponse(200, complaint, 'Complaint fetched successfully'));
});

// Get all complaints
const getAllComplaints = asyncHandler(async (req, res) => {
  const complaints = await Complaint.find().sort({ createdAt: -1 });
  return res.status(200).json(new ApiResponse(200, complaints, 'All complaints fetched successfully'));
});

// Admin: update complaint status
 const updateComplaintStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  const allowed = ['pending','in-progress','resolved','rejected'];
  if (!allowed.includes(status)) throw new ApiError(400,'Invalid status');
  const updated = await Complaint.findByIdAndUpdate(id, { status }, { new: true });
  if (!updated) throw new ApiError(404,'Complaint not found');
  return res.status(200).json(new ApiResponse(200, updated, 'Status updated'));
});

export {
  createComplaint,
  updateComplaint,
  deleteComplaint,
  getComplaint,
  getAllComplaints,
  updateComplaintStatus
};



