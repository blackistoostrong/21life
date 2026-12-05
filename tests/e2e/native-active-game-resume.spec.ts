import {test, expect, type Page} from '@playwright/test';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

declare global {interface Window {nativeResumeHarness: {
  render: (props?: {actor?: string; group?: string; dashboard?: boolean}) => void;
  focus: (value: boolean) => void; remote: (id: string | null) => void; hold: (value: boolean) => void;
  release: (id?: number) => void; local: (state: 'active' | 'pending' | 'finalization' | null, actor?: string, group?: string, id?: string) => void;
  reads: () => Array<{id: number; group: string; participant: string; aborted: boolean}>;
  refresh: () => void; unmount: () => void;
  terminal: (status?: string, index?: number, id?: string) => void;
  status: (value: string, index?: number) => void;
  fail: (value: boolean) => void;
  channels: () => Array<{id: string; removed: boolean}>;
}}}
let bundle: string;
test.beforeAll(async () => {
  const runtime = createRequire(resolve('package.json'));
  const toolchain = createRequire(resolve('node_modules/vitest/package.json'));
  const {build} = await import(pathToFileURL(toolchain.resolve('vite')).href) as {build: typeof import('vitest/node').Vite.build};
  const ports = JSON.stringify(resolve('expo/tests/fixtures/native-active-game-ports.ts').replaceAll('\\', '/'));
  const modules: Record<string, string> = {
    'expo-router': `export {useFocusEffect} from ${ports};`,
    'expo-crypto': 'export const randomUUID=()=>crypto.randomUUID();',
    '@/lib/supabase': `export {supabase} from ${ports};`,
    '@/lib/live-game-service': `export {fetchActiveLiveGame} from ${ports};`,
    '@/lib/live-game-offline': `export {loadLiveGameOfflineSession} from ${ports};`,
    '@/contexts/language-context': 'export const useLanguage=()=>({language:"en"});',
    '@/components/ui/button': 'import React from "react";export const Button=({label,onPress})=>React.createElement("button",{onClick:onPress},label);',
  };
  const result = await build({configFile: false, root: resolve('.'), logLevel: 'error',
    define: {'process.env.NODE_ENV': JSON.stringify('development')},
    resolve: {alias: [...Object.keys(modules).map(key => ({find: new RegExp(`^${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`), replacement: '\0native-resume:' + key})),
      {find: /^react$/, replacement: runtime.resolve('react')}, {find: /^react-dom\/client$/, replacement: runtime.resolve('react-dom/client')},
      {find: /^react-dom$/, replacement: runtime.resolve('react-dom')}, {find: '@', replacement: resolve('expo')}]},
    plugins: [{name: 'native-resume-boundaries', enforce: 'pre', resolveId: id => id.startsWith('\0native-resume:') ? id : undefined,
      load: id => modules[id.replace('\0native-resume:', '')]}],
    build: {write: false, minify: false, lib: {entry: resolve('expo/tests/fixtures/native-active-game.tsx'), name: 'NativeResume', formats: ['iife']}},
  });
  const outputs = Array.isArray(result) ? result : [result];
  if (outputs.length !== 1 || !('output' in outputs[0])) throw Error('Unexpected native-resume fixture bundle');
  bundle = outputs[0].output.filter(item => item.type === 'chunk').map(item => item.code).join('\n');
});
async function open(page: Page, dashboard = false) {
  await page.route('**/__native_resume', route => route.fulfill({contentType: 'text/html', body: '<div id="root"></div><script src="/__native_resume.js"></script>'}));
  await page.route('**/__native_resume.js', route => route.fulfill({contentType: 'text/javascript', body: bundle}));
  await page.goto('/__native_resume'); await page.evaluate(dashboard => window.nativeResumeHarness.render({dashboard}), dashboard);
}
test('dashboard forgets previous Resume before the fresh reads finish', async ({page}) => {
  await open(page, true);
  await expect(page.getByRole('button', {name: 'Resume game', exact: true})).toBeVisible();
  const count = await page.evaluate(() => {
    const h = window.nativeResumeHarness; h.focus(false); h.remote(null); h.hold(true); h.focus(true);
    return document.querySelectorAll('button').length;
  });
  expect(count).toBe(0);
  await page.evaluate(() => window.nativeResumeHarness.release());
  await expect(page.getByRole('button')).toHaveCount(0);
});
test('playgroup clears old Resume before a completed game lookup finishes', async ({page}) => {
  await open(page);
  await expect(page.getByTestId('native-game')).toHaveText('alice:g1:Resume game-a');
  const identity = await page.getByTestId('native-game').getAttribute('data-owner');
  const text = await page.evaluate(() => {
    const h = window.nativeResumeHarness; h.focus(false); h.remote(null); h.hold(true); h.focus(true);
    return document.querySelector('output')!.textContent;
  });
  expect(text).toBe('alice:g1:Play');
  await expect(page.getByTestId('native-game')).toHaveAttribute('data-owner', identity!);
  await page.evaluate(() => window.nativeResumeHarness.release());
  await expect(page.getByTestId('native-game')).toHaveText('alice:g1:Play');
});
test('a late read from the tracker visit cannot resurrect a finished game', async ({page}) => {
  await open(page);
  await page.evaluate(() => {const h = window.nativeResumeHarness; h.hold(true); h.refresh();});
  await expect.poll(() => page.evaluate(() => window.nativeResumeHarness.reads().length)).toBe(1);
  await page.evaluate(() => {const h = window.nativeResumeHarness; h.focus(false); h.remote(null); h.hold(false); h.focus(true);});
  await expect(page.getByTestId('native-game')).toHaveText('alice:g1:Play');
  expect((await page.evaluate(() => window.nativeResumeHarness.reads()))[0].aborted).toBe(true);
  await page.evaluate(() => window.nativeResumeHarness.release());
  await expect(page.getByTestId('native-game')).toHaveText('alice:g1:Play');
});
test('refresh supersedes old requests and isolates other accounts and groups', async ({page}) => {
  await open(page);
  await page.evaluate(() => {const h = window.nativeResumeHarness; h.hold(true); h.refresh();});
  await expect.poll(() => page.evaluate(() => window.nativeResumeHarness.reads().length)).toBe(1);
  await page.evaluate(() => {const h = window.nativeResumeHarness; h.remote('game-b'); h.hold(false); h.render({actor: 'bob', group: 'g2'});});
  await expect(page.getByTestId('native-game')).toHaveText('bob:g2:Resume game-b');
  await page.evaluate(() => window.nativeResumeHarness.release());
  await expect(page.getByTestId('native-game')).toHaveText('bob:g2:Resume game-b');
  await page.evaluate(() => {const h = window.nativeResumeHarness; h.hold(true); h.refresh(); h.remote(null); h.hold(false); h.refresh();});
  await expect(page.getByTestId('native-game')).toHaveText('bob:g2:Play');
  await page.evaluate(() => window.nativeResumeHarness.release());
  await expect(page.getByTestId('native-game')).toHaveText('bob:g2:Play');
});
test('cleared local journals disappear but pending offline saves remain recoverable', async ({page}) => {
  await open(page, true);
  await page.evaluate(() => {const h = window.nativeResumeHarness; h.focus(false); h.remote(null); h.local('active'); h.focus(true);});
  await expect(page.getByRole('button', {name: 'Resume game', exact: true})).toBeVisible();
  await page.evaluate(() => {const h = window.nativeResumeHarness; h.focus(false); h.local(null); h.focus(true);});
  await expect(page.getByRole('button')).toHaveCount(0);
  await page.evaluate(() => {const h = window.nativeResumeHarness; h.focus(false); h.local('pending'); h.focus(true);});
  await expect(page.getByRole('button', {name: 'Recover pending save', exact: true})).toBeVisible();
  await page.evaluate(() => {const h = window.nativeResumeHarness; h.focus(false); h.focus(true);});
  await expect(page.getByRole('button', {name: 'Recover pending save', exact: true})).toBeVisible();
  await page.evaluate(() => {const h = window.nativeResumeHarness; h.focus(false); h.local('finalization'); h.focus(true);});
  await expect(page.getByRole('button', {name: 'Recover pending save', exact: true})).toBeVisible();
});
test('dashboard ignores replies from the previous account after a focus change', async ({page}) => {
  await open(page, true);
  await page.evaluate(() => {const h = window.nativeResumeHarness; h.focus(false); h.hold(true); h.focus(true);});
  await expect.poll(() => page.evaluate(() => window.nativeResumeHarness.reads().length)).toBe(1);
  await page.evaluate(() => {const h = window.nativeResumeHarness; h.remote(null); h.hold(false); h.render({actor: 'bob', group: 'g2', dashboard: true});});
  await expect(page.getByRole('button')).toHaveCount(0);
  await page.evaluate(() => window.nativeResumeHarness.release());
  await expect(page.getByRole('button')).toHaveCount(0);
});
test('a genuine active game is rediscovered and unmounted owners reject late results', async ({page}) => {
  await open(page);
  await expect(page.getByTestId('native-game')).toHaveText('alice:g1:Resume game-a');
  await page.evaluate(() => {const h = window.nativeResumeHarness; h.focus(false); h.focus(true);});
  await expect(page.getByTestId('native-game')).toHaveText('alice:g1:Resume game-a');
  await page.evaluate(() => {const h = window.nativeResumeHarness; h.hold(true); h.refresh();});
  await expect.poll(() => page.evaluate(() => window.nativeResumeHarness.reads().length)).toBe(1);
  await page.evaluate(() => window.nativeResumeHarness.unmount());
  expect((await page.evaluate(() => window.nativeResumeHarness.reads()))[0].aborted).toBe(true);
  await page.evaluate(() => window.nativeResumeHarness.release());
  await expect(page.getByTestId('native-game')).toHaveCount(0);
});
test('ending or cancelling while home is open clears Resume and rejects queued reads', async ({page}) => {
  await open(page);
  await expect(page.getByTestId('native-game')).toHaveText('alice:g1:Resume game-a');
  await expect.poll(() => page.evaluate(() => window.nativeResumeHarness.channels().filter(channel => !channel.removed).length)).toBe(1);
  await page.evaluate(() => {const h = window.nativeResumeHarness; h.hold(true); h.refresh();});
  await expect.poll(() => page.evaluate(() => window.nativeResumeHarness.reads().length)).toBe(1);
  await page.evaluate(() => window.nativeResumeHarness.terminal());
  await expect(page.getByTestId('native-game')).toHaveText('alice:g1:Play');
  await page.evaluate(() => window.nativeResumeHarness.release());
  await expect(page.getByTestId('native-game')).toHaveText('alice:g1:Play');
  await page.evaluate(() => {const h = window.nativeResumeHarness; h.hold(false); h.remote('game-b'); h.refresh();});
  await expect(page.getByTestId('native-game')).toHaveText('alice:g1:Resume game-b');
  await page.evaluate(() => window.nativeResumeHarness.terminal('cancelled'));
  await expect(page.getByTestId('native-game')).toHaveText('alice:g1:Play');
});
test('subscription acknowledgement closes a missed completion and masks its local copy', async ({page}) => {
  await open(page, true);
  await expect(page.getByRole('button', {name: 'Resume game', exact: true})).toBeVisible();
  await page.evaluate(() => {const h = window.nativeResumeHarness; h.focus(false); h.local('active', 'alice', 'g1', 'game-a'); h.focus(true);});
  await expect.poll(() => page.evaluate(() => window.nativeResumeHarness.channels().filter(channel => !channel.removed).length)).toBe(1);
  await page.evaluate(() => {const h = window.nativeResumeHarness; h.remote(null); h.status('SUBSCRIBED');});
  await expect(page.getByRole('button')).toHaveCount(0);
});
test('a remote completion keeps pending offline finalization recoverable', async ({page}) => {
  await open(page, true);
  await page.evaluate(() => {const h = window.nativeResumeHarness; h.focus(false); h.local('finalization', 'alice', 'g1', 'game-a'); h.focus(true);});
  await expect(page.getByRole('button', {name: 'Recover pending save', exact: true})).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.nativeResumeHarness.channels().filter(channel => !channel.removed).length)).toBe(1);
  await page.evaluate(() => window.nativeResumeHarness.terminal());
  await expect(page.getByRole('button', {name: 'Recover pending save', exact: true})).toBeVisible();
});
test('completion while away invalidates a previously confirmed remote game without deleting recovery', async ({page}) => {
  await open(page, true);
  await expect(page.getByRole('button', {name: 'Resume game', exact: true})).toBeVisible();
  await page.evaluate(() => {const h = window.nativeResumeHarness; h.focus(false); h.local('active', 'alice', 'g1', 'game-a'); h.remote(null); h.focus(true);});
  await expect(page.getByRole('button')).toHaveCount(0);
  await page.evaluate(() => {const h = window.nativeResumeHarness; h.focus(false); h.local('pending', 'alice', 'g1', 'game-a'); h.focus(true);});
  await expect(page.getByRole('button', {name: 'Recover pending save', exact: true})).toBeVisible();
});
test('terminal events are scoped to the current game and release channels on blur', async ({page}) => {
  await open(page);
  await expect(page.getByTestId('native-game')).toHaveText('alice:g1:Resume game-a');
  await expect.poll(() => page.evaluate(() => window.nativeResumeHarness.channels().length)).toBe(1);
  await page.evaluate(() => window.nativeResumeHarness.terminal('ended', undefined, 'unrelated'));
  await expect(page.getByTestId('native-game')).toHaveText('alice:g1:Resume game-a');
  await page.evaluate(() => {const h = window.nativeResumeHarness; h.remote('game-b'); h.render({actor: 'bob', group: 'g2'});});
  await expect(page.getByTestId('native-game')).toHaveText('bob:g2:Resume game-b');
  await page.evaluate(() => {const h = window.nativeResumeHarness; h.terminal('ended', 0); h.status('SUBSCRIBED', 0);});
  await expect(page.getByTestId('native-game')).toHaveText('bob:g2:Resume game-b');
  await page.evaluate(() => window.nativeResumeHarness.focus(false));
  await expect.poll(() => page.evaluate(() => window.nativeResumeHarness.channels().filter(channel => !channel.removed).length)).toBe(0);
});
test('a confirmed completion stays known if navigation happens before React paints it', async ({page}) => {
  await open(page, true);
  await page.evaluate(() => {const h = window.nativeResumeHarness; h.focus(false); h.local('active', 'alice', 'g1', 'game-a'); h.focus(true);});
  await expect(page.getByRole('button', {name: 'Resume game', exact: true})).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.nativeResumeHarness.channels().filter(channel => !channel.removed).length)).toBe(1);
  await page.evaluate(() => {const h = window.nativeResumeHarness; h.terminal(); h.focus(false); h.remote(null); h.hold(true); h.focus(true);});
  await expect(page.getByRole('button')).toHaveCount(0);
  await page.evaluate(() => window.nativeResumeHarness.release());
  await expect(page.getByRole('button')).toHaveCount(0);
});
test('network failures preserve an offline active session and its pending save', async ({page}) => {
  await open(page, true);
  await expect(page.getByRole('button', {name: 'Resume game', exact: true})).toBeVisible();
  await page.evaluate(() => {const h = window.nativeResumeHarness; h.focus(false); h.local('active', 'alice', 'g1', 'game-a'); h.fail(true); h.focus(true);});
  await expect(page.getByRole('button', {name: 'Resume game', exact: true})).toBeVisible();
  await page.evaluate(() => {const h = window.nativeResumeHarness; h.focus(false); h.local('finalization', 'alice', 'g1', 'game-a'); h.focus(true);});
  await expect(page.getByRole('button', {name: 'Recover pending save', exact: true})).toBeVisible();
});
