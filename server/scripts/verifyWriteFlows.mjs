import http from 'http';
import jwt from 'jsonwebtoken';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { createApp } from '../src/app.js';
import { env } from '../src/config/env.js';
import User from '../src/models/User.model.js';
import Profile from '../src/models/Profile.model.js';
import Testimonial from '../src/models/Testimonial.model.js';
import DeletedAccountArchive from '../src/models/DeletedAccountArchive.model.js';

async function api(baseUrl, method, path, { token, body } = {}) {
  const t0 = Date.now();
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
  try { json = JSON.parse(text); } catch { /* ignore */ }
  return { status: res.status, json, ms: Date.now() - t0, text };
}

function assertPass(label, condition, detail = '') {
  console.log(`${condition ? 'PASS' : 'FAIL'} ${label}${detail ? ` (${detail})` : ''}`);
  if (!condition) process.exitCode = 1;
}

async function main() {
  await connectDB();
  const app = createApp();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}/api/v1`;

  const ts = Date.now();
  const emailA = `qa_user_a_${ts}@example.com`;
  const emailB = `qa_user_b_${ts}@example.com`;
  let userAId = null;
  let userBId = null;

  try {
    // 1. Register two temporary users
    const regA = await api(baseUrl, 'POST', '/auth/register', {
      body: { fullName: 'QA User A', email: emailA, password: 'Password123!' },
    });
    assertPass('POST /auth/register (User A)', regA.status === 201, `${regA.ms}ms`);
    const tokenA = regA.json?.data?.session?.accessToken;
    userAId = regA.json?.data?.session?.userId;

    const regB = await api(baseUrl, 'POST', '/auth/register', {
      body: { fullName: 'QA User B', email: emailB, password: 'Password123!' },
    });
    assertPass('POST /auth/register (User B)', regB.status === 201, `${regB.ms}ms`);
    const tokenB = regB.json?.data?.session?.accessToken;
    userBId = regB.json?.data?.session?.userId;

    // 2. Login test
    const loginA = await api(baseUrl, 'POST', '/auth/login', {
      body: { email: emailA, password: 'Password123!' },
    });
    assertPass('POST /auth/login (User A)', loginA.status === 200 && Boolean(loginA.json?.token), `${loginA.ms}ms`);

    // 3. Complete onboarding profiles with relationshipGoal
    const profA = await api(baseUrl, 'PUT', '/profiles/me', {
      token: tokenA,
      body: {
        fullName: 'QA User A',
        gender: 'Male',
        age: 26,
        city: 'Delhi',
        state: 'Delhi',
        relationshipGoal: 'A long-term relationship',
        showRelationshipGoal: true,
        onboardingCompleted: true,
      },
    });
    assertPass('PUT /profiles/me (User A)', profA.status === 200, `${profA.ms}ms`);
    const profAId =
      profA.json?.data?._id ||
      profA.json?.data?.id ||
      profA.json?.data?.profile?._id ||
      profA.json?.data?.profile?.id;

    const profB = await api(baseUrl, 'PUT', '/profiles/me', {
      token: tokenB,
      body: {
        fullName: 'QA User B',
        gender: 'Female',
        age: 25,
        city: 'Delhi',
        state: 'Delhi',
        relationshipGoal: 'Marriage',
        showRelationshipGoal: false,
        onboardingCompleted: true,
      },
    });
    assertPass('PUT /profiles/me (User B)', profB.status === 200, `${profB.ms}ms`);
    const profBId =
      profB.json?.data?._id ||
      profB.json?.data?.id ||
      profB.json?.data?.profile?._id ||
      profB.json?.data?.profile?.id;

    // 4. Shortlist + Who Liked Me (grant Gold tier to User B for who-liked-me check)
    await User.updateOne({ _id: userBId }, { $set: { subscriptionTier: 'gold' } });
    const likeRes = await api(baseUrl, 'POST', `/matches/shortlist/${profBId}`, { token: tokenA });
    assertPass('POST /matches/shortlist (A likes B)', likeRes.status === 201 && likeRes.json?.data?.shortlisted === true, `${likeRes.ms}ms`);

    const whoLikedB = await api(baseUrl, 'GET', '/matches/who-liked-me?page=1&limit=20', { token: tokenB });
    const foundAInB = (whoLikedB.json?.data?.profiles || []).some((p) => String(p.id) === String(profAId));
    assertPass('GET /matches/who-liked-me (B sees A)', whoLikedB.status === 200 && foundAInB, `${whoLikedB.ms}ms`);

    // 5. Send Interest + Idempotent resend (must NOT 409) + Accept -> Mutual Chat
    const int1 = await api(baseUrl, 'POST', '/interests', { token: tokenA, body: { targetProfileId: profBId } });
    assertPass('POST /interests (A -> B)', int1.status === 201, `${int1.ms}ms`);
    const intDup = await api(baseUrl, 'POST', '/interests', { token: tokenA, body: { targetProfileId: profBId } });
    assertPass('POST /interests idempotent resend', intDup.status === 200, `${intDup.ms}ms`);

    const int2 = await api(baseUrl, 'POST', '/interests', { token: tokenB, body: { targetProfileId: profAId } });
    assertPass('POST /interests (B -> A mutual match)', int2.status === 201 && int2.json?.data?.status === 'accepted', `${int2.ms}ms`);

    // 6. Send chat message
    const msgRes = await api(baseUrl, 'POST', `/chats/${profBId}/messages`, {
      token: tokenA,
      body: { text: 'Hello from automated QA!' },
    });
    assertPass('POST /chats/:id/messages', msgRes.status === 201, `${msgRes.ms}ms`);

    // 7. Testimonial: 1 per user + edit + delete
    const tCreate = await api(baseUrl, 'POST', '/testimonials', {
      token: tokenA,
      body: { name: 'QA User A', rating: 5, message: 'Great automated test experience on thelaventra!' },
    });
    assertPass('POST /testimonials (first)', tCreate.status === 201, `${tCreate.ms}ms`);
    const tDup = await api(baseUrl, 'POST', '/testimonials', {
      token: tokenA,
      body: { name: 'QA User A', rating: 4, message: 'Second review should be blocked with 409!' },
    });
    assertPass('POST /testimonials (second blocked 409)', tDup.status === 409, `${tDup.ms}ms`);
    const tEdit = await api(baseUrl, 'PATCH', '/testimonials/mine', {
      token: tokenA,
      body: { name: 'QA User A', rating: 4, message: 'Edited review message on thelaventra!' },
    });
    assertPass('PATCH /testimonials/mine', tEdit.status === 200, `${tEdit.ms}ms`);
    const tDel = await api(baseUrl, 'DELETE', '/testimonials/mine', { token: tokenA });
    assertPass('DELETE /testimonials/mine', tDel.status === 200, `${tDel.ms}ms`);

    // 8. Account deletion + DeletedAccountArchive verification
    const delA = await api(baseUrl, 'DELETE', '/profiles/me', { token: tokenA });
    assertPass('DELETE /profiles/me (User A)', delA.status === 200, `${delA.ms}ms`);
    const archivedA = await DeletedAccountArchive.findOne({ originalUserId: userAId }).lean();
    assertPass('DeletedAccountArchive created for User A', Boolean(archivedA?.profileSnapshot));

    const delB = await api(baseUrl, 'DELETE', '/profiles/me', { token: tokenB });
    assertPass('DELETE /profiles/me (User B)', delB.status === 200, `${delB.ms}ms`);
  } finally {
    // Cleanup any leftover test artifacts (including archive & testimonials)
    await Promise.all([
      User.deleteMany({ email: { $in: [emailA, emailB] } }),
      Profile.deleteMany({ email: { $in: [emailA, emailB] } }),
      Testimonial.deleteMany({ userId: { $in: [userAId, userBId].filter(Boolean) } }),
      DeletedAccountArchive.deleteMany({ originalUserId: { $in: [userAId, userBId].filter(Boolean) } }),
    ]).catch(() => {});
    server.close();
    await disconnectDB();
  }
}

main().catch(async (err) => {
  console.error('FATAL:', err);
  await disconnectDB().catch(() => {});
  process.exit(1);
});
