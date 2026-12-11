import {test,expect,type Page} from '@playwright/test';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
declare global {interface Window {notificationHarness:{render:(actor?:string,token?:string)=>void;unmount:()=>void}}}
let bundle:string;
const preferences={arena_invite:true,arena_member_joined:false,match_completed:true,season_completed:false,push_enabled:true};
test.beforeAll(async()=>{
 const runtime=createRequire(resolve('expo/package.json')),toolchain=createRequire(resolve('node_modules/vitest/package.json'));
 const {build}=await import(pathToFileURL(toolchain.resolve('vite')).href) as {build:typeof import('vitest/node').Vite.build};
 const result=await build({configFile:false,root:resolve('expo'),logLevel:'error',define:{'process.env.NODE_ENV':JSON.stringify('production')},
  resolve:{alias:[{find:'@/lib/api',replacement:'\0api'}, {find:/^react$/,replacement:runtime.resolve('react')},
   {find:/^react-dom\/client$/,replacement:runtime.resolve('react-dom/client')},{find:/^react-dom$/,replacement:runtime.resolve('react-dom')}]},
  plugins:[{name:'notification-transport',resolveId:id=>id==='\0api'?id:undefined,
   load:id=>id==='\0api'?`const request=async(method,path,body,options)=>{const response=await fetch(path,{method,headers:{...options.headers,'Content-Type':'application/json'},signal:options.signal,body:body?JSON.stringify(body):undefined});return{status:response.status,data:await response.json()}};export const apiGet=(path,options)=>request('GET',path,null,options);export const apiPatch=(path,body,options)=>request('PATCH',path,body,options);`:undefined}],
  build:{write:false,minify:false,lib:{entry:resolve('expo/tests/fixtures/notification-preferences.tsx'),name:'NotificationHarness',formats:['iife']}}});
 const output=Array.isArray(result)?result:[result];if(output.length!==1||!('output'in output[0]))throw Error('Unexpected bundle');
 bundle=output[0].output.filter(item=>item.type==='chunk').map(item=>item.code).join('\n');
});
async function open(page:Page){
 await page.clock.install();
 await page.route('**/__notifications',route=>route.fulfill({contentType:'text/html',body:'<div id="root"></div><script src="/__notifications.js"></script>'}));
 await page.route('**/__notifications.js',route=>route.fulfill({contentType:'text/javascript',body:bundle}));
 await page.goto('/__notifications');await page.evaluate(()=>window.notificationHarness.render());
}
test('preferences require server acknowledgement, serialize writes and reconcile failed saves',async({page})=>{
 let patches=0;let release!:()=>void;const held=new Promise<void>(r=>{release=r;});
 await page.route('**/api/notifications',async route=>{
  expect(route.request().headers().authorization).toBe('Bearer token-a');
  if(route.request().method()==='PATCH'){patches++;expect(route.request().postDataJSON()).toEqual({action:'preferences',preferences:{push_enabled:false}});await held;await route.fulfill({status:503,json:{error:'unavailable'}});}
  else await route.fulfill({json:{preferences}});
 });
 await open(page);await expect(page.getByTestId('phase')).toHaveText('ready');
 await page.getByText('Toggle push').click();await expect(page.getByTestId('phase')).toHaveText('saving');
 await page.getByText('Toggle push').click();expect(patches).toBe(1);release();
 await expect(page.getByTestId('phase')).toHaveText('save');
 expect(JSON.parse(await page.getByTestId('preferences').innerText()).push_enabled).toBe(true);
 await page.getByText('Toggle push').click();expect(patches).toBe(1);
 await page.getByText('Reload').click();await expect(page.getByTestId('phase')).toHaveText('ready');
});
test('hung preference reads time out and can be retried without invented defaults',async({page})=>{
 let requests=0;let release!:()=>void;const held=new Promise<void>(r=>{release=r;});
 await page.route('**/api/notifications',async route=>{requests++;if(requests===1)await held;await route.fulfill({json:{preferences}}).catch(()=>{});});
 await open(page);await expect(page.getByTestId('phase')).toHaveText('loading');
 await page.clock.runFor(10_001);await expect(page.getByTestId('phase')).toHaveText('load');
 await expect(page.getByTestId('preferences')).toHaveText('null');
 await page.getByText('Reload').click();await expect(page.getByTestId('phase')).toHaveText('ready');release();
});
test('account changes expire old reads and capture the new bearer',async({page})=>{
 let release!:()=>void;const held=new Promise<void>(r=>{release=r;});
 await page.route('**/api/notifications',async route=>{
  const old=route.request().headers().authorization==='Bearer token-a';if(old)await held;
  await route.fulfill({json:{preferences:{...preferences,push_enabled:old}}}).catch(()=>{});
 });
 await open(page);await expect(page.getByTestId('phase')).toHaveText('loading');
 await page.evaluate(()=>window.notificationHarness.render('b','token-b'));await expect(page.getByTestId('phase')).toHaveText('ready');
 release();await expect(page.getByTestId('preferences')).toContainText('"push_enabled":false');
});
test('successful saves acknowledge the value and late writes cannot replace a new account',async({page})=>{
 let patches=0;let release!:()=>void;const held=new Promise<void>(r=>{release=r;});
 await page.route('**/api/notifications',async route=>{
  if(route.request().method()==='PATCH'){
   expect(route.request().headers().authorization).toBe('Bearer token-a');
   if(++patches===2)await held;
   await route.fulfill({json:{ok:true}}).catch(()=>{});
  }else await route.fulfill({json:{preferences:{...preferences,push_enabled:route.request().headers().authorization==='Bearer token-a'}}});
 });
 await open(page);await expect(page.getByTestId('phase')).toHaveText('ready');
 await page.getByText('Toggle push').click();await expect(page.getByTestId('phase')).toHaveText('ready');
 await expect(page.getByTestId('preferences')).toContainText('"push_enabled":false');
 await page.getByText('Toggle push').click();await expect(page.getByTestId('phase')).toHaveText('saving');
 await page.evaluate(()=>window.notificationHarness.render('b','token-b'));await expect(page.getByTestId('phase')).toHaveText('ready');
 release();await expect(page.getByTestId('preferences')).toContainText('"push_enabled":false');
});
