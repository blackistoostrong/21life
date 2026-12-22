import type { LiveGameState } from './live-game-types';

const labels = {
  damage: ['Danno', 'Damage'],
  commander_damage: ['Danno comandante', 'Commander damage'],
  infect: ['Veleno', 'Poison'],
  lifegain: ['Vita guadagnata', 'Life gained'],
  elimination: ['Eliminazione', 'Elimination'],
  revive: ['Rientro', 'Revive'],
  correction: ['Correzione', 'Correction'],
};

export function describeLiveActions(state: LiveGameState, language: string) {
  const italian = language === 'it';
  const names = new Map(state.players.map(player => [player.participantKey, player.displayName]));
  const unknown = italian ? 'Non indicato' : 'Unknown';
  return state.events.slice().reverse().map(event => {
    const title = labels[event.type][italian ? 0 : 1];
    const target = names.get(event.targetKey) ?? unknown;
    const source = event.sourceKey ? names.get(event.sourceKey) ?? unknown : unknown;
    const time = new Date(event.occurredAt);
    const change = event.amount == null ? '' : ' · ' + (event.direction === 'decrease' || event.type === 'damage' || event.type === 'commander_damage' ? '−' : '+') + Math.abs(event.amount);
    return {
      id: event.id,
      title: (event.isCorrection && event.type !== 'correction' ? (italian ? 'Annullamento · ' : 'Undo · ') : '') + title + change,
      detail: source + ' → ' + target,
      time: Number.isFinite(time.getTime()) ? time.toLocaleTimeString(language) : '',
    };
  });
}
