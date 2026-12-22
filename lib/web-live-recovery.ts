import { createWebLiveCommandClient } from './web-live-command-client';
import { applyQueuedLiveGameMutations, cancelLiveGame, ensureLiveGameCreated, finalizeLiveGameAsMatch } from './live-game-service';
import { clearWebLiveGameJournal, loadWebLiveGameJournal, saveWebLiveGameJournal, type WebLiveGameJournal } from './live-game-offline';
import { webJournalHasPendingOperations } from './live-game-journal-contract';
import { LIVE_GAME_SYNC_BATCH_SIZE } from './live-game-sync-policy';
import { feedback } from './table-feedback';

const running = new Set<string>();

export async function recoverSavedGame(account: string, saved: WebLiveGameJournal, signal: AbortSignal) {
  const {group_id: group, id: live} = saved.record;
  if (saved.serverRecord.id !== live || saved.serverRecord.group_id !== group) throw Error("JOURNAL_CHANGED");
  if (running.has(live) || !webJournalHasPendingOperations(saved)) return;
  running.add(live);
  try {
    let expected = saved;
    const check = () => {
      signal.throwIfAborted();
      const current = loadWebLiveGameJournal(group, account);
      if (current.error || JSON.stringify(current.journal) !== JSON.stringify(expected)) throw Error('JOURNAL_CHANGED');
    };
    const {client, accessToken} = await createWebLiveCommandClient(account, signal);
    check();
    let server = saved.serverRecord;
    if (saved.needsCreate) {
      server = await ensureLiveGameCreated(client, server);
      check();
    }
    const queue = [...saved.mutations];
    const checkpoint = () => {
      check();
      if (!saveWebLiveGameJournal(group, {...saved, serverRecord:server, needsCreate:false, mutations:queue,
        record: queue.length ? saved.record : server}, account).ok) throw Error('WRITE_FAILED');
      const current = loadWebLiveGameJournal(group, account).journal;
      if (!current || current.record.id !== live || current.mutations.length !== queue.length ||
          current.serverRecord.state.version !== server.state.version) throw Error('JOURNAL_CHANGED');
      expected = current;
    };
    while (queue.length) {
      if (server.status !== 'active') throw Error('GAME_CLOSED');
      const batch = queue.slice(0, LIVE_GAME_SYNC_BATCH_SIZE);
      server = await applyQueuedLiveGameMutations(client, server, batch);
      queue.splice(0, batch.length);
      checkpoint();
    }
    check();
    if (saved.pendingFinalization) {
      const match = await finalizeLiveGameAsMatch(client, {liveGameId:live, ...saved.pendingFinalization});
      if (!match) throw Error('MATCH_UNCONFIRMED');
      await feedback.link({account, group, live}, match).catch(() => undefined);
      void fetch('/api/notifications/match-completed', {method:'POST', headers:{Authorization:'Bearer ' + accessToken,
        'Content-Type':'application/json'}, body:JSON.stringify({matchId:match})}).catch(() => undefined);
    } else if (saved.pendingCancel) {
      await cancelLiveGame(client, live);
    } else {
      if (saved.needsCreate && !saved.mutations.length) checkpoint();
      return;
    }
    check();
    if (!clearWebLiveGameJournal(group,account,live,expected).ok) throw Error('JOURNAL_CHANGED');
  } finally {
    running.delete(live);
  }
}
