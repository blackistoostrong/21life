import { useEffect, useRef, useState } from 'react';
import { sibling, displayText, confirmedPrint, getRulings, searchCards, scanPrints, type CardScan, type Card, type Ruling } from '../../data/card-vision';

type Recents = {read: () => Promise<string[]>; write: (values: string[]) => Promise<void>};
export function useCardVision(italian: boolean, firstTab: 'text' | 'rulings', recents: Recents) {
  const [query, setQuery] = useState('');
  const [printSearch, setPrintSearch] = useState(false);
  const [languageChoice, setLanguageChoice] = useState(false);
  const [results, setResults] = useState<Card[]>([]);
  const [recent, setRecent] = useState<string[]>([]);
  const [card, setCard] = useState<Card | null>(null);
  const [translation, setTranslation] = useState<{id:string; value:Card|null}>();
  useEffect(() => {
    if (!italian || !card || card.lang === 'it') return;
    const controller = new AbortController();
    void sibling(card, 'it', controller.signal).catch(() => null).then(value => {
      if (!controller.signal.aborted) setTranslation({id:card.id, value});
    });
    return () => controller.abort();
  }, [italian, card]);
  const localized = card && translation?.id === card.id ? translation.value : undefined;
  const text = card ? displayText(card, italian, localized) : null;
  const translating = italian && card?.lang !== 'it' && localized === undefined;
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

  const [searchLabel, setSearchLabel] = useState<'prints'|'cards'>('cards');
  const lastScan = useRef<CardScan | undefined>(undefined);
  async function search(text = query, scan?:CardScan) {
    const value = text.trim();
    if (value.length < 2) return;
    request.current?.abort();
    detail.current?.abort();
    const pending = new AbortController();
    request.current = pending;
    setPrintSearch(false);
    setLanguageChoice(false);
    setSearchLabel(scan && firstTab === 'text' ? 'prints' : 'cards');
    lastScan.current = scan;
    setQuery(value);
    setCard(null);
    setResults([]);
    setSearchState('loading');
    saveRecent([value, ...recent.filter(item => item !== value)].slice(0, 6));
    try {
      if (scan?.confirmed) {
        const direct = await confirmedPrint(scan.confirmed, pending.signal).catch(() => null);
        if (pending.signal.aborted) return;
        if (direct && !scan.language && firstTab === 'text' && ['it','en'].includes(direct.lang)) {
          const alt = await sibling(direct, direct.lang === 'it' ? 'en' : 'it', pending.signal).catch(() => null);
          if (pending.signal.aborted) return;
          const choices = alt ? [direct, alt] : [direct];
          setResults(choices);
          setLanguageChoice(true);
          setPrintSearch(true);
          setSearchState('done');
          return;
        }
        if (direct && (scan.language || firstTab === 'rulings')) {
          const physical = scan.language ? await sibling(direct, scan.language, pending.signal).catch(() => null) : direct;
          if (pending.signal.aborted) return;
          if (physical) {
            setSearchState('done');
            select(physical);
            return;
          }
        }
      }
      if (firstTab === 'rulings' && scan?.candidates[0]) {
        // In-game only: use a matching illustration as a rules reference, never for prices.
        const reference = await confirmedPrint(scan.candidates[0], pending.signal).catch(() => null);
        if (pending.signal.aborted) return;
        if (reference && reference.name === scan.name) {
          setSearchState('done');
          select(reference);
          return;
        }
      }
      const prints = scan && firstTab === 'text' ? await scanPrints(scan,scan.language ? scan.language === 'it' : italian,pending.signal) : [];
      const cards = prints.length ? prints : await searchCards(value, italian, pending.signal);
      if (!pending.signal.aborted) {
        setPrintSearch(prints.length > 0);
        setResults(cards);
        setSearchState('done');
        if (scan && prints.length) {
          const confirmed = prints.find(item => item.id === scan.confirmed);
          if (confirmed && scan.language) {
            const physical = prints.find(item => item.lang === scan.language && item.set === confirmed.set &&
              item.collector_number === confirmed.collector_number && item.oracle_id === confirmed.oracle_id);
            if (physical) select(physical);
          }
        } else if (scan && firstTab === 'rulings') {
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
  function retrySearch() {
    return search(query, query === lastScan.current?.name.trim() ? lastScan.current : undefined);
  }
  function back() {
    detail.current?.abort();
    setCard(null);
    if (printSearch || !results.length) {
      setPrintSearch(false);
      setResults([]);
      setSearchState('idle');
      setQuery('');
      lastScan.current = undefined;
    }
  }
  function allPrints() {
    const selected = card ?? results[0];
    if (selected) return search(selected.name, {name:selected.name,candidates:[selected.id]});
  }
  function changePrint() {
    if (!card) return;
    if (printSearch && !languageChoice) { setCard(null); detail.current?.abort(); return; }
    return allPrints();
  }
  return {text, translating, languageChoice, allPrints, searchLabel, retrySearch, changePrint, printSearch, query, setQuery, search, searchState, results, recent, clearRecent: () => saveRecent([]), back,
    card, select, tab, changeTab, rulings, rulingState, loadRulings};
}
