const { test, expect } = require('@playwright/test');

const PUBLIC_ROUTES = [
  { path: '/', heading: /Find someone|Laventra|home/i },
  { path: '/about-us', heading: /About/i },
  { path: '/faq', heading: /Frequently Asked Questions|FAQ/i },
  { path: '/safety-guidelines', heading: /Safety/i },
  { path: '/privacy-policy', heading: /Privacy Policy/i },
  { path: '/refund-policy', heading: /Refund Policy/i },
  { path: '/terms', heading: /Terms/i },
  { path: '/blog', heading: /Blog|Guides/i },
  { path: '/marriage-biodata', heading: /Biodata|Bio Card/i },
];

test.describe('Public Pages & SEO Checks', () => {
  for (const route of PUBLIC_ROUTES) {
    test(`loads ${route.path} with valid title & heading`, async ({ page }) => {
      const response = await page.goto(route.path, { waitUntil: 'domcontentloaded' });
      expect(response.status()).toBeLessThan(400);

      const title = await page.title();
      expect(title.trim().length).toBeGreaterThan(3);

      await expect(page.locator('h1, h2').first()).toBeVisible();
    });
  }

  test('robots.txt and sitemap.xml are accessible', async ({ request }) => {
    const robots = await request.get('/robots.txt');
    expect(robots.ok()).toBeTruthy();
    const robotsText = await robots.text();
    expect(robotsText).toMatch(/User-agent/i);

    const sitemap = await request.get('/sitemap.xml');
    expect(sitemap.ok()).toBeTruthy();
    const sitemapText = await sitemap.text();
    expect(sitemapText).toContain('<urlset');
  });
});
