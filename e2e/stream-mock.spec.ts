import { test, expect } from '@playwright/test';

/**
 * Mock SSE analyze stream so CI does not require a live model response shape test.
 */
test('mocked stream review shows table row from complete event', async ({ page }) => {
  await page.route('**/api/analyze/stream', async (route) => {
    if (route.request().method() !== 'POST') {
      await route.continue();
      return;
    }
    const sse =
      'data: {"type":"start","totalChunks":1}\n\n' +
      'data: {"type":"progress","chunk":1,"total":1}\n\n' +
      'data: {"type":"complete","summary":"Mock review","lines":[{"line":1,"original":"She left.","status":"issue","notes":"Mock flag for e2e.","suggested":null}],"mode":"heuristic","chunkCount":1}\n\n';
    await route.fulfill({
      status: 200,
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache',
      },
      body: sse,
    });
  });

  await page.goto('/');
  await page.locator('#body').fill('She left.');
  await page.getByRole('button', { name: /Run line-by-line review/i }).click();
  await expect(page.getByText('Mock flag for e2e.')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText('Mock review')).toBeVisible();
});
