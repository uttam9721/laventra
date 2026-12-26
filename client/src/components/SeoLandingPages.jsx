import { Link, useParams } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Heart,
  HelpCircle,
  Mail,
  MessageCircle,
  Sparkles,
} from 'lucide-react';
import SeoHead from './SeoHead';
import { BLOG_POSTS, getBlogPostBySlug } from '../data/blogPosts';
import {
  BRAND_LOGO_URL,
  DEFAULT_OG_IMAGE,
  SITE_URL,
  buildBreadcrumbSchema,
  buildFaqSchema,
} from '../data/seoConfig';

const PAGE_DATA = {
  '/about-us': {
    eyebrow: 'About TheLaventra',
    h1: 'About TheLaventra – Dating & Matrimonial Platform in India',
    intro:
      'TheLaventra is built for Indian singles and families who want genuine, respectful connections without spam, fake profiles, or guesswork.',
    highlights: [
      {
        title: 'Modern Dating Meets Family Matrimony',
        body: 'Whether you prefer getting to know someone yourself for a serious relationship or involving family early for matrimony, TheLaventra supports both journeys with dignity.',
      },
      {
        title: 'Privacy & Verification First',
        body: 'Accounts start with OTP verification and optional government ID and live selfie checks. Direct chat unlocks only after mutual interest acceptance.',
      },
      {
        title: 'Transparent Membership',
        body: 'Create your profile and browse matches for free, with optional Silver, Gold, and Premium plans clearly listed with no hidden terms.',
      },
    ],
    faqs: [
      {
        q: 'What is TheLaventra?',
        a: 'TheLaventra is an Indian dating and matrimonial platform designed for singles and families seeking serious, compatible life partners with strong privacy controls.',
      },
      {
        q: 'Who can join TheLaventra?',
        a: 'Eligible adults seeking serious relationships or marriage can register for free, complete their bio-data, and connect with compatible profiles.',
      },
    ],
  },
  '/dating': {
    eyebrow: 'Indian Dating Platform',
    h1: 'Genuine Dating Website in India for Meaningful Connections',
    intro:
      'Explore an online dating platform in India built for singles who value real conversations, verified identities, and respectful boundaries.',
    highlights: [
      {
        title: 'Real Profiles, Zero Unsolicited Spam',
        body: 'Unlike open-inbox apps, messaging on TheLaventra is limited to mutual matches so every conversation starts with shared interest.',
      },
      {
        title: 'Filter by City, Profession & Lifestyle',
        body: 'Discover Indian singles in Bengaluru, Delhi NCR, Mumbai, Pune, Hyderabad, Chandigarh, and across India based on shared interests and goals.',
      },
      {
        title: 'Built for Clarity of Intent',
        body: 'Profiles highlight education, career, lifestyle, and relationship expectations upfront so you spend time with people aligned with your goals.',
      },
    ],
    faqs: [
      {
        q: 'What should I check before joining a dating platform?',
        a: 'Check how the platform verifies accounts, whether direct messaging requires mutual consent, how your phone number and photos are protected, and whether pricing is transparent.',
      },
      {
        q: 'Is online dating safe on TheLaventra?',
        a: 'TheLaventra protects members with OTP authentication, optional ID/selfie verification, block and report controls, and mutual-match messaging.',
      },
    ],
  },
  '/matrimony': {
    eyebrow: 'Family-First Matrimony',
    h1: 'Indian Matrimonial Website Built for Trust & Compatibility',
    intro:
      'Find compatible brides and grooms across India with structured matrimonial bio-data, community preferences, and family-friendly communication.',
    highlights: [
      {
        title: 'Structured Matrimonial Bio-Data',
        body: 'View education, profession, family type, mother tongue, community, and partner preferences in one clear, respectful format.',
      },
      {
        title: 'Designed for Singles & Parents',
        body: 'Profiles can be created for self, son, daughter, or sibling with transparent details that help both families align early.',
      },
      {
        title: 'Communities Across India',
        body: 'Connect across Hindu, Sikh, Muslim, Christian, Jain, and regional Indian communities with dedicated preference filters.',
      },
    ],
    faqs: [
      {
        q: 'What is a matrimonial website?',
        a: 'A matrimonial website is an online platform where individuals and families create detailed bio-data profiles to search for a compatible marriage partner based on values, lifestyle, education, and family background.',
      },
      {
        q: 'How do I create a matrimonial profile?',
        a: 'Sign up on TheLaventra, verify your account, add your personal, education, career, and family details, upload clear photos, and set your partner preferences.',
      },
    ],
  },
  '/free-dating': {
    eyebrow: 'Free Registration',
    h1: 'Free Dating Website Registration in India',
    intro:
      'Register for free on TheLaventra, build your profile, set partner preferences, and explore compatible matches before deciding if you want a paid upgrade.',
    highlights: [
      {
        title: 'Free Account & Profile Creation',
        body: 'Creating your account, adding photos, completing your bio-data, and browsing compatible profiles is free.',
      },
      {
        title: 'Send Interests & Shortlist Matches',
        body: 'Save profiles you like, send interests, and manage your preferences from your dashboard at no upfront cost.',
      },
      {
        title: 'Optional Affordable Upgrades',
        body: 'When you are ready for unlimited chat or priority visibility, optional Silver, Gold, and Premium plans are available.',
      },
    ],
    faqs: [
      {
        q: 'Is registration free on TheLaventra?',
        a: 'Yes. Registration, profile creation, photo uploads, and browsing profiles are free. Paid plans are optional for unlocking direct chat and advanced features.',
      },
      {
        q: 'What is the difference between free and paid plans?',
        a: 'Free members can create profiles, browse matches, shortlist, and send interests. Paid plans unlock direct messaging with mutual matches, super likes, and higher daily limits.',
      },
    ],
  },
  '/online-matrimony': {
    eyebrow: 'Online Matrimony India',
    h1: 'Online Matrimony in India – Verified Marriage Partner Search',
    intro:
      'Search compatible matrimonial profiles online with smart filters for city, profession, education, mother tongue, and community.',
    highlights: [
      {
        title: 'Smart Compatibility Filtering',
        body: 'Narrow down matches by age range, height, education, profession, city, state, religion, and lifestyle preferences.',
      },
      {
        title: 'Mutual Interest Workflow',
        body: 'Send an interest to profiles that resonate with you. Conversations open only when the other member accepts.',
      },
      {
        title: 'Mobile & Web Access',
        body: 'Manage your partner search seamlessly from desktop web or the mobile app with real-time notifications.',
      },
    ],
    faqs: [
      {
        q: 'How can I find a life partner online?',
        a: 'Create an honest profile with clear photos, filter candidates by core values and lifestyle, send thoughtful interests, and take time to get to know mutual matches respectfully.',
      },
      {
        q: 'What is the difference between dating and matrimony?',
        a: 'Dating focuses on getting to know someone one-on-one, while matrimony emphasizes marriage readiness and family alignment. TheLaventra supports both approaches respectfully.',
      },
    ],
  },
  '/find-life-partner': {
    eyebrow: 'Life Partner Search',
    h1: 'Find Your Life Partner Online with Confidence',
    intro:
      'Discover compatible partners who share your values, life goals, and outlook on family—supported by thoughtful matching and privacy.',
    highlights: [
      {
        title: 'Values Beyond Surface Swipes',
        body: 'Read complete profiles covering career goals, family background, hobbies, and partner expectations before connecting.',
      },
      {
        title: 'Respectful Pace',
        body: 'Move from shortlisted profiles to mutual interest and protected chat at a pace comfortable for both individuals.',
      },
      {
        title: 'Built-In Safety Tools',
        body: 'Keep phone numbers private and use block or report tools anytime you need.',
      },
    ],
    faqs: [
      {
        q: 'How do I choose a compatible life partner online?',
        a: 'Focus on alignment in life goals, communication respect, lifestyle habits, and family expectations rather than relying solely on surface-level filters.',
      },
    ],
  },
  '/serious-relationships': {
    eyebrow: 'Long-Term Commitment',
    h1: 'Serious Relationship & Marriage-Minded Dating Platform',
    intro:
      'Designed for Indian singles tired of casual apps—connect with people genuinely looking for committed, long-term relationships.',
    highlights: [
      {
        title: 'Intentional Community',
        body: 'Members join with clear relationship and marriage goals, creating a calmer and more respectful experience.',
      },
      {
        title: 'No Unwanted Messages',
        body: 'Only mutually accepted matches can chat, keeping your inbox focused on genuine conversations.',
      },
      {
        title: 'Real-Time Protected Chat',
        body: 'Communicate smoothly with typing indicators, read receipts, and message edit/delete controls.',
      },
    ],
    faqs: [
      {
        q: 'How is a serious relationship website different from casual apps?',
        a: 'Serious relationship platforms emphasize detailed profiles, verified identity, clear long-term intent, and mutual consent before messaging.',
      },
    ],
  },
  '/success-stories': {
    eyebrow: 'Community & Stories',
    h1: 'Meaningful Connections & Family Introductions on TheLaventra',
    intro:
      'See how thoughtful discovery, verified bio-data, and respectful conversations help Indian singles and families take the next step with confidence.',
    highlights: [
      {
        title: 'Step 1: Verified Bio-Data',
        body: 'Members share authentic personal, educational, and family details so compatible matches recognize shared values early.',
      },
      {
        title: 'Step 2: Mutual Acceptance',
        body: 'Both sides review preferences and accept an interest before starting a private conversation.',
      },
      {
        title: 'Step 3: Family Alignment',
        body: 'Once both individuals feel comfortable, families connect smoothly to plan next steps.',
      },
    ],
    faqs: [
      {
        q: 'How do couples connect on TheLaventra?',
        a: 'Members browse compatible profiles, send interests, chat privately once both accept, and involve their families when ready.',
      },
    ],
  },
  '/safety-guidelines': {
    eyebrow: 'Trust & Privacy',
    h1: 'Online Dating & Matrimonial Safety Guidelines',
    intro:
      'Your safety and privacy come first. Learn about TheLaventra protection features and practical steps for safe online conversations.',
    highlights: [
      {
        title: 'Verification & Identity Checks',
        body: 'Members authenticate via OTP and can complete optional government ID and live selfie verification reviewed by our moderation team.',
      },
      {
        title: 'Private Contact Details',
        body: 'Your mobile number, email address, and verification documents are never exposed publicly on search or match cards.',
      },
      {
        title: 'Block, Report & Screenshot Guard',
        body: 'Block or report suspicious behavior anytime. Our mobile app also includes screenshot protection on sensitive profile screens.',
      },
    ],
    faqs: [
      {
        q: 'Is my phone number visible to other users?',
        a: 'No. Your phone number and email remain private and are never shown publicly to other members.',
      },
      {
        q: 'How do I report a suspicious profile?',
        a: 'Open any profile, tap Report, select a reason, and our moderation team will review it promptly.',
      },
    ],
  },
  '/contact-us': {
    eyebrow: 'Support & Assistance',
    h1: 'Contact TheLaventra Support',
    intro:
      'Need help with account verification, membership plans, billing questions, or reporting a safety concern? Reach our team directly.',
    highlights: [
      {
        title: 'Member Support',
        body: 'Write to support@thelaventra.com from your registered email address for account, profile, or verification help.',
      },
      {
        title: 'Safety & Abuse Reports',
        body: 'Use the in-app Report button on any profile or email support@thelaventra.com with details so our team can act quickly.',
      },
      {
        title: 'Billing & Refunds',
        body: 'Include your registered email and payment reference ID when inquiring about duplicate charges or plan activation.',
      },
    ],
    faqs: [
      {
        q: 'How can I contact TheLaventra support?',
        a: 'You can reach our support team by emailing support@thelaventra.com with your registered account details.',
      },
    ],
  },
};

const RELATED_LINKS = [
  { to: '/dating', label: 'Dating in India' },
  { to: '/matrimony', label: 'Matrimony' },
  { to: '/free-dating', label: 'Free Dating' },
  { to: '/online-matrimony', label: 'Online Matrimony' },
  { to: '/find-life-partner', label: 'Find Life Partner' },
  { to: '/serious-relationships', label: 'Serious Relationships' },
  { to: '/safety-guidelines', label: 'Safety Guidelines' },
  { to: '/membership', label: 'Membership Plans' },
  { to: '/about-us', label: 'About Us' },
  { to: '/blog', label: 'Blog Guides' },
];

function Breadcrumbs({ items }) {
  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs flex-wrap" style={{ color: 'var(--text-muted)' }}>
      {items.map((item, idx) => (
        <span key={item.label} className="inline-flex items-center gap-1.5">
          {idx > 0 && <ChevronRight className="w-3.5 h-3.5 opacity-60" />}
          {item.to ? (
            <Link to={item.to} className="hover:underline font-medium">
              {item.name || item.label}
            </Link>
          ) : (
            <span className="font-semibold" style={{ color: 'var(--text-main)' }}>
              {item.name || item.label}
            </span>
          )}
        </span>
      ))}
    </nav>
  );
}

export function SeoTopicPage({ path, isAuthenticated = false }) {
  const page = PAGE_DATA[path];
  if (!page) return null;

  const faqSchema = page.faqs?.length ? buildFaqSchema(page.faqs) : null;
  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: 'Home', path: '/' },
    { name: page.eyebrow, path },
  ]);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8 animate-fade-up">
      <SeoHead
        pathname={path}
        override={{
          jsonLd: {
            '@context': 'https://schema.org',
            '@graph': faqSchema ? [breadcrumbSchema, faqSchema] : [breadcrumbSchema],
          },
        }}
      />

      <Breadcrumbs
        items={[
          { label: 'Home', to: '/' },
          { label: page.eyebrow },
        ]}
      />

      {/* Hero Card */}
      <section className="surface-card rounded-3xl p-6 sm:p-10 space-y-5">
        <div
          className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider"
          style={{ background: 'var(--brand-soft)', color: 'var(--brand-primary)' }}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>{page.eyebrow}</span>
        </div>
        <h1 className="font-serif-brand text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight">
          {page.h1}
        </h1>
        <p className="text-sm sm:text-base leading-relaxed max-w-3xl" style={{ color: 'var(--text-muted)' }}>
          {page.intro}
        </p>
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Link
            to={isAuthenticated ? '/matches' : '/register'}
            className="px-6 py-3 rounded-2xl btn-primary text-sm font-bold inline-flex items-center gap-2"
          >
            <span>{isAuthenticated ? 'Browse Matches' : 'Register Free'}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            to="/membership"
            className="px-5 py-3 rounded-2xl btn-secondary text-sm font-semibold inline-flex items-center gap-2"
          >
            <span>View Membership Plans</span>
          </Link>
        </div>
      </section>

      {/* Highlights Grid */}
      <section className="grid md:grid-cols-3 gap-5">
        {page.highlights.map((item) => (
          <article key={item.title} className="surface-card rounded-3xl p-6 space-y-2.5">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center"
              style={{ background: 'var(--brand-soft)', color: 'var(--brand-primary)' }}
            >
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <h2 className="font-serif-brand text-lg font-bold">{item.title}</h2>
            <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
              {item.body}
            </p>
          </article>
        ))}
      </section>

      {/* Contact Shortcut for /contact-us */}
      {path === '/contact-us' && (
        <section className="surface-card rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0"
              style={{ background: 'var(--brand-soft)', color: 'var(--brand-primary)' }}
            >
              <Mail className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-base">Direct Support Email</h2>
              <p className="text-xs sm:text-sm" style={{ color: 'var(--text-muted)' }}>
                support@thelaventra.com
              </p>
            </div>
          </div>
          <a
            href="mailto:support@thelaventra.com"
            className="px-5 py-2.5 rounded-xl btn-primary text-xs font-bold inline-flex items-center gap-2 self-start sm:self-auto"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Email Support</span>
          </a>
        </section>
      )}

      {/* AEO FAQ Section */}
      {page.faqs?.length > 0 && (
        <section className="surface-card rounded-3xl p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-2.5">
            <HelpCircle className="w-5 h-5" style={{ color: 'var(--brand-primary)' }} />
            <h2 className="font-serif-brand text-2xl font-bold">Frequently Asked Questions</h2>
          </div>
          <div className="space-y-4">
            {page.faqs.map((faq) => (
              <div
                key={faq.q}
                className="surface-subtle rounded-2xl p-4 sm:p-5 space-y-1.5"
              >
                <h3 className="font-bold text-sm sm:text-base">{faq.q}</h3>
                <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  {faq.a}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Internal Links Navigation */}
      <section className="surface-card rounded-3xl p-6 space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
          Explore TheLaventra
        </h2>
        <div className="flex flex-wrap gap-2">
          {RELATED_LINKS.filter((l) => l.to !== path).map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className="px-3.5 py-2 rounded-xl surface-subtle text-xs font-semibold hover:border-pink-500/40 border border-transparent transition"
            >
              {link.label}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

export function BlogIndexPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8 animate-fade-up">
      <SeoHead pathname="/blog" />

      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Blog' }]} />

      <section className="surface-card rounded-3xl p-6 sm:p-10 space-y-4">
        <div
          className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider"
          style={{ background: 'var(--brand-soft)', color: 'var(--brand-primary)' }}
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>TheLaventra Journal</span>
        </div>
        <h1 className="font-serif-brand text-3xl sm:text-4xl font-bold">
          Dating, Matrimony &amp; Relationship Guides for India
        </h1>
        <p className="text-sm sm:text-base max-w-2xl leading-relaxed" style={{ color: 'var(--text-muted)' }}>
          Thoughtful, practical articles on finding a compatible life partner online, staying safe, and building meaningful relationships.
        </p>
      </section>

      <div className="grid md:grid-cols-2 gap-5">
        {BLOG_POSTS.map((post) => (
          <Link
            key={post.slug}
            to={`/blog/${post.slug}`}
            className="surface-card rounded-3xl p-6 space-y-3 hover:border-pink-500/40 transition group flex flex-col justify-between"
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs" style={{ color: 'var(--text-muted)' }}>
                <span
                  className="px-2.5 py-0.5 rounded-full font-bold"
                  style={{ background: 'var(--brand-soft)', color: 'var(--brand-primary)' }}
                >
                  {post.category}
                </span>
                <span>{post.readTime}</span>
              </div>
              <h2 className="font-serif-brand text-xl font-bold group-hover:text-pink-600 transition">
                {post.title}
              </h2>
              <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                {post.description}
              </p>
            </div>
            <div className="pt-2 inline-flex items-center gap-1.5 text-xs font-bold" style={{ color: 'var(--brand-primary)' }}>
              <span>Read article</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition" />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

export function BlogArticlePage() {
  const { slug } = useParams();
  const post = getBlogPostBySlug(slug);

  if (!post) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-serif-brand text-3xl font-bold">Article Not Found</h1>
        <Link to="/blog" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl btn-primary text-xs font-bold">
          Back to Blog
        </Link>
      </div>
    );
  }

  const canonical = `${SITE_URL}/blog/${post.slug}`;
  const articleSchema = {
    '@context': 'https://schema.org',
    '@graph': [
      buildBreadcrumbSchema([
        { name: 'Home', path: '/' },
        { name: 'Blog', path: '/blog' },
        { name: post.title, path: `/blog/${post.slug}` },
      ]),
      {
        '@type': 'Article',
        headline: post.title,
        description: post.description,
        image: DEFAULT_OG_IMAGE,
        datePublished: post.datePublished,
        dateModified: post.dateModified,
        mainEntityOfPage: canonical,
        author: {
          '@type': 'Organization',
          name: 'TheLaventra Editorial Team',
        },
        publisher: {
          '@type': 'Organization',
          name: 'TheLaventra',
          logo: {
            '@type': 'ImageObject',
            url: BRAND_LOGO_URL,
          },
        },
      },
    ],
  };

  return (
    <article className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8 animate-fade-up">
      <SeoHead
        pathname={`/blog/${post.slug}`}
        override={{
          title: `${post.title} | TheLaventra`,
          description: post.description,
          canonical,
          ogType: 'article',
          robots: 'index, follow',
          jsonLd: articleSchema,
        }}
      />

      <Breadcrumbs
        items={[
          { label: 'Home', to: '/' },
          { label: 'Blog', to: '/blog' },
          { label: post.title },
        ]}
      />

      <header className="surface-card rounded-3xl p-6 sm:p-9 space-y-4">
        <div className="flex flex-wrap items-center gap-3 text-xs" style={{ color: 'var(--text-muted)' }}>
          <span
            className="px-2.5 py-0.5 rounded-full font-bold"
            style={{ background: 'var(--brand-soft)', color: 'var(--brand-primary)' }}
          >
            {post.category}
          </span>
          <span>Published {post.datePublished}</span>
          <span>· {post.readTime}</span>
        </div>
        <h1 className="font-serif-brand text-3xl sm:text-4xl font-bold leading-tight">
          {post.title}
        </h1>
        <p className="text-sm sm:text-base leading-relaxed" style={{ color: 'var(--text-muted)' }}>
          {post.description}
        </p>
      </header>

      <div className="surface-card rounded-3xl p-6 sm:p-9 space-y-6">
        {post.sections.map((sec) => (
          <section key={sec.heading} className="space-y-2">
            <h2 className="font-serif-brand text-xl font-bold">{sec.heading}</h2>
            <p className="text-sm sm:text-base leading-relaxed" style={{ color: 'var(--text-muted)' }}>
              {sec.body}
            </p>
          </section>
        ))}
      </div>

      <section className="surface-card rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-serif-brand text-xl font-bold flex items-center gap-2">
            <Heart className="w-5 h-5" style={{ color: 'var(--brand-primary)' }} />
            <span>Start Your Search on TheLaventra</span>
          </h2>
          <p className="text-xs sm:text-sm" style={{ color: 'var(--text-muted)' }}>
            Create a free profile with verified privacy controls.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/register" className="px-5 py-2.5 rounded-xl btn-primary text-xs font-bold">
            Register Free
          </Link>
          <Link to="/blog" className="px-5 py-2.5 rounded-xl btn-secondary text-xs font-semibold">
            More Guides
          </Link>
        </div>
      </section>
    </article>
  );
}
