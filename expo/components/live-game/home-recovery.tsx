import { colors } from '@/constants/theme';
import { feedback } from '@/lib/table-feedback';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { View } from 'react-native';
import { Text } from '@/components/ui/text';
import { Button } from '@/components/ui/button';
import { PhyrexianPanel } from '@/components/ui/phyrexian-panel';
import { useAuth } from '@/contexts/auth-context';
import { useLanguage } from '@/contexts/language-context';
import { loadLiveGameOfflineSession, loadLiveGameOutbox } from '@/lib/live-game-offline';
import { createLiveGameCommandClient } from '@/lib/live-game-command-client';
import { replayLiveGameOutbox } from '@/lib/live-game-outbox-replay';
import { apiPost } from '@/lib/api';
import { recoverySummary, lastServerUpdate } from '../../../packages/domain/recovery-summary';

type Group = { id: string; name: string };
type Row = { id: string; group: Group; detail: string; last: string; archived: boolean };

export function HomeRecovery({ account, groups }: { account: string; groups: Group[] }) {
  const { session } = useAuth();
  const { language } = useLanguage();
  const router = useRouter();
  const it = language === 'it';
  const [rows, setRows] = useState<Row[]>([]);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [reloadToken, refresh] = useState(0);
  const running = useRef(false);
  const focused = useRef(false);
  const [hasFocus, setHasFocus] = useState(false);
  useFocusEffect(useCallback(() => {
    focused.current = true;
    setHasFocus(true);
    return () => { focused.current = false; setHasFocus(false); };
  }, []));
  useEffect(() => {
    if (!hasFocus) return;
    let current = true;
    void feedback.retry(account).catch(() => undefined);
    async function read() {
      const byId = new Map(groups.map(group => [group.id, group]));
      const found = new Map<string, Row>();
      let unavailable = false;
      try {
        for (const item of await loadLiveGameOutbox(account)) {
          const record = item.serverRecord;
          const group = byId.get(record.group_id) ?? { id: record.group_id, name: record.group_id };
          found.set(record.id, { id: record.id, group, archived: true, last: lastServerUpdate(record, item.needsCreate, it),
            detail: recoverySummary(record, language, item.finalization ? 'finish' : item.cancel ? 'cancel' : item.needsCreate ? 'create' : 'update') });
        }
      } catch { unavailable = true; }
      for (const group of groups) {
        if (!current) return;
        try {
          const saved = await loadLiveGameOfflineSession(group.id, account);
          if (!saved || found.has(saved.record.id)) continue;
          found.set(saved.record.id, { id: saved.record.id, group, archived: false, last: lastServerUpdate(saved.serverRecord, saved.needsCreate, it),
            detail: recoverySummary(saved.record, language, saved.pendingFinalization ? 'finish' :
              saved.pendingCancel ? 'cancel' : saved.needsCreate ? 'create' : saved.mutations.length ? 'update' : 'resume') });
        } catch { unavailable = true; }
      }
      if (current) {
        setRows([...found.values()]);
        if (unavailable) setFailed(true);
      }
    }
    // Capture the refresh generation so a previous read cannot publish after this focus pass.
    void read().catch(() => { if (current) setFailed(true); });
    return () => { current = false; };
  }, [account, groups, language, it, reloadToken, hasFocus]);

  async function retry(groupId?: string) {
    if (running.current || !focused.current) return;
    running.current = true;
    setBusy(true);
    setFailed(false);
    try {
      const bound = createLiveGameCommandClient(account, session);
      await replayLiveGameOutbox(bound.client, account, () => {}, () => focused.current, matchId => {
        void apiPost('/api/notifications/match-completed', { matchId }, {
          authenticated: false, headers: { Authorization: 'Bearer ' + bound.accessToken },
        }).catch(() => undefined);
      }, undefined, groupId, feedback.link);
    } catch { setFailed(true); }
    finally {
      running.current = false;
      setBusy(false);
      refresh(value => value + 1);
    }
  }

  if (!rows.length && !failed) return null;
  return <PhyrexianPanel style={{ gap: 12 }}>
    <Text accessibilityRole="header" style={{ fontWeight: '800' }}>{it ? 'Centro recupero' : 'Recovery center'}</Text>
    {failed && <Text accessibilityRole="alert">{it ? 'Recupero incompleto. Controlla la rete e l’accesso.' : 'Recovery incomplete. Check your connection and sign-in.'}</Text>}
    {[...new Map(rows.map(row => [row.group.id, row.group])).values()].map(group => {
      const matches = rows.filter(row => row.group.id === group.id);
      return <View key={group.id} style={{ gap: 8 }}>
        <Text style={{ fontWeight: '700' }}>{group.name}</Text>
        {matches.map(row => <View key={row.id} style={{gap: 4}}><Text>{row.detail}</Text><Text style={{color: colors.muted, fontSize: 13}}>{row.last}</Text></View>)}
        <Button variant="outline" disabled={busy} label={it ? 'Apri tavolo e dettagli' : 'Open table and details'}
          onPress={() => router.push({ pathname: '/table/[id]/play', params: { id: group.id } })} />
        {matches.some(row => row.archived) && <Button variant="ghost" disabled={busy}
          label={it ? 'Riprova in questo gruppo' : 'Retry this group'} onPress={() => void retry(group.id)} />}
      </View>;
    })}
    {rows.some(row => row.archived) && <Button disabled={busy} onPress={() => void retry()}
      label={it ? 'Sincronizza tutti i risultati archiviati' : 'Sync all archived results'} />}
    {failed && <Button variant="ghost" label={it ? 'Rileggi salvataggi' : 'Reload saves'}
      onPress={() => { setFailed(false); refresh(value => value + 1); }} />}
  </PhyrexianPanel>;
}
