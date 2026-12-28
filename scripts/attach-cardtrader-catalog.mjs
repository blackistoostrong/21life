// Run beside market.mjs with cardtrader-catalog.mjs staged. Output goes to stdout.
import { readFileSync } from 'node:fs';
const path = process.argv[2];
const source = readFileSync(path,'utf8');
const start = source.indexOf('  const expansions=(await ct(');
const end = source.indexOf('  const language=', start);
if (start < 0 || end < 0 || !source.slice(start,end).includes('const b=matches[0]')) {
  throw Error('Unexpected quote adapter. Check the installed version.');
}
process.stdout.write("import {resolveBlueprint} from './cardtrader-catalog.mjs';\n" +
  source.slice(0,start) + "  const b=await resolveBlueprint(ct,{id,set,cm});\n  if(!b)return {state:'unknown'};\n" +
  source.slice(end));
