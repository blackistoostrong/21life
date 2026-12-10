import {test, expect, type Page} from '@playwright/test';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

declare global {interface Window {activeGameHarness: {
  render: (props?: {actor?: string; group?: string; visible?: boolean; dashboard?: boolean}) => void;
  seedLocal: (pending?: boolean) => void; clearLocal: () => {ok: boolean};
  remote: (id: string | null) => void; hold: (value: boolean) => void; release: () => void;
  end: () => void; terminal: (status?: string, index?: number, id?: string) => void;
  status: (value: string, index?: number) => void;
  stats: () => {reads: number; pending: number; channels: number; totalChannels: number}; unmount: () => void;
}}}
let bundle: string;
test.beforeAll(async () => {
  const runtime = createRequire(resolve('package.json'));
  const toolchain = createRequire(resolve('node_modules/vitest/package.json'));
  const {build} = await import(pathToFileURL(toolchain.resolve('vite')).href) as {build: typeof import('vitest/node').Vite.build};
  const ports = resolve('tests/fixtures/web-active-game-ports.ts').replaceAll('\\', '/');
  const modules: Record<string, string> = {
    '@/lib/supabase': `export {supabase} from ${JSON.stringify(ports)};`,
    '@/lib/live-game-service': `export {fetchActiveLiveGame} from ${JSON.stringify(ports)};`,
    'next/navigation': 'export const useRouter=()=>({push:()=>{}});',
    '@/components/language-provider': 'export const useLanguage=()=>({copy:value=>typeof value==="string"?value:value.en});',
  };
  const result = await build({configFile: false, root: resolve('.'), logLevel: 'error',
    define: {'process.env.NODE_ENV': JSON.stringify('development')},
    resolve: {alias: [...Object.keys(modules).map(key => ({find: new RegExp(`^${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`), replacement: '\0active-game:' + key})),
      {find: /^react$/, replacement: runtime.resolve('react')}, {find: /^react-dom\/client$/, replacement: runtime.resolve('react-dom/client')},
      {find: /^react-dom$/, replacement: runtime.resolve('react-dom')}, {find: '@', replacement: resolve('.')}]},
    plugins: [{name: 'active-game-boundaries', enforce: 'pre', resolveId: id => id.startsWith('\0active-game:') ? id : undefined,
      load: id => modules[id.replace('\0active-game:', '')]}],
    build: {write: false, minify: false, lib: {entry: resolve('tests/fixtures/web-active-game.tsx'), name: 'ActiveGame', formats: ['iife']}},
  });
  const outputs = Array.isArray(result) ? result : [result];
  if (outputs.length !== 1 || !('output' in outputs[0])) throw Error('Unexpected active-game fixture bundle');
  bundle = outputs[0].output.filter(item => item.type === 'chunk').map(item => item.code).join('\n');
});
async function open(page: Page) {
  await page.route('**/__active_game', route => route.fulfill({contentType: 'text/html', body: '<div id="root"></div><script src="/__active_game.js"></script>'}));
  await page.route('**/__active_game.js', route => route.fulfill({contentType: 'text/javascript', body: bundle}));
  await page.goto('/__active_game'); await page.evaluate(() => window.activeGameHarness.render());
  await expect(page.getByTestId('active-game')).toHaveText('alice:g1:Resume game-a');
}

test('completed and cancelled games stop offering Resume while home stays open', async ({page}) => {
  await open(page);
  await expect.poll(() => page.evaluate(() => window.activeGameHarness.stats().channels)).toBe(1);
  await page.evaluate(() => window.activeGameHarness.end());
  await expect(page.getByTestId('active-game')).toHaveText('alice:g1:Play');
  await expect.poll(() => page.evaluate(() => window.activeGameHarness.stats().channels)).toBe(0);
  await page.evaluate(() => {window.activeGameHarness.remote('game-b'); window.dispatchEvent(new Event('focus'));});
  await expect(page.getByTestId('active-game')).toHaveText('alice:g1:Resume game-b');
  await page.evaluate(() => window.activeGameHarness.terminal('cancelled', undefined, 'game-b'));
  await expect(page.getByTestId('active-game')).toHaveText('alice:g1:Play');
});
test('a late active read cannot resurrect a completed game', async ({page}) => {
  await open(page);
  await expect.poll(() => page.evaluate(() => window.activeGameHarness.stats().channels)).toBe(1);
  await page.evaluate(() => {window.activeGameHarness.hold(true); window.dispatchEvent(new Event('focus'));});
  await expect.poll(() => page.evaluate(() => window.activeGameHarness.stats().pending)).toBe(1);
  await page.evaluate(() => {window.activeGameHarness.end(); window.activeGameHarness.release();});
  await expect(page.getByTestId('active-game')).toHaveText('alice:g1:Play');
  await expect.poll(() => page.evaluate(() => window.activeGameHarness.stats().pending)).toBe(0);
  const reads = await page.evaluate(() => window.activeGameHarness.stats().reads);
  await page.evaluate(() => window.activeGameHarness.status('SUBSCRIBED', 0));
  expect((await page.evaluate(() => window.activeGameHarness.stats())).reads).toBe(reads);
});
test('returning to dashboard drops a cleared local resume without reopening the tracker', async ({page}) => {
  await open(page);
  await page.evaluate(() => {window.activeGameHarness.remote(null); window.activeGameHarness.hold(true);
    window.activeGameHarness.seedLocal(); window.activeGameHarness.render({dashboard: true});});
  await expect(page.getByRole('button', {name: 'Resume game', exact: true})).toBeVisible();
  await page.evaluate(() => {window.activeGameHarness.render({dashboard: true, visible: false});
    window.activeGameHarness.clearLocal(); window.activeGameHarness.render({dashboard: true});});
  await expect(page.getByRole('button', {name: 'Resume game', exact: true})).toHaveCount(0);
  await page.evaluate(() => window.activeGameHarness.unmount());
});
test('pending offline finalization stays recoverable when returning to dashboard', async ({page}) => {
  await open(page);
  await page.evaluate(() => {window.activeGameHarness.remote(null); window.activeGameHarness.seedLocal(true);
    window.activeGameHarness.render({dashboard: true});});
  await expect(page.getByRole('button', {name: 'Recover pending save', exact: true})).toBeVisible();
  await page.evaluate(() => {window.activeGameHarness.render({dashboard: true, visible: false});
    window.activeGameHarness.render({dashboard: true});});
  await expect(page.getByRole('button', {name: 'Recover pending save', exact: true})).toBeVisible();
  await page.evaluate(() => window.activeGameHarness.unmount());
});
test('returning to a preserved home masks old Resume before the fresh read completes', async ({page}) => {
  await open(page);
  const identity = await page.getByTestId('active-game').getAttribute('data-owner');
  const immediate = await page.evaluate(() => {
    window.activeGameHarness.render({visible: false}); window.activeGameHarness.remote(null); window.activeGameHarness.hold(true);
    window.activeGameHarness.render(); return document.querySelector('[data-testid="active-game"]')!.textContent;
  });
  expect(immediate).toBe('alice:g1:Play');
  await expect(page.getByTestId('active-game')).toHaveAttribute('data-owner', identity!);
  await page.evaluate(() => window.activeGameHarness.release());
  await expect(page.getByTestId('active-game')).toHaveText('alice:g1:Play');
});
test('subscription acknowledgement rechecks a game that ended before the channel joined', async ({page}) => {
  await open(page);
  await expect.poll(() => page.evaluate(() => window.activeGameHarness.stats().channels)).toBe(1);
  await page.evaluate(() => {window.activeGameHarness.remote(null); window.activeGameHarness.status('SUBSCRIBED');});
  await expect(page.getByTestId('active-game')).toHaveText('alice:g1:Play');
});
test('old channels cannot clear another account or game and are released on unmount', async ({page}) => {
  await open(page);
  await expect.poll(() => page.evaluate(() => window.activeGameHarness.stats().channels)).toBe(1);
  await page.evaluate(() => {window.activeGameHarness.remote('game-b'); window.activeGameHarness.render({actor: 'bob'});});
  await expect(page.getByTestId('active-game')).toHaveText('bob:g1:Resume game-b');
  await page.evaluate(() => window.activeGameHarness.terminal('ended', 0));
  await expect(page.getByTestId('active-game')).toHaveText('bob:g1:Resume game-b');
  await page.evaluate(() => window.activeGameHarness.unmount());
  expect((await page.evaluate(() => window.activeGameHarness.stats())).channels).toBe(0);
});
