'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLanguage } from '@/components/language-provider';

export function AdminNavigation() {
  const pathname = usePathname();
  const { copy: t } = useLanguage();
  return <nav aria-label={t({ it: 'Amministrazione', en: 'Administration' })} className="mb-6 flex flex-wrap gap-2 border-b border-border pb-3">
    {[
      { href: '/admin/users', label: { it: 'Report utenti', en: 'User reports' } },
      { href: '/profile', label: { it: 'Utenti e mazzi', en: 'Users and decks' } },
      { href: '/dashboard', label: { it: 'Playgroup', en: 'Playgroups' } },
      { href: '/admin/operations', label: { it: 'Monitoraggio', en: 'Monitoring' } },
      { href: '/admin/access-logs', label: { it: 'Log accessi', en: 'Access logs' } },
    ].map(({ href, label }) => <Link key={href} href={href} aria-current={pathname === href ? 'page' : undefined} className={`rounded-md px-3 py-2 text-sm font-medium focus-visible:outline focus-visible:outline-ring ${pathname === href ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-accent hover:text-foreground'}`}>{t(label)}</Link>)}
  </nav>;
}
