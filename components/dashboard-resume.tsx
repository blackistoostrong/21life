'use client';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/components/language-provider';
import { useArenaActiveGame } from '@/hooks/use-arena-active-game';
import { lastServerUpdate, recoverySummary } from '@/packages/domain/recovery-summary';
import { feedback } from '@/lib/table-feedback';
import { webJournalHasPendingOperations } from '@/lib/live-game-journal-contract';
import { clearWebLiveGameJournal, type WebLiveGameJournal, loadWebLiveGameJournal } from '@/lib/live-game-offline';

export function DashboardResume({ accountId, groupId, groupName, adminMode }: { groupName?: string; accountId: string; groupId: string; adminMode: boolean }) {
  const router = useRouter();
  const { copy, language } = useLanguage();
  const active = useArenaActiveGame(accountId, groupId, adminMode);
  const [local, setLocal] = useState<'active' | 'pending' | null>(null);
  const [selected, inspect] = useState<WebLiveGameJournal | null>(null);
  const [changed, setChanged] = useState(false);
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
  async function discard() {
    if (!selected) return;
    const live = selected.record.id;
    const result = clearWebLiveGameJournal(groupId, accountId, live, selected);
    setChanged(!result.ok);
    inspect(null);
    if (result.ok) await feedback.discard({account:accountId,group:groupId,live}).catch(() => setChanged(true));
    refresh();
    window.dispatchEvent(new Event('storage'));
  }
  if (!active && !local && !changed) return null;
  return <div className="space-y-2">
    {changed && <p role="alert">{copy({it:'Salvataggio cambiato o non disponibile. Ricontrolla i dettagli.', en:'Save changed or unavailable. Check details again.'})}</p>}
    {detail && <p className="break-words text-sm text-muted-foreground">{copy({it: 'Centro recupero', en: 'Recovery center'})} · {detail}</p>}
    <Button className="w-full" onClick={event => { event.stopPropagation(); router.push(`/table/${groupId}/play`); }}>
    {local === 'pending' ? copy({it:'Recupera salvataggio',en:'Recover pending save'}) : copy({it:'Riprendi partita',en:'Resume game'})}
  </Button>
    {local && <Button variant="outline" type="button" onClick={event => {
      event.stopPropagation();
      inspect(selected ? null : loadWebLiveGameJournal(groupId,accountId).journal);
    }}>{copy({it:'Dettagli recupero',en:'Recovery details'})}</Button>}
    {selected && <div className="space-y-2 break-words" onClick={event => event.stopPropagation()}>
      <p>{groupName} · {new Date(selected.record.started_at || selected.record.created_at).toLocaleString(language)}</p>
      <p>{lastServerUpdate(selected.serverRecord, selected.needsCreate, language === 'it')}</p>
      <p>{copy({it:'Lo scarto elimina solo questa copia locale e il voto in attesa.',en:'Discard removes this local copy and its pending vote only.'})}</p>
      <Button variant="destructive" onClick={() => void discard()}>{copy({it:'Conferma scarto',en:'Confirm discard'})}</Button>
      <Button variant="ghost" onClick={() => inspect(null)}>{copy({it:'Annulla',en:'Cancel'})}</Button>
    </div>}
  </div>;
}

export function SyncSavedGroups({account,groups}:{account:string;groups:readonly {id:string; name:string}[]}) {
  const {language} = useLanguage();
  const it = language === 'it';
  const [pending, setPending] = useState<WebLiveGameJournal[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const lifetime = useRef<AbortController | null>(null);
  useEffect(() => {
    const refresh = () => setPending(groups.flatMap(g => {
      const result = loadWebLiveGameJournal(g.id, account);
      return result.journal && webJournalHasPendingOperations(result.journal) ? [result.journal] : [];
    }));
    refresh();
    window.addEventListener('storage',refresh);
    window.addEventListener('focus',refresh);
    return () => {window.removeEventListener('storage',refresh);window.removeEventListener('focus',refresh);};
  }, [account,groups]);
  useEffect(() => () => lifetime.current?.abort(), [lifetime]);
  async function sync(list: WebLiveGameJournal[]) {
    if (lifetime.current) return;
    const controller = new AbortController();
    lifetime.current = controller;
    setBusy(true);
    setMessage('');
    let failed = 0;
    try {
      const {recoverSavedGame} = await import('@/lib/web-live-recovery');
      for (const saved of list) {
        if (controller.signal.aborted) return;
        try { await recoverSavedGame(account,saved,controller.signal); } catch { failed++; }
      }
    } catch { failed = list.length; }
    finally {
      lifetime.current = null;
      if (!controller.signal.aborted) {
        setBusy(false);
        if (failed) setMessage(it ? 'Recupero incompleto. Controlla rete, accesso e stato del tavolo.' : 'Recovery incomplete. Check your connection, sign-in and table status.');
        window.dispatchEvent(new Event('storage'));
      }
    }
  }
  if (!pending.length && !message) return null;
  return <section className="space-y-3 rounded-xl border border-border p-4">
    <h2 className="font-bold">{it ? 'Centro recupero' : 'Recovery center'}</h2>
    {pending.map(item => <div key={item.record.id} className="flex flex-wrap items-center justify-between gap-2">
      <span>{groups.find(g => g.id === item.record.group_id)?.name}</span>
      <Button variant="outline" disabled={busy} onClick={() => void sync([item])}>{it ? 'Riprova' : 'Retry'}</Button>
    </div>)}
    {pending.length > 1 && <Button disabled={busy} onClick={() => void sync(pending)}>{it ? 'Sincronizza tutti i gruppi' : 'Sync all groups'}</Button>}
    {message && <p role="alert">{message}</p>}
  </section>;
}
