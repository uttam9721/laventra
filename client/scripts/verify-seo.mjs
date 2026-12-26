import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PUBLIC_SEO_ROUTES, SITE_URL } from '../src/data/seoConfig.js';
import { BLOG_POSTS } from '../src/data/blogPosts.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(__dirname, '..', 'dist');

const robotsPath = path.join(distDir, 'robots.txt');
const sitemapPath = path.join(distDir, 'sitemap.xml');

assert.ok(fs.existsSync(robotsPath), 'dist/robots.txt must exist');
assert.ok(fs.existsSync(sitemapPath), 'dist/sitemap.xml must exist');

const robots = fs.readFileSync(robotsPath, 'utf8');
for (const bot of ['Googlebot', 'Bingbot', 'OAI-SearchBot', 'PerplexityBot']) {
  assert.ok(robots.includes(`User-agent: ${bot}`), `robots.txt missing ${bot}`);
}
for (const priv of ['/login', '/register', '/chat', '/profile', '/settings', '/matches', '/liked', '/who-liked-me', '/notifications']) {
  assert.ok(robots.includes(`Disallow: ${priv}`), `robots.txt missing Disallow: ${priv}`);
}
assert.ok(robots.includes(`Sitemap: ${SITE_URL}/sitemap.xml`), 'robots.txt missing Sitemap URL');

const sitemap = fs.readFileSync(sitemapPath, 'utf8');
assert.ok(sitemap.includes('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'), 'Invalid sitemap root');
for (const priv of ['/login', '/register', '/chat', '/profile', '/settings', '/matches', '/liked', '/who-liked-me', '/notifications', '/membership-plans']) {
  assert.ok(!sitemap.includes(`<loc>${SITE_URL}${priv}</loc>`), `Private/duplicate URL leaked into sitemap: ${priv}`);
}

const publicEntries = Object.entries(PUBLIC_SEO_ROUTES).filter(([, cfg]) => !cfg.excludeFromSitemap);
for (const [routePath, cfg] of publicEntries) {
  const expectedLoc = cfg.canonical || `${SITE_URL}${routePath}`;
  assert.ok(sitemap.includes(`<loc>${expectedLoc}</loc>`), `Missing sitemap loc: ${expectedLoc}`);
  if (routePath !== '/') {
    const htmlPath = path.join(distDir, routePath.replace(/^\//, ''), 'index.html');
    assert.ok(fs.existsSync(htmlPath), `Missing prerendered HTML for ${routePath}`);
    const html = fs.readFileSync(htmlPath, 'utf8');
    assert.ok(html.includes(`<link rel="canonical" href="${expectedLoc}"`), `Missing canonical in ${routePath}`);
  }
}

for (const post of BLOG_POSTS) {
  const expectedLoc = `${SITE_URL}/blog/${post.slug}`;
  assert.ok(sitemap.includes(`<loc>${expectedLoc}</loc>`), `Missing blog post in sitemap: ${post.slug}`);
  const htmlPath = path.join(distDir, 'blog', post.slug, 'index.html');
  assert.ok(fs.existsSync(htmlPath), `Missing prerendered HTML for /blog/${post.slug}`);
  const html = fs.readFileSync(htmlPath, 'utf8');
  assert.ok(html.includes('"@type":"Article"'), `Missing Article schema for /blog/${post.slug}`);
}

console.log(`SEO verification passed: ${publicEntries.length} public pages + ${BLOG_POSTS.length} blog posts.`);
