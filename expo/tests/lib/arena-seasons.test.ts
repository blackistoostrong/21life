import { describe, expect, it } from 'vitest';
import { getArenaSeasonArchiveHighlights, type ArenaSeasonArchive } from '@/lib/arena-seasons';

const season: ArenaSeasonArchive = {
  id: 'season', seasonStart: '2026-01-01', seasonEnd: '2027-01-01',
  resetMonth: 1, archivedAt: '2027-01-01T00:00:00Z', summary: {},
};

describe('archived deck usage on mobile', () => {
  it('handles older archives without deck totals', () => {
    expect(getArenaSeasonArchiveHighlights(season).mostPlayedDecks).toEqual([]);
  });

  it('counts draws and single appearances, sorting tied names by commander', () => {
    const decks = [
      { deck_name: 'Tokens', commander: 'Rhys', games_played: 1 },
      { deck_name: 'Control', commander: 'Urza', games_played: 7, draws: 7 },
      { deck_name: 'Tokens', commander: 'Adeline', games_played: 1 },
      { deck_name: 'Unused', games_played: 0 },
      { deck_name: 'Combo', commander: 'Breya', games_played: 5, wins: 5 },
    ];
    const result = getArenaSeasonArchiveHighlights({ ...season, summary: { decks } });
    expect(result.mostPlayedDecks.map(deck => deck.commander)).toEqual(['Urza', 'Breya', 'Adeline', 'Rhys']);
    expect(result.topDecks.map(deck => deck.commander)).toEqual(['Breya', 'Urza']);
  });
});
