import { expect, test } from '@playwright/test';
import { resetOpenDb, stubExternalTiles } from './helpers';

test.describe('Mobile Viewport Layout', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('locks top header & bottom nav in place with zero document scroll or horizontal overflow', async ({
    page,
    request,
  }) => {
    await resetOpenDb(request);
    await stubExternalTiles(page);

    await page.goto('/');
    const header = page.locator('header');
    const bottomNav = page.getByTestId('mobile-bottom-nav');
    const main = page.locator('main');

    await expect(header).toBeVisible();
    await expect(bottomNav).toBeVisible();

    for (const tab of ['near-me', 'collection', 'stats', 'map'] as const) {
      await page.getByTestId(`mobile-nav-${tab}`).click();
      const metrics = await page.evaluate(() => ({
        overflowX: document.documentElement.scrollWidth > window.innerWidth,
        docScrollableY: document.documentElement.scrollHeight > window.innerHeight,
      }));
      expect(metrics.overflowX).toBe(false);
      expect(metrics.docScrollableY).toBe(false);

      const headerBox = await header.boundingBox();
      const navBox = await bottomNav.boundingBox();
      expect(headerBox?.y).toBe(0);
      expect((navBox?.y ?? 0) + (navBox?.height ?? 0)).toBeLessThanOrEqual(844);
    }

    // On map tab, main container itself must not scroll
    const mapMainScrollable = await main.evaluate(
      (el) => el.scrollHeight > el.clientHeight,
    );
    expect(mapMainScrollable).toBe(false);
  });
});
