'use client';
import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/components/language-provider';
import { useArenaActiveGame } from '@/hooks/use-arena-active-game';
import { recoverySummary } from '@/packages/domain/recovery-summary';
import { loadWebLiveGameJournal } from '@/lib/live-game-offline';

export function DashboardResume({ accountId, groupId, adminMode }: { accountId: string; groupId: string; adminMode: boolean }) {
  const router = useRouter();
  const { copy, language } = useLanguage();
  const active = useArenaActiveGame(accountId, groupId, adminMode);
  const [local, setLocal] = useState<'active' | 'pending' | null>(null);
  const [detail, setDetail] = useState('');
  const refresh = useCallback(() => {
    const { journal } = loadWebLiveGameJournal(groupId, accountId);
    setDetail(journal ? recoverySummary(journal.record, language, journal.pendingFinalization ? 'finish' :
      journal.pendingCancel ? 'cancel' : journal.needsCreate ? 'create' : journal.mutations.length ? 'update' : 'resume') : '');
    setLocal(journal?.pendingFinalization || journal?.pendingCancel ? 'pending' : journal?.record.status === 'active' ? 'active' : null);
  }, [accountId, groupId, language]);
  // Re-read storage before painting a restored dashboard, including a cleared journal.
  useLayoutEffect(refresh, [refresh]);
  useEffect(() => {
    window.addEventListener('focus', refresh);
    window.addEventListener('storage', refresh);
    return () => { window.removeEventListener('focus', refresh); window.removeEventListener('storage', refresh); };
  }, [refresh]);
  if (!active && !local) return null;
  return <div className="space-y-2">
    {detail && <p className="break-words text-sm text-muted-foreground">{copy({it: 'Centro recupero', en: 'Recovery center'})} · {detail}</p>}
    <Button className="w-full" onClick={event => { event.stopPropagation(); router.push(`/table/${groupId}/play`); }}>
    {local === 'pending' ? copy({it:'Recupera salvataggio',en:'Recover pending save'}) : copy({it:'Riprendi partita',en:'Resume game'})}
  </Button></div>;
}
