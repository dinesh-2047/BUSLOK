import mongoose, { Schema } from 'mongoose';

const timingSchema = new Schema(
  {
    from: { type: Date, required: true },
    to: { type: Date, required: true }
  },
  { _id: false }
);

const roadAlertSchema = new Schema(
  {
    reason: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    location: { type: String, required: true, index: true },
    coordinates: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], default: undefined } // [lng, lat]
    },
    severity: { type: String, enum: ['low', 'medium', 'high'], default: 'low', index: true },
    timing: { type: timingSchema, required: true },
    image: { type: String },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    isVerified: { type: Boolean, default: false, index: true },
    verifiedAt: { type: Date },
    verifiedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    upvotes: { type: Number, default: 0 },
    downvotes: { type: Number, default: 0 },
    commentsCount: { type: Number, default: 0 }
  },
  { timestamps: true }
);

roadAlertSchema.index({ location: 'text', reason: 'text', description: 'text' });

export const RoadAlert = mongoose.model('RoadAlert', roadAlertSchema);
