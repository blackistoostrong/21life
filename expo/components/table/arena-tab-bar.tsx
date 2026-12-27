import { Text } from '@/components/ui/text';
import { Pressable, View, StyleSheet, useWindowDimensions } from 'react-native';
import { BrandIcon } from '@/components/ui/brand-icon';
import type { BrandIconName } from '../../../packages/features/brand-icons/icons';
import { PhyrexianPanel } from '@/components/ui/phyrexian-panel';
import { colors, spacing } from '@/constants/theme';

export type ArenaTab = 'matches' | 'players' | 'decks' | 'awards' | 'meta';

type ArenaTabBarProps = {
  activeTab: ArenaTab;
  labels: Record<ArenaTab, string>;
  onChange: (tab: ArenaTab) => void;
};

const TABS: ArenaTab[] = ['matches', 'players', 'decks', 'awards', 'meta'];
const TAB_ICONS: Record<ArenaTab, BrandIconName> = {
  matches: 'history',
  players: 'players',
  decks: 'decks',
  awards: 'awards',
  meta: 'stats',
};

export function ArenaTabBar({ activeTab, labels, onChange }: ArenaTabBarProps) {
  const { width, fontScale } = useWindowDimensions();
  const wrap = width < 400 || fontScale > 1.1;
  const twoColumns = width / fontScale < 280;
  return (
    <PhyrexianPanel variant="inset" padded={false} style={styles.panel}>
      <View style={[styles.row, wrap && styles.wrappedRow]}>
        {TABS.map((tab) => (
          <Pressable
            key={tab}
            style={[styles.tab, wrap && styles.wrappedTab, twoColumns && styles.wideTab, activeTab === tab && styles.tabActive]}
            onPress={() => onChange(tab)}
            accessibilityRole="tab"
            accessibilityLabel={labels[tab]}
            accessibilityState={{ selected: activeTab === tab }}
          >
            <BrandIcon
              name={TAB_ICONS[tab]}
              size={17}
              color={activeTab === tab ? colors.primaryLight : colors.muted}
            />
            <Text
              style={[styles.label, activeTab === tab && styles.labelActive]}
            >
              {labels[tab]}
            </Text>
          </Pressable>
        ))}
      </View>
    </PhyrexianPanel>
  );
}

const styles = StyleSheet.create({
  panel: {
    padding: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    gap: 6,
  },
  tab: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: 2,
    minHeight: 48,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 7,
    gap: 3,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceMuted,
  },
  wrappedRow: { flexWrap: 'wrap' },
  wrappedTab: { flexBasis: '30%', flexGrow: 1 },
  wideTab: {flexBasis: '46%'},
  tabActive: {
    borderColor: colors.primaryLight,
    backgroundColor: colors.primarySurface,
    shadowColor: colors.primary,
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 1,
  },
  label: {
    flexShrink: 1,
    color: colors.muted,
    fontWeight: '600',
    fontSize: 12,
    textAlign: 'center',
  },
  labelActive: {
    color: colors.foreground,
  },
});
