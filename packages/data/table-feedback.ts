export const feedbackLabels = {
  it: ['Un mazzo ha dominato', 'Poco equilibrata', 'Abbastanza equilibrata', 'Equilibrata', 'Molto equilibrata'],
  en: ['One deck dominated', 'Mostly one-sided', 'Fairly balanced', 'Balanced', 'Very balanced'],
};
export type FeedbackKey = { account: string; group: string; live: string };
export type Vote = FeedbackKey & { rating: number | null; revision: number; pending: boolean; conflict?: boolean; locked?: boolean };
type StoragePort = {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
  getAllKeys(): Promise<readonly string[]>;
};
type RemoteVote = { revision: number; rating: number | null; editable: boolean };
type Send = (vote: Vote, match: string) => Promise<number | RemoteVote>;
const prefix = (account: string) => '21life:feedback:v1:' + encodeURIComponent(account) + ':';
const key = (scope: FeedbackKey) => prefix(scope.account) + encodeURIComponent(scope.group) + ':' + encodeURIComponent(scope.live);

export function createFeedbackQueue(storage: StoragePort, send: Send, findMatch?: (scope: FeedbackKey) => Promise<string | null>) {
  const flights = new Map<string, Promise<unknown>>();
  function exclusive<T>(scope: FeedbackKey, work: () => Promise<T>) {
    const id = key(scope);
    const next = (flights.get(id) ?? Promise.resolve()).then(work, work);
    flights.set(id, next);
    const done = () => { if (flights.get(id) === next) flights.delete(id); };
    void next.then(done, done);
    return next;
  }
  async function read(scope: FeedbackKey): Promise<Vote | null> {
    const raw = await storage.getItem(key(scope));
    if (!raw) return null;
    const vote = JSON.parse(raw) as Vote;
    if (key(vote) !== key(scope)) throw Error('FEEDBACK_SCOPE');
    return vote;
  }
  async function flush(scope: FeedbackKey) {
    const vote = await read(scope);
    if (!vote?.pending) return vote;
    let match = await storage.getItem(key(scope) + ':match');
    if (!match && findMatch) {
      match = await findMatch(scope).catch(() => null);
      if (match) await storage.setItem(key(scope) + ':match', match);
    }
    if (!match) return vote;
    const result = await send(vote, match);
    // A newer server revision wins. Only an explicit new choice can replace it.
    const saved: Vote = typeof result === 'number'
      ? { ...vote, revision:result, pending:false }
      : { ...vote, revision:result.revision, rating:result.rating, pending:false,
          conflict:vote.rating !== result.rating, locked:!result.editable };
    await storage.setItem(key(scope), JSON.stringify(saved));
    return saved;
  }
  return {
    read,
    link(scope: FeedbackKey, match: string) {
      return exclusive(scope, async () => {
        await storage.setItem(key(scope) + ':match', match);
      }).then(() => {
        void exclusive(scope, () => flush(scope)).catch(() => undefined);
      });
    },
    save(scope: FeedbackKey, rating: number | null, revision = 0) {
      return exclusive(scope, async () => {
        const previous = await read(scope);
        const vote = { ...scope, rating, revision: Math.max(previous?.revision ?? 0, revision), pending: true };
        await storage.setItem(key(scope), JSON.stringify(vote));
        return flush(scope);
      });
    },
    discard(scope: FeedbackKey) {
      return exclusive(scope, async () => {
        await storage.removeItem(key(scope));
        await storage.removeItem(key(scope) + ':match');
      });
    },
    async retry(account: string) {
      const keys = await storage.getAllKeys();
      for (const id of keys) {
        if (!id.startsWith(prefix(account)) || id.endsWith(':match')) continue;
        try {
          const raw = await storage.getItem(id);
          if (!raw) continue;
          const vote = JSON.parse(raw) as Vote;
          if (vote.account === account && vote.pending && key(vote) === id)
            await exclusive(vote, () => flush(vote));
        } catch { /* Leave this vote pending without blocking other matches. */ }
      }
    },
  };
}
