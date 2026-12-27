'use client';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/components/language-provider';
import { supabase } from '@/lib/supabase';
import { feedbackLabels } from '@/packages/data/table-feedback';
import { ballotCopy, ballotDate, useInboxVotes } from '@/packages/features/table-balance/inbox-votes';

type Props = { match?: string; onSaved?: () => void };
export function InboxVotes(props: Props) {
  const [open, setOpen] = useState(false);
  const t = ballotCopy(useLanguage().language === 'it');
  return <div className="space-y-2 px-3 py-2">
    <Button className="w-full" variant="outline" aria-expanded={open} onClick={() => setOpen(!open)}>
      {open ? t.close : props.match ? t.open : t.history}
    </Button>
    {open && <Ballots {...props} />}
  </div>;
}

function Ballots({match,onSaved}: Props) {
  const it = useLanguage().language === 'it';
  const t = ballotCopy(it);
  const labels = feedbackLabels[it ? 'it' : 'en'];
  const v = useInboxVotes(supabase, match);
  return <div className="space-y-3 text-sm">
    {v.failed ? <div role="alert">{t.failed} <Button onClick={v.retry}>{t.retry}</Button></div> :
      !v.rows ? t.loading : !v.rows.length ? t.empty : null}
    {v.rows?.map(row => {
      const send = async (value: number | null) => {
        if (await v.submit(row,value)) onSaved?.();
      };
      return <section key={row.match_id} className="space-y-2 rounded-xl border border-border p-3">
        <h3 className="break-words font-bold">{row.group_name}</h3>
        <p className="text-xs text-muted-foreground">{ballotDate(row,it)}</p>
        <p className="text-center font-semibold">{t.question}</p>
        <div className="grid grid-cols-5 gap-1">
          {labels.map((label,i) => <Button key={label} aria-label={(i+1) + ', ' + label}
            className="min-h-12 px-0" variant={row.rating === i+1 ? 'default' : 'outline'}
            aria-pressed={row.rating === i+1} disabled={!!v.saving || !row.editable || v.failed}
            onClick={() => void send(i+1)}>{i+1}</Button>)}
        </div>
        <p className="text-center text-xs text-muted-foreground" aria-live="polite">
          {row.rating ? labels[row.rating-1] : '1 · '+labels[0]+' / 5 · '+labels[4]}
          <br />{v.saving === row.match_id ? t.saving : !row.editable ? t.locked : row.rating ? t.saved+' · '+t.edit : t.edit}
        </p>
        {row.rating && row.average == null ? <p>{t.waiting}</p> : null}
        {row.average != null && <p>{t.average} {row.average.toLocaleString(it?'it':'en')}/5 · {t.replies} {row.responses}</p>}
        {row.rating && row.editable ? <Button variant="ghost" disabled={!!v.saving || v.failed} onClick={() => void send(null)}>{t.remove}</Button> : null}
      </section>;
    })}
    {v.previous && <Button disabled={!!v.saving} onClick={v.previous}>{t.previous}</Button>}
    {v.next && <Button disabled={!!v.saving} onClick={v.next}>{t.next}</Button>}
  </div>;
}
