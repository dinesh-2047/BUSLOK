import { Stop } from "../models/stop.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { getCoordinates } from "../utils/geoCoder.js";

// Create Stop
export const addStop = asyncHandler(async (req, res) => {
   if(req?.user?.role !== "admin"){
      throw new ApiError(400, "You are not admin ")
   }


  const { name,  pinCode } = req.body;

  if (!name || !pinCode) {
    throw new ApiError(400, "Name,  and PinCode are required");
  }


  const {lat , lng} = await getCoordinates(name , pinCode);
  console.log(lat, lng);
  if(!lat || !lng){
    
     throw new ApiError(400, "Place name is not in API")
  }
    


  const stop = await Stop.create({ name, lat, lng });

  res
    .status(201)
    .json(new ApiResponse(201, stop, "Stop created successfully"));
});

// Get all Stops
export const getAllStops = asyncHandler(async (req, res) => {
  const stops = await Stop.find();
  res.json(new ApiResponse(200, stops, "Stops fetched successfully"));
});


export const getStopById = asyncHandler(async(req, res) => {
    const {id} = req.params;
    const stop = await Stop.findById(id);
    if(!stop) {
      throw new ApiError(404, "stop not exists");
    }
    res.json(new ApiResponse(200, stop, "stop fetched successfully "));
})





// Update Stop
export const updateStop = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { name, pinCode } = req.body;
  const {lat , lng} = await getCoordinates(name , pinCode);
  if(!lat || !lng) throw new ApiError(400, "Place name is not in API")
  const stop = await Stop.findByIdAndUpdate(
    id,
    { name, lat, lng },
    { new: true }
  );
  if (!stop) throw new ApiError(404, "Stop not found");
  res.json(new ApiResponse(200, stop, "Stop updated successfully"));
});

// Dummy Punjab stops for selector (run once on server start or via endpoint)
export const ensurePunjabStops = async () => {
  const punjabStops = [
    { name: "Amritsar Bus Stand", lat: 31.633979, lng: 74.872264 },
    { name: "Jalandhar Bus Stand", lat: 31.326015, lng: 75.576180 },
    { name: "Ludhiana Bus Stand", lat: 30.900965, lng: 75.857277 },
    { name: "Patiala Bus Stand", lat: 30.339780, lng: 76.386880 },
    { name: "Bathinda Bus Stand", lat: 30.211481, lng: 74.945473 },
    { name: "Ferozepur Bus Stand", lat: 30.925110, lng: 74.613110 },
    { name: "Hoshiarpur Bus Stand", lat: 31.532400, lng: 75.912200 },
    { name: "Pathankot Bus Stand", lat: 32.265388, lng: 75.646873 },
    { name: "Moga Bus Stand", lat: 30.816460, lng: 75.171709 },
    { name: "Kapurthala Bus Stand", lat: 31.380109, lng: 75.381013 }
  ];
  for (const s of punjabStops) {
    const exists = await Stop.findOne({ name: s.name });
    if (!exists) {
      await Stop.create(s);
    }
  }
};

// Delete Stop
export const deleteStop = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const stop = await Stop.findByIdAndDelete(id);

  if (!stop) throw new ApiError(404, "Stop not found");

  res.json(new ApiResponse(200, stop, "Stop deleted successfully"));
});
