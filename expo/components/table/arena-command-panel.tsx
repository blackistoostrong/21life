import { Text } from '@/components/ui/text';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/button';
import { PanelWithActions } from '@/components/ui/panel-with-actions';
import { colors } from '@/constants/theme';

type ArenaCommandPanelProps = {
  name: string;
  description?: string | null;
  inviteCode: string;
  season?: { title: string; dates: string; label: string };
  labels: {
    invite: string;
    playGame: string;
    recordBattle: string;
  };
  onPlayGame: () => void;
  onRecordBattle: () => void;
};

export function ArenaCommandPanel({
  name,
  description,
  inviteCode,
  season,
  labels,
  onPlayGame,
  onRecordBattle,
}: ArenaCommandPanelProps) {
  return (
    <PanelWithActions
      variant="strong"
      actions={(
        <>
          <Button
            label={labels.playGame}
            onPress={onPlayGame}
            icon="play"
            style={styles.playButton}
          />
          <Button
            label={labels.recordBattle}
            size="sm"
            variant="outline"
            icon="create-outline"
            onPress={onRecordBattle}
            style={styles.recordButton}
          />
        </>
      )}
    >
      <Text style={styles.name}>{name}</Text>
      {description ? <Text style={styles.description}>{description}</Text> : null}
      {season ? <View style={styles.season} accessibilityLabel={season.label}><Ionicons name="calendar-outline" size={17} color={colors.muted} /><View style={styles.seasonCopy}><Text style={styles.seasonTitle}>{season.title}</Text><Text style={styles.seasonDates}>{season.dates}</Text></View></View> : null}
      <Text style={styles.inviteMeta}>{labels.invite}: {inviteCode}</Text>
    </PanelWithActions>
  );
}

const styles = StyleSheet.create({
  name: {
    color: colors.foreground,
    fontSize: 26,
    fontWeight: '700',
  },
  description: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
  },
  inviteMeta: {
    color: colors.primaryMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  season: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  seasonCopy: { flex: 1, gap: 2 },
  seasonTitle: { color: colors.foreground, fontSize: 13, fontWeight: '800' },
  seasonDates: { color: colors.muted, fontSize: 12 },
  playButton: {
    flex: 1.12,
    minHeight: 54,
  },
  recordButton: {
    flex: 1,
    minHeight: 54,
  },
});
