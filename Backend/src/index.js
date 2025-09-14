import { app } from "./app.js";
import connectDB from "./db/db.js";
import http from 'http';
import { Server } from 'socket.io';
import { Bus } from './models/bus.model.js';
import { Route } from './models/route.model.js';
import { Stop } from './models/stop.model.js';
const PORT = process.env.PORT;


connectDB()
.then(() =>{
   app.on("error", (error) => {
      console.log("ERRR", error);
      throw error
   })

        const server = http.createServer(app);
        const io = new Server(server, {
            cors: { origin: process.env.CORS_ORIGIN?.split(',') || '*', credentials: true }
        });

        io.on('connection', (socket) => {
            // join bus specific room if provided
            socket.on('join-bus', (busId) => {
                if (busId) socket.join(`bus:${busId}`);
            });
            // location update from driver client
            socket.on('bus-location', async (payload, ack) => {
                try {
                    console.log('[socket] bus-location payload received', payload);
                    if (payload?.busId && typeof payload.lat === 'number' && typeof payload.lng === 'number') {
                        const bus = await Bus.findById(payload.busId).populate({ path: 'route', populate: { path: 'stops.stop' } });
                        if (!bus) {
                            console.warn('[socket] bus-location: bus not found', payload.busId);
                            ack && ack({ ok: false, reason: 'bus-not-found' });
                            return;
                        }
                        // compute heading from last trail point if exists
                        let heading = bus.heading || 0;
                        const lastPoint = bus.trail && bus.trail.length ? bus.trail[bus.trail.length - 1] : null;
                        if (lastPoint && lastPoint.lat !== undefined) {
                            const dy = payload.lat - lastPoint.lat;
                            const dx = payload.lng - lastPoint.lng;
                            if (dx !== 0 || dy !== 0) {
                                heading = (Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360;
                            }
                        }
                        console.log('[socket] computed heading', heading);
                        bus.currentLocation = { lat: payload.lat, lng: payload.lng, updatedAt: new Date() };
                        bus.heading = heading;
                        // push to trail (limit 100 points)
                        if (!Array.isArray(bus.trail)) {
                            console.warn('[socket] bus.trail not array, reinitializing');
                            bus.trail = [];
                        }
                        bus.trail.push({ lat: payload.lat, lng: payload.lng });
                        if (bus.trail.length > 100) bus.trail = bus.trail.slice(bus.trail.length - 100);
                        // delay calculation vs nearest stop
                        let delay = 0;
                        if (bus.route && bus.route.stops?.length) {
                            let minDist = Infinity; let nearestStop = null;
                            for (const s of bus.route.stops) {
                                const st = s.stop; if (!st) continue;
                                const d = Math.hypot(st.lat - payload.lat, st.lng - payload.lng);
                                if (d < minDist) { minDist = d; nearestStop = s; }
                            }
                            if (nearestStop) {
                                const now = new Date();
                                const [h,m] = nearestStop.time.split(':').map(Number);
                                const sched = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m);
                                delay = Math.round((now - sched)/60000);
                            }
                        }
                        bus.delay = delay;
                        await bus.save();
                        const enriched = { busId: bus.id, lat: payload.lat, lng: payload.lng, heading, delay };
                        io.to(`bus:${payload.busId}`).emit('bus-location', enriched);
                        socket.broadcast.emit('bus-location', enriched);
                        console.log('[socket] bus-location broadcasted', enriched);
                        ack && ack({ ok: true });
                    } else {
                        console.warn('[socket] bus-location ignored invalid payload');
                        ack && ack({ ok: false, reason: 'invalid-payload' });
                    }
                } catch (e) {
                    console.error('bus-location handler error', e.message);
                    ack && ack({ ok: false, reason: 'exception', error: e.message });
                }
            });
        });

        server.listen(PORT, () => {
            console.log('HTTP & Socket server listening on', PORT);
        });
})
.catch((err) => {
    console.Console.log("MongoDB Connection failed !!!", err)
})