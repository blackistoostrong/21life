import { expect, test } from '@playwright/test';

test('table counter hold, cancelled hold and fresh tap stay independent', async ({ page }) => {
  await page.goto('/counter');
  await page.getByRole('button', { name: 'Start game' }).click();
  const seat = page.locator('section').first();
  const total = seat.locator('.font-black.leading-none');
  const plus = seat.getByRole('button').nth(1);
  await expect(total).toHaveText('40');
  const box = await plus.boundingBox();
  if (!box) throw new Error('Life control missing');
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await expect(total).toHaveText('50');
  await page.mouse.up();
  await expect(total).toHaveText('50');
  await plus.click();
  await expect(total).toHaveText('51');
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(1, 1);
  await page.waitForTimeout(600);
  await page.mouse.up();
  await expect(total).toHaveText('51');
  await plus.click();
  await expect(total).toHaveText('52');
});

test('visible table art loads eagerly and life stays legible on a bright image', async ({ page }, testInfo) => {
  await page.route('**/api/public-commanders?**', route => route.fulfill({ json: {
    data: [{ id: 'qa-art', name: 'QA Bright Commander', imageUrl: 'https://artwork.test/bright.svg' }],
  } }));
  await page.route('https://artwork.test/bright.svg', route => route.fulfill({
    contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600"><path fill="white" d="M0 0h800v600H0z"/></svg>',
  }));
  await page.goto('/counter');
  await page.getByRole('textbox', { name: 'Commander for player 1', exact: true }).fill('QA Bright');
  await page.getByRole('button', { name: 'QA Bright Commander' }).click();
  await page.getByRole('button', { name: 'Start game' }).click();
  const art = page.locator('section').first().getByRole('img', { name: 'QA Bright Commander' });
  await expect(art).toHaveAttribute('loading', 'eager');
  await expect(art).toHaveAttribute('fetchpriority', 'high');
  await expect.poll(() => art.evaluate(node => (node as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  const total = page.locator('section').first().locator('.font-black.leading-none');
  const backing = await total.evaluate(node => {
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 1;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas color verification unavailable');
    context.fillStyle = getComputedStyle(node).backgroundColor;
    context.fillRect(0, 0, 1, 1);
    return Array.from(context.getImageData(0, 0, 1, 1).data);
  });
  expect(backing).toEqual([0, 0, 0, 204]);
  await page.screenshot({ path: `artifacts/dev26/artwork-table/web-${testInfo.project.name}-bright-table.png` });
});
