'use client';

import { useLanguage } from '@/components/language-provider';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAdminUserManager } from '@/hooks/use-admin-user-manager';
import type { ProfileDirectoryEntry as ManagedProfile } from '@/lib/types/profile-directory';
export type { ProfileDirectoryEntry as ManagedProfile } from '@/lib/types/profile-directory';

export function UserManager({ onEditDecks, onProfileSaved, decksBusy = false, initialQuery = '' }: {
  onEditDecks: (profile: ManagedProfile) => void;
  onProfileSaved: (profile: ManagedProfile) => void;
  decksBusy?: boolean;
  initialQuery?: string;
}) {
  const { copy: t } = useLanguage();
  const { query, setQuery, page, setPage, results, searched, loading, hasMore, error, setError, editing, setEditing, displayName, setDisplayName, archidekt, setArchidekt, saving, saved, setSaved, editorHeading, save } = useAdminUserManager(initialQuery, onProfileSaved);
  return <Card className="phyrexian-panel mb-8">
    <CardHeader>
      <CardTitle>{t({ it: 'Gestione utenti', en: 'User management' })}</CardTitle>
      <CardDescription>{t({ it: 'Cerca un account, modifica il profilo o gestisci la sua collezione di mazzi.', en: 'Find an account, edit its profile or manage its deck collection.' })}</CardDescription>
    </CardHeader>
    <CardContent className="space-y-4">
      <label className="block space-y-2 text-sm font-medium">
        <span>{t({ it: 'Cerca per username, nickname o ID account', en: 'Search by username, nickname or account ID' })}</span>
        <Input type="search" value={query} maxLength={100} onChange={(event) => { setPage(0); setQuery(event.target.value); }} placeholder={t({ it: 'Inserisci almeno 2 caratteri', en: 'Enter at least 2 characters' })} />
      </label>
      <p role="status" className="text-sm text-muted-foreground">{loading ? t({ it: 'Ricerca in corso…', en: 'Searching…' }) : searched ? t({ it: `Pagina ${page + 1} · ${results.length} risultati`, en: `Page ${page + 1} · ${results.length} results` }) : t({ it: 'Gli account compaiono solo dopo una ricerca.', en: 'Accounts appear after a search.' })}</p>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <ul className="divide-y divide-border">
        {results.map((profile) => <li key={profile.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
          <div className="min-w-0"><p className="break-words font-medium">{profile.display_name || profile.username}</p><p className="break-all text-sm text-muted-foreground">@{profile.username}</p></div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" disabled={saving} onClick={() => { setEditing(profile); setDisplayName(profile.display_name || ''); setArchidekt(profile.archidekt_username || ''); setSaved(false); setError(''); }}>{t({ it: 'Modifica profilo', en: 'Edit profile' })}<span className="sr-only"> @{profile.username}</span></Button>
            <Button variant="outline" disabled={decksBusy} onClick={() => onEditDecks(profile)}>{t({ it: 'Modifica lista mazzi', en: 'Edit deck list' })}<span className="sr-only"> @{profile.username}</span></Button>
          </div>
        </li>)}
      </ul>
      {searched && (page > 0 || hasMore) && <div className="flex gap-2">
        <Button variant="outline" disabled={loading || page === 0} onClick={() => setPage((current) => current - 1)}>{t({ it: 'Precedenti', en: 'Previous' })}</Button>
        <Button variant="outline" disabled={loading || !hasMore} onClick={() => setPage((current) => current + 1)}>{t({ it: 'Successivi', en: 'Next' })}</Button>
      </div>}
      {editing && <form className="space-y-4 border-t border-border pt-4" onSubmit={(event) => { event.preventDefault(); void save(); }}>
        <h3 ref={editorHeading} tabIndex={-1} className="break-words text-lg font-semibold outline-none">{t({ it: 'Modifica profilo', en: 'Edit profile' })}: @{editing.username}</h3>
        <p className="break-all text-xs text-muted-foreground">ID: {editing.id}</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-2 text-sm"><span>{t({ it: 'Nome visualizzato', en: 'Display name' })}</span><Input value={displayName} maxLength={100} disabled={saving} onChange={(event) => { setDisplayName(event.target.value); setSaved(false); }} placeholder={editing.username} /></label>
          <label className="space-y-2 text-sm"><span>{t({ it: 'Username Archidekt', en: 'Archidekt username' })}</span><Input value={archidekt} maxLength={100} disabled={saving} onChange={(event) => { setArchidekt(event.target.value); setSaved(false); }} /></label>
        </div>
        <p className="text-sm text-muted-foreground">{t({ it: 'Lo username di accesso resta invariato. Il nome vuoto usa lo username come nickname.', en: 'The login username stays unchanged. An empty display name falls back to the username.' })}</p>
        <div className="flex flex-wrap gap-2"><Button type="submit" disabled={saving || (displayName.trim() === (editing.display_name || '') && archidekt.trim() === (editing.archidekt_username || ''))}>{saving ? t({ it: 'Salvataggio…', en: 'Saving…' }) : t({ it: 'Salva profilo', en: 'Save profile' })}</Button><Button type="button" variant="outline" disabled={saving} onClick={() => setEditing(null)}>{t({ it: 'Chiudi', en: 'Close' })}</Button></div>
        {saved && <p role="status" className="text-sm">{t({ it: 'Profilo aggiornato.', en: 'Profile updated.' })}</p>}
      </form>}
    </CardContent>
  </Card>;
}
