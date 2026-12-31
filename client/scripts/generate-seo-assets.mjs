import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  BRAND_LOGO_URL,
  DEFAULT_OG_IMAGE,
  PUBLIC_SEO_ROUTES,
  SITE_URL,
  buildBreadcrumbSchema,
} from '../src/data/seoConfig.js';
import { BLOG_POSTS } from '../src/data/blogPosts.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientDir = path.resolve(__dirname, '..');
const publicDir = path.join(clientDir, 'public');
const distDir = path.join(clientDir, 'dist');

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const today = new Date().toISOString().slice(0, 10);

const sitemapEntries = [
  ...Object.entries(PUBLIC_SEO_ROUTES)
    .filter(([, cfg]) => !cfg.excludeFromSitemap && cfg.robots !== 'noindex, nofollow')
    .map(([routePath, cfg]) => ({
      loc: cfg.canonical || `${SITE_URL}${routePath}`,
      lastmod: today,
      changefreq: cfg.changefreq || 'weekly',
      priority: cfg.priority || '0.7',
    })),
  ...BLOG_POSTS.map((post) => ({
    loc: `${SITE_URL}/blog/${post.slug}`,
    lastmod: post.dateModified || post.datePublished || today,
    changefreq: 'monthly',
    priority: '0.7',
  })),
];

const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapEntries
  .map(
    (entry) => `  <url>
    <loc>${escapeXml(entry.loc)}</loc>
    <lastmod>${escapeXml(entry.lastmod)}</lastmod>
    <changefreq>${escapeXml(entry.changefreq)}</changefreq>
    <priority>${escapeXml(entry.priority)}</priority>
  </url>`,
  )
  .join('\n')}
</urlset>
`;

fs.mkdirSync(publicDir, { recursive: true });
fs.writeFileSync(path.join(publicDir, 'sitemap.xml'), sitemapXml, 'utf8');

if (fs.existsSync(distDir)) {
  fs.writeFileSync(path.join(distDir, 'sitemap.xml'), sitemapXml, 'utf8');
  const templatePath = path.join(distDir, 'index.html');
  if (fs.existsSync(templatePath)) {
    const baseHtml = fs.readFileSync(templatePath, 'utf8');

    const staticPages = [
      ...Object.entries(PUBLIC_SEO_ROUTES)
        .filter(([routePath]) => routePath !== '/')
        .map(([routePath, cfg]) => ({
          routePath,
          title: cfg.title,
          description: cfg.description,
          canonical: cfg.canonical,
          ogType: 'website',
          jsonLd: cfg.breadcrumbs
            ? { '@context': 'https://schema.org', '@graph': [buildBreadcrumbSchema(cfg.breadcrumbs)] }
            : null,
        })),
      ...BLOG_POSTS.map((post) => ({
        routePath: `/blog/${post.slug}`,
        title: `${post.title} | TheLaventra`,
        description: post.description,
        canonical: `${SITE_URL}/blog/${post.slug}`,
        ogType: 'article',
        sections: post.sections,
        jsonLd: {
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
              mainEntityOfPage: `${SITE_URL}/blog/${post.slug}`,
              author: { '@type': 'Organization', name: 'TheLaventra Editorial Team' },
              publisher: {
                '@type': 'Organization',
                name: 'TheLaventra',
                logo: { '@type': 'ImageObject', url: BRAND_LOGO_URL },
              },
            },
          ],
        },
      })),
    ];

    for (const page of staticPages) {
      let html = baseHtml
        .replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(page.title)}</title>`)
        .replace(
          /<meta name="description" content="[^"]*"\s*\/?>/i,
          `<meta name="description" content="${escapeHtml(page.description)}" />`,
        )
        .replace(
          /<link rel="canonical" href="[^"]*"\s*\/?>/i,
          `<link rel="canonical" href="${escapeHtml(page.canonical)}" />`,
        )
        .replace(
          /<meta property="og:type" content="[^"]*"\s*\/?>/i,
          `<meta property="og:type" content="${escapeHtml(page.ogType)}" />`,
        )
        .replace(
          /<meta property="og:url" content="[^"]*"\s*\/?>/i,
          `<meta property="og:url" content="${escapeHtml(page.canonical)}" />`,
        )
        .replace(
          /<meta property="og:title" content="[^"]*"\s*\/?>/i,
          `<meta property="og:title" content="${escapeHtml(page.title)}" />`,
        )
        .replace(
          /<meta property="og:description" content="[^"]*"\s*\/?>/i,
          `<meta property="og:description" content="${escapeHtml(page.description)}" />`,
        )
        .replace(
          /<meta name="twitter:title" content="[^"]*"\s*\/?>/i,
          `<meta name="twitter:title" content="${escapeHtml(page.title)}" />`,
        )
        .replace(
          /<meta name="twitter:description" content="[^"]*"\s*\/?>/i,
          `<meta name="twitter:description" content="${escapeHtml(page.description)}" />`,
        );

      if (page.jsonLd) {
        html = html.replace(
          '</head>',
          `  <script type="application/ld+json" data-seo-ld="true">${JSON.stringify(page.jsonLd)}</script>\n  </head>`,
        );
      }

      const fallbackBody = `<main style="max-width:820px;margin:40px auto;padding:0 20px;font-family:system-ui,sans-serif"><h1>${escapeHtml(page.title)}</h1><p>${escapeHtml(page.description)}</p>${
        Array.isArray(page.sections)
          ? page.sections
              .map((s) => `<section><h2>${escapeHtml(s.heading)}</h2><p>${escapeHtml(s.body)}</p></section>`)
              .join('')
          : ''
      }<nav><a href="/">Home</a> | <a href="/dating">Dating</a> | <a href="/free-dating">Free Dating</a> | <a href="/serious-relationships">Serious Relationships</a> | <a href="/about-us">About Us</a> | <a href="/blog">Blog</a> | <a href="/contact-us">Contact Us</a></nav></main>`;

      html = html.replace('<div id="root"></div>', `<div id="root">${fallbackBody}</div>`);

      const outDir = path.join(distDir, page.routePath.replace(/^\//, ''));
      fs.mkdirSync(outDir, { recursive: true });
      fs.writeFileSync(path.join(outDir, 'index.html'), html, 'utf8');
    }
  }
}

console.log(`Generated sitemap.xml with ${sitemapEntries.length} URLs.`);
