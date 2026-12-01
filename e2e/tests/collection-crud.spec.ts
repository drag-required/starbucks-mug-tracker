import { expect, test } from '@playwright/test';
import { resetOpenDb, stubExternalTiles } from './helpers';

test.describe('Collection CRUD & Catalog', () => {
  test.beforeEach(async ({ page, request }) => {
    await resetOpenDb(request);
    await stubExternalTiles(page);
  });

  test('adds mugs from catalog and custom modal, edits, filters, and deletes with persistence', async ({
    page,
  }) => {
    await page.goto('/');

    // Go to Collection -> Browse Catalog
    await page.getByTestId('nav-collection').click();
    await page.getByTestId('tab-browse-catalog').click();

    await page.getByTestId('collection-search-input').fill('Seattle');
    await page.getByTestId('catalog-add-city-us-us-wa-seattle-discovery-series').click();
    await expect(page.getByTestId('toast-banner')).toContainText('Added Seattle');

    // Add a custom mug
    await page.getByTestId('collection-add-btn').click();
    await page.getByTestId('mug-input-name').fill('Custom Airport Mug');
    await page.getByTestId('mug-input-level').selectOption('city');
    await page.getByTestId('mug-input-country-code').fill('US');
    await page.getByTestId('mug-input-country-name').fill('United States');
    await page.getByTestId('mug-input-state-code').fill('US-WA');
    await page.getByTestId('mug-input-state-name').fill('Washington');
    await page.getByTestId('mug-input-lat').fill('47.4502');
    await page.getByTestId('mug-input-lng').fill('-122.3088');
    await page.getByTestId('mug-input-notes').fill('Gate pickup');
    await page.getByTestId('mug-save-btn').click();

    // Switch to My Collection & verify both exist
    await page.getByTestId('tab-my-collection').click();
    await page.getByTestId('collection-search-input').fill('');
    await expect(page.getByTestId('collection-view')).toContainText('Seattle');
    await expect(page.getByTestId('collection-view')).toContainText('Custom Airport Mug');

    // Edit Custom mug quantity & notes
    const editButtons = page.locator('[data-testid^="edit-mug-"]');
    await editButtons.first().click();
    await page.getByTestId('mug-qty-plus').click();
    await page.getByTestId('mug-input-notes').fill('Updated trip note');
    await page.getByTestId('mug-save-btn').click();
    await expect(page.getByTestId('collection-view')).toContainText('Updated trip note');

    // Reload and verify persistence
    await page.reload();
    await page.getByTestId('nav-collection').click();
    await expect(page.getByTestId('collection-view')).toContainText('Seattle');
    await expect(page.getByTestId('collection-view')).toContainText('Updated trip note');

    // Delete one mug
    const deleteButtons = page.locator('[data-testid^="delete-mug-"]');
    const initialCount = await deleteButtons.count();
    await deleteButtons.first().click();
    await expect(deleteButtons).toHaveCount(initialCount - 1);
  });
});
