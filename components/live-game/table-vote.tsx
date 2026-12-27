'use client';
import { useLanguage } from '@/components/language-provider';
import { feedbackLabels } from '@/packages/data/table-feedback';
import { useTableVote, type Survey } from '@/packages/features/table-balance/use-table-vote';
import { BalanceBar } from './balance-bar';
import { loadComparison } from '@/lib/table-balance';
import { feedback } from '@/lib/table-feedback';

export function TableVote(props: Survey) {
  const { language } = useLanguage();
  const it = language === 'it';
  const labels = feedbackLabels[it ? 'it' : 'en'];
  const {phase,selected,title,status,action,submit,bars,note} = useTableVote(props,it,feedback,loadComparison);
  const comparison = <>
    {bars.map(bar => <BalanceBar key={bar.label} {...bar} />)}
    {!!note && <p className="text-sm text-muted-foreground">{note}</p>}
  </>;
  if (phase === 'skip') return comparison;
  return <fieldset className="space-y-2">
    <legend className="w-full text-center font-semibold">{title}</legend>
    <div className="grid gap-2 min-[400px]:grid-cols-5">
      {labels.map((label,i) => <button key={i} type="button" aria-label={String(i+1) + ', ' + label}
        aria-pressed={selected === i+1} disabled={phase === 'saving' || phase === 'locked'} onClick={() => void submit(i+1)}
        className="min-h-12 rounded-xl border border-border px-2 text-center font-bold tabular-nums aria-pressed:border-emerald-400 aria-pressed:bg-primary aria-pressed:text-primary-foreground">
        {i+1}<span className="min-[400px]:hidden"> · {label}</span>
      </button>)}
    </div>
    <div className="hidden justify-between gap-2 text-sm text-muted-foreground min-[400px]:flex"><span>{labels[0]}</span><span>{labels[4]}</span></div>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <span role="status">{selected ? labels[selected-1] : ''} {status}</span>
      <button type="button" className="min-h-12 px-2" disabled={phase === 'saving' || phase === 'locked'}
        onClick={() => void submit(phase === 'error' ? selected : null)}>{phase === 'error' ? (it ? 'Riprova' : 'Retry') : action}</button>
    </div>
    {comparison}
  </fieldset>;
}
