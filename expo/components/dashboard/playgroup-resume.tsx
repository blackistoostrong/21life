import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/contexts/language-context';
import { loadLiveGameOfflineSession } from '@/lib/live-game-offline';
import {useNativeArenaActiveGame} from '@/hooks/use-native-arena-active-game';

export function PlaygroupResume({ accountId, groupId, onResume, featured = false }: { featured?: boolean; accountId: string; groupId: string; onResume: () => void }) {
  const { language } = useLanguage();
  const remote = useNativeArenaActiveGame(accountId, groupId);
  const [result, setResult] = useState<{ key: string; localId: string | null; pending: boolean } | null>(null);
  const key = JSON.stringify([accountId, groupId]);
  useFocusEffect(useCallback(() => {
    setResult(null);
    let active = true;
    void loadLiveGameOfflineSession(groupId, accountId).then(session => {
      if (active) setResult({key, localId: session?.record.status === 'active' ? session.record.id : null,
        pending: Boolean(session?.pendingFinalization || session?.pendingCancel)});
    }).catch(() => undefined);
    return () => { active = false; setResult(null); };
  }, [accountId, groupId, key]));
  const local = result?.key === key ? result : null;
  const localActive = Boolean(local?.localId && local.localId !== remote.unavailableGameId);
  if (!remote.activeGameId && !localActive && !local?.pending) return null;
  return <Button variant={featured ? 'outline' : 'primary'} label={local?.pending ? language === 'it' ? 'Recupera salvataggio' : 'Recover pending save' : language === 'it' ? 'Riprendi partita' : 'Resume game'} onPress={onResume} />;
}
