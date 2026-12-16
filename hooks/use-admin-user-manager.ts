'use client';
import { useEffect, useRef, useState } from 'react';
import { withRequestDeadline } from '@/packages/data/request-deadline';
import { supabase } from '@/lib/supabase';
import { useLanguage } from '@/components/language-provider';
import { getSupabaseErrorMessage } from '@/lib/supabase-errors';
import type { ProfileDirectoryEntry as ManagedProfile } from '@/lib/types/profile-directory';

const COLUMNS = 'id, username, display_name, archidekt_username, archidekt_auto_import, archidekt_last_sync_at';
const PAGE_SIZE = 20;

/** Owns bounded account searches and cancellable edits for one mounted admin session. */
export function useAdminUserManager(initialQuery: string, onProfileSaved: (profile: ManagedProfile) => void) {
  const { copy: t } = useLanguage();
  const [query, setQuery] = useState(initialQuery);
  const [page, setPage] = useState(0);
  const [results, setResults] = useState<ManagedProfile[]>([]);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<ManagedProfile | null>(null);
  const [displayName, setDisplayName] = useState('');
  const [archidekt, setArchidekt] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const request = useRef(0);
  const saveInFlight = useRef(false);
  const saveController = useRef<AbortController | null>(null);
  useEffect(() => () => { saveController.current?.abort(); saveController.current = null; }, []);
  const editorHeading = useRef<HTMLHeadingElement>(null);

  const editingId = editing?.id;
  useEffect(() => {
    if (editingId) editorHeading.current?.focus();
  }, [editingId]);

  useEffect(() => {
    let active = true;
    const sequence = ++request.current;
    const term = query.trim();
    setResults([]);
    setHasMore(false);
    setError('');
    setSearched(false);
    if (term.length < 2) { setLoading(false); return; }
    setLoading(true);
    const controller = new AbortController();
    const timeout = setTimeout(async () => {
      // Quote PostgREST values and escape LIKE wildcards: punctuation stays literal.
      const literal = JSON.stringify(`%${term.replace(/[\\%_]/g, '\\$&')}%`);
      const filter = `username.ilike.${literal},display_name.ilike.${literal}`;
      try {
        const builder = supabase.from('profiles').select(COLUMNS);
        const { data, error: searchError } = await withRequestDeadline((/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(term)
          ? builder.eq('id', term)
          : builder.or(filter))
          .order('username').order('id')
          .range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE), 15000, controller.signal);
        if (!active || sequence !== request.current) return;
        setLoading(false);
        setSearched(true);
        if (searchError) {
          setError(getSupabaseErrorMessage(searchError, t({ it: 'Ricerca non riuscita. Riprova.', en: 'Search failed. Try again.' })));
          return;
        }
        setResults((data || []).slice(0, PAGE_SIZE));
        setHasMore((data || []).length > PAGE_SIZE);
      } catch {
        if (!active || sequence !== request.current) return;
        setLoading(false);
        setError(t({ it: 'Ricerca non riuscita. Riprova.', en: 'Search failed. Try again.' }));
      }
    }, 300);
    return () => { active = false; clearTimeout(timeout); controller.abort(); };
  }, [page, query, t]);

  async function save() {
    if (!editing || saveInFlight.current) return;
    saveInFlight.current = true;
    const controller = new AbortController();
    saveController.current = controller;
    setSaving(true); setError(''); setSaved(false);
    try {
      const query = supabase.from('profiles')
        .update({ display_name: displayName.trim() || null, archidekt_username: archidekt.trim() || null })
        .eq('id', editing.id).select(COLUMNS);
      const { data, error: saveError } = await withRequestDeadline({
        abortSignal: (signal) => query.abortSignal(signal).single(),
      }, 15000, controller.signal);
      if (saveController.current !== controller) return;
      if (saveError) {
        setError(getSupabaseErrorMessage(saveError, t({ it: 'Salvataggio non riuscito. Riprova.', en: 'Save failed. Try again.' })));
        return;
      }
      setResults((current) => current.map((profile) => profile.id === data.id ? data : profile));
      setEditing(data); setSaved(true); onProfileSaved(data);
    } catch {
      if (saveController.current !== controller) return;
      setError(t({ it: 'Salvataggio non riuscito. Riprova.', en: 'Save failed. Try again.' }));
    } finally {
      saveInFlight.current = false;
      if (saveController.current === controller) { saveController.current = null; setSaving(false); }
    }
  }

  return { query, setQuery, page, setPage, results, searched, loading, hasMore, error, setError, editing, setEditing, displayName, setDisplayName, archidekt, setArchidekt, saving, saved, setSaved, editorHeading, save };
}
