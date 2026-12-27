import { View } from 'react-native';
import { Text } from '@/components/ui/text';
import { useLanguage } from '@/contexts/language-context';
import { colors } from '@/constants/theme';
import { describeLiveActions } from '../../../packages/domain/live-game-action-list';
import type { LiveGameState } from '@/lib/live-game';

export function LiveActionList({state}: {state:LiveGameState}) {
  const {language} = useLanguage();
  const it = language === 'it';
  const rows = describeLiveActions(state,language);
  const title = it ? 'Azioni recenti' : 'Recent actions';
  const explanation = it ? 'Fino a 24 eventi disponibili.' : 'Up to 24 events available.';
  const empty = it ? 'Nessuna azione registrata.' : 'No actions recorded.';
  return <View style={{gap: 8}}>
    <Text accessibilityRole="header" style={{fontWeight: '700', fontSize: 20}}>{title}</Text>
    <Text style={{color:colors.muted}}>{explanation}</Text>
    {!rows.length && <Text>{empty}</Text>}
    {rows.map(row => <View key={row.id} style={{paddingVertical: 8, gap: 3}}>
      <Text style={{fontWeight: '700'}}>{row.title} {row.time && ' · ' + row.time}</Text>
      <Text>{row.detail}</Text>
    </View>)}
  </View>;
}
