'use client';

import type { PointerEvent } from 'react';
import { Crown, Minus, Plus, RotateCcw, RotateCw, Shield, Skull, Swords } from 'lucide-react';
import { useLanguage } from '@/components/language-provider';
import { HoldActionButton } from '@/components/ui/hold-action-button';
import { DeckImage } from '@/components/deck-image';
import { LifeReadout } from '@/components/ui/recent-life-delta';
import { cn } from '@/lib/utils';
import type { LiveGamePlayer, LiveGameMutation } from '@/lib/live-game';
import type { ParticipantKey } from '@/lib/participant-keys';

type Props = {
  player: LiveGamePlayer;
  layout: {left:number; top:number; width:number; height:number};
  rotation: number;
  selected: boolean;
  damageTarget: boolean;
  isStarting: boolean;
  clockwise: boolean;
  randomOpponentMode: boolean;
  controlsDisabled: boolean;
  startingLife: number;
  onDamageDrag: (event: PointerEvent<HTMLElement>, target: ParticipantKey) => void;
  onRandomOpponent: (target: ParticipantKey) => void;
  onAction: (mutation: LiveGameMutation, inverse?: LiveGameMutation) => void;
  onDetails: (target: ParticipantKey) => void;
  onEliminate: (target: ParticipantKey) => void;
};

export function WebPlayerSeat({player, layout, rotation, selected, damageTarget, isStarting, clockwise,
  randomOpponentMode, controlsDisabled, startingLife, onDamageDrag, onRandomOpponent, onAction, onDetails, onEliminate}: Props) {
  const {copy} = useLanguage();
  const sideways = Math.abs(rotation) === 90;
  const contentWidth = sideways ? layout.height : layout.width;
  const contentHeight = sideways ? layout.width : layout.height;
  const shortestSide = Math.min(contentWidth, contentHeight);
  const controlSize = Math.max(48, Math.min(68, shortestSide * 0.16));
  const controlWidth = controlSize * 1.35;
  const controlInset = Math.max(8, Math.min(24, contentWidth * 0.055));
  const iconSize = Math.max(18, Math.min(31, controlSize * 0.48));
  const auxiliarySize = 48;
  return (
  <section data-player-key={player.participantKey} onPointerDown={(event) => onDamageDrag(event, player.participantKey)} onClickCapture={(event) => { if (randomOpponentMode) { event.stopPropagation(); onRandomOpponent(player.participantKey); } }} className={cn('absolute overflow-hidden rounded-[clamp(12px,2vw,28px)] border-2 bg-zinc-950 transition-all duration-200', selected ? 'z-20 border-amber-300 shadow-[0_0_45px_rgba(251,191,36,.9)] brightness-125' : 'border-black/80', damageTarget && 'border-rose-400 shadow-[0_0_35px_rgba(244,63,94,.8)]', player.isEliminated && 'grayscale brightness-50')} style={{ left: layout.left, top: layout.top, width: layout.width, height: layout.height }}>
    <div data-testid="live-commander-art" className="absolute left-1/2 top-1/2" style={{ width: contentWidth, height: contentHeight, transform: `translate(-50%, -50%) rotate(${rotation}deg)` }}>
      <DeckImage priority src={player.commanderImage} alt={player.commander} className="absolute inset-0 h-full w-full rounded-none object-cover opacity-75" fallbackClassName="absolute inset-0 h-full w-full rounded-none" />
    </div>
    <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-black/5 to-black/50" />
    <div data-testid="live-player-canvas" className="absolute left-1/2 top-1/2" style={{ width: contentWidth, height: contentHeight, transform: `translate(-50%, -50%) rotate(${rotation}deg)` }}>
      <HoldActionButton variant="ghost" disabled={controlsDisabled} stopPropagation onShort={() => onAction({ type: 'adjust', targetKey: player.participantKey, amount: 1, mode: 'life' }, { type: 'adjust', targetKey: player.participantKey, amount: -1, mode: 'life' })} onLong={() => onAction({ type: 'adjust', targetKey: player.participantKey, amount: 10, mode: 'life' }, { type: 'adjust', targetKey: player.participantKey, amount: -10, mode: 'life' })} className="absolute top-1/2 z-10 grid -translate-y-1/2 place-items-center rounded-full border border-white/15 bg-black/55 font-light shadow-lg backdrop-blur transition active:scale-90" style={{ left: controlInset, width: controlWidth, height: controlSize }} aria-label={`${copy({ it: 'Riduci punti vita di', en: 'Reduce life for' })} ${player.displayName}`}><Minus style={{ width: iconSize, height: iconSize }} /></HoldActionButton>
      <HoldActionButton variant="ghost" disabled={controlsDisabled} stopPropagation onShort={() => onAction({ type: 'adjust', targetKey: player.participantKey, amount: -1, mode: 'life' }, { type: 'adjust', targetKey: player.participantKey, amount: 1, mode: 'life' })} onLong={() => onAction({ type: 'adjust', targetKey: player.participantKey, amount: -10, mode: 'life' }, { type: 'adjust', targetKey: player.participantKey, amount: 10, mode: 'life' })} className="absolute top-1/2 z-10 grid -translate-y-1/2 place-items-center rounded-full border border-white/15 bg-black/55 font-light shadow-lg backdrop-blur transition active:scale-90" style={{ right: controlInset, width: controlWidth, height: controlSize }} aria-label={`${copy({ it: 'Aumenta punti vita di', en: 'Increase life for' })} ${player.displayName}`}><Plus style={{ width: iconSize, height: iconSize }} /></HoldActionButton>
      <div className="pointer-events-none absolute left-1/2 top-[7%] z-10 max-w-[66%] -translate-x-1/2 truncate rounded-full border border-white/15 bg-gradient-to-r from-black/75 via-zinc-900/80 to-black/75 px-[clamp(10px,3%,20px)] py-[clamp(4px,1.5%,9px)] font-black tracking-wide text-white shadow-xl backdrop-blur-md" style={{ fontSize: `clamp(11px, ${shortestSide * 0.052}px, 22px)` }}>{player.displayName}</div>
      {(player.counters.monarch || player.counters.initiative || player.counters.energy > 0 || player.counters.experience > 0 || player.counters.commanderTax > 0) ? (
        <div className="pointer-events-none absolute bottom-3 right-3 z-20 flex max-w-24 flex-wrap-reverse justify-end gap-1.5" aria-label={[
          player.counters.monarch ? copy({ it: 'Monarca', en: 'Monarch' }) : '',
          player.counters.initiative ? copy({ it: 'Iniziativa', en: 'Initiative' }) : '',
          player.counters.energy > 0 ? `${copy({ it: 'Energia', en: 'Energy' })} ${player.counters.energy}` : '',
          player.counters.experience > 0 ? `${copy({ it: 'Esperienza', en: 'Experience' })} ${player.counters.experience}` : '',
          player.counters.commanderTax > 0 ? `Commander Tax ${player.counters.commanderTax}` : '',
        ].filter(Boolean).join(', ')}>
          {player.counters.monarch ? <span title={copy({ it: 'Monarca', en: 'Monarch' })} className="grid h-9 w-9 place-items-center rounded-full border border-amber-200/70 bg-amber-950/90 text-amber-100 shadow-lg backdrop-blur"><Crown className="h-5 w-5" /></span> : null}
          {player.counters.initiative ? <span title={copy({ it: 'Iniziativa', en: 'Initiative' })} className="grid h-9 w-9 place-items-center rounded-full border border-cyan-200/65 bg-cyan-950/90 text-cyan-100 shadow-lg backdrop-blur"><Swords className="h-5 w-5" /></span> : null}
          {player.counters.energy > 0 ? <span title={copy({ it: 'Energia', en: 'Energy' })} className="grid h-9 min-w-9 place-items-center rounded-full border border-yellow-200/60 bg-yellow-950/90 px-2 text-xs font-black text-yellow-100">E {player.counters.energy}</span> : null}
          {player.counters.experience > 0 ? <span title={copy({ it: 'Esperienza', en: 'Experience' })} className="grid h-9 min-w-9 place-items-center rounded-full border border-violet-200/60 bg-violet-950/90 px-2 text-xs font-black text-violet-100">XP {player.counters.experience}</span> : null}
          {player.counters.commanderTax > 0 ? <span title="Commander Tax" className="grid h-9 min-w-9 place-items-center rounded-full border border-slate-200/60 bg-slate-950/90 px-2 text-xs font-black text-slate-100">T {player.counters.commanderTax}</span> : null}
        </div>
      ) : null}
      <div className="pointer-events-none absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center">
        <LifeReadout life={player.life} className="font-black leading-none drop-shadow-[0_3px_4px_rgba(0,0,0,.9)]" style={{ fontSize: `clamp(54px, ${shortestSide * 0.28}px, 112px)` }} />
      </div>
      <button
        onClick={(event) => { event.stopPropagation(); onDetails(player.participantKey); }}
        className="absolute left-1/2 top-3/4 z-10 grid -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-emerald-200/30 bg-black/65 text-emerald-100 shadow-lg backdrop-blur transition active:scale-90"
        style={{ width: controlSize, height: controlSize }}
        aria-label={`${player.displayName} damage details`}
      >
        <Shield style={{ width: iconSize, height: iconSize }} />
      </button>
      {player.isEliminated && <button onClick={(event) => { event.stopPropagation(); onAction({ type: 'revive', targetKey: player.participantKey, startingLife: startingLife }, { type: 'restore-player', player }); }} className="absolute left-3 top-3 z-20 rounded-full bg-emerald-600 px-3 font-black" style={{ height: auxiliarySize, fontSize: Math.max(10, auxiliarySize * 0.27) }}><RotateCcw className="mr-1 inline" style={{ width: auxiliarySize * 0.38, height: auxiliarySize * 0.38 }} />Revive</button>}
      {!player.isEliminated && <button aria-label={`${copy({ it: 'Elimina giocatore', en: 'Eliminate player' })} ${player.displayName}`} onClick={(event) => { event.stopPropagation(); onEliminate(player.participantKey); }} className="absolute left-3 top-3 z-20 grid place-items-center rounded-full border border-white/20 bg-black/55 text-white/75" style={{ width: auxiliarySize, height: auxiliarySize }}><Skull style={{ width: auxiliarySize * 0.4, height: auxiliarySize * 0.4 }} /></button>}
      {isStarting && (() => {
        const DirectionIcon = clockwise ? RotateCw : RotateCcw;
        const label = clockwise
          ? copy({ it: 'Primo giocatore · senso orario', en: 'Starting player · clockwise' })
          : copy({ it: 'Primo giocatore · senso antiorario', en: 'Starting player · counterclockwise' });
        return <div role="img" aria-label={label} title={label} className="absolute bottom-3 left-3 grid h-9 w-9 place-items-center rounded-full border border-amber-300/60 bg-amber-950/90 text-amber-100 shadow-lg"><DirectionIcon className="h-7 w-7" /><span className="absolute text-[11px] font-black">1</span></div>;
      })()}
    </div>
  </section>
  );
}
