export interface AdminPlaygroup {
  id: string;
  name: string;
  description: string | null;
  invite_code: string;
  created_at: string;
  profiles: { username: string; display_name: string | null } | null;
  group_members: Array<{ user_id?: string; count?: number }>;
  matches?: Array<{ count: number }>;
}

export const DEFAULT_PLAYGROUP_FILTERS = { query: '', activity: 'all', size: 'all', sort: 'created', direction: 'desc' };
export type PlaygroupFilters = typeof DEFAULT_PLAYGROUP_FILTERS;

export function getGroupPlayerCount(group: AdminPlaygroup) {
  return group.group_members?.[0]?.count ?? group.group_members?.length ?? 0;
}

export function filterAdminPlaygroups<T extends AdminPlaygroup>(groups: T[], filters: PlaygroupFilters): T[] {
  const query = filters.query.trim().toLocaleLowerCase();
  return groups.filter((group) => {
    const players = getGroupPlayerCount(group);
    const games = group.matches?.[0]?.count || 0;
    return (!query || [group.name, group.description, group.invite_code, group.profiles?.username, group.profiles?.display_name].some((value) => value?.toLocaleLowerCase().includes(query)))
      && (filters.activity === 'all' || (filters.activity === 'played' ? games > 0 : games === 0))
      && (filters.size === 'all' || (filters.size === 'empty' ? players === 0 : filters.size === 'small' ? players > 0 && players < 4 : players >= 4));
  }).sort((a, b) => {
    const delta = filters.sort === 'name' ? a.name.localeCompare(b.name) : filters.sort === 'players' ? getGroupPlayerCount(a) - getGroupPlayerCount(b) : filters.sort === 'matches' ? (a.matches?.[0]?.count || 0) - (b.matches?.[0]?.count || 0) : Date.parse(a.created_at) - Date.parse(b.created_at);
    return (filters.direction === 'asc' ? delta : -delta) || a.id.localeCompare(b.id);
  });
}
