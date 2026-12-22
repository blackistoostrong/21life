import type { LiveGameRecord } from './live-game-types';

export function recoverySummary(record: LiveGameRecord, language: string,
  action: 'finish' | 'cancel' | 'create' | 'update' | 'resume') {
  const labels = {
    finish: ['Risultato', 'Result'], cancel: ['Annullamento', 'Cancellation'],
    create: ['Creazione', 'Creation'], update: ['Modifiche', 'Changes'], resume: ['In corso', 'In progress'],
  };
  const time = new Date(record.started_at || record.created_at);
  return [
    labels[action][language === 'it' ? 0 : 1],
    Number.isFinite(time.getTime()) ? time.toLocaleString(language) : record.id,
    record.state.players.map(player => player.displayName).join(', '),
  ].filter(Boolean).join(' · ');
}

export function lastServerUpdate(record: LiveGameRecord, needsCreate: boolean, it: boolean) {
  const time = Date.parse(record.updated_at);
  if (needsCreate || !Number.isFinite(time)) return it ? 'Nessuna conferma dal server' : 'No server confirmation yet';
  return (it ? 'Ultima versione server · ' : 'Last server version · ') +
    new Date(time).toLocaleString(it ? 'it-IT' : 'en-GB');
}

// Unknown participants are a dependency, not evidence that the tables are disjoint.
export function nextIndependent<T extends {serverRecord: LiveGameRecord}>(queue: readonly T[], failed: Set<string>) {
  const waiting: LiveGameRecord[] = [];
  for (const item of queue) {
    const record = item.serverRecord;
    const keys = new Set(record.state.players.map(p => p.participantKey));
    const blocked = failed.has(record.id) || waiting.some(earlier =>
      earlier.group_id === record.group_id && (!keys.size || !earlier.state.players.length ||
        earlier.state.players.some(p => keys.has(p.participantKey))));
    if (!blocked) return item;
    waiting.push(record);
  }
  return undefined;
}

export function syncDetails(snapshot: {serverRecord: LiveGameRecord | null; needsCreate: boolean},
  pending: number, online: boolean, it: boolean) {
  return [
    online ? (it ? 'Rete disponibile' : 'Online') : (it ? 'Rete assente' : 'Offline'),
    (it ? 'Operazioni in attesa · ' : 'Pending operations · ') + pending,
    snapshot.serverRecord ? lastServerUpdate(snapshot.serverRecord, snapshot.needsCreate, it) : '',
  ].filter(Boolean);
}
