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
import { ensurePunjabStops } from './controllers/stop.controller.js';
import routeRouter from './routes/route.routes.js'
import busRouter from './routes/bus.routes.js'
import complaintRouter from './routes/complaint.routes.js'
import systemRouter from './routes/system.routes.js'
import roadAlertRouter from './routes/roadAlert.routes.js'
import scheduleRouter from './routes/schedule.routes.js'
import driverRouter from './routes/driver.routes.js'
import conductorRouter from './routes/conductor.routes.js'
import rewardsRouter from './routes/rewards.routes.js'
import { autoUnassignSweep } from './controllers/bus.controller.js';


//routes declaration 
app.use("/api/v1/users", userRouter);
app.use("/api/v1/stops", stopRouter);
app.use("/api/v1/routes", routeRouter);
app.use("/api/v1/buses", busRouter);
app.use("/api/v1/complaints", complaintRouter);
app.use("/api/v1/system", systemRouter);
app.use("/api/v1/road-alerts", roadAlertRouter);
app.use("/api/v1/schedules", scheduleRouter);
app.use("/api/v1/driver", driverRouter);
app.use("/api/v1/conductor", conductorRouter);
app.use("/api/v1/rewards", rewardsRouter);

// Seed Punjab stops on server start
ensurePunjabStops().then(() => {
    console.log("Punjab stops ensured in DB");
});

// periodic unassign sweep every 2 minutes
setInterval(() => {
    autoUnassignSweep().catch(err => console.error('Auto unassign sweep error', err));
}, 120000);


// Global error handler
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
    const status = err.statusCode || 500;
    if (status === 500) {
        console.error('InternalError:', err.stack || err);
    }
    return res.status(status).json({
        statusCode: status,
        success: false,
        message: err.message || 'Internal Server Error',
        errors: err.errors || [],
    });
});



export {app}