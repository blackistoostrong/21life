import {useCallback, useRef, useState} from 'react';
import {useFocusEffect} from 'expo-router';
import {supabase} from '@/lib/supabase';
import {fetchActiveLiveGame} from '@/lib/live-game-service';
import {toUserParticipantKey} from '@/lib/participant-keys';
import {withRequestDeadline} from '../../packages/data/request-deadline';

type Owner = {key: string | null; request: AbortController | null};

/** The visible playgroup owns the read, never the tracker or its recovery journal. */
export function useNativeArenaActiveGame(accountId: string | undefined, groupId: string | undefined) {
  const key = accountId && groupId ? JSON.stringify([accountId, groupId]) : null;
  const owner = useRef<Owner | null>(null);
  const [result, setResult] = useState<{key: string; id: string | null} | null>(null);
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
      if (isCurrent()) setResult(previous => isCurrent() ? {key, id: game?.id ?? null} : previous);
    } catch {
      if (isCurrent()) setResult(previous => isCurrent() ? {key, id: null} : previous);
    }
  }, [key, accountId, groupId]);
  useFocusEffect(useCallback(() => {
    const current: Owner = {key, request: null};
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
  return {activeGameId: result?.key === key ? result.id : null, refresh};
}
