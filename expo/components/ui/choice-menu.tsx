import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radii, spacing } from '@/constants/theme';
import { Text } from './text';

type Option<T> = { value: T; label: string; hint?: string; testID?: string };

export function ChoiceMenu<T extends string | number>({ label, value, options, onChange, disabled }: {
  label: string;
  value: T | null;
  options: readonly Option<T>[];
  onChange: (value: T) => void;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const selected = options.find(option => option.value === value);
  const locked = disabled || !options.length;
  const expanded = open && !locked;
  return (
    <View style={{ gap: spacing.xs }}>
      <Pressable accessibilityRole="button" accessibilityLabel={selected ? label + ", " + selected.label : label}
        accessibilityState={{ expanded, disabled: locked }}
        disabled={locked} onPress={() => setOpen(current => !current)}
        style={({ pressed }) => [styles.trigger, expanded && styles.triggerOpen, pressed && styles.pressed]}>
        <Text style={styles.choice}>{selected?.label ?? '—'}</Text>
        <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={18} color={colors.foreground} />
      </Pressable>
      {expanded && <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.menu}>
        {options.map(option => {
          const checked = option.value === value;
          return (
            <Pressable key={option.value} testID={option.testID} accessibilityRole="radio" accessibilityState={{ checked }}
              style={({ pressed }) => [styles.option, checked && styles.selected, pressed && styles.pressed]}
              onPress={() => {
                setOpen(false);
                if (!checked) onChange(option.value);
              }}>
              <View style={{ flex: 1 }}>
                <Text style={styles.choice}>{option.label}</Text>
                {!!option.hint && <Text style={styles.hint}>{option.hint}</Text>}
              </View>
              {checked && <Ionicons name="checkmark" size={20} color={colors.primary} />}
            </Pressable>
          );
        })}
      </View>}
    </View>
  );
}

const styles = StyleSheet.create({
  trigger: {
    minHeight: 48, paddingVertical: 10, paddingHorizontal: 12, gap: 12,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: colors.cardInset, borderRadius: radii.md, borderWidth: 1, borderColor: colors.border,
  },
  triggerOpen: { borderColor: colors.primaryMuted },
  menu: { gap: 2, padding: 4, backgroundColor: colors.cardInset, borderRadius: radii.md, borderWidth: 1, borderColor: colors.border },
  option: {
    minHeight: 48, paddingVertical: 10, paddingHorizontal: 12, gap: 8,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderRadius: radii.md,
  },
  selected: { backgroundColor: colors.selectionTint },
  pressed: { backgroundColor: colors.primarySurface },
  choice: { color: colors.foreground, fontSize: 15, fontWeight: '600', flexShrink: 1 },
  hint: { color: colors.muted, fontSize: 13 },
});
