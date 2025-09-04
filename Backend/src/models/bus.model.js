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
      required: true,
    },
    driver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User", // reference to User (role: driver)
      required: true,
    },
    conductor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User", // reference to User (role: conductor)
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
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

export const Bus = mongoose.model("Bus", busSchema);
