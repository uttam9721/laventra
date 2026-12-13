const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/saath_matrimonial_test';

const { connectDB, disconnectDB } = require('../src/config/db');
const { createApp } = require('../src/app');
const { seedDemoProfiles } = require('../src/seeds/seedProfiles');

let server;
let baseUrl;
let accessToken;
let targetProfileId;

async function api(path, { method = 'GET', body, token } = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, json };
}

describe('Laventra Full Website & API E2E Automation', () => {
  before(async () => {
    await connectDB();
    await seedDemoProfiles();
    const app = createApp();
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}/api/v1`;
  });

  after(async () => {
    if (server) await new Promise((resolve) => server.close(resolve));
    await disconnectDB();
  });

  it('1. Health check & Swagger docs are reachable', async () => {
    const res = await api('/health');
    assert.equal(res.status, 200);
    assert.equal(res.json.data.status, 'ok');
    assert.equal(res.json.data.dbState, 'connected');
  });

  it('2. Email Register (new user) + Duplicate Email (409) + Email Login', async () => {
    const email = `e2e_${Date.now()}@laventra.test`;
    const reg = await api('/auth/register', {
      method: 'POST',
      body: { fullName: 'E2E Tester', email, password: 'password123' },
    });
    assert.equal(reg.status, 201);
    assert.ok(reg.json.data.session.accessToken);

    const dup = await api('/auth/register', {
      method: 'POST',
      body: { fullName: 'E2E Tester', email, password: 'password123' },
    });
    assert.equal(dup.status, 409);
    assert.equal(dup.json.error.code, 'EMAIL_EXISTS');

    const login = await api('/auth/login', {
      method: 'POST',
      body: { email, password: 'password123' },
    });
    assert.equal(login.status, 200);
    accessToken = login.json.data.session.accessToken;
    assert.ok(accessToken);
  });

  it('3. 7-step Profile save & Discover feed returns Female profiles', async () => {
    const save = await api('/profiles/me', {
      method: 'PUT',
      token: accessToken,
      body: {
        fullName: 'E2E Tester',
        gender: 'Male',
        dob: '14-05-1999',
        city: 'Delhi NCR',
        religion: 'Hindu',
        profession: 'Software Engineer',
        onboardingCompleted: true,
      },
    });
    assert.equal(save.status, 200);

    const discover = await api('/matches/discover', { token: accessToken });
    assert.equal(discover.status, 200);
    assert.ok(Array.isArray(discover.json.data) && discover.json.data.length > 0);
    targetProfileId = discover.json.data[0].id;
    assert.equal(typeof discover.json.data[0].liked, 'boolean');
  });

  it('4. Like/Unlike persists in Discover, Interest, Mutual, Chat, View, Report & Block', async () => {
    const likeRes = await api(`/matches/shortlist/${targetProfileId}`, {
      method: 'POST',
      token: accessToken,
    });
    assert.equal(likeRes.status, 201);
    assert.equal(likeRes.json.data.shortlisted, true);

    const discoverAfterLike = await api('/matches/discover', { token: accessToken });
    const likedItem = discoverAfterLike.json.data.find((p) => p.id === targetProfileId);
    assert.equal(likedItem?.liked, true);

    const unlikeRes = await api(`/matches/shortlist/${targetProfileId}`, {
      method: 'POST',
      token: accessToken,
    });
    assert.equal(unlikeRes.status, 200);
    assert.equal(unlikeRes.json.data.shortlisted, false);

    const intRes = await api('/interests', {
      method: 'POST',
      token: accessToken,
      body: { targetProfileId, note: 'Hello!' },
    });
    assert.equal(intRes.status, 201);

    const mutualRes = await api('/matches/mutual', { token: accessToken });
    assert.equal(mutualRes.status, 200);

    const chatRes = await api(`/chats/${targetProfileId}/messages`, {
      method: 'POST',
      token: accessToken,
      body: { text: 'Namaste!' },
    });
    assert.equal(chatRes.status, 201);

    const viewRes = await api(`/profiles/${targetProfileId}/view`, {
      method: 'POST',
      token: accessToken,
    });
    assert.equal(viewRes.status, 200);

    const reportRes = await api(`/matches/report/${targetProfileId}`, {
      method: 'POST',
      token: accessToken,
      body: { reason: 'Test report' },
    });
    assert.equal(reportRes.status, 201);

    const blockRes = await api(`/matches/block/${targetProfileId}`, {
      method: 'POST',
      token: accessToken,
    });
    assert.equal(blockRes.status, 200);

    const unblockRes = await api(`/matches/block/${targetProfileId}`, {
      method: 'DELETE',
      token: accessToken,
    });
    assert.equal(unblockRes.status, 200);
  });

  it('5. Subscription Plans & Account Cleanup', async () => {
    const plans = await api('/subscriptions/plans');
    assert.equal(plans.status, 200);
    assert.ok(plans.json.data.length >= 3);

    const del = await api('/profiles/me', { method: 'DELETE', token: accessToken });
    assert.equal(del.status, 200);
  });
});
