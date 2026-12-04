import {spawnSync} from 'node:child_process';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname,resolve,sep} from 'node:path';
import {pathToFileURL} from 'node:url';
import {expect,it} from 'vitest';

it('requires a private demo password before any provisioning request',()=>{
  const parent=resolve(tmpdir()),directory=mkdtempSync(resolve(parent,'21life-demo-guard-'));
  try{
    const preload=resolve(directory,'no-network.mjs');
    writeFileSync(preload,"globalThis.fetch=()=>{throw new Error('PROVISIONING_MUST_NOT_START')};\n");
    const env: NodeJS.ProcessEnv={...process.env,NEXT_PUBLIC_SUPABASE_URL:'https://example.invalid',SUPABASE_SERVICE_ROLE_KEY:'synthetic-test-key'};
    delete env.DEMO_USER_PASSWORD;
    const result=spawnSync(process.execPath,['--import',pathToFileURL(preload).href,resolve('scripts/seed-demo-account.mjs')],{cwd:directory,env,encoding:'utf8',timeout:4000});
    expect(result.error).toBeUndefined();
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('Set DEMO_USER_PASSWORD in the private environment');
    expect(result.stderr).not.toContain('PROVISIONING_MUST_NOT_START');
    expect(result.stdout).not.toContain('DEMO_USER_PASSWORD=');
  }finally{
    if(dirname(resolve(directory))!==parent||!resolve(directory).startsWith(parent+sep+'21life-demo-guard-'))throw Error('Unsafe test cleanup path');
    rmSync(directory,{recursive:true,force:true});
  }
});
