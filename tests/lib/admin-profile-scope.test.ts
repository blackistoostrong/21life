import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const hooks = vi.hoisted(() => ({ values: [] as any[], cursor: 0, pending: [] as (() => void)[] }));
const backend = vi.hoisted(() => ({ rpc: vi.fn(), from: vi.fn(), select: vi.fn(), eq: vi.fn(), abortSignal: vi.fn() }));
vi.mock('react', async (original) => ({ ...await original<typeof import('react')>(),
  useState: (initial: unknown) => { const i = hooks.cursor++; if (!(i in hooks.values)) hooks.values[i] = initial; return [hooks.values[i], (next: any) => { hooks.values[i] = typeof next === 'function' ? next(hooks.values[i]) : next; }]; },
  useRef: (initial: unknown) => { const i = hooks.cursor++; if (!(i in hooks.values)) hooks.values[i] = { current: initial }; return hooks.values[i]; },
  useMemo: (callback: () => unknown, deps: unknown[]) => {
    const i = hooks.cursor++, prior = hooks.values[i];
    if (!prior || deps.some((value, index) => !Object.is(value, prior.deps[index]))) hooks.values[i] = { deps, value: callback() };
    return hooks.values[i].value;
  },
  useCallback: (callback: unknown) => callback,
  useLayoutEffect: (effect: () => (() => void) | undefined, deps: unknown[]) => {
    const i = hooks.cursor++, prior = hooks.values[i];
    if (!prior || deps.some((value, index) => !Object.is(value, prior.deps[index]))) {
      prior?.cleanup?.(); hooks.pending.push(() => { hooks.values[i] = { deps, cleanup: effect() }; });
    }
  },
  useEffect: (effect: () => (() => void) | undefined, deps: unknown[]) => {
    const i = hooks.cursor++, prior = hooks.values[i];
    if (!prior || deps.some((value, index) => !Object.is(value, prior.deps[index]))) {
      prior?.cleanup?.(); hooks.pending.push(() => { hooks.values[i] = { deps, cleanup: effect() }; });
    }
  },
}));
vi.mock('@/lib/supabase', () => ({ supabase: backend }));
import { useProfileCatalog } from '@/hooks/use-profile-catalog';
import { useProfileMetrics } from '@/hooks/use-profile-metrics';
import { profileCatalogFixture } from '../fixtures/profile-catalog';

const alice = '00000000-0000-4000-8000-000000000001';
const bob = '00000000-0000-4000-8000-000000000002';
function renderHook<Args extends unknown[], Result>(hook: (...args: Args) => Result, ...args: Args): Result {
  hooks.cursor = 0;
  const result = hook(...args);
  hooks.pending.splice(0).forEach((effect) => effect());
  return result;
}
function renderCatalog(target: string | null, admin = true) {
  return renderHook(useProfileCatalog, { id: alice }, admin, false, target);
}
function page(userId: string) {
  return { data: { schemaVersion: 2, scope: 'personal', userId, revision: 'a'.repeat(32), total: 1, next: null,
    decks: [{ id: userId, user_id: userId, group_id: null, name: userId, commander: 'Commander' }] }, error: null };
}
beforeEach(() => { hooks.values = []; hooks.pending = []; hooks.cursor = 0; backend.rpc.mockReset(); });
afterEach(() => { for (const value of hooks.values) value?.cleanup?.(); });

it('does not request a catalog until an admin selects an account', async () => {
  const current = renderCatalog(null);
  expect(current.loading).toBe(false); expect(current.decks).toEqual([]);
  await current.loadCatalog(); expect(backend.rpc).not.toHaveBeenCalled();
});

it('uses the existing personal RPC for the selected owner instead of a global directory', async () => {
  backend.rpc.mockReturnValue({ abortSignal: async () => page(bob) });
  await renderCatalog(bob).loadCatalog();
  expect(backend.rpc).toHaveBeenCalledWith('get_profile_catalog_page_v2', expect.objectContaining({ p_user_id: bob }));
  expect(renderCatalog(bob).decks.map((deck) => deck.user_id)).toEqual([bob]);
});

it('cancels the previous owner and never exposes its late result after switching', async () => {
  let resolve!: (value: unknown) => void;
  let signal!: AbortSignal;
  backend.rpc.mockReturnValueOnce({ abortSignal: (value: AbortSignal) => { signal = value; return new Promise((done) => { resolve = done; }); } });
  const old = renderCatalog(alice).loadCatalog();
  backend.rpc.mockReturnValueOnce({ abortSignal: async () => page(bob) });
  const next = renderCatalog(bob);
  expect(next.decks).toEqual([]); expect(signal.aborted).toBe(true);
  await next.loadCatalog(); resolve(page(alice)); await old;
  expect(renderCatalog(bob).decks.map((deck) => deck.user_id)).toEqual([bob]);
  expect(renderCatalog(null).decks).toEqual([]);
});

it('keeps ordinary account reads scoped to the signed-in user', async () => {
  backend.rpc.mockReturnValue({ abortSignal: async () => page(alice) });
  await renderCatalog(bob, false).loadCatalog();
  expect(backend.rpc).toHaveBeenCalledWith('get_profile_catalog_page_v2', expect.objectContaining({ p_user_id: alice }));
});

function renderMetrics(target: string | null) {
  return renderHook(useProfileMetrics, alice, true, [], target);
}

it('leaves statistics idle without an owner and scopes them to the selected account', async () => {
  expect(renderMetrics(null).metricsLoading).toBe(false);
  expect(backend.rpc).not.toHaveBeenCalled();
  backend.rpc.mockReturnValue({ abortSignal: async () => ({ data: { ...profileCatalogFixture(), userId: bob }, error: null }) });
  renderMetrics(bob);
  expect(backend.rpc).toHaveBeenCalledWith('get_profile_deck_performance_v2', { p_user_id: bob });
});
