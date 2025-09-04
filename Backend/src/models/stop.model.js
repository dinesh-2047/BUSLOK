import mongoose from "mongoose";

const stopSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Stop name is required"],
      trim: true,
    },
    lat: {
      type: Number,
      required: [true, "Latitude is required"],
    },
    lng: {
      type: Number,
      required: [true, "Longitude is required"],
    },
  },
  { timestamps: true }
);

export const Stop = mongoose.model("Stop", stopSchema);
