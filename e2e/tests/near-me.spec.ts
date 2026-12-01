import { expect, test } from '@playwright/test';
import { resetOpenDb, stubExternalTiles } from './helpers';

test.describe('On-the-Go Near Me Lookup', () => {
  test.beforeEach(async ({ page, request }) => {
    await resetOpenDb(request);
    await stubExternalTiles(page);

    await request.post('http://127.0.0.1:3101/api/mugs', {
      data: {
        name: 'Seattle',
        level: 'city',
        series: 'Been There',
        size: '14oz Mug',
        countryCode: 'US',
        countryName: 'United States',
        stateCode: 'US-WA',
        stateName: 'Washington',
        city: 'Seattle',
        latitude: 47.6062,
        longitude: -122.3321,
      },
    });
  });

  test('checks mocked GPS location in Seattle, shows 3-tier status, and supports 1-tap add', async ({
    context,
    page,
  }) => {
    await context.grantPermissions(['geolocation']);
    await context.setGeolocation({ latitude: 47.6062, longitude: -122.3321 });

    await page.goto('/');
    await page.getByTestId('nav-near-me').click();
    await page.getByTestId('near-me-gps-btn').click();

    await expect(page.getByTestId('detected-location-name')).toContainText('Seattle');
    await expect(page.getByTestId('tier-city')).toContainText('OWNED (1)');
    await expect(page.getByTestId('tier-state')).toContainText('NOT OWNED YET');
    await expect(page.getByTestId('tier-country')).toContainText('NOT OWNED YET');
    await expect(page.getByTestId('nearby-spots-section')).toContainText('Pike Place');

    // 1-tap "+ I Bought This" for Washington Discovery Series
    await page.getByTestId('quick-add-state-us-us-wa-washington-discovery-series').click();
    await expect(page.getByTestId('tier-state')).toContainText('OWNED (1)');

    // Test manual search fallback for Tokyo
    await page.getByTestId('near-me-search-input').fill('Tokyo');
    await page.getByTestId('near-me-search-btn').click();
    await expect(page.getByTestId('detected-location-name')).toContainText('Tokyo');
    await expect(page.getByTestId('tier-country')).toContainText('Japan');
  });
});
