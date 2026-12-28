import { RatingPicker } from './rating-picker';
import { forecastLabel, recordedForecast, type Prediction } from '../../../packages/domain/table-balance';
import { BalanceBar } from './balance-bar';
import { View } from 'react-native';
import { Text } from '@/components/ui/text';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/auth-context';
import { useLanguage } from '@/contexts/language-context';
import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { fetchBalance } from '@/lib/table-balance';

type Details = { editable: boolean; average: number | null; responses: number | null; rating: number | null; revision: number; score: number | null;
  prediction: Prediction | null };

export function MatchBalance({match, group}: {match:string; group:string; author:string | null}) {
  const account = useAuth().user?.id;
  const {language} = useLanguage();
  const it = language === 'it';
  const [detail, setDetail] = useState<Details | null>(null);
  const [skipped,skip] = useState<string>();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);

  const [attempt,setAttempt] = useState(0);
  function retry() {
    setError(false);
    setAttempt(value => value + 1);
  }
  const read = useCallback(async () => {
    if (!account) return null;
    const [vote, live, balance] = await Promise.all([
      supabase.rpc('balance_inbox', {p_match:match}).maybeSingle<{rating:number|null;revision:number;editable:boolean;average:number|null;responses:number|null}>(),
      supabase.from('live_games').select('id').eq('match_id', match).eq('group_id', group).maybeSingle(),
      fetchBalance(account, group).catch(() => null),
    ]);
    if (vote.error) throw vote.error;
    const prediction = live.data ? await supabase.from('table_predictions').select('prediction')
      .eq('group_id', group).eq('live_id', live.data.id).maybeSingle() : null;
    return {editable: !!vote.data?.editable, average:vote.data?.average ?? null, responses:vote.data?.responses ?? null,
      rating: vote.data?.rating ?? null, revision: vote.data?.revision ?? 0,
      score: balance?.observations?.[match]?.score ?? null, prediction: prediction?.data?.prediction ?? null};
  }, [group, match, account]);

  useEffect(() => {
    let active = true;
    void read().then(value => { if (active) setDetail(value); }).catch(() => { if (active) setError(true); });
    return () => {active = false;};
  },[read,attempt]);

  async function update(rating: number | null) {
    if (!detail || pending || !account || !detail.editable) return;
    setPending(true);
    setError(false);
    try {
      const {data, error: resultError} = await supabase.rpc('save_match_balance', {
        p_group:group, p_match:match, p_rating:rating, p_revision:detail.revision,
      });
      if (resultError || typeof data !== 'number') throw resultError;
      setDetail({...detail, rating, revision:data, average:null, responses:null});
    } catch {
      setError(true);
      const latest = await read().catch(() => null);
      if (latest) setDetail(latest);
    } finally {setPending(false);}
  }

  if (!detail && !error) return null;
  const mine = !!detail && !!account && detail.editable;
  const score = detail?.score;
  const prediction = detail?.prediction;
  const predicted = recordedForecast(prediction);
  const scoreLabel = it ? 'Contesa osservata β' : 'Observed contest β';
  const voteLabel = it ? 'Il tuo voto' : 'Your rating';
  const errorLabel = it ? 'Dati non confermati. Riprova.' : 'Data unconfirmed. Retry.';
  return <View style={{gap: 8}}>
    <Text accessibilityRole="header" style={{fontWeight: '700', textAlign: 'center'}}>{mine || detail?.rating ? voteLabel : (it ? "Equilibrio" : "Balance")}{!mine && detail?.rating ? ' · ' + detail.rating + '/5' : ''}</Text>
    {detail?.rating && detail.average == null ? <Text>{it ? 'La media appare 24 ore dopo il primo voto dell’ultimo partecipante che ha votato.' : 'The average appears 24 hours after the latest participant casts their first vote.'}</Text> : null}
    {detail?.average != null && <Text>{it ? 'Media' : 'Average'} {detail.average.toLocaleString(it ? 'it' : 'en')}/5 · {it ? 'Risposte' : 'Responses'} {detail.responses}</Text>}
    {mine && <RatingPicker value={detail?.rating ?? null} disabled={pending} onSelect={update} />}
    {mine && !!detail?.rating && <Button variant="ghost" label={it ? 'Rimuovi' : 'Remove'} onPress={() => void update(null)} disabled={pending} />}
    {error && <><Text accessibilityRole="alert">{errorLabel}</Text><Button label={it ? 'Riprova' : 'Retry'} variant="outline" disabled={pending} onPress={retry} /></>}
    {mine && !detail?.rating && skipped !== match && (score != null || predicted != null) &&
      <Button variant="outline" label={it ? 'Mostra senza votare' : 'View without rating'} onPress={() => skip(match)} />}
    {(!mine || !!detail?.rating || skipped === match) && <>
    <BalanceBar value={predicted} label={forecastLabel(prediction?.provisional, it)} />
    <BalanceBar observed value={score == null ? null : score * 100} label={scoreLabel} />
    </>}
  </View>;
}
