'use client';
import { useEffect, useState } from 'react';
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
  useEffect(() => {
    const refresh = () => {
      const { journal } = loadWebLiveGameJournal(groupId, accountId);
      setLocal(journal?.pendingFinalization || journal?.pendingCancel ? 'pending' : journal?.record.status === 'active' ? 'active' : null);
    };
    refresh();
    window.addEventListener('focus', refresh);
    window.addEventListener('storage', refresh);
    return () => { window.removeEventListener('focus', refresh); window.removeEventListener('storage', refresh); };
  }, [accountId, groupId]);
  if (!active && !local) return null;
  return <Button className="w-full" onClick={event => { event.stopPropagation(); router.push(`/table/${groupId}/play`); }}>
    {local === 'pending' ? copy({it:'Recupera salvataggio',en:'Recover pending save'}) : copy({it:'Riprendi partita',en:'Resume game'})}
  </Button>;
}
