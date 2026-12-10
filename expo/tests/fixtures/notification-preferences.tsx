import React from 'react';
import {createRoot} from 'react-dom/client';
import {flushSync} from 'react-dom';
import {useNotificationPreferences} from '../../hooks/use-notification-preferences';

function Owner({actor,token}:{actor:string;token:string}) {
 const state=useNotificationPreferences(actor,token);
 return <main><output data-testid="phase">{state.loading?'loading':state.saving?'saving':state.error??'ready'}</output>
  <output data-testid="preferences">{JSON.stringify(state.preferences)}</output>
  <button onClick={()=>void state.toggle('push_enabled')}>Toggle push</button>
  <button onClick={()=>void state.reload()}>Reload</button></main>;
}
const root=createRoot(document.getElementById('root')!);
Object.assign(window,{notificationHarness:{render:(actor='a',token='token-a')=>flushSync(()=>root.render(<Owner actor={actor} token={token}/>)),
 unmount:()=>flushSync(()=>root.unmount())}});
