export type NotificationLanguage = 'en' | 'it';

export type LocalizableNotification = {
  type?: 'arena_invite' | 'arena_member_joined' | 'match_completed' | 'season_completed';
  title: string;
  body: string;
  data?: Record<string, unknown> | null;
};

// Normalize only known legacy product titles; preserve user-authored names and bodies.
function notificationTitle(title: string): string {
  const legacy: Record<string, string> = {
    'New Arena member': 'New Playgroup member',
    "Nuovo membro nell'Arena": 'Nuovo membro nel Playgroup',
    'Arena invitation': 'Playgroup invitation',
  };
  return Object.hasOwn(legacy, title) ? legacy[title] : title;
}

export function localizeNotification(item: LocalizableNotification, language: NotificationLanguage) {
  const data = item.data ?? {};
  const title = data[`title_${language}`];
  const body = data[`body_${language}`];
  if (typeof title === 'string' && typeof body === 'string') return { title: notificationTitle(title), body };
  if (language === 'it') return { title: notificationTitle(item.title), body: item.body };

  const fallback = {
    arena_invite: { title: 'Playgroup invitation', body: 'You received a new playgroup invitation.' },
    arena_member_joined: { title: 'New playgroup member', body: 'A new member joined your playgroup.' },
    match_completed: { title: 'Match completed', body: 'A match has been completed.' },
    season_completed: { title: 'Season completed', body: 'Your playgroup season is ready to review.' },
  } as const;
  return item.type ? fallback[item.type] : { title: 'Notification', body: '' };
}
