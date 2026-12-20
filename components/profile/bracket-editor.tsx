'use client';
import { useLanguage } from '@/components/language-provider';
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
  return <fieldset className="space-y-2">
    <legend aria-live="polite">Bracket · {status}</legend>
    <div className="flex flex-wrap gap-2">
      {options.map((label, index) => <button key={index} type="button"
        aria-pressed={!!value && (value.manual_bracket ?? 0) === index}
        className="min-h-12 min-w-12 rounded-xl border border-border px-3 text-sm aria-pressed:border-emerald-400 aria-pressed:bg-emerald-400/15 aria-pressed:font-bold"
        disabled={busy || !value} onClick={() => void change(index)}>{label}</button>)}
      {failed && <button type="button" onClick={() => retry(n => n + 1)}>{it ? 'Riprova' : 'Retry'}</button>}
    </div>
  </fieldset>;
}
