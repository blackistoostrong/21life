type Read = { signal?: AbortSignal; id: string | null; resolve: (value: {id: string} | null) => void; done: boolean };
type Channel = { removed: boolean; change?: (payload: {new: {id: string; status: string}}) => void; status?: (value: string) => void };
const reads: Read[] = [];
const channels: Channel[] = [];
let remote: string | null = 'game-a';
let held = false;
export function fetchActiveLiveGame(_client: unknown, _group: string, _actor: string, signal?: AbortSignal) {
  return new Promise<{id: string} | null>(resolve => {
    const read = {signal, id: remote, resolve, done: false}; reads.push(read);
    if (!held) queueMicrotask(() => { read.done = true; resolve(read.id ? {id: read.id} : null); });
  });
}
export const supabase = {
  channel: (_name: string) => {
    const channel: Channel = {removed: false}; channels.push(channel);
    const port = {
      on: (_type: string, _filter: unknown, callback: NonNullable<Channel['change']>) => {channel.change = callback; return port;},
      subscribe: (callback: NonNullable<Channel['status']>) => {channel.status = callback; return port;},
      channel,
    };
    return port;
  },
  removeChannel: (port: {channel: Channel}) => {port.channel.removed = true; return Promise.resolve('ok');},
};
export const activeGamePort = {
  remote: (id: string | null) => {remote = id;},
  hold: (value: boolean) => {held = value;},
  release: () => {for (const read of reads.filter(read => !read.done)) {read.done = true; read.resolve(read.id ? {id: read.id} : null);}},
  terminal: (status = 'ended', index = channels.length - 1, id = 'game-a') => channels[index]?.change?.({new: {id, status}}),
  status: (value: string, index = channels.length - 1) => channels[index]?.status?.(value),
  stats: () => ({reads: reads.length, pending: reads.filter(read => !read.done && !read.signal?.aborted).length,
    channels: channels.filter(channel => !channel.removed).length, totalChannels: channels.length}),
};
