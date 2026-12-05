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
let remote: string | null = 'game-a', hold = false, fail = false, sequence = 0;
type Local = {record: {id: string; status: string}; pendingCancel: boolean; pendingFinalization: object | null};
const journals = new Map<string, Local>();
type Channel = {id: string; removed: boolean; event?: (payload: {new: {id: string; status: string}}) => void; status?: (value: string) => void;
  on: (_name: string, _filter: unknown, callback: NonNullable<Channel['event']>) => Channel;
  subscribe: (callback: NonNullable<Channel['status']>) => Channel};
const channels: Channel[] = [];
export const supabase = {
  channel: (topic: string) => {
    const channel: Channel = {id: topic.split(':')[1], removed: false,
      on: (_name, _filter, callback) => {channel.event = callback; return channel;},
      subscribe: callback => {channel.status = callback; return channel;}};
    channels.push(channel); return channel;
  },
  removeChannel: async (channel: Channel) => {channel.removed = true;},
};
export function fetchActiveLiveGame(_client: unknown, group: string, participant: string, signal?: AbortSignal) {
  if (fail) return Promise.reject(new Error('Network unavailable'));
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
  fail: (value: boolean) => {fail = value;},
  release: (id?: number) => {
    for (const read of [...pending]) if (id === undefined || read.id === id) read.release();
  },
  local: (state: 'active' | 'pending' | 'finalization' | null, actor = 'alice', group = 'g1', id = 'local-game') => {
    const key = JSON.stringify([actor, group]);
    if (!state) journals.delete(key);
    else journals.set(key, {record: {id, status: 'active'}, pendingCancel: state === 'pending', pendingFinalization: state === 'finalization' ? {} : null});
  },
  terminal: (status = 'ended', index?: number, id?: string) => {
    const channel = index === undefined ? channels.filter(channel => !channel.removed).at(-1) : channels[index];
    channel?.event?.({new: {id: id ?? channel.id, status}});
  },
  status: (value: string, index?: number) => {
    const channel = index === undefined ? channels.filter(channel => !channel.removed).at(-1) : channels[index];
    channel?.status?.(value);
  },
  channels: () => channels.map(channel => ({id: channel.id, removed: channel.removed})),
  reads: () => pending.map(({id, group, participant, signal}) => ({id, group, participant, aborted: Boolean(signal?.aborted)})),
};
