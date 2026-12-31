import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { usePlansQuery } from '../hooks/useLaventraData';

const EFFECTIVE_DATE_TEXT = 'Effective Date: [Insert Effective Date]';

const PRIVACY_SECTIONS = [
  {
    id: 'privacy-intro',
    title: '1. Introduction and Scope',
    paragraphs: [
      'This Privacy Policy applies to the TheLaventra dating and matchmaking platform operated by [Company Legal Name] ("Company", "we", "our", or "us"), accessible via our website and our mobile application (collectively, the "Platform").',
      'This policy explains how we collect, use, store, share, and protect your personal data when you register, create a profile, browse matches, communicate with other users, or purchase a membership on either the website or the mobile application, in accordance with applicable Indian laws including the Digital Personal Data Protection Act, 2023 ("DPDP Act") and the Information Technology Act, 2000.',
    ],
  },
  {
    id: 'information-we-collect',
    title: '2. Information We Collect',
    intro:
      'We collect only the information reasonably necessary to operate a safe, verified, and functional dating and matchmaking Platform across our website and mobile app:',
    subsections: [
      {
        heading: '2.1 Personal Information',
        bullets: [
          'Account registration details such as your full name, mobile phone number, country dial code, email address, and encrypted password.',
          'Authentication and verification records, including one-time password (OTP) logs and optional government-issued identity verification documents (where submitted, we request masked copies and do not display them to other users).',
          'Billing and transaction metadata such as selected membership tier, billing cycle, order reference ID, and payment status (card, UPI, and banking credentials are processed directly by third-party PCI-DSS compliant payment gateways and are never stored on our servers).',
        ],
      },
      {
        heading: '2.2 Profile Information and Photos',
        bullets: [
          'Dating and matchmaking attributes you provide: date of birth (used to verify 18+ eligibility and display age), gender, discovery preferences, height, marital status, relationship goals, education, profession, annual income range (optional), languages, hobbies, interests, lifestyle habits (diet, smoking, drinking), and your "About Me" bio.',
          'Optional sensitive or personal preferences you choose to share, such as religion or community background, which remain optional and subject to your visibility controls.',
          'Profile photographs and optional live verification selfies uploaded through your device camera or gallery on the website or mobile app.',
        ],
      },
      {
        heading: '2.3 Location Information',
        bullets: [
          'City, state, and country details entered in your profile to power local discovery and distance-based match filtering.',
          'Approximate location derived from your IP address or city selection. Where you grant explicit permission on your device or browser, location coordinates may be used to support distance range filters.',
        ],
      },
      {
        heading: '2.4 Device and Technical Information',
        bullets: [
          'Device model, operating system, app version, browser type, IP address, time zone, crash diagnostics, and security/access logs.',
          'Session tokens and essential local storage data required to keep you signed in and maintain your preferences across the website and mobile app.',
        ],
      },
    ],
  },
  {
    id: 'how-we-use-info',
    title: '3. How We Use Your Information',
    intro: 'With your consent and as permitted under applicable Indian law, we use your information to:',
    bullets: [
      'Create, authenticate, and maintain your account across our website and mobile application.',
      'Verify user identity (via OTP and optional live selfie/ID review) to reduce fake accounts, bots, and spam.',
      'Display your profile to compatible members, compute compatibility scores, and run search and discovery filters.',
      'Enable mutual likes, Super Likes, profile boosts, notifications, and private chat between matched users.',
      'Process subscription upgrades, verify payment orders, prevent duplicate charges, and maintain billing records.',
      'Enforce our Terms & Conditions, investigate user reports, block abusive accounts, and prevent fraud.',
      'Send essential service, security, and transactional notifications (promotional messages are sent only where you have opted in).',
      'Comply with applicable legal, regulatory, and law-enforcement obligations.',
    ],
  },
  {
    id: 'storage-and-protection',
    title: '4. How We Store and Protect Your Data',
    paragraphs: [
      'Your account, profile, match, and communication records are stored on secured cloud database infrastructure with role-based access controls. On the mobile application, authentication tokens are stored using encrypted device storage where supported by the operating system.',
      'Passwords and OTP verification codes are cryptographically hashed, and all data in transit between your browser or mobile app and our servers is encrypted using HTTPS/TLS.',
    ],
  },
  {
    id: 'profile-visibility',
    title: '5. Profile Visibility and User Privacy',
    intro: 'You control how your information appears to other users through your Privacy Settings on both the website and mobile app:',
    bullets: [
      'Profile Visibility: You can hide or pause your profile from Discover and Search at any time.',
      'Photo Privacy: You can configure whether your profile photos are visible to all members, mutual matches only, or upon approved photo request.',
      'Contact & Income Privacy: Your phone number, email address, and optional income details are never exposed publicly in search results or public profile cards unless you explicitly choose to share them.',
      'Verification Documents: Government ID proofs and verification selfies used for moderation are strictly confidential and never visible to other users.',
    ],
  },
  {
    id: 'chat-communication',
    title: '6. Chat and Communication Data',
    paragraphs: [
      'Direct chat on the Platform is restricted to mutually matched users. Messages, timestamps, read receipts, and deleted-message indicators are stored to deliver real-time and persistent conversations across your website and mobile app sessions.',
      'To protect user safety and prevent off-platform scams, automated safeguards may restrict unsolicited sharing of phone numbers or abusive content within chat. We may review reported chat messages when investigating a safety, harassment, or fraud complaint.',
    ],
  },
  {
    id: 'cookies-tracking',
    title: '7. Cookies and Tracking Technologies',
    paragraphs: [
      'On our website, we use essential cookies and browser storage (such as localStorage and sessionStorage) to keep you authenticated, remember your theme and language preferences, and preserve active search filters or draft cards.',
      'On our mobile application, equivalent secure local storage mechanisms are used for session continuity and app preferences. Non-essential analytics or tracking tools, if enabled, are used only with your consent and can be managed through your browser or device settings.',
    ],
  },
  {
    id: 'third-party-sharing',
    title: '8. Third-Party Services and Data Sharing',
    paragraphs: [
      'We do not sell, rent, or trade your personal data to third-party advertisers or data brokers. We share limited data only with trusted service providers strictly required to operate the Platform under confidentiality and data-processing obligations:',
    ],
    bullets: [
      'OTP & Communication Infrastructure: SMS/OTP delivery providers (for mobile verification) and transactional email providers.',
      'Payment Gateways & App Stores: Cashfree Payments (for website and supported direct checkouts) and Google Play / Apple App Store billing systems (where mobile in-app purchases are processed through the respective app store).',
      'Cloud & Hosting Providers: Database, media storage, and server hosting infrastructure.',
      'Legal & Regulatory Authorities: Courts, law enforcement, or government authorities when required by a valid legal order under Indian law.',
    ],
  },
  {
    id: 'data-retention',
    title: '9. Data Retention and Deletion',
    paragraphs: [
      'We retain your personal data for as long as your account remains active or as necessary to provide the Platform.',
      'You may permanently delete your account at any time from Settings on the website or mobile app. Upon deletion, your profile is immediately removed from discovery and search, and your personal profile, photos, interests, shortlists, and chat records are erased within [Insert Retention Window, e.g., 30 days], except where limited retention of payment invoices, fraud-prevention logs, or dispute records is required under applicable Indian law.',
    ],
  },
  {
    id: 'user-rights',
    title: '10. User Rights and Data Control',
    intro: 'Under the Digital Personal Data Protection Act, 2023 (DPDP Act) and applicable laws, you have the right to:',
    bullets: [
      'Access and obtain a summary of your personal data processed by us and how it is used.',
      'Correct, complete, or update inaccurate or outdated profile and account details directly from your Profile and Settings.',
      'Request erasure of your personal data and permanent deletion of your account.',
      'Withdraw consent for optional data processing or marketing communications (note that withdrawing consent for core account data may require closing your account).',
      'Nominate another individual to exercise your data rights in the event of death or incapacity, in accordance with the DPDP Act.',
      'File a complaint with our Grievance Officer, and subsequently approach the Data Protection Board of India if unresolved.',
    ],
  },
  {
    id: 'childrens-privacy',
    title: '11. Children’s Privacy (18+ Only)',
    paragraphs: [
      'TheLaventra is strictly intended for adults aged 18 years and older. We do not knowingly allow minors under 18 to register, create profiles, or use our website or mobile application.',
      'If we become aware that an account belongs to someone under 18 years of age, we will immediately suspend and delete the account and remove associated personal data.',
    ],
  },
  {
    id: 'security-measures',
    title: '12. Security Measures',
    paragraphs: [
      'We implement technical and organizational safeguards including HTTPS encryption in transit, hashed credentials, role-based administrative access, rate limiting, input validation, and audit logging. However, no internet transmission or electronic storage system is 100% secure.',
      'In the event of a personal data breach affecting your data, we will notify you and the relevant authorities as required under applicable Indian law.',
    ],
  },
  {
    id: 'privacy-changes',
    title: '13. Changes to This Privacy Policy',
    paragraphs: [
      'We may update this Privacy Policy from time to time to reflect legal, technical, or product changes across our website and mobile app. Updated versions will be posted on this page with a revised Effective Date, and material changes will be communicated via in-app notice or email.',
    ],
  },
  {
    id: 'privacy-contact',
    title: '14. Contact Information & Grievance Redressal',
    paragraphs: [
      'For privacy inquiries, data rights requests, or grievances under the DPDP Act, 2023 and IT Rules, please contact:',
      'Company Name: [Company Legal Name]',
      'Registered Address: [Registered Office Address]',
      'Grievance Officer: [Grievance Officer Name]',
      'Email: [Support / Grievance Email Address]',
      'Support Hours: [Insert Support Days and Hours, IST]',
    ],
  },
];

function buildRefundSections(plans = []) {
  const paidPlans = plans.filter((p) => (p.monthly ?? p.priceMonthlyInr ?? 0) > 0);
  const planSummary = paidPlans.length
    ? paidPlans
        .map((p) => `${p.name} (₹${p.monthly ?? p.priceMonthlyInr}/month)`)
        .join(', ')
    : 'Basic (₹49/month), Gold (₹99/month), and Premium (₹149/month)';

  return [
    {
      id: 'refund-scope',
      title: '1. Introduction and Scope',
      paragraphs: [
        'This Refund Policy governs all paid memberships, subscriptions, and digital in-app purchases made on the TheLaventra website and mobile application operated by [Company Legal Name] ("Company", "we", "our", or "us").',
        'By purchasing a subscription or digital feature on our website or mobile app, you agree to the terms outlined in this Refund Policy alongside our Terms & Conditions.',
      ],
    },
    {
      id: 'plans-membership',
      title: '2. Subscription Plans and Premium Membership',
      paragraphs: [
        `TheLaventra offers a Free tier (₹0) as well as paid subscription tiers: ${planSummary} (with weekly, monthly, or annual billing options where displayed at checkout).`,
        'Paid memberships unlock digital privileges—such as Unlimited Likes, Unlimited Rewind, monthly Super Likes, monthly Profile Boosts, Advanced Search Filters, Profile Visitors, Who Likes You, and Priority Visibility—immediately upon payment confirmation.',
      ],
    },
    {
      id: 'payment-processing',
      title: '3. Payment Processing (Website vs. Mobile App)',
      subsections: [
        {
          heading: '3.1 Website Subscriptions',
          bullets: [
            'Payments made on our website (https://www.thelaventra.com) are processed in Indian Rupees (INR) through our authorized third-party payment gateway partner (Cashfree Payments) via UPI, debit/credit cards, or net banking.',
          ],
        },
        {
          heading: '3.2 Mobile App Purchases',
          bullets: [
            'Where a subscription or digital purchase on the Android or iOS mobile application is billed through Google Play Billing or Apple In-App Purchase, payment processing, billing receipts, and refund rules are also subject to the respective Google Play or Apple App Store terms.',
            'Where the mobile app uses our direct Cashfree checkout flow, website gateway refund procedures apply.',
          ],
        },
      ],
    },
    {
      id: 'refund-eligibility',
      title: '4. Refund Eligibility',
      intro: 'Because digital dating features are provisioned instantaneously, refunds are granted only in verified exceptional circumstances, including:',
      bullets: [
        'Duplicate charges for the exact same subscription order and billing period.',
        'Debited payments where the transaction failed to activate your membership or digital feature within a reasonable verification window.',
        'Verified unauthorized transactions reported promptly with supporting documentation.',
        'Verified technical billing errors caused by our checkout system.',
      ],
    },
    {
      id: 'non-refundable',
      title: '5. Non-Refundable Payments',
      intro: 'Except where required by applicable Indian consumer protection law or explicitly stated in this policy, the following are non-refundable:',
      bullets: [
        'Active or partially used subscription periods once paid membership benefits have been provisioned to your account.',
        'Digital consumables and in-app features (such as Super Likes or Profile Boosts) once credited or used.',
        'Accounts suspended or terminated due to a violation of our Terms & Conditions (such as harassment, fake profiles, or fraud).',
        'Change of mind, lack of matches, or failure to cancel a plan before a renewal or expiry date.',
      ],
    },
    {
      id: 'duplicate-transactions',
      title: '6. Duplicate Transactions',
      paragraphs: [
        'If your bank account, UPI ID, or card is charged more than once for the same membership order due to a network timeout or gateway retry, the duplicate amount will be refunded in full upon verification of both transaction IDs.',
      ],
    },
    {
      id: 'failed-transactions',
      title: '7. Failed Transactions',
      paragraphs: [
        'If money is deducted from your bank or UPI account for a failed or dropped transaction and your membership is not activated, the amount is typically reversed automatically by your bank or payment gateway within [Insert Gateway Reversal Window, e.g., 5–7 business days]. If it is not reversed automatically, contact our support team with your order and UTR/transaction reference.',
      ],
    },
    {
      id: 'unauthorized-payments',
      title: '8. Unauthorized Payments',
      paragraphs: [
        'If you believe a charge on your account or payment method was unauthorized, notify us immediately and also report the transaction to your bank or card issuer. Verified unauthorized payments billed directly via our gateway will be investigated in coordination with our payment partner.',
      ],
    },
    {
      id: 'subscription-cancellation',
      title: '9. Subscription Cancellation',
      subsections: [
        {
          heading: '9.1 Website & Direct Checkout Cancellations',
          bullets: [
            'You can cancel an active paid membership at any time from the Membership page on our website or app. Cancellation stops future billing cycles; cancelling an active plan does not automatically trigger a refund for the current billing period.',
          ],
        },
        {
          heading: '9.2 Google Play / Apple App Store Subscriptions',
          bullets: [
            'If you subscribed via Google Play or the Apple App Store, you must manage and cancel your subscription directly in your Google Play Account or Apple ID Subscription settings prior to the renewal date.',
          ],
        },
      ],
    },
    {
      id: 'auto-renewal',
      title: '10. Auto-Renewal Policy',
      paragraphs: [
        'For memberships purchased via Cashfree one-time checkout on our website, subscriptions run for the selected billing duration (weekly, monthly, or annual) and expire automatically at the end of the term unless you manually renew or upgrade. No silent auto-debit is performed unless explicitly enrolled in a recurring mandate at checkout.',
        'For subscriptions purchased via Google Play or Apple App Store, auto-renewal is governed by the app store’s recurring billing settings unless cancelled at least 24 hours before the current period ends.',
      ],
    },
    {
      id: 'refund-request-process',
      title: '11. Refund Request Process',
      intro: 'To request an eligible refund for a direct website/gateway transaction:',
      bullets: [
        'Send an email to [Support Email Address] from your registered email address within [Insert Claim Window, e.g., 7 days] of the transaction.',
        'Include your registered mobile number, order ID / transaction reference, payment date, amount, and a brief description (or screenshot) of the billing issue.',
        'For purchases billed through Google Play or the Apple App Store, please submit your refund request directly through Google Play Help or Apple Report a Problem, as those stores control their billing.',
      ],
    },
    {
      id: 'refund-processing-time',
      title: '12. Refund Processing Time',
      paragraphs: [
        'We acknowledge refund requests within [Insert Acknowledgement SLA, e.g., 24–48 hours]. Once a refund is approved, it is initiated back to your original payment method (UPI, card, or bank account) and typically reflects within [Insert Refund Timeline, e.g., 5–7 business days], depending on your bank’s settlement cycle.',
      ],
    },
    {
      id: 'payment-disputes',
      title: '13. Payment Disputes and Chargebacks',
      paragraphs: [
        'We encourage you to contact our billing support desk before initiating a bank chargeback so we can resolve duplicate or failed-charge issues quickly. Unresolved or fraudulent chargebacks may result in temporary suspension of the associated account while the dispute is reviewed with the payment gateway.',
      ],
    },
    {
      id: 'refund-contact',
      title: '14. Contact and Support Information',
      paragraphs: [
        'Company Name: [Company Legal Name]',
        'Registered Address: [Registered Office Address]',
        'Billing & Support Email: [Support Email Address]',
        'Support Hours: [Insert Support Days and Hours, IST]',
      ],
    },
  ];
}

const TERMS_SECTIONS = [
  {
    id: 'terms-acceptance',
    title: '1. Introduction and Acceptance of Terms',
    paragraphs: [
      'Welcome to TheLaventra, a dating and matchmaking platform operated by [Company Legal Name] ("Company", "we", "our", or "us"). These Terms & Conditions ("Terms") govern your access to and use of our website (https://www.thelaventra.com) and mobile application (collectively, the "Platform").',
      'By creating an account, accessing, or using the Platform on either the website or mobile app, you agree to be legally bound by these Terms, our Privacy Policy, and our Refund Policy. If you do not agree, you must not use the Platform.',
    ],
  },
  {
    id: 'terms-eligibility',
    title: '2. Eligibility (18+ Only)',
    paragraphs: [
      'You must be at least 18 years of age and legally competent to enter into a binding contract under the Indian Contract Act, 1872 and other applicable laws to register or use the Platform.',
      'By using TheLaventra, you represent and warrant that you are 18 years or older, are not prohibited from using the Platform under any law, and have not been previously banned or removed from TheLaventra for safety or policy violations.',
    ],
  },
  {
    id: 'terms-registration',
    title: '3. Account Registration and Verification',
    paragraphs: [
      'You agree to provide accurate, current, and complete information during registration (including your name, date of birth, contact details, and profile information) and to keep your credentials confidential.',
      'We may require mobile OTP verification, email verification, live selfie capture, or optional government ID verification to help protect platform authenticity. You are responsible for all activity occurring under your account.',
    ],
  },
  {
    id: 'terms-profile-responsibilities',
    title: '4. User Profile Responsibilities',
    paragraphs: [
      'Your profile must represent you genuinely. Photos must clearly depict you and must not contain nudity, sexually explicit content, minors, copyrighted stock imagery, or misleading edits.',
      'Sensitive attributes such as religion, community, or annual income are optional and under your control. You are solely responsible for the accuracy of all details you publish.',
    ],
  },
  {
    id: 'terms-acceptable-use',
    title: '5. Acceptable Use Policy',
    paragraphs: [
      'You agree to use TheLaventra strictly for lawful, respectful, personal dating and matchmaking purposes. You must treat all members with dignity and respect their personal boundaries, privacy settings, and consent.',
    ],
  },
  {
    id: 'terms-prohibited',
    title: '6. Prohibited Activities',
    intro: 'You are strictly prohibited from engaging in any of the following on the website or mobile app:',
    bullets: [
      'Commercial solicitation, advertising, escorting, pyramid schemes, or promotional spam.',
      'Requesting or sending money, loans, gifts, OTPs, bank details, or financial favors from/to any user.',
      'Automated scraping, crawling, reverse-engineering, bypassing rate limits, or interfering with Platform security.',
      'Bypassing subscription limits, manipulating client-side requests, or attempting unauthorized access to private user data.',
      'Sharing or screenshotting another user’s private photos, contact information, or private chat transcripts without explicit consent.',
    ],
  },
  {
    id: 'terms-fake-profiles',
    title: '7. Fake Profiles and Impersonation',
    paragraphs: [
      'Creating duplicate accounts, catfishing, using another person’s photographs, or impersonating any individual or entity is strictly prohibited. Accounts found to be deceptive or impersonated will be permanently removed.',
    ],
  },
  {
    id: 'terms-harassment',
    title: '8. Harassment, Abuse, and Hate Speech',
    paragraphs: [
      'We maintain zero tolerance for harassment, stalking, threats, bullying, non-consensual sexual content, caste/religion-based slurs, or hate speech. Violations will result in immediate suspension or permanent termination and may be reported to law enforcement where required.',
    ],
  },
  {
    id: 'terms-ugc',
    title: '9. User-Generated Content',
    paragraphs: [
      'You retain ownership of the photos, bios, prompts, and messages ("User Content") you post on TheLaventra. By posting User Content, you grant us a non-exclusive, worldwide, royalty-free license to host, display, format, and moderate that content solely to operate and improve the Platform.',
      'We reserve the right to remove any User Content that violates these Terms or applicable Indian law (including the Information Technology Rules).',
    ],
  },
  {
    id: 'terms-matching-chat',
    title: '10. Matching and Communication Features',
    paragraphs: [
      'TheLaventra provides discovery feeds, search filters, likes, Super Likes, profile boosts, and real-time chat. Direct chat is available only after a mutual match between two users.',
      'We do not guarantee any minimum number of matches, responses, or relationship outcomes.',
    ],
  },
  {
    id: 'terms-premium-features',
    title: '11. Premium Membership and Paid Features',
    paragraphs: [
      'Paid plans (Basic, Gold, and Premium) and features (such as Unlimited Likes, Unlimited Rewind, Super Likes, Profile Boosts, Advanced Search Filters, Profile Visitors, and Who Likes You) are subject to tier-specific limits and usage cycles displayed at the time of purchase.',
      'Free users are subject to daily Like limits (20 Likes/day) and basic search filters.',
    ],
  },
  {
    id: 'terms-billing',
    title: '12. Subscription and Billing Terms',
    paragraphs: [
      'All prices on our website are listed in Indian Rupees (INR). Website and direct checkouts are processed via Cashfree Payments; mobile app store purchases (where applicable) are processed via Google Play or Apple App Store.',
      'Subscriptions remain active for the purchased billing cycle unless cancelled or terminated for a Terms violation. Cancellations and refund requests are governed by our Refund Policy.',
    ],
  },
  {
    id: 'terms-termination',
    title: '13. Account Suspension and Termination',
    paragraphs: [
      'We reserve the right to restrict, suspend, or permanently terminate your account without prior notice if you violate these Terms, fail verification, or pose a safety risk to our community.',
      'You may delete your account at any time from Settings on the website or mobile app.',
    ],
  },
  {
    id: 'terms-reporting-blocking',
    title: '14. Reporting and Blocking Users',
    paragraphs: [
      'You can block or report any user directly from their profile or chat screen. Blocked users cannot view your profile or message you. Our moderation team reviews safety reports and takes appropriate action.',
    ],
  },
  {
    id: 'terms-safety-guidelines',
    title: '15. Safety Guidelines for Dating and Meeting in Person',
    intro: 'Your safety matters. When connecting online and meeting in person:',
    bullets: [
      'Keep early conversations inside the Platform and never share financial information, OTPs, or home addresses prematurely.',
      'Always meet for the first few dates in well-lit public places during daytime or busy hours.',
      'Inform a trusted friend or family member of your meeting location and arrange your own transportation.',
      'Remember that identity checks reduce risk but do not guarantee every statement made by a user.',
    ],
  },
  {
    id: 'terms-ip',
    title: '16. Intellectual Property Rights',
    paragraphs: [
      'All trademarks, brand names ("TheLaventra"), logos, UI designs, software code, and Bio Card templates on the website and mobile app are the intellectual property of [Company Legal Name] or its licensors. You may not copy, modify, distribute, or commercially exploit them without prior written permission.',
    ],
  },
  {
    id: 'terms-liability',
    title: '17. Limitation of Liability',
    paragraphs: [
      'To the maximum extent permitted by applicable Indian law, [Company Legal Name] shall not be liable for any indirect, incidental, special, consequential, or punitive damages, or for the conduct, statements, or offline actions of any user on or off the Platform.',
    ],
  },
  {
    id: 'terms-disclaimer',
    title: '18. Disclaimer',
    paragraphs: [
      'The Platform is provided on an "as-is" and "as-available" basis without warranties of any kind, whether express or implied, including uninterrupted availability, error-free operation, or compatibility outcomes.',
    ],
  },
  {
    id: 'terms-indemnification',
    title: '19. Indemnification',
    paragraphs: [
      'You agree to indemnify and hold harmless [Company Legal Name], its officers, employees, and partners from any claims, losses, liabilities, or legal expenses arising out of your User Content, your violation of these Terms, or your violation of any third-party rights or laws.',
    ],
  },
  {
    id: 'terms-governing-law',
    title: '20. Governing Law and Jurisdiction',
    paragraphs: [
      'These Terms shall be governed by and construed in accordance with the laws of India. Subject to applicable consumer protection laws, any disputes arising out of or relating to these Terms or the Platform shall be subject to the exclusive jurisdiction of the competent courts at [Jurisdiction City, State, India].',
    ],
  },
  {
    id: 'terms-changes',
    title: '21. Changes to Terms',
    paragraphs: [
      'We may revise these Terms periodically. Updated Terms will be published on this page with an updated Effective Date. Continued use of the website or mobile application after changes take effect constitutes acceptance of the revised Terms.',
    ],
  },
  {
    id: 'terms-contact',
    title: '22. Contact Information',
    paragraphs: [
      'Company Name: [Company Legal Name]',
      'Registration / CIN: [Company Registration / CIN Number]',
      'Registered Address: [Registered Office Address]',
      'Support & Legal Email: [Support Email Address]',
    ],
  },
];

function StructuredLegalView({ badge, title, subtitle, updated, sections, onBack }) {
  const [activeId, setActiveId] = useState(sections[0].id);

  const scrollToSection = (id) => {
    setActiveId(id);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen w-full flex flex-col animate-fade-up">
      {/* Maroon Header Banner */}
      <div className="bg-[#4B0D2C] text-white py-10 sm:py-14 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto space-y-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-pink-100/80 hover:text-white transition"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>
          <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
            {badge}
          </div>
          <h1 className="font-serif-brand text-3xl sm:text-5xl font-bold">
            {title}
          </h1>
          <p className="text-sm sm:text-base text-pink-100/90 max-w-2xl leading-relaxed">
            {subtitle}
          </p>
          <div className="text-xs text-pink-100/75 pt-1">
            {updated}
          </div>
        </div>
      </div>

      {/* Main Content + Sticky TOC */}
      <div className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12 grid lg:grid-cols-12 gap-6 sm:gap-8 items-start">
        <aside className="lg:col-span-4 lg:sticky lg:top-20 surface-card rounded-3xl p-5 space-y-2">
          <div className="text-xs font-bold uppercase tracking-wider pb-1">
            Contents
          </div>
          <nav className="space-y-1 max-h-[65vh] overflow-y-auto pr-1">
            {sections.map((sec) => {
              const active = activeId === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => scrollToSection(sec.id)}
                  className={`w-full text-left px-3 py-1.5 rounded-xl text-xs transition ${
                    active
                      ? 'font-bold bg-pink-500/15 text-pink-600'
                      : 'hover:bg-pink-500/10 opacity-85 hover:opacity-100'
                  }`}
                >
                  {sec.title}
                </button>
              );
            })}
          </nav>
        </aside>

        <div className="lg:col-span-8 space-y-5">
          {sections.map((sec) => (
            <section
              key={sec.id}
              id={sec.id}
              className="surface-card rounded-3xl p-6 sm:p-8 space-y-3 scroll-mt-24"
            >
              <h2 className="font-serif-brand text-xl sm:text-2xl font-bold">
                {sec.title}
              </h2>
              {sec.intro && (
                <p className="text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  {sec.intro}
                </p>
              )}
              {sec.paragraphs?.map((p) => (
                <p key={p} className="text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  {p}
                </p>
              ))}
              {sec.bullets && (
                <ul className="list-disc pl-5 space-y-1.5 text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  {sec.bullets.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
              )}
              {sec.subsections?.map((sub) => (
                <div key={sub.heading} className="pt-2 space-y-2">
                  <h3 className="text-sm sm:text-base font-bold">
                    {sub.heading}
                  </h3>
                  {sub.bullets && (
                    <ul className="list-disc pl-5 space-y-1.5 text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                      {sub.bullets.map((b) => (
                        <li key={b}>{b}</li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function LegalPage({ type = 'privacy' }) {
  const navigate = useNavigate();
  const { data: plans = [] } = usePlansQuery();

  if (type === 'privacy') {
    return (
      <StructuredLegalView
        badge="Trust & Privacy"
        title="Privacy Policy"
        subtitle="How we collect, use, store, and protect your data across the TheLaventra website and mobile app."
        updated={EFFECTIVE_DATE_TEXT}
        sections={PRIVACY_SECTIONS}
        onBack={() => navigate(-1)}
      />
    );
  }

  if (type === 'terms') {
    return (
      <StructuredLegalView
        badge="Legal & Guidelines"
        title="Terms & Conditions"
        subtitle="Rules, eligibility, safety standards, and billing terms for using the TheLaventra website and mobile app."
        updated={EFFECTIVE_DATE_TEXT}
        sections={TERMS_SECTIONS}
        onBack={() => navigate(-1)}
      />
    );
  }

  return (
    <StructuredLegalView
      badge="Billing & Support"
      title="Refund Policy"
      subtitle="Clear refund, cancellation, and payment dispute rules for TheLaventra memberships on website and mobile."
      updated={EFFECTIVE_DATE_TEXT}
      sections={buildRefundSections(plans)}
      onBack={() => navigate(-1)}
    />
  );
}
