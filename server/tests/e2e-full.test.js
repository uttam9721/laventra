import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { member, startLocalApp } from './support/local-app.js';

let app;
let partner;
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
    app = await startLocalApp();
    baseUrl = app.baseUrl;
    partner = await member(app, 'QA Partner', 'Female');
  });

  after(async () => {
    await app?.close();
  });

  it('1. Health check & Swagger docs are reachable', async () => {
    const res = await api('/health');
    assert.equal(res.status, 200);
    assert.equal(res.json.data.status, 'ok');
    assert.equal(res.json.data.dbState, 'connected');
    assert.match(await (await fetch(baseUrl + '/docs/')).text(), /swagger-ui/i);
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
        city: 'Delhi',
        state: 'Delhi',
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
    assert.equal(targetProfileId, partner.id);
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

    const me = await api('/profiles/me', { token: accessToken });
    const answer = await api('/interests', { method: 'POST', token: partner.token,
      body: { targetProfileId: me.json.data._id || me.json.data.id } });
    assert.equal(answer.json.data?.status, 'accepted');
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
