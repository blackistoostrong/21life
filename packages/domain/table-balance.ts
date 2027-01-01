export type Sample = { bracket: number | null; total: number; n: number; wins: number; weights: number; v2: number; v4: number;
  recentN?: number; recentWeights?: number; recentDelta?: number };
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
// Keep V2/V4 intact for calibration and for reading older snapshots.
function recentEstimate(sample: Sample | undefined, provisional = false) {
  if (!sample || (!sample.bracket && sample.n < (provisional ? 1 : 3))) return null;
  const n = sample.recentN ?? sample.n;
  const weight = sample.recentWeights ?? sample.weights;
  const delta = sample.recentDelta ?? sample.v4;
  // Shrink toward the bracket with little evidence. Smooth the extremes so
  // two well-established decks do not tie just because both hit the V4 cap.
  const raw = 100 * delta / (12 + weight);
  const history = Math.abs(raw) <= 10 ? raw :
    Math.sign(raw) * (10 + 10 * (1 - Math.exp(-(Math.abs(raw) - 10) / 10)));
  const bracket = sample.bracket ? 8 * (sample.bracket - 3) * 12 / (n + 12) : 0;
  // Unbracketed starts carry at most one or two thirds of the smoothed signal.
  const adjusted = provisional ? history * Math.min(1, sample.n / 3) : history;
  return {history:adjusted, bracket, value:adjusted + bracket, n};
}

function forecast(sorted: number[], seats: number, partial = false) {
  if (sorted.length !== seats || seats < 2) return null;
  const top = sorted[seats-1];
  const spread = top - sorted[0];
  const excess = Math.max(0, spread - 8);
  const lead = !partial && seats >= 3 ? top - sorted[seats-2] : 0;
  const dominance = Math.min(10, Math.max(0, lead - 6) * .5);
  return Math.max(0, 100 - spread - excess * excess / 18 - dominance);
}

export function balance(seats: readonly Seat[], data: BalanceData | null) {
  const decks = seats.map(({deckId}) => {
    const sample = deckId && data ? data.decks[deckId] : undefined;
    const v5 = recentEstimate(sample);
    return { deckId, sample, v2: estimate(sample, 'v2'), v4: estimate(sample, 'v4'), v5 };
  });
  const legacy = decks.flatMap(d => d.v5 ? [d.v5.value] : []).sort((a,b) => a-b);
  const allowEarly = seats.length >= 3 && legacy.length > 0;
  const estimates = decks.map(d => d.v5 ?? (allowEarly ? recentEstimate(d.sample, true) : null));
  const scores = estimates.flatMap(e => e ? [e.value] : []).sort((a,b) => a-b);
  const mid = Math.floor(scores.length / 2);
  const median = scores.length ? (scores[mid] + scores[Math.floor((scores.length - 1)/2)]) / 2 : 0;
  function index(version: 'v2' | 'v4') {
    const values = decks.flatMap(d => d[version] ? [d[version].value] : []);
    if (values.length < 2 || values.length !== seats.length) return null;
    return Math.max(0, Math.min(100, 100 - (Math.max(...values) - Math.min(...values))));
  }
  const v5 = forecast(legacy, seats.length);
  const v6 = forecast(scores, seats.length);
  // A missing choice / missing server record is not a new deck. Never infer a
  // neutral strength or a leader penalty for a deck we cannot assess.
  const partial = allowEarly && scores.length === seats.length - 1 && decks.every(d => d.sample)
    ? forecast(scores, scores.length, true) : null;
  const provisional = scores.length > legacy.length;
  const least = Math.min(...estimates.map(e => e?.n ?? 0));
  const confidence: 'low' | 'medium' | 'high' | null = v6 == null && partial == null ? null : least < 5 ? 'low' : least < 15 ? 'medium' : 'high';
  return { formula: 'balance-2026-12-v6', v5, v6, partial, provisional, confidence, observationFormula: data?.observationFormula, asOf: data?.asOf, coverage: scores.length, total: seats.length,
    limited: decks.filter(d => d.sample && d.sample.n < 5).length, v2: index('v2'), v4: index('v4'),
    decks: decks.map((d,i) => {
      const current = estimates[i];
      const delta = current && scores.length >= 2 ? current.value - median : null;
      return {...d, current, delta, deviation: delta != null && Math.abs(delta) >= 15 ? Math.sign(delta) : 0};
    }) };
}

export type Prediction = {v4?:number|null; v5?:number|null; v6?: number|null; provisional?: boolean};
export function recordedForecast(prediction?: Prediction | null) {
  return prediction?.v6 ?? prediction?.v5 ?? prediction?.v4 ?? null;
}
export function forecastLabel(provisional: boolean | undefined, it: boolean) {
  if (provisional) return it ? 'Equilibrio stimato' : 'Estimated balance';
  return it ? 'Equilibrio previsto' : 'Predicted balance';
}
// The visible score compares a deck to the arithmetic mean of rated decks.
// Keep the historical median-based diagnostics in the saved forecast untouched.
function visibleScores(result: ReturnType<typeof balance>) {
  const values = result.decks.flatMap(d => d.current ? [d.current.value] : []);
  const mean = values.length >= 2 ? values.reduce((sum, v) => sum + v, 0) / values.length : null;
  return result.decks.map(({deckId, current}) => ({
    deckId, score: current && mean != null ? signedScore(current.value - mean) : null,
  }));
}
export function tablePreview(seats: readonly Seat[], data: BalanceData | null, it: boolean) {
  const result = balance(seats, data);
  const partial = result.partial != null;
  const label = partial
    ? (it ? 'Equilibrio tra i mazzi · stima parziale sui mazzi valutabili' : 'Deck balance · Partial estimate for rated decks only')
    : result.provisional
      ? (it ? 'Equilibrio tra i mazzi · stima iniziale' : 'Deck balance · Early estimate')
      : (it ? 'Equilibrio tra i mazzi' : 'Deck balance');
  return {label, decks:visibleScores(result), value:result.v6 ?? result.partial, partial};
}
export function alternative(seats: readonly Seat[], data: BalanceData | null, slot: number, deckId: string) {
  if (slot < 0 || slot >= seats.length) return null;
  const next = balance(seats.map((s,i) => i === slot ? { deckId } : s), data);
  const score = visibleScores(next)[slot].score;
  return score ? {score, value:next.v6 ?? next.partial, partial:next.partial != null} : null;
}
export function balanceColor(value: number, observed = false) {
  // V5 accounts for both spread and isolation of the leader. Observed contest has a separate scale.
  if (!observed) {
    const gap = 100 - value;
    return gap >= 15 ? '#ff8585' : gap >= 10 ? '#ffac66' : gap >= 7 ? '#f5d252' : gap >= 4 ? '#c1e86f' : '#80e59f';
  }
  // Fixed bands for observed contest only. Do not rescale the stored measure.
  return value >= 65 ? '#80e59f' : value >= 50 ? '#c1e86f' : value >= 35 ? '#f5d252' : value >= 20 ? '#ffac66' : '#ff8585';
}
function signedScore(delta: number) {
  const points = Math.round(Math.abs(delta));
  const color = points >= 15 ? '#ff8585' : points >= 10 ? '#ffac66' : points >= 5 ? '#f5d252' : '#81e89c';
  const sign = points === 0 ? '' : delta > 0 ? '+' : '−';
  return { color, label: sign + points };
}
