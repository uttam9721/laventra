import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { createRequire } from 'node:module';
import { api, member, startLocalApp } from './support/local-app.js';

let app, admin, alice, bob;
async function request(method, path, token, body, expected = 200) {
  const result = await api(app, method, path, { token, body });
  assert.equal(result.status, expected, method + ' ' + path + ' ' + JSON.stringify(result.error || ''));
  return result.data;
}
before(async () => {
  app = await startLocalApp();
  alice = await member(app, 'QA Alice', 'Female');
  bob = await member(app, 'QA Bob', 'Male');
  const login = await request('POST', '/admin/login', null, {
    email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD,
  });
  admin = login.token;
});
after(async () => { await app?.close(); });

test('Public launch locations, city validation, and waitlist are consistent with administration', async () => {
  const states = await request('GET', '/locations/states');
  assert.ok(states.some(state => state.stateCode === 'DL'));
  const cities = await request('GET', '/locations/cities/DL');
  assert.ok(cities.some(city => city.cityName === 'Delhi'));
  for (const [city, valid] of [['New Delhi', true], ['QA City', false]]) {
    const result = await request('POST', '/locations/validate', null, { state: 'Delhi', city });
    assert.equal(result.valid, valid);
  }
  await request('POST', '/waitlist', null, { email: alice.email, fullName: 'QA Alice', city: 'QA City', state: 'Delhi' }, 201);
  assert.ok((await request('GET', '/admin/waitlist', admin)).some(entry => entry.email === alice.email));
  for (const enabled of [false, true]) {
    await request('PATCH', '/admin/settings', admin, { locationRestrictionEnabled: enabled });
    assert.equal((await request('GET', '/locations/available')).locationRestrictionEnabled, enabled);
  }
});

test('Testimonial approval, editing, repeat submission and deletion affect public visibility', async () => {
  const { token } = alice;
  const body = { name: 'QA Alice', rating: 5, message: 'The matching preferences are easy to use.' };
  const created = await request('POST', '/testimonials', token, body, 201);
  const id = created.testimonial.id;
  const visible = async () => (await request('GET', '/testimonials/public')).items.some(item => item.id === id);
  assert.equal(created.testimonial.status, 'pending');
  assert.equal(await visible(), false);
  await request('POST', '/testimonials', token, body, 409);
  await request('PATCH', '/admin/testimonials/' + id, admin, { status: 'approved' });
  assert.equal(await visible(), true);
  await request('PATCH', '/testimonials/mine', token, { ...body, rating: 4 });
  assert.equal((await request('GET', '/testimonials/mine', token)).testimonial.rating, 4);
  assert.equal(await visible(), false);
  await request('DELETE', '/testimonials/mine', token);
  assert.equal((await request('GET', '/testimonials/mine', token)).testimonial, null);
});

test('Profile verification creates a notification and read state persists', async () => {
  const { token, id } = alice;
  await request('POST', '/profiles/me/verify', token);
  assert.ok((await request('GET', '/admin/verifications', admin)).queue.some(row => row.id === id));
  await request('POST', '/admin/verifications/' + id + '/decision', admin, { decision: 'approve' });
  assert.equal((await request('GET', '/profiles/me', token)).verificationStatus, 'verified');
  const items = await request('GET', '/notifications', token);
  const notice = items.find(row => row.type === 'verification_update');
  assert.ok(notice);
  await request('PATCH', '/notifications/' + notice.id + '/read', token);
  assert.equal((await request('GET', '/notifications', token)).find(row => row.id === notice.id).read, true);
  await request('PATCH', '/notifications/read-all', token);
  await request('DELETE', '/notifications', token);
  assert.deepEqual(await request('GET', '/notifications', token), []);
});

test('Push device registration is idempotent and can be removed', async () => {
  const body = { token: 'qa-device-token-fixture', platform: 'android', deviceId: 'qa-android' };
  for (let i = 0; i < 2; i++) {
    assert.equal((await request('POST', '/notifications/fcm-token', bob.token, body)).deviceCount, 1);
  }
  await request('DELETE', '/notifications/fcm-token', bob.token, { deviceId: body.deviceId });
  assert.equal((await request('POST', '/notifications/fcm-token', bob.token, { ...body, token: body.token + '2' })).deviceCount, 1);
});

test('Admin custom plan edits persist across configuration reloads', async () => {
  const plan = { id: 'qa-plan', name: 'QA Plan', price: '199' };
  await request('POST', '/admin/plans', admin, plan);
  await request('POST', '/admin/plans', admin, { ...plan, name: 'QA Updated' });
  assert.equal((await request('GET', '/admin/config', admin)).plans.find(row => row.id === plan.id)?.name, 'QA Updated');
  assert.ok(!(await request('DELETE', '/admin/plans/' + plan.id, admin)).some(row => row.id === plan.id));
});

test('Admin manages coupons, content and roles', async () => {
  await request('POST', '/admin/coupons', admin, { code: 'QA10', discount: '10% off' });
  const coupon = await request('POST', '/subscriptions/validate-coupon', alice.token, { code: 'qa10', tier: 'gold' });
  assert.match(JSON.stringify(coupon), /QA10/);
  assert.ok(!(await request('DELETE', '/admin/coupons/QA10', admin)).some(row => row.code === 'QA10'));
  const items = await request('POST', '/admin/content', admin, { item: 'QA Banner', type: 'Banner', body: 'QA body' });
  assert.ok(items.some(row => row.item === 'QA Banner'));
  await request('GET', '/content/public');
  const roles = await request('POST', '/admin/roles', admin, { admin: 'QA Moderator', role: 'Moderator' }, 201);
  assert.ok(roles.some(row => row.admin === 'QA Moderator'));
});

test('Launch city creation, state deactivation, city reactivation and deletion update validation', async () => {
  const city = { cityName: 'QA City', stateName: 'QA State', stateCode: 'QQ', latitude: 28, longitude: 77, isActive: true };
  const entry = await request('POST', '/admin/locations', admin, city, 201);
  const valid = async () => (await request('POST', '/locations/validate', null, { state: city.stateName, city: city.cityName })).valid;
  assert.equal(await valid(), true);
  await request('PATCH', '/admin/locations/state/QQ', admin, { isActive: false });
  assert.equal(await valid(), false);
  await request('PATCH', '/admin/locations/' + entry.id, admin, { isActive: true });
  assert.equal(await valid(), true);
  await request('DELETE', '/admin/locations/' + entry.id, admin);
  assert.equal(await valid(), false);
});

test('Paid plan enables profile visitors, likes, rewind and boost until cancellation', async () => {
  const paid = await member(app, 'QA Paid Member', 'Male');
  const { token } = paid;
  await request('POST', '/profiles/' + paid.id + '/view', alice.token);
  await request('POST', '/matches/shortlist/' + paid.id, alice.token, undefined, 201);

  const order = await request('POST', '/subscriptions/create-payment-intent', token, { tier: 'gold' }, 201);
  await request('POST', '/subscriptions/confirm-payment', token, { tier: 'gold', orderId: order.paymentIntentId });
  assert.ok(JSON.stringify(await request('GET', '/matches/who-liked-me', token)).includes(alice.id));
  assert.ok(JSON.stringify(await request('GET', '/profiles/me/views', token)).includes(alice.id));
  await request('POST', '/matches/skip/' + alice.id, token);
  await request('DELETE', '/matches/skip', token);
  const usage = await request('GET', '/boost/usage', token);
  await request('POST', '/boost/activate', token);
  assert.equal((await request('GET', '/boost/status', token)).isActive, true);
  assert.equal((await request('GET', '/boost/usage', token)).used, usage.used + 1);
  assert.equal((await request('GET', '/boost/history', token)).length, 1);
  await request('POST', '/subscriptions/cancel', token);
  const current = await request('GET', '/subscriptions/me', token);
  assert.match(JSON.stringify(current), /free/);
});

test('Profile location, nearby discovery, settings and notification preferences persist', async () => {
  for (const user of [alice, bob]) {
    await request('POST', '/profiles/me/location', user.token, { lat: 28.61, lng: 77.21, city: 'Delhi',
      state: 'Delhi', locationVisible: true });
  }
  await request('GET', '/matches/nearby?lat=28.61&lng=77.21', alice.token);
  await request('GET', '/matches/search?city=Delhi', alice.token);
  assert.ok(JSON.stringify(await request('GET', '/matches/' + bob.id, alice.token)).includes('QA Bob'));
  await request('PATCH', '/profiles/me/settings', bob.token, { themePreference: 'dark' });
  assert.equal((await request('GET', '/auth/me', bob.token)).user.themePreference, 'dark');
  await request('PATCH', '/notifications/preferences', bob.token, { messages: false });
  assert.equal((await request('GET', '/notifications/preferences', bob.token)).messages, false);
});

test('Password reset via test inbox, password login, session refresh and logout', async () => {
  const { email, password } = bob;
  await request('POST', '/auth/forgot-password', null, { email });
  const mail = app.inbox.get(email);
  const otp = mail?.html.match(/>(\d{6})</)?.[1];
  assert.ok(otp);
  const newPassword = password + '2';
  await request('POST', '/auth/reset-password', null, { email, otp, newPassword });
  await request('POST', '/auth/login', null, { email, password }, 401);
  const login = await request('POST', '/auth/login', null, { email, password: newPassword });
  const rotated = await request('POST', '/auth/refresh', null, { refreshToken: login.session.refreshToken });
  assert.equal((await request('GET', '/auth/me', rotated.accessToken)).user.id, bob.session.userId);
  await request('POST', '/auth/logout', rotated.accessToken);
  await request('POST', '/auth/refresh', null, { refreshToken: rotated.refreshToken }, 401);
});

test('Matched members see message edits, read receipts and deletion', async () => {
  const thread = '/chats/' + bob.id;
  const sent = { text: 'Test conversation' };
  await request('POST', thread + '/messages', alice.token, sent, 403);
  await request('POST', '/interests', alice.token, { targetProfileId: bob.id }, 201);
  await request('POST', '/interests', bob.token, { targetProfileId: alice.id }, 201);
  const message = await request('POST', thread + '/messages', alice.token, sent, 201);
  const route = thread + '/messages/' + message.id;
  await request('PATCH', route, alice.token, { text: 'Edited QA message' });
  assert.match(JSON.stringify(await request('GET', '/chats', bob.token)), /Edited QA message/);
  await request('PATCH', '/chats/' + alice.id + '/read', bob.token);
  await request('DELETE', route, alice.token);
  assert.doesNotMatch(JSON.stringify(await request('GET', '/chats', bob.token)), /Edited QA message/);
  await request('DELETE', thread, alice.token);
});

test('A member uploads a photo and approves another member’s access request', async () => {
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+k2l8AAAAASUVORK5CYII=', 'base64');
  const form = new FormData();
  form.append('photo', new Blob([png], { type: 'image/png' }), 'qa.png');
  const response = await fetch(app.baseUrl + '/profiles/me/photos', { method: 'POST',
    headers: { Authorization: 'Bearer ' + bob.token }, body: form });
  assert.equal(response.status, 201);
  const url = (await response.json()).data.url;
  assert.ok((await request('GET', '/profiles/me', bob.token)).photos.includes(url));
  await request('PATCH', '/profiles/me/settings', bob.token, { privacy: { photoPrivacy: 'on_request' } });
  const path = '/matches/' + bob.id + '/photo-request';
  assert.equal((await request('POST', path, alice.token, undefined, 201)).status, 'pending');
  const pending = await request('GET', '/matches/photo-requests', bob.token);
  assert.ok(pending.some(row => row.requesterUserId === alice.session.userId));
  await request('PATCH', '/matches/photo-request', bob.token, { requesterUserId: alice.session.userId, action: 'approve' });
  assert.equal((await request('POST', path, alice.token)).status, 'approved');
});

test('Admin enrolls an authenticator, completes a challenged login, then disables it', async () => {
  const { default: speakeasy } = await import('speakeasy');
  const setup = await request('POST', '/admin/2fa/setup', admin);
  const code = () => speakeasy.totp({ secret: setup.secret, encoding: 'base32' });
  await request('POST', '/admin/2fa/verify-setup', admin, { code: code() });
  assert.equal((await request('GET', '/admin/2fa/status', admin)).twoFactorEnabled, true);
  const credentials = { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD };
  const challenge = await request('POST', '/admin/login', null, credentials);
  assert.equal(challenge.requires2FA, true);
  const verified = await request('POST', '/admin/login/verify-2fa', null, { tempToken: challenge.tempToken, code: code() });
  assert.ok(verified.token);
  await request('POST', '/admin/2fa/disable', verified.token, { password: credentials.password, code: code() });
  assert.equal((await request('GET', '/admin/2fa/status', admin)).twoFactorEnabled, false);
});

test('Admin creates a member and manages their profile and suspension status', async () => {
  const created = await request('POST', '/admin/users', admin, { name: 'QA Directory', email: 'directory@example.test' }, 201);
  const path = '/admin/users/' + created.id;
  await request('PATCH', path, admin, { city: 'Pune', isSuspended: true });
  assert.equal((await request('GET', path, admin)).city, 'Pune');
  await request('PATCH', path, admin, { isSuspended: false });
});

test('Blocking, unblocking and resolving a moderation report update both member and admin views', async () => {
  const reported = await member(app, 'QA Reported', 'Male');
  const path = '/matches/block/' + reported.id;
  await request('POST', path, alice.token);
  assert.ok(JSON.stringify(await request('GET', '/matches/blocked', alice.token)).includes(reported.id));
  await request('DELETE', path, alice.token);
  assert.ok(!JSON.stringify(await request('GET', '/matches/blocked', alice.token)).includes(reported.id));
  await request('POST', '/matches/report/' + reported.id, alice.token, { reason: 'QA moderation review' }, 201);
  assert.ok(JSON.stringify(await request('GET', '/matches/reported', alice.token)).includes(reported.id));
  const report = (await request('GET', '/admin/reports', admin)).reports.find(row => row.reason === 'QA moderation review');
  const resolved = await request('PATCH', '/admin/reports/' + report.rawId, admin, { status: 'Resolved' });
  assert.ok(resolved.userBlocked);
  await request('POST', '/auth/login', null, { email: reported.email, password: reported.password }, 403);
});

test('Deleting a member creates an archive with the original profile', async () => {
  const archived = await member(app, 'QA Archived', 'Male');
  await request('DELETE', '/profiles/me', archived.token, { reason: 'QA cleanup' });
  const list = await request('GET', '/admin/deleted-users?search=Archived', admin);
  const entry = list.users.find(row => row.email === archived.email);
  assert.ok(entry);
  const detail = await request('GET', '/admin/deleted-users/' + entry.id, admin);
  assert.ok(JSON.stringify(detail).includes(archived.email));
});

test('Cashfree webhook fixture activates membership and handles repeated delivery', async () => {
  const customer = await member(app, 'QA Billing', 'Female');
  const intent = await request('POST', '/subscriptions/create-payment-intent', customer.token, { tier: 'gold' }, 201);
  const body = JSON.stringify({ type: 'PAYMENT_SUCCESS_WEBHOOK', data: { order: { order_id: intent.paymentIntentId } } });
  const timestamp = String(Date.now());
  const signature = createHmac('sha256', process.env.CASHFREE_WEBHOOK_SECRET).update(timestamp + body).digest('base64');
  const deliver = async () => {
    const response = await fetch(app.baseUrl + '/subscriptions/webhook', { method: 'POST', body, headers: {
      'Content-Type': 'application/json', 'x-webhook-signature': signature, 'x-webhook-timestamp': timestamp,
    } });
    assert.equal(response.status, 200);
    return response.json();
  };
  assert.equal((await deliver()).received, true);
  assert.equal((await deliver()).duplicate, true);
  assert.equal((await request('GET', '/subscriptions/me', customer.token)).tier, 'gold');
});

test('Scheduled renewal reminder is recorded once for the target expiry day', async () => {
  const { getTargetExpiryDayRange, runSubscriptionExpiryReminderCheck } = await import('../src/jobs/subscriptionExpiry.job.js');
  const { default: User } = await import('../src/models/User.model.js');
  const expiring = await member(app, 'QA Expiring', 'Male');
  const now = new Date('2031-12-30T23:00:00+05:30');
  const { start } = getTargetExpiryDayRange(3, now);
  await User.updateOne({ _id: expiring.session.userId }, { $set: {
    subscriptionTier: 'gold', subscriptionStatus: 'active', subscriptionExpiresAt: start,
  } });
  assert.equal((await runSubscriptionExpiryReminderCheck(now)).eligibleUsers, 1);
  assert.equal((await runSubscriptionExpiryReminderCheck(now)).alreadyProcessed, 1);
  const notices = await request('GET', '/notifications', expiring.token);
  assert.equal(notices.filter(row => row.type === 'subscription_expiry').length, 1);
});

test('A matched recipient receives a live chat message over Socket.IO', async t => {
  const sender = await member(app, 'QA Sender', 'Male');
  const recipient = await member(app, 'QA Recipient', 'Female');
  await request('POST', '/interests', sender.token, { targetProfileId: recipient.id }, 201);
  await request('POST', '/interests', recipient.token, { targetProfileId: sender.id }, 201);
  const { io } = createRequire(new URL('../../client/package.json', import.meta.url))('socket.io-client');
  const socket = io(new URL(app.baseUrl).origin, { auth: { token: recipient.token }, transports: ['websocket'],
    autoConnect: false, reconnection: false });
  t.after(() => socket.close());
  const received = event => new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Timed out waiting for ' + event)), 5000);
    socket.once(event, data => { clearTimeout(timer); resolve(data); });
    socket.once('connect_error', error => { clearTimeout(timer); reject(error); });
  });
  const connected = received('connect');
  socket.connect();
  await connected;
  const [event] = await Promise.all([received('chat:message'), request('POST', '/chats/' + recipient.id + '/messages',
    sender.token, { text: 'Realtime QA delivery' }, 201)]);
  assert.match(JSON.stringify(event), /Realtime QA delivery/);
});
