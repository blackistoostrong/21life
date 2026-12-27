export const ADMIN_PORTAL_LINKS = [
  { href: '/dashboard', label: { it: 'Playgroup', en: 'Playgroups' } },
  { href: '/profile', label: { it: 'Utenti e mazzi', en: 'Users and decks' } },
  { href: '/admin/users', label: { it: 'Report utenti', en: 'User reports' } },
  { href: '/admin/operations', label: { it: 'Monitoraggio', en: 'Monitoring' } },
  { href: '/admin/access-logs', label: { it: 'Log accessi', en: 'Access logs' } },
] as const;

/** Management chrome stays outside page loading/error states; games keep their full-screen surface. */
export function usesPortalChrome(pathname: string) {
  return pathname === '/cards' || pathname === '/dashboard' || pathname === '/profile' || pathname.startsWith('/profile/')
    || pathname.startsWith('/admin/') || /^\/table\/[^/]+$/.test(pathname);
}

export function portalSection(pathname: string) {
  if (/^\/table\/[^/]+$/.test(pathname)) return '/dashboard';
  if (pathname.startsWith('/profile/')) return '/profile';
  return pathname;
}
