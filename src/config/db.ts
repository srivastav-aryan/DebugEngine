import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/engineroom';

export async function connectDB(): Promise<void> {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log(`[db] Connected to MongoDB at ${MONGODB_URI}`);
  } catch (error) {
    console.error('[db] MongoDB connection failed:', error);
    process.exit(1);
  }
}
