import { Text } from '@/components/ui/text';
import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button } from '@/components/ui/button';
import { PhyrexianPanel } from '@/components/ui/phyrexian-panel';
import { colors, spacing } from '@/constants/theme';

export type FilterPanelGroup = {
  key: string;
  title: string;
  content: ReactNode;
};

type FilterPanelProps = {
  groups: FilterPanelGroup[];
  actions?: ReactNode;
  collapsible?: boolean;
  disclosureLabel?: string;
  summary?: string;
};

export function FilterPanel({ groups, actions, collapsible = false, disclosureLabel = 'Filters', summary }: FilterPanelProps) {
  const [expanded, setExpanded] = useState(false);
  return (
    <PhyrexianPanel variant="inset" padded={false}>
      {actions ? <View style={styles.actions}>{actions}</View> : null}
      {collapsible && <Button variant="ghost" label={`${disclosureLabel}${summary ? ` · ${summary}` : ''}`} onPress={() => setExpanded(value => !value)} />}
      {groups.filter(group => !collapsible || expanded || group.key === 'search').map((group, index) => (
        <View
          key={group.key}
          style={[styles.group, index === groups.length - 1 && styles.groupLast]}
        >
          <Text style={styles.groupLabel}>{group.title}</Text>
          {group.content}
        </View>
      ))}
    </PhyrexianPanel>
  );
}

const styles = StyleSheet.create({
  actions: {
    flexDirection: 'row', flexWrap: 'wrap',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSoft,
  },
  group: {
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSoft,
  },
  groupLast: {
    borderBottomWidth: 0,
  },
  groupLabel: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
});