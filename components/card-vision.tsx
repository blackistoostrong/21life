'use client';
import { useMemo, useState } from 'react';
import { useLanguage } from '@/components/language-provider';
import { Button } from '@/components/ui/button';
import type { Card } from '@/packages/data/card-vision';
import { useCardPrices } from '@/packages/features/card-vision/use-card-prices';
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
  const gameImages = !inGame || !card ? [] : card.image_uris?.normal ? [card.image_uris.normal]
    : (card.card_faces ?? []).flatMap(face => face.image_uris?.normal ? [face.image_uris.normal] : []);
  return <section className="space-y-5">
    <h1 className="text-2xl font-bold">CardVision</h1>
    <form className="flex flex-wrap gap-2" onSubmit={event => {event.preventDefault(); void view.search();}}>
      <input aria-label={label} placeholder={label} autoFocus={inGame} value={view.query}
        className="min-h-12 min-w-0 basis-48 grow rounded-xl border border-border bg-background px-3"
        onChange={event => view.setQuery(event.target.value)} />
      <Button className="min-h-12 grow sm:grow-0" type="submit" disabled={view.query.trim().length<2}>{t({it:'Cerca',en:'Search'})}</Button>
    </form>
    {!card && view.searchState !== 'loading' && !view.results.length && view.recent.length > 0 && <div className="flex flex-wrap gap-2">
      {view.recent.map(item => <Button key={item} variant="outline" onClick={() => void view.search(item)}>{item}</Button>)}
      <Button variant="ghost" onClick={view.clearRecent}>{t({it:'Cancella recenti',en:'Clear recent searches'})}</Button>
    </div>}
    {!card && <div aria-live="polite">
      {view.searchState === 'loading' && t({it:'Ricerca in corso…',en:'Searching…'})}
      {view.searchState === 'done' && !view.results.length && t({it:'Nessuna carta trovata.',en:'No cards found.'})}
      {view.searchState === 'error' && <Button variant="outline" onClick={() => void view.retrySearch()}>{t({it:'Ricerca non disponibile',en:'Search unavailable'})} · {retry}</Button>}
    </div>}
    {!card && view.printSearch && <PrintChoices items={view.results} it={language === 'it'} select={view.select} />}
    {!card && !view.printSearch && view.results.length > 0 && <ul className="grid gap-2 md:grid-cols-2">
      {view.results.map(item => <li key={item.id}><Button className="h-auto min-h-12 w-full justify-start whitespace-normal text-left" variant="outline"
        onClick={() => view.select(item)}>{language === 'it' && item.printed_name || item.name}</Button></li>)}
    </ul>}
    {card && <article className="space-y-4">
      <Button variant="outline" onClick={view.back}>← {t({it:'Indietro',en:'Back'})}</Button>
      <h2 className="text-xl font-semibold">{view.text?.title || card.name}</h2>
      {!inGame && <div className="flex flex-wrap items-center gap-2">
        <p className="text-muted-foreground">{printingLabel(card)}</p>
        <Button variant="outline" className="h-auto min-h-12 whitespace-normal" onClick={() => void view.changePrint()}>
          {t({it:'Cambia edizione',en:'Change printing'})}
        </Button>
      </div>}
      <div className="flex flex-wrap gap-2">{(inGame ? ['text','rulings'] as const : ['text','rulings','prices'] as const).map(tab => <Button key={tab} variant={view.tab === tab ? 'default' : 'outline'}
        aria-pressed={view.tab === tab} onClick={() => view.changeTab(tab)}>{tab === 'prices' ? (language === 'it' ? 'Prezzi' : 'Prices') : tab === 'text' ? t({it:'Testo',en:'Text'}) : 'Ruling'}</Button>)}</div>
      {gameImages.length > 0 && <div className="flex flex-wrap justify-center gap-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {gameImages.map(uri => <img key={uri} src={uri} alt={card.name} className="h-44 w-32 rounded-lg object-contain" />)}
      </div>}
      {!inGame && view.tab === 'prices' && <CardPrices key={card.id} card={card} it={language === 'it'} />}
      {view.tab === 'text' && view.text?.faces.map((face, index) => {
        const image = face.image_uris?.normal ?? (index === 0 ? card.image_uris?.normal : undefined);
        return <div key={face.name} className={inGame ? "space-y-2" : "grid gap-4 rounded-xl border border-border p-3 sm:grid-cols-[10rem_1fr]"}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {!inGame && image && <img src={image} alt={face.printed_name || face.name} className="w-28 rounded-lg sm:w-full" />}
          <div className="space-y-2"><h3 className="font-bold">{face.printed_name || face.name}</h3>
            <p className="text-muted-foreground">{face.printed_type_line || face.type_line}</p>
            {face.printed_text && <><p className="text-sm font-bold">{t({it:'Testo stampato italiano',en:'Italian printed text'})}</p><p className="whitespace-pre-line">{face.printed_text}</p></>}
            {language === 'it' && !face.printed_text && !!face.oracle_text && <p className="text-muted-foreground">{view.translating ? 'Cerco il testo italiano…' : 'Testo italiano non disponibile per questa stampa.'}</p>}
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

function printingLabel(card: Card) {
  return card.set_name + ' · ' + card.set.toUpperCase() + ' #' + card.collector_number + ' · ' + card.lang.toUpperCase();
}

function PrintChoices({items,it,select}: {items: Card[]; it: boolean; select: (item:Card) => void}) {
  const [filter,setFilter] = useState('');
  const [limit,setLimit] = useState(12);
  const matches = items.filter(item => printingLabel(item).toLowerCase().includes(filter.trim().toLowerCase()));
  const label = it ? 'Edizione, numero o lingua' : 'Set, number or language';
  return <section className="space-y-3">
    <h2 className="text-xl font-semibold">{items[0]?.name}</h2>
    <input aria-label={label} placeholder={label} value={filter} onChange={event => {
      setFilter(event.target.value); setLimit(12);
    }} className="min-h-12 w-full rounded-xl border border-border bg-background px-3" />
    {!matches.length && <p>{it ? 'Nessuna edizione trovata' : 'No matching printings'}</p>}
    <ul className="grid gap-2 md:grid-cols-2">
      {matches.slice(0,limit).map(item => <li key={item.id}>
        <Button variant="outline" className="h-auto min-h-12 w-full justify-start whitespace-normal text-left"
          onClick={() => select(item)}>{printingLabel(item)}</Button>
      </li>)}
    </ul>
    {matches.length > limit && <Button variant="outline" onClick={() => setLimit(limit+12)}>
      {it ? 'Altre edizioni' : 'More printings'}
    </Button>}
  </section>;
}

function CardPrices({card, it}: {card: Card; it: boolean}) {
  const prices = useCardPrices(card, '', it);
  return <div className="space-y-4">
    <p className="text-muted-foreground">{prices.printing}</p>
    <div className="flex flex-wrap gap-2">
      {prices.finishes.map(f => <Button key={f.id} aria-pressed={prices.finish === f.id}
        variant={prices.finish === f.id ? 'default' : 'outline'} onClick={() => prices.choose(f.id)}>{f.label}</Button>)}
    </div>
    {prices.markets.map(market => <section key={market.name} className="space-y-2 border-t pt-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-lg font-bold">{market.name}</h3>
        <span className="text-sm text-muted-foreground">{market.date}</span>
      </div>
      <p aria-live="polite" className="text-sm text-muted-foreground">{market.note}</p>
      {market.rows.map(([label, amount], index) => <div key={label} className="flex justify-between gap-3 tabular-nums">
        <span>{label}</span><strong className={index ? '' : 'text-xl text-primary'}>{amount}</strong>
      </div>)}
    </section>)}
    {prices.failed && <Button variant="outline" onClick={prices.retry}>{it ? 'Riprova' : 'Retry'}</Button>}
  </div>;
}
