'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { LanguageSwitcher } from '@/components/language-switcher';

function handleImageError(event: Event) {
  const image = event.target as HTMLImageElement;
  if (image.dataset.deckImage === 'true') return;
  if (image.dataset.fallbackApplied === 'true' || image.src.endsWith('/logo-transparent.png')) return;

  image.dataset.fallbackApplied = 'true';
  image.src = '/logo-transparent.png';
  image.classList.remove('object-cover');
  image.classList.add('object-contain', 'p-2');
}

export function AppLocalizer() {
  const pathname = usePathname();

  useEffect(() => {
    document.addEventListener('error', handleImageError, true);
    return () => document.removeEventListener('error', handleImageError, true);
  }, []);

  if (pathname === '/auth/login' || /^\/table\/[^/]+\/play$/.test(pathname)) return null;

  return (
    <div
      data-no-localize
      className="flex justify-end border-t border-border bg-background px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
    >
      <LanguageSwitcher />
    </div>
  );
}
