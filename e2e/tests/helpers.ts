import type { APIRequestContext, Page } from '@playwright/test';

const MINIMAL_MAPLIBRE_STYLE = JSON.stringify({
  version: 8,
  sources: {},
  layers: [
    {
      id: 'background',
      type: 'background',
      paint: { 'background-color': '#faf7f2' },
    },
  ],
});

export async function stubExternalTiles(page: Page): Promise<void> {
  await page.route('**/*tiles.openfreemap.org/**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: MINIMAL_MAPLIBRE_STYLE,
    });
  });
}

export async function resetOpenDb(
  request: APIRequestContext,
  baseUrl = 'http://127.0.0.1:3101',
): Promise<void> {
  const res = await request.post(`${baseUrl}/api/import/json?mode=replace`, {
    data: [],
  });
  if (!res.ok()) {
    throw new Error(`Failed to reset DB: ${res.status()}`);
  }
}
