import {describe,expect,it} from 'vitest';

export function liveToolbarLayoutContract(expands:(width:number,height:number,length:number,count:number)=>boolean){
 describe('live toolbar window adaptation',()=>{
  it('keeps phone windows and tablet split windows compact in either orientation',()=>{
   for(const [width,height] of [[411,923],[923,411],[320,640],[500,1000],[1000,500]])expect(expands(width,height,Math.max(width,height),9)).toBe(false);
  });
  it('exposes native and web tools only when every full touch target and gap fits',()=>{
   for(const [width,height] of [[600,960],[960,600],[768,1024],[1024,768]]){
    expect(expands(width,height,Math.min(width,height)-8,9)).toBe(true);
    expect(expands(width,height,Math.min(width,height)-8,10)).toBe(true);
   }
   expect(expands(768,1024,511,9)).toBe(false);
   expect(expands(768,1024,512,9)).toBe(true);
   expect(expands(768,1024,567,10)).toBe(false);
   expect(expands(768,1024,568,10)).toBe(true);
  });
  it('rejects an unmeasured or invalid toolbar instead of expanding into clipped controls',()=>{
   for(const values of [[768,1024,0,9],[NaN,1024,900,9],[768,Infinity,900,9],[768,1024,900,0]])expect(expands(...values as [number,number,number,number])).toBe(false);
  });
 });
}
