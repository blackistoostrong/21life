import { Text } from '@/components/ui/text';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { CompactDeckCard } from '@/components/deck/compact-deck-card';
import { getParticipantDeckSnapshot, getParticipantKey } from '@/lib/arena-participants';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { StatCard } from '@/components/ui/stat-card';
import { CalculationInfo } from '@/components/ui/calculation-info';
import { cardRowGap, colors, spacing } from '@/constants/theme';
import { getPlayerRank } from '@/lib/arena-stats';
import type { ArenaMatch, ArenaProfile, PlayerStats } from '@/lib/types/arena';


type TablePlayersTabProps = {
  language: 'it' | 'en';
  filteredMatchCount: number;
  members: ArenaProfile[];
  playerStats: PlayerStats[];
  matches: ArenaMatch[];
  labels: {
    totalGames: string;
    players: string;
    users: string;
    leaderboard: string;
    playerLeaderboard: string;
    playerLeaderboardHint: string;
    statisticsMethodHint: string;
    noMatchesBody: string;
    games: string;
    wins: string;
    winRate: string;
    guestBadge: string;
    creator: string;
    you: string;
    directInviteTitle: string;
    directInviteHint: string;
    searchUser: string;
    invitationSent: string;
    invitationFailed: string;
  };
  canKickMember: (memberId: string) => boolean;
  onKickMember: (memberId: string, displayName: string) => void;
  onMessage: (message: string, error?: boolean) => void;
};

type Portrait = { name: string; uri: string | null; count: number };

function playerPortraits(matches: ArenaMatch[], players: PlayerStats[]) {
  const counts = new Map<string, Map<string, Portrait>>();
  for (const match of matches) {
    for (const participant of match.match_participants) {
      const key = getParticipantKey(participant);
      const deck = getParticipantDeckSnapshot(participant);
      const name = deck?.commander.trim();
      if (!key || !deck || !name || name === 'Unknown commander') continue;
      const byName = counts.get(key) ?? new Map<string, Portrait>();
      counts.set(key, byName);
      const id = name.toLowerCase();
      const entry = byName.get(id) ?? { name, uri: null, count: 0 };
      entry.count++;
      entry.uri ||= deck.commander_image;
      byName.set(id, entry);
    }
  }
  const portraits = new Map<string, Portrait>();
  for (const player of players) {
    const choices = Array.from(counts.get(player.key)?.values() ?? []);
    const [first, second] = choices.sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
    // Unloaded games could still change the leader.
    const unseen = player.gamesPlayed - choices.reduce((sum, item) => sum + item.count, 0);
    if (first && unseen >= 0 && first.count >= (second?.count ?? 0) + unseen) {
      portraits.set(player.key, first);
    }
  }
  return portraits;
}

function PlayerBackdrop({ id }: { id: string }) {
  const tone = Array.from(id).reduce((sum, char) => sum + char.charCodeAt(0), 0) % 4;
  return (
    <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" viewBox="0 0 360 96" preserveAspectRatio="xMidYMid slice">
      <Rect width="360" height="96" fill={['#26755c', '#5054a0', '#915434', '#2e678e'][tone]} />
      {[36, 44, 66, 70, 96].map(r => <Circle key={r} cx="254" cy="48" r={r} stroke="#fff" opacity={0.45} fill="none" />)}
      <Path d="M254 -15 L273 29 L317 48 L273 67 L254 111 L235 67 L191 48 L235 29Z" fill="#fff" opacity={0.23} />
      <Path d="M254 4 L267 35 L298 48 L267 61 L254 92 L241 61 L210 48 L241 35Z" stroke="#fff" fill="none" />
    </Svg>
  );
}

export function TablePlayersTab({
  language,
  filteredMatchCount,
  members,
  playerStats,
  matches,
  labels,
}: TablePlayersTabProps) {
  const portraits = useMemo(() => playerPortraits(matches, playerStats), [matches, playerStats]);
  const italian = language === 'it';
  const number = useMemo(() => new Intl.NumberFormat(language), [language]);
  const percent = useMemo(() => new Intl.NumberFormat(language, { style: 'percent' }), [language]);
  const playerRanks = useMemo(
    () => playerStats.map((_, index) => getPlayerRank(playerStats, index)),
    [playerStats],
  );

  return (
    <View style={styles.section}>
      <View style={styles.summaryRow}>
        <StatCard compact label={labels.totalGames} value={filteredMatchCount} />
        <StatCard compact label={labels.players} value={members.length} />
      </View>

      <View>
        <CalculationInfo title={labels.playerLeaderboard} paragraphs={[labels.statisticsMethodHint]} />
        <Text style={styles.leaderboardHint}>{labels.playerLeaderboardHint}</Text>
      </View>

      {playerStats.length === 0 ? (
        <Text style={styles.emptyBody}>{labels.noMatchesBody}</Text>
      ) : (
        <View style={styles.leaderboardList}>
          {playerStats.map((stats, index) => {
            const rank = playerRanks[index] ?? index + 1;
            const hasRate = stats.decisiveGames > 0;
            const rate = hasRate ? percent.format(stats.winRate / 100) : null;
            const games = italian
              ? (stats.gamesPlayed === 1 ? 'partita' : 'partite')
              : (stats.gamesPlayed === 1 ? 'game' : 'games');
            const breakdown = [
              [stats.wins, italian ? 'V' : 'W'],
              [stats.losses, italian ? 'S' : 'L'],
              [stats.draws, italian ? 'P' : 'D'],
            ].map(([count, initial]) => number.format(Number(count)) + initial).join(' · ');
            const resultLabel = italian
              ? `${stats.wins} vittorie, ${stats.losses} sconfitte, ${stats.draws} pareggi`
              : `${stats.wins} wins, ${stats.losses} losses, ${stats.draws} draws`;

            const portrait = portraits.get(stats.key);
            const role = stats.isGuest ? labels.guestBadge : (italian ? 'Giocatore' : 'Player');
            const position = (italian ? 'Posizione ' : 'Rank ') + number.format(rank);
            const total = number.format(stats.gamesPlayed) + ' ' + games;
            const unrated = italian ? 'Nessun esito decisivo' : 'No decisive results';
            return (
              <CompactDeckCard
                key={stats.key}
                artUri={portrait?.uri}
                backdrop={portrait ? undefined : <PlayerBackdrop id={stats.key} />}
                eyebrow={role}
                playerCard
                title={stats.displayName}
                commander={portrait?.name}
                meta={total + ' · ' + breakdown}
                badge={number.format(rank)}
                gamesPlayed={stats.gamesPlayed}
                wins={stats.wins}
                accessibilityLabel={[position, stats.displayName, role, total, resultLabel,
                  rate ? labels.winRate + ' ' + rate : unrated].filter(Boolean).join(', ')}
                trailing={<Text style={styles.playerWinRate}>{rate ?? '—'}</Text>}
              />
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.lg,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: cardRowGap,
  },
  leaderboardHint: { color: colors.muted, fontSize: 13, lineHeight: 18 },
  leaderboardList: { gap: spacing.xs },
  playerWinRate: { color: '#fff', fontWeight: '800', fontSize: 18, fontVariant: ['tabular-nums'] },
  emptyBody: {
    color: colors.muted,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
  },
});
