import http from 'http';
import jwt from 'jsonwebtoken';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { createApp } from '../src/app.js';
import { env } from '../src/config/env.js';
import AdminConfig from '../src/models/AdminConfig.model.js';

const UTTAM_ID = '6b38be289a0c10e881492c02';
const PRIYANKA_ID = '6b38ba8e377a7c5db34b7d1d';

async function hit(baseUrl, label, method, path, { token, body, expectStatus = 200, check } = {}) {
  const t0 = Date.now();
  try {
    const res = await fetch(`${baseUrl}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
    const text = await res.text();
    let json = null;
    try { json = JSON.parse(text); } catch { /* non-json */ }
    const ms = Date.now() - t0;
    const statusOk = res.status === expectStatus;
    const checkResult = check ? check(json, res) : true;
    const ok = statusOk && Boolean(checkResult);
    console.log(
      `${ok ? 'PASS' : 'FAIL'} [${res.status}] ${ms}ms ${label}${ok ? '' : ` -> ${text.slice(0, 200)}`}`,
    );
    return { ok, status: res.status, json, ms };
  } catch (err) {
    console.log(`FAIL [ERR] ${Date.now() - t0}ms ${label} -> ${err.message}`);
    return { ok: false, error: err };
  }
}

async function main() {
  await connectDB();
  const originalCfg = await AdminConfig.findOne({ key: 'default' })
    .select('settings.locationRestrictionEnabled')
    .lean();
  const origRestriction = originalCfg?.settings?.locationRestrictionEnabled !== false;

  const uttamToken = jwt.sign({ sub: UTTAM_ID, type: 'access' }, env.JWT_ACCESS_SECRET);
  const priyankaToken = jwt.sign({ sub: PRIYANKA_ID, type: 'access' }, env.JWT_ACCESS_SECRET);
  const adminToken = jwt.sign(
    { adminId: 'adm-1', email: 'admin@example.com', role: 'Super admin', type: 'admin_access' },
    env.JWT_ACCESS_SECRET,
  );

  const app = createApp();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}/api/v1`;

  const results = [];
  try {
    // Public
    results.push(await hit(baseUrl, 'GET /health', 'GET', '/health'));
    results.push(await hit(baseUrl, 'GET /subscriptions/plans', 'GET', '/subscriptions/plans'));
    results.push(await hit(baseUrl, 'GET /testimonials/public', 'GET', '/testimonials/public'));
    results.push(
      await hit(baseUrl, 'GET /locations/available', 'GET', '/locations/available', {
        check: (j) => typeof j?.data?.locationRestrictionEnabled === 'boolean',
      }),
    );

    // Client auth flows
    results.push(await hit(baseUrl, 'GET /auth/me (Priyanka)', 'GET', '/auth/me', { token: priyankaToken }));
    results.push(await hit(baseUrl, 'GET /matches/discover (Priyanka)', 'GET', '/matches/discover?page=1&limit=20', { token: priyankaToken }));
    results.push(await hit(baseUrl, 'GET /matches/shortlist (Uttam)', 'GET', '/matches/shortlist', { token: uttamToken }));
    results.push(
      await hit(baseUrl, 'GET /matches/who-liked-me (Uttam)', 'GET', '/matches/who-liked-me?page=1&limit=50', {
        token: uttamToken,
        check: (j) => (j?.data?.profiles || []).some((p) => /priyanka/i.test(p.name)),
      }),
    );
    results.push(
      await hit(baseUrl, 'GET /matches/who-liked-me (Priyanka)', 'GET', '/matches/who-liked-me?page=1&limit=50', {
        token: priyankaToken,
        check: (j) => (j?.data?.profiles || []).some((p) => /uttam/i.test(p.name)),
      }),
    );
    results.push(await hit(baseUrl, 'GET /interests (Uttam)', 'GET', '/interests', { token: uttamToken }));
    results.push(await hit(baseUrl, 'GET /chats (Uttam)', 'GET', '/chats', { token: uttamToken }));
    results.push(await hit(baseUrl, 'GET /testimonials/mine (Uttam)', 'GET', '/testimonials/mine', { token: uttamToken }));
    results.push(await hit(baseUrl, 'GET /notifications (Uttam)', 'GET', '/notifications', { token: uttamToken }));
    results.push(await hit(baseUrl, 'GET /boost/status (Uttam)', 'GET', '/boost/status', { token: uttamToken }));

    // Admin flows
    results.push(await hit(baseUrl, 'GET /admin/dashboard', 'GET', '/admin/dashboard', { token: adminToken }));
    results.push(await hit(baseUrl, 'GET /admin/users', 'GET', '/admin/users?page=1&limit=7&filter=All', { token: adminToken }));
    results.push(await hit(baseUrl, 'GET /admin/verifications', 'GET', '/admin/verifications', { token: adminToken }));
    results.push(await hit(baseUrl, 'GET /admin/deleted-users', 'GET', '/admin/deleted-users?page=1&limit=7', { token: adminToken }));
    results.push(await hit(baseUrl, 'GET /admin/config', 'GET', '/admin/config', { token: adminToken }));
    results.push(await hit(baseUrl, 'GET /admin/locations', 'GET', '/admin/locations', { token: adminToken }));

    // Toggle locationRestrictionEnabled OFF -> check -> restore original
    results.push(
      await hit(baseUrl, 'PATCH /admin/settings (OFF)', 'PATCH', '/admin/settings', {
        token: adminToken,
        body: { locationRestrictionEnabled: false },
        check: (j) => j?.data?.locationRestrictionEnabled === false,
      }),
    );
    results.push(
      await hit(baseUrl, 'GET /locations/available (verify OFF)', 'GET', '/locations/available', {
        check: (j) => j?.data?.locationRestrictionEnabled === false,
      }),
    );
    results.push(
      await hit(baseUrl, 'PATCH /admin/settings (restore)', 'PATCH', '/admin/settings', {
        token: adminToken,
        body: { locationRestrictionEnabled: origRestriction },
        check: (j) => j?.data?.locationRestrictionEnabled === origRestriction,
      }),
    );

    const passed = results.filter((r) => r.ok).length;
    console.log(`\nSUMMARY: ${passed}/${results.length} passed`);
    if (passed !== results.length) process.exitCode = 1;
  } finally {
    server.close();
    await disconnectDB();
  }
}

main().catch(async (err) => {
  console.error('FATAL:', err);
  await disconnectDB().catch(() => {});
  process.exit(1);
});
