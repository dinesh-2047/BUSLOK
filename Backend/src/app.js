import {} from 'dotenv/config';
import express from "express";
import cors from "cors"; 
import cookieParser from "cookie-parser";
const app = express();


app.use(cors({
    origin:process.env.CORS_ORIGIN,
    credentials: true,
}))


app.use(express.json({limit:"16kb"}));

app.use(express.urlencoded({extended:true, limit:"16kb"}))

app.use(express.static("public"))

app.use(cookieParser())



//routes import

import userRouter from './routes/user.routes.js'
import stopRouter from './routes/stop.routes.js'
import routeRouter from './routes/route.routes.js'
import busRouter from './routes/bus.routes.js'
import complaintRouter from './routes/complaint.routes.js'


//routes declaration 
app.use("/api/v1/users", userRouter);
app.use("/api/v1/stops", stopRouter);
app.use("/api/v1/routes", routeRouter);
app.use("/api/v1/buses", busRouter);
app.use("/api/v1/complaints", complaintRouter);



export {app}