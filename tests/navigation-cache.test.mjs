import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const origin='https://example.test',page=origin+'/miaoshu.github.io/books/example/';
const flush=()=>new Promise(resolve=>setImmediate(resolve));
function worker({cached=true,shell=false,cacheBroken=false}={}){
 const handlers={},stores=new Map(),timers=new Map();let nextTimer=0,requests=0;
 const key=k=>k.url||new URL(k,origin).href;
 const store=name=>{if(!stores.has(name))stores.set(name,new Map());return stores.get(name)};
 if(cached)store('moonlit-pages-v6').set(page,new Response('cached page'));
 if(shell)store('moonlit-shell-v59').set(origin+'/miaoshu.github.io/',new Response('home shell'));
 const caches={open:async name=>({
  put:async(k,r)=>store(name).set(key(k),r),delete:async k=>store(name).delete(key(k)),match:async k=>store(name).get(key(k))?.clone(),
  keys:async()=>[...store(name).keys()].map(url=>({url}))
 }),match:async k=>{
  if(cacheBroken)throw Error('cache unavailable');
  for(const data of stores.values()){const hit=data.get(key(k));if(hit)return hit.clone()}
 }};
 let release,reject;
 const response=new Promise((resolve,fail)=>{release=resolve;reject=fail});
 vm.runInNewContext(fs.readFileSync('sw.js','utf8'),{
  URL,Request,Response,Set,Promise,location:{origin},caches,
  fetch:()=>{requests++;return response},
  setTimeout:(fn,ms)=>{const id=++nextTimer;timers.set(id,{fn,ms});return id},
  clearTimeout:id=>timers.delete(id),
  self:{location:{origin},addEventListener:(type,fn)=>handlers[type]=fn}
 });
 return {stores,timers,requests:()=>requests,release:body=>release(new Response(body)),reject,
  releaseStatus:status=>release(new Response('removed',{status})),
  start(url=page,mode='navigate',destination='document'){
   let result;const tasks=[];
   handlers.fetch({request:{url,method:'GET',mode,destination},
    respondWith:p=>result=p,waitUntil:p=>tasks.push(p)});
   return {result,finish:async()=>{for(let i=0;i<tasks.length;i++)await tasks[i]}};
  },
  deadline:async(ms=180)=>{assert.equal(timers.size,1);const timer=[...timers.values()][0];assert.equal(timer.ms,ms);timer.fn();await flush()}
 };
}

test('slow warmed navigation displays cache at deadline and refreshes in background',async()=>{
 const w=worker(),event=w.start();let displayed=false;event.result.then(()=>displayed=true);
 await flush();assert.equal(displayed,false,'fresh network receives priority before the deadline');
 await w.deadline();assert.equal(await (await event.result).text(),'cached page');
 assert.equal(w.timers.size,0);
 w.release('fresh page');await event.finish();
 assert.equal(await w.stores.get('moonlit-pages-v6').get(page).text(),'fresh page');
});
test('first visit without cache continues waiting instead of returning a blank response',async()=>{
 const w=worker({cached:false}),event=w.start();let displayed=false;event.result.then(()=>displayed=true);
 await w.deadline();assert.equal(displayed,false);
 w.release('first visit');assert.equal(await (await event.result).text(),'first visit');
 await event.finish();assert.equal(w.timers.size,0);
});
test('fast network wins and clears the deadline',async()=>{
 const w=worker(),event=w.start();w.release('latest');
 assert.equal(await (await event.result).text(),'latest');await event.finish();assert.equal(w.timers.size,0);
});
test('offline warmed navigation returns cache immediately',async()=>{
 const w=worker(),event=w.start();w.reject(Error('offline'));
 assert.equal(await (await event.result).text(),'cached page');await event.finish();assert.equal(w.timers.size,0);
});
test('homepage index alias can use the installed shell during a stall',async()=>{
 const w=worker({cached:false,shell:true}),event=w.start(origin+'/miaoshu.github.io/index.html');
 await w.deadline(2500);assert.equal(await (await event.result).text(),'home shell');
 w.release('new home');await event.finish();
});
test('Moonlit root and query launch wait for fresh network, not the old 180ms shell',async()=>{
 for(const suffix of ['', '?v=galaxy17', 'index.html?v=galaxy17']){
  const w=worker({cached:false,shell:true}),event=w.start(origin+'/miaoshu.github.io/'+suffix);
  let displayed=false;event.result.then(()=>displayed=true);
  await flush();assert.equal(displayed,false);
  assert.equal([...w.timers.values()][0].ms,2500,'home-specific upper bound');
  w.release('new V17 home');assert.equal(await(await event.result).text(),'new V17 home');
  await event.finish();assert.equal(w.timers.size,0);
 }
});
test('Moonlit homepage offline remains immediate and uses its installed shell',async()=>{
 const w=worker({cached:false,shell:true}),event=w.start(origin+'/miaoshu.github.io/?v=galaxy17');
 w.reject(Error('offline'));
 assert.equal(await(await event.result).text(),'home shell');await event.finish();assert.equal(w.timers.size,0);
});
test('fast HTTP failure is not masked by old cached content',async()=>{
 const w=worker(),event=w.start();w.releaseStatus(404);
 assert.equal((await event.result).status,404);await event.finish();
 assert.equal(await w.stores.get('moonlit-pages-v6').get(page).text(),'cached page');
});
test('cache read failure cannot interrupt a slow successful network response',async()=>{
 const w=worker({cacheBroken:true}),event=w.start();await w.deadline();
 w.release('network content');assert.equal(await (await event.result).text(),'network content');await event.finish();
});
test('worker leaves navigations outside the site scope untouched',()=>{
 const w=worker();assert.equal(w.start(origin+'/other/').result,undefined);assert.equal(w.requests(),0);
});

test('legacy novel reader script requests the current immersive cache generation, not the previously warmed script',async()=>{
 const w=worker({cached:false});
 const old=origin+'/miaoshu.github.io/books/reader.js?v=reader-immersive-20261222';
 const latest=origin+'/miaoshu.github.io/books/reader.js?v=reader-immersive-20261224-v3';
 w.stores.set('moonlit-runtime-v1',new Map([[old,new Response('old reader')]]));
 const event=w.start(origin+'/miaoshu.github.io/books/reader.js?v=reader-controls-20261221','cors','script');
 await flush();assert.equal(w.requests(),1,'old warmed runtime must not short-circuit the fresh reader');
 w.release('new reader');assert.equal(await(await event.result).text(),'new reader');await event.finish();
 assert.equal(await w.stores.get('moonlit-runtime-v1').get(latest).text(),'new reader');
 assert.equal(await w.stores.get('moonlit-runtime-v1').get(old).text(),'old reader','preserve the previous offline fallback');
});

test('legacy reader stylesheet requests current immersive style even when old style is warmed',async()=>{
 const w=worker({cached:false});
 const old=origin+'/miaoshu.github.io/assets/moonlit-refinement-reader.css?v=reader-controls-20261221';
 const latest=origin+'/miaoshu.github.io/assets/moonlit-refinement-reader.css?v=reader-immersive-20261224-v3';
 const shellCache=fs.readFileSync('sw.js','utf8').match(/^const CACHE='([^']+)'/m)?.[1];
 assert.ok(shellCache,'current versioned service-worker cache is declared');
 w.stores.set(shellCache,new Map([[old,new Response('old style')]]));
 const event=w.start(old,'cors','style');await flush();assert.equal(w.requests(),1);
 w.release('new style');assert.equal(await(await event.result).text(),'new style');await event.finish();
 assert.equal(await w.stores.get(shellCache).get(latest).text(),'new style');
 assert.equal(await w.stores.get(shellCache).get(old).text(),'old style','preserve previous offline fallback');
});

test('a warmed search still loads the current chapter index and chapter-number matcher',async()=>{
 for(const [asset,oldVersion] of [['index-data.js','20261224-human-captions'],['search.js','20261212-result-append1']]){
  const w=worker({cached:false}),old=origin+'/miaoshu.github.io/search/'+asset+'?v='+oldVersion,latest=origin+'/miaoshu.github.io/search/'+asset+'?v=20261224-fusheng-revision1';
  w.stores.set('moonlit-runtime-v1',new Map([[old,new Response('old search')]]));
  const event=w.start(old,'cors','script');await flush();assert.equal(w.requests(),1);
  w.release('new search');assert.equal(await(await event.result).text(),'new search');await event.finish();
  assert.equal(await w.stores.get('moonlit-runtime-v1').get(latest).text(),'new search');
 }
});
