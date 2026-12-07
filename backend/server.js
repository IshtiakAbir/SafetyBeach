
import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import mongoose from 'mongoose';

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

const app = express();

// Trust Render's reverse proxy
app.set('trust proxy', 1);

// CORS Configuration
const normalizedClientUrl = (process.env.CLIENT_URL || '').replace(/\/+$/, '');

const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:5174',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:5174',
  normalizedClientUrl
].filter(Boolean);

app.use(cors((req, callback) => {
  const origin = req.header('Origin');
  const host = req.get('host');
  const sameOrigin = host ? `${req.protocol}://${host}` : null;

  if (!origin || origin === sameOrigin || allowedOrigins.includes(origin)) {
    return callback(null, {
      origin: true,
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization']
    });
  }

  return callback(new Error(`CORS blocked origin: ${origin}`));
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Database connection readiness check middleware
app.use((req, res, next) => {
  // Allow health check and non-API requests regardless of DB state
  if (req.path === '/api/health' || !req.path.startsWith('/api')) {
    return next();
  }

  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({
      success: false,
      message: 'Database is temporarily unavailable. Please try again.'
    });
  }

  next();
});

// Health Check
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'SafetyBeach API Server',
    environment: process.env.NODE_ENV || 'development',
    timestamp: new Date().toISOString(),
    database: {
      connected: mongoose.connection.readyState === 1,
      targetDatabase: 'cse471_db'
    }
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/locations', locationRoutes);  // Shared location catalogue — reusable by all members
app.use('/api/feature1', feature1Routes);
app.use('/api/feature2', feature2Routes);
app.use('/api/feature3', feature3Routes);
app.use('/api/feature4', feature4Routes);

// Ensure unknown API routes return JSON 404 before frontend fallback
app.use('/api', notFound);

// Serve built React frontend in production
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

const PORT = process.env.PORT || 5001;

const startServer = async () => {
  try {
    const isConnected = await connectDB();

    if (!isConnected) {
      console.warn('MongoDB connection is unavailable.');
    }

    app.listen(PORT, '0.0.0.0', () => {
      console.log(`SafetyBeach Backend running on port ${PORT}`);
      console.log(`Health Check: http://localhost:${PORT}/api/health`);
      console.log('Allowed frontend origins:', allowedOrigins);
    });

  } catch (error) {
    console.error('Backend startup error:', error);
    process.exit(1);
  }
};

startServer();
