const { test, expect } = require('@playwright/test');

const TEST_PHONE = process.env.E2E_USER_PHONE || '';
const TEST_PASSWORD = process.env.E2E_USER_PASSWORD || '';
const API_URL = process.env.E2E_API_URL || 'http://localhost:5000/api/v1';

async function authenticateContext(page, request) {
  if (!TEST_PHONE || !TEST_PASSWORD) return false;
  const loginRes = await request.post(`${API_URL}/auth/login`, {
    data: { phone: TEST_PHONE, dialCode: '+91', password: TEST_PASSWORD },
  });
  if (!loginRes.ok()) return false;
  const json = await loginRes.json();
  const token = json?.data?.accessToken || json?.accessToken;
  const refreshToken = json?.data?.refreshToken || json?.refreshToken;
  if (!token) return false;

  await page.goto('/');
  await page.evaluate(
    ({ t, r }) => {
      localStorage.setItem('laventra_access_token', t);
      if (r) localStorage.setItem('laventra_refresh_token', r);
    },
    { t: token, r: refreshToken },
  );
  await page.reload({ waitUntil: 'networkidle' });
  return true;
}

test.describe('Discover, Nearby GPS & Profile Boost', () => {
  test('Nearby Users GPS + distance pills + Boost modal work when authenticated', async ({
    browser,
    request,
  }) => {
    test.skip(
      !TEST_PHONE || !TEST_PASSWORD,
      'Set E2E_USER_PHONE and E2E_USER_PASSWORD to run authenticated Discover tests',
    );

    const context = await browser.newContext({
      geolocation: { latitude: 28.6139, longitude: 77.209 },
      permissions: ['geolocation'],
    });
    const page = await context.newPage();

    const ok = await authenticateContext(page, request);
    expect(ok).toBeTruthy();

    // Verify Nearby GPS button
    const nearbyBtn = page.getByRole('button', { name: /Nearby Users \(GPS\)|Nearby Active/i });
    await expect(nearbyBtn).toBeVisible();
    await nearbyBtn.click();

    // Verify radius pills render
    for (const km of ['5 KM', '10 KM', '25 KM', '50 KM', '100 KM']) {
      await expect(page.getByRole('button', { name: km, exact: true })).toBeVisible();
    }
    await page.getByRole('button', { name: '50 KM', exact: true }).click();

    // Verify Profile Boost button & confirmation modal
    const boostBtn = page.getByRole('button', { name: /Boost Profile/i });
    if (await boostBtn.isVisible()) {
      await boostBtn.click();
      await expect(page.getByText(/Boost Your Profile/i)).toBeVisible();
      await expect(page.getByText(/30 minutes/i)).toBeVisible();
      await page.getByRole('button', { name: /Cancel/i }).click();
    }

    await context.close();
  });
});
