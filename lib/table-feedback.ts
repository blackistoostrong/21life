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
  const { data, error } = await supabase.rpc('save_match_balance', {
    p_group: vote.group, p_match: match, p_rating: vote.rating, p_revision: vote.revision,
  });
  if (error || typeof data !== 'number') throw error ?? Error('FEEDBACK_UNAVAILABLE');
  return data;
});
