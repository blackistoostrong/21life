import {createFeedbackQueue} from '../../packages/data/table-feedback';
import {describe,expect,it} from 'vitest';
import {balance,balanceColor,alternative,tablePreview,recordedForecast,type BalanceData} from '../../packages/domain/table-balance';
import {nextIndependent} from '../../packages/domain/recovery-summary';
import type {LiveGameRecord} from '../../packages/domain/live-game-types';

const sample = {bracket:null,n:3,total:4,wins:2,v2:1,v4:1,weights:3};
const data:BalanceData = {group:'group',asOf:'now',observations:{},decks:{
  a:sample,b:{...sample,n:2},c:{...sample,n:0,total:0,wins:0,weights:0,bracket:3,v2:0,v4:0},
}};
it('keeps the forecast bands separate from observed contest', () => {
  expect(balanceColor(85)).toBe('#ff8585');
  expect(balanceColor(80)).toBe('#ff8585');
  expect(balanceColor(86)).toBe('#ffac66');
  expect(balanceColor(100)).toBe('#80e59f');
  expect(balanceColor(85,true)).toBe('#80e59f');
  expect([19,20,35,50,65].map(x=>balanceColor(x,true))).toEqual(['#ff8585','#ffac66','#f5d252','#c1e86f','#80e59f']);
});

describe('table balance without survey data',()=>{
  it('uses unweighted decisive games when no observation exists',()=>{
    const result = balance([{deckId:'a'},{deckId:'c'}],data);
    expect(result.v4).toBeCloseTo(100-100/15);
    expect(result.v4).toBe(result.v2);
    expect(result.decks[0].sample?.total).toBe(4);
  });
  it('previews a complete table even if the current one is incomplete',()=>{
    const seats = [{deckId:'a'},{deckId:'b'}];
    expect(balance(seats,data).v4).toBeNull();
    const preview = alternative(seats,data,1,'c');
    expect(preview?.value).toBeCloseTo(100-100/15);
    expect(preview?.score.label).toBe('−3');
    expect(alternative(seats,data,1,'unknown')).toBeNull();
    expect(seats[1].deckId).toBe('b');
  });
});

function item(id:string, ...keys:string[]) {
  return {serverRecord:{id,group_id:'group',state:{players:keys.map(participantKey=>({participantKey}))}} as LiveGameRecord};
}
it('respects transitive seat dependencies and skips to a separate table',()=>{
  const queue = [item('one','a','b'),item('two','b','c'),item('three','c','d'),item('four','e','f')];
  expect(nextIndependent(queue,new Set(['one']))).toBe(queue[3]);
  expect(nextIndependent([item('unknown'),...queue],new Set(['unknown']))).toBeUndefined();
});

it('persists an offline vote across rematch and a restart without creating a default rating',async()=>{
  const storage = new Map<string,string>();
  const port = {
    getAllKeys:async()=>Array.from(storage.keys()),
    getItem:async(key:string)=>storage.get(key) ?? null,
    setItem:async(key:string,value:string)=>{storage.set(key,value);},
    removeItem:async(key:string)=>{storage.delete(key);},
  };
  const writes:string[] = [];
  const open = ()=>createFeedbackQueue(port,async(vote,match)=>{
    writes.push([vote.live,match,vote.rating].join('/'));
    return vote.revision+1;
  });
  const a = {account:'a',group:'g',live:'first'};
  const b = {...a,live:'rematch'};
  await open().save(a,2);
  const reopened = open();
  expect(await reopened.read(b)).toBeNull();
  await reopened.retry('different');
  expect(writes).toEqual([]);
  await reopened.link(a,'result');
  await Promise.all([reopened.retry('a'),reopened.retry('a')]);
  expect(writes).toEqual(['first/result/2']);
  expect(await reopened.read(b)).toBeNull();
  await reopened.save(a,5);
  await reopened.save(a,null);
  expect(writes).toEqual(['first/result/2','first/result/5','first/result/']);
});

it('settles an offline vote against a newer inbox revision without overwriting it', async () => {
  const values = new Map<string,string>();
  const revisions:number[] = [];
  const queue = createFeedbackQueue({
    getAllKeys:async()=>Array.from(values.keys()),
    getItem:async key=>values.get(key) ?? null,
    setItem:async(key,value)=>{values.set(key,value);},
    removeItem:async key=>{values.delete(key);},
  }, async vote => {
    revisions.push(vote.revision);
    return vote.revision === 0 ? {revision:2,rating:4,editable:true} : vote.revision+1;
  });
  const scope = {account:'a',group:'g',live:'one'};
  await queue.save(scope,1);
  await queue.link(scope,'result');
  await queue.retry(scope.account);
  await queue.retry(scope.account);
  expect(await queue.read(scope)).toMatchObject({pending:false,rating:4,revision:2,conflict:true});
  expect(await queue.save(scope,5)).toMatchObject({pending:false,rating:5,revision:3});
  expect(revisions).toEqual([0,2]);
});

describe('V5 pregame forecast', () => {
  const fresh = {...sample,n:0,total:0,wins:0,weights:0,v2:0,v4:0,bracket:3};
  function pod(...entries: BalanceData['decks'][string][]) {
    const decks = Object.fromEntries(entries.map((entry,i) => [String(i),entry]));
    return balance(Object.keys(decks).map(deckId => ({deckId})),{...data,decks});
  }
  it('uses brackets for a new pod and retains the three-game minimum without a bracket', () => {
    expect(pod(fresh,fresh,fresh,fresh)).toMatchObject({v5:100,confidence:'low'});
    expect(pod(fresh,{...fresh,bracket:null,n:2})).toMatchObject({v5:null,confidence:null});
    expect(pod(fresh,sample).v5).not.toBeNull();
    expect(pod(fresh,{...fresh,n:1,total:1,weights:1,v4:.75}).decks[1].v5!.value).toBeLessThan(6);
  });
  it('penalizes a runaway leader more than two leaders, but not in duels', () => {
    const strong = {...fresh,bracket:5};
    const single = pod(fresh,fresh,fresh,strong);
    const pair = pod(fresh,fresh,strong,strong);
    expect(single.v5!).toBeLessThan(pair.v5!);
    expect(pair.v5!).toBeLessThan(pair.v4!);
    expect(single.v4).toBe(84);
    expect(pod(fresh,strong).v5).toBe(pair.v5);
    expect(pod(strong,fresh,fresh,fresh).v5).toBe(single.v5);
  });
  it('uses the weakest evidence at the table, and newer results break historical ties', () => {
    const established = {...fresh,n:40,total:40,weights:40,recentN:20,recentWeights:20,recentDelta:2};
    const declining = {...established,recentDelta:-2};
    const result = pod(established,declining);
    expect(result.v4).toBe(100);
    expect(result.v5!).toBeLessThan(90);
    expect(result.confidence).toBe('high');
    expect(pod(established,{...established,recentN:7}).confidence).toBe('medium');
    expect(pod(established,fresh).confidence).toBe('low');
    expect(pod(established,declining).decks[0].delta).toBeGreaterThan(0);
  });
  it('does not flatten strong established decks at the legacy cap', () => {
    const a = {...sample,n:40,total:40,weights:40,v4:10};
    const b = {...a,v4:15};
    expect(pod(a,b).v4).toBe(100);
    expect(pod(a,b).v5!).toBeLessThan(100);
  });
});

describe('V6 coverage and partial previews', () => {
  const fresh = {...sample,bracket:3,n:0,total:0,wins:0,weights:0,v2:0,v4:0};
  const source = {...data,decks:{...data.decks, x:{...fresh,bracket:null}, y:{...fresh,bracket:5},
    z:{...fresh,bracket:null,n:1,total:1,wins:1,weights:1,v4:.75}}};
  const seats = (...ids:string[]) => ids.map(deckId=>({deckId}));
  it('uses a provisional signal only in a pod with at least one established or bracketed deck',()=>{
    const r=balance(seats('c','z','y'),source);
    expect(r.v5).toBeNull();
    expect(r.decks[1].current?.value).toBeCloseTo(75/13/3);
    expect(r).toMatchObject({provisional:true,confidence:'low',coverage:3,partial:null});
    expect(recordedForecast(r)).toEqual(r.v6);
    expect(balance(seats('z','b','z'),source).v6).toBeNull();
    expect(balance(seats('c','z'),source).v6).toBeNull();
  });
  it('shows known spread without leader penalty and never persists a partial as a full forecast',()=>{
    const ids=seats('c','y','c','x');
    const r=balance(ids,source);
    expect(r.v6).toBeNull();
    expect(recordedForecast(r)).toBeNull();
    expect(r.partial).toBeCloseTo(100-16-64/18);
    expect(r.decks[3].delta).toBeNull();
    expect(tablePreview(ids,source,true).label).toContain('parziale');
    expect(tablePreview(ids,source,false).label).toContain('Partial');
    expect(alternative(ids,source,3,'a')?.score.label).toBe('+1');
    for(const ids of [seats('c','y','x','x'),seats('c','y','missing'),seats('c','y','')]){
      expect(tablePreview(ids,source,true).value).toBeNull();
    }
  });
  it('displays the signed distance from the mean and excludes unscored decks',()=>{
    const full=seats('c','c','c','y');
    const view=tablePreview(full,source,true);
    expect(view.decks.map(d=>d.score?.label)).toEqual(['−4','−4','−4','+12']);
    expect(view.value).toBe(balance(full,source).v6);
    expect(view).not.toHaveProperty('summary');
    expect(view.decks[0]).not.toHaveProperty('sample');
    expect(alternative(seats('c','c','c','c'),source,3,'y')?.score).toEqual(view.decks[3].score);
    expect(tablePreview(seats('x','c','y'),source,false).decks.map(d=>d.score?.label)).toEqual([undefined,'−8','+8']);
    expect(tablePreview(seats('c','c'),source,false).decks[0].score?.label).toBe('0');
    expect(alternative(full,source,-1,'y')).toBeNull();
  });
  it('preserves complete V5 values and earlier snapshots',()=>{
    const r=balance(seats('c','a','y'),source);
    expect(r.v6).toBe(r.v5);
    expect(recordedForecast({v5:0,v4:97})).toBe(0);
    expect(recordedForecast({v4:83})).toBe(83);
    expect(recordedForecast({v6:0,v5:92})).toBe(0);
  });
});
