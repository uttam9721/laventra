const mongoose = require('mongoose');
const Testimonial = require('../models/Testimonial.model');
const { asyncHandler, ApiError } = require('../middlewares/error.middleware');

const getPublicTestimonials = asyncHandler(async (req, res) => {
  const limit = Math.min(Math.max(Number(req.query.limit) || 24, 1), 50);
  const items = await Testimonial.find({ status: 'approved' })
    .sort({ createdAt: -1 })
    .limit(limit)
    .select('name profileImage rating message createdAt')
    .lean();

  res.status(200).json({
    success: true,
    data: {
      items: items.map((item) => ({
        id: String(item._id),
        name: item.name,
        profileImage: item.profileImage || '',
        rating: item.rating,
        message: item.message,
        createdAt: item.createdAt,
      })),
    },
    timestamp: new Date().toISOString(),
  });
});

const getMyTestimonial = asyncHandler(async (req, res) => {
  const item = await Testimonial.findOne({ userId: req.user._id })
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json({
    success: true,
    data: {
      testimonial: item
        ? {
            id: String(item._id),
            name: item.name,
            profileImage: item.profileImage || '',
            rating: item.rating,
            message: item.message,
            status: item.status,
            rejectionReason: item.rejectionReason || '',
            createdAt: item.createdAt,
            updatedAt: item.updatedAt,
          }
        : null,
    },
    timestamp: new Date().toISOString(),
  });
});

const submitTestimonial = asyncHandler(async (req, res) => {
  const { name, profileImage, rating, message } = req.body;

  if (req.user?._id) {
    const existing = await Testimonial.findOne({ userId: req.user._id }).select('_id').lean();
    if (existing) {
      throw new ApiError(
        409,
        'TESTIMONIAL_ALREADY_EXISTS',
        'You have already submitted a review. Please edit or delete your existing review.',
      );
    }
  }

  const created = await Testimonial.create({
    userId: req.user?._id || null,
    name,
    profileImage: profileImage || '',
    rating,
    message,
    status: 'pending',
  });

  res.status(201).json({
    success: true,
    message:
      'Thank you for sharing your experience! Your testimonial is pending admin approval.',
    data: {
      testimonial: {
        id: String(created._id),
        name: created.name,
        profileImage: created.profileImage || '',
        rating: created.rating,
        message: created.message,
        status: created.status,
        createdAt: created.createdAt,
      },
    },
    timestamp: new Date().toISOString(),
  });
});

const updateMyTestimonial = asyncHandler(async (req, res) => {
  const { name, profileImage, rating, message } = req.body;

  const updated = await Testimonial.findOneAndUpdate(
    { userId: req.user._id },
    {
      name,
      profileImage: profileImage || '',
      rating,
      message,
      status: 'pending',
      reviewedBy: null,
      reviewedAt: null,
      rejectionReason: '',
    },
    { new: true },
  ).lean();

  if (!updated) {
    throw new ApiError(404, 'TESTIMONIAL_NOT_FOUND', 'No existing review found to update.');
  }

  res.status(200).json({
    success: true,
    message: 'Your review has been updated and is pending admin approval.',
    data: {
      testimonial: {
        id: String(updated._id),
        name: updated.name,
        profileImage: updated.profileImage || '',
        rating: updated.rating,
        message: updated.message,
        status: updated.status,
        createdAt: updated.createdAt,
        updatedAt: updated.updatedAt,
      },
    },
    timestamp: new Date().toISOString(),
  });
});

const deleteMyTestimonial = asyncHandler(async (req, res) => {
  const deleted = await Testimonial.findOneAndDelete({ userId: req.user._id }).lean();
  if (!deleted) {
    throw new ApiError(404, 'TESTIMONIAL_NOT_FOUND', 'No existing review found to delete.');
  }

  res.status(200).json({
    success: true,
    message: 'Your review has been deleted.',
    data: { id: String(deleted._id) },
    timestamp: new Date().toISOString(),
  });
});

const adminListTestimonials = asyncHandler(async (req, res) => {
  const status = String(req.query.status || '').trim().toLowerCase();
  const q = String(req.query.q || '').trim();

  const filter = {};
  if (['pending', 'approved', 'rejected'].includes(status)) {
    filter.status = status;
  }
  if (q) {
    const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: regex }, { message: regex }];
  }

  const [items, countsAgg] = await Promise.all([
    Testimonial.find(filter).sort({ createdAt: -1 }).lean(),
    Testimonial.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
  ]);

  const counts = { all: 0, pending: 0, approved: 0, rejected: 0 };
  for (const row of countsAgg) {
    if (row._id && Object.prototype.hasOwnProperty.call(counts, row._id)) {
      counts[row._id] = row.count;
      counts.all += row.count;
    }
  }

  res.status(200).json({
    success: true,
    data: {
      items: items.map((item) => ({
        id: String(item._id),
        userId: item.userId ? String(item.userId) : null,
        name: item.name,
        profileImage: item.profileImage || '',
        rating: item.rating,
        message: item.message,
        status: item.status,
        rejectionReason: item.rejectionReason || '',
        reviewedAt: item.reviewedAt || null,
        createdAt: item.createdAt,
      })),
      counts,
    },
    timestamp: new Date().toISOString(),
  });
});

const adminUpdateTestimonialStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'INVALID_ID', 'Invalid testimonial ID');
  }

  const { status, rejectionReason } = req.body;
  const adminId = req.admin?.id || req.admin?._id;
  const reviewedBy = mongoose.Types.ObjectId.isValid(adminId) ? adminId : null;
  const updated = await Testimonial.findByIdAndUpdate(
    id,
    {
      status,
      reviewedBy,
      reviewedAt: new Date(),
      rejectionReason: status === 'rejected' ? rejectionReason || '' : '',
    },
    { new: true },
  ).lean();

  if (!updated) {
    throw new ApiError(404, 'TESTIMONIAL_NOT_FOUND', 'Testimonial not found');
  }

  res.status(200).json({
    success: true,
    message: `Testimonial marked as ${updated.status}`,
    data: {
      testimonial: {
        id: String(updated._id),
        name: updated.name,
        profileImage: updated.profileImage || '',
        rating: updated.rating,
        message: updated.message,
        status: updated.status,
        rejectionReason: updated.rejectionReason || '',
        reviewedAt: updated.reviewedAt,
        createdAt: updated.createdAt,
      },
    },
    timestamp: new Date().toISOString(),
  });
});

const adminDeleteTestimonial = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'INVALID_ID', 'Invalid testimonial ID');
  }

  const deleted = await Testimonial.findByIdAndDelete(id).lean();
  if (!deleted) {
    throw new ApiError(404, 'TESTIMONIAL_NOT_FOUND', 'Testimonial not found');
  }

  res.status(200).json({
    success: true,
    message: 'Testimonial deleted successfully',
    data: { id: String(deleted._id) },
    timestamp: new Date().toISOString(),
  });
});

module.exports = {
  getPublicTestimonials,
  getMyTestimonial,
  submitTestimonial,
  updateMyTestimonial,
  deleteMyTestimonial,
  adminListTestimonials,
  adminUpdateTestimonialStatus,
  adminDeleteTestimonial,
};
