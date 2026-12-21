import { Pressable, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '@/components/ui/text';
import { useLanguage } from '@/contexts/language-context';
import { colors } from '@/constants/theme';
import { feedbackLabels } from '../../../packages/data/table-feedback';

type Props = { value: number | null; disabled: boolean; onSelect: (rating: number) => void };

export function RatingPicker({ value, disabled, onSelect }: Props) {
  const { language } = useLanguage();
  const {width, fontScale} = useWindowDimensions();
  const stacked = width < 375 || fontScale > 1.2;
  const labels = feedbackLabels[language === 'it' ? 'it' : 'en'];
  return <View style={{gap: 8}}>
    <View accessibilityRole="radiogroup" style={{flexDirection: stacked ? 'column' : 'row', justifyContent: 'center', gap: 6}}>
      {labels.map((label, index) => {
        const rating = index + 1;
        const checked = value === rating;
        return <Pressable key={rating} accessibilityRole="radio" accessibilityLabel={rating + ', ' + label}
          accessibilityState={{checked, disabled}} disabled={disabled} onPress={() => onSelect(rating)}
          style={({pressed}) => ({
            ...(stacked ? {flexDirection: 'row' as const, paddingHorizontal: 14, paddingVertical: 8, gap: 12} : {flex: 1, maxWidth: 56}), minHeight: 52, borderRadius: 12, alignItems: 'center', justifyContent: 'center',
            borderWidth: 1, borderColor: checked ? colors.primary : colors.muted,
            backgroundColor: checked ? colors.primary : pressed ? colors.primarySurface : colors.surfaceRaised,
          })}>
          <Text style={{fontWeight: '700', fontSize: 19, color: checked ? colors.primaryForeground : colors.foreground}}>{rating}</Text>
          {stacked && <Text style={{flex: 1, fontWeight: '600', color: checked ? colors.primaryForeground : colors.foreground}}>{label}</Text>}
          {checked && <Ionicons name="checkmark" size={17} color={colors.primaryForeground} />}
        </Pressable>;
      })}
    </View>
    {value ? <Text style={{color: colors.primary, fontWeight: '700', textAlign: 'center'}}>{value}/5 · {labels[value-1]}</Text>
      : stacked ? null : <View style={{flexDirection: 'row', gap: 12}}>
          <Text style={{flex: 1, fontSize: 13, color: colors.muted}}>1 · {labels[0]}</Text>
          <Text style={{flex: 1, fontSize: 13, color: colors.muted, textAlign: 'right'}}>5 · {labels[4]}</Text>
        </View>}
  </View>;
}
