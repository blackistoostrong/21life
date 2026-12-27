'use client';
import {useLanguage} from '@/components/language-provider';
import {Button} from '@/components/ui/button';
import {LiveGameModalTitle} from './live-game-modal-title';
import {ModalCard, ModalOverlay} from '@/components/ui/modal-shell';
import {Box,Dices,History,Maximize2,MoreHorizontal,Search,Swords,UserRound} from 'lucide-react';

type Props = {
  disableDamage:boolean; randomOpponentMode:boolean; fullscreen:boolean;
} & Record<'close'|'cards'|'history'|'damage'|'random'|'dice'|'opponent'|'portrait',()=>void>;

export function WebTableTools({disableDamage,randomOpponentMode,fullscreen,close,cards,history,damage,random,dice,opponent,portrait}:Props) {
  const {copy} = useLanguage();
  const run = (action:()=>void) => {close(); action();};
  return <ModalOverlay onClose={close}><ModalCard><LiveGameModalTitle icon={MoreHorizontal} title={copy({it:'Strumenti del tavolo',en:'Table tools'})} onClose={close} /><div className="grid gap-3 overflow-auto p-5">
        <Button className="h-auto min-h-12 whitespace-normal" variant="outline" onClick={()=>run(cards)}><Search /> CardVision</Button>
        <Button className="h-auto min-h-12 whitespace-normal" variant="outline" onClick={()=>run(history)}><History />{copy({it:'Azioni recenti',en:'Recent actions'})}</Button>
        <Button className="h-auto min-h-12 whitespace-normal" variant="outline" disabled={disableDamage} onClick={()=>run(damage)}><Swords className="mr-2 h-5 w-5"/>{copy({it:'Assegna danno',en:'Assign damage'})}</Button>
        <Button className="h-auto min-h-12 whitespace-normal" variant="outline" onClick={()=>run(random)}><Dices className="mr-2 h-5 w-5" />{copy({it:'Giocatore casuale',en:'Random player'})}</Button>
        <Button className="h-auto min-h-12 whitespace-normal" variant="outline" onClick={()=>run(dice)}><Box className="mr-2 h-5 w-5" />{copy({it:'Dado o moneta',en:'Dice or coin'})}</Button>
        <Button className="h-auto min-h-12 whitespace-normal" variant="outline" aria-pressed={randomOpponentMode} onClick={()=>run(opponent)}><UserRound className="mr-2 h-5 w-5" />{copy({it:'Avversario casuale',en:'Random opponent'})}</Button>
        <Button className="h-auto min-h-12 whitespace-normal" variant="outline" onClick={()=>run(portrait)}><Maximize2 className="mr-2 h-5 w-5" />{copy({it:'Vista verticale',en:'Portrait view'})}{fullscreen ? ' ✓' : ''}</Button>
      </div></ModalCard></ModalOverlay>;
}
