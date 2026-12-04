import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { fixtureLogin } from './fixture-login';
import { arenaReportFixture } from '../fixtures/arena-analytics';

test.beforeEach(() => test.skip(!process.env.E2E_GROUP_ID, 'Requires disposable Dev fixtures.'));

test('approved UI/UX habitual entry has no persistent help and keeps registered invitations', async ({page}, info) => {
  // Rich report presentation uses a controlled fixture; authentication and membership remain real Dev fixtures.
  await page.route('**/rest/v1/rpc/get_arena_analytics_bundle_v2', route => {
    const args = route.request().postDataJSON();
    const report = arenaReportFixture();
    report.groupId = args.p_group_id;
    report.filters = {since:args.p_since ?? null,until:args.p_until ?? null,bracket:args.p_bracket ?? null};
    return route.fulfill({status:200,json:report});
  });
  await fixtureLogin(page);
  await expect(page.getByText('21Life', {exact:true}).first()).toBeVisible();
  await expect(page.getByRole('link', {name:'IMP synthetic playgroup',exact:true})).toBeVisible();
  const homeAccessibility = await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa']).analyze();
  expect(homeAccessibility.violations.filter(item=>['critical','serious'].includes(item.impact ?? ''))).toEqual([]);
  await page.screenshot({path:`artifacts/dev26/home-notes-logout/web-${info.project.name}-home.png`,fullPage:true});
  await page.getByRole('link', {name:'IMP synthetic playgroup',exact:true}).click();
  await expect(page.getByRole('button', {name:'Play Game',exact:true})).toBeVisible();
  await expect(page.getByRole('button', {name:'Record Match',exact:true})).toBeVisible();
  await expect(page.getByRole('button', {name:'Help',exact:true})).toHaveCount(0);
  await expect(page.getByRole('heading', {name:'Prepare your first table'})).toHaveCount(0);
  await page.getByRole('tab', {name:'Players',exact:true}).click();
  await expect(page.getByRole('tab', {name:'Players',exact:true})).toHaveAttribute('data-state','active');
  await page.screenshot({path:`artifacts/dev26/home-notes-logout/web-${info.project.name}-players.png`,fullPage:true});
  const calculation = page.getByRole('button', {name:'How this is calculated',exact:true});
  if (info.project.name === 'mobile') await calculation.tap();
  else { await calculation.focus(); await page.keyboard.press('Enter'); }
  await expect(page.getByText('Win rate = wins / games with a winner;', {exact:false})).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByText('Win rate = wins / games with a winner;', {exact:false})).toHaveCount(0);
  if (info.project.name === 'desktop') {
    await calculation.hover();
    await expect(page.getByText('Win rate = wins / games with a winner;', {exact:false})).toBeVisible();
    await page.mouse.move(0,0);
    await expect(page.getByText('Win rate = wins / games with a winner;', {exact:false})).toHaveCount(0);
  }
  const accessibility = await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa']).analyze();
  expect(accessibility.violations.filter(item=>['critical','serious'].includes(item.impact ?? ''))).toEqual([]);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test('approved UI/UX first access offers create and join without a compulsory tutorial', async ({page}, info) => {
  // Only the list read is made empty. The account and all writes remain real.
  await page.route('**/rest/v1/group_members*', async route => {
    const url = new URL(route.request().url());
    if(route.request().method() === 'GET' && url.searchParams.get('select') === 'group_id') await route.fulfill({json:[]});
    else await route.continue();
  });
  await fixtureLogin(page);
  await expect(page.getByRole('heading', {name:'Your group, your games'})).toBeVisible();
  await expect(page.getByRole('button', {name:'Create Playgroup',exact:true})).toBeVisible();
  await expect(page.getByRole('button', {name:'Join Playgroup',exact:true})).toBeVisible();
  await page.screenshot({path:`artifacts/dev26/home-notes-logout/web-${info.project.name}-welcome.png`,fullPage:true});
  await page.getByRole('button', {name:'Explore on my own',exact:true}).click();
  await expect(page.getByRole('button', {name:'Help',exact:true})).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('heading', {name:'Your group, your games'})).toHaveCount(0);
  await expect(page.getByRole('button', {name:'Help',exact:true})).toHaveCount(0);
  await page.getByRole('button', {name:'Join Playgroup',exact:true}).click();
  await expect(page.getByRole('dialog')).toBeVisible();
});
