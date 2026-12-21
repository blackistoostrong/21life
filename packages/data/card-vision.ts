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
export async function searchCards(query: string, italian: boolean, signal: AbortSignal) {
  const phrase = query.replace(/["\\]/g, ' ').trim();
  if (!phrase) return [];
  const queryFor = (language: string) => '?q=' + encodeURIComponent(language + ' "' + phrase + '" game:paper');
  const english = request<Page<Card>>('/cards/search' + queryFor('lang:en'), signal);
  const local = italian ? request<Page<Card>>('/cards/search' + queryFor('lang:it') + '&include_multilingual=true', signal) : null;
  const [base, translated] = await Promise.all([english, local]);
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
