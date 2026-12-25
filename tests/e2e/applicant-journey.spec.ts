import { test, expect } from '@playwright/test';

test.describe('Civic Meridian Grant Foundation — Applicant Journey', () => {
  test('public homepage loads flagship grant details and navigates to application', async ({ page }) => {
    await page.goto('http://localhost:3000/');
    await expect(page.getByRole('heading', { name: /Financial Support for Your Next Chapter/i })).toBeVisible();
    await expect(page.getByText('$10,000–$50,000').first()).toBeVisible();

    await page.getByRole('button', { name: 'Apply Now' }).first().click();
    await expect(page).toHaveURL(/\/apply/);
  });

  test('FAQ search filters questions interactively', async ({ page }) => {
    await page.goto('http://localhost:3000/faq');
    await page.getByPlaceholder('Search questions...').fill('repaid');
    await expect(page.getByText(/Is this a loan or a grant/i)).toBeVisible();
  });
});
