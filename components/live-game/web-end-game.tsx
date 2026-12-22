'use client';
import {useLanguage} from '@/components/language-provider';
import {Button} from '@/components/ui/button';
import {LiveGameModalTitle} from './live-game-modal-title';
import {ModalCard, ModalOverlay} from '@/components/ui/modal-shell';
import {DeckImage} from '@/components/deck-image';
import {Check,Flag,Loader2,MoreHorizontal,Shield,Sparkles,Trophy} from 'lucide-react';
import type {LiveGamePlayer,WinCondition} from '@/lib/live-game';
import type {ParticipantKey} from '@/lib/participant-keys';
import {cn} from '@/lib/utils';

const WIN_CONDITIONS: Array<{
  value: WinCondition;
  label: { it: string; en: string };
  icon: typeof Sparkles;
}> = [
  { value: 'last_standing', label: { it: 'Ultimo in piedi', en: 'Last Standing' }, icon: Shield },
  { value: 'combo', label: { it: 'Combo', en: 'Combo' }, icon: Sparkles },
  { value: 'concession', label: { it: 'Resa avversari', en: 'Opponents conceded' }, icon: Flag },
  { value: 'alternate_card', label: { it: 'Vittoria alternativa', en: 'Alternate card win' }, icon: Trophy },
  { value: 'other', label: { it: 'Altro', en: 'Other' }, icon: MoreHorizontal },
];

type Props = {
  activePlayers:LiveGamePlayer[]; winnerKey:ParticipantKey|''; winCondition:WinCondition|null;
  isDraw:boolean; ending:boolean; hasWarning:boolean; allowLastStanding:boolean;
  setWinnerKey:(key:ParticipantKey|'')=>void; setWinCondition:(value:WinCondition|null)=>void;
  setIsDraw:(update:(old:boolean)=>boolean)=>void; close:()=>void; finishGame:()=>void;
};
export function WebEndGame({activePlayers,winnerKey,winCondition,isDraw,ending,hasWarning,
  allowLastStanding,setWinnerKey,setWinCondition,setIsDraw,close,finishGame}:Props) {
  const {copy} = useLanguage();
  const alternativeRequired = activePlayers.length !== 1;
  return <ModalOverlay onClose={close}>
    <ModalCard size="lg">
    <LiveGameModalTitle icon={Trophy} title={copy({ it: 'Concludi partita', en: 'End game' })} onClose={close} />
    <div className="space-y-5 overflow-y-auto p-5">
    <div className="flex items-center justify-between rounded-2xl border border-border bg-background/60 p-3">
    <span className="font-bold">{copy({ it: 'Pareggio', en: 'Draw' })}</span>
    <button role="switch" aria-checked={isDraw} aria-label={copy({it:"Pareggio",en:"Draw"})} onClick={() => { setIsDraw((value) => !value); setWinnerKey(''); setWinCondition(null); }} className={cn('h-7 w-12 rounded-full p-1 transition', isDraw ? 'bg-emerald-600' : 'bg-zinc-700')}>
    <span className={cn('block h-5 w-5 rounded-full bg-white transition', isDraw && 'translate-x-5')} />
    </button>
    </div>{!isDraw && <>
    <div className="grid gap-2 sm:grid-cols-2">{activePlayers.map((player) => <button data-testid="live-winner" key={player.participantKey} onClick={() => { setWinnerKey(player.participantKey); setWinCondition(activePlayers.length === 1 ? 'last_standing' : null); }} className={cn('flex items-center gap-3 rounded-2xl border p-3 text-left transition', winnerKey === player.participantKey ? 'border-emerald-400 bg-emerald-500/20' : 'border-border bg-background/60')}>
    <DeckImage priority src={player.commanderImage} alt={player.commander} className="h-12 w-10 rounded-lg object-cover" />
    <span className="min-w-0 flex-1">
    <b className="block truncate">{player.displayName}</b>
    <small className="block truncate text-muted-foreground">{player.commander}</small>
    </span>{winnerKey === player.participantKey && <Check className="text-emerald-300" />}</button>)}</div>{winnerKey && (alternativeRequired ? <div className="grid gap-2 sm:grid-cols-2">{WIN_CONDITIONS.filter((condition) => condition.value !== 'last_standing' || allowLastStanding).map((condition) => { const Icon = condition.icon; return <button data-testid={`live-win-${condition.value}`} key={condition.value} onClick={() => setWinCondition(condition.value)} className={cn('rounded-2xl border p-4 text-left', winCondition === condition.value ? 'border-emerald-400 bg-emerald-500/20' : 'border-border bg-background/60')}>
    <Icon className="mb-2 h-5 w-5 text-emerald-300" />
    <b className="text-sm">{copy(condition.label)}</b>
    </button>; })}</div> : <div className="flex items-center gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-950/25 p-4 font-bold text-emerald-200">
    <Shield />
    <span className="flex-1">{copy({ it: 'Ultimo giocatore rimasto', en: 'Last player standing' })}</span>
    <Check />
    </div>)}</>}{hasWarning ? <div className="rounded-2xl border border-amber-400/35 bg-amber-500/10 p-3 text-sm text-amber-200">{copy({ it: 'Verifica il risultato: il vincitore ha un valore letale/risulta eliminato oppure è rimasto un solo giocatore nel pareggio.', en: 'Verify the result: the winner has a lethal total/is eliminated, or only one player remains in a draw.' })}</div> : null}<div className="flex flex-col gap-3 sm:flex-row">
    <Button variant="outline" onClick={close} className="flex-1">{copy({ it: 'Annulla', en: 'Cancel' })}</Button>
    <Button data-testid="live-save" onClick={finishGame} disabled={ending || (!isDraw && (!winnerKey || !winCondition))} className="flex-1 bg-gradient-to-r from-emerald-600 to-teal-600 font-black">{ending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{copy({ it: 'Salva partita', en: 'Save game' })}</Button>
    </div>
    </div>
    </ModalCard>
    </ModalOverlay>;
}
