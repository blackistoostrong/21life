import assert from 'node:assert/strict';
import {test} from 'node:test';
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname,basename,resolve,join} from 'node:path';
import {spawnSync} from 'node:child_process';

const root=resolve(import.meta.dirname,'../..');
const currentVersion=JSON.parse(readFileSync(join(root,'package.json'),'utf8')).version;
let [major,minor,patch]=currentVersion.split('.').map(Number);
patch++;if(patch>99){patch=0;minor++;}if(minor>99){minor=0;major++;}
const nextVersion=[major,minor,patch].join('.');
const nextCode=major*10000+minor*100+patch;
const files=['package.json','package-lock.json','expo/package.json','expo/package-lock.json','README.md','expo/app.json','expo/lib/app-version.ts','lib/legal-site.ts','expo/lib/legal-site.ts','expo/lib/remote-image.ts','packages/data/scryfall-transport.ts','expo/tests/lib/remote-image.test.ts'];
function fixture(run){
 const directory=mkdtempSync(join(tmpdir(),'21life-version-contract-'));
 try{
  for(const name of [...files,'scripts/update-mobile-version.mjs']){
   const target=join(directory,name);mkdirSync(dirname(target),{recursive:true});writeFileSync(target,readFileSync(join(root,name)));
  }
  run(directory);
 }finally{
  const absolute=resolve(directory);
  assert.equal(dirname(absolute),resolve(tmpdir()));
  assert.ok(basename(absolute).startsWith('21life-version-contract-'));
  rmSync(absolute,{recursive:true,force:true});
 }
}
function sync(directory,version){return spawnSync(process.execPath,[join(directory,'scripts/update-mobile-version.mjs'),version],{cwd:directory,encoding:'utf8'});}

test('release synchronization preserves both old and approved badge colours',()=>{
 for(const colour of ['7c3aed','b9f56a'])fixture(directory=>{
  const readme=join(directory,'README.md');
  writeFileSync(readme,readFileSync(readme,'utf8').replace(/(Android-v\d+\.\d+\.\d+-)[^"\s]+/,`$1${colour}`));
  const before=files.map(name=>readFileSync(join(directory,name),'utf8'));
  const result=sync(directory,currentVersion);
  assert.equal(result.status,0,result.stderr);
  assert.deepEqual(files.map(name=>readFileSync(join(directory,name),'utf8')),before);
 });
});

test('version bump updates app, locks, platform codes and badge without changing its colour',()=>fixture(directory=>{
 const result=sync(directory,nextVersion);assert.equal(result.status,0,result.stderr);
 for(const name of ['package.json','package-lock.json','expo/package.json','expo/package-lock.json']){
  const value=JSON.parse(readFileSync(join(directory,name),'utf8'));assert.equal(value.version,nextVersion);
  if(value.packages)assert.equal(value.packages[''].version,nextVersion);
 }
 const app=JSON.parse(readFileSync(join(directory,'expo/app.json'),'utf8')).expo;
 assert.equal(app.version,nextVersion);assert.equal(app.android.versionCode,nextCode);assert.equal(app.ios.buildNumber,String(nextCode));
 const readme=readFileSync(join(directory,'README.md'),'utf8');
 assert.ok(readme.includes(`Android-v${nextVersion}-b9f56a`));assert.ok(readme.includes(`alt="Android version ${nextVersion}"`));
}));

test('a missing version field leaves every release source unchanged',()=>fixture(directory=>{
 writeFileSync(join(directory,'README.md'),'# A README without the required Android version badge\n');
 const before=files.map(name=>readFileSync(join(directory,name),'utf8'));
 const result=sync(directory,nextVersion);assert.notEqual(result.status,0);assert.match(result.stderr,/Expected version field missing in README/);
 assert.deepEqual(files.map(name=>readFileSync(join(directory,name),'utf8')),before);
}));
