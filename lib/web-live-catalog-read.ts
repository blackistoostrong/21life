import type { SupabaseClient } from '@supabase/supabase-js';
import { toGuestParticipantKey, toUserParticipantKey } from '@/lib/participant-keys';
import { loadWebLiveGameSetup } from '@/lib/live-game-setup';
import type { WebTrackerParticipant } from '@/lib/types/web-tracker';
type GroupPayload = {
    id: string;
    name: string;
    group_members: Array<{
        user_id: string;
        profiles: {
            id: string;
            username: string;
            display_name: string | null;
        } | null;
    }>;
};
type UserDeck = {
    id: string;
    user_id: string;
    name: string;
    commander: string;
    commander_image: string | null;
    is_favorite: boolean;
    source_type?: string | null;
};
type GuestPayload = {
    id: string;
    display_name: string;
    arena_guest_decks: Array<{
        id: string;
        name: string;
        commander: string;
        commander_image: string | null;
    }>;
};
export type WebLiveCatalogResult = {
    kind: 'missing' | 'denied';
} | {
    kind: 'ready';
    arenaName: string;
    participants: WebTrackerParticipant[];
};
/** Preserve the existing projection; all sibling reads share cancellation ownership. */
export async function readWebLiveCatalog(client: SupabaseClient, groupId: string, userId: string, parentSignal: AbortSignal): Promise<WebLiveCatalogResult> {
    const controller = new AbortController();
    const abort = () => controller.abort();
    parentSignal.addEventListener('abort', abort, { once: true });
    const signal = controller.signal;
    try {
        parentSignal.throwIfAborted();
        const [{ data: group, error: groupError }, { data: guests, error: guestsError }] = await Promise.all([
            client
                .from('groups')
                .select(`
            id,
            name,
            group_members (
              user_id,
              profiles (id, username, display_name)
            )
          `)
                .eq('id', groupId)
                .abortSignal(signal).maybeSingle(),
            client
                .from('arena_guests')
                .select(`
            id,
            display_name,
            arena_guest_decks (id, name, commander, commander_image)
          `)
                .eq('group_id', groupId)
                .order('last_played_at', { ascending: false, nullsFirst: false }).abortSignal(signal),
        ]);
        if (groupError)
            throw groupError;
        if (guestsError)
            throw guestsError;
        signal.throwIfAborted();
        if (!group)
            return { kind: 'missing' };
        const payload = group as unknown as GroupPayload;
        if (!payload.group_members.some((member) => member.user_id === userId)) {
            return { kind: 'denied' };
        }
        const memberIds = payload.group_members.map((member) => member.user_id);
        const userDecks: UserDeck[] = [];
        const pageSize = 100;
        // Bound concurrency for large Playgroups. A stable tie-breaker keeps page boundaries deterministic.
        const remaining = Array.from(new Set(memberIds));
        const readMemberDecks = async () => {
            while (remaining.length) {
                const owner = remaining.shift()!;
                for (let offset = 0; ; offset += pageSize) {
                    signal.throwIfAborted();
                    const { data, error } = await client.from('decks')
                        .select('id,user_id,name,commander,commander_image,is_favorite')
                        .eq('user_id', owner).is('group_id', null)
                        .or('source_type.is.null,source_type.neq.occasional')
                        .order('is_favorite', { ascending: false })
                        .order('created_at', { ascending: false }).order('id')
                        .range(offset, offset + pageSize - 1).abortSignal(signal);
                    if (error) throw error;
                    userDecks.push(...(data ?? []) as UserDeck[]);
                    if (!data || data.length < pageSize) break;
                }
            }
        };
        await Promise.all(Array.from({ length: Math.min(4, remaining.length) }, readMemberDecks));
        signal.throwIfAborted();
        const restoredIds = loadWebLiveGameSetup(groupId, userId).seats.flatMap(seat => seat.deckId ? [seat.deckId] : []);
        if (restoredIds.length) {
            const { data: restored, error: restoreError } = await client.from('decks')
                .select('id,user_id,name,commander,commander_image,is_favorite,source_type')
                .in('id', restoredIds).in('user_id', memberIds).eq('group_id', groupId).eq('source_type', 'occasional').abortSignal(signal);
            signal.throwIfAborted();
            if (restoreError)
                throw restoreError;
            userDecks.push(...(restored ?? []) as UserDeck[]);
        }
        const memberOptions: WebTrackerParticipant[] = payload.group_members
            .filter((member) => member.profiles)
            .map((member) => ({
            key: toUserParticipantKey(member.user_id),
            displayName: member.profiles!.display_name?.trim() || member.profiles!.username,
            isGuest: false,
            userId: member.user_id,
            guestId: null,
            decks: userDecks.filter((deck) => deck.user_id === member.user_id).map((deck) => ({
                id: deck.id,
                name: deck.name,
                commander: deck.commander,
                commanderImage: deck.commander_image,
                isFavorite: deck.is_favorite,
                isOccasional: deck.source_type === 'occasional',
            })),
        }));
        const guestOptions: WebTrackerParticipant[] = ((guests ?? []) as GuestPayload[]).map((guest) => ({
            key: toGuestParticipantKey(guest.id),
            displayName: guest.display_name,
            isGuest: true,
            userId: null,
            guestId: guest.id,
            decks: (guest.arena_guest_decks ?? []).map((deck) => ({
                id: deck.id,
                name: deck.name,
                commander: deck.commander,
                commanderImage: deck.commander_image,
                isFavorite: false,
            })),
        }));
        return { kind: 'ready', arenaName: payload.name, participants: [...memberOptions, ...guestOptions] };
    }
    finally {
        controller.abort();
        parentSignal.removeEventListener('abort', abort);
    }
}
