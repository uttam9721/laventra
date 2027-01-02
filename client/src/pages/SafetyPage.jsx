import { Link } from 'react-router-dom';
import { Ban, Check, Eye, Flag, Lock, MessageSquare, ShieldCheck } from 'lucide-react';
import SeoHead from '../components/SeoHead';
import { buildBreadcrumbSchema } from '../data/seoConfig';

const SAFETY_FEATURES = [
  {
    icon: ShieldCheck,
    title: 'ID & OTP verification',
    desc: 'Every account is verified by phone or email OTP, with optional government ID and live selfie checks.',
  },
  {
    icon: Lock,
    title: 'Private contact number',
    desc: 'Your phone number stays hidden until mutual interest or until you choose to share it.',
  },
  {
    icon: MessageSquare,
    title: 'Mutual chat only',
    desc: 'Zero cold DMs — direct chat opens only after both members accept the interest.',
  },
  {
    icon: Eye,
    title: 'Photo privacy controls',
    desc: 'Choose who sees your photos: Everyone, Matches Only, or On Request.',
  },
  {
    icon: Flag,
    title: 'One-tap reporting',
    desc: 'Report suspicious or disrespectful behaviour directly from any profile or chat thread.',
  },
  {
    icon: Ban,
    title: 'Instant blocking',
    desc: 'Block anyone at any time to immediately stop all visibility and communication.',
  },
];

const BEFORE_YOU_MEET = [
  'Never share money, OTPs, or financial/bank details with anyone.',
  'Always hold your first in-person meeting in a busy public place.',
  'Share your meeting location and time with a trusted friend or family member.',
  'Verify identity over an in-app or video conversation before meeting.',
];

export default function SafetyPage() {
  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: 'Home', path: '/' },
    { name: 'Safety Guidelines', path: '/safety-guidelines' },
  ]);

  return (
    <main className="flex-1 flex flex-col">
      <SeoHead
        pathname="/safety-guidelines"
        override={{
          jsonLd: {
            '@context': 'https://schema.org',
            '@graph': [breadcrumbSchema],
          },
        }}
      />

      <section className="relative overflow-hidden bg-[#3A0620] text-white">
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-8 py-14 sm:py-20 text-center space-y-3">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#EAB308]">
            Trust &amp; Safety
          </p>
          <h1 className="font-serif-brand text-3xl sm:text-5xl font-bold tracking-tight text-white">
            Your safety comes first
          </h1>
          <p className="text-sm sm:text-base text-pink-100/85 max-w-xl mx-auto">
            Verified matches, private conversations, and full control over your visibility.
          </p>
          <div className="pt-2">
            <span className="inline-block w-10 h-0.5 rounded-full bg-[#EAB308]" />
          </div>
        </div>
      </section>

      <div className="max-w-7xl w-full mx-auto px-4 sm:px-8 py-10 sm:py-14 space-y-12">
        <section className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {SAFETY_FEATURES.map((item) => {
            const Icon = item.icon;
            return (
              <article key={item.title} className="surface-card rounded-2xl p-6 shadow-xs space-y-3">
                <span
                  className="w-10 h-10 rounded-full inline-flex items-center justify-center"
                  style={{ background: 'var(--brand-soft)', color: 'var(--brand-primary)' }}
                >
                  <Icon className="w-4 h-4" />
                </span>
                <h2 className="font-serif-brand text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
                  {item.title}
                </h2>
                <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  {item.desc}
                </p>
              </article>
            );
          })}
        </section>

        <section className="space-y-4">
          <h2 className="font-serif-brand text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
            Before you meet
          </h2>
          <div className="space-y-2.5">
            {BEFORE_YOU_MEET.map((tip) => (
              <div key={tip} className="surface-card rounded-xl px-5 py-3.5 flex items-center gap-3 shadow-xs">
                <Check className="w-4 h-4 shrink-0" style={{ color: 'var(--brand-primary)' }} />
                <span className="text-xs sm:text-sm" style={{ color: 'var(--text-primary)' }}>{tip}</span>
              </div>
            ))}
          </div>
        </section>

        <section
          className="surface-card rounded-2xl px-6 sm:px-8 py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          style={{ background: 'var(--brand-soft)' }}
        >
          <div>
            <h2 className="font-serif-brand text-xl sm:text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
              Need to report an issue?
            </h2>
            <p className="text-xs sm:text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
              Our moderation team reviews every safety report promptly.
            </p>
          </div>
          <Link
            to="/contact-us"
            className="inline-flex items-center justify-center px-6 py-2.5 rounded-full btn-primary text-xs sm:text-sm font-semibold shadow-xs shrink-0"
          >
            Contact support
          </Link>
        </section>
      </div>
    </main>
  );
}
