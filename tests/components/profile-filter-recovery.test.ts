import { createElement, isValidElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { ProfileDeckFilters } from '@/components/profile/profile-deck-filters';

vi.mock('@/components/language-provider', () => ({ useLanguage: () => ({ copy: (value: string | {it:string}) => typeof value === 'string' ? value : value.it }) }));
function controls(): Parameters<typeof ProfileDeckFilters>[0]['controls'] {
  return {visibleDecks:[], deckSearchQuery:'',deckColorFilter:[],deckPlayerFilter:'all',deckSort:'recent',setDeckSearchQuery:vi.fn(),setDeckColorFilter:vi.fn(),setDeckPlayerFilter:vi.fn(),setDeckSort:vi.fn()};
}
function nodes(value: unknown): ReactElement<Record<string, unknown>>[] {
  if (Array.isArray(value)) return value.flatMap(nodes);
  if (!isValidElement(value)) return [];
  const element = value as ReactElement<Record<string, unknown>>;
  return [element,...nodes(element.props.children)];
}
describe('profile filter recovery', () => {
  it('keeps the player selector and reset available after an empty admin selection', () => {
    const state = controls(); state.deckPlayerFilter = 'empty-user';
    const html = renderToStaticMarkup(createElement(ProfileDeckFilters,{controls:state,adminMode:true,targetProfiles:[]}));
    expect(html).toContain('Filtra per giocatore');
    expect(html).toContain('Azzera filtri');
    const tree = ProfileDeckFilters({controls:state,adminMode:true,targetProfiles:[]});
    const reset = nodes(tree).find(node => node.props.children === 'Azzera filtri');
    expect(reset).toBeDefined();
    (reset!.props.onClick as () => void)();
    expect(state.setDeckPlayerFilter).toHaveBeenCalledWith('all');
    expect(state.setDeckSearchQuery).toHaveBeenCalledWith('');
    expect(state.setDeckColorFilter).toHaveBeenCalledWith([]);
  });
  it('announces selected colors and retains recovery for a filtered empty collection', () => {
    const state = controls(); state.deckColorFilter = ['W'];
    const html = renderToStaticMarkup(createElement(ProfileDeckFilters,{controls:state,adminMode:false,targetProfiles:[]}));
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain('Azzera filtri');
  });
});
