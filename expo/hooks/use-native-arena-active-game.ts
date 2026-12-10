import {useCallback, useEffect, useLayoutEffect, useRef, useState} from 'react';
import {useFocusEffect} from 'expo-router';
import {randomUUID} from 'expo-crypto';
import {supabase} from '@/lib/supabase';
import {fetchActiveLiveGame} from '@/lib/live-game-service';
import {toUserParticipantKey} from '@/lib/participant-keys';
import {withRequestDeadline} from '../../packages/data/request-deadline';

type Owner = {key: string | null; request: AbortController | null; activeGameId: string | null};

/** The visible playgroup owns the read, never the tracker or its recovery journal. */
export function useNativeArenaActiveGame(accountId: string | undefined, groupId: string | undefined) {
  const key = accountId && groupId ? JSON.stringify([accountId, groupId]) : null;
  const lastKnown = useRef<{key: string | null; id: string | null}>({key: null, id: null});
  useLayoutEffect(() => {lastKnown.current = {key, id: null};}, [key]);
  const owner = useRef<Owner | null>(null);
  const [result, setResult] = useState<{key: string; id: string | null} | null>(null);
  const [unavailable, setUnavailable] = useState<{key: string; id: string} | null>(null);
  const refresh = useCallback(async () => {
    const current = owner.current;
    if (!key || !accountId || !groupId || current?.key !== key) return;
    current.request?.abort();
    const request = new AbortController();
    current.request = request;
    const isCurrent = () => owner.current === current && current.request === request && !request.signal.aborted;
    try {
      const game = await withRequestDeadline({abortSignal: signal =>
        fetchActiveLiveGame(supabase, groupId, toUserParticipantKey(accountId), signal)}, 15000, request.signal);
      if (isCurrent()) {
        const previousId = current.activeGameId;
        current.activeGameId = game?.id ?? null;
        lastKnown.current = {key, id: current.activeGameId};
        if (previousId && !game) setUnavailable({key, id: previousId});
        setResult(previous => isCurrent() ? {key, id: game?.id ?? null} : previous);
      }
    } catch {
      if (isCurrent()) setResult(previous => isCurrent() ? {key, id: null} : previous);
    }
  }, [key, accountId, groupId]);
  useFocusEffect(useCallback(() => {
    const current: Owner = {key, request: null, activeGameId: lastKnown.current.key === key ? lastKnown.current.id : null};
    owner.current = current;
    setResult(null);
    void refresh();
    return () => {
      current.request?.abort();
      if (owner.current === current) {
        owner.current = null;
        // Navigation preserves this screen; clear Resume before it is shown again.
        setResult(null);
      }
    };
  }, [key, refresh]));
  const activeGameId = result?.key === key ? result.id : null;
  useEffect(() => {
    const current = owner.current;
    if (!key || !activeGameId || current?.key !== key) return;
    let active = true;
    const isCurrent = () => active && owner.current === current && current.activeGameId === activeGameId;
    const channel = supabase.channel(`native-active-game:${activeGameId}:${randomUUID()}`)
      .on('postgres_changes', {event: 'UPDATE', schema: 'public', table: 'live_games', filter: `id=eq.${activeGameId}`}, payload => {
        if (!isCurrent() || payload.new.id !== activeGameId
            || (payload.new.status !== 'ended' && payload.new.status !== 'cancelled')) return;
        active = false;
        current.request?.abort(); current.request = null; current.activeGameId = null;
        lastKnown.current = {key, id: null};
        // A confirmed terminal fact remains valid across blur; it never deletes the journal.
        setUnavailable({key, id: activeGameId});
        setResult(previous => owner.current === current && previous?.key === key && previous.id === activeGameId ? {key, id: null} : previous);
      })
      .subscribe(status => {if (isCurrent() && status === 'SUBSCRIBED') void refresh();});
    return () => {active = false; void supabase.removeChannel(channel);};
  }, [key, activeGameId, refresh]);
  return {activeGameId, unavailableGameId: unavailable?.key === key ? unavailable.id : null, refresh};
}
