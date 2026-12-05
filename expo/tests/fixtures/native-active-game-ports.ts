import {useEffect} from 'react';

type FocusEntry = {setup: () => void | (() => void); cleanup?: void | (() => void)};
let focused = true;
const listeners = new Set<FocusEntry>();
export function useFocusEffect(setup: FocusEntry['setup']) {
  useEffect(() => {
    const entry: FocusEntry = {setup}; listeners.add(entry);
    if (focused) entry.cleanup = setup();
    return () => {if (typeof entry.cleanup === 'function') entry.cleanup(); listeners.delete(entry);};
  }, [setup]);
}
type Read = {id: number; group: string; participant: string; signal?: AbortSignal; release: () => void};
const pending: Read[] = [];
let remote: string | null = 'game-a', hold = false, sequence = 0;
type Local = {record: {status: string}; pendingCancel: boolean; pendingFinalization: object | null};
const journals = new Map<string, Local>();
export const supabase = {};
export function fetchActiveLiveGame(_client: unknown, group: string, participant: string, signal?: AbortSignal) {
  const value = remote ? {id: remote} : null;
  if (!hold) return Promise.resolve(value);
  // Deliberately ignore cancellation at this boundary to test stale-reply guards.
  return new Promise<typeof value>(resolve => {
    const read: Read = {id: ++sequence, group, participant, signal, release: () => {
      pending.splice(pending.indexOf(read), 1); resolve(value);
    }};
    pending.push(read);
  });
}
export async function loadLiveGameOfflineSession(group: string, actor: string) {
  return journals.get(JSON.stringify([actor, group])) ?? null;
}
export const nativeResumePorts = {
  focus: (value: boolean) => {
    if (focused === value) return;
    focused = value;
    for (const entry of listeners) {
      if (value) entry.cleanup = entry.setup();
      else {if (typeof entry.cleanup === 'function') entry.cleanup(); entry.cleanup = undefined;}
    }
  },
  remote: (id: string | null) => {remote = id;},
  hold: (value: boolean) => {hold = value;},
  release: (id?: number) => {
    for (const read of [...pending]) if (id === undefined || read.id === id) read.release();
  },
  local: (state: 'active' | 'pending' | 'finalization' | null, actor = 'alice', group = 'g1') => {
    const key = JSON.stringify([actor, group]);
    if (!state) journals.delete(key);
    else journals.set(key, {record: {status: 'active'}, pendingCancel: state === 'pending', pendingFinalization: state === 'finalization' ? {} : null});
  },
  reads: () => pending.map(({id, group, participant, signal}) => ({id, group, participant, aborted: Boolean(signal?.aborted)})),
};
