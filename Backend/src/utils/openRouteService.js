import axios from "axios";

export const getORSMatrix = async (locations) => {
  // locations: array of [lng, lat] pairs
  const apiKey = process.env.OPENROUTESERVICE_API_KEY;
  const url = "https://api.openrouteservice.org/v2/matrix/driving-car";
  const body = {
    locations,
    metrics: ["distance", "duration"],
    units: "km"
  };
  const headers = {
    "Authorization": apiKey,
    "Content-Type": "application/json"
  };
  const response = await axios.post(url, body, { headers });
  return response.data;
};
