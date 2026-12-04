import { useEffect } from 'react';
import { AppState } from 'react-native';
import { useAuth } from '@/contexts/auth-context';
import { processArchidektSyncRequests, runArchidektAutoSync } from '@/lib/archidekt-auto-sync';
import { supabase } from '@/lib/supabase';
import { scopedRealtimeTopic } from '@/lib/scoped-realtime-topic';

const CHECK_INTERVAL_MS = 30 * 60 * 1000;

export function ArchidektAutoSync() {
  const { user } = useAuth();
  const userId = user?.id;

  useEffect(() => {
    if (!userId) return;
    let active = true;

    const sync = () => {
      if (!active) return;
      void Promise.all([
        runArchidektAutoSync(userId),
        processArchidektSyncRequests(userId),
      ])
        .then((result) => {
          const syncResult = result[0];
          if (syncResult.inserted > 0 || syncResult.updated > 0 || syncResult.skipped > 0) {
            console.info('Archidekt background sync completed', syncResult);
          }
        })
        .catch((error) => {
          console.warn(
            'Archidekt background sync failed',
            error instanceof Error ? error.message : error,
          );
        });
    };

    const channel = supabase
      .channel(scopedRealtimeTopic('archidekt-sync-requests', userId))
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'archidekt_sync_requests',
        filter: `user_id=eq.${userId}`,
      }, () => {
        if (!active) return;
        void processArchidektSyncRequests(userId).catch((error) => {
          console.warn(
            'Requested Archidekt sync failed',
            error instanceof Error ? error.message : error,
          );
        });
      })
      .subscribe((status) => {
        if (active && status === 'SUBSCRIBED') {
          void processArchidektSyncRequests(userId).catch((error) => {
            console.warn(
              'Requested Archidekt sync failed',
              error instanceof Error ? error.message : error,
            );
          });
        }
      });

    sync();
    const interval = setInterval(sync, CHECK_INTERVAL_MS);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') sync();
    });

    return () => {
      active = false;
      clearInterval(interval);
      subscription.remove();
      void supabase.removeChannel(channel);
    };
  }, [userId]);

  return null;
}
