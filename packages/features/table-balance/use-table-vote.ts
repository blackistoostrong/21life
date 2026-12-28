import { forecastLabel } from '../../domain/table-balance';
import {useEffect, useState} from 'react';
import type {FeedbackKey, createFeedbackQueue} from '../../data/table-feedback';

export type Survey = FeedbackKey & {match?:string};
type Comparison = {provisional?:boolean; predicted:number|null; observed:number|null};
export function useTableVote({account,group,live,match}: Survey, it:boolean, feedback: ReturnType<typeof createFeedbackQueue>,
  load:(key:FeedbackKey, signal:AbortSignal) => Promise<Comparison | null>) {
  const [selected, select] = useState<number | null>(null);
  const [phase, setPhase] = useState<'idle'|'saving'|'pending'|'saved'|'error'|'skip'|'conflict'|'locked'>('idle');
  const title = it ? 'Quanto è stata equilibrata questa partita?' : 'How balanced was this game?';
  const action = selected ? (it ? 'Rimuovi voto' : 'Remove rating') : (it ? 'Salta' : 'Skip');
  const status = phase === 'saving' ? (it ? 'Invio…' : 'Saving…') :
    phase === 'saved' ? (it ? 'Salvato' : 'Saved') :
    phase === 'pending' ? (it ? 'In attesa del risultato' : 'Waiting for result') :
    phase === 'locked' ? (it ? 'Votazione conclusa. È mostrato il voto salvato.' : 'Voting closed. Showing your saved rating.') :
    phase === 'conflict' ? (it ? 'Voto aggiornato altrove. Seleziona un voto per cambiarlo.' : 'Rating changed elsewhere. Choose a rating to replace it.') :
    phase === 'error' ? (it ? 'Invio non confermato. Riprova.' : 'Save unconfirmed. Retry.') : '';
  async function submit(rating: number | null) {
    if (phase === 'saving' || phase === 'locked') return;
    if (!rating && !selected && phase !== 'error') { setPhase('skip'); return; }
    select(rating);
    setPhase('saving');
    try {
      const scope = {account, group, live};
      if (match) await feedback.link(scope, match);
      const vote = await feedback.save(scope, rating);
      if (vote?.conflict || vote?.locked) {
        select(vote.rating);
        setPhase(vote.locked ? 'locked' : 'conflict');
      } else setPhase(vote?.pending ? 'pending' : 'saved');
    } catch { setPhase('error'); }
  }

  const reveal = !match && ['saved','skip','pending','conflict','locked'].includes(phase);
  const [result,setResult] = useState<{id:string;data:Comparison|null}>();
  const id = JSON.stringify([account,group,live]);
  useEffect(() => {
    if (!reveal) return;
    const controller = new AbortController();
    let active = true;
    const timer = setTimeout(() => controller.abort(),8000);
    void load({account,group,live},controller.signal).catch(() => null).then(data => {
      clearTimeout(timer);
      if (active) setResult({id,data});
    });
    return () => {active = false; clearTimeout(timer); controller.abort();};
  }, [account,group,id,live,load,reveal]);
  const data = result?.id === id ? result.data : undefined;
  const bars = !reveal || !data ? [] : [
    {label:forecastLabel(data.provisional,it),value:data.predicted},
    {label:it ? 'Contesa osservata β' : 'Observed contest β',value:data.observed,observed:true},
  ].filter(bar => bar.value != null && Number.isFinite(bar.value));
  const note = !reveal || bars.length ? '' : data === undefined ? (it ? 'Caricamento…' : 'Loading…')
    : data ? (it ? 'Dati insufficienti per il confronto.' : 'Insufficient data for comparison.')
    : (it ? 'Confronto non disponibile. Controlla lo storico dopo la sincronizzazione.' : 'Comparison unavailable. Check history after sync.');
  return {phase,selected,title,status,action,submit,bars,note};
}
