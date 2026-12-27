import { expect, test } from '@playwright/test';
import { fixtureLogin } from './fixture-login';
import AxeBuilder from '@axe-core/playwright';

declare global {
  interface Window {
    trackerDisplayMonitor?: { created: number; active: number };
    trackerFullscreenMonitor?: { requests: number; locks: number; exits: number };
    settleTrackerFullscreen?: (outcome: 'resolve' | 'reject') => void;
  }
}

test('wizard → damage → Last Standing → recap', async ({ page, browser }) => {
  test.setTimeout(90_000);
  test.skip(process.env.E2E_LIVE_GAME_FLOW !== '1', 'Set E2E_LIVE_GAME_FLOW=1 for the state-changing live flow.');
  const identifier = process.env.E2E_USERNAME;
  const password = process.env.E2E_PASSWORD;
  test.skip(!identifier || !password, 'E2E credentials are required.');

  const checkDisplay = process.env.E2E_DISPLAY_LIFECYCLE === '1';
  if (checkDisplay) await page.addInitScript(() => {
    const monitor = { created: 0, active: 0 };
    window.trackerDisplayMonitor = monitor;
    const NativeResizeObserver = window.ResizeObserver;
    window.ResizeObserver = class extends NativeResizeObserver {
      private tracked = false;
      observe(target: Element, options?: ResizeObserverOptions) {
        // Identify the real table surface without changing production markup.
        if (!this.tracked && target.querySelector('button[aria-label^="Reduce life for"], button[aria-label^="Riduci punti vita di"]')) {
          this.tracked = true;
          monitor.created++;
          monitor.active++;
        }
        super.observe(target, options);
      }
      disconnect() {
        if (this.tracked) { monitor.active--; this.tracked = false; }
        super.disconnect();
      }
    };
  });

  await fixtureLogin(page);
  const groupLink = process.env.E2E_GROUP_ID ? page.locator('a[href="/table/' + process.env.E2E_GROUP_ID + '"]') : page.getByRole('button', { name: /Open|Apri/ });
  await groupLink.first().click();
  await page.getByRole('button', { name: /Play Game|Gioca/ }).click();
  const playerCount = Number(process.env.E2E_PLAYER_COUNT || 2);
  await page.getByRole('button', { name: String(playerCount), exact: true }).click();
  await page.getByRole('button', { name: /Step 4|Passaggio 4/ }).click();
  const wizardA11y = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  expect.soft(wizardA11y.violations.filter((entry) => ['serious', 'critical'].includes(entry.impact ?? ''))).toEqual([]);

  for (let seatIndex = 0; seatIndex < playerCount; seatIndex += 1) {
    await page.getByRole('button', { name: new RegExp(`^(Seat|Posto) ${seatIndex + 1}`) }).click();
    const select = page.getByTestId('live-player-select');
    const option = select.locator('option:not([disabled])').filter({ hasNotText: /Choose player|Scegli giocatore/ }).first();
    await select.selectOption((await option.getAttribute('value'))!);
    await page.getByTestId('live-deck-option').first().click();
  }

  await page.evaluate(() => localStorage.setItem('live-onboarding-v1', 'done'));
  await page.getByTestId('live-start').click();
  await expect(page.getByTestId('live-end')).toBeVisible({ timeout: 20_000 });
  for (const seat of await page.locator('[data-player-key]').all()) {
    const artRotation = await seat.getByTestId('live-commander-art').evaluate(element => getComputedStyle(element).transform);
    const canvasRotation = await seat.getByTestId('live-player-canvas').evaluate(element => getComputedStyle(element).transform);
    expect(artRotation).toBe(canvasRotation);
  }
  // Sync feedback belongs in the central toolbar, outside the players' cards.
  const syncIndicator = page.getByTestId('live-center-toolbar').getByTestId('live-sync-indicator');
  await expect(syncIndicator).toBeVisible();
  const toolbarBox = await page.getByTestId('live-center-toolbar').boundingBox();
  const syncBox = await syncIndicator.boundingBox();
  expect(toolbarBox).not.toBeNull();
  expect(syncBox).not.toBeNull();
  expect(syncBox!.x).toBeGreaterThanOrEqual(toolbarBox!.x);
  expect(syncBox!.y).toBeGreaterThanOrEqual(toolbarBox!.y);
  expect(syncBox!.x + syncBox!.width).toBeLessThanOrEqual(toolbarBox!.x + toolbarBox!.width);
  expect(syncBox!.y + syncBox!.height).toBeLessThanOrEqual(toolbarBox!.y + toolbarBox!.height);
  await test.info().attach('live-central-sync', { body: await page.screenshot(), contentType: 'image/png' });
  const arenaA11y = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  expect.soft(arenaA11y.violations.filter((entry) => ['serious', 'critical'].includes(entry.impact ?? ''))).toEqual([]);
  await page.screenshot({path:`artifacts/dev26/uiux-implementation/web-${test.info().project.name}-live.png`});
  const compactWindow=Math.min(page.viewportSize()!.width,page.viewportSize()!.height)<600;
  if(compactWindow){
    await page.getByRole('button',{name:'Tools',exact:true}).click();
  }else{
    await expect(page.getByRole('button',{name:'Tools',exact:true})).toHaveCount(0);
    for(const name of ['CardVision','Recent actions','Assign damage','Random player','Dice or coin','Random opponent','Portrait view'])await expect(page.getByRole('button',{name,exact:true})).toBeVisible();
    const boxes=await page.getByTestId('live-center-toolbar').locator(':scope > div > *').evaluateAll(nodes=>nodes.map(node=>{const box=node.getBoundingClientRect();return{x:box.x,y:box.y,width:box.width,height:box.height};}));
    expect(boxes).toHaveLength(12);
    const vertical=toolbarBox!.height>toolbarBox!.width;
    const centers=boxes.map(box=>vertical?box.y+box.height/2:box.x+box.width/2);
    const gaps=centers.slice(1).map((center,index)=>center-centers[index]);
    expect(Math.max(...gaps)-Math.min(...gaps)).toBeLessThan(1);
    for(const box of boxes){expect(box.width).toBeGreaterThanOrEqual(48);expect(box.height).toBeGreaterThanOrEqual(48);}
  }
  await page.getByRole('button', {name:'CardVision', exact:true}).click();
  await expect(page.getByRole('dialog',{name:'CardVision'})).toBeVisible();
  await expect(page.getByRole('textbox',{name:'Search for a card'})).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog',{name:'CardVision'})).toHaveCount(0);
  await expect(page.getByTestId('live-center-toolbar')).toBeVisible();
  if (compactWindow) await page.getByRole('button',{name:'Tools',exact:true}).click();
  await page.getByRole('button',{name:'Assign damage',exact:true}).click();
  await expect(page.getByRole('combobox',{name:'Damage source',exact:true})).toBeVisible();
  await expect(page.getByRole('combobox',{name:'Damage target',exact:true})).toBeVisible();
  const damageSource=page.getByRole('combobox',{name:'Damage source',exact:true});
  const damageTarget=page.getByRole('combobox',{name:'Damage target',exact:true});
  const oldSource=await damageSource.inputValue(),oldTarget=await damageTarget.inputValue();
  await damageSource.selectOption(oldTarget);
  await expect(damageSource).toHaveValue(oldTarget);
  await expect(damageTarget).toHaveValue(oldSource);
  await page.screenshot({path:`artifacts/dev26/uiux-implementation/web-${test.info().project.name}-damage.png`});
  const damageA11y = await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa']).analyze();
  expect.soft(damageA11y.violations.filter(item=>['serious','critical'].includes(item.impact ?? ''))).toEqual([]);
  await page.getByRole('button',{name:'Cancel',exact:true}).click();
  const journal = () => page.evaluate(({ groupId, userId }) => {
    const key = `phyrexian-arena:web-live-game:v2:${userId}:${groupId}`;
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw).journal : null;
  }, { groupId: process.env.E2E_GROUP_ID, userId: process.env.E2E_USER_ID });
  if (process.env.E2E_GROUP_ID) {
    await expect.poll(async () => (await journal())?.mutations.length).toBe(0);
    if (checkDisplay) await expect.poll(() => page.evaluate(() => window.trackerDisplayMonitor?.active)).toBe(1);
    const displayBefore = checkDisplay ? await page.evaluate(() => window.trackerDisplayMonitor!.created) : null;
    const before = (await journal()).record.state.players[0].life;
    await page.route('**/rest/v1/rpc/apply_live_game_mutation*', (route) => route.abort());
    await page.getByRole('button', { name: /Reduce life for|Riduci punti vita di/ }).first().click();
    await expect.poll(async () => (await journal())?.mutations.length).toBe(1);
    await expect.poll(async () => (await journal())?.record.state.players[0].life).toBe(before - 1);
    if (checkDisplay) {
      // Let the actual React commit and passive effects settle after the mutation.
      await page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
      expect(await page.evaluate(() => window.trackerDisplayMonitor)).toEqual({ created: displayBefore, active: 1 });
    }
    await page.reload();
    await expect(page.getByTestId('live-end')).toBeVisible();
    if (checkDisplay) await expect.poll(() => page.evaluate(() => window.trackerDisplayMonitor?.active)).toBe(1);
    await expect.poll(async () => (await journal())?.mutations.length).toBe(1);
    await page.unroute('**/rest/v1/rpc/apply_live_game_mutation*');
    // Automatic retry may complete as soon as the network route is restored.
    // A vanished retry button is valid only when the durable queue is already empty.
    await page.getByRole('button', { name: /Retry sync|Riprova sync/ }).click({timeout:5000}).catch(async error => {
      if ((await journal())?.mutations.length !== 0) throw error;
    });
    await expect.poll(async () => (await journal())?.mutations.length, { timeout: 20_000 }).toBe(0);
    expect((await journal()).serverRecord.state.players[0].life).toBe(before - 1);
    await page.route('**/rest/v1/rpc/apply_live_game_mutation*', (route) => route.fulfill({
      status: 401, contentType: 'application/json',
      body: JSON.stringify({ code: 'PGRST301', message: 'JWT expired', details: null, hint: null }),
    }));
    await page.getByRole('button', { name: /Reduce life for|Riduci punti vita di/ }).first().click();
    await expect(page.getByRole('button', { name: /Sign-in required|Accesso richiesto/ })).toBeVisible();
    expect((await journal()).mutations.length).toBe(1);
    expect((await journal()).record.state.players[0].life).toBe(before - 2);
    await page.unroute('**/rest/v1/rpc/apply_live_game_mutation*');
    await page.getByRole('button', { name: /Sign-in required|Accesso richiesto/ }).click();
    await expect.poll(async () => (await journal())?.mutations.length).toBe(0);
    const secondContext = await browser.newContext({ storageState: await page.context().storageState() });
    try {
      const secondPage = await secondContext.newPage();
      const diagnostics: unknown[] = [];
      for (const [index, clientPage] of [[0, page], [1, secondPage]] as const) {
        clientPage.on('response', async (response) => {
          if (!response.url().includes('/rpc/apply_live_game_mutation')) return;
          const result = await response.json().catch(() => null);
          diagnostics.push({ client: index, status: response.status(), applied: result?.applied, version: result?.record?.state?.version, life: result?.record?.state?.players?.[0]?.life });
        });
        clientPage.on('websocket', (socket) => socket.on('framereceived', ({ payload }) => {
          try {
            const message = JSON.parse(String(payload));
            diagnostics.push({ client: index, realtimeEvent: message.event, status: message.payload?.status, version: message.payload?.data?.record?.state?.version });
          } catch { /* Binary frames have no diagnostic state. */ }
        }));
      }
      await secondPage.goto(new URL(`/table/${process.env.E2E_GROUP_ID}/play`, page.url()).href);
      await expect(secondPage.getByTestId('live-end')).toBeVisible();
      await Promise.all([page, secondPage].map((clientPage) =>
        clientPage.getByRole('button', { name: /Reduce life for|Riduci punti vita di/ }).first().click()
      ));
      try { for (const clientPage of [page, secondPage]) {
        await expect.poll(() => clientPage.evaluate(({ groupId, userId }) => {
          const value = JSON.parse(localStorage.getItem(`phyrexian-arena:web-live-game:v2:${userId}:${groupId}`)!).journal;
          return { life: value.serverRecord.state.players[0].life, pending: value.mutations.length };
        }, { groupId: process.env.E2E_GROUP_ID, userId: process.env.E2E_USER_ID }), { timeout: 20_000 }).toEqual({ life: before - 4, pending: 0 });
      }
      } finally {
        console.log('Synthetic sync boundaries:', JSON.stringify(diagnostics));
        await test.info().attach('sync-boundaries', { body: JSON.stringify(diagnostics), contentType: 'application/json' });
      }
    } finally {
      await secondContext.close();
    }
    await page.evaluate(() => {
      const original = Storage.prototype.setItem;
      Storage.prototype.setItem = function (key, value) {
        if (key.startsWith('phyrexian-arena:web-live-game:v2:') && sessionStorage.getItem('qa-journal-quota') === '1') {
          throw new DOMException('Synthetic full storage', 'QuotaExceededError');
        }
        return original.call(this, key, value);
      };
      sessionStorage.setItem('qa-journal-quota','1');
    });
    await page.route('**/rest/v1/rpc/apply_live_game_mutation*', route => route.abort());
    await page.getByRole('button', { name: /Reduce life for|Riduci punti vita di/ }).first().click();
    await expect(page.getByTestId('live-journal-warning')).toContainText('Local saving unavailable');
    // The durable snapshot remains unchanged; the unsaved action is still in memory.
    expect((await journal()).record.state.players[0].life).toBe(before - 4);
    await page.evaluate(() => sessionStorage.setItem('qa-journal-quota','0'));
    await page.unroute('**/rest/v1/rpc/apply_live_game_mutation*');
    await page.getByRole('button', { name: /Local saving unavailable/ }).click();
    await expect(page.getByTestId('live-journal-warning')).toHaveCount(0);
    await expect.poll(async () => (await journal())?.serverRecord.state.players[0].life).toBe(before - 5);
  }
  await page.evaluate(() => {
    const scope = window as unknown as {
      __qaMutationStarted?: Promise<void>;
      __qaMutationResponseStatus?: number;
      __qaReleaseMutationResponse?: () => void;
      __qaRestoreFetch?: () => void;
    };
    let release!: () => void;
    let notify!: () => void;
    const releaseResponse = new Promise<void>(resolve => { release = resolve; });
    scope.__qaMutationStarted = new Promise<void>(resolve => { notify = resolve; });
    scope.__qaReleaseMutationResponse = release;
    const originalFetch = window.fetch.bind(window);
    scope.__qaRestoreFetch = () => { window.fetch = originalFetch; };
    window.fetch = async (input, init) => {
      const url = typeof input === 'string' ? input : input instanceof Request ? input.url : String(input);
      const response = await originalFetch(input, init);
      if (url.includes('/rest/v1/rpc/apply_live_game_mutation')
        && sessionStorage.getItem('qa-delay-mutation-ack') === '1') {
        sessionStorage.setItem('qa-delay-mutation-ack', '0');
        scope.__qaMutationResponseStatus = response.status;
        notify();
        if (response.ok) await releaseResponse;
      }
      return response;
    };
    sessionStorage.setItem('qa-delay-mutation-ack', '1');
  });
  let lostFinalizationResponse = false;
  let allowFinalizationResponses = false;
  try {
    await page.getByRole('button', { name: /Reduce life for|Riduci punti vita di/ }).first().click();
    await page.evaluate(() => (window as unknown as { __qaMutationStarted: Promise<void> }).__qaMutationStarted);
    expect(await page.evaluate(() => (window as unknown as { __qaMutationResponseStatus?: number }).__qaMutationResponseStatus)).toBe(200);
    await page.getByTestId('live-end').focus();
    await page.keyboard.press('Enter');
    const endDialog = page.getByRole('dialog');
    await expect(endDialog).toBeVisible();
    await endDialog.getByRole('button', { name: /^Close$|^Chiudi$/ }).click();
    await expect(page.getByTestId('live-end')).toBeFocused();
    await page.keyboard.press('Enter');
    await page.getByTestId('live-winner').first().click();
    await page.getByTestId('live-win-last_standing').click();
    if (process.env.E2E_GROUP_ID) {
      await page.route('**/rest/v1/rpc/finalize_live_game*', async (route) => {
        // Keep retries unacknowledged in the old document. Releasing just the
        // first lost response races an automatic successful retry with reload.
        if (lostFinalizationResponse) return allowFinalizationResponses ? route.continue() : route.abort();
        const response = await route.fetch();
        expect(response.ok()).toBe(true);
        lostFinalizationResponse = true;
        await route.abort();
      });
    }
    await page.getByTestId('live-save').click();
    await expect.poll(async () => (await journal())?.pendingFinalization).not.toBeNull();
  }
  finally {
    await page.evaluate(() => {
      const scope = window as unknown as { __qaReleaseMutationResponse?: () => void; __qaRestoreFetch?: () => void };
      scope.__qaReleaseMutationResponse?.();
      scope.__qaRestoreFetch?.();
    });
  }
  if (process.env.E2E_GROUP_ID) {
    await expect.poll(() => lostFinalizationResponse).toBe(true);
    await expect.poll(async () => (await journal())?.pendingFinalization != null).toBe(true);
    const navigation = page.waitForEvent('framenavigated', { predicate: frame => frame === page.mainFrame() })
      .then(() => { allowFinalizationResponses = true; });
    await Promise.all([navigation, page.reload()]);
  }
  await expect(page.getByText(/Game saved|Partita salvata/).first()).toBeVisible({ timeout: 20_000 });
  if (process.env.E2E_GROUP_ID) await page.unroute('**/rest/v1/rpc/finalize_live_game*');
  await expect(page.getByRole('button', { name: /Share|Condividi/ })).toBeVisible();
  if (checkDisplay) await expect.poll(() => page.evaluate(() => window.trackerDisplayMonitor?.active)).toBe(0);
  await page.getByRole('button', { name: /Rematch · same decks|Rivincita · stessi mazzi/ }).click();
  await expect(page.getByText('Use the same decks?', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(page.getByText('Use the same decks?', { exact: true })).toHaveCount(0);
  await expect(page.getByText(/Game saved|Partita salvata/).first()).toBeVisible();
  await page.getByRole('button', { name: /Rematch · change decks|Rivincita · cambia mazzi/ }).click();
  await page.getByRole('button', { name: /Step 4|Passaggio 4/ }).click();
  await expect(page.getByRole('button', { name: /^(Seat|Posto) 1/ })).toBeVisible();
  await expect(page.getByTestId('live-start')).toBeEnabled();
});

for (const { outcome, resume } of [
  { outcome: 'resolve', resume: false }, { outcome: 'reject', resume: false },
  { outcome: 'resolve', resume: true },
] as const) {
  test(`tracker display fullscreen ${outcome} after pause respects ${resume ? 'new owner' : 'unmount'}`, async ({ page }) => {
    test.skip(!process.env.E2E_ACCESS_TOKEN, 'Requires disposable Dev authentication.');
    const groupId = process.env.E2E_GROUP_ID!;
    let gameId: string | null = null;
    await page.addInitScript(() => {
      const monitor = { requests: 0, locks: 0, exits: 0 };
      window.trackerFullscreenMonitor = monitor;
      let fullscreen: Element | null = null;
      Object.defineProperty(document, 'fullscreenEnabled', { configurable: true, get: () => true });
      Object.defineProperty(document, 'fullscreenElement', { configurable: true, get: () => fullscreen });
      Object.defineProperty(Element.prototype, 'requestFullscreen', { configurable: true, value: () => {
        monitor.requests++;
        return new Promise<void>((resolve, reject) => {
          window.settleTrackerFullscreen = (result) => {
            if (result === 'reject') reject(new Error('Synthetic fullscreen rejection'));
            else { fullscreen = document.documentElement; resolve(); }
          };
        });
      } });
      Object.defineProperty(document, 'exitFullscreen', { configurable: true, value: async () => {
        monitor.exits++; fullscreen = null;
      } });
      Object.defineProperty(screen.orientation, 'lock', { configurable: true, value: async () => { monitor.locks++; } });
      Object.defineProperty(screen.orientation, 'unlock', { configurable: true, value: () => {} });
    });
    try {
      await fixtureLogin(page);
      await page.goto(`/table/${groupId}/play`);
      await page.getByRole('button', { name: '2', exact: true }).click();
      await page.getByRole('button', { name: /Step 4|Passaggio 4/ }).click();
      for (let seat = 1; seat <= 2; seat++) {
        await page.getByRole('button', { name: new RegExp(`^(Seat|Posto) ${seat}`) }).click();
        const select = page.getByTestId('live-player-select');
        const option = select.locator('option:not([disabled])').filter({ hasNotText: /Choose player|Scegli giocatore/ }).first();
        await select.selectOption((await option.getAttribute('value'))!);
        await page.getByTestId('live-deck-option').first().click();
      }
      await page.evaluate(() => localStorage.setItem('live-onboarding-v1', 'done'));
      await page.getByTestId('live-start').click();
      await expect(page.getByTestId('live-end')).toBeVisible();
      const journal = () => page.evaluate(({ group, user }) => {
        const raw = localStorage.getItem(`phyrexian-arena:web-live-game:v2:${user}:${group}`);
        return raw ? JSON.parse(raw).journal : null;
      }, { group: groupId, user: process.env.E2E_USER_ID });
      await expect.poll(async () => (await journal())?.needsCreate).toBe(false);
      gameId = (await journal()).record.id;
      await expect.poll(() => page.evaluate(() => window.trackerFullscreenMonitor?.requests)).toBe(1);
      await page.getByRole('button', { name: 'Back', exact: true }).click();
      await page.getByRole('button', { name: /^Return to Playgroup and keep game|^Torna al Playgroup e conserva/ }).click();
      await expect(page).toHaveURL(new RegExp(`/table/${groupId}$`));
      if (resume) {
        await page.getByRole('button', { name: /Live game in progress|Partita live in corso/ }).click();
        await expect(page.getByTestId('live-end')).toBeVisible();
      }
      const before = await page.evaluate(() => window.trackerFullscreenMonitor!.locks);
      await page.evaluate((result) => window.settleTrackerFullscreen!(result), outcome);
      await page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
      expect(await page.evaluate(() => window.trackerFullscreenMonitor!.locks)).toBe(before);
      expect(await page.evaluate(() => document.fullscreenElement === null)).toBe(!resume);
      await expect(page.getByText('The browser did not allow fullscreen. Try again from the tracker button.', { exact: true })).toHaveCount(0);
      if (resume) {
        await page.getByRole('button', { name: 'Back', exact: true }).click();
        await page.getByRole('button', { name: /^Return to Playgroup and keep game|^Torna al Playgroup e conserva/ }).click();
        await expect(page).toHaveURL(new RegExp(`/table/${groupId}$`));
        expect(await page.evaluate(() => document.fullscreenElement === null)).toBe(true);
      }
    } finally {
      if (gameId) {
        // Only the disposable fixture game; use its actual authenticated policy.
        const response = await page.request.patch(`${process.env.SUPABASE_URL}/rest/v1/live_games?id=eq.${gameId}&group_id=eq.${groupId}`, {
          headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, Authorization: `Bearer ${process.env.E2E_ACCESS_TOKEN}` },
          data: { status: 'cancelled', ended_at: new Date().toISOString() },
        });
        expect(response.ok()).toBe(true);
      }
    }
  });
}
