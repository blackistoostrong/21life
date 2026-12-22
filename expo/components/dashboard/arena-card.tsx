import { Text } from '@/components/ui/text';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { PlaygroupResume } from './playgroup-resume';
import { BrandIcon } from '@/components/ui/brand-icon';
import { Ionicons } from '@expo/vector-icons';
import { PhyrexianPanel } from '@/components/ui/phyrexian-panel';
import { colors, spacing, touch } from '@/constants/theme';
import type { ArenaGroup } from '@/lib/types/group';

type ArenaCardProps = {
  group: ArenaGroup;
  featured?: boolean;
  accountId?: string;
  arenaLabel: string;
  playersLabel: string;
  tableLabel: string;
  createdLabel: string;
  openHint: string;
  openLabel: string;
  onOpen: () => void;
  formatDate: (date: string) => string;
};

export function ArenaCard({ group, accountId, featured = false, openLabel, playersLabel, onOpen }: ArenaCardProps) {
  const router = useRouter();
  const ink = featured ? colors.primaryForeground : colors.foreground;
  return <PhyrexianPanel variant="strong" style={[styles.panel, featured && styles.featured]}>
    <View style={styles.header}>
      <BrandIcon name="playgroup" size={featured ? 32 : 24} color={featured ? ink : colors.primary} />
      <Text accessibilityRole="header" style={[styles.title, featured && styles.featuredTitle, { color: ink }]}>{group.name}</Text>
    </View>
    {group.description ? <Text style={[styles.description, { color: featured ? colors.primaryForeground : colors.muted }]}>{group.description}</Text> : null}
    <View style={styles.footer}>
      <Text style={[styles.members, { color: ink }]}>{group.group_members.length} {playersLabel.toLowerCase()}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={`${openLabel}: ${group.name}`} onPress={onOpen}
        style={({ pressed }) => [styles.openButton, featured && styles.featuredOpen, pressed && styles.pressed]}>
        <Text style={styles.openLabel}>{openLabel}</Text><Ionicons name="arrow-forward" size={21} color={colors.foreground} />
      </Pressable>
    </View>
    {accountId && <PlaygroupResume featured={featured} key={`${accountId}:${group.id}`} accountId={accountId} groupId={group.id} onResume={() => router.push(`/table/${group.id}/play`)} />}
  </PhyrexianPanel>;
}

const styles = StyleSheet.create({
  panel: { gap: spacing.md },
  featured: { backgroundColor: colors.primary, borderColor: colors.primary, padding: spacing.xxl, gap: spacing.lg },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  title: { flex: 1, fontSize: 22, lineHeight: 28, fontWeight: '700' },
  featuredTitle: { fontSize: 28, lineHeight: 34 },
  description: { fontSize: 14, lineHeight: 21 },
  footer: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  members: { flexGrow: 1, fontSize: 14, fontWeight: '600' },
  openButton: { minHeight: touch.minHeight, flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.background },
  featuredOpen: { borderColor: colors.background },
  openLabel: { color: colors.foreground, fontSize: 15, fontWeight: '700' },
  pressed: { opacity: 0.8 },
});
