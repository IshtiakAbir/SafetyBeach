import mongoose from 'mongoose';
import F3SafetyGuide from '../models/SafetyGuide.js';
import F3EmergencyContact from '../models/EmergencyContact.js';
import F3ChecklistProgress from '../models/SafetyChecklistProgress.js';
import { ensureSafetyDataSeeded } from '../seed/seedSafetyData.js';

const formatGuide = (doc) => ({
  id: doc._id,
  guideNumber: doc.guideNumber ?? null,
  category: doc.category,
  title: doc.title,
  subtitle: doc.subtitle || '',
  severity: doc.severity || 'info',
  tips: doc.tips || [],
  detailedGuidance: doc.detailedGuidance || '',
  isCore: Boolean(doc.isCore),
  createdBy: doc.createdBy || null,
  createdAt: doc.createdAt,
  updatedAt: doc.updatedAt
});

const formatContact = (doc) => ({
  id: doc._id,
  contactNumberId: doc.contactNumberId ?? null,
  service_name: doc.service_name,
  contact_number: doc.contact_number,
  location: doc.location_covered,
  location_covered: doc.location_covered,
  category: doc.category || 'other',
  is_24_7: Boolean(doc.is_24_7),
  notes: doc.notes || '',
  createdAt: doc.createdAt
});

const findGuideByIdentifier = async (id) => {
  if (mongoose.Types.ObjectId.isValid(id)) {
    const byObjectId = await F3SafetyGuide.findById(id);
    if (byObjectId) return byObjectId;
  }
  if (/^\d+$/.test(String(id))) {
    return F3SafetyGuide.findOne({ guideNumber: Number(id) });
  }
  return null;
};

/**
 * GET /api/feature3/status
 */
export const getStatus = async (req, res) => {
  res.json({
    success: true,
    feature: 'feature3',
    module: 'Beach Safety Guide & Emergency Contacts',
    assignedMember: 'Member 3',
    gitBranch: 'feature/member-3',
    status: 'Active',
    endpoints: {
      safetyGuides: '/api/feature3/safety-guides',
      safetyGuideById: '/api/feature3/safety-guides/:id',
      emergencyContacts: '/api/feature3/emergency-contacts',
      checklist: '/api/feature3/checklist'
    },
    timestamp: new Date().toISOString()
  });
};

/**
 * GET /api/feature3/safety-guides
 * Supports optional ?category= and ?search= query parameters.
 */
export const getSafetyGuides = async (req, res, next) => {
  try {
    await ensureSafetyDataSeeded();

    const { category, search } = req.query;
    const filter = {};

    if (category && category !== 'all') {
      filter.category = String(category).trim().toLowerCase();
    }

    if (search && search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ title: regex }, { subtitle: regex }, { tips: regex }, { category: regex }];
    }

    const guides = await F3SafetyGuide.find(filter)
      .sort({ guideNumber: 1, createdAt: 1 })
      .lean();

    const formatted = guides.map(formatGuide);

    return res.status(200).json({
      success: true,
      status: 'success',
      total_guides: formatted.length,
      data: formatted
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/feature3/safety-guides/:id
 * Supports both MongoDB ObjectId and numeric guideNumber.
 */
export const getSafetyGuideById = async (req, res, next) => {
  try {
    await ensureSafetyDataSeeded();

    const guide = await findGuideByIdentifier(req.params.id);

    if (!guide) {
      return res.status(404).json({
        success: false,
        status: 'error',
        message: 'Guide not found.'
      });
    }

    return res.status(200).json({
      success: true,
      status: 'success',
      data: formatGuide(guide)
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/feature3/safety-guides
 * Protected. Creates a new safety guide or seasonal alert notice in MongoDB.
 */
export const createSafetyGuide = async (req, res, next) => {
  try {
    await ensureSafetyDataSeeded();

    const { category, title, subtitle = '', tips, severity = 'info', detailedGuidance = '' } = req.body || {};

    const normalizedTips = Array.isArray(tips)
      ? tips.map((t) => String(t).trim()).filter(Boolean)
      : typeof tips === 'string'
        ? tips
            .split('\n')
            .map((t) => t.trim())
            .filter(Boolean)
        : [];

    if (!category || !String(category).trim() || !title || !String(title).trim() || normalizedTips.length === 0) {
      return res.status(400).json({
        success: false,
        status: 'error',
        message: 'Missing required fields: category, title, and at least one tip are required.'
      });
    }

    const validSeverity = ['critical', 'warning', 'info'].includes(severity) ? severity : 'info';

    const latestGuide = await F3SafetyGuide.findOne({ guideNumber: { $ne: null } })
      .sort({ guideNumber: -1 })
      .select('guideNumber')
      .lean();
    const nextNumber = (latestGuide?.guideNumber || 0) + 1;

    const created = await F3SafetyGuide.create({
      guideNumber: nextNumber,
      category: String(category).trim().toLowerCase(),
      title: String(title).trim(),
      subtitle: String(subtitle || '').trim(),
      severity: validSeverity,
      tips: normalizedTips,
      detailedGuidance: String(detailedGuidance || '').trim(),
      isCore: false,
      createdBy: req.user?._id || null
    });

    const formatted = formatGuide(created);

    return res.status(201).json({
      success: true,
      status: 'success',
      guide_id: created._id,
      message: 'Safety guide created.',
      data: formatted,
      created_item: formatted
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/feature3/safety-guides/:id
 * Protected. Allows creator or admin to delete custom (non-core) safety guides.
 */
export const deleteSafetyGuide = async (req, res, next) => {
  try {
    const guide = await findGuideByIdentifier(req.params.id);

    if (!guide) {
      return res.status(404).json({
        success: false,
        status: 'error',
        message: 'Guide not found.'
      });
    }

    if (guide.isCore) {
      return res.status(403).json({
        success: false,
        status: 'error',
        message: 'Core beach safety guides cannot be deleted.'
      });
    }

    const isOwner = guide.createdBy && req.user && guide.createdBy.toString() === req.user._id.toString();
    const isAdmin = req.user?.role === 'admin';

    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        status: 'error',
        message: 'You are not authorized to delete this safety guide.'
      });
    }

    await guide.deleteOne();

    return res.status(200).json({
      success: true,
      status: 'success',
      message: 'Safety guide removed.'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/feature3/emergency-contacts
 * Returns 24/7 emergency contact hotlines for Tourist Police, Lifeguards, and Hospitals.
 */
export const getEmergencyContacts = async (req, res, next) => {
  try {
    await ensureSafetyDataSeeded();

    const { category, search } = req.query;
    const filter = {};

    if (category && category !== 'all') {
      filter.category = String(category).trim().toLowerCase();
    }

    if (search && search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ service_name: regex }, { location_covered: regex }, { contact_number: regex }];
    }

    const contacts = await F3EmergencyContact.find(filter)
      .sort({ contactNumberId: 1, createdAt: 1 })
      .lean();

    const formatted = contacts.map(formatContact);

    return res.status(200).json({
      success: true,
      status: 'success',
      total_contacts: formatted.length,
      data: formatted
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/feature3/emergency-contacts
 * Protected. Allows adding a new emergency contact hotline.
 */
export const createEmergencyContact = async (req, res, next) => {
  try {
    await ensureSafetyDataSeeded();

    const {
      service_name,
      contact_number,
      location_covered,
      location,
      category = 'other',
      is_24_7 = true,
      notes = ''
    } = req.body || {};

    const resolvedLocation = location_covered || location;

    if (!service_name || !contact_number || !resolvedLocation) {
      return res.status(400).json({
        success: false,
        status: 'error',
        message: 'Missing required fields: service_name, contact_number, and location_covered.'
      });
    }

    const latestContact = await F3EmergencyContact.findOne({ contactNumberId: { $ne: null } })
      .sort({ contactNumberId: -1 })
      .select('contactNumberId')
      .lean();

    const validCategory = ['police', 'lifeguard', 'hospital', 'coast_guard', 'other'].includes(category)
      ? category
      : 'other';

    const created = await F3EmergencyContact.create({
      contactNumberId: (latestContact?.contactNumberId || 0) + 1,
      service_name: String(service_name).trim(),
      contact_number: String(contact_number).trim(),
      location_covered: String(resolvedLocation).trim(),
      category: validCategory,
      is_24_7: Boolean(is_24_7),
      notes: String(notes || '').trim(),
      createdBy: req.user?._id || null
    });

    return res.status(201).json({
      success: true,
      status: 'success',
      message: 'Emergency contact added.',
      data: formatContact(created)
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/feature3/checklist
 * Protected. Fetches the authenticated user's pre-visit safety readiness checklist progress.
 */
export const getChecklistProgress = async (req, res, next) => {
  try {
    const progress = await F3ChecklistProgress.findOne({ user: req.user._id }).lean();

    return res.status(200).json({
      success: true,
      completedTips: progress?.completedTips || []
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/feature3/checklist
 * Protected. Updates or toggles a tip in the user's pre-visit safety readiness checklist.
 */
export const updateChecklistProgress = async (req, res, next) => {
  try {
    const { completedTips, tipKey } = req.body || {};

    let nextTips;
    if (Array.isArray(completedTips)) {
      nextTips = [...new Set(completedTips.map((t) => String(t).trim()).filter(Boolean))];
    } else if (tipKey && typeof tipKey === 'string') {
      const existing = await F3ChecklistProgress.findOne({ user: req.user._id });
      const current = existing?.completedTips || [];
      nextTips = current.includes(tipKey)
        ? current.filter((item) => item !== tipKey)
        : [...current, tipKey];
    } else {
      return res.status(400).json({
        success: false,
        message: 'Provide either completedTips array or tipKey string.'
      });
    }

    const updated = await F3ChecklistProgress.findOneAndUpdate(
      { user: req.user._id },
      { $set: { completedTips: nextTips } },
      { new: true, upsert: true }
    ).lean();

    return res.status(200).json({
      success: true,
      completedTips: updated.completedTips
    });
  } catch (error) {
    next(error);
  }
};
