'use client';

import { Suspense, type ComponentProps } from 'react';
import { useSearchParams } from 'next/navigation';
import { UserManager } from '@/components/admin/user-manager';

function AccountSearch(props: ComponentProps<typeof UserManager>) {
  const account = useSearchParams().get('user') || '';
  return <UserManager key={account} {...props} initialQuery={account} />;
}

export function AdminAccountManager(props: ComponentProps<typeof UserManager>) {
  return <Suspense><AccountSearch {...props} /></Suspense>;
}
