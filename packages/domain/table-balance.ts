export type Sample = { bracket: number | null; total: number; n: number; wins: number; weights: number; v2: number; v4: number };
export type BalanceData = {
  observationFormula?: string; group: string; asOf: string; decks: Record<string, Sample>;
  observations: Record<string, { formula?: string; score: number; pressure: number | null; distribution: number | null;
    eliminations_score: number | null; survival: number | null }>;
};
type Seat = { deckId?: string | null };
function estimate(sample: Sample | undefined, version: 'v2' | 'v4') {
  if (!sample || (!sample.bracket && sample.n < 3)) return null;
  const weight = version === 'v2' ? sample.n : sample.weights;
  const history = Math.min(15, Math.max(-15, 100 * sample[version] / (12 + weight)));
  const bracket = sample.bracket ? 8 * (sample.bracket - 3) * 12 / (sample.n + 12) : 0;
  return { history, bracket, value: history + bracket };
}
export function balance(seats: readonly Seat[], data: BalanceData | null) {
  const decks = seats.map(({deckId}) => {
    const sample = deckId && data ? data.decks[deckId] : undefined;
    return { deckId, sample, v2: estimate(sample, 'v2'), v4: estimate(sample, 'v4') };
  });
  const scores = decks.flatMap(d => d.v4 ? [d.v4.value] : []).sort((a,b) => a-b);
  const mid = Math.floor(scores.length / 2);
  const median = scores.length ? (scores[mid] + scores[Math.floor((scores.length - 1)/2)]) / 2 : 0;
  function index(version: 'v2' | 'v4') {
    const values = decks.flatMap(d => d[version] ? [d[version].value] : []);
    if (values.length < 2 || values.length !== seats.length) return null;
    return Math.max(0, Math.min(100, 100 - (Math.max(...values) - Math.min(...values))));
  }
  return { formula: 'balance-2026-12-v4', observationFormula: data?.observationFormula, asOf: data?.asOf, coverage: scores.length, total: seats.length,
    limited: decks.filter(d => d.sample && d.sample.n < 5).length, v2: index('v2'), v4: index('v4'),
    decks: decks.map(d => ({ ...d, delta: d.v4 && scores.length >= 2 ? d.v4.value - median : null, deviation: d.v4 && Math.abs(d.v4.value - median) >= 15 ? Math.sign(d.v4.value - median) : 0 })) };
}
export function summary(seats: readonly Seat[], data: BalanceData | null, it: boolean) {
  const result = balance(seats, data);
  return (it ? 'Equilibrio β · ' : 'Balance β · ') + (data ?
    result.coverage + '/' + result.total + (it ? ' mazzi valutabili · ' : ' decks rated · ') + result.limited +
    (it ? ' con meno di 5 partite decisive' : ' with fewer than 5 decisive games')
    : (it ? 'Dati non disponibili' : 'Data unavailable'));
}
export function alternative(seats: readonly Seat[], data: BalanceData | null, slot: number, deckId: string) {
  const before = balance(seats, data).v4;
  const after = balance(seats.map((s,i) => i === slot ? { deckId } : s), data).v4;
  if (after === null || before === null) return {value: after, label: null};
  const delta = Math.round(after) - Math.round(before);
  return {value: after, label: 'Δ ' + (delta > 0 ? '+' : '') + delta};
}
export function balanceColor(value: number, observed = false) {
  // Predicted V4 is 100 minus the spread. Observed contest has a separate scale.
  if (!observed) {
    const gap = 100 - value;
    return gap >= 15 ? '#ff8585' : gap >= 10 ? '#ffac66' : gap >= 7 ? '#f5d252' : gap >= 4 ? '#c1e86f' : '#80e59f';
  }
  return value >= 92 ? '#80e59f' : value >= 85 ? '#c1e86f' : value >= 78 ? '#f5d252' : value >= 70 ? '#ffac66' : '#ff8585';
}
export function deckDetail(d: ReturnType<typeof balance>['decks'][number], it: boolean) {
  if (!d.sample) return it ? 'Dati non disponibili' : 'Data unavailable';
  const { bracket, total, wins, n } = d.sample;
  const warning = d.deviation > 0 ? (it ? 'Sopra il livello del tavolo' : 'Above table level') :
    d.deviation < 0 ? (it ? 'Sotto il livello del tavolo' : 'Below table level') : '';
  return [bracket ? 'B' + bracket : '', warning, total + (total === 1 ? (it ? ' partita' : ' game') : (it ? ' partite' : ' games')),
    n ? Math.round(100*wins/n) + (it ? '% vittorie' : '% wins') : '',
    !d.v4 ? (it ? 'Stima non disponibile' : 'No estimate') :
    !n ? (it ? 'Stima basata sul bracket' : 'Bracket only') :
    'Bracket ' + d.v4.bracket.toFixed(1) + (it ? ' · Storico ' : ' · History ') + d.v4.history.toFixed(1)
  ].filter(Boolean).join(' · ');
}

export function deckIndicator(deck: ReturnType<typeof balance>['decks'][number]) {
  if (deck.delta == null) return { color: '#abb8ae', label: '—' };
  const points = Math.round(Math.abs(deck.delta));
  const color = points >= 15 ? '#ff8585' : points >= 10 ? '#ffac66' : points >= 5 ? '#f5d252' : '#81e89c';
  const sign = points === 0 ? '' : deck.delta > 0 ? '+' : '−';
  return { color, label: sign + points };
}
