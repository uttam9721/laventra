import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Heart, MapPin, Minus, Plus, ShieldCheck, Sparkles } from 'lucide-react';
import SeoHead from '../components/SeoHead';
import { buildBreadcrumbSchema, buildFaqSchema } from '../data/seoConfig';

const HIGHLIGHTS = [
  {
    icon: ShieldCheck,
    title: 'Real Profiles, Zero Unsolicited Spam',
    body: 'Unlike open-inbox apps, messaging on thelaventra is limited to mutual matches so every conversation starts with shared interest.',
  },
  {
    icon: MapPin,
    title: 'Filter by City, Profession & Lifestyle',
    body: 'Discover Indian singles in Bengaluru, Delhi NCR, Mumbai, Pune, Hyderabad, Chandigarh, and across India based on shared values.',
  },
  {
    icon: Heart,
    title: 'Built for Clarity of Intent',
    body: 'Profiles highlight education, career, lifestyle, and relationship expectations upfront so you meet people aligned with your goals.',
  },
];

const CITY_LINKS = [
  { label: 'Dating in Chandigarh', path: '/dating-in-chandigarh' },
  { label: 'Dating in Delhi NCR', path: '/dating-in-delhi' },
  { label: 'Dating in Mumbai', path: '/dating-in-mumbai' },
  { label: 'Dating in Bangalore', path: '/dating-in-bangalore' },
  { label: 'Dating in Kolkata', path: '/dating-in-kolkata' },
  { label: 'Dating in Noida', path: '/dating-in-noida' },
];

const DATING_FAQS = [
  {
    q: 'What should I check before joining a dating platform?',
    a: 'Check how the platform verifies accounts, whether direct messaging requires mutual consent, how your phone number and photos are protected, and whether pricing is transparent.',
  },
  {
    q: 'Is online dating safe on thelaventra?',
    a: 'thelaventra protects members with OTP authentication, optional ID/selfie verification, block and report controls, and mutual-match messaging.',
  },
  {
    q: 'Can I browse matches for free?',
    a: 'Yes. Registration, profile creation, and browsing compatible matches are free, with optional Silver, Gold, and Premium plans for expanded chat and priority features.',
  },
];

export default function DatingPage({ isAuthenticated = false }) {
  const [openFaq, setOpenFaq] = useState(DATING_FAQS[0].q);

  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: 'Home', path: '/' },
    { name: 'Dating', path: '/dating' },
  ]);
  const faqSchema = buildFaqSchema(DATING_FAQS);

  return (
    <main className="flex-1 flex flex-col">
      <SeoHead
        pathname="/dating"
        override={{
          jsonLd: {
            '@context': 'https://schema.org',
            '@graph': [breadcrumbSchema, faqSchema],
          },
        }}
      />

      <section className="relative overflow-hidden bg-[#3A0620] text-white">
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-8 py-14 sm:py-20 text-center space-y-4">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#EAB308]">
            Indian Dating Platform
          </p>
          <h1 className="font-serif-brand text-3xl sm:text-5xl font-bold tracking-tight text-white max-w-3xl mx-auto">
            Genuine Dating in India for Meaningful Connections
          </h1>
          <p className="text-sm sm:text-base text-pink-100/85 max-w-2xl mx-auto">
            Explore an online dating platform built for singles who value real conversations, verified identities, and respectful boundaries.
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <Link
              to={isAuthenticated ? '/' : '/register'}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white text-[#3A0620] text-xs sm:text-sm font-bold shadow-sm hover:bg-pink-50 transition"
            >
              <Sparkles className="w-4 h-4 text-[#B51E5E]" />
              <span>{isAuthenticated ? 'Explore Matches' : 'Create Free Profile'}</span>
            </Link>
            <Link
              to="/membership"
              className="inline-flex items-center gap-1.5 px-6 py-3 rounded-full border border-white/30 text-white text-xs sm:text-sm font-semibold hover:bg-white/10 transition"
            >
              <span>View Plans</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      <div className="max-w-7xl w-full mx-auto px-4 sm:px-8 py-10 sm:py-14 space-y-12">
        <section className="grid md:grid-cols-3 gap-5">
          {HIGHLIGHTS.map((item) => {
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
                  {item.body}
                </p>
              </article>
            );
          })}
        </section>

        <section className="surface-card rounded-2xl p-6 sm:p-8 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-serif-brand text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
                Explore by City
              </h2>
              <p className="text-xs sm:text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
                Connect with verified singles in major Indian cities.
              </p>
            </div>
            <CheckCircle2 className="w-5 h-5" style={{ color: 'var(--brand-primary)' }} />
          </div>
          <div className="flex flex-wrap gap-2.5">
            {CITY_LINKS.map((city) => (
              <Link
                key={city.path}
                to={city.path}
                className="px-4 py-2 rounded-full btn-secondary text-xs font-semibold hover:opacity-90 transition"
              >
                {city.label}
              </Link>
            ))}
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="font-serif-brand text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
            Common Questions
          </h2>
          <div className="space-y-3">
            {DATING_FAQS.map((item) => {
              const isOpen = openFaq === item.q;
              return (
                <div key={item.q} className="surface-card rounded-2xl overflow-hidden shadow-xs">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? '' : item.q)}
                    aria-expanded={isOpen}
                    className="w-full px-6 py-4 flex items-center justify-between gap-4 text-left"
                  >
                    <span className="font-serif-brand text-base sm:text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
                      {item.q}
                    </span>
                    <span
                      className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${isOpen ? 'btn-primary' : ''}`}
                      style={isOpen ? undefined : { background: 'var(--brand-soft)', color: 'var(--brand-primary)' }}
                    >
                      {isOpen ? <Minus className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                    </span>
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-5 text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </main>
  );
}
