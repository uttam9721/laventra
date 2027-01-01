const { z } = require('zod');

const createTestimonialSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(80, 'Name must be 80 characters or fewer'),
  profileImage: z
    .string()
    .trim()
    .max(2000000, 'Profile image payload is too large')
    .optional()
    .default('')
    .refine(
      (val) =>
        !val ||
        /^https?:\/\//i.test(val) ||
        /^data:image\/(png|jpeg|jpg|webp);base64,/i.test(val),
      'Profile image must be a valid image URL or uploaded image',
    ),
  rating: z.coerce
    .number()
    .int('Rating must be a whole number')
    .min(1, 'Rating must be between 1 and 5')
    .max(5, 'Rating must be between 1 and 5'),
  message: z
    .string()
    .trim()
    .min(10, 'Review message must be at least 10 characters')
    .max(1000, 'Review message must be 1000 characters or fewer'),
});

const adminUpdateTestimonialSchema = z.object({
  status: z.enum(['pending', 'approved', 'rejected']),
  rejectionReason: z.string().trim().max(300).optional().default(''),
});

module.exports = {
  createTestimonialSchema,
  adminUpdateTestimonialSchema,
};
