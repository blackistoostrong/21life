import { describe, expect, it, vi } from 'vitest';
import { createClient } from '@supabase/supabase-js';
import { scopedRealtimeTopic } from '@/lib/scoped-realtime-topic';

vi.mock('expo-crypto', () => ({ randomUUID: () => globalThis.crypto.randomUUID() }));

describe('account subscriptions overlapping asynchronous cleanup', () => {
  it.each(['app-notifications', 'archidekt-sync-requests', 'home-notifications'] as const)('%s reopens without adding bindings to an already subscribed SDK channel', scope => {
    const client = createClient('https://example.test', 'anon', { auth: { persistSession: false, autoRefreshToken: false } });
    const previousTopic = scopedRealtimeTopic(scope, 'actor');
    const previous = client.channel(previousTopic);
    const adapter = (previous as unknown as { channelAdapter: { isJoined: () => boolean } }).channelAdapter;
    vi.spyOn(adapter, 'isJoined').mockReturnValue(true);
    const filter = { event: '*' as const, schema: 'public', table: 'app_notifications', filter: 'user_id=eq.actor' };
    // The installed SDK reuses a registered topic and rejects new Postgres bindings.
    expect(() => client.channel(previousTopic).on('postgres_changes', filter, () => undefined)).toThrow('after `subscribe()`');
    const reopened = client.channel(scopedRealtimeTopic(scope, 'actor'));
    expect(reopened).not.toBe(previous);
    expect(() => reopened.on('postgres_changes', filter, () => undefined)).not.toThrow();
    expect(client.getChannels()).toHaveLength(2);
  });
});
