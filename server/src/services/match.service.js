function heightToInches(height) {
  const m = String(height || '').match(/(\d+)'(\d+)/);
  if (!m) return 66;
  return Number(m[1]) * 12 + Number(m[2]);
}

function calculateAgeFromDob(dob) {
  if (!dob) return 25;
  let iso = dob;
  if (/^\d{2}-\d{2}-\d{4}$/.test(String(dob))) {
    const [dd, mm, yyyy] = String(dob).split('-');
    iso = `${yyyy}-${mm}-${dd}`;
  }
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return 25;
  const now = new Date();
  let age = now.getFullYear() - parsed.getFullYear();
  const m = now.getMonth() - parsed.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < parsed.getDate())) age -= 1;
  return Math.max(18, age);
}

function calculateMatchPercentage(candidate, userProfile) {
  let score = 62;
  if (!userProfile) return score;

  if (
    userProfile.partnerReligion &&
    userProfile.partnerReligion !== 'Any' &&
    userProfile.partnerReligion === candidate.religion
  ) {
    score += 14;
  } else if (userProfile.religion && userProfile.religion === candidate.religion) {
    score += 10;
  }

  if (
    userProfile.partnerCity &&
    candidate.city &&
    candidate.city.toLowerCase().includes(userProfile.partnerCity.trim().toLowerCase())
  ) {
    score += 9;
  } else if (
    userProfile.city &&
    candidate.city &&
    candidate.city.toLowerCase() === userProfile.city.trim().toLowerCase()
  ) {
    score += 6;
  }

  if (
    typeof userProfile.partnerAgeMin === 'number' &&
    typeof userProfile.partnerAgeMax === 'number' &&
    candidate.age >= userProfile.partnerAgeMin &&
    candidate.age <= userProfile.partnerAgeMax
  ) {
    score += 8;
  }

  if (candidate.verificationStatus === 'verified') {
    score += 4;
  }

  return Math.min(98, Math.max(60, score));
}

function serializeCandidate(doc, userProfile) {
  return {
    id: String(doc._id),
    seedKey: doc.seedKey || undefined,
    name: doc.fullName,
    gender: doc.gender,
    age: doc.age,
    religion: doc.religion,
    community: doc.community,
    motherTongue: doc.motherTongue,
    manglik: doc.manglik,
    city: doc.city,
    state: doc.state || '',
    profession: doc.profession,
    companyOrUnit: doc.companyOrUnit || '',
    education: doc.education,
    annualIncome: doc.annualIncome,
    height: doc.height,
    heightInches: doc.heightInches || heightToInches(doc.height),
    maritalStatus: doc.maritalStatus,
    familyType: doc.familyType,
    familyStatus: doc.familyStatus,
    siblings: doc.siblings,
    diet: doc.diet,
    smoking: doc.smoking,
    drinking: doc.drinking,
    hobbies: doc.hobbies || [],
    bio: doc.aboutMe,
    partnerSummary: doc.partnerSummary || '',
    verified: doc.verificationStatus === 'verified',
    online: Boolean(doc.online),
    lastActive: doc.lastActive || 'Active recently',
    photos: doc.photos || [],
    accentColor: doc.accentColor || '#7B2A6B',
    profileCreatedFor: doc.profileFor,
    matchPercentage: calculateMatchPercentage(doc, userProfile),
  };
}

module.exports = {
  heightToInches,
  calculateAgeFromDob,
  calculateMatchPercentage,
  serializeCandidate,
};
