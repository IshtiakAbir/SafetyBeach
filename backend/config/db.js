import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

/**
 * Connect to MongoDB Atlas (CSE471 Cluster0 / cse471_db)
 * Reads MONGO_URI from environment variables.
 * Safe error handling prevents exposing credentials in error logs.
 */
const connectDB = async () => {
  try {
    const mongoUri = process.env.MONGO_URI;

    if (!mongoUri) {
      console.warn('⚠️  [MongoDB Warning]: MONGO_URI is not set in backend/.env.');
      console.warn('⚠️  Database operations requiring persistence will wait until MONGO_URI is configured.');
      return false;
    }

    const conn = await mongoose.connect(mongoUri, {
      dbName: 'cse471_db', // Ensure explicitly connected to cse471_db
      autoIndex: true
    });

    console.log(`✅ [MongoDB Connected]: Host=${conn.connection.host} | DB=${conn.connection.name}`);
    return true;
  } catch (error) {
    console.error('❌ [MongoDB Connection Error]: Could not connect to MongoDB Atlas.');
    console.error(`❌ Details: ${error.message}`);
    return false;
  }
};

export default connectDB;
