const PROFILE_FOR = ['Self', 'Son', 'Daughter', 'Brother', 'Sister'];
const GENDERS = ['Male', 'Female'];
const MARITAL_STATUSES = ['Never married', 'Divorced', 'Widowed'];
const RELIGIONS = [
  'Hindu',
  'Sikh',
  'Muslim',
  'Christian',
  'Jain',
  'Buddhist',
  'Other',
  'Prefer not to say',
];
const MANGLIK_OPTIONS = ['Yes', 'No', "Don't know"];
const FAMILY_TYPES = ['Joint', 'Nuclear'];
const FAMILY_STATUSES = [
  'Middle Class',
  'Upper Middle',
  'Affluent',
  'Traditional',
  'Moderate',
  'Liberal',
];
const DIET_OPTIONS = [
  'Vegetarian',
  'Non-Vegetarian',
  'Non-vegetarian',
  'Eggetarian',
  'Vegan',
  'Jain',
];
const HABIT_OPTIONS = ['No', 'Occasionally', 'Yes', 'Never', 'Regularly'];
const RELATIONSHIP_GOAL_OPTIONS = [
  {
    value: 'A long-term relationship',
    label: 'A long-term relationship',
    sub: 'Ready for something serious',
  },
  {
    value: 'Long-term, open to short',
    label: 'Long-term, open to short',
    sub: 'Serious, but not rushing',
  },
  {
    value: 'Short-term, open to long',
    label: 'Short-term, open to long',
    sub: 'Let us see where it goes',
  },
  {
    value: 'Something casual',
    label: 'Something casual',
    sub: 'Fun, with no big promises',
  },
  {
    value: 'New friends',
    label: 'New friends',
    sub: 'Good company first',
  },
  {
    value: 'Still figuring it out',
    label: 'Still figuring it out',
    sub: 'And that is okay',
  },
];
const RELATIONSHIP_GOALS = [
  ...RELATIONSHIP_GOAL_OPTIONS.map((o) => o.value),
  'Marriage',
  'Long Term Relationship',
  'Short Term Dating',
  'Friendship',
  'Not Sure',
];
const VERIFICATION_STATUSES = ['unverified', 'pending', 'verified', 'rejected'];
const INTEREST_STATUSES = ['pending', 'accepted', 'declined'];
const MEMBERSHIP_TIERS = ['free', 'basic', 'gold', 'premium'];
const NOTIFICATION_TYPES = [
  'new_interest',
  'super_like',
  'accepted_interest',
  'new_message',
  'profile_view',
  'verification_update',
  'photo_request',
  'subscription_expiry',
];

module.exports = {
  PROFILE_FOR,
  GENDERS,
  MARITAL_STATUSES,
  RELIGIONS,
  MANGLIK_OPTIONS,
  FAMILY_TYPES,
  FAMILY_STATUSES,
  DIET_OPTIONS,
  HABIT_OPTIONS,
  RELATIONSHIP_GOAL_OPTIONS,
  RELATIONSHIP_GOALS,
  VERIFICATION_STATUSES,
  INTEREST_STATUSES,
  MEMBERSHIP_TIERS,
  NOTIFICATION_TYPES,
};
