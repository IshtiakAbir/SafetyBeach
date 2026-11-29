import mongoose from 'mongoose';
import Location from '../models/Location.js';
import Favourite from '../features/feature1/favourites/models/Favourite.js';

/**
 * GET /api/locations
 * Public. Returns active locations with optional filtering, search, and pagination.
 *
 * Query params:
 *   category    — 'Beach' | 'Hotel' | 'Restaurant' | 'Tourist Attraction'
 *   district    — string
 *   search      — full-text search query
 *   sort        — 'name_asc' | 'newest' (default: newest)
 *   page        — integer (default: 1)
 *   limit       — integer (default: 20, max: 50)
 */
export const getLocations = async (req, res, next) => {
  try {
    const {
      category,
      district,
      search,
      sort = 'newest',
      page = 1,
      limit = 20,
    } = req.query;

    const filter = { isActive: true };

    if (category) {
      const validCategories = ['Beach', 'Hotel', 'Restaurant', 'Tourist Attraction'];
      if (!validCategories.includes(category)) {
        return res.status(400).json({ success: false, message: 'Invalid category value.' });
      }
      filter.category = category;
    }

    if (district) {
      filter.district = { $regex: district, $options: 'i' };
    }

    if (search && search.trim()) {
      filter.$text = { $search: search.trim() };
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    let sortObj = {};
    if (sort === 'name_asc') sortObj = { name: 1 };
    else sortObj = { createdAt: -1 };

    const [locations, total] = await Promise.all([
      Location.find(filter)
        .sort(sortObj)
        .skip(skip)
        .limit(limitNum)
        .select('-__v')
        .lean(),
      Location.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: locations,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        pages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/locations/:id
 * Public. Returns a single location by MongoDB ObjectId.
 */
export const getLocationById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid location ID format.' });
    }

    const location = await Location.findOne({ _id: id, isActive: true })
      .select('-__v')
      .lean();

    if (!location) {
      return res.status(404).json({ success: false, message: 'Location not found.' });
    }

    res.json({ success: true, data: location });
  } catch (error) {
    next(error);
  }
};
