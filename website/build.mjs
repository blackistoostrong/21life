import {parseDocument} from 'htmlparser2';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
import {resolve,dirname} from 'node:path';

const root=process.argv[2]?resolve(process.argv[2]):resolve(dirname(fileURLToPath(import.meta.url)),'dist');
const hashes=new Set();

function addInlineHashes(html){
 const pending=[parseDocument(html,{decodeEntities:false})];
 while(pending.length){
  const node=pending.pop();
  if(node.type==='script'&&!Object.hasOwn(node.attribs,'src')){
   const text=node.children.map(child=>child.data||'').join('').replace(/\r\n?/g,'\n');
   hashes.add("'sha256-"+createHash('sha256').update(text).digest('base64')+"'");
  }
  for(let index=(node.children?.length||0)-1;index>=0;index--)pending.push(node.children[index]);
 }
}

for(const route of ['','info','download','guida','confronto','supporto']){
 const filename=resolve(root,route,'index.html');
 const site={innerHTML:''};
 const document={documentElement:{},title:'',addEventListener(){},querySelector:selector=>selector==='#site'?site:null};
 const context=vm.createContext({window:{},document,location:{pathname:'/'+(route?route+'/':''),search:'',hostname:'localhost'},URLSearchParams,console});
 for(const name of ['config.js','home.js','app.js'])vm.runInContext(readFileSync(resolve(root,name),'utf8'),context,{filename:name,timeout:1000});
 if(!site.innerHTML.includes('<main')||!site.innerHTML.includes('brand-wordmark'))throw Error('Incomplete render: '+route);
 let head=readFileSync(filename,'utf8').split('<body>')[0];
 const release=context.window.TWENTYONE_RELEASE;
 const meta=vm.runInContext(`draftMetadata[${JSON.stringify('/'+(route?route+'/':''))}]`,context);
 const productMeta=vm.runInContext("draftMetadata['/']",context);
 const escapeAttribute=value=>String(value).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 head=head.replace(/<title>[\s\S]*?<\/title>/,()=>'<title>'+escapeAttribute(document.title)+'</title>');
 for(const [key,value] of [['description',meta.description],['og:title',document.title],['og:description',meta.description]]){
  const pattern=new RegExp('(<meta (?:name|property)="'+key+'" content=")[^"]*(")');
  if(!pattern.test(head))throw Error('Missing metadata '+key+' on '+route);
  head=head.replace(pattern,(_,open,close)=>open+escapeAttribute(value)+close);
 }
 head=head.replace(/(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/,(_,open,json,close)=>{
  const graph=JSON.parse(json);
  function update(value){
   if(!value||typeof value!=='object')return;
   if(value['@type']==='SoftwareApplication'){
    value.softwareVersion=release.version;
    value.downloadUrl=release.downloadsEnabled?release.apkUrl:'https://github.com/blackistoostrong/21life/releases/latest';
    value.description=productMeta.description;
   }
   if(value['@type']==='WebPage'){value.name=document.title;value.description=meta.description;}
   if(value['@type']==='WebSite')value.description=productMeta.description;
   for(const child of Object.values(value))if(typeof child==='object')update(child);
  }
  update(graph);
  return open+JSON.stringify(graph)+close;
 });
 const faq=vm.runInContext("pageFaqItems().length?JSON.stringify({'@context':'https://schema.org','@type':'FAQPage',inLanguage:lang,mainEntity:pageFaqItems().map(([q,a])=>({'@type':'Question',name:q,acceptedAnswer:{'@type':'Answer',text:a}}))}):null",context);
 head=head.replace(/<script id="draft-faq-schema" type="application\/ld\+json">[\s\S]*?<\/script>/,'');
 if(faq)head=head.replace('</head>','<script id="draft-faq-schema" type="application/ld+json">'+faq+'</script></head>');
 const html=head+'<body><div id="site">'+site.innerHTML+'</div></body></html>\n';
 writeFileSync(filename,html);
 addInlineHashes(html);
}
const notFound=readFileSync(resolve(root,'404.html'),'utf8');
addInlineHashes(notFound);
const scripts="script-src 'self' https://static.cloudflareinsights.com "+[...hashes].join(' ')+';';
for(const filename of [resolve(root,'_headers'),resolve(root,'../nginx.conf')]){
 const source=readFileSync(filename,'utf8');
 if(!source.includes('script-src'))throw Error('Missing CSP: '+filename);
 writeFileSync(filename,source.replace(/script-src [^;]+;/g,scripts));
}
console.log(`Rendered6routes; ${hashes.size} exact inline-script CSP hashes.`);
