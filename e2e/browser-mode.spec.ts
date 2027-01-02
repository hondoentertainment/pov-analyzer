import { fileURLToPath } from 'node:url';
import { expect, test, type Page } from '@playwright/test';

/** A static host has no API: it answers every path with the page itself. */
async function staticHost(page: Page) {
  const sent: string[] = [];
  await page.route('**/api/**', (route) => {
    if (route.request().method() === 'POST') sent.push(route.request().url());
    return route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>POV Analyzer</title>' });
  });
  return sent;
}

test('without an API, the sample is reviewed in the page and nothing is sent', async ({ page }) => {
  const sent = await staticHost(page);
  await page.goto('/');
  await expect(page.getByText('Browser mode.')).toBeVisible();
  await page.getByRole('button', { name: 'Try a sample' }).click();
  await page.getByRole('button', { name: /Run line-by-line review/i }).click();
  await expect(page.getByText(/1 likely issue and 1 worth a look/)).toBeVisible();
  await expect(page.locator('#line-row-4')).toContainText('“my”');
  await expect(page.locator('#line-row-5')).toContainText('head-hop');
  await expect(page.locator('#line-row-3')).toHaveCount(0);
  expect(sent).toEqual([]);
});

test('the scene map leads to a line, and fixing it there clears it', async ({ page }) => {
  await staticHost(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Try a sample' }).click();
  await page.getByRole('button', { name: /Run line-by-line review/i }).click();
  const map = page.getByRole('region', { name: 'Scene map' });
  await expect(map.getByRole('listitem')).toHaveCount(2);
  await expect(map).toContainText('Inner thoughts of Mara and Theo');
  await expect(map.getByRole('button', { name: /present tense/ })).toHaveCount(1);

  await map.getByRole('button', { name: 'Line 4', exact: true }).click();
  await expect(page.locator('#line-row-4')).toBeFocused();
  await page.getByRole('button', { name: 'Edit line 4' }).click();
  await page.getByRole('textbox', { name: 'Line 4' }).fill('Her hands were shaking, so she put them in her coat.');
  await page.getByRole('button', { name: 'Save line' }).click();
  await expect(page.getByText(/0 likely issues and 1 worth a look/)).toBeVisible();
  await expect(page.locator('#body')).toHaveValue(/\nHer hands were shaking/);

  await page.locator('#body').fill('Something new.');
  await expect(page.getByText(/The draft has changed since this review/)).toBeVisible();
  await expect(page.getByRole('button', { name: /^Edit line/ })).toHaveCount(0);
});

test('if the API goes away after the page loads, the review still finishes', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText(/Server limits/)).toBeVisible();
  await page.route('**/api/analyze/stream', (route) => route.abort());
  await page.locator('#body').fill('I left. She stayed.');
  await page.getByRole('button', { name: /Run line-by-line review/i }).click();
  await expect(page.getByText('built-in rules, in your browser')).toBeVisible();
});

test('Word files open without an upload, and unreadable ones explain why', async ({ page }) => {
  const sent = await staticHost(page);
  await page.goto('/');
  const input = page.locator('input[type=file]');
  await input.setInputFiles(fileURLToPath(new URL('./fixtures/sample.docx', import.meta.url)));
  await expect(page.locator('#body')).toHaveValue(/She opened the door\.\s+I was already gone\./);
  await input.setInputFiles({ name: 'bad.docx', mimeType: 'application/octet-stream', buffer: Buffer.from('nope') });
  await expect(page.getByRole('alert')).toContainText('could not be read');
  await expect(page.locator('#body')).toHaveValue(/She opened the door/);
  expect(sent).toEqual([]);
});

test('the page fits a phone', async ({ page }) => {
  await staticHost(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Try a sample' }).click();
  await page.getByRole('button', { name: /Run line-by-line review/i }).click();
  await expect(page.locator('#line-row-4')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});
