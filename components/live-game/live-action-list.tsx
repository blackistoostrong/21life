'use client';
import { useLanguage } from '@/components/language-provider';
import { describeLiveActions } from '@/packages/domain/live-game-action-list';
import type { LiveGameState } from '@/lib/live-game';

export function LiveActionList({state}: {state:LiveGameState}) {
  const {language} = useLanguage();
  const it = language === 'it';
  const rows = describeLiveActions(state,language);
  const title = it ? 'Azioni recenti' : 'Recent actions';
  const explanation = it ? 'Fino a 24 eventi disponibili.' : 'Up to 24 events available.';
  const empty = it ? 'Nessuna azione registrata.' : 'No actions recorded.';
  return <section className="space-y-3">
    <h2 className="text-xl font-semibold">{title}</h2>
    <p className="text-sm text-muted-foreground">{explanation}</p>
    {!rows.length && <p>{empty}</p>}
    <ol className="divide-y divide-border">{rows.map(row => <li key={row.id} className="py-2">
      <p className="font-semibold">{row.title} {row.time && <time className="font-normal text-muted-foreground"> · {row.time}</time>}</p>
      <p>{row.detail}</p>
    </li>)}</ol>
  </section>;
}
