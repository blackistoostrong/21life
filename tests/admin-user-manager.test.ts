import { isValidElement, type ReactElement } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const hooks = vi.hoisted(() => ({
  values: [] as any[], cursor: 0, pending: [] as (() => void)[],
  copy: (value: { en: string }) => value.en,
}));
const db = vi.hoisted(() => ({ from: vi.fn(), select: vi.fn(), or: vi.fn(), eq: vi.fn(), order: vi.fn(), range: vi.fn(), update: vi.fn(), single: vi.fn(), abortSignal: vi.fn() }));
vi.mock('react', async (original) => ({ ...await original<typeof import('react')>(),
  useState: (initial: unknown) => { const i = hooks.cursor++; if (!(i in hooks.values)) hooks.values[i] = initial; return [hooks.values[i], (value: any) => { hooks.values[i] = typeof value === 'function' ? value(hooks.values[i]) : value; }]; },
  useRef: (initial: unknown) => { const i = hooks.cursor++; if (!(i in hooks.values)) hooks.values[i] = { current: initial }; return hooks.values[i]; },
  useEffect: (effect: () => (() => void) | undefined, deps: unknown[]) => {
    const i = hooks.cursor++, prior = hooks.values[i];
    if (!prior || deps.some((value, index) => !Object.is(value, prior.deps[index]))) {
      prior?.cleanup?.(); hooks.pending.push(() => { hooks.values[i] = { deps, cleanup: effect() }; });
    }
  },
}));
vi.mock('@/lib/supabase', () => ({ supabase: db }));
vi.mock('@/components/language-provider', () => ({ useLanguage: () => ({ copy: hooks.copy }) }));
vi.mock('@/components/ui/button', () => ({ Button: 'Button' }));
vi.mock('@/components/ui/input', () => ({ Input: 'Input' }));
import { UserManager, type ManagedProfile } from '@/components/admin/user-manager';

type Node = ReactElement<Record<string, any>>;
function nodes(value: unknown): Node[] { if (Array.isArray(value)) return value.flatMap(nodes); if (!isValidElement(value)) return []; const node = value as Node; return [node, ...nodes(node.props.children)]; }
function fixture() {
  const props = { onEditDecks: vi.fn(), onProfileSaved: vi.fn() };
  const render = () => { hooks.cursor = 0; const result = nodes(UserManager(props)); hooks.pending.splice(0).forEach((effect) => effect()); return result; };
  const search = async (term: string) => {
    render().find((node) => node.props.type === 'search')!.props.onChange({ target: { value: term } }); render();
    await vi.advanceTimersByTimeAsync(300); return render();
  };
  return { props, render, search };
}
const profile: ManagedProfile = { id: '00000000-0000-4000-8000-000000000001', username: 'alice', display_name: 'Alice', archidekt_username: null, archidekt_auto_import: false, archidekt_last_sync_at: null };
beforeEach(() => {
  vi.useFakeTimers(); hooks.values = []; hooks.cursor = 0; hooks.pending = [];
  for (const fn of Object.values(db)) fn.mockReset();
  for (const key of ['from', 'select', 'or', 'eq', 'order', 'update', 'abortSignal'] as const) db[key].mockReturnValue(db);
  db.range.mockReturnValue({ abortSignal: async () => ({ data: [profile], error: null }) });
});
afterEach(() => { for (const state of hooks.values) state?.cleanup?.(); vi.useRealTimers(); });

it('fetches no directory before a meaningful search and bounds matching results', async () => {
  const { render, search } = fixture(); render(); await search('a'); expect(db.from).not.toHaveBeenCalled();
  await search('ali'); expect(db.range).toHaveBeenCalledWith(0, 20);
  expect(db.or).toHaveBeenCalledWith('username.ilike."%ali%",display_name.ilike."%ali%"');
});
it('treats punctuation and LIKE wildcards as literal search text and supports exact account IDs', async () => {
  const { search } = fixture();
  await search('a_b%,"c');
  const literal = JSON.stringify('%a\\_b\\%,"c%');
  expect(db.or).toHaveBeenLastCalledWith(`username.ilike.${literal},display_name.ilike.${literal}`);
  await search(profile.id);
  expect(db.eq).toHaveBeenLastCalledWith('id', profile.id);
});
it('clears stale results when search text is removed and handles rejected searches', async () => {
  const { render, search } = fixture();
  await search('alice'); await search('');
  expect(render().filter((node) => node.type === 'li')).toHaveLength(0);
  db.range.mockReturnValueOnce({ abortSignal: async () => { throw new Error('Network failed'); } });
  await search('alice');
  expect(render().some((node) => node.props.role === 'alert')).toBe(true);
});
it('keeps every account reachable through bounded pages and resets the page for a new query', async () => {
  db.range.mockReturnValueOnce({ abortSignal: async () => ({ data: Array.from({ length: 21 }, (_, index) => ({ ...profile, id: String(index), username: `user${index}` })), error: null }) });
  const { render, search } = fixture();
  const tree = await search('user');
  expect(tree.filter((node) => node.type === 'li')).toHaveLength(20);
  tree.find((node) => node.type === 'Button' && node.props.children === 'Next')!.props.onClick();
  render(); await vi.advanceTimersByTimeAsync(300); render();
  expect(db.range).toHaveBeenLastCalledWith(20, 40);
  await search('alice'); expect(db.range).toHaveBeenLastCalledWith(0, 20);
});
it('opens the exact selected owner and saves only the editable profile fields', async () => {
  const { props, render, search } = fixture();
  let tree = await search('alice');
  const button = (text: string) => tree.find((node) => node.type === 'Button' && Array.isArray(node.props.children) && node.props.children[0] === text)!;
  button('Edit deck list').props.onClick(); expect(props.onEditDecks).toHaveBeenCalledWith(profile);
  button('Edit profile').props.onClick(); tree = render();
  const inputs = tree.filter((node) => node.type === 'Input' && node.props.type !== 'search');
  inputs[0].props.onChange({ target: { value: '  New name  ' } }); inputs[1].props.onChange({ target: { value: 'archi' } });
  db.single.mockResolvedValue({ data: { ...profile, display_name: 'New name', archidekt_username: 'archi' }, error: null });
  render().find((node) => node.type === 'form')!.props.onSubmit({ preventDefault() {} }); await vi.advanceTimersByTimeAsync(0);
  expect(db.update).toHaveBeenCalledWith({ display_name: 'New name', archidekt_username: 'archi' });
  expect(db.eq).toHaveBeenCalledWith('id', profile.id); expect(props.onProfileSaved).toHaveBeenCalledOnce();
});
it('ignores a stale response after another search starts', async () => {
  let resolve!: (value: unknown) => void; db.range.mockReturnValueOnce({ abortSignal: () => new Promise((done) => { resolve = done; }) });
  const { render, search } = fixture(); await search('alice'); await search('new');
  resolve({ data: [{ ...profile, username: 'obsolete' }], error: null }); await vi.advanceTimersByTimeAsync(0);
  expect(JSON.stringify(render())).not.toContain('obsolete');
});
it('reports failed writes and retains the draft without a success callback', async () => {
  const { props, render, search } = fixture();
  (await search('alice')).find((node) => node.type === 'Button' && Array.isArray(node.props.children) && node.props.children[0] === 'Edit profile')!.props.onClick();
  render().find((node) => node.type === 'Input' && node.props.placeholder === 'alice')!.props.onChange({ target: { value: 'Draft' } });
  db.single.mockResolvedValue({ data: null, error: { message: 'Access denied' } });
  render().find((node) => node.type === 'form')!.props.onSubmit({ preventDefault() {} }); await vi.advanceTimersByTimeAsync(0);
  expect(render().some((node) => node.props.role === 'alert')).toBe(true);
  expect(render().some((node) => node.type === 'Input' && node.props.value === 'Draft')).toBe(true);
  expect(props.onProfileSaved).not.toHaveBeenCalled();
});

it('blocks duplicate saves and ignores acknowledgements after the manager unmounts', async () => {
  const { props, render, search } = fixture();
  (await search('alice')).find((node) => node.type === 'Button' && Array.isArray(node.props.children) && node.props.children[0] === 'Edit profile')!.props.onClick();
  let resolve!: (value: unknown) => void;
  db.single.mockReturnValue(new Promise((done) => { resolve = done; }));
  const form = render().find((node) => node.type === 'form')!;
  form.props.onSubmit({ preventDefault() {} }); form.props.onSubmit({ preventDefault() {} });
  expect(db.single).toHaveBeenCalledOnce();
  for (const value of hooks.values) value?.cleanup?.();
  resolve({ data: profile, error: null }); await vi.advanceTimersByTimeAsync(0);
  expect(props.onProfileSaved).not.toHaveBeenCalled();
});

it('releases a stalled save after the deadline and retains the editable draft', async () => {
  const { props, render, search } = fixture();
  (await search('alice')).find((node) => node.type === 'Button' && Array.isArray(node.props.children) && node.props.children[0] === 'Edit profile')!.props.onClick();
  render().find((node) => node.type === 'Input' && node.props.placeholder === 'alice')!.props.onChange({ target: { value: 'Draft' } });
  db.single.mockReturnValue(new Promise(() => {}));
  render().find((node) => node.type === 'form')!.props.onSubmit({ preventDefault() {} });
  await vi.advanceTimersByTimeAsync(15000);
  expect(render().some((node) => node.props.role === 'alert')).toBe(true);
  expect(render().find((node) => node.type === 'Button' && node.props.children === 'Save profile')?.props.disabled).toBe(false);
  expect(props.onProfileSaved).not.toHaveBeenCalled();
});
