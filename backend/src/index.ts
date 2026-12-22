import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import os from 'os';

import authRoutes from './routes/auth';
import dashboardRoutes from './routes/dashboard';
import parkingRoutes from './routes/parking';
import vehicleRoutes from './routes/vehicles';
import sessionRoutes from './routes/sessions';
import bookingRoutes from './routes/bookings';
import pricingRoutes from './routes/pricing';
import reportRoutes from './routes/reports';
import userRoutes from './routes/users';

const app = express();
const PORT = Number(process.env.PORT || 5000);
const LAN_MODE = process.env.LAN_MODE === 'true';
const HOST = LAN_MODE ? '0.0.0.0' : '127.0.0.1';

app.use(cors());
app.use(express.json());

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', app: 'ParkEase', timestamp: new Date().toISOString() });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/parking', parkingRoutes);
app.use('/api/vehicles', vehicleRoutes);
app.use('/api/sessions', sessionRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/pricing', pricingRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/users', userRoutes);

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found' });
});

// Serve built React frontend in production
const frontendDist = path.resolve(__dirname, '../../frontend/dist');
if (fs.existsSync(frontendDist)) {
  app.use(express.static(frontendDist));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(frontendDist, 'index.html'));
  });
}

function getLocalIp(): string | null {
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        return net.address;
      }
    }
  }
  return null;
}

app.listen(PORT, HOST, () => {
  console.log(`\n🚗 ParkEase Server running at http://localhost:${PORT}`);
  if (LAN_MODE) {
    const ip = getLocalIp();
    if (ip) {
      console.log(`📡 LAN Demo Mode enabled: http://${ip}:${PORT}`);
    }
  }
});
