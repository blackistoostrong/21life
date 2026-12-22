'use client';
import { BalanceBar } from './balance-bar';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/use-auth';
import { useLanguage } from '@/components/language-provider';
import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { fetchBalance } from '@/lib/table-balance';

type Details = { rating: number | null; revision: number; score: number | null;
  prediction: {v2?: number | null; v4?: number | null} | null };

export function MatchBalance({match, group, author}: {match:string; group:string; author:string | null}) {
  const account = useAuth().user?.id;
  const {language} = useLanguage();
  const it = language === 'it';
  const [detail, setDetail] = useState<Details | null>(null);
  const [skipped,skip] = useState<string>();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);

  const read = useCallback(async () => {
    if (!account) return null;
    const [vote, live, balance] = await Promise.all([
      supabase.from('match_balance_feedback').select('rating,revision').eq('match_id', match).maybeSingle(),
      supabase.from('live_games').select('id').eq('match_id', match).eq('group_id', group).maybeSingle(),
      fetchBalance(account, group).catch(() => null),
    ]);
    if (vote.error) throw vote.error;
    const prediction = live.data ? await supabase.from('table_predictions').select('prediction')
      .eq('group_id', group).eq('live_id', live.data.id).maybeSingle() : null;
    return {rating: vote.data?.rating ?? null, revision: vote.data?.revision ?? 0,
      score: balance?.observations?.[match]?.score ?? null, prediction: prediction?.data?.prediction ?? null};
  }, [group, match, account]);

  useEffect(() => {
    let active = true;
    void read().then(value => { if (active) setDetail(value); }).catch(() => { if (active) setError(true); });
    return () => {active = false;};
  },[read]);

  async function update(rating: number | null) {
    if (!detail || pending || !account || account !== author) return;
    setPending(true);
    setError(false);
    try {
      const {data, error: resultError} = await supabase.rpc('save_match_balance', {
        p_group:group, p_match:match, p_rating:rating, p_revision:detail.revision,
      });
      if (resultError || typeof data !== 'number') throw resultError;
      setDetail({...detail, rating, revision:data});
    } catch {
      setError(true);
      const latest = await read().catch(() => null);
      if (latest) setDetail(latest);
    } finally {setPending(false);}
  }

  if (!detail && !error) return null;
  const mine = !!detail && !!account && account === author;
  const score = detail?.score;
  const prediction = detail?.prediction;
  const scoreLabel = it ? 'Contesa osservata β' : 'Observed contest β';
  const voteLabel = it ? 'Voto del tavolo' : 'Table rating';
  const errorLabel = it ? 'Dati non confermati. Riprova.' : 'Data unconfirmed. Retry.';
  return <section className="space-y-2 rounded-xl border border-border p-3">
    <h3 className="text-center font-semibold">{voteLabel}{detail?.rating ? ' · ' + detail.rating + '/5' : ''}</h3>
    {mine && <div className="flex flex-wrap justify-center gap-1">
      {[1,2,3,4,5].map(rating => <Button key={rating} variant={detail?.rating === rating ? 'default' : 'outline'}
        disabled={pending} aria-pressed={detail?.rating === rating} onClick={() => void update(rating)}>{rating}</Button>)}
    </div>}
    {mine && !!detail?.rating && <Button variant="ghost" onClick={() => void update(null)} disabled={pending}>{it ? 'Rimuovi' : 'Remove'}</Button>}
    {error && <p role="alert">{errorLabel}</p>}
    {mine && !detail?.rating && skipped !== match && (score != null || prediction?.v4 != null) &&
      <Button variant="outline" onClick={() => skip(match)}>{it ? 'Mostra senza votare' : 'View without rating'}</Button>}
    {(!mine || !!detail?.rating || skipped === match) && <>
    <BalanceBar value={prediction?.v4 ?? null} label={it ? "Equilibrio previsto" : "Predicted balance"} />
    <BalanceBar value={score == null ? null : score * 100} label={scoreLabel} />
    </>}
  </section>;
}
