const { z } = require('zod');
const {
  DIET_OPTIONS,
  FAMILY_STATUSES,
  FAMILY_TYPES,
  GENDERS,
  HABIT_OPTIONS,
  MANGLIK_OPTIONS,
  MARITAL_STATUSES,
  PROFILE_FOR,
  RELATIONSHIP_GOALS,
  RELIGIONS,
} = require('../constants/enums');

const updateProfileSchema = z.object({
  profileFor: z.enum(PROFILE_FOR).optional(),
  firstName: z.string().trim().max(40).optional(),
  lastName: z.string().trim().max(40).optional(),
  fullName: z.string().trim().min(1).max(80).optional(),
  gender: z.enum(GENDERS).optional(),
  lookingFor: z.enum(GENDERS).optional(),
  relationshipGoal: z.enum([...RELATIONSHIP_GOALS, '']).optional(),
  showRelationshipGoal: z.boolean().optional(),
  interestedIn: z.array(z.enum(['Male', 'Female', 'Other'])).max(3).optional(),
  dob: z.string().regex(/^(\d{4}-\d{2}-\d{2}|\d{2}-\d{2}-\d{4})$/).optional(),
  height: z.string().max(12).optional(),
  city: z.string().trim().max(80).optional(),
  state: z.string().trim().max(80).optional(),
  maritalStatus: z.enum(MARITAL_STATUSES).optional(),
  religion: z.enum(RELIGIONS).optional(),
  community: z.string().trim().max(80).optional(),
  motherTongue: z.string().trim().max(40).optional(),
  manglik: z.enum(MANGLIK_OPTIONS).optional(),
  education: z.string().trim().max(120).optional(),
  highestQualification: z.string().trim().max(120).optional(),
  profession: z.string().trim().max(100).optional(),
  annualIncome: z.string().trim().max(60).optional(),
  familyType: z.enum(FAMILY_TYPES).optional(),
  familyStatus: z.enum(FAMILY_STATUSES).optional(),
  siblings: z.string().trim().max(40).optional(),
  diet: z.enum(DIET_OPTIONS).optional(),
  smoking: z.enum(HABIT_OPTIONS).optional(),
  drinking: z.enum(HABIT_OPTIONS).optional(),
  hobbies: z.array(z.string().trim().max(40)).max(20).optional(),
  aboutMe: z.string().trim().max(500).optional(),
  partnerAgeMin: z.coerce.number().int().min(18).max(75).optional(),
  partnerAgeMax: z.coerce.number().int().min(18).max(80).optional(),
  partnerReligion: z.string().trim().max(30).optional(),
  partnerCity: z.string().trim().max(80).optional(),
  partnerEducation: z.string().trim().max(120).optional(),
  photos: z.array(z.string()).max(10).optional(),
  liveSelfiePhoto: z.string().optional(),
  liveSelfieFilter: z.string().max(40).optional(),
  consentAccepted: z.boolean().optional(),
  onboardingCompleted: z.boolean().optional(),
  registrationStep: z.number().int().min(0).max(10).optional(),
  webRegistrationStep: z.number().int().min(0).max(30).optional(),
});

const updateSettingsSchema = z.object({
  privacy: z
    .object({
      profileVisible: z.boolean().optional(),
      photoPrivacy: z.enum(['everyone', 'matches_only', 'on_request']).optional(),
      hidePhoneNumber: z.boolean().optional(),
    })
    .optional(),
  notificationPrefs: z
    .object({
      pushEnabled: z.boolean().optional(),
      newInterests: z.boolean().optional(),
      acceptedInterests: z.boolean().optional(),
      messages: z.boolean().optional(),
      profileViews: z.boolean().optional(),
    })
    .optional(),
  themePreference: z.enum(['light', 'dark', 'system']).optional(),
});

module.exports = { updateProfileSchema, updateSettingsSchema };
