import { Text } from '@/components/ui/text';
import { useMemo } from 'react';
import { StyleSheet, View, type DimensionValue } from 'react-native';
import { PhyrexianPanel } from '@/components/ui/phyrexian-panel';
import { StatCard } from '@/components/ui/stat-card';
import { CalculationInfo } from '@/components/ui/calculation-info';
import { cardRowGap, colors, radii, spacing } from '@/constants/theme';
import { getPlayerRank } from '@/lib/arena-stats';
import type { ArenaProfile, PlayerStats } from '@/lib/types/arena';


type TablePlayersTabProps = {
  language: 'it' | 'en';
  filteredMatchCount: number;
  members: ArenaProfile[];
  playerStats: PlayerStats[];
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

export function TablePlayersTab({
  language,
  filteredMatchCount,
  members,
  playerStats,
  labels,
  canKickMember,
  onKickMember,
  onMessage,
}: TablePlayersTabProps) {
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

      <PhyrexianPanel style={styles.leaderboardCard}>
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

              return (
                <View key={stats.key} style={styles.playerRow}>
                  <View style={[styles.rank, rank === 1 && hasRate && styles.rankFirst]}>
                    <Text accessibilityLabel={italian ? `Posizione ${rank}` : `Rank ${rank}`}
                      style={[styles.rankText, rank === 1 && hasRate && styles.rankTextFirst]}>
                      {number.format(rank)}
                    </Text>
                  </View>
                  <View style={styles.playerInfo}>
                    <View style={styles.playerTitleRow}>
                      <Text style={styles.playerName}>{stats.displayName}</Text>
                      {stats.isGuest && <Text style={styles.guestBadge}>{labels.guestBadge}</Text>}
                    </View>
                    {hasRate && <View style={{height: 5, borderRadius: 3, backgroundColor: colors.surfaceTrack, overflow: "hidden"}}>
                      <View style={{height: 5, borderRadius: 3, width: (stats.winRate + "%") as DimensionValue, backgroundColor: rank === 1 ? colors.primary : colors.primaryMuted}} />
                    </View>}
                    <View style={styles.playerDetails}>
                      <Text style={styles.playerMeta}>{number.format(stats.gamesPlayed)} {games}</Text>
                      <Text style={styles.playerMeta} accessibilityLabel={resultLabel}>{breakdown}</Text>
                    </View>
                    {!rate && <Text style={styles.unrated}>{italian ? "Nessun esito decisivo" : "No decisive results"}</Text>}
                  </View>
                  {rate && <Text style={styles.playerWinRate} accessibilityLabel={labels.winRate + " " + rate}>{rate}</Text>}
                </View>
              );
            })}
          </View>
        )}
      </PhyrexianPanel>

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
  leaderboardCard: {
    gap: spacing.md,
  },
  leaderboardHint: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 18,
  },
  leaderboardList: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.borderSoft,
  },
  playerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.borderSoft,
  },
  rank: {
    minWidth: 32,
    minHeight: 32,
    paddingHorizontal: 6,
    paddingVertical: 4,
    borderRadius: radii.md,
    backgroundColor: colors.primarySurface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankFirst: {
    backgroundColor: colors.primary,
  },
  rankText: {
    color: colors.primaryMuted,
    fontWeight: '700',
    fontSize: 14,
  },
  rankTextFirst: {
    color: colors.primaryForeground,
  },
  playerInfo: {
    flex: 1,
    minWidth: 0,
    gap: 5,
  },
  playerTitleRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
    flexWrap: 'wrap',
  },
  playerName: {
    color: colors.foreground,
    fontWeight: '700',
    fontSize: 15,
    flexShrink: 1,
  },
  guestBadge: {
    color: colors.amber,
    fontSize: 12,
    fontWeight: '600',
  },
  playerDetails: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    columnGap: 10,
    rowGap: 3,
  },
  playerMeta: {
    color: colors.muted,
    fontSize: 13,
    flexShrink: 1,
  },
  playerWinRate: {
    color: colors.primaryMuted,
    fontWeight: '700',
    fontSize: 18, fontVariant: ['tabular-nums'],
  },
  unrated: {
    color: colors.muted,
    fontSize: 12,
    flexShrink: 1,
  },
  emptyBody: {
    color: colors.muted,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
  },
});
