import { nextIndependent } from '../../packages/domain/recovery-summary';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { ArchivedLiveGameOperation } from '@/lib/live-game-offline';
import { acknowledgeLiveGameOutboxItem, loadLiveGameOutbox } from '@/lib/live-game-offline';
import { ensureLiveGameCreated, applyQueuedLiveGameMutations, finalizePendingLiveGame, cancelLiveGame } from '@/lib/live-game-service';
import { LIVE_GAME_SYNC_BATCH_SIZE } from '@/lib/live-game-sync-policy';
import type { LiveGameTelemetryRecorder } from '@/lib/live-game-telemetry';

/** Replay one captured account archive; callers own lifecycle and feedback. */
export async function replayLiveGameOutbox(supabase: SupabaseClient, currentUserId: string,
  setRecoveryOutbox: (items: ArchivedLiveGameOperation[]) => void, isCurrent: () => boolean,
  notifyMatch: (matchId: string) => void, telemetry?: LiveGameTelemetryRecorder, groupId?: string,
  linkResult?: (scope: {account: string; group: string; live: string}, match: string) => Promise<unknown>) {
    if (!currentUserId || !isCurrent()) return;
    const scoped = (items: ArchivedLiveGameOperation[]) =>
      groupId === undefined ? items : items.filter(item => item.serverRecord.group_id === groupId);
    let outbox = scoped(await loadLiveGameOutbox(currentUserId));
    if (!isCurrent()) return;
    setRecoveryOutbox(outbox);
    const blocked = new Set<string>();
    let firstError: unknown;
    while (outbox.length > 0) {
      if (!isCurrent()) return;
      // Preserve transitive dependencies while allowing disjoint pods to finish.
      const source = nextIndependent(outbox, blocked);
      if (!source) break;
      const item = { ...source };
      try {
        let expected = JSON.stringify(item);
        const acknowledge = async (next: ArchivedLiveGameOperation | null) => {
          const result = await acknowledgeLiveGameOutboxItem(item.id, expected, next, currentUserId);
          if (!isCurrent()) return false;
          outbox = scoped(result.items);
          setRecoveryOutbox([...outbox]);
          if (!result.applied) return false;
          expected = JSON.stringify(next);
          return true;
        };
        let serverRecord = item.serverRecord;
        if (item.needsCreate) {
          serverRecord = await ensureLiveGameCreated(supabase, serverRecord);
          if (!isCurrent()) return;
          item.serverRecord = serverRecord;
          item.needsCreate = false;
          if (!await acknowledge(item)) return;
        }
        while (item.mutations.length > 0) {
          const batch = item.mutations.slice(0, LIVE_GAME_SYNC_BATCH_SIZE);
          serverRecord = await applyQueuedLiveGameMutations(supabase, serverRecord, batch, telemetry);
          if (!isCurrent()) return;
          item.serverRecord = serverRecord;
          item.mutations = item.mutations.slice(batch.length);
          if (!await acknowledge(item)) return;
        }
        if (item.finalization) {
          const matchId = await finalizePendingLiveGame(
            supabase,
            serverRecord.id,
            item.finalization,
            serverRecord.state,
          );
          if (!isCurrent()) return;
          const scope = { account: currentUserId, group: serverRecord.group_id, live: serverRecord.id };
          await linkResult?.(scope, matchId).catch(() => undefined);
          if (!isCurrent()) return;
          notifyMatch(matchId);
        } else if (item.cancel) {
          await cancelLiveGame(supabase, serverRecord.id);
          if (!isCurrent()) return;
        }
        if (!await acknowledge(null)) return;
      } catch (error) {
        if (!isCurrent()) return;
        if (!blocked.size) firstError = error;
        blocked.add(source.serverRecord.id);
      }
    }
    if (blocked.size && isCurrent()) throw firstError;
  }
