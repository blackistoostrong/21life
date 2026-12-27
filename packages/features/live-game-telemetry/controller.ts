import { classifyLiveGameTelemetryError, liveGameQueueTelemetry, TELEMETRY_MAX_INTEGER,
  type TelemetryQueue, type TelemetryOutbox } from '../../domain/live-game-telemetry';
import { withRequestDeadline } from '../../data/request-deadline';

export const LIVE_GAME_TELEMETRY_RETENTION_DAYS = 14;
export const LIVE_GAME_TELEMETRY_PERSIST_INTERVAL_MS = 60_000;
export interface LiveGameTelemetrySnapshot {
  mutationSyncs: number; versionConflicts: number; failedSyncs: number;
  maxQueueDepth: number; slowestSyncMs: number; lastError: string | null;
  pendingOperations: number; queueAgeMs: number | null; maxQueueAgeMs: number | null;
}
type Result = { error: unknown };
export type LiveGameTelemetryClient = { from: (table: 'live_game_telemetry') => {
  upsert: (values: Record<string, unknown>, options: { onConflict: string }) => PromiseLike<Result> & {
    abortSignal?: (signal: AbortSignal) => PromiseLike<Result>;
  };
} };
type Persistence = {
  userId: string; liveGameId: string | null; sessionId: string; platform: 'web' | 'expo';
  clientVersion: string; clientOs: 'web' | 'android' | 'ios';
  force?: boolean; now?: number; isCurrent?: () => boolean;
};
const integer = (value: number) => Number.isFinite(value) ? Math.min(TELEMETRY_MAX_INTEGER, Math.max(0, Math.round(value))) : 0;
export function shouldPersistLiveGameTelemetry(input: { lastPersistedAt: number; now: number; force?: boolean }) {
  return Boolean(input.force) || input.lastPersistedAt === 0 || input.now - input.lastPersistedAt >= LIVE_GAME_TELEMETRY_PERSIST_INTERVAL_MS;
}

/** Private counters and throttling for one account/group opening, never a global user cache. */
export function createLiveGameTelemetry() {
  const metrics = { mutationSyncs: 0, versionConflicts: 0, failedSyncs: 0, maxQueueDepth: 0,
    slowestSyncMs: 0, lastError: null as string | null };
  const failedOperations = new Set<string>();
  const recoveredOperations = new Set<string>();
  let queue = { pendingOperations: 0, oldestQueuedAt: null as number | null };
  let maxAge: number | null = null;
  let owner: string | null = null;
  let lastPersistedAt = 0, lastSignature = '', lastRecovered = 0;
  let inFlight: Promise<boolean> | null = null;
  const age = (now: number) => queue.pendingOperations === 0 ? 0
    : queue.oldestQueuedAt === null || queue.oldestQueuedAt > now ? null : integer(now - queue.oldestQueuedAt);
  const measure = (now: number) => { const value = age(now); if (value !== null) maxAge = Math.max(maxAge ?? 0, value); return value; };
  const snapshot = (now = Date.now()): LiveGameTelemetrySnapshot => ({ ...metrics,
    pendingOperations: queue.pendingOperations, queueAgeMs: measure(now), maxQueueAgeMs: maxAge });
  const api = {
    recordQueueDepth(depth: number) { metrics.maxQueueDepth = Math.max(metrics.maxQueueDepth, integer(depth)); },
    observeQueue(current: TelemetryQueue, outbox: readonly TelemetryOutbox[] = [], now = Date.now()) {
      measure(now); queue = liveGameQueueTelemetry(current, outbox); measure(now);
      api.recordQueueDepth(queue.pendingOperations);
    },
    recordMutationSync(input: { durationMs: number; conflicts: number; failed?: boolean }) {
      metrics.mutationSyncs = integer(metrics.mutationSyncs + Number(!input.failed));
      metrics.failedSyncs = integer(metrics.failedSyncs + Number(Boolean(input.failed)));
      metrics.versionConflicts = integer(metrics.versionConflicts + integer(input.conflicts));
      metrics.slowestSyncMs = Math.max(metrics.slowestSyncMs, integer(input.durationMs));
    },
    recordFailedOperations(ids: string[]) {
      for (const id of ids) {
        if (!recoveredOperations.has(id)) failedOperations.add(id);
      }
    },
    recordConfirmedOperations(ids: string[]) {
      for (const id of ids) {
        if (failedOperations.delete(id)) recoveredOperations.add(id);
      }
    },
    recordError(error: unknown) { metrics.failedSyncs = integer(metrics.failedSyncs + 1); metrics.lastError = classifyLiveGameTelemetryError(error); },
    getSnapshot: snapshot,
    persist(client: LiveGameTelemetryClient, input: Persistence): Promise<boolean> {
      const current = input.isCurrent ?? (() => true);
      if (!current()) return Promise.resolve(false);
      if (!/^\d+\.\d+\.\d+(?:[-+][a-zA-Z0-9.-]+)?$/.test(input.clientVersion) || input.clientVersion.length > 32) return Promise.reject(new Error('Invalid telemetry client version'));
      const key = [input.userId, input.sessionId, input.platform, input.clientOs, input.clientVersion].join(':');
      if (owner && owner !== key) return Promise.reject(new Error('Telemetry owner mismatch'));
      owner = key;
      if (inFlight) return inFlight;
      const now = input.now ?? Date.now();
      const value = snapshot(now);
      const recovered = recoveredOperations.size;
      const signature = JSON.stringify({ liveGameId: input.liveGameId, value, recovered });
      if (!shouldPersistLiveGameTelemetry({ now, lastPersistedAt, force: input.force || recovered > lastRecovered }) || signature === lastSignature) return Promise.resolve(false);
      const write = (async () => {
        const { error } = await withRequestDeadline({ abortSignal: signal => {
          if (!current()) throw new Error('Telemetry owner expired');
          const query = client.from('live_game_telemetry').upsert({ user_id: input.userId,
            live_game_id: input.liveGameId, session_id: input.sessionId, client_platform: input.platform,
            client_version: input.clientVersion, client_os: input.clientOs,
            mutation_syncs: value.mutationSyncs, version_conflicts: value.versionConflicts,
            failed_syncs: value.failedSyncs, max_queue_depth: value.maxQueueDepth, slowest_sync_ms: value.slowestSyncMs,
            ...(recovered ? { recovered_operations: recovered } : {}),
            last_error: value.lastError, pending_operations: value.pendingOperations,
            queue_age_ms: value.queueAgeMs, max_queue_age_ms: value.maxQueueAgeMs,
            updated_at: new Date(now).toISOString() }, { onConflict: 'user_id,session_id' });
          return query.abortSignal ? query.abortSignal(signal) : query;
        } }, 10_000);
        if (error) throw error;
        if (!current()) return false;
        lastSignature = signature; lastPersistedAt = now; lastRecovered = recovered; return true;
      })();
      inFlight = write.finally(() => { inFlight = null; });
      return inFlight;
    },
  };
  return api;
}
export type LiveGameTelemetry = ReturnType<typeof createLiveGameTelemetry>;
export type LiveGameTelemetryRecorder = Pick<LiveGameTelemetry, 'recordMutationSync' | 'recordError'> &
  Partial<Pick<LiveGameTelemetry, 'recordFailedOperations' | 'recordConfirmedOperations'>>;
