import { View, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '@/components/ui/text';
import { useLanguage } from '@/contexts/language-context';
import { colors, radii, spacing } from '@/constants/theme';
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
  const [expanded, setExpanded] = useState(false);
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
  const options = [automatic, 'B1', 'B2', 'B3', 'B4', 'B5'];
  const selected = value?.manual_bracket ?? 0;
  const effective = value?.bracket ? 'B' + value.bracket : (it ? 'Non indicato' : 'Not set');
  const source = selected ? (it ? 'manuale' : 'manual') : value?.bracket ? (it ? 'importato' : 'imported') : '';
  const saving = it ? 'Salvataggio…' : 'Saving…';
  const loading = it ? 'Caricamento…' : 'Loading…';
  const error = value
    ? (it ? 'Modifica non salvata. Riapri il menu per riprovare.' : 'Change not saved. Open the menu to retry.')
    : (it ? 'Bracket non disponibile.' : 'Bracket unavailable.');
  return (
    <View style={styles.field}>
      <Text style={styles.label}>Bracket</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Bracket, ${options[selected]}`}
        accessibilityState={{ expanded, disabled: busy || !value }}
        disabled={busy || !value}
        onPress={() => setExpanded(open => !open)}
        style={({ pressed }) => [styles.trigger, expanded && styles.triggerOpen, pressed && styles.pressed]}
      >
        <Text style={styles.choice}>{busy ? saving : value ? options[selected] : failed ? error : loading}</Text>
        <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={18} color={colors.foreground} />
      </Pressable>
      {expanded && value && (
        <View accessibilityRole="radiogroup" style={styles.menu}>
          {options.map((label, index) => (
            <Pressable key={index} accessibilityRole="radio" accessibilityState={{ checked: selected === index }}
              style={({ pressed }) => [styles.option, selected === index && styles.selected, pressed && styles.pressed]}
              onPress={() => {
                setExpanded(false);
                if (index !== selected) void change(index);
              }}>
              <Text style={styles.choice}>{label}</Text>
              {selected === index && <Ionicons name="checkmark" size={18} color={colors.primaryMuted} />}
            </Pressable>
          ))}
        </View>
      )}
      {value && <Text style={styles.hint} accessibilityLiveRegion="polite">
        {it ? 'Bracket effettivo' : 'Effective bracket'} · {effective}{source ? ' · ' + source : ''}
      </Text>}
      {failed && value && <Text accessibilityRole="alert" style={styles.hint}>{error}</Text>}
      {failed && !value && <Pressable accessibilityRole="button" onPress={() => {
        setFailed(false);
        retry(n => n + 1);
      }} style={styles.retry}>
        <Text style={styles.choice}>{it ? 'Riprova' : 'Retry'}</Text>
      </Pressable>}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: spacing.sm },
  label: { color: colors.foreground, fontWeight: '700' },
  trigger: {
    minHeight: 48, paddingVertical: 10, paddingHorizontal: 12, gap: 12,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: colors.cardInset, borderRadius: radii.md, borderWidth: 1, borderColor: colors.border,
  },
  triggerOpen: { borderColor: colors.primaryMuted },
  menu: { gap: 2, padding: 4, backgroundColor: colors.cardInset, borderRadius: radii.md, borderWidth: 1, borderColor: colors.border },
  option: {
    minHeight: 48, paddingVertical: 10, paddingHorizontal: 12, gap: 8,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderRadius: radii.md,
  },
  selected: { backgroundColor: colors.selectionTint },
  pressed: { backgroundColor: colors.primarySurface },
  choice: { color: colors.foreground, fontSize: 15, fontWeight: '600', flexShrink: 1 },
  hint: { color: colors.muted, fontSize: 13 },
  retry: { minHeight: 48, justifyContent: 'center' },
});
