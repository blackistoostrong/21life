import React, {Activity, StrictMode, useState} from 'react';
import {createRoot, type Root} from 'react-dom/client';
import {flushSync} from 'react-dom';
import {useArenaActiveGame} from '../../hooks/use-arena-active-game';
import {activeGamePort} from './web-active-game-ports';
import {DashboardResume} from '../../components/dashboard-resume';
import {saveWebLiveGameJournal, clearWebLiveGameJournal} from '../../lib/live-game-offline';
import {createLiveGameRound} from '../../lib/live-game-round';
import {createLiveGameHistory} from '../../lib/live-game-history';

let root: Root | null = null;
type Props = {actor?: string; group?: string; visible?: boolean; dashboard?: boolean};
function Owner({actor = 'alice', group = 'g1'}: Props) {
  const active = useArenaActiveGame(actor, group, false);
  // Keep independent state to prove the owner is restored rather than remounted.
  const [identity] = useState(() => crypto.randomUUID());
  return <output data-testid="active-game" data-owner={identity}>{actor}:{group}:{active ? `Resume ${active}` : 'Play'}</output>;
}
Object.assign(window, {activeGameHarness: {
  render: ({actor = 'alice', group = 'g1', visible = true, dashboard = false}: Props = {}) => {
    root ??= createRoot(document.getElementById('root')!);
    flushSync(() => root!.render(<StrictMode><Activity mode={visible ? 'visible' : 'hidden'}>{dashboard
      ? <DashboardResume accountId={actor} groupId={group} adminMode={false}/>
      : <Owner actor={actor} group={group}/>}</Activity></StrictMode>));
  },
  seedLocal: (pending = false) => {
    const record = createLiveGameRound({id: 'local-game', groupId: 'g1', actorId: 'alice', startedAt: '2026-12-04T00:00:00Z',
      startingLife: 40, layoutVariant: 'classic', random: () => 0, seats: [
        {participantKey: 'user:alice', deckId: 'a', displayName: 'Alice', commander: 'A', commanderImage: null},
        {participantKey: 'guest:bob', deckId: 'b', displayName: 'Bob', commander: 'B', commanderImage: null}]});
    const saved = saveWebLiveGameJournal('g1', {record, serverRecord: record, mutations: [], needsCreate: false,
      pendingFinalization: null, pendingCancel: pending, history: createLiveGameHistory()}, 'alice');
    if (!saved.ok) throw Error('Fixture journal not saved');
  },
  clearLocal: () => clearWebLiveGameJournal('g1', 'alice', 'local-game'),
  ...activeGamePort,
  end: () => flushSync(() => activeGamePort.terminal()),
  unmount: () => flushSync(() => {root?.unmount(); root = null;}),
}});
