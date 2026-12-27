import { Pressable, View } from 'react-native';
import { Text } from '@/components/ui/text';
import { useLanguage } from '@/contexts/language-context';
import { colors } from '@/constants/theme';
import { RatingPicker } from './rating-picker';
import { useTableVote, type Survey } from '../../../packages/features/table-balance/use-table-vote';
import { BalanceBar } from './balance-bar';
import { loadComparison } from '@/lib/table-balance';
import { feedback } from '@/lib/table-feedback';

export function TableVote(props: Survey) {
  const { language } = useLanguage();
  const it = language === 'it';
  const {phase,selected,title,status,action,submit,bars,note} = useTableVote(props,it,feedback,loadComparison);
  const comparison = <>
    {bars.map(bar => <BalanceBar key={bar.label} {...bar} />)}
    {!!note && <Text style={{color:colors.muted}}>{note}</Text>}
  </>;
  if (phase === 'skip') return comparison;
  return <View style={{gap: 10, paddingVertical: 8}}>
    <Text style={{fontWeight: '700', textAlign: 'center', fontSize: 16}}>{title}</Text>
    <RatingPicker value={selected} disabled={phase === 'saving' || phase === 'locked'} onSelect={submit} />
    {!!status && <Text accessibilityLiveRegion="polite" style={{textAlign: 'center', color: phase === 'error' ? colors.amber : colors.muted}}>{status}</Text>}
    <Pressable accessibilityRole="button" disabled={phase === 'saving' || phase === 'locked'} onPress={() => void submit(phase === 'error' ? selected : null)}
      style={{minHeight: 48, alignItems: 'center', justifyContent: 'center'}}><Text>{phase === 'error' ? (it ? 'Riprova' : 'Retry') : action}</Text></Pressable>
    {comparison}
  </View>;
}
