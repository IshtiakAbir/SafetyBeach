import mongoose from 'mongoose';

const { Schema, model } = mongoose;

/**
 * Favourite Model — Member 1 (Feature 1)
 * Collection: favourites (in cse471_db)
 *
 * Associates an authenticated user with a saved Location.
 * Compound unique index on (user, location) prevents duplicates.
 */
const favouriteSchema = new Schema(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
    },
    location: {
      type: Schema.Types.ObjectId,
      ref: 'Location',
      required: [true, 'Location reference is required'],
    },
  },
  {
    timestamps: true,
    collection: 'favourites',
  }
);

// Prevent duplicate favourites per user/location pair
favouriteSchema.index({ user: 1, location: 1 }, { unique: true });
// Allow fast lookup of all favourites for a user
favouriteSchema.index({ user: 1, createdAt: -1 });

const Favourite = model('Favourite', favouriteSchema);

export default Favourite;
