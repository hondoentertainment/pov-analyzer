import { test, expect } from '@playwright/test';

test('loads shell and shows POV Analyzer heading', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /POV Analyzer/i })).toBeVisible();
});

test('health API returns JSON', async ({ request }) => {
  const res = await request.get('/api/health');
  expect(res.ok()).toBeTruthy();
  expect(res.headers()['x-request-id']).toBeTruthy();
  const j = await res.json();
  expect(j.ok).toBe(true);
  expect(typeof j.version).toBe('string');
  expect(j.version.length).toBeGreaterThan(0);
  expect(j.ollama).toBeDefined();
});
