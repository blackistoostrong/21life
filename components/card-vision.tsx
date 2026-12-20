'use client';
import { useMemo } from 'react';
import { useLanguage } from '@/components/language-provider';
import { Button } from '@/components/ui/button';
import { useCardVision } from '@/packages/features/card-vision/use-card-vision';

const recents = {
  async read() {
    const data: unknown = JSON.parse(localStorage.getItem('21life:cardvision:recent') ?? '[]');
    return Array.isArray(data) ? data.filter((item): item is string => typeof item === 'string').slice(0, 6) : [];
  },
  async write(values: string[]) { localStorage.setItem('21life:cardvision:recent', JSON.stringify(values)); },
};

const matchRecents = new Map<string, string[]>();

export function CardVision({ inGame = false, match }: {inGame?: boolean; match?: string}) {
  const { copy: t, language } = useLanguage();
  const source = useMemo(() => match ? {
    async read() { return matchRecents.get(match) ?? []; },
    async write(values: string[]) {
      matchRecents.set(match, values);
      if (matchRecents.size > 12) {
        const oldest = matchRecents.keys().next().value;
        if (oldest) matchRecents.delete(oldest);
      }
    },
  } : recents, [match]);
  const view = useCardVision(language === 'it', inGame ? 'rulings' : 'text', source);
  const label = t({it:'Cerca una carta',en:'Search for a card'});
  const retry = t({it:'Riprova',en:'Retry'});
  const card = view.card;
  return <section className="space-y-5">
    <h1 className="text-2xl font-bold">CardVision</h1>
    <form className="flex flex-wrap gap-2" onSubmit={event => {event.preventDefault(); void view.search();}}>
      <input aria-label={label} placeholder={label} autoFocus={inGame} value={view.query}
        className="min-h-12 min-w-0 flex-1 rounded-xl border border-border bg-background px-3"
        onChange={event => view.setQuery(event.target.value)} />
      <Button className="min-h-12" type="submit" disabled={view.query.trim().length<2}>{t({it:'Cerca',en:'Search'})}</Button>
    </form>
    {!card && view.searchState !== 'loading' && !view.results.length && view.recent.length > 0 && <div className="flex flex-wrap gap-2">
      {view.recent.map(item => <Button key={item} variant="outline" onClick={() => void view.search(item)}>{item}</Button>)}
      <Button variant="ghost" onClick={view.clearRecent}>{t({it:'Cancella recenti',en:'Clear recent searches'})}</Button>
    </div>}
    {!card && <div aria-live="polite">
      {view.searchState === 'loading' && t({it:'Ricerca in corso…',en:'Searching…'})}
      {view.searchState === 'done' && !view.results.length && t({it:'Nessuna carta trovata.',en:'No cards found.'})}
      {view.searchState === 'error' && <Button variant="outline" onClick={() => void view.search()}>{t({it:'Ricerca non disponibile',en:'Search unavailable'})} · {retry}</Button>}
    </div>}
    {!card && view.results.length > 0 && <ul className="grid gap-2 md:grid-cols-2">
      {view.results.map(item => <li key={item.id}><Button className="h-auto min-h-12 w-full justify-start whitespace-normal text-left" variant="outline"
        onClick={() => view.select(item)}>{item.printed_name || item.name}</Button></li>)}
    </ul>}
    {card && <article className="space-y-4">
      <Button variant="ghost" onClick={view.back}>{t({it:'Torna ai risultati',en:'Back to results'})}</Button>
      <h2 className="text-xl font-semibold">{card.printed_name || card.name}</h2>
      <div className="flex gap-2">{(['text','rulings'] as const).map(tab => <Button key={tab} variant={view.tab === tab ? 'default' : 'outline'}
        aria-pressed={view.tab === tab} onClick={() => view.changeTab(tab)}>{tab === 'text' ? t({it:'Testo',en:'Text'}) : 'Ruling'}</Button>)}</div>
      {view.tab === 'text' && (card.card_faces ?? [card]).map(face => {
        const image = face.image_uris?.normal ?? (face === card ? card.image_uris?.normal : undefined);
        return <div key={face.name} className="grid gap-4 rounded-xl border border-border p-3 sm:grid-cols-[10rem_1fr]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {image && <img src={image} alt={face.printed_name || face.name} className="w-28 rounded-lg sm:w-full" />}
          <div className="space-y-2"><h3 className="font-bold">{face.printed_name || face.name}</h3>
            <p className="text-muted-foreground">{face.printed_type_line || face.type_line}</p>
            {card.lang === 'it' && face.printed_text && <><p className="text-sm font-bold">{t({it:'Testo stampato italiano',en:'Italian printed text'})}</p><p className="whitespace-pre-line">{face.printed_text}</p></>}
            {face.oracle_text && <><p className="text-sm font-bold">{t({it:'Oracle inglese',en:'English Oracle text'})}</p><p className="whitespace-pre-line">{face.oracle_text}</p></>}
          </div>
        </div>;
      })}
      {view.tab === 'rulings' && <div aria-live="polite" className="space-y-3">
        {view.rulingState === 'loading' && t({it:'Caricamento ruling…',en:'Loading rulings…'})}
        {view.rulingState === 'error' && <Button variant="outline" onClick={() => void view.loadRulings(card)}>{t({it:'Ruling non disponibili',en:'Rulings unavailable'})} · {retry}</Button>}
        {view.rulingState === 'done' && !view.rulings.length && t({it:'Nessun ruling per questa carta.',en:'No rulings for this card.'})}
        {view.rulings.map((item, index) => <div key={index} className="border-t border-border pt-3">
          <p className="text-sm text-muted-foreground"><time dateTime={item.published_at}>{item.published_at}</time> · {item.source}</p><p>{item.comment}</p>
        </div>)}
      </div>}
    </article>}
  </section>;
}
