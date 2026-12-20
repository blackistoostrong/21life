import { View, Pressable } from 'react-native';
import { Text } from '@/components/ui/text';
import { useLanguage } from '@/contexts/language-context';
import { colors } from '@/constants/theme';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

type Value = { bracket: string | null; manual_bracket: number | null };
export function BracketEditor({ deckId, owner, refresh }: {
  deckId: string; owner: string; refresh: () => unknown;
}) {
  const { language } = useLanguage();
  const it = language === 'it';
  const [value, setValue] = useState<Value | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    let current = true;
    void supabase.from('decks').select('bracket,manual_bracket').eq('id', deckId).eq('user_id', owner)
      .single().then(({ data, error }) => {
        if (!current) return;
        setValue(data);
        setFailed(Boolean(error || !data));
      });
    return () => { current = false; };
  }, [deckId, owner, attempt]);
  async function change(choice: number) {
    if (busy || !value) return;
    setBusy(true);
    setFailed(false);
    try {
      const { data, error } = await supabase.from('decks').update({ manual_bracket: choice || null })
        .eq('id', deckId).eq('user_id', owner).select('bracket,manual_bracket').single();
      if (error || !data) throw error;
      setValue(data);
      await refresh();
    } catch { setFailed(true); }
    finally { setBusy(false); }
  }
  const automatic = it ? 'Automatico' : 'Automatic';
  const status = failed ? (it ? 'Bracket non disponibile' : 'Bracket unavailable') :
    !value ? '…' : (value.bracket ? 'B' + value.bracket : (it ? 'Non indicato' : 'Not set')) +
    (value.manual_bracket ? (it ? ' · manuale' : ' · manual') : value.bracket ? (it ? ' · importato' : ' · imported') : '');
  const options = [automatic, 'B1', 'B2', 'B3', 'B4', 'B5'];
  return <View style={{gap: 8}}>
    <Text accessibilityLiveRegion="polite">Bracket · {status}</Text>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
      {options.map((label, index) => {
        const selected = !!value && (value.manual_bracket ?? 0) === index;
        return <Pressable key={index} accessibilityRole="radio" accessibilityState={{checked: selected}}
          disabled={busy || !value} onPress={() => void change(index)}
          style={{ minWidth: 48, minHeight: 48, paddingHorizontal: 8, justifyContent: 'center', alignItems: 'center',
            borderWidth: 1, borderRadius: 12, borderColor: selected ? colors.primary : colors.muted }}>
          <Text>{selected ? '✓ ' : ''}{label}</Text>
        </Pressable>;
      })}
      {failed && <Pressable accessibilityRole="button" onPress={() => retry(n => n + 1)} style={{minHeight: 48}}>
        <Text>{it ? 'Riprova' : 'Retry'}</Text></Pressable>}
    </View>
  </View>;
}
