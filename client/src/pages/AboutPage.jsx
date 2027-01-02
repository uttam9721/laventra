import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, HeartHandshake, Lock, ShieldCheck, Sparkles } from 'lucide-react';
import SeoHead from '../components/SeoHead';
import { buildBreadcrumbSchema } from '../data/seoConfig';

const PILLARS = [
  {
    icon: HeartHandshake,
    title: 'Family first',
    desc: 'Thoughtful profiles with family, education, and values clearly presented so decisions are made with confidence.',
  },
  {
    icon: ShieldCheck,
    title: 'Trust',
    desc: 'OTP authentication with optional government ID and live selfie verification reviewed by our moderation team.',
  },
  {
    icon: Sparkles,
    title: 'Respect',
    desc: 'Direct messaging opens only after mutual interest acceptance — zero unsolicited spam or cold DMs.',
  },
  {
    icon: Lock,
    title: 'Privacy',
    desc: 'Phone numbers stay hidden until mutual interest, and you control photo visibility at every step.',
  },
];

const JOURNEY_STEPS = [
  { num: '01', title: 'Create a verified profile', desc: 'Sign up with OTP and add your personal, career, and partner preferences.' },
  { num: '02', title: 'Explore and shortlist matches', desc: 'Filter by city, community, lifestyle, and relationship goals with full transparency.' },
  { num: '03', title: 'Connect and chat safely', desc: 'Send interests, unlock mutual chat, and involve your family when ready.' },
];

export default function AboutPage() {
  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: 'Home', path: '/' },
    { name: 'About Us', path: '/about-us' },
  ]);

  return (
    <main className="flex-1 flex flex-col">
      <SeoHead
        pathname="/about-us"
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
            About thelaventra
          </p>
          <h1 className="font-serif-brand text-3xl sm:text-5xl font-bold tracking-tight text-white">
            A match that truly connects
          </h1>
          <p className="text-sm sm:text-base text-pink-100/85 max-w-xl mx-auto">
            India&apos;s verified dating &amp; serious matchmaking platform built on honesty, privacy, and mutual respect.
          </p>
          <div className="pt-2">
            <span className="inline-block w-10 h-0.5 rounded-full bg-[#EAB308]" />
          </div>
        </div>
      </section>

      <div className="max-w-7xl w-full mx-auto px-4 sm:px-8 py-10 sm:py-14 space-y-12">
        <section className="grid md:grid-cols-12 gap-8 items-center">
          <div className="md:col-span-6 space-y-4">
            <h2 className="font-serif-brand text-2xl sm:text-3xl font-bold" style={{ color: 'var(--text-primary)' }}>
              Our belief
            </h2>
            <p className="text-sm sm:text-[15px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
              Great relationships start with real chemistry, honesty, and mutual respect.
              thelaventra is built to help verified singles meet with confidence, clear intent, and zero spam.
            </p>
            <ul className="space-y-2 pt-1">
              {[
                'Verified profiles with OTP and optional ID + selfie checks',
                'Zero unsolicited messages — chat unlocks on mutual interest',
                'Transparent Silver, Gold, and Premium membership tiers',
              ].map((point) => (
                <li key={point} className="flex items-start gap-2.5 text-xs sm:text-sm" style={{ color: 'var(--text-primary)' }}>
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--brand-primary)' }} />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-6">
            <div className="relative overflow-hidden rounded-2xl bg-[#3A0620] h-60 sm:h-72 flex items-center justify-center shadow-sm">
              <svg viewBox="0 0 420 240" fill="none" aria-hidden="true" className="w-full h-full">
                <path
                  d="M126 240V108C126 62 168 30 210 10C252 30 294 62 294 108V240"
                  fill="#880E4F"
                  stroke="#EAB308"
                  strokeWidth="1.5"
                />
                <path
                  d="M138 240V114C138 74 174 44 210 26C246 44 282 74 282 114V240"
                  stroke="#EAB308"
                  strokeOpacity="0.45"
                  strokeWidth="1"
                />
                <circle cx="192" cy="132" r="30" stroke="#EAB308" strokeWidth="5.5" />
                <circle cx="228" cy="132" r="30" stroke="#FDE68A" strokeWidth="5.5" />
              </svg>
            </div>
          </div>
        </section>

        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <article key={pillar.title} className="surface-card rounded-2xl p-6 shadow-xs space-y-3">
                <span
                  className="w-10 h-10 rounded-full inline-flex items-center justify-center"
                  style={{ background: 'var(--brand-soft)', color: 'var(--brand-primary)' }}
                >
                  <Icon className="w-4 h-4" />
                </span>
                <h3 className="font-serif-brand text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
                  {pillar.title}
                </h3>
                <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  {pillar.desc}
                </p>
              </article>
            );
          })}
        </section>

        <section className="space-y-5">
          <h2 className="font-serif-brand text-2xl sm:text-3xl font-bold text-center" style={{ color: 'var(--text-primary)' }}>
            Your journey in 3 steps
          </h2>
          <div className="grid md:grid-cols-3 gap-4">
            {JOURNEY_STEPS.map((step) => (
              <div key={step.num} className="rounded-2xl bg-[#3A0620] text-white p-6 space-y-2 shadow-xs">
                <span className="font-serif-brand text-2xl font-bold text-[#EAB308] block">{step.num}</span>
                <h3 className="text-base font-bold text-white">{step.title}</h3>
                <p className="text-xs text-pink-100/80 leading-relaxed">{step.desc}</p>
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
              Still have questions?
            </h2>
            <p className="text-xs sm:text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
              Talk to our support team or explore our safety guidelines.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              to="/safety-guidelines"
              className="inline-flex items-center justify-center px-5 py-2.5 rounded-full btn-secondary text-xs sm:text-sm font-semibold"
            >
              Safety Guidelines
            </Link>
            <Link
              to="/contact-us"
              className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-full btn-primary text-xs sm:text-sm font-semibold shadow-xs"
            >
              <span>Contact support</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
