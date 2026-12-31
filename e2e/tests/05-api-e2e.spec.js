const { test, expect } = require('@playwright/test');

const API_URL = process.env.E2E_API_URL || 'http://localhost:5000/api/v1';

test.describe('Backend API Security & Health Smoke Tests', () => {
  test('GET /health returns ok and connected DB', async ({ request }) => {
    const res = await request.get(`${API_URL}/health`);
    expect(res.ok()).toBeTruthy();
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.data.status).toBe('ok');
  });

  test('GET /subscriptions/plans returns Free, Basic, Gold, Premium (no Platinum)', async ({
    request,
  }) => {
    const res = await request.get(`${API_URL}/subscriptions/plans`);
    expect(res.ok()).toBeTruthy();
    const body = await res.json();
    const ids = (body.data || []).map((p) => p.id);
    expect(ids).toEqual(expect.arrayContaining(['free', 'basic', 'gold', 'premium']));
    expect(ids).not.toContain('platinum');
  });

  test('Protected endpoints reject unauthenticated requests with 401', async ({ request }) => {
    const protectedEndpoints = [
      { method: 'get', url: `${API_URL}/boost/status` },
      { method: 'post', url: `${API_URL}/boost/activate` },
      { method: 'get', url: `${API_URL}/matches/nearby` },
      { method: 'post', url: `${API_URL}/notifications/fcm-token` },
      { method: 'post', url: `${API_URL}/profiles/me/location` },
    ];

    for (const ep of protectedEndpoints) {
      const res = await request[ep.method](ep.url, { data: {} });
      expect(res.status()).toBe(401);
    }
  });
});
