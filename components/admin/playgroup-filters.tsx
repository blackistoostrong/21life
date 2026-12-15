'use client';

import { useLanguage } from '@/components/language-provider';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { DEFAULT_PLAYGROUP_FILTERS, type PlaygroupFilters } from '@/lib/admin-playgroups';

export function PlaygroupManagementFilters({ filters, onChange, visibleCount, totalCount }: {
  filters: PlaygroupFilters;
  onChange: (filters: PlaygroupFilters) => void;
  visibleCount: number;
  totalCount: number;
}) {
  const { copy: t } = useLanguage();
  const fields = [
    { key: 'activity', label: t({ it: 'Partite', en: 'Matches' }), options: [
      ['all', t({ it: 'Tutti', en: 'All' })],
      ['played', t({ it: 'Con partite', en: 'With matches' })],
      ['unplayed', t({ it: 'Senza partite', en: 'Without matches' })],
    ] },
    { key: 'size', label: t({ it: 'Giocatori', en: 'Players' }), options: [
      ['all', t({ it: 'Tutti', en: 'All' })], ['empty', '0'], ['small', '1–3'], ['table', '4+'],
    ] },
    { key: 'sort', label: t({ it: 'Ordina per', en: 'Sort by' }), options: [
      ['created', t({ it: 'Data creazione', en: 'Creation date' })],
      ['name', t({ it: 'Nome', en: 'Name' })],
      ['players', t({ it: 'Numero giocatori', en: 'Player count' })],
      ['matches', t({ it: 'Partite giocate', en: 'Matches played' })],
    ] },
    { key: 'direction', label: t({ it: 'Direzione', en: 'Direction' }), options: [
      ['desc', t({ it: 'Decrescente', en: 'Descending' })],
      ['asc', t({ it: 'Crescente', en: 'Ascending' })],
    ] },
  ] as const;

  return (
    <div className="mb-5 space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1 text-sm sm:col-span-2">
          <span>{t({ it: 'Cerca playgroup, creatore o codice invito', en: 'Search playgroups, creators or invite codes' })}</span>
          <Input type="search" value={filters.query} onChange={(event) => onChange({ ...filters, query: event.target.value })} />
        </label>
        {fields.map(({ key, label, options }) => (
          <label key={key} className="space-y-1 text-sm">
            <span>{label}</span>
            <select
              className="h-11 w-full rounded-md border border-border bg-background px-3 text-base text-foreground focus-visible:outline focus-visible:outline-ring sm:h-10 sm:text-sm"
              value={filters[key]}
              onChange={(event) => onChange({ ...filters, [key]: event.target.value })}
            >
              {options.map(([value, name]) => <option key={value} value={value}>{name}</option>)}
            </select>
          </label>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p role="status" className="text-sm text-muted-foreground">{visibleCount} / {totalCount} playgroup</p>
        <Button variant="outline" onClick={() => onChange(DEFAULT_PLAYGROUP_FILTERS)}>
          {t({ it: 'Reimposta filtri', en: 'Reset filters' })}
        </Button>
      </div>
    </div>
  );
}
