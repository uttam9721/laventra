export function getInitials(name) {
    return (name || '?')
        .trim()
        .split(/\s+/)
        .map((part) => part[0] ?? '')
        .slice(0, 2)
        .join('')
        .toUpperCase();
}
export function heightToInches(height) {
    const match = height.match(/(\d+)'(\d+)/);
    if (!match)
        return 64;
    return Number(match[1]) * 12 + Number(match[2]);
}
export function inchesToHeightLabel(inches) {
    const feet = Math.floor(inches / 12);
    const rem = inches % 12;
    return `${feet}'${rem}"`;
}
export function calculateMatchPercentage(candidate, user) {
    let score = 62;
    if (user.partnerReligion &&
        user.partnerReligion !== 'Any' &&
        user.partnerReligion === candidate.religion) {
        score += 14;
    }
    else if (user.religion && user.religion === candidate.religion) {
        score += 10;
    }
    if (user.partnerCity &&
        user.partnerCity.trim().length > 0 &&
        candidate.city.toLowerCase().includes(user.partnerCity.trim().toLowerCase())) {
        score += 9;
    }
    else if (user.city &&
        user.city.trim().length > 0 &&
        candidate.city.toLowerCase() === user.city.trim().toLowerCase()) {
        score += 6;
    }
    if (typeof user.partnerAgeMin === 'number' &&
        typeof user.partnerAgeMax === 'number' &&
        candidate.age >= user.partnerAgeMin &&
        candidate.age <= user.partnerAgeMax) {
        score += 8;
    }
    if (user.partnerEducation &&
        user.partnerEducation !== 'Any' &&
        candidate.education.toLowerCase().includes(user.partnerEducation.split(' ')[0].toLowerCase())) {
        score += 4;
    }
    if (user.relationshipGoal &&
        candidate.relationshipGoal &&
        user.relationshipGoal === candidate.relationshipGoal) {
        score += 5;
    }
    if (candidate.verified) {
        score += 4;
    }
    const deterministicJitter = candidate.id.charCodeAt(candidate.id.length - 1) % 4;
    return Math.min(98, Math.max(60, score + deterministicJitter));
}
export function calculateProfileCompletion(user) {
    const checks = [
        Boolean(user.profileFor),
        Boolean(user.fullName?.trim()),
        Boolean(user.gender),
        Boolean(user.dob),
        Boolean(user.height),
        Boolean(user.city?.trim()),
        Boolean(user.maritalStatus),
        Boolean(user.relationshipGoal),
        Boolean(user.religion),
        Boolean(user.community?.trim()),
        Boolean(user.motherTongue),
        Boolean(user.manglik),
        Boolean(user.education),
        Boolean(user.profession?.trim()),
        Boolean(user.annualIncome),
        Boolean(user.familyType),
        Boolean(user.familyStatus),
        Boolean(user.siblings),
        Boolean(user.diet),
        Boolean(user.smoking),
        Boolean(user.drinking),
        Boolean(user.hobbies && user.hobbies.length > 0),
        Boolean(user.aboutMe?.trim()),
        Boolean(user.partnerAgeMin && user.partnerAgeMax),
        Boolean(user.partnerReligion),
        Boolean(user.photos && user.photos.length > 0),
        user.verificationStatus === 'verified',
        Boolean(user.consentAccepted),
    ];
    const completed = checks.filter(Boolean).length;
    return Math.round((completed / checks.length) * 100);
}
