import { expect, test } from '@playwright/test';
import { resetOpenDb, stubExternalTiles } from './helpers';

test.describe('Mobile Viewport Layout', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('renders mobile bottom navigation with zero horizontal overflow', async ({
    page,
    request,
  }) => {
    await resetOpenDb(request);
    await stubExternalTiles(page);

    await page.goto('/');
    await expect(page.getByTestId('mobile-bottom-nav')).toBeVisible();

    for (const tab of ['near-me', 'collection', 'stats', 'map'] as const) {
      await page.getByTestId(`mobile-nav-${tab}`).click();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(overflow).toBe(false);
    }
  });
});
