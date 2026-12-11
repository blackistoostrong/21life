export const TELEMETRY_MAX_INTEGER = 2_147_483_647;
export type LiveGameTelemetryError = 'AUTHENTICATION_REQUIRED' | 'PERMISSION_DENIED' | 'VERSION_CONFLICT' | 'TIMEOUT' | 'NETWORK_UNAVAILABLE' | 'SYNC_FAILED';
export type TelemetryQueue = {
  record: { created_at: string } | null;
  needsCreate: boolean;
  mutations: readonly { mutation: { occurredAt?: string } }[];
  pendingFinalization: { endedAt: string } | null;
  pendingCancel: boolean;
};
export type TelemetryOutbox = {
  serverRecord: { created_at: string };
  needsCreate: boolean;
  mutations: readonly { mutation: { occurredAt?: string } }[];
  finalization: { endedAt: string } | null;
  cancel: boolean;
};

/** Use persisted event times. Missing legacy/cancel times stay explicitly unknown. */
export function liveGameQueueTelemetry(current: TelemetryQueue, outbox: readonly TelemetryOutbox[] = []) {
  const times: Array<string | undefined> = [];
  const add = (queue: TelemetryQueue) => {
    if (queue.needsCreate) times.push(queue.record?.created_at);
    for (const item of queue.mutations) times.push(item.mutation.occurredAt);
    if (queue.pendingFinalization) times.push(queue.pendingFinalization.endedAt);
    if (queue.pendingCancel) times.push(undefined);
  };
  add(current);
  for (const archived of outbox) add({ record: archived.serverRecord, needsCreate: archived.needsCreate,
    mutations: archived.mutations, pendingFinalization: archived.finalization, pendingCancel: archived.cancel });
  const parsed = times.map(value => value ? Date.parse(value) : NaN);
  return { pendingOperations: Math.min(times.length, TELEMETRY_MAX_INTEGER),
    oldestQueuedAt: parsed.length && parsed.every(Number.isFinite) ? parsed.reduce((oldest, value) => Math.min(oldest, value), Infinity) : null };
}

/** Persist allow-listed categories, never an arbitrary message containing game data. */
export function classifyLiveGameTelemetryError(error: unknown): LiveGameTelemetryError {
  const value = error && typeof error === 'object' ? error as { code?: unknown; status?: unknown; message?: unknown; name?: unknown } : {};
  const code = String(value.code ?? '');
  const message = String(value.message ?? '');
  if (value.status === 401 || ['PGRST301','PGRST302','PGRST303','bad_jwt','session_not_found'].includes(code)) return 'AUTHENTICATION_REQUIRED';
  if (value.status === 403 || code === '42501') return 'PERMISSION_DENIED';
  if (value.status === 409 || ['40001','PT409'].includes(code)) return 'VERSION_CONFLICT';
  if (value.name === 'TimeoutError' || /timed?\s*out|timeout|deadline/i.test(message)) return 'TIMEOUT';
  if (/network|fetch failed|failed to fetch|offline/i.test(message)) return 'NETWORK_UNAVAILABLE';
  return 'SYNC_FAILED';
}
