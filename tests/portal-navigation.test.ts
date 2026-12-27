import { createElement, isValidElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({ pathname: '/dashboard', adminMode: true, user: { email: 'admin@example.invalid' }, loading: false }));
vi.mock('next/navigation', () => ({ usePathname: () => state.pathname }));
vi.mock('next/link', () => ({ default: ({ children, ...props }: any) => createElement('a', props, children) }));
vi.mock('@/components/ui/mana-logo', () => ({ ManaLogo: () => createElement('span', null, '21Life') }));
vi.mock('@/components/language-provider', () => ({ useLanguage: () => ({ copy: (value: { en: string }) => value.en }) }));
vi.mock('@/hooks/use-auth', () => ({ useAuth: () => ({ user: state.user, loading: state.loading, signOut: vi.fn() }) }));
vi.mock('@/hooks/use-platform-admin', () => ({ usePlatformAdmin: () => ({ adminMode: state.adminMode, loading: state.loading }) }));

import { PortalHeader } from '@/components/navigation/portal-header';
import { PortalChrome } from '@/components/navigation/portal-chrome';
import { portalSection, usesPortalChrome } from '@/lib/portal-navigation';

beforeEach(() => { state.pathname = '/dashboard'; state.adminMode = true; state.loading = false; });
const routes = ['/dashboard', '/profile', '/admin/users', '/admin/operations', '/admin/access-logs', '/profile/archived-decks', '/table/group-id'];
function renderHeader() {
  return renderToStaticMarkup(createElement(PortalHeader, { adminMode: state.adminMode, email: state.user.email, onSignOut: vi.fn() }));
}
function nav(html: string) { return html.match(/<nav[\s\S]*?<\/nav>/)![0]; }
function destinations(html: string) { return Array.from(nav(html).matchAll(/href="([^"]+)"/g)).map((match) => match[1]); }

describe('persistent portal navigation', () => {
  it('keeps the same destinations and account actions on every management page', () => {
    const expected = ['/dashboard', '/profile', '/admin/users', '/admin/operations', '/admin/access-logs'];
    for (const route of routes) {
      state.pathname = route;
      const html = renderHeader();
      expect(destinations(html)).toEqual(expected);
      expect(html).toContain('aria-label="Back to home"');
      expect(html).toContain('aria-label="Profile"');
      expect(html).toContain('aria-label="Exit"');
      expect(html).toContain('href="#portal-content"');
      expect(html.match(/<button\b/g)).toHaveLength(1);
      expect(html).not.toMatch(/<a\b[^>]*>\s*<button/);
    }
  });

  it.each(routes)('marks one section without removing links on %s', (route) => {
    state.pathname = route;
    const html = nav(renderHeader());
    expect(html.match(/aria-current="page"/g)).toHaveLength(1);
    expect(html).toContain(`href="${portalSection(route)}" aria-current="page"`);
  });

  it('keeps profile and exit available for ordinary users while limiting administration to admins', () => {
    state.adminMode = false;
    const html = renderHeader();
    expect(html).toContain('aria-label="Profile"');
    expect(html).toContain('aria-label="Exit"');
    expect(html).not.toContain('href="/admin/');
  });

  it('keeps the same header component outside changing page content', () => {
    for (const route of routes) {
      state.pathname = route;
      const element = PortalChrome({ children: createElement('main', null, route) }) as ReactElement<{ children: unknown[] }>;
      const header = element.props.children[0];
      expect(isValidElement(header)).toBe(true);
      expect((header as ReactElement).key).toBeNull();
    }
  });

  it.each(['/', '/auth/login', '/auth/register', '/legal/privacy', '/table/group-id/play', '/counter'])('keeps public and full-screen routes outside management chrome: %s', (route) => {
    expect(usesPortalChrome(route)).toBe(false);
  });
});
