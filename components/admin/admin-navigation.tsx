'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLanguage } from '@/components/language-provider';
import { ADMIN_PORTAL_LINKS, portalSection } from '@/lib/portal-navigation';

export function AdminNavigation() {
  const pathname = portalSection(usePathname());
  const { copy: t } = useLanguage();
  return <nav aria-label={t({ it: 'Amministrazione', en: 'Administration' })} className="grid grid-cols-3 gap-1 border-t border-border py-2 sm:flex sm:flex-wrap sm:gap-2">
    {ADMIN_PORTAL_LINKS.map(({ href, label }) => <Link key={href} href={href} aria-current={pathname === href ? 'page' : undefined} className={`flex min-h-11 items-center justify-center rounded-md px-2 py-2 text-center text-xs font-medium leading-snug focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:px-3 sm:text-sm ${pathname === href ? 'bg-primary/15 font-semibold text-foreground ring-1 ring-inset ring-primary/50' : 'text-muted-foreground hover:bg-accent hover:text-foreground'}`}>{t(label)}</Link>)}
  </nav>;
}
