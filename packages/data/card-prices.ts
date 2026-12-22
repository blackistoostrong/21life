import type { Card } from './card-vision';

type CM = {id: number; low?: number; trend?: number; foil?: number; trend_foil?: number; sourceDate?: string};
type Offer = { cents: number; condition?: string };
type CT = {state: string; at?: number; count?: number; offer?: Offer; nm?: Offer; zero?: Offer};

export function priceUrl(base: string, market: 'cm' | 'ct', card: Card, finish: string) {
  if (!finish || !card.set || !card.lang) return null;
  if (market === 'cm' && (!card.cardmarket_id || !['foil','nonfoil'].includes(finish))) return null;
  const query = new URLSearchParams({id: card.id, set: card.set, lang: card.lang, finish});
  if (card.cardmarket_id) query.set('cm', String(card.cardmarket_id));
  return base + '/cardvisor/' + market + '?' + query.toString();
}

export async function readPrice<T extends CM | CT>(url: string, signal: AbortSignal): Promise<T | null> {
  const response = await fetch(url, {signal, headers: {Accept: 'application/json'}});
  if (response.status === 404) return null;
  if (!response.ok) throw Error('Market unavailable');
  return response.json();
}
export type { CM, CT };
