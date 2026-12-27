import { withRequestDeadline } from '@/packages/data/request-deadline';
import { createFeedbackQueue } from '@/packages/data/table-feedback';
import { supabase } from '@/lib/supabase';

export const feedback = createFeedbackQueue({
  async getItem(id) { return localStorage.getItem(id); },
  async setItem(id, value) { localStorage.setItem(id, value); },
  async removeItem(id) { localStorage.removeItem(id); },
  async getAllKeys() { return Object.keys(localStorage); },
}, async (vote, match) => {
  const { data: auth } = await supabase.auth.getSession();
  if (auth.session?.user.id !== vote.account) throw Error('FEEDBACK_ACCOUNT');
  const { data, error } = await withRequestDeadline({abortSignal: signal => supabase.rpc('save_match_balance', {
    p_group: vote.group, p_match: match, p_rating: vote.rating, p_revision: vote.revision,
  }).abortSignal(signal)}, 8000);
  if (error?.message === 'BALANCE_REVISION_CONFLICT') {
    const current = await withRequestDeadline({abortSignal: signal => supabase.rpc('balance_inbox', {
      p_match:match,
    }).abortSignal(signal).maybeSingle<{rating:number|null;revision:number;editable:boolean}>()}, 8000);
    const session = await supabase.auth.getSession();
    if (session.data.session?.user.id !== vote.account || current.error || !current.data) throw error;
    return current.data;
  }
  if (error || typeof data !== 'number') throw error ?? Error('FEEDBACK_UNAVAILABLE');
  return data;
}, async scope => {
  const {data: auth} = await supabase.auth.getSession();
  if (auth.session?.user.id !== scope.account) return null;
  const {data, error} = await withRequestDeadline({abortSignal: signal => supabase
    .from('live_games').select('match_id').eq('id', scope.live).eq('group_id', scope.group)
    .eq('status', 'ended').abortSignal(signal).maybeSingle()}, 5000);
  return error ? null : data?.match_id ?? null;
});
