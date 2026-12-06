
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

const connectDB = async () => {
  try {
    const mongoUri = process.env.MONGO_URI;

    if (!mongoUri) {
      console.error('MongoDB Error: MONGO_URI is missing from backend/.env');
      return false;
    }

    const conn = await mongoose.connect(mongoUri, {
      dbName: 'cse471_db',
      autoIndex: true,
      serverSelectionTimeoutMS: 10000
    });

    console.log('MongoDB Connected Successfully!');
    console.log('Host:', conn.connection.host);
    console.log('Database:', conn.connection.name);

    return true;

  } catch (error) {
    console.error('MongoDB Error Name:', error.name);
    console.error('MongoDB Error Code:', error.code);
    console.error('MongoDB Error Message:', error.message);

    return false;
  }
};

export default connectDB;
