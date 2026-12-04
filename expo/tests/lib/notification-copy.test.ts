import { describe, expect, it } from 'vitest';
import { localizeNotification } from '@/lib/notification-copy';

describe('notification localization', () => {
  it('updates known legacy product titles without changing user names or message bodies', () => {
    expect(localizeNotification({type:'arena_member_joined',title:'old',body:'old',data:{title_en:'New Arena member',body_en:'Marco joined Arena di Marco'}},'en')).toEqual({title:'New Playgroup member',body:'Marco joined Arena di Marco'});
    expect(localizeNotification({title:'Arena di Marco',body:'Unchanged'},'it')).toEqual({title:'Arena di Marco',body:'Unchanged'});
  });
  it('renders localized notification data and protects English from legacy Italian rows', () => {
    expect(localizeNotification({
      type: 'arena_invite', title: 'Invito', body: 'Italiano',
      data: { title_en: 'Invitation', body_en: 'English' },
    }, 'en')).toEqual({ title: 'Invitation', body: 'English' });
    expect(localizeNotification({
      type: 'arena_invite', title: 'Invito', body: 'Italiano', data: {},
    }, 'en').title).toBe('Playgroup invitation');
  });
});
