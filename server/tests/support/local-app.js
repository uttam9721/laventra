import { randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import http from 'node:http';
import net from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

// Set these before importing the app. dotenv preserves values already present.
Object.assign(process.env, {
  NODE_ENV: 'test', MONGODB_URI: 'mongodb://127.0.0.1/unused_test',
  JWT_ACCESS_SECRET: randomUUID(), JWT_REFRESH_SECRET: randomUUID(),
  ADMIN_EMAIL: 'qa-admin@example.test', ADMIN_PASSWORD: randomUUID(),
  CASHFREE_APP_ID: '', CASHFREE_SECRET_KEY: '', CASHFREE_WEBHOOK_SECRET: randomUUID(),
  CASHFREE_ENV: 'sandbox', CASHFREE_TEST_FALLBACK: 'true',
  FIREBASE_PROJECT_ID: '', FIREBASE_CLIENT_EMAIL: '', FIREBASE_PRIVATE_KEY: '',
  FIREBASE_SERVICE_ACCOUNT_PATH: '', RESEND_API_KEY: 're_qa_fixture',
  EMAIL_FROM: 'qa@example.test', CORS_ORIGIN: '*',
});

export async function startLocalApp() {
  const { createApp } = await import('../../src/app.js');
  const { connectDB, disconnectDB } = await import('../../src/config/db.js');
  const { Server } = await import('socket.io');
  const { registerChatSocket } = await import('../../src/sockets/chat.socket.js');
  const mongoose = (await import('mongoose')).default;
  const probe = net.createServer();
  probe.listen(0, '127.0.0.1');
  await once(probe, 'listening');
  const port = probe.address().port;
  await new Promise(resolve => probe.close(resolve));
  const directory = await mkdtemp(join(tmpdir(), 'laventra-test-'));
  const db = spawn('mongod', ['--bind_ip', '127.0.0.1', '--port', String(port),
    '--dbpath', directory, '--logpath', join(directory, 'mongo.log'),
    '--wiredTigerCacheSizeGB', '0.25'], { windowsHide: true, stdio: 'ignore' });
  let dbError;
  const stopped = new Promise(resolve => {
    db.once('error', err => { dbError = err; resolve(); });
    db.once('exit', resolve);
  });
  const originalFetch = globalThis.fetch;
  const inbox = new Map();
  let server;
  let io;
  async function close() {
    globalThis.fetch = originalFetch;
    try {
      if (io) await new Promise(resolve => io.close(resolve));
      else if (server?.listening) await new Promise(resolve => server.close(resolve));
      await disconnectDB();
    } finally {
      db.kill();
      await stopped;
      await rm(directory, { recursive: true, force: true, maxRetries: 5 });
    }
  }
  try {
    const uri = 'mongodb://127.0.0.1:' + port + '/laventra_test';
    const deadline = Date.now() + 30000;
    while (true) {
      if (dbError) throw dbError;
      if (db.exitCode !== null) throw new Error('Test mongod exited with code ' + db.exitCode);
      const client = new mongoose.mongo.MongoClient(uri, { serverSelectionTimeoutMS: 300 });
      try {
        await client.db().command({ ping: 1 });
        break;
      } catch (err) {
        if (Date.now() > deadline) throw err;
        await delay(100);
      } finally { await client.close(); }
    }
    await connectDB(uri);
    await Promise.all(Object.values(mongoose.models).map(model => model.init()));
    globalThis.fetch = async (input, init) => {
      const url = new URL(input.url || input);
      if (url.origin === 'https://api.resend.com' && url.pathname === '/emails') {
        const mail = JSON.parse(init.body);
        const recipient = [mail.to].flat()[0];
        inbox.set(recipient, mail);
        return Response.json({ id: randomUUID() });
      }
      if (!['127.0.0.1', 'localhost'].includes(url.hostname)) {
        throw new Error('Unexpected external request in local test: ' + url.hostname);
      }
      return originalFetch(input, init);
    };
    const expressApp = createApp();
    server = http.createServer(expressApp);
    io = new Server(server, { cors: { origin: true, credentials: true } });
    expressApp.set('io', io);
    registerChatSocket(io);
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    return { baseUrl: 'http://127.0.0.1:' + server.address().port + '/api/v1', inbox, close };
  } catch (err) {
    await close();
    throw err;
  }
}

export async function api(app, method, path, { token, body } = {}) {
  const res = await fetch(app.baseUrl + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const json = await res.json();
  return { status: res.status, data: json.data, error: json.error, meta: json.meta };
}

export async function member(app, name, gender) {
  const email = randomUUID() + '@example.test';
  const password = 'Local-test-pass1';
  const registration = await api(app, 'POST', '/auth/register', { body: { email, password, fullName: name } });
  if (registration.status !== 201) throw new Error('Fixture registration: ' + JSON.stringify(registration.error));
  const session = registration.data.session;
  const token = session.accessToken;
  const profile = await api(app, 'PUT', '/profiles/me', { token, body: {
    fullName: name, gender, dob: '1997-08-15', city: 'Delhi', state: 'Delhi',
    onboardingCompleted: true, consentAccepted: true,
  } });
  if (profile.status !== 200) throw new Error('Fixture profile: ' + JSON.stringify(profile.error));
  return { token, email, password, session, id: String(profile.data._id || profile.data.id) };
}
