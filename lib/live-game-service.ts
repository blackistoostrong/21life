import type { SupabaseClient } from '@supabase/supabase-js';
import {
  applyLiveGameMutation,
  parseLiveGameState,
  type LiveGameRecord,
  type LiveGameState,
  type QueuedLiveGameMutation,
  type WinCondition,
} from '@/lib/live-game';
import { recordLiveGameMutationSync, recordLiveGameSyncError, type LiveGameTelemetryRecorder } from '@/lib/live-game-telemetry';

export async function fetchLiveGameById(client: SupabaseClient, groupId: string, id: string, signal?: AbortSignal) {
  let query = client.from('live_games').select('*').eq('group_id', groupId).eq('id', id);
  if (signal) query = query.abortSignal(signal);
  const { data, error } = await query.maybeSingle();
  signal?.throwIfAborted();
  if (error) throw error;
  if (!data || data.id !== id || data.group_id !== groupId) throw new Error('LIVE_GAME_NOT_READABLE');
  return toLiveGameRecord(data);
}

function toLiveGameRecord(data: Record<string, unknown>): LiveGameRecord {
  return { ...data, state: parseLiveGameState(data.state) } as LiveGameRecord;
}

/**
 * Resolves the game a player should resume.
 *
 * Eliminated players may join another active game, so `live_game_participants`
 * can hold several rows for the same player. The only blocking row is the one
 * that is active and not eliminated (partial unique index added in
 * 20260928120000_release_eliminated_live_game_participants.sql); any other row
 * would resume an ended game or one where the player cannot act.
 */
export async function fetchActiveLiveGame(
  client: SupabaseClient,
  groupId: string,
  participantKey: string,
  signal?: AbortSignal,
): Promise<LiveGameRecord | null> {
  signal?.throwIfAborted();
  let participantQuery = client
    .from('live_game_participants')
    .select('live_game_id')
    .eq('group_id', groupId)
    .eq('participant_key', participantKey)
    .eq('status', 'active')
    .eq('is_eliminated', false)
    .limit(1);
  if (signal) participantQuery = participantQuery.abortSignal(signal);
  const { data: participant, error: participantError } = await participantQuery.maybeSingle();
  signal?.throwIfAborted();
  if (participantError) throw participantError;

  if (participant) {
    // The participation is authoritative: if its game is no longer active the
    // player has nothing to resume. Do not fall back to an unrelated old game
    // created by the same user.
    // A participant row has an ON DELETE CASCADE foreign key to live_games,
    // so the row must exist. An invisible row is a transient RLS/read
    // failure, not an ended game: throw so callers keep the local journal.
    let gameQuery = client
      .from('live_games')
      .select('*')
      .eq('id', participant.live_game_id)
      .eq('group_id', groupId);
    if (signal) gameQuery = gameQuery.abortSignal(signal);
    const { data, error } = await gameQuery.maybeSingle();
    signal?.throwIfAborted();
    if (error) throw error;
    if (!data) throw new Error('Live game is not readable');
    return data.status === 'active' ? toLiveGameRecord(data) : null;
  }

  const creatorId = participantKey.startsWith('user:')
    ? participantKey.slice('user:'.length)
    : null;
  if (!creatorId) return null;

  // Hosts who have been eliminated keep access to the game they created.
  let creatorQuery = client
    .from('live_games')
    .select('*')
    .eq('group_id', groupId)
    .eq('status', 'active')
    .eq('created_by', creatorId)
    .order('updated_at', { ascending: false })
    .limit(1);
  if (signal) creatorQuery = creatorQuery.abortSignal(signal);
  const { data, error } = await creatorQuery.maybeSingle();
  signal?.throwIfAborted();
  if (error) throw error;
  return data ? toLiveGameRecord(data) : null;
}

export async function fetchBusyLiveGameParticipantKeys(
  client: SupabaseClient,
  groupId: string,
  participantKeys: string[],
  options?: { excludeLiveGameId?: string; signal?: AbortSignal },
): Promise<string[]> {
  if (!participantKeys.length) return [];
  let request = client
    .from('live_game_participants')
    .select('participant_key')
    .eq('group_id', groupId)
    .eq('status', 'active')
    .eq('is_eliminated', false)
    .in('participant_key', participantKeys);
  if (options?.excludeLiveGameId) request = request.neq('live_game_id', options.excludeLiveGameId);
  if (options?.signal) request = request.abortSignal(options.signal);
  const { data, error } = await request;
  if (error) throw error;
  return (data ?? []).map((entry) => entry.participant_key as string);
}

export async function ensureLiveGameCreated(client: SupabaseClient, record: LiveGameRecord) {
  const { data, error } = await client.from('live_games').upsert({
    id: record.id,
    group_id: record.group_id,
    created_by: record.created_by,
    starting_life: record.starting_life,
    status: 'active',
    state: record.state,
    started_at: record.started_at,
  }, { onConflict: 'id', ignoreDuplicates: true }).select('*').maybeSingle();
  if (error) throw error;
  const publish = () => import('@/lib/table-balance').then(module => module.publishPrediction(record, client)).catch(() => undefined);
  if (data) await publish();
  if (data) return { ...data, state: parseLiveGameState(data.state) } as LiveGameRecord;

  const { data: existing, error: fetchError } = await client
    .from('live_games').select('*').eq('id', record.id).single();
  if (fetchError) throw fetchError;
  if (existing.status === 'active') await publish();
  return { ...existing, state: parseLiveGameState(existing.state) } as LiveGameRecord;
}

type MutationRpcResult = {
  applied: boolean;
  duplicate: boolean;
  record: LiveGameRecord;
};

export async function applyQueuedLiveGameMutation(
  client: SupabaseClient,
  initialRecord: LiveGameRecord,
  queued: QueuedLiveGameMutation,
  telemetry?: LiveGameTelemetryRecorder,
): Promise<LiveGameRecord> {
  const startedAt = Date.now();
  let conflicts = 0;
  let base = initialRecord;
  try {
    for (let attempt = 0; attempt < 6; attempt += 1) {
      const nextState = applyLiveGameMutation(base.state, queued.mutation);
      const { data, error } = await client.rpc('apply_live_game_mutation', {
        p_live_game_id: base.id,
        p_mutation_id: queued.id,
        p_expected_version: base.state.version,
        p_next_state: nextState,
      });
      if (error) throw error;
      const result = data as MutationRpcResult;
      const record = { ...result.record, state: parseLiveGameState(result.record.state) } as LiveGameRecord;
      if (result.applied) {
        (telemetry?.recordMutationSync ?? recordLiveGameMutationSync)({ durationMs: Date.now() - startedAt, conflicts });
        return record;
      }
      conflicts += 1;
      base = record;
    }
    throw new Error('Live game state stayed busy after multiple retries');
  } catch (error) {
    // Scoped controllers count a failed flush once, including outbox/fallback failures.
    if (!telemetry) recordLiveGameSyncError(error);
    throw error;
  }
}

export async function applyQueuedLiveGameMutations(
  client: SupabaseClient,
  initialRecord: LiveGameRecord,
  queuedMutations: QueuedLiveGameMutation[],
  telemetry?: LiveGameTelemetryRecorder,
): Promise<LiveGameRecord> {
  if (queuedMutations.length === 0) return initialRecord;
  const startedAt = Date.now();
  let conflicts = 0;
  let base = initialRecord;
  try {
    for (let attempt = 0; attempt < 6; attempt += 1) {
      const nextState = queuedMutations.reduce(
        (state, queued) => applyLiveGameMutation(state, queued.mutation),
        base.state,
      );
      const { data, error } = await client.rpc('apply_live_game_mutation_batch', {
        p_live_game_id: base.id,
        p_mutation_ids: queuedMutations.map((queued) => queued.id),
        p_expected_version: base.state.version,
        p_next_state: nextState,
      });
      if (error) throw error;
      const result = data as MutationRpcResult;
      const record = {
        ...result.record,
        state: parseLiveGameState(result.record.state),
      } as LiveGameRecord;
      if (result.applied) {
        telemetry?.recordConfirmedOperations?.(queuedMutations.map(item => item.id));
        (telemetry?.recordMutationSync ?? recordLiveGameMutationSync)({ durationMs: Date.now() - startedAt, conflicts });
        return record;
      }
      conflicts += 1;
      base = record;
    }
    throw new Error('Live game state stayed busy after multiple retries');
  } catch (error) {
    // Scoped controllers count a failed flush once, including outbox/fallback failures.
    telemetry?.recordFailedOperations?.(queuedMutations.map(item => item.id));
    if (!telemetry) recordLiveGameSyncError(error);
    throw error;
  }
}

export async function fetchLiveGameByMatchId(
  client: SupabaseClient,
  matchId: string,
  options?: { groupId: string; signal?: AbortSignal },
): Promise<LiveGameRecord | null> {
  let query = client
    .from('live_games')
    .select('*')
    .eq('match_id', matchId);
  if (options) query = query.eq('group_id', options.groupId);
  if (options?.signal) query = query.abortSignal(options.signal);
  const { data, error } = await query.maybeSingle();
  if (error) throw error;
  return data ? { ...data, state: parseLiveGameState(data.state) } as LiveGameRecord : null;
}

export function subscribeToLiveGame(
  client: SupabaseClient,
  liveGameId: string,
  onChange: (record: LiveGameRecord) => void,
  onStatus?: (status: string) => void,
) {
  const channel = client.channel(`web-live-game:${liveGameId}`).on(
    'postgres_changes',
    { event: 'UPDATE', schema: 'public', table: 'live_games', filter: `id=eq.${liveGameId}` },
    (payload) => {
      const next = payload.new as LiveGameRecord;
      onChange({ ...next, state: parseLiveGameState(next.state) });
    },
  ).subscribe((status) => onStatus?.(status));
  return () => { void client.removeChannel(channel); };
}

export async function cancelLiveGame(client: SupabaseClient, liveGameId: string) {
  const { error } = await client.from('live_games').update({
    status: 'cancelled',
    ended_at: new Date().toISOString(),
  }).eq('id', liveGameId);
  if (error) throw error;
}

export async function finalizeLiveGameAsMatch(client: SupabaseClient, input: {
  liveGameId: string;
  winnerKey: string | null;
  isDraw: boolean;
  winCondition: WinCondition | null;
  endedAt: string;
  players: Array<{
    participantKey: string;
    deckId: string;
    isGuest: boolean;
    userId: string | null;
    guestId: string | null;
  }>;
}) {
  const { data, error } = await client.rpc('finalize_live_game', {
    p_live_game_id: input.liveGameId,
    p_winner_key: input.winnerKey,
    p_is_draw: input.isDraw,
    p_win_condition: input.isDraw ? null : input.winCondition ?? 'other',
    p_ended_at: input.endedAt,
    p_players: input.players.map((player) => ({
      participant_key: player.participantKey,
      deck_id: player.deckId,
      is_guest: player.isGuest,
      user_id: player.userId,
      guest_id: player.guestId,
    })),
  });
  if (error) throw error;
  return data as string;
}

export async function updateLiveGameState(
  client: SupabaseClient,
  liveGameId: string,
  state: LiveGameState,
) {
  const { data, error } = await client.from('live_games').update({ state }).eq('id', liveGameId).select('*').single();
  if (error) throw error;
  return { ...data, state: parseLiveGameState(data.state) } as LiveGameRecord;
}
