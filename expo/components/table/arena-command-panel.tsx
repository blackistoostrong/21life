import { Text } from '@/components/ui/text';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/button';
import { PanelWithActions } from '@/components/ui/panel-with-actions';
import { BrandIcon } from '@/components/ui/brand-icon';
import { colors, spacing, radii } from '@/constants/theme';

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
      style={styles.panel}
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
      <View style={styles.heading}>
        <View style={styles.groupMark}><BrandIcon name="playgroup" size={28} color={colors.primary} /></View>
        <Text style={styles.name} accessibilityRole="header">{name}</Text>
      </View>
      {description ? <Text style={styles.description}>{description}</Text> : null}
      <View style={styles.details}>
        {season ? <View style={styles.season} accessibilityLabel={season.label}><Ionicons name="calendar-outline" size={18} color={colors.primary} /><View style={styles.seasonCopy}><Text style={styles.seasonTitle}>{season.title}</Text><Text style={styles.seasonDates}>{season.dates}</Text></View></View> : null}
        <View style={styles.invite}><Ionicons name="key-outline" size={15} color={colors.muted} /><Text style={styles.inviteMeta}>{labels.invite}: <Text style={styles.inviteCode}>{inviteCode}</Text></Text></View>
      </View>
    </PanelWithActions>
  );
}

const styles = StyleSheet.create({
  panel: { backgroundColor: colors.primarySurface, borderColor: colors.borderAccent },
  heading: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  groupMark: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  name: {
    flex: 1,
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
    color: colors.muted,
    fontSize: 12,
    fontWeight: '600',
  },
  details: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.md, marginTop: spacing.sm },
  invite: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexShrink: 1 },
  inviteCode: { color: colors.primaryLight, fontWeight: '700' },
  season: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.card, borderRadius: radii.md, padding: spacing.md, maxWidth: '100%' },
  seasonCopy: { flex: 1, gap: 2 },
  seasonTitle: { color: colors.foreground, fontSize: 13, fontWeight: '800' },
  seasonDates: { color: colors.muted, fontSize: 12 },
  playButton: {
    flexGrow: 1.12, flexBasis: 148,
    minHeight: 54,
  },
  recordButton: {
    flexGrow: 1, flexBasis: 148,
    minHeight: 54,
  },
});
