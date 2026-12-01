import { expect, test } from '@playwright/test';
import { resetOpenDb, stubExternalTiles } from './helpers';

test.describe('Stats Dashboard & JSON/CSV Transfer', () => {
  test.beforeEach(async ({ page, request }) => {
    await resetOpenDb(request);
    await stubExternalTiles(page);

    await request.post('http://127.0.0.1:3101/api/mugs', {
      data: {
        name: 'Washington',
        level: 'state',
        series: 'Discovery Series',
        size: '14oz Mug',
        countryCode: 'US',
        countryName: 'United States',
        stateCode: 'US-WA',
        stateName: 'Washington',
        latitude: 47.4,
        longitude: -121.49,
        acquiredDate: '2026-07-15',
      },
    });
    await request.post('http://127.0.0.1:3101/api/mugs', {
      data: {
        name: 'London',
        level: 'city',
        series: 'Been There',
        size: '14oz Mug',
        countryCode: 'GB',
        countryName: 'United Kingdom',
        city: 'London',
        latitude: 51.5072,
        longitude: -0.1276,
        acquiredDate: '2026-08-03',
      },
    });
  });

  test('displays accurate stats and supports JSON export and re-import', async ({
    page,
    request,
  }) => {
    await page.goto('/');
    await page.getByTestId('nav-stats').click();

    await expect(page.getByTestId('kpi-total-mugs')).toContainText('2');
    await expect(page.getByTestId('kpi-countries')).toContainText('2');
    await expect(page.getByTestId('kpi-us-states')).toContainText('1 / 50');
    await expect(page.getByTestId('kpi-cities')).toContainText('1');

    // Open Settings and trigger JSON export download
    await page.getByTestId('settings-btn').click();
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('export-json-btn').click(),
    ]);
    expect(download.suggestedFilename()).toMatch(/starbucks-mugs-.*\.json$/);
    const stream = await download.createReadStream();
    const chunks: Buffer[] = [];
    for await (const chunk of stream) {
      chunks.push(Buffer.from(chunk));
    }
    const exportedBuffer = Buffer.concat(chunks);

    // Wipe DB and import the downloaded JSON back via Settings modal
    await resetOpenDb(request);
    await page.getByTestId('import-file-input').setInputFiles({
      name: 'backup.json',
      mimeType: 'application/json',
      buffer: exportedBuffer,
    });
    await expect(page.getByTestId('import-result-banner')).toContainText('2 added');
  });
});
