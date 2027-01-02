import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { member, startLocalApp } from '../server/tests/support/local-app.js';
import { PUBLIC_SEO_ROUTES } from '../client/src/data/seoConfig.js';
import { BLOG_POSTS } from '../client/src/data/blogPosts.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const servers = [];
const builds = [];
let browser, app, website, admin, account;

async function serve(project) {
  const { build, preview } = await import(new URL('../' + project + '/node_modules/vite/dist/node/index.js', import.meta.url));
  const outDir = await mkdtemp(join(tmpdir(), 'laventra-' + project + '-'));
  builds.push(outDir);
  const config = {
    root: join(root, project), envDir: false, logLevel: 'error',
    define: {
      'import.meta.env.VITE_API_BASE_URL': JSON.stringify(app.baseUrl),
      'import.meta.env.VITE_SOCKET_URL': JSON.stringify(new URL(app.baseUrl).origin),
    },
    build: { outDir, sourcemap: false },
    preview: { host: '127.0.0.1', port: 0 },
  };
  await build(config);
  const server = await preview(config);
  servers.push(server);
  return 'http://127.0.0.1:' + server.httpServer.address().port;
}

before(async () => {
  app = await startLocalApp();
  account = await member(app, 'Browser Member', 'Male');
  await member(app, 'Browser Candidate', 'Female');
  website = await serve('client');
  admin = await serve('admin');
  browser = await chromium.launch({ channel: process.env.QA_BROWSER_CHANNEL || 'chrome', headless: true });
});
after(async () => {
  await browser?.close();
  await Promise.all(servers.map(server => server.close()));
  await Promise.all(builds.map(dir => rm(dir, { recursive: true, force: true, maxRetries: 5 })));
  await app?.close();
});

async function newPage(t) {
  const context = await browser.newContext({ serviceWorkers: 'block' });
  const errors = [];
  const origins = [website, admin, new URL(app.baseUrl).origin];
  await context.route(/^https?:/, route => origins.includes(new URL(route.request().url()).origin)
    ? route.continue() : route.abort());
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  page.setDefaultTimeout(15000);
  t.after(async () => { await context.close(); assert.deepEqual(errors, [], 'Browser runtime errors'); });
  return page;
}

test('Visitors can open each public landing page and blog article', async t => {
  const page = await newPage(t);
  const paths = [...Object.keys(PUBLIC_SEO_ROUTES), ...BLOG_POSTS.map(post => '/blog/' + post.slug)];
  for (const path of paths) {
    await t.test(path, async () => {
      await page.goto(website + path);
      await page.locator('h1:visible').first().waitFor();
      const expected = PUBLIC_SEO_ROUTES[path]?.canonical ?? new URL(path, 'https://www.thelaventra.com').href;
      await page.waitForFunction(canonical => document.querySelector('link[rel=canonical]')?.href === canonical, expected);
    });
  }
});

test('Member signs in through the website and opens private screens', async t => {
  const page = await newPage(t);
  await page.goto(website + '/login');
  await page.getByPlaceholder('you@example.com').fill(account.email);
  await page.getByPlaceholder('Enter your password').fill(account.password);
  const loggedIn = page.waitForResponse(res => res.url() === app.baseUrl + '/auth/login' && res.request().method() === 'POST');
  await page.locator('button[type=submit]').click();
  assert.equal((await loggedIn).status(), 200);
  await page.waitForURL(url => url.pathname !== '/login');
  await t.test('Like a candidate and remove them from the liked list', async () => {
    await page.goto(website + '/');
    const added = page.waitForResponse(r => r.url().includes('/matches/shortlist/') && r.request().method() === 'POST');
    await page.getByTitle('Like Profile', { exact: true }).filter({ visible: true }).first().click();
    assert.equal((await added).status(), 201);
    await page.goto(website + '/liked');
    await page.getByText('Browser Candidate', { exact: true }).first().waitFor();
    const removed = page.waitForResponse(r => r.url().includes('/matches/shortlist/') && r.request().method() === 'POST');
    await page.getByTitle('Remove from Liked').first().click();
    assert.equal((await removed).status(), 200);
    await page.reload();
    await page.getByTitle('Remove from Liked').waitFor({ state: 'hidden' });
  });
  for (const [path, label] of [['/matches', /match/i], ['/liked', /liked|shortlist/i],
    ['/chat', /chat|message/i], ['/notifications', /notification/i], ['/profile', /profile/i],
    ['/settings', /settings/i], ['/membership', /membership|plan/i]]) {
    await t.test(path, async () => {
      await page.goto(website + path);
      await page.getByText(label).first().waitFor();
      assert.equal(new URL(page.url()).pathname, path);
    });
  }
  await t.test('Generate PNG and PDF bio cards from sample details', async () => {
    await page.goto(website + '/marriage-biodata');
    const sample = page.getByRole('button', { name: 'Use sample' });
    if (!await sample.isVisible()) {
      const start = page.locator('button[aria-pressed]:has(canvas)').first();
      await start.click();
    }
    await sample.click();
    for (const [label, signature] of [['Download PNG', '89504e47'], ['Download A4 PDF', '25504446']]) {
      const download = page.waitForEvent('download');
      await page.getByRole('button', { name: label, exact: true }).filter({ visible: true }).first().click();
      const bytes = await readFile(await (await download).path());
      assert.equal(bytes.subarray(0, 4).toString('hex'), signature);
    }
  });
});

test('Admin signs in, opens each workspace, and sees the fixture user in the directory', async t => {
  const page = await newPage(t);
  await page.goto(admin + '/users');
  await page.waitForURL('**/login');
  await page.getByPlaceholder('Enter admin email').fill(process.env.ADMIN_EMAIL);
  await page.getByPlaceholder('Enter password').fill(process.env.ADMIN_PASSWORD);
  await page.locator('button[type=submit]').click();
  await page.waitForURL('**/dashboard');
  for (const [path, endpoint] of Object.entries({ dashboard: 'dashboard', users: 'users',
    verification: 'verifications', reports: 'reports', matches: 'matches', payments: 'payments',
    plans: 'config', locations: 'locations', testimonials: 'testimonials', content: 'config', settings: 'config' })) {
    await t.test(path, async () => {
      const response = page.waitForResponse(res => new URL(res.url()).pathname === '/api/v1/admin/' + endpoint);
      await page.goto(admin + '/' + path);
      assert.equal((await response).status(), 200);
      await page.getByRole('heading').first().waitFor();
      assert.equal(new URL(page.url()).pathname, '/' + path);
      if (path === 'users') await page.getByText('Browser Member', { exact: true }).first().waitFor();
    });
  }
});
