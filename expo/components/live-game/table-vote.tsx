import { Pressable, View, useWindowDimensions } from 'react-native';
import { Text } from '@/components/ui/text';
import { useLanguage } from '@/contexts/language-context';
import { colors } from '@/constants/theme';
import { feedbackLabels } from '../../../packages/data/table-feedback';
import { useState } from 'react';
import { feedback } from '@/lib/table-feedback';

export function TableVote({account, group, live, match}: {account: string; group: string; live: string; match?: string}) {
  const { language } = useLanguage();
  const it = language === 'it';
  const labels = feedbackLabels[it ? 'it' : 'en'];
  const [selected, select] = useState<number | null>(null);
  const [phase, setPhase] = useState<'idle'|'saving'|'pending'|'saved'|'error'|'skip'>('idle');
  const title = it ? 'Quanto è stata equilibrata questa partita?' : 'How balanced was this game?';
  const action = selected ? (it ? 'Rimuovi voto' : 'Remove rating') : (it ? 'Salta' : 'Skip');
  const status = phase === 'saving' ? (it ? 'Invio…' : 'Saving…') :
    phase === 'saved' ? (it ? 'Salvato' : 'Saved') :
    phase === 'pending' ? (it ? 'In attesa del risultato' : 'Waiting for result') :
    phase === 'error' ? (it ? 'Invio non confermato. Riprova.' : 'Save unconfirmed. Retry.') : '';
  async function submit(rating: number | null) {
    if (phase === 'saving') return;
    if (!rating && !selected && phase === 'idle') { setPhase('skip'); return; }
    select(rating);
    setPhase('saving');
    try {
      const scope = {account, group, live};
      if (match) await feedback.link(scope, match);
      const vote = await feedback.save(scope, rating);
      setPhase(vote?.pending ? 'pending' : 'saved');
    } catch { setPhase('error'); }
  }
  const {width, fontScale} = useWindowDimensions();
  const stacked = width < 380 || fontScale > 1.15;
  if (phase === 'skip') return null;
  return <View style={{gap: 8}}>
    <Text style={{fontWeight: '700'}}>{title}</Text>
    <View style={{flexDirection: stacked ? 'column' : 'row', flexWrap: 'wrap', gap: 6}}>
      {labels.map((label, i) => <Pressable key={i} accessibilityRole="radio" accessibilityLabel={String(i+1) + ', ' + label}
        accessibilityState={{checked: selected === i+1}} disabled={phase === 'saving'} onPress={() => void submit(i+1)}
        style={{minWidth: 48, minHeight: 48, justifyContent: 'center', paddingHorizontal: 10, borderRadius: 12,
          borderWidth: 1, borderColor: selected === i+1 ? colors.primary : colors.muted}}>
        <Text style={{textAlign: stacked ? 'left' : 'center'}}>{i+1}{stacked ? ' · ' + label : ''}{selected === i+1 ? ' ✓' : ''}</Text>
      </Pressable>)}
    </View>
    <Text accessibilityLiveRegion="polite">{selected ? labels[selected-1] : stacked ? '' : '1 · ' + labels[0] + '     5 · ' + labels[4]} {status}</Text>
    <Pressable accessibilityRole="button" disabled={phase === 'saving'} onPress={() => void submit(phase === 'error' ? selected : null)}
      style={{minHeight: 48, justifyContent: 'center'}}><Text>{phase === 'error' ? (it ? 'Riprova' : 'Retry') : action}</Text></Pressable>
  </View>;
}
