import React, {StrictMode, useLayoutEffect, useState} from 'react';
import {createRoot, type Root} from 'react-dom/client';
import {flushSync} from 'react-dom';
import {useNativeArenaActiveGame} from '../../hooks/use-native-arena-active-game';
import {PlaygroupResume} from '../../components/dashboard/playgroup-resume';
import {nativeResumePorts} from './native-active-game-ports';

type Props = {actor?: string; group?: string; dashboard?: boolean};
let root: Root | null = null, refresh = async () => {};
function TableOwner({actor = 'alice', group = 'g1'}: Props) {
  const game = useNativeArenaActiveGame(actor, group);
  useLayoutEffect(() => {refresh = game.refresh;}, [game.refresh]);
  const [identity] = useState(() => crypto.randomUUID());
  return <output data-testid="native-game" data-owner={identity}>{actor}:{group}:{game.activeGameId ? `Resume ${game.activeGameId}` : 'Play'}</output>;
}
Object.assign(window, {nativeResumeHarness: {
  render: ({actor = 'alice', group = 'g1', dashboard = false}: Props = {}) => {
    root ??= createRoot(document.getElementById('root')!);
    flushSync(() => root!.render(<StrictMode>{dashboard
      ? <PlaygroupResume accountId={actor} groupId={group} onResume={() => {}}/>
      : <TableOwner actor={actor} group={group}/>}</StrictMode>));
  },
  ...nativeResumePorts,
  focus: (value: boolean) => flushSync(() => nativeResumePorts.focus(value)),
  refresh: () => {void refresh();},
  unmount: () => flushSync(() => {root?.unmount(); root = null;}),
}});
