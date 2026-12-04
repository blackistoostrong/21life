import {expect, test} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {openProfileRefreshFixture} from './profile-refresh-fixture';

test('profile UX refinement keeps filters aligned and deck actions outside card layout', async ({page},info) => {
  test.skip(process.env.E2E_ANALYTICS_FLOW !== '1','Requires disposable Dev authentication.');
  await page.emulateMedia({reducedMotion:'reduce'});
  const fixture=await openProfileRefreshFixture(page,'single',31);
  const decks=fixture.decks.map((deck,index)=>({...deck,name:`QA · Meren ${index+1}`,commander:'Meren of Clan Nel Toth',commander_image:null,commander_options:[],color_identity:['B','G']}));
  await page.route('**/rest/v1/rpc/get_profile_catalog_page_v2',route=>route.fulfill({json:{schemaVersion:2,scope:'personal',userId:process.env.E2E_USER_ID,revision:'c'.repeat(32),total:31,next:null,decks}}));
  await page.reload();
  await expect(page.getByRole('heading',{name:'QA · Meren 1',exact:true})).toBeVisible();
  const account=page.locator('[data-web-card]').filter({has:page.getByRole('button',{name:'Nickname',exact:true})});
  await expect(account.locator('svg.lucide-user')).toHaveCount(1); // Nickname action only; no fixed avatar.
  await page.screenshot({path:`artifacts/dev26/profile-ux-fixes/profile-${info.project.name}-top.png`});
  const filters=page.locator('.profile-deck-filters');
  await filters.scrollIntoViewIfNeeded();
  const colors=filters.getByRole('group',{name:'Filter by colors'});
  for(const name of ['White','Blue','Black','Red','Green','Colorless']){
    const control=colors.getByRole('button',{name,exact:true});
    await expect(control.locator('img')).toBeVisible();
    await expect(control).not.toHaveText(/^[WUBRGC]$/);
  }
  await filters.screenshot({path:`artifacts/dev26/profile-ux-fixes/profile-${info.project.name}-filters.png`});
  const search=filters.getByRole('textbox',{name:'Search decks'});
  const searchBox=await search.boundingBox();const iconBox=await filters.locator('.profile-filter-search svg').boundingBox();
  expect(Math.abs(searchBox!.y+searchBox!.height/2-iconBox!.y-iconBox!.height/2)).toBeLessThan(2);
  await colors.getByRole('button',{name:'White',exact:true}).click();
  await expect(colors.getByRole('button',{name:'White',exact:true})).toHaveAttribute('aria-pressed','true');
  await expect(page.getByRole('heading',{name:'QA · Meren 1',exact:true})).toHaveCount(0);
  await filters.getByRole('button',{name:'Reset filters',exact:true}).click();
  await expect(page.getByRole('heading',{name:'QA · Meren 1',exact:true})).toBeVisible();
  const card=page.locator('[data-web-card]').filter({has:page.getByRole('heading',{name:'QA · Meren 1',exact:true})});
  const trigger=card.getByRole('button',{name:'Actions for QA · Meren 1',exact:true});
  await trigger.scrollIntoViewIfNeeded();
  const before=await card.boundingBox();
  await trigger.focus();await page.keyboard.press('Enter');
  const menu=page.getByRole('menu');await expect(menu).toBeVisible();
  await expect(menu.getByRole('menuitem')).toHaveCount(5);
  const after=await card.boundingBox();expect(after!.height).toBeCloseTo(before!.height,0);
  const bounds=await menu.boundingBox(), viewport=page.viewportSize()!;
  expect(bounds!.x).toBeGreaterThanOrEqual(8);expect(bounds!.x+bounds!.width).toBeLessThanOrEqual(viewport.width-8);
  expect(bounds!.y).toBeGreaterThanOrEqual(8);expect(bounds!.y+bounds!.height).toBeLessThanOrEqual(viewport.height-8);
  await page.screenshot({path:`artifacts/dev26/profile-ux-fixes/profile-${info.project.name}-menu.png`});
  const a11y=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa']).analyze();
  expect(a11y.violations.filter(item=>['critical','serious'].includes(item.impact??''))).toEqual([]);
  await page.keyboard.press('Escape');await expect(menu).toHaveCount(0);await expect(trigger).toBeFocused();
  await trigger.click();await menu.getByRole('menuitem',{name:'Link list',exact:true}).click();
  await expect(page.getByText('Link external list',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Cancel',exact:true}).click();
  await trigger.click();await page.getByRole('heading',{name:'Deck Arsenal',exact:true}).click();await expect(menu).toHaveCount(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
