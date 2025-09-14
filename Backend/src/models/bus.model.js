import mongoose from "mongoose";

const busSchema = new mongoose.Schema(
  {
    number: {
      type: String,
      required: [true, "Bus number is required"],
      unique: true,
      trim: true,
    },
    route: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Route",
      required: false,
    },
    driver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: false,
    },
    conductor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: false,
    },
    busStand: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Stop',
      required: true,
    },
    capacity: {
      type: Number,
      default: 50,
    },
    currentLocation: {
      lat: { type: Number },
      lng: { type: Number },
      updatedAt: { type: Date },
    },
    heading: { type: Number, default: 0 }, // degrees 0-359
    trail: {
      type: [
        {
          lat: { type: Number },
          lng: { type: Number },
          ts: { type: Date, default: Date.now }
        }
      ],
      default: []
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    delay: {
      type: Number, // delay in minutes
      default: 0,
    },
    rideActive: { type: Boolean, default: false },
    passengerCount: { type: Number, default: 0 },
    passengerLevel: { type: String, enum: ['low','moderate','full',''], default: '' },
    startedAt: { type: Date },
    endedAt: { type: Date },
    lastCondition: { type: String, default: '' },
    startDelayMinutes: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const Bus = mongoose.model("Bus", busSchema);
