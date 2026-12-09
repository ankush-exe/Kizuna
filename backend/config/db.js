import mongoose from 'mongoose';

const connectDB = async () => {
  const mongoUri = process.env.MONGODB_URI;

  if (!mongoUri) {
    throw new Error('MONGODB_URI is not configured. Add it to your environment.');
  }

  await mongoose.connect(mongoUri);
  console.log('MongoDB connected.');
};

export default connectDB;
