'use client';

import { useEffect, useState } from 'react';
import { useLanguage } from '@/components/language-provider';
import { Button } from '@/components/ui/button';
import { getPlaygroupGuideCopy, type GuideMode } from '@/packages/features/playgroup-guide/copy';

export function PlaygroupGuide({ accountId, groupId = '', mode, initiallyOpen = false, onCreate, onJoin, onInvite, onPlay, onRecord }: {
  accountId: string; groupId?: string; mode: GuideMode; initiallyOpen?: boolean;
  onCreate?: () => void; onJoin?: () => void; onInvite?: () => void; onPlay?: () => void; onRecord?: () => void;
}) {
  const { language } = useLanguage();
  const text = getPlaygroupGuideCopy(language, mode);
  const [open, setOpen] = useState(false);
  const key = `21life:guide:v1:${accountId}:${groupId}:${mode}`;
  useEffect(() => {
    try { setOpen((initiallyOpen || (mode === 'group' && new URLSearchParams(window.location.search).get('guide') === '1')) && localStorage.getItem(key) !== 'dismissed'); }
    catch { setOpen(initiallyOpen); }
  }, [key, initiallyOpen, mode]);
  const dismiss = () => { setOpen(false); try { localStorage.setItem(key, 'dismissed'); } catch { /* Optional preference must not block play. */ } };
  if (!open) return <Button variant="ghost" onClick={() => setOpen(true)} className="mb-3">{text.help}</Button>;
  return <section className="web-flow-help" aria-label={text.title}>
    <h2 className="text-xl font-semibold">{text.title}</h2>
    <ol>{text.steps.map(step => <li key={step}>{step}</li>)}</ol>
    <div className="help-actions">
      {onCreate && <Button onClick={onCreate}>{text.create}</Button>}
      {onJoin && <Button variant="outline" onClick={onJoin}>{text.join}</Button>}
      {onInvite && <Button variant="outline" onClick={onInvite}>{text.invite}</Button>}
      {onPlay && <Button onClick={onPlay}>{text.play}</Button>}
      {onRecord && <Button variant="outline" onClick={onRecord}>{text.record}</Button>}
      <Button variant="ghost" onClick={dismiss}>{text.skip}</Button>
    </div>
  </section>;
}
