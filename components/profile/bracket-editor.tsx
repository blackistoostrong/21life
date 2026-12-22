'use client';
import { useLanguage } from '@/components/language-provider';
import { useEffect, useId, useState } from 'react';
import { supabase } from '@/lib/supabase';

type Value = { bracket: string | null; manual_bracket: number | null };
export function BracketEditor({ deckId, owner, refresh }: {
  deckId: string; owner: string; refresh: () => unknown;
}) {
  const { language } = useLanguage();
  const it = language === 'it';
  const selectId = useId();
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
  const selected = value?.manual_bracket ?? 0;
  const effective = value?.bracket ? 'B' + value.bracket : (it ? 'Non indicato' : 'Not set');
  const source = selected ? (it ? 'manuale' : 'manual') : value?.bracket ? (it ? 'importato' : 'imported') : '';
  const options = [automatic, 'B1', 'B2', 'B3', 'B4', 'B5'];
  return <div className="space-y-2 text-foreground">
    <label htmlFor={selectId} className="block font-semibold">Bracket</label>
    <select id={selectId} value={value ? selected : ''} disabled={busy || !value}
      aria-describedby={value ? selectId + '-hint' : undefined}
      className="min-h-12 w-full rounded-xl border border-border bg-background px-3 py-2 text-foreground [color-scheme:dark] focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring"
      onChange={event => void change(Number(event.target.value))}>
      {!value && <option value="">{failed ? (it ? 'Bracket non disponibile' : 'Bracket unavailable') : (it ? 'Caricamento…' : 'Loading…')}</option>}
      {options.map((label, index) => <option key={index} value={index}>{label}</option>)}
    </select>
    {value && <p id={selectId + '-hint'} role="status" className="text-sm text-muted-foreground">
      {busy ? (it ? 'Salvataggio…' : 'Saving…') : <>
        {it ? 'Bracket effettivo' : 'Effective bracket'} · {effective}{source ? ' · ' + source : ''}
      </>}
    </p>}
    {failed && value && <p role="alert" className="text-sm text-foreground">
      {it ? 'Modifica non salvata. Riapri il menu per riprovare.' : 'Change not saved. Open the menu to retry.'}
    </p>}
    {failed && !value && <button className="min-h-12 text-foreground underline" type="button" onClick={() => {
      setFailed(false);
      retry(n => n + 1);
    }}>{it ? 'Riprova' : 'Retry'}</button>}
  </div>;
}
