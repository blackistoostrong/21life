'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';
import { usePlatformAdmin } from '@/hooks/use-platform-admin';
import { usesPortalChrome } from '@/lib/portal-navigation';
import { PortalHeader } from '@/components/navigation/portal-header';

function AuthenticatedHeader() {
  const { user, loading, signOut } = useAuth();
  const { adminMode, loading: roleLoading } = usePlatformAdmin();
  if (loading || roleLoading || !user) return null;
  return <PortalHeader adminMode={adminMode} email={user.email} onSignOut={signOut} />;
}

/** The layout owns this instance, so navigating between management pages never remounts the header. */
export function PortalChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const portal = usesPortalChrome(pathname);
  return <>{portal && <AuthenticatedHeader />}{portal ? <div id="portal-content" tabIndex={-1} className="outline-none">{children}</div> : children}</>;
}
