const { z } = require('zod');

const sendInterestSchema = z.object({
  targetProfileId: z.string().min(1),
  note: z.string().trim().max(300).optional(),
  isSuperLike: z.boolean().optional(),
});

const respondInterestSchema = z.object({
  action: z.enum(['accept', 'decline']),
});

const sendMessageSchema = z.object({
  text: z.string().trim().min(1, 'Message cannot be empty').max(1000),
});

const reportSchema = z.object({
  reason: z.string().trim().min(3).max(250),
});

const selectPlanSchema = z.object({
  tier: z.enum(['free', 'silver', 'gold', 'premium']),
  billing: z.enum(['weekly', 'monthly', 'annual']).optional(),
});

const createPaymentIntentSchema = z.object({
  tier: z.enum(['free', 'silver', 'gold', 'premium']),
  billing: z.enum(['weekly', 'monthly', 'annual']).optional(),
});

const confirmPaymentSchema = z.object({
  tier: z.enum(['free', 'silver', 'gold', 'premium']),
  paymentIntentId: z.string().min(1),
});

module.exports = {
  sendInterestSchema,
  respondInterestSchema,
  sendMessageSchema,
  reportSchema,
  selectPlanSchema,
  createPaymentIntentSchema,
  confirmPaymentSchema,
};
