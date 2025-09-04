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

    const stop = Stop.findById(id);
    if(!stop) {
      throw new ApiError(404, "stop not exists");
    }
    res.json(new ApiResponse(200, stop, "stop fetched successfully "));

    
})





// Update Stop
export const updateStop = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { name, pinCode } = req.body;

  const {lat , lng} = getCoordinates(name , pinCode);
  if(!lat || !lng) throw new ApiError(400, "Place name is not in API")
    

  const stop = await Stop.findByIdAndUpdate(
    id,
    { name, lat, lng },
    { new: true }
  );

  if (!stop) throw new ApiError(404, "Stop not found");

  res.json(new ApiResponse(200, stop, "Stop updated successfully"));
});

// Delete Stop
export const deleteStop = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const stop = await Stop.findByIdAndDelete(id);

  if (!stop) throw new ApiError(404, "Stop not found");

  res.json(new ApiResponse(200, stop, "Stop deleted successfully"));
});
