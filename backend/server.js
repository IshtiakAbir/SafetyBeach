import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import mongoose from 'mongoose';

// Robust dotenv configuration that works regardless of process working directory
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '.env') });

import connectDB from './config/db.js';
import authRoutes from './auth/authRoutes.js';
import locationRoutes from './routes/locationRoutes.js';
import feature1Routes from './features/feature1/index.js';
import feature2Routes from './features/feature2/index.js';
import feature3Routes from './features/feature3/index.js';
import feature4Routes from './features/feature4/index.js';
import { notFound, errorHandler } from './middleware/errorMiddleware.js';

// Load environment variables
dotenv.config();

// Initialize Express app
const app = express();

// Trust Render's reverse proxy so secure cookies & protocol headers work properly
app.set('trust proxy', 1);

// CORS Configuration (strip any accidental trailing slash from CLIENT_URL)
const allowedOrigin = (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/+$/, '');
app.use(
  cors({
    origin: allowedOrigin,
    credentials: true, // Allow cookies to be sent across origins
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
  })
);

// Body Parsing Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Database connection readiness check middleware (API routes only)
app.use((req, res, next) => {
  // Allow health check and non-API static frontend requests regardless of DB state
  if (req.path === '/api/health' || !req.path.startsWith('/api')) {
    return next();
  }
  // If MongoDB is not connected (readyState !== 1)
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({
      success: false,
      message: 'Database service is temporarily initializing or unavailable. Please try again shortly.'
    });
  }
  next();
});

// Health Check Endpoint
app.get('/api/health', (req, res) => {
  const isDbConnected = mongoose.connection.readyState === 1;
  res.status(200).json({
    status: 'ok',
    service: 'SafetyBeach API Server',
    environment: process.env.NODE_ENV || 'development',
    timestamp: new Date().toISOString(),
    database: {
      connected: isDbConnected,
      targetDatabase: 'cse471_db'
    }
  });
});

// Centralized API Route Registrations
app.use('/api/auth', authRoutes);
app.use('/api/locations', locationRoutes);  // Shared location catalogue — reusable by all members
app.use('/api/feature1', feature1Routes);
app.use('/api/feature2', feature2Routes);
app.use('/api/feature3', feature3Routes);
app.use('/api/feature4', feature4Routes);

// Ensure unknown /api/* routes return JSON 404 before the frontend SPA fallback
app.use('/api', notFound);

// Serve built React frontend in production (single-service architecture)
if (process.env.NODE_ENV === 'production') {
  const frontendDistPath = path.resolve(__dirname, '..', 'frontend', 'dist');
  app.use(express.static(frontendDistPath));
  app.get('*', (req, res) => {
    res.sendFile(path.join(frontendDistPath, 'index.html'));
  });
}

// Error Handling Middlewares
app.use(notFound);
app.use(errorHandler);

// Port Configuration - strict checking with 5001 default for Windows compatibility
const PORT = process.env.PORT || 5001;

// Start server ONLY after MongoDB connection is established
const startServer = async () => {
  try {
    const isConnected = await connectDB();
    if (!isConnected) {
      console.warn('⚠️  [Server Warning]: MongoDB failed to connect on startup. Continuing in degraded mode.');
    }

    const server = app.listen(PORT, '0.0.0.0', () => {
      console.log(`🌊 [SafetyBeach API Server]: Running on port ${PORT} in ${process.env.NODE_ENV || 'development'} mode.`);
      console.log(`🔗 [API Health Check]: http://localhost:${PORT}/api/health`);
    });

    // Explicit port conflict reporting
    server.on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        console.error(`🚨 [Port Conflict Error]: Port ${PORT} is already in use by another process.`);
        console.error(`👉 Please terminate the conflicting process or verify running instances before restarting.`);
        process.exit(1);
      } else {
        console.error(`🚨 [Server Error]:`, err);
      }
    });
  } catch (error) {
    console.error('🚨 [Server Startup Error]:', error);
  }
};

startServer();

export default app;
