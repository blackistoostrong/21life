import { useEffect, useState } from 'react';
import { priceUrl, readPrice, type CM, type CT } from '../../data/card-prices';
import { sibling, type Card } from '../../data/card-vision';

function useQuote<T extends CM | CT>(url: string | null, attempt: number) {
  const [result, setResult] = useState<{url: string; attempt: number; data: T | null; error: boolean}>();
  useEffect(() => {
    if (!url) return;
    let active = true;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 18000);
    void readPrice<T>(url, controller.signal).then(data => {
      if (active) setResult({url, attempt, data, error: false});
    }).catch(() => {
      if (active) setResult({url, attempt, data: null, error: true});
    }).finally(() => clearTimeout(timer));
    return () => {active = false; clearTimeout(timer); controller.abort();};
  }, [url, attempt]);
  if (!url) return {data: null, error: false};
  return result?.url === url && result.attempt === attempt ? result : null;
}

export function useCardPrices(card: Card, base: string, it: boolean) {
  const locale = it ? 'it-IT' : 'en-IE';
  const currency = new Intl.NumberFormat(locale, {style: 'currency', currency: 'EUR'});
  const money = (cents?: number) => typeof cents === 'number' && Number.isSafeInteger(cents) && cents >= 0 ? currency.format(cents / 100) : '—';
  const date = (value?: string | number) => value && Number.isFinite(new Date(value).getTime()) ? new Date(value).toLocaleDateString(locale) : '';
  const [attempt, retry] = useState(0);
  const finishes = (card.finishes ?? []).map(id => ({id, label: id === 'nonfoil' ? (it ? 'Normale' : 'Regular') : id === 'foil' ? 'Foil' : id}));
  const [finish, choose] = useState(finishes[0]?.id ?? '');
  const [lookup, setLookup] = useState<{id:string; attempt:number; value:Card|null; error:boolean}>();
  const needsId = card.lang !== 'en' && !card.cardmarket_id;
  useEffect(() => {
    if (!needsId) return;
    const controller = new AbortController();
    const save = (value:Card|null, error:boolean) => {
      if (!controller.signal.aborted) setLookup({id:card.id, attempt, value, error});
    };
    void sibling(card,'en',controller.signal).then(value => save(value,false), () => save(null,true));
    return () => controller.abort();
  }, [needsId, card, attempt]);
  const resolved = needsId && lookup?.id === card.id && lookup.attempt === attempt ? lookup : undefined;
  const waiting = needsId && !resolved;
  const marketCard = resolved?.value ? {...card, id:resolved.value.id, cardmarket_id:resolved.value.cardmarket_id} : card;
  const cm = useQuote<CM>(waiting ? null : priceUrl(base, 'cm', marketCard, finish), attempt);
  const ct = useQuote<CT>(waiting ? null : priceUrl(base, 'ct', marketCard, finish), attempt);
  const guide = cm?.data?.id === marketCard.cardmarket_id ? cm?.data : null;
  const offers = ct?.data?.state === 'ok' ? ct.data : null;
  const foil = finish === 'foil';
  const unmatched = it ? 'Stampa non identificata nel catalogo' : 'Printing not matched in the catalog';
  const unavailable = it ? 'Quotazione non disponibile per questa variante' : 'No quote for this variant';
  const empty = it ? 'Nessuna offerta per lingua e finitura selezionate' : 'No offers for this language and finish';
  const loading = it ? 'Caricamento…' : 'Loading…';
  const error = it ? 'Servizio non disponibile' : 'Service unavailable';
  const markets = [
    {name: 'Cardmarket', date: date(guide?.sourceDate),
      note: waiting || !cm ? loading : cm.error || resolved?.error ? error : !marketCard.cardmarket_id ? unmatched :
        !guide || (foil ? guide.foil == null && guide.trend_foil == null : guide.low == null && guide.trend == null) ? unavailable : it ? 'Listino giornaliero · tutte le lingue' : 'Daily guide · all languages',
      rows: !guide ? [] : [
        [it ? 'Minimo' : 'Low', money(foil ? guide.foil : guide.low)],
        ['Trend', money(foil ? guide.trend_foil : guide.trend)],
      ]},
    {name: 'CardTrader', date: date(offers?.at),
      note: waiting || !ct ? loading : ct.error || ct.data?.state === 'disabled' ? error : ct.data?.state === 'empty' ? empty : !offers?.offer ? (resolved?.error ? error : unmatched) :
        [card.lang.toUpperCase(), offers.offer.condition, it ? 'Spedizione esclusa' : 'Shipping excluded'].filter(Boolean).join(' · '),
      rows: !offers?.offer ? [] : [
        [it ? 'Offerta minima' : 'Lowest offer', money(offers.offer.cents)],
        ['Near Mint / Mint', money(offers.nm?.cents)],
        ['CardTrader Zero', money(offers.zero?.cents)],
      ]},
  ];
  return {printing: [card.set_name, '#' + card.collector_number, card.lang.toUpperCase()].join(' · '),
    finishes, finish, choose, markets, failed: resolved?.error || cm?.error || ct?.error, retry: () => retry(n => n + 1)};
}
