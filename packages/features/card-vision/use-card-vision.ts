import { useEffect, useRef, useState } from 'react';
import { getRulings, searchCards, type Card, type Ruling } from '../../data/card-vision';

type Recents = {read: () => Promise<string[]>; write: (values: string[]) => Promise<void>};
export function useCardVision(italian: boolean, firstTab: 'text' | 'rulings', recents: Recents) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Card[]>([]);
  const [recent, setRecent] = useState<string[]>([]);
  const [card, setCard] = useState<Card | null>(null);
  const [tab, setTab] = useState<'text' | 'rulings' | 'prices'>(firstTab);
  const [rulings, setRulings] = useState<Ruling[]>([]);
  const [searchState, setSearchState] = useState<'idle'|'loading'|'done'|'error'>('idle');
  const [rulingState, setRulingState] = useState<'idle'|'loading'|'done'|'error'>('idle');
  const editedRecents = useRef(false);
  useEffect(() => {
    let active = true;
    void recents.read().then(values => {
      if (active && !editedRecents.current) setRecent(values);
    }).catch(() => undefined);
    return () => {active = false;};
  }, [recents]);
  function saveRecent(values: string[]) {
    editedRecents.current = true;
    setRecent(values);
    void recents.write(values).catch(() => undefined);
  }

  const request = useRef<AbortController | null>(null);
  const detail = useRef<AbortController | null>(null);
  useEffect(() => () => { request.current?.abort(); detail.current?.abort(); }, []);

  async function search(text = query, scanned = false) {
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
    saveRecent([value, ...recent.filter(item => item !== value)].slice(0, 6));
    try {
      const cards = await searchCards(value, italian, pending.signal);
      if (!pending.signal.aborted) {
        setResults(cards);
        setSearchState('done');
        if (scanned) {
          const exact = cards.filter(item => [item.name, item.printed_name].some(
            name => name?.toLowerCase() === value.toLowerCase()));
          if (exact.length === 1) select(exact[0]);
        }
      }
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
  return {query, setQuery, search, searchState, results, recent, clearRecent: () => saveRecent([]), back: () => {detail.current?.abort(); setCard(null);},
    card, select, tab, changeTab, rulings, rulingState, loadRulings};
}
