'use client';
import { useLanguage } from '@/components/language-provider';
import { feedbackLabels } from '@/packages/data/table-feedback';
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
  if (phase === 'skip') return null;
  return <fieldset className="space-y-2">
    <legend className="font-semibold">{title}</legend>
    <div className="grid gap-2 min-[400px]:grid-cols-5">
      {labels.map((label,i) => <button key={i} type="button" aria-label={String(i+1) + ', ' + label}
        aria-pressed={selected === i+1} disabled={phase === 'saving'} onClick={() => void submit(i+1)}
        className="min-h-12 rounded-xl border border-border px-2 aria-pressed:border-emerald-400 aria-pressed:bg-emerald-400/15">
        {i+1}<span className="min-[400px]:hidden"> · {label}</span>{selected === i+1 ? ' ✓' : ''}
      </button>)}
    </div>
    <div className="hidden justify-between gap-2 text-sm text-muted-foreground min-[400px]:flex"><span>{labels[0]}</span><span>{labels[4]}</span></div>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <span role="status">{selected ? labels[selected-1] : ''} {status}</span>
      <button type="button" className="min-h-12 px-2" disabled={phase === 'saving'}
        onClick={() => void submit(phase === 'error' ? selected : null)}>{phase === 'error' ? (it ? 'Riprova' : 'Retry') : action}</button>
    </div>
  </fieldset>;
}
