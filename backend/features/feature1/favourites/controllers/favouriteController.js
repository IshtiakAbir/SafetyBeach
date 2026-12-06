import mongoose from 'mongoose';
import Favourite from '../models/Favourite.js';
import Location from '../../../../models/Location.js';

/**
 * GET /api/feature1/favourites
 * Protected. Returns all saved favourites for the authenticated user.
 * Populates full location data.
 *
 * Query params:
 *   category — filter by location category
 *   search   — search within saved locations
 */
export const getFavourites = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { category, search } = req.query;

    // Build a Mongoose query that populates and then filters
    let query = Favourite.find({ user: userId })
      .populate({
        path: 'location',
        match: { isActive: true },
        select: '-__v',
      })
      .sort({ createdAt: -1 })
      .lean();

    let favourites = await query;

    // Filter out items where location was not found (deleted/inactive)
    favourites = favourites.filter((f) => f.location != null);

    // Apply category filter
    if (category) {
      favourites = favourites.filter((f) => f.location.category === category);
    }

    // Apply search filter
    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      favourites = favourites.filter(
        (f) =>
          f.location.name.toLowerCase().includes(q) ||
          f.location.district?.toLowerCase().includes(q) ||
          f.location.shortDescription?.toLowerCase().includes(q) ||
          f.location.tags?.some((t) => t.toLowerCase().includes(q))
      );
    }

    // Category counts from full (unfiltered) saved set
    const allFavourites = await Favourite.find({ user: userId })
      .populate({ path: 'location', match: { isActive: true }, select: 'category' })
      .lean();

    const counts = { Beach: 0, Hotel: 0, Restaurant: 0, 'Tourist Attraction': 0 };
    allFavourites.forEach((f) => {
      if (f.location?.category && counts[f.location.category] !== undefined) {
        counts[f.location.category]++;
      }
    });

    res.json({
      success: true,
      data: favourites.map((f) => ({
        favouriteId: f._id,
        savedAt: f.createdAt,
        location: f.location,
      })),
      total: allFavourites.filter((f) => f.location != null).length,
      categoryCounts: counts,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/feature1/favourites
 * Protected. Saves a location as a favourite.
 * Body: { locationId }
 */
export const addFavourite = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { locationId } = req.body;

    if (!locationId) {
      return res.status(400).json({ success: false, message: 'locationId is required.' });
    }

    if (!mongoose.Types.ObjectId.isValid(locationId)) {
      return res.status(400).json({ success: false, message: 'Invalid location ID format.' });
    }

    // Verify location exists and is active
    const location = await Location.findOne({ _id: locationId, isActive: true }).lean();
    if (!location) {
      return res.status(404).json({ success: false, message: 'Location not found or is no longer available.' });
    }

    // Upsert — if already exists, return existing; otherwise create
    const favourite = await Favourite.findOneAndUpdate(
      { user: userId, location: locationId },
      { user: userId, location: locationId },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    ).populate({ path: 'location', select: '-__v' });

    res.status(201).json({
      success: true,
      message: `${location.name} has been saved to your favourites.`,
      data: {
        favouriteId: favourite._id,
        savedAt: favourite.createdAt,
        location: favourite.location,
      },
    });
  } catch (error) {
    // Duplicate key — already a favourite
    if (error.code === 11000) {
      return res.status(409).json({ success: false, message: 'This location is already in your favourites.' });
    }
    next(error);
  }
};

/**
 * DELETE /api/feature1/favourites/:locationId
 * Protected. Removes a saved favourite by location ID.
 * Only the owner can remove their own favourite.
 */
export const removeFavourite = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { locationId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(locationId)) {
      return res.status(400).json({ success: false, message: 'Invalid location ID format.' });
    }

    const deleted = await Favourite.findOneAndDelete({
      user: userId,
      location: locationId,
    });

    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Favourite not found or already removed.' });
    }

    res.json({ success: true, message: 'Location removed from your favourites.' });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/feature1/favourites/status/:locationId
 * Protected. Returns whether a location is saved by the current user.
 */
export const getFavouriteStatus = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { locationId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(locationId)) {
      return res.status(400).json({ success: false, message: 'Invalid location ID format.' });
    }

    const exists = await Favourite.exists({ user: userId, location: locationId });

    res.json({ success: true, isFavourite: !!exists });
  } catch (error) {
    next(error);
  }
};
