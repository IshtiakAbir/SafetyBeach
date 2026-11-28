import mongoose from 'mongoose';

const subSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    beaches: [String]
  },
  { timestamps: true }
);

export default mongoose.model('F2Subscriber', subSchema);
