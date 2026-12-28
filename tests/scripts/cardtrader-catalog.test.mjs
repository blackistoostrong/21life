import {test} from 'node:test';
import assert from 'node:assert/strict';
import {resolveBlueprint} from '../../scripts/cardtrader-catalog.mjs';

const sets = [{game_id:1,id:1,name:'Core Set',code:'m21'},{game_id:1,id:2,name:'Core Set Collectors',code:'cm21'}];
const base = {id:11,scryfall_id:'base',card_market_ids:[101]};
const special = {id:12,scryfall_id:'showcase',card_market_ids:[102]};
const api = async path => ({data:path==='expansions' ? sets : path.endsWith('=1') ? [base] : [special]});
test('regular and showcase stay separate, conflicting IDs cannot select another print',async()=>{
  assert.equal(await resolveBlueprint(api,{set:'m21',id:'base',cm:101}),base);
  assert.equal(await resolveBlueprint(api,{set:'m21',id:'showcase',cm:102}),special);
  assert.equal(await resolveBlueprint(api,{set:'m21',id:'translated',cm:102}),special);
  assert.equal(await resolveBlueprint(api,{set:'m21',id:'base',cm:102}),null);
  assert.equal(await resolveBlueprint(api,{set:'unknown',id:'base'}),null);
});
test('ambiguous market identifiers are not guessed',async()=>{
  const duplicate = async path => path.endsWith('=2') ? {data:[{...special,card_market_ids:[101]}]} : api(path);
  assert.equal(await resolveBlueprint(duplicate,{set:'m21',id:'translated',cm:101}),null);
});
