import {beforeEach, expect, it, vi} from 'vitest';
import {displayText, sibling, confirmedPrint, scanPrints, searchCards} from '../../packages/data/card-vision';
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

const paper = {...en, oracle_id:'oracle', finishes:['nonfoil'], set_name:'Modern Horizons 2',
  rulings_uri:'', oracle_text:'Counter target spell.', type_line:'Instant', cardmarket_id:564638};
const ita = {...paper, id:'localized', lang:'it', cardmarket_id:null, printed_name:'Contromagia',
  printed_type_line:'Istantaneo', printed_text:'Neutralizza una magia bersaglio.'};

it('keeps the physical print and uses the app language for name, type and text', async () => {
  fetchCard.mockResolvedValueOnce(Response.json(ita));
  const other = await sibling(paper, 'it', signal);
  expect(fetchCard).toHaveBeenCalledWith('https://api.scryfall.com/cards/mh2/267/it',signal);
  expect(displayText(paper,true,other).faces[0]).toMatchObject({printed_name:'Contromagia',printed_type_line:'Istantaneo',printed_text:ita.printed_text});
  const english = displayText(ita,false);
  expect(english.title).toBe('Counterspell');
  expect(english.faces[0].printed_text).toBeUndefined();
  expect(english.faces[0].oracle_text).toBe(paper.oracle_text);
  expect(displayText(ita,true).title).toBe('Contromagia');
  expect(displayText(paper,false).title).toBe('Counterspell');
  expect(ita.cardmarket_id).toBeNull();
});

it('rejects translations and market identifiers from a different printing', async () => {
  for (const change of [{set:'eld'},{oracle_id:'other'},{collector_number:'267a'},{lang:'it'}]) {
    fetchCard.mockResolvedValueOnce(Response.json({...paper,...change}));
    expect(await sibling(ita,'en',signal)).toBeNull();
  }
  fetchCard.mockResolvedValueOnce(new Response(null,{status:404}));
  expect(await sibling(ita,'en',signal)).toBeNull();
});

it('searches Italian titles when the app is in English', async () => {
  fetchCard.mockResolvedValueOnce(Response.json({data:[]})).mockResolvedValueOnce(Response.json({data:[ita]}));
  expect(await searchCards('Contromagia',false,signal)).toEqual([ita]);
});

it('keeps both faces and the original artwork when a translated face is missing', () => {
  const two = {...paper, card_faces:[paper,{name:'Back',oracle_text:'Back text'}]};
  const shown = displayText(two,true,{...ita,card_faces:[ita]});
  expect(shown.faces[1].oracle_text).toBe('Back text');
  expect(shown.faces[1].printed_text).toBeUndefined();
});
