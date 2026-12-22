import { useState } from 'react';
import { ArrowLeft, RefreshCw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const REFUND_CONTENT = {
  title: 'Refund Policy',
  updated: 'Last updated: December 2026',
  Icon: RefreshCw,
  sections: [
    {
      heading: '1. Digital Membership Plans',
      body: 'Laventra offers Silver (₹49), Gold (₹99), and Premium (₹199) membership plans. Because digital matchmaking features and verified contact views are activated immediately upon purchase, plan fees are generally non-refundable.',
    },
    {
      heading: '2. Duplicate or Failed Transactions',
      body: 'If your account was charged twice for the same plan or a payment succeeded on your card without activating your membership, you are eligible for a 100% refund within 5–7 business days.',
    },
    {
      heading: '3. How to Request a Refund',
      body: 'To report a billing issue or request an eligible refund, contact Laventra Support from your registered email with your payment reference ID within 7 days of the transaction.',
    },
  ],
};

const PRIVACY_SECTIONS = [
  {
    id: 'who-we-are',
    title: '1. Who we are',
    paragraphs: [
      'Laventra Matrimony is operated by [LEGAL COMPANY NAME], [REGISTERED ADDRESS]. This policy explains how we collect, use, share and protect personal data on our website and app. Laventra is a matrimonial service, meant only for people seeking marriage. It is not a dating service.',
    ],
  },
  {
    id: 'who-can-use',
    title: '2. Who can use Laventra',
    paragraphs: [
      'You must be legally eligible to marry under the law that applies to you. In India this currently means at least 18 years for women and 21 years for men. We do not knowingly collect data of anyone below these ages for a matrimonial profile, and we remove such profiles.',
      'A parent, sibling or relative may create a profile only with the knowledge and consent of the person it describes. That person can ask us to change or delete it at any time.',
    ],
  },
  {
    id: 'data-we-collect',
    title: '3. Data we collect',
    intro: 'We collect only what is needed to run a matrimonial service:',
    bullets: [
      'Account: name, mobile number, email, password, OTP records',
      'Profile: gender, date of birth, height, marital status, city, photos, about me',
      'Community: religion, community, caste (optional), mother tongue',
      'Career and family: education, profession, income range (optional), family details, partner preferences',
      'Sensitive details, only if you choose to give them: health or disability information, horoscope details',
      'Verification: government ID proof. Aadhaar is optional; if used, we ask for a masked copy and do not store the full number',
      'Activity: interests sent, matches, chats, reports and blocks',
      'Device: IP address, device type, app and browser logs, cookies',
      'Payments: plan, amount and transaction ID. Card and UPI details are handled by our payment partner, [PAYMENT PARTNER]',
    ],
  },
  {
    id: 'why-we-use-it',
    title: '4. Why we use it',
    intro: 'We ask for your consent before collecting your data, and use it to:',
    bullets: [
      'Create and verify your profile',
      'Suggest matches and show your profile to suitable members',
      'Enable interests and chat',
      'Process memberships',
      'Prevent fraud, fake profiles and harassment',
      'Send service messages, and offers only if you opt in',
      'Meet legal obligations',
    ],
  },
  {
    id: 'who-can-see',
    title: '5. Who can see your data',
    paragraphs: [
      'Registered members can see your profile details according to your privacy settings. Your ID documents are never shown to members. Your phone number and email are shared only when you allow it.',
      'We share data with service providers (hosting, SMS and OTP, ID verification, payments, support) under contracts that limit its use, and with courts or government agencies when the law requires it. We do not sell your personal data.',
      'Some providers may process data outside India, only as Indian law permits.',
    ],
  },
  {
    id: 'retention',
    title: '6. How long we keep it',
    paragraphs: [
      'We keep your data while your account is active. After you delete your account, your profile is hidden at once and data is erased within [NUMBER] days, except what the law requires us to keep. Registration records are kept for at least 180 days, and processing and access logs for at least one year. Records needed for fraud cases or disputes are kept until they are closed.',
    ],
  },
  {
    id: 'protection',
    title: '7. How we protect it',
    paragraphs: [
      'We use encryption in transit, restricted staff access, access logs and regular security checks. No system is completely secure. If a personal data breach affects you, we will inform you and the authorities as required by law.',
    ],
  },
  {
    id: 'your-rights',
    title: '8. Your rights',
    intro: 'You can, from your settings or by writing to us:',
    bullets: [
      'Get a summary of your data and how it is used',
      'Correct, complete or update it',
      'Delete your data or account',
      'Withdraw consent (some features may then stop working)',
      'Nominate a person to use your rights if you die or become incapable',
      'Complain to us, and then to the Data Protection Board of India as provided by law',
    ],
  },
  {
    id: 'stay-safe',
    title: '9. Stay safe',
    paragraphs: [
      'Never send money, OTPs, bank details or private photos to a match. Meet in a public place and tell your family. Verification reduces risk but does not guarantee that every statement in a profile is true, so please check details yourself. Report suspicious profiles immediately.',
    ],
  },
  {
    id: 'cookies',
    title: '10. Cookies',
    paragraphs: [
      'We use essential cookies to keep you signed in and secure. Analytics or marketing cookies are used only with your consent, and you can change this choice at any time.',
    ],
  },
  {
    id: 'grievance-officer',
    title: '11. Grievance Officer',
    paragraphs: [
      'Name: [GRIEVANCE OFFICER NAME]',
      'Email: support@laventra.com',
      'Address: [OFFICE ADDRESS]',
      'We acknowledge complaints within 24 hours and resolve them within 7 days. Complaints about intimate or morphed images of you, or a profile impersonating you, are acted on within 2 hours.',
    ],
  },
  {
    id: 'changes',
    title: '12. Changes to this policy',
    paragraphs: [
      'We will post changes on this page with a new date, and tell you in the app or by email if the change is significant.',
    ],
  },
];

const TERMS_SECTIONS = [
  {
    id: 'acceptance',
    title: '1. Acceptance of Terms',
    paragraphs: [
      'By accessing or using Laventra (website or mobile app), you agree to be bound by these Terms & Conditions and our Privacy Policy. If you do not agree, please do not use the service.',
    ],
  },
  {
    id: 'eligibility',
    title: '2. Eligibility & Matrimonial Purpose',
    paragraphs: [
      'Laventra is strictly a matrimonial platform meant for individuals genuinely seeking marriage. It is not a casual dating platform.',
      'You must be legally eligible to marry under applicable laws (in India, at least 18 years of age for women and 21 years for men). Profiles created by parents, siblings, or guardians must have the full knowledge and consent of the prospective bride or groom.',
    ],
  },
  {
    id: 'account-verification',
    title: '3. Account Registration & Verification',
    paragraphs: [
      'You agree to provide accurate, truthful, and up-to-date information during registration, including your name, contact details, age, education, profession, and family details.',
      'We reserve the right to verify profiles via OTP, government ID, or live selfie checks, and to suspend or remove accounts with false or misleading details.',
    ],
  },
  {
    id: 'acceptable-conduct',
    title: '4. Acceptable Conduct',
    intro: 'To keep Laventra respectful and family-safe, you agree NOT to:',
    bullets: [
      'Harass, stalk, abuse, or send unsolicited inappropriate messages to any member',
      'Create duplicate, fake, or impersonated profiles',
      'Use the platform for commercial solicitation, spam, or financial scams',
      'Share another member’s photos, contact details, or chats without consent',
    ],
  },
  {
    id: 'safety-blocking',
    title: '5. Safety, Reporting & Blocking',
    paragraphs: [
      'You can block any member or report suspicious profiles at any time from their profile or chat screen. Blocked members cannot view your profile or message you.',
      'Verification reduces risk, but Laventra does not guarantee the accuracy of every member statement. Always exercise caution and involve your family before meeting.',
    ],
  },
  {
    id: 'memberships-billing',
    title: '6. Membership Plans & Billing',
    paragraphs: [
      'Laventra offers Free as well as paid Silver, Gold, and Premium plans (billed weekly, monthly, or annually in INR as displayed at checkout). Only one paid plan can be active at a time.',
      'You may cancel an active subscription at any time from Membership Settings. Refund eligibility is governed by our Refund Policy.',
    ],
  },
  {
    id: 'termination',
    title: '7. Suspension & Account Termination',
    paragraphs: [
      'We may suspend or permanently terminate accounts that violate these Terms, receive verified safety complaints, or engage in fraudulent activity. You may delete your account at any time from Settings.',
    ],
  },
  {
    id: 'liability',
    title: '8. Limitation of Liability',
    paragraphs: [
      'Laventra provides a matchmaking platform on an "as-is" basis and is not responsible for offline interactions, agreements, or outcomes between members and their families.',
    ],
  },
  {
    id: 'governing-law',
    title: '9. Governing Law & Contact',
    paragraphs: [
      'These Terms are governed by the laws of India. For questions, complaints, or legal notices, contact support@laventra.com.',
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
          <nav className="space-y-1">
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
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function LegalPage({ type = 'privacy' }) {
  const navigate = useNavigate();

  if (type === 'privacy') {
    return (
      <StructuredLegalView
        badge="Trust & Support"
        title="Privacy Policy"
        subtitle="Your rishta search is personal. Here is what we collect, why, and the control you have."
        updated="Last updated: 23 December 2026"
        sections={PRIVACY_SECTIONS}
        onBack={() => navigate(-1)}
      />
    );
  }

  if (type === 'terms') {
    return (
      <StructuredLegalView
        badge="Trust & Support"
        title="Terms & Conditions"
        subtitle="Clear guidelines for a respectful, genuine, and family-first matrimonial experience on Laventra."
        updated="Last updated: 23 December 2026"
        sections={TERMS_SECTIONS}
        onBack={() => navigate(-1)}
      />
    );
  }

  const doc = REFUND_CONTENT;
  const Icon = doc.Icon;

  return (
    <div className="min-h-screen w-full py-10 px-4 sm:px-6 flex justify-center">
      <div className="max-w-3xl w-full surface-card rounded-[32px] p-6 sm:p-10 space-y-6 animate-fade-up h-fit">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold hover:text-pink-600 transition"
          style={{ color: 'var(--text-muted)' }}
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        <div className="flex items-center gap-3.5 pb-4 border-b" style={{ borderColor: 'var(--border-soft)' }}>
          <div className="w-12 h-12 rounded-2xl brand-gradient text-amber-300 flex items-center justify-center shadow-sm">
            <Icon className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-serif-brand text-2xl sm:text-3xl font-bold">{doc.title}</h1>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {doc.updated}
            </p>
          </div>
        </div>

        <div className="space-y-5">
          {doc.sections.map((sec) => (
            <div key={sec.heading} className="space-y-1.5">
              <h2 className="text-base font-bold">{sec.heading}</h2>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                {sec.body}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
