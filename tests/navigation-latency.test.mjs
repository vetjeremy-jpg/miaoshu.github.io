import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

// Exercise the shared lifecycle block with desktop and Home Screen environments.
const source=fs.readFileSync('assets/moonlit-v2.js','utf8');
const runtime=source.slice(source.indexOf('(()=>{'),source.indexOf('/* Moonlit footer:'));
for(const standalone of [false,true]) test(`native clicks and BFCache restoration (standalone=${standalone})`,()=>{
 const handlers={}, classes=new Set(), body={style:{opacity:'0'},dataset:{}};
 const document={body,documentElement:{dataset:{},classList:{add:x=>classes.add(x),remove:x=>classes.delete(x)}},addEventListener:(type,fn)=>{handlers[type]=fn}};
 const events={};
 vm.runInNewContext(runtime,{document,navigator:{standalone},location:{pathname:'/miaoshu.github.io/'},matchMedia:()=>({matches:false}),requestAnimationFrame:fn=>fn(),addEventListener:(type,fn)=>{events[type]=fn}});
 assert.equal(handlers.click,undefined,'shared runtime must leave native link clicks unblocked');
 events.pageshow({persisted:true});
 assert.equal(body.style.opacity,'');
 assert.equal(document.documentElement.dataset.displayMode,standalone?'standalone':'browser');
 assert.equal(classes.has('moonlit-ready'),true);
});

test('fast touch navigation does not start a competing prefetch, but deliberate hover does',()=>{
 const nav=source.slice(source.indexOf('/* Native links respond immediately'));
 const handlers={},scheduled=new Map(),sent=[];let count=0;
 const origin='https://example.test',url=origin+'/miaoshu.github.io/books/';
 const a={href:url,hasAttribute:()=>false,matches:()=>false,contains:()=>false};
 const target={closest:()=>a};
 vm.runInNewContext(nav,{
  URL,location:{origin,href:origin+'/miaoshu.github.io/',pathname:'/miaoshu.github.io/'},
  document:{addEventListener:(type,fn)=>{handlers[type]=fn}},addEventListener:()=>{},
  navigator:{serviceWorker:{controller:{postMessage:message=>sent.push(message.url)}}},
  setTimeout:fn=>{scheduled.set(++count,fn);return count},clearTimeout:id=>scheduled.delete(id)
 });
 handlers.pointerover({pointerType:'touch',target});
 handlers.focusin({target});
 handlers.pointerdown({target});
 assert.equal(scheduled.size,0);
 handlers.pointerover({pointerType:'mouse',target});
 handlers.pointerdown({target});
 assert.equal(scheduled.size,0);
 handlers.pointerover({pointerType:'mouse',target});
 assert.equal(scheduled.size,1);
 for(const run of scheduled.values())run();
 assert.deepEqual(sent,[url]);
});
