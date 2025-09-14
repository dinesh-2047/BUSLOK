import mongoose from "mongoose";

const routeSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },

    stops: [
      {
        stop: { type: mongoose.Schema.Types.ObjectId, ref: "Stop" },
        order: { type: Number, required: true },
        time: { type: String, required: true }, // e.g., "08:30" — time when bus reaches this stop
        distanceFromStartKm: { type: Number, default: 0 }
      },
    ],

    sourceTime: {
      type: String, // e.g. "08:00"
      required: true,
    },

    destinationTime: {
      type: String, // e.g. "10:00"
      required: true,
    },
    reachTime: {
      type: String, // duplicate/alias for destination for frontend form convenience
    },

    distance: {
      type: Number, // total route distance km
      default: 0,
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

export const Route = mongoose.model("Route", routeSchema);
