import { describe, expect, it } from 'vitest';
import { DEFAULT_PLAYGROUP_FILTERS as defaults, filterAdminPlaygroups, getGroupPlayerCount, type AdminPlaygroup } from '@/lib/admin-playgroups';

const groups: AdminPlaygroup[] = [
  { id: 'a', name: 'Alpha', description: null, invite_code: 'AAA', created_at: '2026-01-01', profiles: null, group_members: [{ count: 0 }], matches: [{ count: 0 }] },
  { id: 'b', name: 'Beta', description: 'Commander Roma', invite_code: 'BBB', created_at: '2026-03-01', profiles: { username: 'luca', display_name: 'Luca R' }, group_members: [{ count: 1400 }], matches: [{ count: 1200 }] },
  { id: 'c', name: 'Gamma', description: '', invite_code: 'CCC', created_at: '2026-02-01', profiles: { username: 'maria', display_name: null }, group_members: [{ count: 3 }], matches: [{ count: 12 }] },
];
const ids = (filters = defaults) => filterAdminPlaygroups(groups, filters).map((group) => group.id);

describe('admin playgroup monitoring', () => {
  it('orders by actual totals above the Data API row cap, in both directions', () => {
    expect(ids({ ...defaults, sort: 'players' })).toEqual(['b', 'c', 'a']);
    expect(ids({ ...defaults, sort: 'matches', direction: 'asc' })).toEqual(['a', 'c', 'b']);
    expect(getGroupPlayerCount(groups[1])).toBe(1400);
  });
  it('combines search, match activity and player count', () => {
    expect(ids({ ...defaults, query: ' ROMA ', activity: 'played', size: 'table' })).toEqual(['b']);
    expect(ids({ ...defaults, activity: 'unplayed', size: 'empty' })).toEqual(['a']);
    expect(ids({ ...defaults, activity: 'played', size: 'small' })).toEqual(['c']);
    expect(ids({ ...defaults, query: 'Alpha', activity: 'played' })).toEqual([]);
  });
  it('searches creator username, nickname and invitation code with null-safe matching', () => {
    expect(ids({ ...defaults, query: 'LUCA R' })).toEqual(['b']);
    expect(ids({ ...defaults, query: 'maria' })).toEqual(['c']);
    expect(ids({ ...defaults, query: 'aaa' })).toEqual(['a']);
  });
  it('has deterministic name/date ordering and does not mutate the source', () => {
    expect(ids()).toEqual(['b', 'c', 'a']);
    expect(ids({ ...defaults, sort: 'name', direction: 'asc' })).toEqual(['a', 'b', 'c']);
    expect(groups.map((group) => group.id)).toEqual(['a', 'b', 'c']);
    expect(filterAdminPlaygroups([...groups].reverse().map((group) => ({ ...group, name: 'same' })), { ...defaults, sort: 'name' }).map((group) => group.id)).toEqual(['a', 'b', 'c']);
  });
  it('preserves member-list counts for the ordinary user dashboard', () => {
    expect(getGroupPlayerCount({ ...groups[0], group_members: [{ user_id: 'one' }, { user_id: 'two' }] })).toBe(2);
    expect(filterAdminPlaygroups([], defaults)).toEqual([]);
  });
});
