const {test,expect}=require('@playwright/test');
function decodeMotionPng(buffer){
 const {inflateSync}=require('node:zlib');let pos=8,width,height,channels,parts=[];
 while(pos<buffer.length){const length=buffer.readUInt32BE(pos),type=buffer.toString('ascii',pos+4,pos+8),data=buffer.subarray(pos+8,pos+8+length);pos+=12+length;
  if(type==='IHDR'){width=data.readUInt32BE(0);height=data.readUInt32BE(4);if(data[8]!==8||data[12]!==0)throw Error('Unsupported test screenshot');channels=data[9]===6?4:data[9]===2?3:0;if(!channels)throw Error('Unsupported test screenshot colour type '+data[9]);}
  else if(type==='IDAT')parts.push(data);else if(type==='IEND')break;
 }
 const raw=inflateSync(Buffer.concat(parts)),stride=width*channels,pixels=Buffer.alloc(stride*height);let cursor=0;
 function paeth(a,b,c){const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);return pa<=pb&&pa<=pc?a:pb<=pc?b:c}
 for(let y=0;y<height;y++){const filter=raw[cursor++];for(let x=0;x<stride;x++){const i=y*stride+x,a=x>=channels?pixels[i-channels]:0,b=y?pixels[i-stride]:0,c=y&&x>=channels?pixels[i-stride-channels]:0;let value=raw[cursor++];if(filter===1)value+=a;else if(filter===2)value+=b;else if(filter===3)value+=Math.floor((a+b)/2);else if(filter===4)value+=paeth(a,b,c);else if(filter!==0)throw Error('Unsupported PNG filter');pixels[i]=value&255}}
 return {width,height,channels,pixels};
}
function compareMotionFrames(first,second,stableRegion){
 const a=decodeMotionPng(first),b=decodeMotionPng(second);expect([a.width,a.height,a.channels]).toEqual([b.width,b.height,b.channels]);let changed=0,stableChanged=0,stablePixels=0;
 for(let y=0;y<a.height;y++)for(let x=0;x<a.width;x++){const p=(y*a.width+x)*a.channels;let delta=0;for(let c=0;c<3;c++)delta+=Math.abs(a.pixels[p+c]-b.pixels[p+c]);delta/=3;const stable=stableRegion(x/a.width,y/a.height);if(stable)stablePixels++;if(delta>5){changed++;if(stable)stableChanged++}}
 return {changed,stableChanged,stablePixels};
}


async function validateWaveTravel(page){
 const report=await page.locator('#heroCoastMotion').evaluate(svg=>{
   const out=[];
   for(const el of svg.querySelectorAll('.coast-mid,.coast-front,.coast-edge,.crest-move')){
     const a=el.getAnimations()[0];if(!a)throw Error('missing wave animation');a.pause();const timing=a.effect.getTiming(),duration=Number(timing.duration),delay=Number(timing.delay);const samples=[];
     for(const p of [.01,.15,.35,.55,.75,.9,.99]){a.currentTime=duration+delay+p*duration;const cs=getComputedStyle(el),m=new DOMMatrixReadOnly(cs.transform==='none'?'matrix(1,0,0,1,0,0)':cs.transform);samples.push({phase:p,x:m.e,y:m.f,opacity:Number(cs.opacity)});}
     out.push({className:el.getAttribute('class'),direction:timing.direction,iterations:timing.iterations===Infinity?'infinite':timing.iterations,duration,samples});
   }return out;
 });
 expect(report).toHaveLength(6);
 for(const row of report){expect(row.direction).toBe('normal');expect(row.iterations).toBe('infinite');expect(row.duration).toBeGreaterThanOrEqual(6000);expect(row.samples[0].opacity).toBeLessThan(.1);expect(row.samples.at(-1).opacity).toBeLessThan(.1);for(let i=1;i<row.samples.length;i++){expect(row.samples[i].x).toBeLessThan(row.samples[i-1].x);expect(row.samples[i].y).toBeGreaterThan(row.samples[i-1].y)}}
 const lights=await page.locator('#wallPhoto .light').evaluateAll(elements=>elements.map(el=>{const a=el.getAnimations()[0],t=a.effect.getTiming(),dur=Number(t.duration),delay=Number(t.delay);a.pause();const points=[];for(const p of [0,.2,.35,.4,.6,.8,1]){a.currentTime=dur+delay+p*dur;const s=getComputedStyle(el),m=new DOMMatrixReadOnly(s.transform==='none'?'matrix(1,0,0,1,0,0)':s.transform);points.push({x:m.e,y:m.f,scale:m.a,brightness:Number(s.filter.match(/brightness\(([^)]+)\)/)?.[1]||1)})}return {left:parseFloat(el.style.left||getComputedStyle(el).left),duration:dur,points}}));
 expect(lights).toHaveLength(2);for(const l of lights){expect(l.left).toBeLessThan(210);expect(l.duration).toBeGreaterThanOrEqual(4500);expect(Math.max(...l.points.map(p=>p.x))-Math.min(...l.points.map(p=>p.x))).toBeLessThan(4);expect(Math.max(...l.points.map(p=>p.y))-Math.min(...l.points.map(p=>p.y))).toBeLessThan(4);expect(Math.max(...l.points.map(p=>p.scale))-Math.min(...l.points.map(p=>p.scale))).toBeGreaterThan(.12);expect(Math.max(...l.points.map(p=>p.brightness))-Math.min(...l.points.map(p=>p.brightness))).toBeGreaterThan(1)}
 console.log('WAVE_CYCLE',JSON.stringify({report,lights}));
}

test.use({browserName:'webkit',viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
test('WebKit mobile approved local motion autoplays and visibly renders the three scenes',async({page},testInfo)=>{
 await page.route('https://**/*',r=>r.abort());
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('fun-guide/',{waitUntil:'domcontentloaded'});
 await expect(page.locator('#travelMotionToggle')).toHaveCount(0);
 await expect(page.locator('#heroCoastMotion')).toBeVisible();
 await expect(page.locator('#wallPhoto .v16-card-motion')).toBeVisible();
 await expect(page.locator('#foodCard .v16-card-motion')).toBeVisible();
 for(const [name,selector,stable] of [['coast','.cover-photo',(x,y)=>x<.22],['flame','.inspiration-card.taste',(x,y)=>x<.40],['town','.inspiration-card.culture',(x,y)=>x>.90]]){
  const card=page.locator(selector);await card.scrollIntoViewIfNeeded();await card.locator('img').evaluate(i=>i.decode());
  const a=await card.screenshot({animations:'allow'});await page.waitForTimeout(1450);const b=await card.screenshot({animations:'allow'});await page.waitForTimeout(1100);const c=await card.screenshot({animations:'allow'});
  const d1=compareMotionFrames(a,b,stable),d2=compareMotionFrames(a,c,stable),stats=d1.changed>d2.changed?d1:d2;
  console.log('WEBKIT_MOTION_PIXELS',name,stats);await testInfo.attach(name+'-A',{body:a,contentType:'image/png'});await testInfo.attach(name+'-B',{body:b,contentType:'image/png'});
  expect(stats.changed).toBeGreaterThan(name==='town'?30:name==='coast'?180:75);expect(stats.stableChanged).toBeLessThanOrEqual(Math.max(30,Math.floor(stats.stablePixels*.005)));
 }
 await validateWaveTravel(page);
 for(const id of ['seaMotion','seaGold','fireMotion']){const c=page.locator('#'+id);const frame=Number(await c.getAttribute('data-frames'));await expect.poll(async()=>Number(await c.getAttribute('data-frames'))).toBeGreaterThan(frame)}
});
test('approved local motion revives old pause automatically without changing system preference',async({page})=>{await page.route('https://**/*',r=>r.abort());await page.emulateMedia({reducedMotion:'reduce'});await page.goto('fun-guide/',{waitUntil:'domcontentloaded'});await page.evaluate(()=>localStorage.setItem('miaoshu.travel.motion.preference.v1','off'));await page.reload();await expect(page.locator('#travelMotionToggle')).toHaveCount(0);await expect(page.locator('#heroCoastMotion')).toBeVisible();await expect(page.locator('#wallPhoto .v16-card-motion')).toBeVisible();expect(await page.evaluate(()=>matchMedia('(prefers-reduced-motion:reduce)').matches)).toBe(true);});

test('cold mobile cover prioritizes original photo and starts waves without waiting on flower or sunlight initialization',async({page},testInfo)=>{
 await page.route('https://**/*',r=>r.abort());
 await page.addInitScript(()=>{
   window.__travelCold={image:0,wave:null,lily:0,sun:0};
   function check(){const x=window.__travelCold,i=document.querySelector('#heroPhoto'),w=document.querySelector('.coast-front'),l=document.querySelector('#seaMotion'),s=document.querySelector('#seaGold');if(i?.complete&&i.naturalWidth&&!x.image){x.image=performance.now();x.wave=w?getComputedStyle(w).animationPlayState:null}if(l?.dataset.frames&&!x.lily)x.lily=performance.now();if(s?.dataset.frames&&!x.sun)x.sun=performance.now();if(!x.lily||!x.sun)requestAnimationFrame(check)}
   requestAnimationFrame(check);
 });
 await page.goto('fun-guide/',{waitUntil:'domcontentloaded'});
 const photo=page.locator('#heroPhoto');await expect.poll(()=>photo.evaluate(i=>i.naturalWidth)).toBe(1672);
 await expect(photo).toHaveAttribute('fetchpriority','high');await expect(photo).toHaveAttribute('decoding','async');
 const src=await photo.getAttribute('src');await expect(page.locator('link[rel=preload][as=image][fetchpriority=high]')).toHaveAttribute('href',src);
 await expect.poll(()=>page.evaluate(()=>window.__travelCold.lily)).toBeGreaterThan(0);await expect.poll(()=>page.evaluate(()=>window.__travelCold.sun)).toBeGreaterThan(0);
 const t=await page.evaluate(()=>window.__travelCold);console.log('TRAVEL_COLD_START',JSON.stringify(t));expect(t.image).toBeGreaterThan(0);expect(t.wave).toBe('running');expect(t.lily).toBeGreaterThanOrEqual(t.image);expect(t.sun).toBeGreaterThanOrEqual(t.image);
 const card=page.locator('.cover-photo');await card.scrollIntoViewIfNeeded();const a=await card.screenshot({animations:'allow'});await page.waitForTimeout(1450);const b=await card.screenshot({animations:'allow'});await page.waitForTimeout(1100);const c=await card.screenshot({animations:'allow'});
 const aa=compareMotionFrames(a,b,(x,y)=>x<.22),bb=compareMotionFrames(a,c,(x,y)=>x<.22);const stats=aa.changed>bb.changed?aa:bb;expect(stats.changed).toBeGreaterThan(180);expect(stats.stableChanged).toBeLessThanOrEqual(Math.max(30,Math.floor(stats.stablePixels*.005)));
 for(const [name,body] of [['first',a],['second',b],['third',c]])await testInfo.attach('cold-mobile-'+name,{body,contentType:'image/png'});
});
