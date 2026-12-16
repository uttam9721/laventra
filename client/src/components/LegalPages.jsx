import { ArrowLeft, FileText, RefreshCw, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const LEGAL_CONTENT = {
  terms: {
    title: 'Terms of Service',
    updated: 'Last updated: December 2026',
    Icon: FileText,
    sections: [
      // sections: [

      {
        heading: '1. Eligibility & Account Registration',
        // body: 'You must be at least 18 years old and legally eligible to marry under applicable laws to create a Laventra profile. You agree to provide accurate name, contact, age, and personal details during registration.',
        body: 'You must be at least 18 years old and legally eligible to marry under applicable laws to create a Laventra profile. You agree to provide accurate name, contact, age, and personal details during registration.',
      },
      {
        heading: '2. Acceptable Conduct',
        body: 'Laventra is strictly for genuine matrimonial and family matchmaking purposes. Harassment, impersonation, commercial solicitation, or sharing offensive content is prohibited and may result in immediate account suspension.',
      },
      {
        heading: '3. Safety, Reporting & Blocking',
        body: 'Users can report suspicious profiles or block any member at any time. Our moderation team reviews safety reports promptly to keep the community trustworthy.',
      },
      {
        heading: '4. Membership & Payments',
        body: 'Paid memberships (Silver, Gold, and Premium) unlock additional contact and communication features and are billed via Stripe in INR as displayed at checkout.',
      },
    ],
  },
  refund: {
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
  },
  privacy: {
    title: 'Privacy Policy',
    updated: 'Last updated: December 2026',
    Icon: ShieldCheck,
    sections: [
      {
        heading: '1. Information We Collect',
        body: 'We collect the profile details you provide (name, email, phone number, date of birth, city, education, profession, family background, and photos) solely to operate your matrimonial profile and suggest compatible matches.',
      },
      {
        heading: '2. Password & Account Security',
        body: 'Passwords are encrypted using salted cryptographic hashing before storage and are never exposed in API responses. Sessions are secured using signed JWT tokens.',
      },
      {
        heading: '3. Privacy Controls',
        body: 'You control who can view your profile, photos, and contact details via your Profile & Privacy settings. Blocked members cannot view your profile or message you.',
      },
      {
        heading: '4. Data Deletion',
        body: 'You can permanently delete your Laventra account and associated profile data at any time from your settings.',
      },
    ],
  },
};

export default function LegalPage({ type = 'privacy' }) {
  const navigate = useNavigate();
  const doc = LEGAL_CONTENT[type] || LEGAL_CONTENT.privacy;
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
