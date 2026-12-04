'use client';

import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Archive, EllipsisVertical, Image as ImageIcon, Link2, RefreshCw, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/components/language-provider';
import { isImportedDeckSource } from '@/lib/deck-importers';
import type { ProfileDeck } from '@/lib/types/profile-deck';

export function ProfileDeckActions({ deck, isOwner, busy, refreshing, onArchive, onLink, onRefresh, onEditCommander, onDelete }: {
  deck: ProfileDeck;
  isOwner: boolean;
  busy: boolean;
  refreshing: boolean;
  onArchive: () => void;
  onLink: () => void;
  onRefresh: () => void;
  onEditCommander: () => void;
  onDelete: () => void;
}) {
  const { copy: t } = useLanguage();
  const itemClass = 'flex min-h-12 cursor-default select-none items-center gap-3 rounded-md px-3 py-2 text-sm outline-none data-[highlighted]:bg-accent data-[highlighted]:text-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50';

  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger asChild>
        <Button type="button" variant="ghost" size="icon" disabled={busy}
          aria-label={t({ it: `Azioni per ${deck.name}`, en: `Actions for ${deck.name}` })}
          title={t({ it: 'Azioni mazzo', en: 'Deck actions' })}
          className="h-12 w-12 text-foreground">
          <EllipsisVertical aria-hidden="true" className="h-5 w-5" />
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="end" sideOffset={8} collisionPadding={16} loop
          onClick={(event) => event.stopPropagation()}
          className="z-[80] min-w-56 max-w-[calc(100vw-2rem)] overflow-y-auto rounded-xl border border-border bg-popover p-1 text-popover-foreground shadow-[0_8px_24px_rgba(0,0,0,0.3)]"
          style={{ maxHeight: 'var(--radix-dropdown-menu-content-available-height)' }}>
          <DropdownMenu.Item className={itemClass} disabled={busy} onSelect={onLink}>
            <Link2 aria-hidden="true" className="h-[18px] w-[18px] shrink-0" />{t({ it: 'Collega lista', en: 'Link list' })}
          </DropdownMenu.Item>
          {isImportedDeckSource(deck.source_type) && deck.source_url ? (
            <DropdownMenu.Item className={itemClass} disabled={busy || refreshing} onSelect={onRefresh}>
              <RefreshCw aria-hidden="true" className="h-[18px] w-[18px] shrink-0" />{t({ it: 'Aggiorna da sorgente', en: 'Refresh source' })}
            </DropdownMenu.Item>
          ) : null}
          <DropdownMenu.Item className={itemClass} disabled={busy} onSelect={onEditCommander}>
            <ImageIcon aria-hidden="true" className="h-[18px] w-[18px] shrink-0" />{t({ it: 'Modifica comandante', en: 'Edit commander' })}
          </DropdownMenu.Item>
          {isOwner ? (
            <DropdownMenu.Item className={itemClass} disabled={busy} onSelect={onArchive}>
              <Archive aria-hidden="true" className="h-[18px] w-[18px] shrink-0" />{t({ it: 'Archivia', en: 'Archive' })}
            </DropdownMenu.Item>
          ) : null}
          <DropdownMenu.Separator className="my-1 h-px bg-border" />
          <DropdownMenu.Item className={`${itemClass} text-red-300 data-[highlighted]:text-red-200`} disabled={busy} onSelect={onDelete}>
            <Trash2 aria-hidden="true" className="h-[18px] w-[18px] shrink-0" />{t({ it: 'Elimina', en: 'Delete' })}
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
