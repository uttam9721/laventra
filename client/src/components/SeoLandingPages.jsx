import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Heart,
  HelpCircle,
  
  Lock,
  Mail,
  MessageCircle,
  ShieldCheck,

  Sparkles,
} from 'lucide-react';
import SeoHead from './SeoHead';
import {
  RoyalAboutPage,
  RoyalBlogIndexPage,
  RoyalFaqPage,
  RoyalSafetyPage,
} from './RoyalEditorialPages';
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
  '/faq': {
    eyebrow: 'Frequently Asked Questions',
    h1: 'TheLaventra FAQ – Verification, Privacy, Chat & Membership',
    intro:
      'Clear answers on how TheLaventra works for Indian dating and family-first matrimony.',
    highlights: [
      {
        title: 'OTP & Optional ID Verification',
        body: 'Accounts start with mobile OTP or email verification, with optional government ID and live selfie review by our moderation team.',
      },
      {
        title: 'Private Contact & Photo Controls',
        body: 'Phone numbers and emails are never shown publicly. You control who views your photos (Everyone, Matches Only, or On Request).',
      },
      {
        title: 'Zero-Spam Mutual Chat',
        body: 'Direct messaging opens only after mutual interest acceptance, keeping conversations respectful and spam-free.',
      },
    ],
    faqs: [
      {
        q: 'How does TheLaventra verify profiles?',
        a: 'Every member signs up using OTP verification, completes structured personal, education, and family details, and can submit optional government ID and live selfie verification reviewed by our team.',
      },
      {
        q: 'Is my phone number visible to everyone?',
        a: 'No. Your phone number stays hidden until mutual interest or until you choose to share it.',
      },
      {
        q: 'Can parents manage a profile for their son or daughter?',
        a: 'Yes! Profiles clearly display Created For (Self / Daughter / Son) and Liked profiles make family review effortless.',
      },
      {
        q: 'Who can message me on TheLaventra Chat?',
        a: 'Only mutual matches can start a conversation in TheLaventra Chat—zero spam or unsolicited messages.',
      },
      {
        q: 'Is TheLaventra free to join?',
        a: 'Yes. Registration, profile creation, and browsing matches are free, with optional Silver (₹49), Gold (₹99), and Premium (₹199) plans for expanded messaging and priority features.',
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
  '/dating-in-chandigarh': {
    eyebrow: 'Chandigarh & Tricity',
    h1: 'Dating App & Matrimonial Platform in Chandigarh, Mohali & Panchkula',
    intro:
      'Meet genuine singles and marriage-minded matches across Chandigarh Tricity with OTP-verified profiles, structured bio-data, and respectful mutual-match messaging.',
    highlights: [
      {
        title: 'Discover Chandigarh & Tricity Matches',
        body: 'Filter profiles across Chandigarh, Mohali, Panchkula, and Punjab by profession, education, mother tongue, and lifestyle preferences.',
      },
      {
        title: 'Verified Profiles & Zero-Spam Chat',
        body: 'Every account uses OTP verification with optional ID and selfie review. Only mutual matches can message each other directly.',
      },
      {
        title: 'Serious Dating & Family Matrimony',
        body: 'Whether you are looking for a serious relationship in Chandigarh or a family-approved matrimonial match, your privacy stays protected.',
      },
    ],
    faqs: [
      {
        q: 'How can I meet genuine singles in Chandigarh on TheLaventra?',
        a: 'Create a free profile, set your preferred city to Chandigarh, Mohali, or Panchkula, browse compatible profiles, and start chatting once an interest is mutually accepted.',
      },
      {
        q: 'Is TheLaventra free to join in Chandigarh?',
        a: 'Yes, registration, profile creation, and browsing are free. Optional Silver, Gold, and Premium plans unlock unlimited chat and extra visibility.',
      },
    ],
  },
  '/dating-in-bangalore': {
    eyebrow: 'Bengaluru Singles & Professionals',
    h1: 'Dating App & Matrimonial Website in Bangalore',
    intro:
      'Designed for Bengaluru’s tech, startup, and creative professionals across Koramangala, Indiranagar, Whitefield, and HSR Layout seeking meaningful, long-term connections.',
    highlights: [
      {
        title: 'Built for Busy Bengaluru Schedules',
        body: 'Skip endless swiping with structured profiles showing career, lifestyle, languages (Kannada, Tamil, Telugu, Hindi, English), and relationship intent.',
      },
      {
        title: 'Serious Intent Without Inbox Spam',
        body: 'Direct messaging opens only after both members accept an interest, keeping conversations calm and respectful.',
      },
      {
        title: 'Verified Identities & Privacy Guard',
        body: 'OTP signup, optional ID/selfie checks, and private phone numbers keep your personal details under your control.',
      },
    ],
    faqs: [
      {
        q: 'How does TheLaventra help working professionals in Bangalore?',
        a: 'You can filter matches by Bengaluru, profession, education, and mother tongue so you connect with compatible people who share your pace and values.',
      },
      {
        q: 'Can I use TheLaventra in Kannada, Telugu, or Tamil?',
        a: 'Yes, TheLaventra supports English, Hindi, Kannada, Telugu, Tamil, Punjabi, Odia, and Hinglish in the web interface.',
      },
    ],
  },
  '/dating-in-mumbai': {
    eyebrow: 'Mumbai & MMR',
    h1: 'Dating App & Matrimonial Platform in Mumbai',
    intro:
      'Connect with genuine singles across Bandra, Powai, Andheri, South Mumbai, Thane, and Navi Mumbai who value authenticity, career respect, and long-term compatibility.',
    highlights: [
      {
        title: 'Curated Discovery Across Mumbai',
        body: 'Browse verified profiles across Mumbai and MMR with filters for profession, lifestyle habits, education, and family values.',
      },
      {
        title: 'Privacy-First Conversations',
        body: 'Your mobile number and email remain hidden; chat unlocks strictly when both sides accept an interest.',
      },
      {
        title: 'Dating or Family Matrimony',
        body: 'Move from thoughtful one-on-one conversations to family introductions at a pace that works for you.',
      },
    ],
    faqs: [
      {
        q: 'What makes TheLaventra suitable for Mumbai singles?',
        a: 'Mutual-consent messaging, OTP/ID verification, and clear relationship intent help filter out casual spam in a fast-paced metro.',
      },
    ],
  },
  '/dating-in-kolkata': {
    eyebrow: 'Kolkata & West Bengal',
    h1: 'Dating App & Matrimonial Website in Kolkata',
    intro:
      'Find thoughtful, verified matches across Salt Lake, New Town, Park Street, Ballygunge, and South Kolkata—blending modern compatibility with family warmth.',
    highlights: [
      {
        title: 'Values, Culture & Intellectual Fit',
        body: 'Share hobbies, educational background, career goals, and family preferences clearly in one structured profile.',
      },
      {
        title: 'Respectful Family-Friendly Flow',
        body: 'Ideal for both independent singles and families helping their loved ones find a compatible partner in Kolkata.',
      },
      {
        title: 'Protected Contact Information',
        body: 'Phone numbers, emails, and verification documents stay private and are never listed publicly.',
      },
    ],
    faqs: [
      {
        q: 'Can families create or review profiles in Kolkata?',
        a: 'Yes, profiles support a "Managed For" field (Self, Son, Daughter, Sibling) so individuals and families can align transparently.',
      },
    ],
  },
  '/dating-in-delhi': {
    eyebrow: 'Delhi & NCR',
    h1: 'Dating App & Matrimonial Platform in Delhi',
    intro:
      'Meet verified singles and marriage-minded professionals across South Delhi, Central Delhi, Dwarka, Rohini, and NCR with transparent bio-data and mutual-match chat.',
    highlights: [
      {
        title: 'Verified Profiles Across Delhi NCR',
        body: 'Connect across Delhi, Gurugram, Noida, and Faridabad with OTP authentication and optional ID/selfie verification.',
      },
      {
        title: 'Zero Unsolicited Messages',
        body: 'Only mutually accepted matches can chat, ensuring a safe, respectful environment for women and families.',
      },
      {
        title: 'Clear Compatibility Filters',
        body: 'Filter by age, education, profession, community, and lifestyle before sending an interest.',
      },
    ],
    faqs: [
      {
        q: 'Is TheLaventra safe for women in Delhi?',
        a: 'Yes. Phone numbers stay private, only mutual matches can message you, and block/report tools are available on every profile.',
      },
    ],
  },
  '/dating-in-noida': {
    eyebrow: 'Noida & Greater Noida',
    h1: 'Dating App & Matrimonial Website in Noida',
    intro:
      'Built for IT, media, and corporate professionals across Noida Sector 62, Sector 18, Noida Expressway, and Greater Noida seeking genuine relationships and marriage.',
    highlights: [
      {
        title: 'Local Noida & NCR Matching',
        body: 'Discover compatible matches working and living in Noida and Greater Noida without wading through unverified accounts.',
      },
      {
        title: 'Fast, Respectful Introductions',
        body: 'Send interests, shortlist favorites, and chat in real time once both sides accept.',
      },
      {
        title: 'Free Signup, Optional Plans',
        body: 'Register and create your profile for free, with affordable Silver, Gold, and Premium plans when you want unlimited chat.',
      },
    ],
    faqs: [
      {
        q: 'How do I find matches near Sector 62 or Greater Noida?',
        a: 'Set your city to Noida or use the city filter in Matches to discover compatible profiles across Noida and Delhi NCR.',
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
  { to: '/dating-in-chandigarh', label: 'Chandigarh' },
  { to: '/dating-in-bangalore', label: 'Bangalore' },
  { to: '/dating-in-mumbai', label: 'Mumbai' },
  { to: '/dating-in-kolkata', label: 'Kolkata' },
  { to: '/dating-in-delhi', label: 'Delhi' },
  { to: '/dating-in-noida', label: 'Noida' },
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

function Breadcrumbs({ items, light = false }) {
  return (
    <nav
      aria-label="Breadcrumb"
      className={`flex items-center gap-1.5 text-xs flex-wrap ${light ? 'text-pink-100/75' : ''}`}
      style={light ? undefined : { color: 'var(--text-muted)' }}
    >
      {items.map((item, idx) => (
        <span key={item.label} className="inline-flex items-center gap-1.5">
          {idx > 0 && <ChevronRight className="w-3.5 h-3.5 opacity-60" />}
          {item.to ? (
            <Link to={item.to} className={`hover:underline font-medium ${light ? 'text-pink-100/90 hover:text-white' : ''}`}>
              {item.label}
            </Link>
          ) : (
            <span className={`font-semibold ${light ? 'text-amber-300' : ''}`} style={light ? undefined : { color: 'var(--text-main)' }}>
              {item.label}
            </span>
          )}
        </span>
      ))}
    </nav>
  );
}

export function SeoTopicPage({ path, isAuthenticated = false }) {
  const [faqState, setFaqState] = useState({ path, idx: 0 });
  const openFaq = faqState.path === path ? faqState.idx : 0;
  if (path === '/about-us') return <RoyalAboutPage />;
  if (path === '/faq') return <RoyalFaqPage />;
  if (path === '/safety-guidelines') return <RoyalSafetyPage />;
  const page = PAGE_DATA[path];
  if (!page) return null;

  const faqSchema = page.faqs?.length ? buildFaqSchema(page.faqs) : null;
  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: 'Home', path: '/' },
    { name: page.eyebrow, path },
  ]);

  return (
    <div className="flex-1 flex flex-col">
      <SeoHead
        pathname={path}
        override={{
          jsonLd: {
            '@context': 'https://schema.org',
            '@graph': faqSchema ? [breadcrumbSchema, faqSchema] : [breadcrumbSchema],
          },
        }}
      />

      {/* Full-Width Editorial Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#1F0413] via-[#4A0E2E] to-[#2B071A] text-white">
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-pink-500/15 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-80 h-80 rounded-full bg-amber-400/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-6">
          <Breadcrumbs light items={[{ label: 'Home', to: '/' }, { label: page.eyebrow }]} />

          <div className="max-w-3xl space-y-4">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs font-semibold text-amber-300 backdrop-blur-xs">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{page.eyebrow}</span>
            </div>

            <h1 className="font-serif-brand text-3xl sm:text-5xl font-bold leading-[1.12] tracking-tight">
              {page.h1}
            </h1>

            <p className="text-sm sm:text-base text-pink-100/85 leading-relaxed max-w-2xl">
              {page.intro}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                to={isAuthenticated ? '/matches' : '/register'}
                className="px-6 py-3 rounded-2xl bg-white text-[#9D174D] hover:bg-pink-50 text-sm font-bold shadow-lg inline-flex items-center gap-2 transition"
              >
                <span>{isAuthenticated ? 'Browse Matches' : 'Get Started · Register Free'}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/membership"
                className="px-5 py-3 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-sm font-semibold inline-flex items-center gap-2 transition"
              >
                <span>View Membership Plans</span>
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-6 border-t border-white/15 max-w-2xl text-xs text-pink-100/90">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>OTP &amp; ID Verification</span>
            </div>
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-amber-300 shrink-0" />
              <span>Zero-Spam Mutual Chat</span>
            </div>
            <div className="flex items-center gap-2">
              <Heart className="w-4 h-4 text-pink-300 shrink-0" />
              <span>India-First Privacy Controls</span>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-12">
        {/* Highlights Grid */}
        <section className="grid md:grid-cols-3 gap-5">
          {page.highlights.map((item, idx) => (
            <article
              key={item.title}
              className="surface-card rounded-3xl p-6 sm:p-7 space-y-3 hover:-translate-y-0.5 hover:shadow-lg transition-all duration-200"
            >
              <div className="flex items-center justify-between">
                <div
                  className="w-11 h-11 rounded-2xl flex items-center justify-center"
                  style={{ background: 'var(--brand-soft)', color: 'var(--brand-primary)' }}
                >
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <span className="text-[11px] font-bold opacity-40">0{idx + 1}</span>
              </div>
              <h2 className="font-serif-brand text-xl font-bold">{item.title}</h2>
              <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                {item.body}
              </p>
            </article>
          ))}
        </section>

        {/* Contact Shortcut for /contact-us */}
        {path === '/contact-us' && (
          <section className="surface-card rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-pink-500/25">
            <div className="flex items-center gap-4">
              <div
                className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0"
                style={{ background: 'var(--brand-soft)', color: 'var(--brand-primary)' }}
              >
                <Mail className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-bold text-base sm:text-lg">Direct Support Email</h2>
                <p className="text-xs sm:text-sm" style={{ color: 'var(--text-muted)' }}>
                  support@thelaventra.com · Mon–Sat response for registered accounts
                </p>
              </div>
            </div>
            <a
              href="mailto:support@thelaventra.com"
              className="px-5 py-3 rounded-xl btn-primary text-xs font-bold inline-flex items-center gap-2 self-start sm:self-auto"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Email Support</span>
            </a>
          </section>
        )}

        {/* AEO FAQ Section */}
        {page.faqs?.length > 0 && (
          <section className="surface-card rounded-3xl p-6 sm:p-8 space-y-6">
            <div className="flex items-center gap-3">
              <div
                className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0"
                style={{ background: 'var(--brand-soft)', color: 'var(--brand-primary)' }}
              >
                <HelpCircle className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-serif-brand text-2xl font-bold">Frequently Asked Questions</h2>
                <p className="text-xs sm:text-sm" style={{ color: 'var(--text-muted)' }}>
                  Clear answers about how TheLaventra works
                </p>
              </div>
            </div>
            <div className="space-y-3">
              {page.faqs.map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={faq.q}
                    className="surface-subtle rounded-2xl overflow-hidden border border-transparent hover:border-pink-500/25 transition"
                  >
                    <button
                      type="button"
                      onClick={() => setFaqState({ path, idx: isOpen ? -1 : idx })}
                      aria-expanded={isOpen}
                      className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 font-semibold text-sm sm:text-base"
                    >
                      <span>{faq.q}</span>
                      <ChevronDown
                        className={`w-4 h-4 shrink-0 transition-transform ${
                          isOpen ? 'rotate-180 text-pink-500' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div
                        className="px-5 pb-4 pt-3 text-xs sm:text-sm leading-relaxed border-t"
                        style={{
                          color: 'var(--text-muted)',
                          borderColor: 'var(--border-soft)',
                        }}
                      >
                        {faq.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Internal Links Footer Card */}
        <section className="surface-card rounded-3xl p-6 sm:p-7 space-y-4">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <h2 className="text-xs font-bold uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
              Explore More on TheLaventra
            </h2>
            <a
              href="https://www.instagram.com/thelaventra.com_/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-semibold hover:underline"
              style={{ color: 'var(--brand-primary)' }}
            >
              Follow @thelaventra.com_ on Instagram →
            </a>
          </div>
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
    </div>
  );
}

export function BlogIndexPage() {
  return <RoyalBlogIndexPage posts={BLOG_POSTS} />;
}

export function LegacyBlogIndexPage() {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const categories = ['All', ...Array.from(new Set(BLOG_POSTS.map((p) => p.category)))];

  const visiblePosts =
    selectedCategory === 'All'
      ? BLOG_POSTS
      : BLOG_POSTS.filter((p) => p.category === selectedCategory);

  const featured = visiblePosts[0];
  const rest = visiblePosts.slice(1);

  return (
    <div className="flex-1 flex flex-col">
      <SeoHead pathname="/blog" />

      {/* Editorial Journal Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#1F0413] via-[#4A0E2E] to-[#2B071A] text-white">
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-pink-500/15 blur-3xl pointer-events-none" />
        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-5">
          <Breadcrumbs light items={[{ label: 'Home', to: '/' }, { label: 'Blog' }]} />
          <div className="max-w-3xl space-y-3">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs font-semibold text-amber-300">
              <BookOpen className="w-3.5 h-3.5" />
              <span>TheLaventra Journal</span>
            </div>
            <h1 className="font-serif-brand text-3xl sm:text-5xl font-bold leading-tight">
              Dating, Matrimony &amp; Relationship Guides for India
            </h1>
            <p className="text-sm sm:text-base text-pink-100/85 max-w-2xl leading-relaxed">
              Thoughtful, practical articles on finding a compatible life partner online, creating a genuine profile, staying safe, and building lasting relationships.
            </p>
          </div>
        </div>
      </section>

      <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-12 space-y-8">
        {/* Category Filter Bar */}
        <div className="flex flex-wrap items-center gap-2">
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2 rounded-full text-xs font-bold transition ${
                  active ? 'btn-primary shadow-sm' : 'surface-card hover:border-pink-500/40'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Featured Lead Article */}
        {featured && (
          <Link
            to={`/blog/${featured.slug}`}
            className="surface-card rounded-3xl overflow-hidden grid lg:grid-cols-12 hover:border-pink-500/40 hover:shadow-xl transition-all group"
          >
            <div className="lg:col-span-5 bg-gradient-to-br from-[#3D0C26] via-[#68123D] to-[#9D174D] text-white p-7 sm:p-9 flex flex-col justify-between min-h-[220px]">
              <div className="flex items-center justify-between text-xs">
                <span className="px-3 py-1 rounded-full bg-white/15 font-bold text-amber-300">
                  Featured · {featured.category}
                </span>
                <span className="text-pink-100/80">{featured.readTime}</span>
              </div>
              <div className="pt-8 space-y-2">
                <div className="text-xs uppercase tracking-widest text-pink-200/75 font-semibold">
                  Editor&apos;s Pick
                </div>
                <div className="font-serif-brand text-2xl font-bold leading-snug">
                  {featured.title}
                </div>
              </div>
            </div>
            <div className="lg:col-span-7 p-7 sm:p-9 flex flex-col justify-between space-y-5">
              <div className="space-y-3">
                <div className="flex items-center gap-3 text-xs" style={{ color: 'var(--text-muted)' }}>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    {featured.datePublished}
                  </span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {featured.readTime}
                  </span>
                </div>
                <h2 className="font-serif-brand text-2xl font-bold group-hover:text-pink-500 transition">
                  {featured.title}
                </h2>
                <p className="text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  {featured.description}
                </p>
              </div>
              <div className="inline-flex items-center gap-2 text-xs font-bold" style={{ color: 'var(--brand-primary)' }}>
                <span>Read full guide</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition" />
              </div>
            </div>
          </Link>
        )}

        {/* Article Grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {rest.map((post, idx) => (
            <Link
              key={post.slug}
              to={`/blog/${post.slug}`}
              className="surface-card rounded-3xl p-6 space-y-4 hover:border-pink-500/40 hover:-translate-y-0.5 hover:shadow-lg transition-all group flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs" style={{ color: 'var(--text-muted)' }}>
                  <span
                    className="px-2.5 py-0.5 rounded-full font-bold"
                    style={{ background: 'var(--brand-soft)', color: 'var(--brand-primary)' }}
                  >
                    {post.category}
                  </span>
                  <span>{post.readTime}</span>
                </div>
                <h2 className="font-serif-brand text-xl font-bold leading-snug group-hover:text-pink-500 transition">
                  {post.title}
                </h2>
                <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  {post.description}
                </p>
              </div>
              <div className="pt-3 border-t flex items-center justify-between text-xs" style={{ borderColor: 'var(--border-soft)' }}>
                <span style={{ color: 'var(--text-muted)' }}>Guide #{idx + 2}</span>
                <span className="inline-flex items-center gap-1 font-bold" style={{ color: 'var(--brand-primary)' }}>
                  <span>Read</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition" />
                </span>
              </div>
            </Link>
          ))}
        </div>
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
  const related = BLOG_POSTS.filter((p) => p.slug !== post.slug).slice(0, 3);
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
    <article className="flex-1 flex flex-col animate-fade-up">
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

      <header className="bg-gradient-to-br from-[#1F0413] via-[#4A0E2E] to-[#2B071A] text-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-5">
          <Breadcrumbs
            light
            items={[
              { label: 'Home', to: '/' },
              { label: 'Blog', to: '/blog' },
              { label: post.title },
            ]}
          />
          <div className="flex flex-wrap items-center gap-3 text-xs text-pink-100/80">
            <span className="px-3 py-1 rounded-full bg-white/15 font-bold text-amber-300">
              {post.category}
            </span>
            <span>Published {post.datePublished}</span>
            <span>· {post.readTime}</span>
          </div>
          <h1 className="font-serif-brand text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight">
            {post.title}
          </h1>
          <p className="text-sm sm:text-base text-pink-100/85 leading-relaxed max-w-2xl">
            {post.description}
          </p>
        </div>
      </header>

      <div className="max-w-4xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-12 space-y-8">
        <div className="surface-card rounded-3xl p-6 sm:p-10 space-y-7">
          {post.sections.map((sec) => (
            <section
              key={sec.heading}
              className="space-y-2.5 pl-4 border-l-2"
              style={{ borderColor: 'var(--brand-primary)' }}
            >
              <h2 className="font-serif-brand text-xl sm:text-2xl font-bold">{sec.heading}</h2>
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
            <Link to="/blog" className="px-5 py-2.5 rounded-xl btn-secondary text-xs font-semibold inline-flex items-center gap-1.5">
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>All Guides</span>
            </Link>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="font-serif-brand text-2xl font-bold">More Relationship &amp; Matrimony Guides</h2>
          <div className="grid sm:grid-cols-3 gap-4">
            {related.map((item) => (
              <Link
                key={item.slug}
                to={`/blog/${item.slug}`}
                className="surface-card rounded-2xl p-5 space-y-2 hover:border-pink-500/40 transition"
              >
                <div className="text-[11px] font-bold" style={{ color: 'var(--brand-primary)' }}>
                  {item.category}
                </div>
                <div className="font-serif-brand font-bold text-base leading-snug">{item.title}</div>
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  {item.readTime}
                </div>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </article>
  );
}
