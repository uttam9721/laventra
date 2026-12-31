const { test, expect } = require('@playwright/test');

const TEST_PHONE = process.env.E2E_USER_PHONE || '';
const TEST_PASSWORD = process.env.E2E_USER_PASSWORD || '';
const API_URL = process.env.E2E_API_URL || 'http://localhost:5000/api/v1';

test.describe('Settings, FCM Preferences & Membership Plans', () => {
  test('Plans page displays Free, Basic, Gold, and Premium tiers', async ({ page }) => {
    await page.goto('/pricing', { waitUntil: 'networkidle' });
    await expect(page.getByText(/Free/i).first()).toBeVisible();
    await expect(page.getByText(/₹49/i).first()).toBeVisible();
    await expect(page.getByText(/₹99/i).first()).toBeVisible();
    await expect(page.getByText(/₹149/i).first()).toBeVisible();
  });

  test('Settings displays all Notification Preference switches when logged in', async ({
    page,
    request,
  }) => {
    test.skip(
      !TEST_PHONE || !TEST_PASSWORD,
      'Set E2E_USER_PHONE and E2E_USER_PASSWORD to run authenticated Settings tests',
    );

    const loginRes = await request.post(`${API_URL}/auth/login`, {
      data: { phone: TEST_PHONE, dialCode: '+91', password: TEST_PASSWORD },
    });
    const json = await loginRes.json();
    const token = json?.data?.accessToken || json?.accessToken;
    expect(token).toBeTruthy();

    await page.goto('/');
    await page.evaluate((t) => localStorage.setItem('laventra_access_token', t), token);
    await page.goto('/app/settings', { waitUntil: 'networkidle' });

    for (const label of [
      'Push Notifications',
      'Super Likes',
      'New Interests',
      'Chat Messages',
      'Subscription Expiry Reminders',
    ]) {
      await expect(page.getByRole('switch', { name: label })).toBeVisible();
    }
  });
});
