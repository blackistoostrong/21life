import { expect, test } from '@playwright/test';
import { fixtureLogin } from './fixture-login';

test('admin header keeps the same mounted controls through management pages and content failures', async ({ page }) => {
  test.skip(process.env.E2E_ANALYTICS_FLOW !== '1', 'Requires disposable authentication.');
  await page.route('**/rest/v1/rpc/is_admin', route => route.fulfill({ status: 200, json: true }));
  // Content failures must not remove global navigation or the account controls.
  await page.route('**/api/admin/**', route => route.fulfill({ status: 503, json: { error: 'Synthetic content failure' } }));
  await fixtureLogin(page);
  const header = page.locator('[data-portal-header]');
  await expect(header.getByRole('navigation', { name: 'Administration' })).toBeVisible();
  const mounted = await header.elementHandle();
  const navigation = header.getByRole('navigation', { name: 'Administration' });
  const initial = await navigation.locator('a').evaluateAll(links => links.map(link => ({
    href: link.getAttribute('href'), x: link.getBoundingClientRect().x, y: link.getBoundingClientRect().y,
  })));
  for (const [label, pathname] of [
    ['Users and decks', '/profile'], ['User reports', '/admin/users'],
    ['Monitoring', '/admin/operations'], ['Access logs', '/admin/access-logs'], ['Playgroups', '/dashboard'],
  ]) {
    await navigation.getByRole('link', { name: label, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`${pathname}$`));
    expect(await mounted!.evaluate(element => element.isConnected)).toBe(true);
    await expect(navigation.getByRole('link', { name: label, exact: true })).toHaveAttribute('aria-current', 'page');
    await expect(header.getByRole('link', { name: 'Profile', exact: true })).toBeVisible();
    await expect(header.getByRole('button', { name: 'Exit', exact: true })).toBeVisible();
    const current = await navigation.locator('a').evaluateAll(links => links.map(link => {
      const bounds = link.getBoundingClientRect();
      return { href: link.getAttribute('href'), x: bounds.x, y: bounds.y, height: bounds.height, right: bounds.right };
    }));
    expect(current.map(link => link.href)).toEqual(initial.map(link => link.href));
    for (let index = 0; index < current.length; index += 1) {
      expect(Math.abs(current[index].x - initial[index].x)).toBeLessThan(1);
      expect(Math.abs(current[index].y - initial[index].y)).toBeLessThan(1);
      expect(current[index].height).toBeGreaterThanOrEqual(44);
      expect(current[index].right).toBeLessThanOrEqual(page.viewportSize()!.width);
    }
  }
});

test('profile loading keeps home and account navigation usable without remounting the header', async ({ page }) => {
  test.skip(process.env.E2E_ANALYTICS_FLOW !== '1', 'Requires disposable authentication.');
  let release!: () => void;
  await page.route('**/rest/v1/rpc/is_admin', route => route.fulfill({ status: 200, json: false }));
  await page.route('**/rest/v1/rpc/get_profile_catalog_page_v2', async route => {
    await new Promise<void>(resolve => { release = resolve; });
    await route.fulfill({ status: 503, json: { error: 'Synthetic delayed catalog' } }).catch(() => { /* Navigation aborts the old request. */ });
  });
  await fixtureLogin(page);
  const header = page.locator('[data-portal-header]');
  await expect(header).toBeVisible();
  const mounted = await header.elementHandle();
  try {
    await header.getByRole('link', { name: 'Profile', exact: true }).click();
    await expect(page).toHaveURL(/\/profile$/);
    await expect(page.getByRole('status', { name: 'Loading profile...' })).toBeVisible();
    await expect.poll(() => typeof release).toBe('function');
    expect(await mounted!.evaluate(element => element.isConnected)).toBe(true);
    await header.getByRole('link', { name: 'Back to home', exact: true }).click();
    await expect(page).toHaveURL(/\/dashboard$/);
    expect(await mounted!.evaluate(element => element.isConnected)).toBe(true);
  } finally { release?.(); }
});
