import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/contexts/language-context';
import { loadLiveGameOfflineSession } from '@/lib/live-game-offline';
import { fetchActiveLiveGame } from '@/lib/live-game-service';
import { supabase } from '@/lib/supabase';
import { toUserParticipantKey } from '@/lib/participant-keys';

export function PlaygroupResume({ accountId, groupId, onResume, featured = false }: { featured?: boolean; accountId: string; groupId: string; onResume: () => void }) {
  const { language } = useLanguage();
  const [result, setResult] = useState<{ key: string; active: boolean; pending: boolean } | null>(null);
  const key = JSON.stringify([accountId, groupId]);
  useFocusEffect(useCallback(() => {
    setResult(null);
    let active = true;
    const abort = new AbortController();
    const timeout = setTimeout(() => abort.abort(), 15000);
    let localActive = false;
    let remoteActive = false;
    let pending = false;
    const publish = () => { if (active) setResult({key, active: localActive || remoteActive, pending}); };
    void loadLiveGameOfflineSession(groupId, accountId).then(session => {
      localActive = session?.record.status === 'active';
      pending = Boolean(session?.pendingFinalization || session?.pendingCancel);
      publish();
    }).catch(() => undefined);
    void fetchActiveLiveGame(supabase, groupId, toUserParticipantKey(accountId), abort.signal).then(game => {
      remoteActive = Boolean(game); publish();
    }).catch(() => undefined).finally(() => clearTimeout(timeout));
    return () => { active = false; clearTimeout(timeout); abort.abort(); setResult(null); };
  }, [accountId, groupId, key]));
  if (result?.key !== key || (!result.active && !result.pending)) return null;
  return <Button variant={featured ? 'outline' : 'primary'} label={result.pending ? language === 'it' ? 'Recupera salvataggio' : 'Recover pending save' : language === 'it' ? 'Riprendi partita' : 'Resume game'} onPress={onResume} />;
}
