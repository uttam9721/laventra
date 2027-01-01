export const LEGAL_EFFECTIVE_DATE = 'December 5, 2026';

export const PRIVACY_POLICY_SECTIONS = [
  {
    title: '1. Overview & Commitment to Family Privacy',
    body: 'Laventra ("we", "our", or "us") respects the dignity, trust, and confidentiality required for serious Indian matrimonial matchmaking. This Privacy Policy explains how we collect, use, store, and protect personal information when you use the Laventra mobile application and API services.',
  },
  {
    title: '2. Information We Collect',
    body: '• Account & Verification Data: Your mobile phone number and country dial code verified via one-time password (OTP).\n• Profile & Matrimonial Details: Name, gender, date of birth (18+ verification), height, city, marital status, religion, community, mother tongue, education, occupation, annual income bracket, family background, lifestyle habits, hobbies, and partner preferences.\n• Photos & Live Selfie: Camera selfies captured during registration and optional gallery photos uploaded by you to help verify profile authenticity.\n• Activity & Communications: Shortlists, sent/received interests, chat messages exchanged with matched members, and in-app notifications.\n• Payment Metadata: When upgrading membership via Cashfree, we store your subscription tier and Cashfree Order reference. We never store raw credit/debit card numbers or CVVs on Laventra servers.',
  },
  {
    title: '3. How We Use Your Information',
    body: 'We use your data strictly to:\n• Authenticate your account securely using JWT tokens and Email OTP.\n• Compute partner compatibility percentages and display relevant matrimonial matches.\n• Verify real human presence through live selfie capture and keep fake or spam accounts off the platform.\n• Enable private, interest-gated conversations and deliver match alerts.\n• Process membership upgrades securely through Cashfree and prevent fraud.',
  },
  {
    title: '4. Your Privacy & Visibility Controls',
    body: 'You stay in complete control of your profile inside Settings:\n• Profile Visibility: Pause or hide your profile from Discover and Search at any time.\n• Photo Privacy: Choose whether photos are visible to everyone, accepted matches only, or on request.\n• Phone Number Privacy: Keep your mobile number hidden until you choose to share it.',
  },
  {
    title: '5. Data Sharing & Third-Party Service Providers',
    body: 'We never sell, rent, or trade your personal or family contact data to third-party advertisers or data brokers. Limited data is shared strictly with trusted infrastructure providers needed to operate Laventra:\n• Resend (Email OTP delivery & verification)\n• Cashfree (PCI-DSS compliant membership payment processing)\n• Cloud/Database hosting (MongoDB storage with access controls)\nWe may also disclose information if required by applicable Indian law or lawful court order.',
  },
  {
    title: '6. Data Security, Retention & Deletion',
    body: 'Authentication tokens are stored in encrypted device storage (Expo SecureStore), OTP codes are hashed with SHA-256 and expire automatically, and API traffic is protected with rate limiting and security headers. You may permanently delete your account, profile, photos, interests, shortlists, and chat history at any time from Settings → Delete Account.',
  },
  {
    title: '7. Eligibility & Contact',
    body: 'Laventra is strictly for adults aged 18 years and older seeking lawful marriage matchmaking. For privacy questions, data access requests, or grievance redressal, contact our Privacy & Safety Team at support@laventra.app.',
  },
];

export const TERMS_OF_SERVICE_SECTIONS = [
  {
    title: '1. Eligibility (18+ Only)',
    body: 'By creating an account on Laventra, you confirm that you (or the candidate for whom you are creating a family-managed profile) are at least 18 years of age and legally eligible for marriage under applicable law.',
  },
  {
    title: '2. Authentic Profiles & Conduct',
    body: 'Users must provide accurate information, a genuine live selfie, and treat fellow members and their families with respect. Harassment, impersonation, financial solicitation, or commercial spam results in immediate suspension or permanent removal.',
  },
  {
    title: '3. Memberships & Payments',
    body: 'Paid tiers (Silver ₹49, Gold ₹99, Premium ₹199) are processed via Cashfree. Plan benefits apply to your active account immediately upon payment confirmation.',
  },
  {
    title: '4. Safety & User Responsibility',
    body: 'While Laventra verifies phone numbers and live selfies, families should conduct their own due diligence before finalizing matrimonial commitments. Use the in-app Block and Report tools anytime.',
  },
];

export const HELP_SUPPORT_TEXT =
  'Need help with OTP verification, Live Selfie filters, Cashfree membership billing, or profile privacy? Email support@laventra.app or use Block & Report directly on any profile for safety concerns.';
