import {createFeedbackQueue} from '../../packages/data/table-feedback';
import {describe,expect,it} from 'vitest';
import {balance,balanceColor,alternative,type BalanceData} from '../../packages/domain/table-balance';
import {nextIndependent} from '../../packages/domain/recovery-summary';
import type {LiveGameRecord} from '../../packages/domain/live-game-types';

const sample = {bracket:null,n:3,total:4,wins:2,v2:1,v4:1,weights:3};
const data:BalanceData = {group:'group',asOf:'now',observations:{},decks:{
  a:sample,b:{...sample,n:2},c:{...sample,n:0,total:0,wins:0,weights:0,bracket:3,v2:0,v4:0},
}};
it('flags spreads of 15 and 20 without changing observed contest colors', () => {
  expect(balanceColor(85)).toBe('#ff8585');
  expect(balanceColor(80)).toBe('#ff8585');
  expect(balanceColor(86)).toBe('#ffac66');
  expect(balanceColor(100)).toBe('#80e59f');
  expect(balanceColor(85,true)).toBe('#c1e86f');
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
    expect(preview.value).toBeCloseTo(100-100/15);
    expect(preview.label).toBeNull();
    expect(alternative(seats,data,1,'unknown').value).toBeNull();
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
