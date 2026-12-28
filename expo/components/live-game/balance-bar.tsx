import { View, type DimensionValue } from 'react-native';
import { Text } from '@/components/ui/text';
import { colors } from '@/constants/theme';
import { balanceColor } from '../../../packages/domain/table-balance';
export function BalanceBar({value, label, compact, observed, partial, hideLabel}: {hideLabel?: boolean; partial?: boolean; observed?: boolean; compact?: boolean; value: number | null; label: string}) {
  if (value == null || !Number.isFinite(value)) return null;
  const level = Math.min(100, Math.max(0, value));
  // A large gap is conclusive even if one deck is unknown. A green table is not.
  const color = partial && level > 93 ? '#abb8ae' : balanceColor(level, observed);
  return <View style={{gap: 8, paddingVertical: 6}}>
    {!compact && !hideLabel && <Text style={{fontWeight: "600"}}>{label}</Text>}
    <View accessibilityRole="progressbar" accessibilityLabel={label} accessibilityValue={{min: 0, max: 100, now: Math.round(level)}}
      style={{height: compact ? 6 : 10, borderRadius: 5, overflow: "hidden", backgroundColor: colors.surfaceTrack}}>
      <View style={{height: 10, borderRadius: 5, width: (level + "%") as DimensionValue, backgroundColor: color}} />
    </View>
  </View>;
}
