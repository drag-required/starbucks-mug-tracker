import { expect, test } from '@playwright/test';
import { resetOpenDb, stubExternalTiles } from './helpers';

test.describe('Interactive Multi-Layer Map (MapLibre + OpenFreeMap)', () => {
  test.beforeEach(async ({ page, request }) => {
    await resetOpenDb(request);
    await stubExternalTiles(page);

    // Seed Country (large + small), US State, UK nation, Canadian province, and City mugs
    const mugs = [
      {
        name: 'Japan',
        level: 'country',
        series: 'Discovery Series',
        size: '14oz Mug',
        countryCode: 'JP',
        countryName: 'Japan',
        latitude: 36.2048,
        longitude: 138.2529,
      },
      {
        name: 'Singapore',
        level: 'country',
        series: 'Discovery Series',
        size: '14oz Mug',
        countryCode: 'SG',
        countryName: 'Singapore',
        latitude: 1.3521,
        longitude: 103.8198,
      },
      {
        name: 'England',
        level: 'state',
        series: 'Been There',
        size: '14oz Mug',
        countryCode: 'GB',
        countryName: 'United Kingdom',
        stateCode: 'GB-ENG',
        stateName: 'England',
        latitude: 52.3555,
        longitude: -1.1743,
      },
      {
        name: 'British Columbia',
        level: 'state',
        series: 'Discovery Series',
        size: '14oz Mug',
        countryCode: 'CA',
        countryName: 'Canada',
        stateCode: 'CA-BC',
        stateName: 'British Columbia',
        latitude: 53.7267,
        longitude: -127.6476,
      },
      {
        name: 'Washington',
        level: 'state',
        series: 'Been There',
        size: '14oz Mug',
        countryCode: 'US',
        countryName: 'United States',
        stateCode: 'US-WA',
        stateName: 'Washington',
        latitude: 47.4009,
        longitude: -121.4905,
      },
      {
        name: 'Seattle',
        level: 'city',
        series: 'You Are Here',
        size: '14oz Mug',
        countryCode: 'US',
        countryName: 'United States',
        stateCode: 'US-WA',
        stateName: 'Washington',
        city: 'Seattle',
        latitude: 47.6062,
        longitude: -122.3321,
      },
    ];
    for (const mug of mugs) {
      await request.post('http://127.0.0.1:3101/api/mugs', { data: mug });
    }
  });

  test('renders MapLibre canvas, toggles layers, filters series, and switches themes', async ({
    page,
  }) => {
    await page.goto('/');
    const mapView = page.getByTestId('map-view');
    await expect(mapView).toBeVisible();
    await expect(page.locator('.maplibregl-canvas')).toBeVisible();

    const canvasBox = await page.locator('.maplibregl-canvas').boundingBox();
    expect(canvasBox?.width).toBeGreaterThan(200);
    expect(canvasBox?.height).toBeGreaterThan(200);

    await expect(mapView).toHaveAttribute('data-filtered-count', '6');
    await expect(mapView).toHaveAttribute('data-cities-visible', 'true');
    await expect(mapView).toHaveAttribute('data-unowned-visible', 'false');

    // Toggle Layers panel and turn off Cities + turn on Unowned Catalog
    await page.getByTestId('map-layers-toggle').click();
    await expect(page.getByTestId('map-layers-panel')).toBeVisible();
    await page.getByTestId('layer-toggle-cities').uncheck();
    await expect(mapView).toHaveAttribute('data-cities-visible', 'false');

    await page.getByTestId('layer-toggle-cities').check();
    await page.getByTestId('layer-toggle-unowned').check();
    await expect(mapView).toHaveAttribute('data-cities-visible', 'true');
    await expect(mapView).toHaveAttribute('data-unowned-visible', 'true');
    await page.getByTestId('layer-toggle-unowned').uncheck();

    // Filter by series -> You Are Here (1 mug shown)
    await page.getByTestId('map-series-filter').selectOption('You Are Here');
    await expect(mapView).toHaveAttribute('data-filtered-count', '1');
    await expect(mapView).toContainText('1 mug shown');

    // Toggle dark mode
    await page.getByTestId('theme-toggle-btn').click();
    await expect(page.locator('html')).toHaveClass(/dark/);
  });
});
