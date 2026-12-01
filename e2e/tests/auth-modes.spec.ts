import { expect, test } from '@playwright/test';
import { stubExternalTiles } from './helpers';

const AUTH_BASE_URL = 'http://127.0.0.1:3102';

test.describe('Auth & Read-Only Mode', () => {
  test('starts read-only, rejects unauthorized writes, and unlocks after login', async ({
    page,
    request,
  }) => {
    await stubExternalTiles(page);

    // Ensure unauthenticated POST is rejected with 401
    const unauthPost = await request.post(`${AUTH_BASE_URL}/api/mugs`, {
      data: {
        name: 'Seattle',
        level: 'city',
        series: 'Been There',
        size: '14oz Mug',
        countryCode: 'US',
        countryName: 'United States',
        latitude: 47.6062,
        longitude: -122.3321,
      },
    });
    expect(unauthPost.status()).toBe(401);

    await page.goto(AUTH_BASE_URL);
    await expect(page.getByTestId('readonly-unlock-btn')).toBeVisible();
    await expect(page.getByTestId('map-add-mug-btn')).toHaveCount(0);

    // Unlock via Settings modal
    await page.getByTestId('readonly-unlock-btn').click();
    await page.getByTestId('settings-password-input').fill('e2e-test-password-only');
    await page.getByTestId('settings-login-btn').click();
    await expect(page.getByTestId('logout-btn')).toBeVisible();

    // Close Settings and confirm Add Mug button is now unlocked
    await page.getByLabel('Close settings').click();
    await expect(page.getByTestId('map-add-mug-btn')).toBeVisible();

    // Sign out again
    await page.getByTestId('settings-btn').click();
    await page.getByTestId('logout-btn').click();
    await expect(page.getByTestId('settings-login-btn')).toBeVisible();
  });
});
