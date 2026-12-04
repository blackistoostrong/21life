import { describe, expect, it } from 'vitest';
import { localizeNotification } from '@/lib/notification-copy';

describe('notification localization', () => {
  it('updates known legacy product titles without changing user names or message bodies', () => {
    expect(localizeNotification({type:'arena_member_joined',title:'old',body:'old',data:{title_en:'New Arena member',body_en:'Marco joined Arena di Marco'}},'en')).toEqual({title:'New Playgroup member',body:'Marco joined Arena di Marco'});
    expect(localizeNotification({title:'Arena di Marco',body:'Unchanged'},'it')).toEqual({title:'Arena di Marco',body:'Unchanged'});
  });
  it('uses the selected language stored in notification data', () => {
    const item = {
      type: 'arena_invite' as const,
      title: 'Invito al playgroup',
      body: 'Testo italiano',
      data: { title_en: 'Playgroup invitation', body_en: 'English body' },
    };
    expect(localizeNotification(item, 'en')).toEqual({ title: 'Playgroup invitation', body: 'English body' });
  });

  it('does not expose legacy Italian copy in the English UI', () => {
    const localized = localizeNotification({
      type: 'match_completed', title: 'Partita conclusa', body: 'Pareggio', data: {},
    }, 'en');
    expect(localized).toEqual({ title: 'Match completed', body: 'A match has been completed.' });
  });
});
