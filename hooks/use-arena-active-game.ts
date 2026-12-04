'use client';
import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { useCommandScope, type CommandJob } from '@/hooks/use-command-scope';
import { supabase } from '@/lib/supabase';
import { fetchActiveLiveGame } from '@/lib/live-game-service';
import { toUserParticipantKey } from '@/lib/participant-keys';
import { getSupabaseErrorMessage } from '@/lib/supabase-errors';
import { withRequestDeadline } from '@/packages/data/request-deadline';

/** The actor/group lease owns active-game reads and visibility listeners. */
export function useArenaActiveGame(userId: string | null, groupId: string, adminMode: boolean) {
  const key = userId && groupId ? JSON.stringify([userId, groupId, adminMode]) : null;
  const { epoch, begin, cancel, committed } = useCommandScope<'active'>(key, true);
  const [result, setResult] = useState<{ epoch: CommandJob['epoch']; id: string | null } | null>(null);
  // A restored view must validate the game again before offering Resume.
  useLayoutEffect(() => { setResult(null); }, [epoch]);
  const refreshActiveLiveGame = useCallback(async () => {
    if (!userId || !groupId) return;
    const job = begin('active');
    if (!job) return;
    try {
      const game = await withRequestDeadline({ abortSignal: signal => fetchActiveLiveGame(supabase, groupId, toUserParticipantKey(userId), signal) }, 15000, job.signal);
      if (job.active()) setResult(previous => job.active() ? { epoch, id: game?.id ?? null } : previous);
    } catch (error) {
      if (job.active()) {
        console.error('Error fetching active live game:', getSupabaseErrorMessage(error as Error, 'Failed to fetch active game'));
        setResult(previous => job.active() ? { epoch, id: null } : previous);
      }
    } finally {
      job.finish();
    }
  }, [groupId, userId, begin, epoch]);
  useEffect(() => {
    if (!userId || !groupId) return;
    void refreshActiveLiveGame();
    const refreshWhenVisible = () => {
      if (document.visibilityState !== 'visible') return;
      void refreshActiveLiveGame();
    };
    window.addEventListener('focus', refreshWhenVisible);
    document.addEventListener('visibilitychange', refreshWhenVisible);
    return () => {
      window.removeEventListener('focus', refreshWhenVisible);
      document.removeEventListener('visibilitychange', refreshWhenVisible);
      cancel('active');
    };
  }, [groupId, refreshActiveLiveGame, userId, cancel]);
  const activeId = result?.epoch === epoch ? result.id : null;
  useEffect(() => {
    if (!activeId || !userId || !groupId) return;
    let active = true;
    // Independent instances (dashboard, playgroup and tracker) must not share a topic.
    const channel = supabase.channel(`arena-active-game:${activeId}:${crypto.randomUUID()}`)
      .on('postgres_changes', {
        event: 'UPDATE', schema: 'public', table: 'live_games', filter: `id=eq.${activeId}`,
      }, payload => {
        const remote = payload.new;
        if (!active || !committed() || remote.id !== activeId
            || (remote.status !== 'ended' && remote.status !== 'cancelled')) return;
        active = false;
        // A read started before the terminal event cannot restore the old game.
        cancel('active');
        setResult(previous => previous?.epoch === epoch && previous.id === activeId ? {epoch, id: null} : previous);
      })
      .subscribe(status => {
        // Covers completion between the initial read and subscription/reconnection.
        if (active && committed() && status === 'SUBSCRIBED') void refreshActiveLiveGame();
      });
    return () => {active = false; void supabase.removeChannel(channel);};
  }, [activeId, userId, groupId, epoch, committed, cancel, refreshActiveLiveGame]);
  return activeId;
}
