import { balance, type BalanceData } from '../../packages/domain/table-balance';
import type { LiveGameRecord } from '@/lib/live-game';


const cache = new Map<string, BalanceData>();
const pending = new Map<string, ReturnType<typeof balance>>();
const scope = (account: string, group: string) => account + ':' + group;
export async function fetchBalance(account: string, group: string) {
  const {supabase} = await import('@/lib/supabase');
  const {data, error} = await supabase.rpc('table_balance_data', {p_group:group});
  if (error || data?.group !== group || !data.decks) return null;
  cache.set(scope(account, group), data);
  return data as BalanceData;
}
export function capturePrediction(record: LiveGameRecord) {
  const data = cache.get(scope(record.created_by, record.group_id));
  if (!data || pending.has(record.id)) return;
  pending.set(record.id, balance(record.state.players, data));
}
export async function publishPrediction(record: LiveGameRecord) {
  const prediction = pending.get(record.id);
  if (!prediction) return;
  const {supabase} = await import('@/lib/supabase');
  const {error} = await supabase.from('table_predictions').insert({
    live_id:record.id, group_id:record.group_id, author_id:record.created_by, prediction,
  });
  if (!error || error.code === '23505') pending.delete(record.id);
}
