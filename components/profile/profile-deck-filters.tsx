'use client';
import { Button } from '@/components/ui/button';
import { Search } from 'lucide-react';
import { useLanguage } from '@/components/language-provider';
import { ManaColorBadge } from '@/components/ui/mana-color-pills';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { MANA_COLOR_LABELS, MANA_COLOR_ORDER } from '@/lib/mana-colors';
import { getProfileDisplayName } from '@/lib/profile-display';
import type { ProfileDirectoryEntry } from '@/lib/types/profile-directory';
import type { ProfileDeckCollectionControls } from '@/hooks/use-profile-deck-collection';

export function ProfileDeckFilters({ controls, adminMode, targetProfiles }: {
  controls: Pick<ProfileDeckCollectionControls, 'visibleDecks' | 'deckSearchQuery' | 'setDeckSearchQuery'
    | 'deckColorFilter' | 'setDeckColorFilter' | 'deckPlayerFilter' | 'setDeckPlayerFilter'
    | 'deckSort' | 'setDeckSort'>;
  adminMode: boolean;
  targetProfiles: ProfileDirectoryEntry[];
}) {
  const { copy: t } = useLanguage();
  const { visibleDecks, deckSearchQuery, setDeckSearchQuery, deckColorFilter, setDeckColorFilter,
    deckPlayerFilter, setDeckPlayerFilter, deckSort, setDeckSort } = controls;
  return <>{(visibleDecks.length > 0 || adminMode || deckSearchQuery || deckColorFilter.length > 0 || deckPlayerFilter !== 'all') && (
    <div className="profile-deck-filters mb-6 rounded-xl border border-border bg-background p-3 sm:p-4">
      <div className={`grid items-start gap-3 ${adminMode ? 'md:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_14rem_14rem]' : 'md:grid-cols-[minmax(0,1fr)_15rem]'}`}>
      <label className={`profile-filter-search flex min-h-12 min-w-0 items-center gap-3 rounded-lg border border-input px-3 focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring ${adminMode ? 'md:col-span-2 xl:col-span-1' : ''}`}>
        <Search aria-hidden="true" className="h-[18px] w-[18px] shrink-0 text-muted-foreground" />
        <input
          value={deckSearchQuery}
          aria-label={t({it:'Cerca mazzi',en:'Search decks'})}
          onChange={(event) => setDeckSearchQuery(event.target.value)}
          placeholder={t({ it: 'Cerca per nome o comandante...', en: 'Search by name or commander...' })}
          type="text"
          enterKeyHint="search"
          className="min-w-0 flex-1 bg-transparent py-3 text-sm text-foreground outline-none placeholder:text-muted-foreground"
        />
      </label>
      {adminMode && (
        <Select
          value={deckPlayerFilter}
          onValueChange={setDeckPlayerFilter}
          disabled={targetProfiles.length === 0}
        >
          <SelectTrigger aria-label={t({it:'Filtra per giocatore',en:'Filter by player'})} className="min-h-12 border-border bg-background text-foreground">
            <SelectValue placeholder={t({ it: 'Filtra per giocatore', en: 'Filter by player' })} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">
              {t({ it: 'Tutti i giocatori', en: 'All players' })}
            </SelectItem>
            {targetProfiles.map((profile) => (
              <SelectItem key={profile.id} value={profile.id}>
                {getProfileDisplayName(profile)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
      <Select value={deckSort} onValueChange={(value) => setDeckSort(value as typeof deckSort)}>
        <SelectTrigger aria-label={t({ it: 'Ordina mazzi', en: 'Sort decks' })} className="min-h-12 border-border bg-background text-foreground">
          <SelectValue placeholder={t({ it: 'Ordina per', en: 'Sort by' })} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="recent">{t({ it: 'Aggiunti di recente', en: 'Recently added' })}</SelectItem>
          <SelectItem value="winRate">Win rate</SelectItem>
          <SelectItem value="gamesPlayed">{t({ it: 'Partite giocate', en: 'Games played' })}</SelectItem>
          <SelectItem value="damage">{t({ it: 'Danni inflitti', en: 'Damage dealt' })}</SelectItem>
          <SelectItem value="eliminations">KO</SelectItem>
          <SelectItem value="fastest">{t({ it: 'Vittoria più veloce', en: 'Fastest win' })}</SelectItem>
        </SelectContent>
      </Select>
      </div>
      <div className="mt-3 flex flex-col gap-2 border-t border-border pt-3 sm:flex-row sm:items-center sm:justify-between">
        <div role="group" className="flex flex-wrap items-center gap-1 sm:gap-2" aria-label={t({ it: 'Filtra per colori', en: 'Filter by colors' })}>
          <button type="button" aria-pressed={deckColorFilter.length === 0} onClick={() => setDeckColorFilter([])} className={`min-h-12 rounded-lg border px-3 text-sm font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${deckColorFilter.length === 0 ? 'border-primary bg-primary/10 text-primary' : 'border-border text-muted-foreground hover:bg-accent'}`}>{t({ it: 'Tutti', en: 'All' })}</button>
          {MANA_COLOR_ORDER.map((color) => (
            <button key={color} type="button" aria-pressed={deckColorFilter.includes(color)} aria-label={t(MANA_COLOR_LABELS[color])}
              onClick={() => setDeckColorFilter((current) => current.includes(color) ? current.filter((item) => item !== color) : [...current, color])}
              className={`grid h-11 w-11 shrink-0 place-items-center rounded-lg border focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${deckColorFilter.includes(color) ? 'border-primary bg-primary/10' : 'border-transparent hover:border-border hover:bg-accent'}`}
              title={t(MANA_COLOR_LABELS[color])}>
              <span aria-hidden="true"><ManaColorBadge color={color} size="md" /></span>
            </button>
          ))}
        </div>
      <div className="self-end sm:self-auto">
      <Button variant="ghost" onClick={() => { setDeckSearchQuery(''); setDeckColorFilter([]); setDeckPlayerFilter('all'); setDeckSort('recent'); }}>{t({it:'Azzera filtri',en:'Reset filters'})}</Button>
      </div>
      </div>
    </div>
  )}</>;
}
