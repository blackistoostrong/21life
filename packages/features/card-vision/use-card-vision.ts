import { useEffect, useRef, useState } from 'react';
import { getRulings, searchCards, type Card, type Ruling } from '../../data/card-vision';

export function useCardVision(italian: boolean, firstTab: 'text' | 'rulings') {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Card[]>([]);
  const [recent, setRecent] = useState<string[]>([]);
  const [card, setCard] = useState<Card | null>(null);
  const [tab, setTab] = useState(firstTab);
  const [rulings, setRulings] = useState<Ruling[]>([]);
  const [searchState, setSearchState] = useState<'idle'|'loading'|'done'|'error'>('idle');
  const [rulingState, setRulingState] = useState<'idle'|'loading'|'done'|'error'>('idle');
  const request = useRef<AbortController | null>(null);
  const detail = useRef<AbortController | null>(null);
  useEffect(() => () => { request.current?.abort(); detail.current?.abort(); }, []);

  async function search(text = query) {
    const value = text.trim();
    if (value.length < 2) return;
    request.current?.abort();
    detail.current?.abort();
    const pending = new AbortController();
    request.current = pending;
    setQuery(value);
    setCard(null);
    setResults([]);
    setSearchState('loading');
    setRecent(current => [value, ...current.filter(item => item !== value)].slice(0, 6));
    try {
      const cards = await searchCards(value, italian, pending.signal);
      if (!pending.signal.aborted) { setResults(cards); setSearchState('done'); }
    } catch { if (!pending.signal.aborted) setSearchState('error'); }
  }

  async function loadRulings(selected: Card) {
    detail.current?.abort();
    const pending = new AbortController();
    detail.current = pending;
    setRulingState('loading');
    try {
      const items = await getRulings(selected, pending.signal);
      if (!pending.signal.aborted) { setRulings(items); setRulingState('done'); }
    } catch { if (!pending.signal.aborted) setRulingState('error'); }
  }
  function select(selected: Card) {
    detail.current?.abort();
    setCard(selected);
    setTab(firstTab);
    setRulings([]);
    setRulingState('idle');
    if (firstTab === 'rulings') void loadRulings(selected);
  }
  function changeTab(next: typeof tab) {
    setTab(next);
    if (next === 'rulings' && card && (rulingState === 'idle' || rulingState === 'error')) void loadRulings(card);
  }
  return {query, setQuery, search, searchState, results, recent, clearRecent: () => setRecent([]),
    card, select, tab, changeTab, rulings, rulingState, loadRulings};
}
