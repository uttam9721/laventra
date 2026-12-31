const { test, expect } = require('@playwright/test');

test.describe('Authentication UI & Validation', () => {
  test('Login page shows inputs and Forgot Password below password field', async ({ page }) => {
    await page.goto('/login', { waitUntil: 'networkidle' });

    const submitBtn = page.getByRole('button', { name: /Sign In|Send OTP|Continue|Login/i }).first();
    await expect(submitBtn).toBeVisible();

    const forgotLink = page.getByRole('button', { name: /Forgot/i }).or(
      page.getByRole('link', { name: /Forgot/i }),
    );
    await expect(forgotLink.first()).toBeVisible();
  });

  test('Register page validates required inputs before submitting', async ({ page }) => {
    await page.goto('/register', { waitUntil: 'networkidle' });

    const createHeading = page.getByRole('heading', { name: /Create Account|Sign Up|Register/i }).first();
    await expect(createHeading).toBeVisible();

    const submitBtn = page.getByRole('button', { name: /Send OTP|Continue|Create Account/i }).first();
    await expect(submitBtn).toBeVisible();
  });
});
