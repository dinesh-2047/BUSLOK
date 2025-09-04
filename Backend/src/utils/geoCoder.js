import fetch from "node-fetch";
import { ApiError } from "../utils/ApiError.js";

// Get lat/lng using OpenStreetMap Nominatim API
export const getCoordinates = async (placeName, pincode = "") => {
  // Build query with pincode if available
  let query = `${placeName} ${pincode} India`;
  let url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
    query
  )}`;

  const response = await fetch(url, {
    headers: { "User-Agent": "bus-tracking-app" }, // required by Nominatim
  });

  let data = await response.json();

  // If no result, retry without pincode
  if (!data || !data.length) {
    query = `${placeName} India`;
    url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
      query
    )}`;

    const retryResponse = await fetch(url, {
      headers: { "User-Agent": "bus-tracking-app" },
    });

    data = await retryResponse.json();

    if (!data || !data.length) {
      throw new ApiError(400, "Coordinates not found for given place");
    }
  }

  return {
    lat: parseFloat(data[0].lat),
    lng: parseFloat(data[0].lon),
    displayName: data[0].display_name,
  };
};
