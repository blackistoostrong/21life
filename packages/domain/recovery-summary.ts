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
