'use client';

import Link from 'next/link';
import { LogOut } from 'lucide-react';
import { AdminNavigation } from '@/components/admin/admin-navigation';
import { AppProfileButton } from '@/components/navigation/app-profile-button';
import { ManaLogo } from '@/components/ui/mana-logo';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/components/language-provider';

export function PortalHeader({ adminMode, email, onSignOut }: {
  adminMode: boolean;
  email?: string;
  onSignOut: () => void;
}) {
  const { copy: t } = useLanguage();
  return (
    <header data-portal-header="" className="portal-header web-header safe-top sticky top-0 z-40 border-b border-border bg-background text-foreground">
      <a href="#portal-content" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-background focus:px-4 focus:py-3 focus:text-foreground focus:outline focus:outline-2 focus:outline-ring">
        {t({ it: 'Vai al contenuto', en: 'Skip to content' })}
      </a>
      <div className="web-container mx-auto max-w-7xl px-3 sm:px-4">
        <div className="flex min-h-16 items-center justify-between gap-3 sm:min-h-20">
          <Link href="/dashboard" aria-label={t({ it: 'Torna alla home', en: 'Back to home' })} title={t({ it: 'Torna alla home', en: 'Back to home' })} className="shrink-0 rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
            <ManaLogo size="md" showText />
          </Link>
          <div className="flex min-w-0 items-center gap-1 sm:gap-2">
            <Link href="/cards" className="inline-flex min-h-12 items-center rounded-lg px-2 text-sm font-semibold hover:bg-muted">{t({it:'Carte',en:'Cards'})}</Link>
            <span className="mr-2 hidden max-w-64 truncate text-sm text-muted-foreground lg:block" title={email}>{email}</span>
            <AppProfileButton />
            <Button type="button" variant="ghost" onClick={onSignOut} aria-label={t({ it: 'Esci', en: 'Exit' })} className="shrink-0 gap-2 px-3 text-muted-foreground hover:text-foreground">
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>{t({ it: 'Esci', en: 'Exit' })}</span>
            </Button>
          </div>
        </div>
        {adminMode && <AdminNavigation />}
      </div>
    </header>
  );
}
