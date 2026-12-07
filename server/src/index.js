import 'dotenv/config';
import http from 'http';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';

import authRoutes from './routes/auth.js';
import userRoutes from './routes/users.js';
import bookingRoutes from './routes/bookings.js';
import adminRoutes from './routes/admin.js';
import { servicesRouter, providersRouter } from './routes/catalog.js';
import { errorHandler } from './middleware/auth.js';
import { initSocket } from './socket.js';
import { User } from './models/index.js';
import { seedDatabase } from './seed.js';

process.env.JWT_SECRET ||= 'dev-secret-change-me';
const PORT = process.env.PORT || 5000;
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';
const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function createApp() {
  const app = express();
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(cors({ origin: CLIENT_URL.split(','), credentials: true }));
  app.use(express.json({ limit: '1mb' }));
  if (process.env.NODE_ENV !== 'test') app.use(morgan('dev'));
  app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

  app.get('/api/health', (_req, res) => res.json({ ok: true, db: mongoose.connection.readyState === 1 }));
  app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, max: 200 }), authRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/services', servicesRouter);
  app.use('/api/providers', providersRouter);
  app.use('/api/bookings', bookingRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api', (_req, res) => res.status(404).json({ message: 'Route not found' }));

  // Optional single-port production mode: serve the built React app (client/dist)
  const dist = path.join(__dirname, '..', '..', 'client', 'dist');
  if (fs.existsSync(path.join(dist, 'index.html'))) {
    app.use(express.static(dist));
    app.get('*', (_req, res) => res.sendFile(path.join(dist, 'index.html')));
  }
  app.use(errorHandler);
  return app;
}

async function start() {
  const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/domestic-gap';
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
  } catch (e) {
    console.error(`\n❌ Could not connect to MongoDB at ${uri}\n   ${e.message}\n   Start MongoDB locally or set MONGO_URI (e.g. MongoDB Atlas).\n`);
    process.exit(1);
  }
  console.log('✅ MongoDB connected');
  await User.init();
  if ((await User.estimatedDocumentCount()) === 0) {
    const demoData = process.env.SEED_DEMO !== 'false';
    console.log(`🌱 Empty database – seeding ${demoData ? 'demo' : 'production'} data…`);
    await seedDatabase({ demoData });
    if (demoData) {
      console.log('   admin@domesticgap.com / Admin@123 · customer@demo.com / Password@123 · provider@demo.com / Password@123');
    }
  }
  const server = http.createServer(createApp());
  initSocket(server, CLIENT_URL.split(','));
  server.listen(PORT, () => console.log(`🚀 API + Socket.IO on http://localhost:${PORT}`));
}
if (process.env.NODE_ENV !== "test") start();
