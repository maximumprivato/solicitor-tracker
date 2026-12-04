import { expect, test } from '@playwright/test';

// Guest mode (no Supabase keys needed): progress is saved in localStorage.
// With an account the same flow persists to the database; see README "Checking it works".
test('star a firm, tick a stage, reload: both persist', async ({ page }) => {
  const firm = 'weil-gotshal-manges';
  await page.goto('/firms?q=weil');
  await expect(page.getByTestId('firm-count')).toContainText('1 of 103');

  const star = page.getByTestId(`star-${firm}`).first();
  await expect(star).toHaveAttribute('aria-pressed', 'false');
  await star.click();
  await expect(star).toHaveAttribute('aria-pressed', 'true');

  // Open the firm and tick "Online test" on My progress: earlier stages tick too.
  await page.goto(`/firms/${firm}?tab=progress`);
  await page.getByTestId('stage-2').click();
  await expect(page.getByTestId('stage-2')).toHaveAttribute('data-state', 'checked');
  await expect(page.getByTestId('stage-0')).toHaveAttribute('data-state', 'checked');

  await page.reload();
  await expect(page.getByTestId('stage-2')).toHaveAttribute('data-state', 'checked');
  await expect(page.getByTestId('stage-1')).toHaveAttribute('data-state', 'checked');
  await expect(page.getByTestId(`star-${firm}`).first()).toHaveAttribute('aria-pressed', 'true');

  // And the list shows it after a reload too.
  await page.goto('/firms?q=weil');
  await expect(page.getByTestId(`star-${firm}`).first()).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId(`applied-${firm}`).first()).toHaveAttribute('data-state', 'checked');
});
