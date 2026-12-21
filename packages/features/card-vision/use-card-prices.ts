import { useEffect, useState } from 'react';
import { priceUrl, readPrice, type CM, type CT } from '../../data/card-prices';
import type { Card } from '../../data/card-vision';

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
  const cm = useQuote<CM>(priceUrl(base, 'cm', card, finish), attempt);
  const ct = useQuote<CT>(priceUrl(base, 'ct', card, finish), attempt);
  const guide = cm?.data?.id === card.cardmarket_id ? cm?.data : null;
  const offers = ct?.data?.state === 'ok' ? ct.data : null;
  const foil = finish === 'foil';
  const unavailable = it ? 'Nessun prezzo per questa stampa' : 'No price for this printing';
  const loading = it ? 'Caricamento…' : 'Loading…';
  const error = it ? 'Servizio non disponibile' : 'Service unavailable';
  const markets = [
    {name: 'Cardmarket', date: date(guide?.sourceDate),
      note: !cm ? loading : cm.error ? error : !guide ? unavailable : it ? 'Listino giornaliero · tutte le lingue' : 'Daily guide · all languages',
      rows: !guide ? [] : [
        [it ? 'Minimo' : 'Low', money(foil ? guide.foil : guide.low)],
        ['Trend', money(foil ? guide.trend_foil : guide.trend)],
      ]},
    {name: 'CardTrader', date: date(offers?.at),
      note: !ct ? loading : ct.error || ct.data?.state === 'disabled' ? error : !offers?.offer ? unavailable :
        [card.lang.toUpperCase(), offers.offer.condition, it ? 'Spedizione esclusa' : 'Shipping excluded'].filter(Boolean).join(' · '),
      rows: !offers?.offer ? [] : [
        [it ? 'Offerta minima' : 'Lowest offer', money(offers.offer.cents)],
        ['Near Mint / Mint', money(offers.nm?.cents)],
        ['CardTrader Zero', money(offers.zero?.cents)],
      ]},
  ];
  return {printing: [card.set_name, '#' + card.collector_number, card.lang.toUpperCase()].join(' · '),
    finishes, finish, choose, markets, failed: cm?.error || ct?.error, retry: () => retry(n => n + 1)};
}
