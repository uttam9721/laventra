import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Ban,
  Check,
  Eye,
  Flag,
  Lock,
  MessageSquare,
  Minus,
  Plus,
  ShieldCheck,
} from 'lucide-react';
import SeoHead from './SeoHead';
import { buildBreadcrumbSchema, buildFaqSchema } from '../data/seoConfig';

function ArchOutlineSvg({ className = '' }) {
  return (
    <svg
      viewBox="0 0 220 220"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M28 220V116C28 68 70 30 110 8C150 30 192 68 192 116V220"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="M72 220V136C72 98 104 68 136 50C168 68 200 98 200 136V220"
        stroke="currentColor"
        strokeWidth="1.2"
        opacity="0.7"
      />
    </svg>
  );
}

export function RoyalArchHero({ title, subtitle }) {
  return (
    <section className="relative overflow-hidden bg-[#3A0620] text-white">
      <ArchOutlineSvg className="pointer-events-none absolute -bottom-2 left-0 w-44 sm:w-56 text-[#D4AF37]/30" />
      <ArchOutlineSvg className="pointer-events-none absolute -bottom-2 right-0 w-44 sm:w-56 text-[#D4AF37]/30 scale-x-[-1]" />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-8 py-14 sm:py-20 text-center space-y-3">
        <h1 className="font-serif-brand text-3xl sm:text-5xl font-bold tracking-tight text-white">
          {title}
        </h1>
        <p className="text-sm sm:text-base text-pink-100/85 max-w-xl mx-auto">
          {subtitle}
        </p>
        <div className="pt-2">
          <span className="inline-block w-10 h-0.5 rounded-full bg-[#EAB308]" />
        </div>
      </div>
    </section>
  );
}

export function StillHaveQuestionsBanner() {
  return (
    <section
      className="surface-card rounded-2xl px-6 sm:px-8 py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      style={{ background: 'var(--brand-soft)' }}
    >
      <div>
        <h2 className="font-serif-brand text-xl sm:text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
          Still have questions?
        </h2>
        <p className="text-xs sm:text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
          Talk to our support team.
        </p>
      </div>
      <Link
        to="/contact-us"
        className="inline-flex items-center justify-center px-6 py-2.5 rounded-full btn-primary text-xs sm:text-sm font-semibold shadow-xs transition shrink-0"
      >
        Contact support
      </Link>
    </section>
  );
}

const ABOUT_PILLARS = [
  { title: 'Family first', desc: 'Decisions made with family.' },
  { title: 'Trust', desc: 'Verified, genuine profiles.' },
  { title: 'Respect', desc: 'Conversations with dignity.' },
  { title: 'Privacy', desc: 'Your data, your control.' },
];

const ABOUT_STEPS = [
  { num: '1', label: 'Create a verified profile' },
  { num: '2', label: 'Explore and like profiles' },
  { num: '3', label: 'Connect and chat safely' },
];

export function RoyalAboutPage() {
  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: 'Home', path: '/' },
    { name: 'About Us', path: '/about-us' },
  ]);

  return (
    <div className="flex-1 flex flex-col">
      <SeoHead
        pathname="/about-us"
        override={{
          jsonLd: {
            '@context': 'https://schema.org',
            '@graph': [breadcrumbSchema],
          },
        }}
      />

      <RoyalArchHero
        title="A match that truly connects"
        subtitle="India's family-first matrimony platform"
      />

      <div className="max-w-7xl w-full mx-auto px-4 sm:px-8 py-10 sm:py-14 space-y-12">
        {/* Our belief */}
        <section className="grid md:grid-cols-12 gap-8 items-center">
          <div className="md:col-span-5 space-y-3">
            <h2 className="font-serif-brand text-2xl sm:text-3xl font-bold" style={{ color: 'var(--text-primary)' }}>
              Our belief
            </h2>
            <p className="text-sm sm:text-[15px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
              Marriage is not just about two people, it brings together two families.
              thelaventra is being built to earn the trust of both young people and their parents.
            </p>
          </div>
          <div className="md:col-span-7">
            <div className="relative overflow-hidden rounded-2xl bg-[#3A0620] h-56 sm:h-64 flex items-center justify-center shadow-sm">
              <svg
                viewBox="0 0 420 240"
                fill="none"
                aria-hidden="true"
                className="w-full h-full"
              >
                <path
                  d="M22 240V140C22 118 38 102 52 92C66 102 82 118 82 140V240"
                  stroke="#D4AF37"
                  strokeOpacity="0.35"
                  strokeWidth="1.2"
                />
                <path
                  d="M338 240V140C338 118 354 102 368 92C382 102 398 118 398 140V240"
                  stroke="#D4AF37"
                  strokeOpacity="0.35"
                  strokeWidth="1.2"
                />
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
                <circle
                  cx="192"
                  cy="132"
                  r="30"
                  stroke="#EAB308"
                  strokeWidth="5.5"
                />
                <circle
                  cx="228"
                  cy="132"
                  r="30"
                  stroke="#FDE68A"
                  strokeWidth="5.5"
                />
              </svg>
            </div>
          </div>
        </section>

        {/* 4 Pillars */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {ABOUT_PILLARS.map((pillar) => (
            <article
              key={pillar.title}
              className="surface-card rounded-2xl p-6 shadow-xs space-y-2.5"
            >
              <span className="inline-block w-7 h-0.5 rounded-full" style={{ background: 'var(--brand-primary)' }} />
              <h3 className="font-serif-brand text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
                {pillar.title}
              </h3>
              <p className="text-xs sm:text-sm" style={{ color: 'var(--text-muted)' }}>{pillar.desc}</p>
            </article>
          ))}
        </section>

        {/* Your journey in 3 steps */}
        <section className="space-y-5">
          <h2 className="font-serif-brand text-2xl sm:text-3xl font-bold text-center" style={{ color: 'var(--text-primary)' }}>
            Your journey in 3 steps
          </h2>
          <div className="grid md:grid-cols-3 gap-4">
            {ABOUT_STEPS.map((step) => (
              <div
                key={step.num}
                className="rounded-2xl bg-[#3A0620] text-white px-6 py-5 flex items-center gap-4 shadow-xs"
              >
                <span className="font-serif-brand text-2xl font-bold text-[#EAB308] shrink-0">
                  {step.num}
                </span>
                <span className="text-sm font-medium text-white">{step.label}</span>
              </div>
            ))}
          </div>
        </section>

        <StillHaveQuestionsBanner />
      </div>
    </div>
  );
}

const ROYAL_FAQS = [
  {
    category: 'Account',
    q: 'How do I create a profile?',
    a: 'Sign up with mobile OTP, then add career, family and partner preferences.',
  },
  {
    category: 'Verification',
    q: 'Is every profile verified?',
    a: 'Profiles are verified by phone and ID.',
  },
  {
    category: 'Privacy',
    q: 'Who can see my phone number?',
    a: 'Your number stays hidden until there is mutual interest.',
  },
  {
    category: 'Privacy',
    q: 'When can we start chatting?',
    a: 'Once both sides accept the interest.',
  },
  {
    category: 'Privacy',
    q: 'Can I hide my photos?',
    a: 'Yes, you decide who sees your profile and photos.',
  },
  {
    category: 'Plans',
    q: 'What do plans start at?',
    a: 'Plans start at ₹49.',
  },
];

export function RoyalFaqPage() {
  const [openQuestion, setOpenQuestion] = useState(ROYAL_FAQS[0].q);

  const visibleFaqs = ROYAL_FAQS;

  const faqSchema = buildFaqSchema(ROYAL_FAQS);
  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: 'Home', path: '/' },
    { name: 'FAQ', path: '/faq' },
  ]);

  return (
    <div className="flex-1 flex flex-col">
      <SeoHead
        pathname="/faq"
        override={{
          jsonLd: {
            '@context': 'https://schema.org',
            '@graph': [breadcrumbSchema, faqSchema],
          },
        }}
      />

      <RoyalArchHero
        title="Your questions, clear answers"
        subtitle="About accounts, verification, privacy and plans"
      />

      <div className="max-w-6xl w-full mx-auto px-4 sm:px-8 py-10 sm:py-12 space-y-8">
        <div className="space-y-3">
          {visibleFaqs.map((item) => {
            const isOpen = openQuestion === item.q;
            return (
              <div
                key={item.q}
                className="surface-card relative rounded-2xl transition shadow-xs overflow-hidden"
              >
                {isOpen && (
                  <span className="absolute left-0 top-3 bottom-3 w-1 rounded-r-full bg-[#EAB308]" />
                )}
                <button
                  type="button"
                  onClick={() => setOpenQuestion(isOpen ? '' : item.q)}
                  aria-expanded={isOpen}
                  className="w-full px-6 py-5 flex items-center justify-between gap-4 text-left"
                >
                  <div className="space-y-1">
                    <h2 className="font-serif-brand text-base sm:text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
                      {item.q}
                    </h2>
                    {isOpen && (
                      <p className="text-xs sm:text-sm leading-relaxed pt-1" style={{ color: 'var(--text-muted)' }}>
                        {item.a}
                      </p>
                    )}
                  </div>
                  <span
                    className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition ${
                      isOpen ? 'btn-primary' : ''
                    }`}
                    style={
                      isOpen
                        ? undefined
                        : { background: 'var(--brand-soft)', color: 'var(--brand-primary)' }
                    }
                  >
                    {isOpen ? <Minus className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                  </span>
                </button>
              </div>
            );
          })}
        </div>

        <StillHaveQuestionsBanner />
      </div>
    </div>
  );
}

const SAFETY_FEATURES = [
  {
    icon: ShieldCheck,
    title: 'ID verification',
    desc: 'Profiles are checked by phone OTP and ID.',
  },
  {
    icon: Lock,
    title: 'Private number',
    desc: 'Hidden until there is mutual interest.',
  },
  {
    icon: MessageSquare,
    title: 'Mutual chat only',
    desc: 'No messages unless both agree.',
  },
  {
    icon: Eye,
    title: 'Photo control',
    desc: 'You decide who sees your photos.',
  },
  {
    icon: Flag,
    title: 'Report',
    desc: 'You can report any profile.',
  },
  {
    icon: Ban,
    title: 'Block',
    desc: 'Block anyone instantly.',
  },
];

const BEFORE_YOU_MEET = [
  'Never share money, OTPs or bank details.',
  'Hold the first meeting in a public place.',
  'Tell your family the place and time.',
  'Confirm identity on a video call.',
];

export function RoyalSafetyPage() {
  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: 'Home', path: '/' },
    { name: 'Safety Guidelines', path: '/safety-guidelines' },
  ]);

  return (
    <div className="flex-1 flex flex-col">
      <SeoHead
        pathname="/safety-guidelines"
        override={{
          jsonLd: {
            '@context': 'https://schema.org',
            '@graph': [breadcrumbSchema],
          },
        }}
      />

      <RoyalArchHero
        title="Your safety comes first"
        subtitle="Verified matches, private conversations"
      />

      <div className="max-w-7xl w-full mx-auto px-4 sm:px-8 py-10 sm:py-14 space-y-12">
        <section className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {SAFETY_FEATURES.map((item) => {
            const Icon = item.icon;
            return (
              <article
                key={item.title}
                className="surface-card rounded-2xl p-6 shadow-xs space-y-3"
              >
                <span
                  className="w-10 h-10 rounded-full inline-flex items-center justify-center"
                  style={{ background: 'var(--brand-soft)', color: 'var(--brand-primary)' }}
                >
                  <Icon className="w-4 h-4" />
                </span>
                <h2 className="font-serif-brand text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
                  {item.title}
                </h2>
                <p className="text-xs sm:text-sm" style={{ color: 'var(--text-muted)' }}>{item.desc}</p>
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
              <div
                key={tip}
                className="surface-card rounded-xl px-5 py-3.5 flex items-center gap-3 shadow-xs"
              >
                <Check className="w-4 h-4 shrink-0" style={{ color: 'var(--brand-primary)' }} />
                <span className="text-xs sm:text-sm" style={{ color: 'var(--text-primary)' }}>{tip}</span>
              </div>
            ))}
          </div>
        </section>

        <StillHaveQuestionsBanner />
      </div>
    </div>
  );
}

const BLOG_CARD_STYLES = [
  { bg: 'bg-[#3A0620]', icon: ShieldCheck, label: 'SAFETY', title: 'How to spot a fake profile' },
  { bg: 'bg-[#D81B60]', icon: Eye, label: 'PROFILE', title: 'How to write a good bio' },
  { bg: 'bg-[#DDA91D]', icon: Eye, label: 'PHOTOS', title: 'Choosing the right photo' },
  { bg: 'bg-[#C2185B]', icon: MessageSquare, label: 'PARENTS', title: 'Talking to your parents' },
  { bg: 'bg-[#7A1442]', icon: Lock, label: 'MATCHING', title: 'What compatibility means' },
  { bg: 'bg-[#880E4F]', icon: ShieldCheck, label: 'WEDDING', title: 'Starting wedding planning' },
];

export function RoyalBlogIndexPage({ posts = [] }) {
  const featured = posts[0];
  const cards = posts.slice(1, 7);

  return (
    <div className="flex-1 flex flex-col">
      <SeoHead pathname="/blog" />

      <RoyalArchHero
        title="thelaventra Blog"
        subtitle="Clear advice on relationships, family and safety"
      />

      <div className="max-w-7xl w-full mx-auto px-4 sm:px-8 py-10 sm:py-14 space-y-6">
        {featured && (
          <Link
            to={`/blog/${featured.slug}`}
            className="surface-card rounded-2xl p-4 sm:p-5 grid md:grid-cols-12 gap-6 items-center shadow-xs hover:shadow-md transition group"
          >
            <div className="md:col-span-5 relative overflow-hidden rounded-xl bg-[#880E4F] h-48 sm:h-52 flex items-center justify-center">
              <svg
                viewBox="0 0 320 200"
                fill="none"
                aria-hidden="true"
                className="w-full h-full"
              >
                <path
                  d="M92 200V92C92 52 126 24 160 8C194 24 228 52 228 92V200"
                  fill="#3A0620"
                  stroke="#EAB308"
                  strokeWidth="1.5"
                />
                <path
                  d="M104 200V96C104 62 132 36 160 22C188 36 216 62 216 96V200"
                  stroke="#EAB308"
                  strokeOpacity="0.45"
                  strokeWidth="1"
                />
              </svg>
              <MessageSquare className="w-9 h-9 text-[#EAB308] absolute" />
            </div>
            <div className="md:col-span-7 space-y-3 pr-2">
              <div className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--brand-primary)' }}>
                FEATURED · FAMILY
              </div>
              <h2 className="font-serif-brand text-2xl sm:text-3xl font-bold leading-snug group-hover:text-pink-500 transition" style={{ color: 'var(--text-primary)' }}>
                The first family meeting: what to ask and notice
              </h2>
              <p className="text-xs sm:text-sm" style={{ color: 'var(--text-muted)' }}>
                Ways to keep the conversation easy and honest.
              </p>
              <div className="text-xs font-bold pt-1" style={{ color: 'var(--brand-primary)' }}>
                Read →
              </div>
            </div>
          </Link>
        )}

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {BLOG_CARD_STYLES.map((card, i) => {
            const targetPost = cards[i] || featured;
            const Icon = card.icon;
            return (
              <Link
                key={card.title}
                to={targetPost ? `/blog/${targetPost.slug}` : '/blog'}
                className="surface-card rounded-2xl p-3.5 shadow-xs hover:shadow-md transition group flex flex-col"
              >
                <div
                  className={`relative overflow-hidden rounded-xl ${card.bg} h-28 flex items-center justify-center`}
                >
                  <svg
                    viewBox="0 0 240 120"
                    fill="none"
                    aria-hidden="true"
                    className="w-full h-full"
                  >
                    <path
                      d="M72 120V60C72 34 96 16 120 6C144 16 168 34 168 60V120"
                      fill="white"
                      fillOpacity="0.14"
                      stroke="#FDE68A"
                      strokeOpacity="0.7"
                      strokeWidth="1.2"
                    />
                  </svg>
                  <Icon className="w-6 h-6 text-white/95 absolute" />
                </div>
                <div className="pt-3.5 px-1 pb-1 space-y-1.5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--brand-primary)' }}>
                      {card.label}
                    </div>
                    <h3 className="font-serif-brand text-lg font-bold mt-1 group-hover:text-pink-500 transition" style={{ color: 'var(--text-primary)' }}>
                      {card.title}
                    </h3>
                  </div>
                  <div className="text-xs font-medium pt-1" style={{ color: 'var(--text-muted)' }}>
                    Read →
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
