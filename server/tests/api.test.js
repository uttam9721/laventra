import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { api, member, startLocalApp } from './support/local-app.js';

let app;
let candidate;
let baseUrl;
let accessToken;
let firstCandidateId;

async function reqJson(path, options = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      ...(options.headers || {}),
    },
  });
  const body = await res.json();
  return { status: res.status, body };
}

before(async () => {
  app = await startLocalApp();
  baseUrl = app.baseUrl;
  candidate = await member(app, 'QA Candidate', 'Female');
});

after(async () => {
  await app?.close();
});

describe('SAATH Backend Integration Suite', () => {
  it('GET /health returns ok and connected dbState', async () => {
    const { status, body } = await reqJson('/health');
    assert.equal(status, 200);
    assert.equal(body.success, true);
    assert.equal(body.data.dbState, 'connected');
  });

  it('Email OTP reaches the test inbox and verifies a new registration', async () => {
    const email = 'qa-member@example.test';
    const sendRes = await reqJson('/auth/send-email-otp', {
      method: 'POST',
      body: JSON.stringify({ email, intent: 'register' }),
    });
    assert.equal(sendRes.status, 200);
    assert.equal(sendRes.body.data.otpSent, true);

    const otp = app.inbox.get(email)?.html.match(/>(\d{6})</)?.[1];
    assert.ok(otp, 'OTP must be present in the delivered email');
    const badVerify = await reqJson('/auth/verify-email-otp', {
      method: 'POST',
      body: JSON.stringify({ email, otp: '9999', intent: 'register' }),
    });
    assert.equal(badVerify.status, 400);
    assert.equal(badVerify.body.error.code, 'INVALID_OTP');

    const verified = await api(app, 'POST', '/auth/verify-email-otp', { body: { email, otp, intent: 'register' } });
    assert.equal(verified.data?.verified, true);
    const okVerify = await reqJson('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, otp, fullName: 'QA Member', password: 'LocalPass123' }),
    });
    assert.equal(okVerify.status, 201);
    assert.equal(okVerify.body.success, true);
    assert.ok(okVerify.body.data.session.accessToken);
    accessToken = okVerify.body.data.session.accessToken;
  });

  it('PUT /profiles/me saves 7-step registration & GET /matches/discover returns matches', async () => {
    const putRes = await reqJson('/profiles/me', {
      method: 'PUT',
      body: JSON.stringify({
        fullName: 'Aarav Verma',
        gender: 'Male',
        dob: '1997-08-15',
        city: 'Delhi',
        state: 'Delhi',
        religion: 'Hindu',
        community: 'Khatri',
        profession: 'Product Lead',
        aboutMe: 'Family-oriented, love music and weekend travel.',
        onboardingCompleted: true,
        consentAccepted: true,
      }),
    });
    assert.equal(putRes.status, 200);
    assert.equal(putRes.body.data.fullName, 'Aarav Verma');

    const discoverRes = await reqJson('/matches/discover');
    assert.equal(discoverRes.status, 200);
    assert.ok(discoverRes.body.data.some(profile => profile.id === candidate.id));
    firstCandidateId = candidate.id;
  });

  it('Shortlist, Interests, Chat, Notifications & Plans endpoints work end-to-end', async () => {
    const shortRes = await reqJson(`/matches/shortlist/${firstCandidateId}`, {
      method: 'POST',
    });
    assert.equal(shortRes.status, 201);

    const listShort = await reqJson('/matches/shortlist');
    assert.equal(listShort.status, 200);
    assert.ok(listShort.body.data.ids.includes(firstCandidateId));

    const sendInt = await reqJson('/interests', {
      method: 'POST',
      body: JSON.stringify({ targetProfileId: firstCandidateId, note: 'Namaste!' }),
    });
    assert.equal(sendInt.status, 201);

    const me = await reqJson('/profiles/me');
    const reciprocal = await api(app, 'POST', '/interests', { token: candidate.token,
      body: { targetProfileId: me.body.data._id || me.body.data.id } });
    assert.equal(reciprocal.data?.status, 'accepted');
    const msgRes = await reqJson(`/chats/${firstCandidateId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ text: 'Namaste! Great connecting with you.' }),
    });
    assert.equal(msgRes.status, 201);
    assert.equal(msgRes.body.data.sender, 'me');

    const plansRes = await reqJson('/subscriptions/plans');
    assert.equal(plansRes.status, 200);
    assert.equal(plansRes.body.data.length, 4);
    assert.equal(plansRes.body.meta.gateway, 'cashfree');

    const piRes = await reqJson('/subscriptions/create-payment-intent', {
      method: 'POST',
      body: JSON.stringify({ tier: 'gold' }),
    });
    assert.equal(piRes.status, 201);
    assert.equal(piRes.body.data.amountInr, 99);
    assert.ok(piRes.body.data.paymentIntentId);

    const confirmRes = await reqJson('/subscriptions/confirm-payment', {
      method: 'POST',
      body: JSON.stringify({
        tier: 'gold',
        paymentIntentId: piRes.body.data.paymentIntentId,
      }),
    });
    assert.equal(confirmRes.status, 200);
    assert.equal(confirmRes.body.data.currentTier, 'gold');

    const histRes = await reqJson('/subscriptions/history');
    assert.equal(histRes.status, 200);
    assert.equal(histRes.body.data.length, 1);

    const notifRes = await reqJson('/notifications');
    assert.equal(notifRes.status, 200);
  });

  it('DELETE /profiles/me cleans up user account', async () => {
    const delRes = await reqJson('/profiles/me', { method: 'DELETE' });
    assert.equal(delRes.status, 200);
    assert.equal(delRes.body.data.deleted, true);
  });
});
