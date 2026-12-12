'use strict';
const assert=require('node:assert/strict');const vm=require('node:vm');const fs=require('node:fs');const path=require('node:path');const dir=path.join(__dirname,'..');
(async()=>{
 const scope='https://example.test/pilltrack/'; const handlers={}; const stores=new Map([['pilltrack:/pilltrack/:v1.7.0',new Map()],['unrelated',new Map()]]);let skipped=false,claimed=false,fetches=[];
 const responseFor=url=>new Response(new URL(url).pathname.endsWith('/index.html')?fs.readFileSync(path.join(dir,'index.html'),'utf8'):'asset:'+url);
 const caches={open:async name=>{if(!stores.has(name))stores.set(name,new Map());const store=stores.get(name);return {addAll:async reqs=>{for(const req of reqs){assert.equal(req.cache,'reload');store.set(req.url,responseFor(req.url));}},match:async req=>store.get(typeof req==='string'?req:req.url)?.clone()};},keys:async()=>[...stores.keys()],delete:async name=>stores.delete(name)};
 const self={registration:{scope},clients:{claim:async()=>{claimed=true;}},skipWaiting:async()=>{skipped=true;},addEventListener:(name,handler)=>handlers[name]=handler};
 vm.runInNewContext(fs.readFileSync(path.join(dir,'service-worker.js'),'utf8'),{self,caches,Request,Response,URL,fetch:async(req,options)=>{fetches.push([req.url,options]);return new Response('network');}});
 async function lifecycle(name){let work;handlers[name]({waitUntil:p=>work=p});await work;}
 await lifecycle('install');assert(skipped);assert(stores.has('pilltrack:/pilltrack/:v1.8.0'));
 await lifecycle('activate');assert(claimed);assert(!stores.has('pilltrack:/pilltrack/:v1.7.0'));assert(stores.has('unrelated'));
 let version;handlers.message({data:{type:'PILLTRACK_VERSION'},ports:[{postMessage:v=>version=v}]});assert.equal(version,'1.8.0');
 async function request(url,mode){let result;handlers.fetch({request:{url,method:'GET',mode},respondWith:p=>result=p});return await result;}
 let r=await request(scope,'navigate');assert((await r.text()).includes('name="pilltrack-version" content="1.8.0"'));
 r=await request(scope+'app.js?v=1.8.0','same-origin');assert((await r.text()).startsWith('asset:'));assert.equal(fetches.length,0);
 r=await request(scope+'update.html','navigate');assert.equal(await r.text(),'network');assert.equal(fetches[0][1].cache,'no-store');
 assert.equal(fs.readFileSync(path.join(dir,'core.js'),'utf8').length>0,true);
 console.log('PASS: mocked service-worker install, activation, scoped cache cleanup, version handshake, cached navigation, versioned assets and online recovery.');
})().catch(e=>{console.error(e);process.exitCode=1});
