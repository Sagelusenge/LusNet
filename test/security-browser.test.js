const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {JSDOM}=require('jsdom');
const createPurifier=require('dompurify');
test('les impressions éliminent scripts, événements, cadres et formulaires, et gardent le contenu',async()=>{
 const {safePrintDocument}=await import('../frontend/src/lib/print-security.mjs');
 const window=new JSDOM('').window;
 const html=safePrintDocument('<html><head><style>body{color:black}</style></head><body><h1>Facture</h1><table><tr><td>100 USD</td></tr></table><img src="/logo.png" onerror="alert(1)"><script>alert(1)</script><iframe srcdoc="evil"></iframe><form action="https://evil.example"><input></form><a href="javascript:alert(1)">test</a></body></html>',createPurifier(window));
 const doc=new JSDOM(html).window.document;
 assert.equal(doc.querySelectorAll('script,iframe,form,input,base,object').length,0);
 assert.equal(doc.querySelector('[onerror]'),null);
 assert.equal(doc.querySelector('a').getAttribute('href'),null);
 assert.match(doc.querySelector('meta[http-equiv]').content,/script-src 'none'/);
 assert.match(doc.body.textContent,/Facture.*100 USD/);
 assert.match(doc.querySelector('style').textContent,/color:black/);
 window.close();
});
test('le service worker ignore les API, les jetons et les autres domaines',()=>{
 const handlers={};
 vm.runInNewContext(fs.readFileSync('frontend/public/service-worker.js','utf8'),{
  self:{location:{origin:'https://lwasivanet.com'},addEventListener:(type,fn)=>{handlers[type]=fn;}},URL,
 });
 for(const [url,auth] of [['https://lwasivanet.com/api/clients',false],['https://lwasivanet.com/api',false],['https://lwasiva-net.onrender.com/api/payments',false],['https://lwasivanet.com/assets/test.js',true]]){
  handlers.fetch({request:{method:'GET',url,headers:{has:()=>auth}},respondWith:()=>assert.fail('Requête privée interceptée')});
 }
});
test('le nouveau service worker efface les anciennes copies en cache',async()=>{
 const handlers={};const deleted=[];
 vm.runInNewContext(fs.readFileSync('frontend/public/service-worker.js','utf8'),{
  self:{addEventListener:(type,fn)=>{handlers[type]=fn;},clients:{claim(){}}},
  caches:{keys:async()=>['lwasiva-net-v3','lwasiva-net-v5-public-only'],delete:async key=>{deleted.push(key);}}
 });
 let completion;
 handlers.activate({waitUntil:promise=>{completion=promise;}});
 await completion;
 assert.deepEqual(deleted,['lwasiva-net-v3']);
});

test('le serveur refuse une clé JWT par défaut en production',()=>{
 const {spawnSync}=require('node:child_process');
 const result=spawnSync(process.execPath,['-e',"require('./src/config/env')"],{env:{...process.env,NODE_ENV:'production',JWT_SECRET:'change_this_secret_before_production'},encoding:'utf8'});
 assert.notEqual(result.status,0);
 assert.match(result.stderr,/JWT_SECRET/);
 const valid=spawnSync(process.execPath,['-e',"require('./src/config/env')"],{env:{...process.env,NODE_ENV:'production',JWT_SECRET:'test-only-key-'.repeat(4)},encoding:'utf8'});
 assert.equal(valid.status,0);
});
test('la bibliothèque e-mail corrigée produit un message sans réseau',async()=>{
 const mailer=require('nodemailer').createTransport({streamTransport:true,buffer:true});
 const result=await mailer.sendMail({from:'test@example.com',to:'recipient@example.com',subject:'Test de compatibilité',text:'Aucun envoi réel.'});
 assert.match(result.message.toString(),/recipient@example.com/);
 assert.match(result.message.toString(),/Subject:/);
});
