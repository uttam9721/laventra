import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { usePlansQuery } from '../hooks/useLaventraData';

function buildRefundSections(plans = []) {
  const paidPlans = plans.filter((p) => (p.monthly ?? 0) > 0);
  const planSummary = paidPlans.length
    ? paidPlans
        .map((p) => `${p.name} (₹${p.monthly}/mo)`)
        .join(', ')
    : 'all active paid membership tiers listed on our Membership Plans page';

  return [
    {
      id: 'digital-plans',
      title: '1. Digital Membership Plans',
      paragraphs: [
        `TheLaventra currently offers ${planSummary}. Paid membership benefits—including direct messaging, Super Likes, and priority profile visibility—are activated immediately upon successful payment.`,
        'Because digital matchmaking privileges are provisioned instantaneously, completed subscription charges are generally non-refundable once the billing period begins.',
      ],
    },
    {
      id: 'eligible-refunds',
      title: '2. Duplicate, Failed, or Erroneous Charges',
      intro: 'You are eligible for a 100% refund in the following verified cases:',
      bullets: [
        'Your account or payment method was debited twice for the exact same billing cycle',
        'A transaction was debited from your bank or UPI account without activating your membership',
        'A verified technical billing error occurred on our checkout gateway',
      ],
      paragraphs: [
        'Approved refunds are processed back to your original payment method within 5–7 business days.',
      ],
    },
    {
      id: 'cancellation',
      title: '3. Plan Cancellation',
      paragraphs: [
        'You may cancel an active paid membership at any time from your Membership page. Cancelling prevents future renewals and reverts your account status without charging additional cycles.',
      ],
    },
    {
      id: 'request-refund',
      title: '4. How to Request a Refund',
      paragraphs: [
        'To report a billing issue or request an eligible refund, email support@thelaventra.com from your registered email address within 7 days of the transaction along with your payment reference ID and registered mobile number.',
        'Our billing support desk acknowledges refund requests within 24 hours and resolves verified claims within 5–7 business days.',
      ],
    },
  ];
}

const PRIVACY_SECTIONS = [
  {
    id: 'who-we-are',
    title: '1. Who we are',
    paragraphs: [
      'TheLaventra (https://www.thelaventra.com) is an Indian relationship and matrimonial platform dedicated to meaningful, family-respectful connections. This policy explains how we collect, use, share, and protect personal data on our website and mobile app.',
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
      'Payments: plan, amount and transaction ID. Card and UPI details are handled securely by our PCI-DSS compliant payment partners',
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
      'We keep your data while your account is active. After you delete your account, your profile is hidden immediately and personal data is erased within 30 days, except records required by applicable Indian law. Registration logs and dispute/fraud records are retained only as long as legally mandated or until open cases are resolved.',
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
      'Grievance Desk: TheLaventra Trust & Safety Team',
      'Email: support@thelaventra.com',
      'Support Hours: Monday to Saturday, 10:00 AM – 6:00 PM IST (India)',
      'We acknowledge complaints within 24 hours and resolve them within 7 days. Urgent complaints involving morphed images or impersonation are acted on within 2 hours.',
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
  const { data: plans = [] } = usePlansQuery();

  if (type === 'privacy') {
    return (
      <StructuredLegalView
        badge="Trust & Support"
        title="Privacy Policy"
        subtitle="Your search is personal. Here is what we collect, why, and the control you have."
        updated="Last updated: December 2026"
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
        subtitle="Clear guidelines for a respectful, genuine, and family-first experience on TheLaventra."
        updated="Last updated: December 2026"
        sections={TERMS_SECTIONS}
        onBack={() => navigate(-1)}
      />
    );
  }

  return (
    <StructuredLegalView
      badge="Billing & Support"
      title="Refund Policy"
      subtitle="Transparent billing, cancellation, and duplicate-charge protection for all TheLaventra memberships."
      updated="Last updated: December 2026"
      sections={buildRefundSections(plans)}
      onBack={() => navigate(-1)}
    />
  );
}
