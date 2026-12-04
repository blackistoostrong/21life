'use client';
import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/components/language-provider';
import { useArenaActiveGame } from '@/hooks/use-arena-active-game';
import { loadWebLiveGameJournal } from '@/lib/live-game-offline';

export function DashboardResume({ accountId, groupId, adminMode }: { accountId: string; groupId: string; adminMode: boolean }) {
  const router = useRouter();
  const { copy } = useLanguage();
  const active = useArenaActiveGame(accountId, groupId, adminMode);
  const [local, setLocal] = useState<'active' | 'pending' | null>(null);
  const refresh = useCallback(() => {
    const { journal } = loadWebLiveGameJournal(groupId, accountId);
    setLocal(journal?.pendingFinalization || journal?.pendingCancel ? 'pending' : journal?.record.status === 'active' ? 'active' : null);
  }, [accountId, groupId]);
  // Re-read storage before painting a restored dashboard, including a cleared journal.
  useLayoutEffect(refresh, [refresh]);
  useEffect(() => {
    window.addEventListener('focus', refresh);
    window.addEventListener('storage', refresh);
    return () => { window.removeEventListener('focus', refresh); window.removeEventListener('storage', refresh); };
  }, [refresh]);
  if (!active && !local) return null;
  return <Button className="w-full" onClick={event => { event.stopPropagation(); router.push(`/table/${groupId}/play`); }}>
    {local === 'pending' ? copy({it:'Recupera salvataggio',en:'Recover pending save'}) : copy({it:'Riprendi partita',en:'Resume game'})}
  </Button>;
}
