import { useState } from 'react';
import { View } from 'react-native';
import { Text } from '@/components/ui/text';
import { Button } from '@/components/ui/button';
import { RatingPicker } from './rating-picker';
import { useLanguage } from '@/contexts/language-context';
import { colors } from '@/constants/theme';
import { supabase } from '@/lib/supabase';
import { ballotCopy, ballotDate, useInboxVotes } from '../../../packages/features/table-balance/inbox-votes';

type Props = { match?: string; onSaved?: () => void };
export function InboxVotes(props: Props) {
  const [open, setOpen] = useState(false);
  const t = ballotCopy(useLanguage().language === 'it');
  return <View style={{gap: 8}}>
    <Button label={open ? t.close : props.match ? t.open : t.history} variant="outline"
      icon={open ? 'chevron-up' : 'star-outline'} onPress={() => setOpen(!open)} />
    {open && <Ballots {...props} />}
  </View>;
}

function Ballots({match, onSaved}: Props) {
  const it = useLanguage().language === 'it';
  const t = ballotCopy(it);
  const v = useInboxVotes(supabase, match);
  return <View style={{gap: 12}}>
    {v.failed ? <View><Text accessibilityRole="alert">{t.failed}</Text>
      <Button label={t.retry} onPress={v.retry} /></View> :
      !v.rows ? <Text>{t.loading}</Text> : !v.rows.length ? <Text>{t.empty}</Text> : null}
    {v.rows?.map(row => {
      const send = async (value: number | null) => {
        if (await v.submit(row,value)) onSaved?.();
      };
      return <View key={row.match_id} style={{padding: 12, gap: 10, borderRadius: 14, backgroundColor: colors.cardInset}}>
        <Text style={{fontWeight: '700', color: colors.foreground}}>{row.group_name}</Text>
        <Text style={{color: colors.muted}}>{ballotDate(row,it)}</Text>
        <Text style={{textAlign: 'center', fontWeight: '700', color: colors.foreground}}>{t.question}</Text>
        <RatingPicker value={row.rating} disabled={!!v.saving || !row.editable || v.failed} onSelect={send} />
        <Text accessibilityLiveRegion="polite" style={{textAlign: 'center',color: colors.muted}}>
          {v.saving === row.match_id ? t.saving : !row.editable ? t.locked : row.rating ? t.saved + ' · ' + t.edit : t.edit}
        </Text>
        {row.rating && row.average == null ? <Text>{t.waiting}</Text> : null}
        {row.average != null && <Text>{t.average} {row.average.toLocaleString(it?'it':'en')}/5 · {t.replies} {row.responses}</Text>}
        {row.rating && row.editable ? <Button label={t.remove} variant="ghost" disabled={!!v.saving || v.failed} onPress={() => void send(null)} /> : null}
      </View>;
    })}
    {v.previous && <Button label={t.previous} disabled={!!v.saving} onPress={v.previous} variant="outline" />}
    {v.next && <Button label={t.next} disabled={!!v.saving} onPress={v.next} variant="outline" />}
  </View>;
}
