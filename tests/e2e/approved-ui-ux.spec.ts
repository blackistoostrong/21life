import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { fixtureLogin } from './fixture-login';

test.beforeEach(() => test.skip(!process.env.E2E_GROUP_ID, 'Requires disposable Dev fixtures.'));

test('approved UI/UX habitual entry, contextual help and registered invitations', async ({page}, info) => {
  await fixtureLogin(page);
  await expect(page.getByText('21Life', {exact:true}).first()).toBeVisible();
  await expect(page.getByRole('link', {name:'IMP synthetic playgroup',exact:true})).toBeVisible();
  await page.screenshot({path:`artifacts/dev26/uiux-implementation/web-${info.project.name}-home.png`,fullPage:true});
  await page.getByRole('link', {name:'IMP synthetic playgroup',exact:true}).click();
  await expect(page.getByRole('button', {name:'Play live',exact:true})).toBeVisible();
  await expect(page.getByRole('button', {name:'Record result',exact:true})).toBeVisible();
  await page.getByRole('button', {name:'Help',exact:true}).click();
  await expect(page.getByRole('heading', {name:'Prepare your first table'})).toBeVisible();
  await page.getByRole('button', {name:'Explore on my own',exact:true}).click();
  await expect(page.getByRole('heading', {name:'Prepare your first table'})).toHaveCount(0);
  await page.getByRole('button', {name:'Help',exact:true}).click();
  await page.getByRole('button', {name:'Invite and manage players',exact:true}).click();
  await expect(page.getByRole('tab', {name:'Players',exact:true})).toHaveAttribute('data-state','active');
  await page.screenshot({path:`artifacts/dev26/uiux-implementation/web-${info.project.name}-players.png`,fullPage:true});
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
  await page.screenshot({path:`artifacts/dev26/uiux-implementation/web-${info.project.name}-welcome.png`,fullPage:true});
  await page.getByRole('button', {name:'Explore on my own',exact:true}).click();
  await page.getByRole('button', {name:'Help',exact:true}).click();
  await expect(page.getByRole('heading', {name:'Your group, your games'})).toBeVisible();
  await page.getByRole('button', {name:'Join Playgroup',exact:true}).click();
  await expect(page.getByRole('dialog')).toBeVisible();
});
