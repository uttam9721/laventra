import { z } from 'zod';
import { getDobValidationError } from '@/utils/date';

export const step1Schema = z.object({
  profileFor: z.enum(['Self', 'Son', 'Daughter', 'Brother', 'Sister']),
  fullName: z
    .string()
    .trim()
    .min(2, 'Please enter full name')
    .max(60, 'Name must be under 60 characters'),
  gender: z.enum(['Male', 'Female']),
  dob: z
    .string()
    .trim()
    .superRefine((val, ctx) => {
      const err = getDobValidationError(val);
      if (err) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: err,
        });
      }
    }),
  height: z.string().min(2, 'Please select height'),
  city: z.string().trim().min(2, 'Please enter your city'),
  state: z.string().trim().optional().default(''),
  maritalStatus: z.enum(['Never married', 'Divorced', 'Widowed']),
});

export const relationshipGoalSchema = z.object({
  relationshipGoal: z
    .enum([
      '',
      'A long-term relationship',
      'Long-term, open to short',
      'Short-term, open to long',
      'Something casual',
      'New friends',
      'Still figuring it out',
      'Marriage',
      'Long Term Relationship',
      'Short Term Dating',
      'Friendship',
      'Not Sure',
    ])
    .optional()
    .default(''),
  showRelationshipGoal: z.boolean().optional().default(true),
});

export const step2Schema = z.object({
  religion: z.enum([
    'Hindu',
    'Sikh',
    'Muslim',
    'Christian',
    'Jain',
    'Buddhist',
    'Other',
  ]),
  community: z.string().trim().min(2, 'Please enter community / caste'),
  motherTongue: z.string().min(2, 'Please select mother tongue'),
  manglik: z.enum(['Yes', 'No', "Don't know"]),
});

export const step3Schema = z.object({
  education: z.string().min(2, 'Please select highest education'),
  profession: z.string().trim().min(2, 'Please enter profession'),
  annualIncome: z.string().min(2, 'Please select annual income'),
});

export const step4Schema = z.object({
  familyType: z.enum(['Joint', 'Nuclear']),
  familyStatus: z.enum(['Middle Class', 'Upper Middle', 'Affluent']),
  siblings: z.string().min(1, 'Please select siblings'),
});

export const step5Schema = z.object({
  diet: z.enum(['Vegetarian', 'Non-Vegetarian', 'Eggetarian', 'Jain']),
  smoking: z.enum(['No', 'Occasionally', 'Yes']),
  drinking: z.enum(['No', 'Occasionally', 'Yes']),
  hobbies: z.array(z.string()).min(1, 'Select at least 1 hobby'),
  aboutMe: z
    .string()
    .trim()
    .min(15, 'Write at least 15 characters about yourself or your family')
    .max(400, 'Keep bio under 400 characters'),
});

export const step6Schema = z
  .object({
    partnerAgeMin: z.coerce
      .number()
      .int()
      .min(18, 'Minimum age is 18')
      .max(70, 'Maximum age is 70'),
    partnerAgeMax: z.coerce
      .number()
      .int()
      .min(18, 'Minimum age is 18')
      .max(75, 'Maximum age is 75'),
    partnerReligion: z.enum([
      'Any',
      'Hindu',
      'Sikh',
      'Muslim',
      'Christian',
      'Jain',
      'Buddhist',
      'Other',
    ]),
    partnerCity: z.string().trim().max(60),
    partnerEducation: z.string().min(1, 'Select preferred education'),
  })
  .refine((data) => data.partnerAgeMax >= data.partnerAgeMin, {
    message: 'Maximum age must be greater than or equal to minimum age',
    path: ['partnerAgeMax'],
  });

export const step7Schema = z.object({
  liveSelfieCaptured: z
    .boolean()
    .refine((v) => v === true, 'Live selfie is mandatory to create your profile'),
  consentAccepted: z
    .boolean()
    .refine((v) => v === true, 'Please accept the profile authenticity & privacy consent'),
});

export const STEP_SCHEMAS = [
  step1Schema,
  relationshipGoalSchema,
  step2Schema,
  step3Schema,
  step4Schema,
  step5Schema,
  step6Schema,
  step7Schema,
];
