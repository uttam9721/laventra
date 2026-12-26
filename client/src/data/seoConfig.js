export const SITE_URL = 'https://www.thelaventra.com';
export const DEFAULT_OG_IMAGE = `${SITE_URL}/hero-couple-banner.jpg`;
export const BRAND_LOGO_URL = `${SITE_URL}/laventra-logo.png`;

export function buildBreadcrumbSchema(items = []) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: item.path ? `${SITE_URL}${item.path}` : SITE_URL,
    })),
  };
}

export function buildFaqSchema(faqs = []) {
  return {
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.a,
      },
    })),
  };
}

export const PUBLIC_SEO_ROUTES = {
  '/': {
    title: 'TheLaventra – Dating & Matrimonial Platform in India',
    description:
      'Discover meaningful connections and find compatible life partners with TheLaventra. Explore verified dating and family-first matrimonial services across India.',
    canonical: `${SITE_URL}/`,
    robots: 'index, follow',
    changefreq: 'daily',
    priority: '1.0',
  },
  '/about-us': {
    title: 'About TheLaventra – Indian Dating & Matrimonial Platform',
    description:
      'Learn about TheLaventra, our mission to combine modern Indian dating with family-first matrimony, identity verification, and respectful privacy.',
    canonical: `${SITE_URL}/about-us`,
    robots: 'index, follow',
    changefreq: 'monthly',
    priority: '0.8',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'About Us', path: '/about-us' },
    ],
  },
  '/dating': {
    title: 'Dating Website in India – Genuine Singles Platform | TheLaventra',
    description:
      'Explore an authentic Indian dating website for singles seeking real, respectful connections with OTP-verified profiles and zero-spam messaging.',
    canonical: `${SITE_URL}/dating`,
    robots: 'index, follow',
    changefreq: 'weekly',
    priority: '0.9',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Dating in India', path: '/dating' },
    ],
  },
  '/matrimony': {
    title: 'Best Matrimonial Website in India – Online Matrimony | TheLaventra',
    description:
      'Connect with compatible brides and grooms on TheLaventra, an Indian matrimonial website built around verified profiles, family values, and privacy.',
    canonical: `${SITE_URL}/matrimony`,
    robots: 'index, follow',
    changefreq: 'weekly',
    priority: '0.9',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Matrimony', path: '/matrimony' },
    ],
  },
  '/free-dating': {
    title: 'Free Dating Website in India – Free Registration | TheLaventra',
    description:
      'Create a free account on TheLaventra to browse compatible Indian singles, set preferences, and send interests with optional upgrade plans.',
    canonical: `${SITE_URL}/free-dating`,
    robots: 'index, follow',
    changefreq: 'weekly',
    priority: '0.8',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Free Dating', path: '/free-dating' },
    ],
  },
  '/online-matrimony': {
    title: 'Online Matrimony in India – Marriage Partner Search | TheLaventra',
    description:
      'Search verified matrimonial profiles online across Hindu, Sikh, Muslim, Christian, and regional Indian communities on TheLaventra.',
    canonical: `${SITE_URL}/online-matrimony`,
    robots: 'index, follow',
    changefreq: 'weekly',
    priority: '0.8',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Online Matrimony', path: '/online-matrimony' },
    ],
  },
  '/find-life-partner': {
    title: 'Find Life Partner Online in India | TheLaventra',
    description:
      'Find a compatible life partner online using structured bio-data, education and career filters, and mutual-interest chat on TheLaventra.',
    canonical: `${SITE_URL}/find-life-partner`,
    robots: 'index, follow',
    changefreq: 'weekly',
    priority: '0.8',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Find Life Partner', path: '/find-life-partner' },
    ],
  },
  '/serious-relationships': {
    title: 'Serious Relationship & Long-Term Dating Website | TheLaventra',
    description:
      'Built for Indian singles seeking serious, long-term relationships and marriage—with mutual-match messaging and clear intent.',
    canonical: `${SITE_URL}/serious-relationships`,
    robots: 'index, follow',
    changefreq: 'weekly',
    priority: '0.8',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Serious Relationships', path: '/serious-relationships' },
    ],
  },
  '/success-stories': {
    title: 'Success Stories & Meaningful Connections | TheLaventra',
    description:
      'Read how Indian couples and families connect thoughtfully through verified profiles and respectful conversations on TheLaventra.',
    canonical: `${SITE_URL}/success-stories`,
    robots: 'index, follow',
    changefreq: 'weekly',
    priority: '0.7',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Success Stories', path: '/success-stories' },
    ],
  },
  '/safety-guidelines': {
    title: 'Safe Online Dating & Matrimonial Safety Guidelines | TheLaventra',
    description:
      'Learn how TheLaventra protects member privacy with OTP/ID checks, screenshot guards, mutual-match chat, and practical online safety tips.',
    canonical: `${SITE_URL}/safety-guidelines`,
    robots: 'index, follow',
    changefreq: 'monthly',
    priority: '0.8',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Safety Guidelines', path: '/safety-guidelines' },
    ],
  },
  '/membership': {
    title: 'Pricing & Membership Plans – Silver, Gold & Premium | TheLaventra',
    description:
      'Compare TheLaventra Free, Silver (₹49), Gold (₹99), and Premium (₹199) membership plans for verified chat, super likes, and priority discovery.',
    canonical: `${SITE_URL}/membership`,
    robots: 'index, follow',
    changefreq: 'weekly',
    priority: '0.9',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Pricing & Plans', path: '/membership' },
    ],
  },
  '/login': {
    title: 'Login – Sign In to Your Account | TheLaventra',
    description:
      'Sign in to your TheLaventra dating and matrimonial account to view matches, interests, and messages.',
    canonical: `${SITE_URL}/login`,
    robots: 'index, follow',
    changefreq: 'monthly',
    priority: '0.6',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Login', path: '/login' },
    ],
  },
  '/register': {
    title: 'Register Free – Create Profile | TheLaventra',
    description:
      'Create a free TheLaventra profile in minutes to connect with verified Indian singles and matrimonial matches.',
    canonical: `${SITE_URL}/register`,
    robots: 'index, follow',
    changefreq: 'monthly',
    priority: '0.7',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Register', path: '/register' },
    ],
  },
  '/membership-plans': {
    title: 'Membership Plans – Silver, Gold & Premium | TheLaventra',
    description:
      'Compare TheLaventra Free, Silver, Gold, and Premium membership plans for verified chat, super likes, and priority discovery.',
    canonical: `${SITE_URL}/membership`,
    robots: 'index, follow',
    excludeFromSitemap: true,
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Membership Plans', path: '/membership' },
    ],
  },
  '/contact-us': {
    title: 'Contact Us – Support & Assistance | TheLaventra',
    description:
      'Get in touch with TheLaventra support for account assistance, profile verification help, safety reporting, or billing questions.',
    canonical: `${SITE_URL}/contact-us`,
    robots: 'index, follow',
    changefreq: 'monthly',
    priority: '0.7',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Contact Us', path: '/contact-us' },
    ],
  },
  '/blog': {
    title: 'TheLaventra Journal – Dating, Matrimony & Relationship Guides',
    description:
      'Practical guides on finding a life partner online in India, writing a strong matrimonial bio-data, dating safety, and building lasting relationships.',
    canonical: `${SITE_URL}/blog`,
    robots: 'index, follow',
    changefreq: 'weekly',
    priority: '0.8',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Blog', path: '/blog' },
    ],
  },
  '/privacy-policy': {
    title: 'Privacy Policy | TheLaventra',
    description:
      'Read how TheLaventra collects, protects, and handles personal profile data, photos, and verification records.',
    canonical: `${SITE_URL}/privacy-policy`,
    robots: 'index, follow',
    changefreq: 'yearly',
    priority: '0.4',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Privacy Policy', path: '/privacy-policy' },
    ],
  },
  '/terms': {
    title: 'Terms & Conditions | TheLaventra',
    description:
      'Review the Terms & Conditions governing membership, profile eligibility, and respectful conduct on TheLaventra.',
    canonical: `${SITE_URL}/terms`,
    robots: 'index, follow',
    changefreq: 'yearly',
    priority: '0.4',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Terms & Conditions', path: '/terms' },
    ],
  },
  '/refund-policy': {
    title: 'Refund Policy | TheLaventra',
    description:
      'Understand TheLaventra membership billing, duplicate charge refunds, and subscription cancellation terms.',
    canonical: `${SITE_URL}/refund-policy`,
    robots: 'index, follow',
    changefreq: 'yearly',
    priority: '0.4',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Refund Policy', path: '/refund-policy' },
    ],
  },
};

const PRIVATE_PREFIXES = [
  '/loggedout',
  '/matches',
  '/liked',
  '/who-liked-me',
  '/chat',
  '/profile',
  '/settings',
  '/notifications',
];

export function getSeoForPath(pathname = '/') {
  const cleanPath =
    pathname.length > 1 && pathname.endsWith('/')
      ? pathname.slice(0, -1)
      : pathname || '/';

  if (PRIVATE_PREFIXES.some((prefix) => cleanPath === prefix || cleanPath.startsWith(`${prefix}/`))) {
    return {
      title: 'TheLaventra Member Portal',
      description: 'Private member workspace on TheLaventra.',
      canonical: `${SITE_URL}${cleanPath}`,
      robots: 'noindex, nofollow',
    };
  }

  const entry = PUBLIC_SEO_ROUTES[cleanPath];
  if (entry) {
    const graph = [];
    if (entry.breadcrumbs) {
      graph.push(buildBreadcrumbSchema(entry.breadcrumbs));
    }
    return {
      ...entry,
      jsonLd: graph.length ? { '@context': 'https://schema.org', '@graph': graph } : undefined,
    };
  }

  return PUBLIC_SEO_ROUTES['/'];
}
