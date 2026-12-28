import { withRequestDeadline } from '../../packages/data/request-deadline';
import type { SupabaseClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { balance, recordedForecast, type BalanceData } from '../../packages/domain/table-balance';
import type { LiveGameRecord } from '@/lib/live-game';


const cache = new Map<string, BalanceData>();
const pending = new Map<string, ReturnType<typeof balance>>();
const scope = (account: string, group: string) => account + ':' + group;
export async function fetchBalance(account: string, group: string, timeout = 8000, signal?: AbortSignal) {
  const {supabase} = await import('@/lib/supabase');
  const {data, error} = await withRequestDeadline({
    abortSignal: requestSignal => supabase.rpc('table_balance_data', {p_group:group}).abortSignal(requestSignal),
  }, timeout, signal);
  if (error || data?.group !== group || !data.decks) return null;
  cache.set(scope(account, group), data);
  return data as BalanceData;
}
export async function capturePrediction(record: LiveGameRecord) {
  const data = cache.get(scope(record.created_by, record.group_id));
  if (!data || pending.has(record.id)) return;
  if (record.started_at && Date.parse(data.asOf) > Date.parse(record.started_at)) return;
  const prediction = balance(record.state.players, data);
  pending.set(record.id, prediction);
  try { await store(record, prediction); } catch { /* The in-memory snapshot can still be sent. */ }
}
export async function publishPrediction(record: LiveGameRecord, client: SupabaseClient) {
  const prediction = pending.get(record.id) ?? await readPending(record).catch(() => null);
  if (!prediction) return;
  const deadline = new AbortController();
  const timer = setTimeout(() => deadline.abort(), 2500);
  try {
    const {error} = await client.from('table_predictions').insert({
      live_id: record.id, group_id: record.group_id, author_id: record.created_by, prediction,
    }).abortSignal(deadline.signal);
    if (!error || error.code === '23505') {
      pending.delete(record.id);
      await remove(record).catch(() => undefined);
    }
  } finally { clearTimeout(timer); }
}


const storageId = (record: LiveGameRecord) =>
  '21life:prediction:v1:' + scope(record.created_by, record.group_id) + ':' + record.id;
async function store(record: LiveGameRecord, prediction: ReturnType<typeof balance>) {
  return AsyncStorage.setItem(storageId(record), JSON.stringify(prediction));
}
async function readPending(record: LiveGameRecord) {
  const raw = await AsyncStorage.getItem(storageId(record));
  return raw ? JSON.parse(raw) as ReturnType<typeof balance> : null;
}
async function remove(record: LiveGameRecord) {
  return AsyncStorage.removeItem(storageId(record));
}

export async function loadComparison({account,group,live}:{account:string;group:string;live:string}, signal:AbortSignal) {
  const {supabase} = await import('@/lib/supabase');
  const [game,forecast] = await Promise.all([
    supabase.from('live_games').select('match_id').eq('id',live).eq('group_id',group).eq('status','ended').abortSignal(signal).maybeSingle(),
    supabase.from('table_predictions').select('prediction').eq('live_id',live).eq('group_id',group).abortSignal(signal).maybeSingle(),
  ]);
  if (!game.data?.match_id) return null;
  const records = await fetchBalance(account,group,6000,signal).catch(() => null);
  const score = records?.observations?.[game.data.match_id]?.score;
  if (!records && !forecast.data) return null;
  return {predicted:recordedForecast(forecast.data?.prediction),provisional:forecast.data?.prediction?.provisional,observed:score == null ? null : score*100};
}
