import {afterEach,describe,expect,it,vi} from 'vitest';
vi.mock('@/lib/scryfall',()=>({fetchCardByName:vi.fn(async()=>null)}));
import {buildCommanderSlug,fetchEdhrecCommanderStats} from '@/lib/edhrec';

afterEach(()=>vi.unstubAllGlobals());
describe('EDHREC request boundaries',()=>{
  it('keeps every request on the fixed origin and refuses redirects',async()=>{
    const fetcher=vi.fn(async()=>Response.json({json_dict:{card:{name:'Commander',num_decks:10}}}));
    vi.stubGlobal('fetch',fetcher);
    await fetchEdhrecCommanderStats('Commander/../../127.0.0.1');
    expect(fetcher).toHaveBeenCalled();
    for(const [input,init] of fetcher.mock.calls as unknown as [URL,RequestInit][]){
      expect(input.origin).toBe('https://json.edhrec.com');
      expect(input.pathname).toMatch(/^\/pages\/commanders\/[a-z0-9-]+\.json$/);
      expect(init.redirect).toBe('error');
    }
  });
  it('normalizes long separator runs linearly and bounds outgoing slugs',async()=>{
    expect(buildCommanderSlug('-'.repeat(50000)+'A B'+'-'.repeat(50000))).toBe('a-b');
    const fetcher=vi.fn();vi.stubGlobal('fetch',fetcher);
    expect(await fetchEdhrecCommanderStats('a'.repeat(201))).toBeNull();
    expect(fetcher).not.toHaveBeenCalled();
  });
});
