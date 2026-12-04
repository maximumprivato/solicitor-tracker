import { expect, test } from '@playwright/test';

// Clicking filter controls must update the list immediately (not only the URL).
test('search and filter chips change the list', async ({ page, isMobile }) => {
  await page.goto('/firms');
  const count = page.getByTestId('firm-count').first();
  await expect(count).toContainText('of 103 firms');
  const start = await count.innerText();

  await page.getByPlaceholder(/Search firm/).fill('linklaters');
  await expect(count).toContainText('1 of 103');
  await expect(page).toHaveURL(/q=linklaters/);

  await page.getByPlaceholder(/Search firm/).fill('');
  await expect(count).toHaveText(start);

  if (isMobile) await page.getByRole('button', { name: /^Filters/ }).click();
  const scope = isMobile ? page.getByRole('dialog') : page;
  await scope.getByRole('button', { name: 'This week' }).click();
  await expect(count).not.toHaveText(start);
  await expect(page).toHaveURL(/win=week/);
});
