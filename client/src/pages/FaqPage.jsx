import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Minus, Plus } from 'lucide-react';
import SeoHead from '../components/SeoHead';
import { buildBreadcrumbSchema, buildFaqSchema } from '../data/seoConfig';

const FAQ_ITEMS = [
  {
    category: 'Account',
    q: 'How do I create a profile?',
    a: 'Sign up with OTP verification, then complete your personal, career, lifestyle, and partner preferences.',
  },
  {
    category: 'Verification',
    q: 'Is every profile verified?',
    a: 'Accounts are verified by phone or email OTP, with optional government ID and live selfie verification reviewed by our team.',
  },
  {
    category: 'Privacy',
    q: 'Who can see my phone number?',
    a: 'Your phone number stays hidden until mutual interest or until you explicitly choose to share it.',
  },
  {
    category: 'Privacy',
    q: 'When can we start chatting?',
    a: 'Direct chat unlocks once both members accept the interest — keeping your inbox spam-free.',
  },
  {
    category: 'Privacy',
    q: 'Can I hide my photos?',
    a: 'Yes, you can set photo privacy to Everyone, Matches Only, or On Request in Settings.',
  },
  {
    category: 'Plans',
    q: 'What do membership plans start at?',
    a: 'Registration and browsing are free, and optional Silver, Gold, and Premium plans start at ₹49.',
  },
];

const CATEGORIES = ['All', 'Account', 'Verification', 'Privacy', 'Plans'];

export default function FaqPage() {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [openQuestion, setOpenQuestion] = useState(FAQ_ITEMS[0].q);

  const visibleFaqs = useMemo(() => {
    if (selectedCategory === 'All') return FAQ_ITEMS;
    return FAQ_ITEMS.filter((item) => item.category === selectedCategory);
  }, [selectedCategory]);

  const faqSchema = buildFaqSchema(FAQ_ITEMS);
  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: 'Home', path: '/' },
    { name: 'FAQ', path: '/faq' },
  ]);

  return (
    <main className="flex-1 flex flex-col">
      <SeoHead
        pathname="/faq"
        override={{
          jsonLd: {
            '@context': 'https://schema.org',
            '@graph': [breadcrumbSchema, faqSchema],
          },
        }}
      />

      <section className="relative overflow-hidden bg-[#3A0620] text-white">
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-8 py-14 sm:py-20 text-center space-y-3">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#EAB308]">
            Help Center
          </p>
          <h1 className="font-serif-brand text-3xl sm:text-5xl font-bold tracking-tight text-white">
            Your questions, clear answers
          </h1>
          <p className="text-sm sm:text-base text-pink-100/85 max-w-xl mx-auto">
            Everything you need to know about accounts, verification, privacy, and membership plans.
          </p>
          <div className="pt-2">
            <span className="inline-block w-10 h-0.5 rounded-full bg-[#EAB308]" />
          </div>
        </div>
      </section>

      <div className="max-w-6xl w-full mx-auto px-4 sm:px-8 py-10 sm:py-12 space-y-8">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="FAQ categories">
          {CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(category)}
                className={`px-4 py-2 rounded-full text-xs font-semibold transition ${
                  active ? 'btn-primary' : 'btn-secondary'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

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
                    <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--brand-primary)' }}>
                      {item.category}
                    </span>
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

        <section
          className="surface-card rounded-2xl px-6 sm:px-8 py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          style={{ background: 'var(--brand-soft)' }}
        >
          <div>
            <h2 className="font-serif-brand text-xl sm:text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
              Still have questions?
            </h2>
            <p className="text-xs sm:text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
              Talk to our support team anytime.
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
