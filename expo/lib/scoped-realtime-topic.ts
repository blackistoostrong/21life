import { randomUUID } from 'expo-crypto';

/** Async removal may leave the previous channel registered during an effect restart. */
export function scopedRealtimeTopic(scope: 'app-notifications' | 'archidekt-sync-requests' | 'home-notifications', userId: string): string {
  return `${scope}:${userId}:${randomUUID()}`;
}
