import { afterEach, describe, expect, it, vi } from 'vitest';
import { createLiveGameTelemetry, type LiveGameTelemetryClient } from '../../packages/features/live-game-telemetry/controller';
import { liveGameQueueTelemetry, TELEMETRY_MAX_INTEGER, type TelemetryQueue } from '../../packages/domain/live-game-telemetry';

const empty: TelemetryQueue = {record:null, needsCreate:false, mutations:[], pendingFinalization:null, pendingCancel:false};
const input = {userId:'actor-a',sessionId:'session-a',liveGameId:null,platform:'expo' as const,clientOs:'android' as const,clientVersion:'9.3.2',now:100_000};
function client(reply = async () => ({error:null as unknown})) {
  const upsert = vi.fn(reply);
  return {upsert, sdk:{from:vi.fn(() => ({upsert}))} as LiveGameTelemetryClient};
}
afterEach(() => vi.useRealTimers());

describe('scoped operational telemetry', () => {
  it('restores persisted ages, includes creation/terminal/outbox and preserves age after ACK', () => {
    const telemetry=createLiveGameTelemetry();
    const queue={...empty,record:{created_at:new Date(1000).toISOString()},needsCreate:true,
      mutations:[{mutation:{occurredAt:new Date(2000).toISOString()}}],pendingFinalization:{endedAt:new Date(3000).toISOString()}};
    const outbox=[{serverRecord:{created_at:new Date(500).toISOString()},needsCreate:true,mutations:[],finalization:null,cancel:false}];
    telemetry.observeQueue(queue,outbox,4000);
    expect(telemetry.getSnapshot(5000)).toMatchObject({pendingOperations:4,queueAgeMs:4500,maxQueueDepth:4});
    telemetry.observeQueue(empty,[],6000);
    expect(telemetry.getSnapshot(6000)).toMatchObject({pendingOperations:0,queueAgeMs:0,maxQueueAgeMs:5500});
  });
  it('keeps missing legacy/cancellation/future times unknown, clamps DB integers', () => {
    expect(liveGameQueueTelemetry({...empty,mutations:[{mutation:{}}]}).oldestQueuedAt).toBeNull();
    const telemetry=createLiveGameTelemetry();
    telemetry.observeQueue({...empty,pendingCancel:true},[],1000);
    expect(telemetry.getSnapshot(1000).queueAgeMs).toBeNull();
    telemetry.observeQueue({...empty,needsCreate:true,record:{created_at:new Date(5000).toISOString()}},[],1000);
    expect(telemetry.getSnapshot(1000).queueAgeMs).toBeNull();
    telemetry.observeQueue({...empty,needsCreate:true,record:{created_at:new Date(0).toISOString()}},[],3e12);
    telemetry.recordMutationSync({durationMs:3e12,conflicts:3e12});
    expect(telemetry.getSnapshot(3e12)).toMatchObject({queueAgeMs:TELEMETRY_MAX_INTEGER,slowestSyncMs:TELEMETRY_MAX_INTEGER,versionConflicts:TELEMETRY_MAX_INTEGER});
  });
  it.each(['web','android','ios'] as const)('persists %s attribution without raw error content',async os => {
    const telemetry=createLiveGameTelemetry(), db=client();
    telemetry.recordError(new Error('offline secret player@example.com Bearer private-token'));
    await telemetry.persist(db.sdk,{...input,clientOs:os,platform:os==='web'?'web':'expo'});
    expect(db.upsert).toHaveBeenCalledWith(expect.objectContaining({client_version:'9.3.2',client_os:os,
      last_error:'NETWORK_UNAVAILABLE',failed_syncs:1}),{onConflict:'user_id,session_id'});
    expect(JSON.stringify(db.upsert.mock.calls)).not.toMatch(/secret|player@|private-token/);
  });
  it('isolates owners, counters and throttling; refuses collector reuse across accounts',async () => {
    const a=createLiveGameTelemetry(), b=createLiveGameTelemetry(), db=client();
    a.recordError({status:403});await a.persist(db.sdk,input);
    await b.persist(db.sdk,{...input,userId:'actor-b',sessionId:'session-b'});
    expect(db.upsert).toHaveBeenCalledTimes(2);
    expect(b.getSnapshot().failedSyncs).toBe(0);
    await expect(a.persist(db.sdk,{...input,userId:'actor-b',force:true})).rejects.toThrow('owner mismatch');
    a.recordError({status:401});
    expect(await a.persist(db.sdk,{...input,now:100_001})).toBe(false);
    expect(await a.persist(db.sdk,{...input,now:160_000})).toBe(true);
  });
  it('acknowledges only successful writes and retries a rejected persistence', async () => {
    const telemetry=createLiveGameTelemetry();let failed=true;
    const db=client(async()=>({error:failed?new Error('unavailable'):null}));
    await expect(telemetry.persist(db.sdk,input)).rejects.toThrow('unavailable');
    failed=false;expect(await telemetry.persist(db.sdk,input)).toBe(true);
    expect(db.upsert).toHaveBeenCalledTimes(2);
  });
  it('coalesces inflight writes and ignores expired owners before IO and ACK',async () => {
    const telemetry=createLiveGameTelemetry();let active=true;
    let resolve!: (value:{error:unknown})=>void;
    const db=client(()=>new Promise(r=>{resolve=r;}));
    const first=telemetry.persist(db.sdk,{...input,isCurrent:()=>active});
    expect(telemetry.persist(db.sdk,{...input,isCurrent:()=>active})).toBe(first);
    await vi.waitFor(()=>expect(db.upsert).toHaveBeenCalledTimes(1));
    active=false;resolve({error:null});expect(await first).toBe(false);
    expect(await telemetry.persist(db.sdk,{...input,isCurrent:()=>false})).toBe(false);
    expect(db.upsert).toHaveBeenCalledTimes(1);
  });
  it('bounds a transport that ignores cancellation',async () => {
    vi.useFakeTimers();const telemetry=createLiveGameTelemetry();
    const db=client(()=>new Promise(()=>{}));
    const promise=telemetry.persist(db.sdk,input);
    const assertion=expect(promise).rejects.toThrow();
    await vi.advanceTimersByTimeAsync(10_001);await assertion;
  });
});
