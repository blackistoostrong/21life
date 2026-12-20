'use client';
import { useCallback, useEffect, useState } from 'react';
import { loadWebLiveGameJournal } from '@/lib/live-game-offline';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { subscribeToArenaCatalog } from '@/lib/arena-catalog-realtime';
import { readWebLiveCatalog, type WebLiveCatalogResult } from '@/lib/web-live-catalog-read';
import { withRequestDeadline } from '@/packages/data/request-deadline';
import { useCommandScope } from '@/hooks/use-command-scope';
type Result = WebLiveCatalogResult | {
    kind: 'loading' | 'error' | 'offline';
};
/** Private reads belong to one committed account/group, independent of JWT renewal. */
export function useWebLiveCatalog(groupId: string, userId: string | null) {
    const router = useRouter();
    const { context, begin, committed } = useCommandScope<'catalog'>(userId && groupId ? `${userId}:${groupId}` : null, Boolean(userId && groupId));
    const [snapshot, setSnapshot] = useState<{
        context: typeof context;
        result: Result;
    } | null>(null);
    const result: Result = snapshot?.context === context ? snapshot.result : { kind: 'loading' };
    const load = useCallback(async () => {
        if (!userId || !groupId)
            return;
        const job = begin('catalog');
        if (!job)
            return;
        const publish = (next: Result) => {
            if (!job.active())
                return;
            setSnapshot(previous => {
                if (!job.active())
                    return previous;
                // Background failures must never unmount or eject a running game.
                if ((next.kind === 'loading' || next.kind === 'error' || next.kind === 'offline') && previous?.context === context && previous.result.kind === 'ready')
                    return previous;
                return { context, result: next };
            });
        };
        publish({ kind: 'loading' });
        try {
            publish(await withRequestDeadline({ abortSignal: signal => readWebLiveCatalog(supabase, groupId, userId, signal) }, 15000, job.signal));
        }
        catch (error) {
            if (!job.active()) return;
            const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : '';
            if (['42501', 'PGRST301', 'PGRST302', 'PGRST303'].includes(code)) {
                publish({ kind: 'denied' });
            } else {
                const saved = loadWebLiveGameJournal(groupId, userId).journal;
                publish({ kind: saved?.record.group_id === groupId ? 'offline' : 'error' });
            }
        }
        finally {
            job.finish();
        }
    }, [begin, context, groupId, userId]);
    useEffect(() => { void load(); }, [load]);
    useEffect(() => {
        if (!userId || !groupId)
            return;
        return subscribeToArenaCatalog(supabase, groupId, () => {
            if (committed())
                void load();
        }, { scopeKey: context.key ?? '' });
    }, [committed, context, groupId, load, userId]);
    useEffect(() => {
        if (result.kind === 'denied' && committed())
            router.replace(`/table/${groupId}`);
    }, [committed, groupId, result.kind, router]);
    return {
        offline: result.kind === 'offline',
        loading: result.kind === 'loading' || result.kind === 'denied',
        loadError: result.kind === 'error' || result.kind === 'missing',
        arenaName: result.kind === 'ready' ? result.arenaName : '',
        participants: result.kind === 'ready' ? result.participants : [],
        load,
    };
}
