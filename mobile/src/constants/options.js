export const COUNTRY_CODES = [
    { code: 'IN', dialCode: '+91', name: 'India', minLength: 10, maxLength: 10 },
    { code: 'US', dialCode: '+1', name: 'United States', minLength: 10, maxLength: 10 },
    { code: 'GB', dialCode: '+44', name: 'United Kingdom', minLength: 10, maxLength: 11 },
    { code: 'AE', dialCode: '+971', name: 'UAE', minLength: 9, maxLength: 9 },
    { code: 'CA', dialCode: '+1', name: 'Canada', minLength: 10, maxLength: 10 },
    { code: 'AU', dialCode: '+61', name: 'Australia', minLength: 9, maxLength: 9 },
    { code: 'SG', dialCode: '+65', name: 'Singapore', minLength: 8, maxLength: 8 },
];
export const PROFILE_FOR_OPTIONS = [
    'Self',
    'Son',
    'Daughter',
    'Brother',
    'Sister',
];
export const GENDER_OPTIONS = ['Female', 'Male'];
export const MARITAL_STATUS_OPTIONS = [
    'Never married',
    'Divorced',
    'Widowed',
];
export const RELIGION_OPTIONS = [
    'Hindu',
    'Sikh',
    'Muslim',
    'Christian',
    'Jain',
    'Buddhist',
    'Other',
];
export const MOTHER_TONGUE_OPTIONS = [
    'Hindi',
    'Punjabi',
    'Urdu',
    'Gujarati',
    'Marathi',
    'Bengali',
    'Tamil',
    'Telugu',
    'Kannada',
    'Malayalam',
    'Odia',
    'Other',
];
export const MANGLIK_OPTIONS = ['No', 'Yes', "Don't know"];
export const EDUCATION_OPTIONS = [
    'High School / 12th',
    'Diploma',
    'Graduate (B.Tech / B.Com / B.A. / B.Sc)',
    'Post Graduate (MBA / M.Tech / M.A.)',
    'Professional (CA / MBBS / MD / LLB)',
    'Doctorate (Ph.D)',
];
export const INCOME_OPTIONS = [
    'Below ₹3 LPA',
    '₹3–6 LPA',
    '₹6–10 LPA',
    '₹10–20 LPA',
    '₹20–35 LPA',
    '₹35+ LPA',
];
export const FAMILY_TYPE_OPTIONS = ['Nuclear', 'Joint'];
export const FAMILY_STATUS_OPTIONS = [
    'Middle Class',
    'Upper Middle',
    'Affluent',
];
export const SIBLING_OPTIONS = ['None', '1 Sibling', '2 Siblings', '3+ Siblings'];
export const DIET_OPTIONS = [
    'Vegetarian',
    'Eggetarian',
    'Non-Vegetarian',
    'Jain',
];
export const HABIT_OPTIONS = ['No', 'Occasionally', 'Yes'];
export const HOBBY_OPTIONS = [
    'Travel',
    'Music',
    'Cooking',
    'Fitness',
    'Reading',
    'Classical Dance',
    'Photography',
    'Trekking',
    'Yoga',
    'Cricket',
    'Art & Design',
    'Cinema',
];
export const POPULAR_CITIES = [
    'Delhi NCR',
    'Mumbai',
    'Bengaluru',
    'Hyderabad',
    'Pune',
    'Chandigarh',
    'Patiala',
    'Jaipur',
    'Lucknow',
    'Ahmedabad',
    'Chennai',
    'Kolkata',
];
export const HEIGHT_OPTIONS = (() => {
    const list = [];
    for (let feet = 4; feet <= 6; feet++) {
        for (let inch = 0; inch < 12; inch++) {
            if (feet === 4 && inch < 8)
                continue;
            if (feet === 6 && inch > 4)
                continue;
            list.push({
                label: `${feet}'${inch}"`,
                inches: feet * 12 + inch,
            });
        }
    }
    return list;
})();
export const STEP_TITLES = [
    'Basic Information',
    'Religion & Community',
    'Education & Career',
    'Family Information',
    'Lifestyle & Bio',
    'Partner Preferences',
    'Photo & Verification',
];
