import { useCallback, useEffect, useMemo, useState } from 'react';
import { apiGet, apiPatch } from '@/lib/api';
import { withRequestDeadline } from '../../packages/data/request-deadline';

export type NotificationPreferences = {
  arena_invite: boolean; arena_member_joined: boolean; match_completed: boolean;
  season_completed: boolean; push_enabled: boolean;
};
const keys = ['arena_invite','arena_member_joined','match_completed','season_completed','push_enabled'] as const;
function parse(value: unknown): NotificationPreferences | null {
  if (!value || typeof value !== 'object' || !keys.every(key => typeof (value as Record<string, unknown>)[key] === 'boolean')) return null;
  return value as NotificationPreferences;
}
function createOwner(userId: string | undefined, accessToken: string | undefined) {
  let active = false, busy = false;
  let request: AbortController | null = null;
  return { userId, accessToken, active: () => active, busy: () => busy,
    setBusy: (value: boolean) => { busy = value; },
    activate: () => { active = true; },
    dispose: () => { active = false; request?.abort(); },
    begin: () => {
      request?.abort(); const controller = new AbortController(); request = controller;
      return { request: controller, current: () => active && request === controller && !controller.signal.aborted };
    },
  };
}
type Owner = ReturnType<typeof createOwner>;
type State = { owner: Owner; preferences: NotificationPreferences | null; phase: 'loading' | 'ready' | 'saving'; error: 'load' | 'save' | null };

/** Captures the actor's bearer and expires every late load/write on context change. */
export function useNotificationPreferences(userId: string | undefined, accessToken: string | undefined) {
  const owner = useMemo(() => createOwner(userId, accessToken), [userId, accessToken]);
  const [state, setState] = useState<State>({ owner, preferences: null, phase: 'loading', error: null });
  const reload = useCallback(async () => {
    if (!owner.active() || !userId || !accessToken) return;
    owner.setBusy(false);
    const job = owner.begin();
    setState({ owner, preferences: null, phase: 'loading', error: null });
    try {
      const result = await withRequestDeadline({ abortSignal: signal => apiGet<{ preferences: unknown }>('/api/notifications', {
        authenticated: false, headers: { Authorization: `Bearer ${accessToken}` }, signal,
      }) }, 10_000, job.request.signal);
      if (!job.current()) return;
      const preferences = result.status === 200 ? parse(result.data?.preferences) : null;
      setState({ owner, preferences, phase: 'ready', error: preferences ? null : 'load' });
    } catch { if (job.current()) setState({ owner, preferences: null, phase: 'ready', error: 'load' }); }
  }, [owner, userId, accessToken]);
  useEffect(() => {
    owner.activate(); void reload();
    return () => owner.dispose();
  }, [owner, reload]);
  const toggle = useCallback(async (key: keyof NotificationPreferences) => {
    if (!owner.active() || owner.busy() || state.owner !== owner || state.phase !== 'ready'
      || state.error || !state.preferences || !accessToken || !userId) return;
    owner.setBusy(true);
    const previous = state.preferences;
    const next = { ...previous, [key]: !previous[key] };
    const job = owner.begin();
    setState({ owner, preferences: next, phase: 'saving', error: null });
    try {
      const result = await withRequestDeadline({ abortSignal: signal => apiPatch('/api/notifications', {
        action: 'preferences', preferences: { [key]: next[key] },
      }, { authenticated: false, headers: { Authorization: `Bearer ${accessToken}` }, signal }) }, 10_000, job.request.signal);
      if (job.current()) setState({ owner, preferences: result.status === 200 ? next : previous,
        phase: 'ready', error: result.status === 200 ? null : 'save' });
    } catch { if (job.current()) setState({ owner, preferences: previous, phase: 'ready', error: 'save' }); }
    finally { if (job.current()) owner.setBusy(false); }
  }, [owner, state, accessToken, userId]);
  const current = state.owner === owner ? state : { owner, preferences: null, phase: 'loading' as const, error: null };
  return { preferences: current.preferences, loading: current.phase === 'loading', saving: current.phase === 'saving',
    error: current.error, reload, toggle };
}
