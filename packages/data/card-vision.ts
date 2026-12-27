// Search, localization and ruling pagination adapted from the local CardVisor project.
import { fetchScryfall } from './scryfall-transport';

export type Face = {
  name: string; printed_name?: string; type_line?: string; printed_type_line?: string;
  oracle_text?: string; printed_text?: string; image_uris?: {normal?: string};
};
export type Card = Face & {
  set: string; set_name: string; collector_number: string; cardmarket_id?: number | null; finishes: string[];
  id: string; oracle_id?: string; rulings_uri: string; lang: string; card_faces?: Face[];
};
export type Ruling = {published_at: string; source: string; comment: string};
type Page<T> = {data: T[]; next_page?: string};
const root = 'https://api.scryfall.com';
async function request<T>(path: string, signal: AbortSignal): Promise<T | null> {
  const url = new URL(path, root);
  if (url.origin !== root) throw Error('Invalid Scryfall URL');
  const response = await fetchScryfall(url.href, signal);
  if (response.status === 404) return null;
  if (!response.ok) throw Error('Scryfall request failed');
  return response.json();
}
async function available<T>(requests: Promise<T>[], signal: AbortSignal) {
  const results = await Promise.allSettled(requests);
  const pages = results.flatMap(r => r.status === 'fulfilled' && r.value ? [r.value] : []);
  if (signal.aborted || (!pages.length && results.some(r => r.status === 'rejected'))) throw Error('Search incomplete');
  return pages;
}

export async function searchCards(query: string, italian: boolean, signal: AbortSignal) {
  const phrase = query.replace(/["\\]/g, ' ').trim();
  if (!phrase) return [];
  const queryFor = (language: string) => '?q=' + encodeURIComponent(language + ' "' + phrase + '" game:paper');
  const english = request<Page<Card>>('/cards/search' + queryFor('lang:en'), signal);
  const local = italian ? request<Page<Card>>('/cards/search' + queryFor('lang:it') + '&include_multilingual=true', signal) : null;
  const [translated, base] = await available([local ?? Promise.resolve(null), english], signal);
  const cards = new Map<string, Card>();
  for (const card of [...(translated?.data ?? []), ...(base?.data ?? [])]) {
    const id = card.oracle_id || card.id;
    if (!cards.has(id)) cards.set(id, card);
  }
  return Array.from(cards.values());
}
export async function getRulings(card: Card, signal: AbortSignal) {
  const result: Ruling[] = [];
  let url: string | undefined = card.rulings_uri;
  const visited = new Set<string>();
  while (url && !visited.has(url)) {
    visited.add(url);
    const page: Page<Ruling> | null = await request<Page<Ruling>>(url, signal);
    result.push(...(page?.data ?? []));
    url = page?.next_page;
  }
  return result;
}

export type CardScan = {name:string; confirmed?:string|null; candidates:string[]};

export async function confirmedPrint(id: string, signal: AbortSignal) {
  if (!/^[a-f0-9-]{36}$/i.test(id)) return null;
  const card = await request<Card>('/cards/' + id, signal);
  return card?.id === id ? card : null;
}

export async function scanPrints(scan:CardScan, italian:boolean, signal:AbortSignal) {
  const name = scan.name.replace(/["\\]/g,' ').trim();
  const search = async (lang:string) => {
    const query = encodeURIComponent('!"' + name + '" game:paper lang:' + lang);
    let path: string | undefined = '/cards/search?unique=prints&order=released&include_multilingual=true&q=' + query;
    const seen = new Set<string>();
    const cards:Card[] = [];
    while (path && !seen.has(path)) {
      seen.add(path);
      const page: Page<Card> | null = await request<Page<Card>>(path,signal).catch(error => {
        if (!cards.length || signal.aborted) throw error;
        return null;
      });
      if (!page) break;
      cards.push(...page.data);
      path = page.next_page;
    }
    return cards.length ? cards : null;
  };
  const pages = await available(italian ? [search('it'), search('en')] : [search('en'), search('it')], signal);
  const cards = pages.flat();
  const rank = new Map(scan.candidates.map((id,index) => [id,index]));
  const prints = new Map<string, number>();
  for (const card of cards) {
    const score = rank.get(card.id);
    if (score !== undefined) prints.set(card.set + '/' + card.collector_number, score);
  }
  const priority = (card:Card) => rank.get(card.id) ??
    ((prints.get(card.set + '/' + card.collector_number) ?? Infinity) + .5);
  return cards.sort((a,b) => priority(a)-priority(b));
}
