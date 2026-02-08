import { expect, test } from '@playwright/test';

test('app shell loads and navigation works', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('link', { name: 'Dulchess' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Import Games' })).toBeVisible();

  await page.getByRole('link', { name: 'Train', exact: true }).click();
  await expect(
    page.getByRole('main').getByRole('heading', { name: 'Training Arena' }),
  ).toBeVisible();
});
