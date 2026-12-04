'use client';
import { useEffect, useId, useState } from 'react';
import { CircleHelp } from 'lucide-react';
import { useLanguage } from '@/components/language-provider';

export function CalculationInfo({ paragraphs }: { paragraphs: string[] }) {
  const { copy: t } = useLanguage();
  const [open, setOpen] = useState(false);
  const id = useId();
  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false); };
    document.addEventListener('keydown', close);
    return () => document.removeEventListener('keydown', close);
  }, [open]);
  return <span className="relative ml-auto inline-flex shrink-0 text-sm font-normal" onPointerEnter={event => { if (event.pointerType === 'mouse') setOpen(true); }} onPointerLeave={event => { if (event.pointerType === 'mouse') setOpen(false); }} onKeyDown={event => { if (event.key === 'Escape') setOpen(false); }}>
    <button type="button" aria-label={t({ it: 'Come si calcola', en: 'How this is calculated' })} aria-expanded={open} aria-controls={id} onClick={() => setOpen(value => !value)} onBlur={() => setOpen(false)} className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring"><CircleHelp aria-hidden="true" className="h-5 w-5" /></button>
    {open ? <span id={id} className="absolute right-0 top-full z-50 flex w-72 max-w-[80vw] flex-col gap-3 rounded-lg border border-border bg-popover p-4 text-left leading-relaxed text-popover-foreground">{paragraphs.map(text => <span key={text}>{text}</span>)}</span> : null}
  </span>;
}
