import {beforeEach, expect, it, vi} from 'vitest';
import {confirmedPrint, scanPrints, searchCards} from '../../packages/data/card-vision';
import {fetchScryfall} from '../../packages/data/scryfall-transport';

vi.mock('../../packages/data/scryfall-transport', () => ({fetchScryfall:vi.fn()}));
const fetchCard = vi.mocked(fetchScryfall);
const en = {name:'Counterspell',set:'mh2',collector_number:'267',lang:'en',id:'1920dae4-fb92-4f19-ae4b-eb3276b8dac7'};
const local = {...en,id:'italian',lang:'it'};
const signal = new AbortController().signal;
const scan = {name:en.name,candidates:[en.id]};
beforeEach(() => {fetchCard.mockReset();});

it('preserves both languages and keeps the scan candidate first', async () => {
  fetchCard.mockResolvedValueOnce(Response.json({data:[local]})).mockResolvedValueOnce(Response.json({data:[en]}));
  expect(await scanPrints(scan,true,signal)).toEqual([en,local]);
});

it('keeps available results when the other language is offline', async () => {
  fetchCard.mockRejectedValueOnce(Error()).mockResolvedValueOnce(Response.json({data:[en]}));
  expect(await scanPrints(scan,true,signal)).toEqual([en]);
  fetchCard.mockResolvedValueOnce(Response.json({data:[en]})).mockRejectedValueOnce(Error());
  expect(await searchCards(en.name,true,signal)).toEqual([en]);
});

it('accepts only a matching print ID in a direct lookup', async () => {
  fetchCard.mockResolvedValueOnce(Response.json(en)).mockResolvedValueOnce(Response.json(local));
  expect(await confirmedPrint(en.id,signal)).toEqual(en);
  expect(fetchCard).toHaveBeenCalledTimes(1);
  expect(await confirmedPrint(en.id,signal)).toBeNull();
});
