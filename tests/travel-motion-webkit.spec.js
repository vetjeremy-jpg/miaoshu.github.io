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
 await page.locator('.cover-photo').scrollIntoViewIfNeeded();
 await expect.poll(()=>page.locator('.cover-photo').getAttribute('data-native-sea'),{timeout:15000}).toMatch(/playing|fallback/);
 const report=await page.evaluate(async()=>{const p=document.querySelector('.cover-photo'),v=document.querySelector('#seaNativeV27'),before=v.currentTime;await new Promise(r=>setTimeout(r,1100));const im=new Image();im.src='sea-video-mask-v31.webp';await im.decode();const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d');g.drawImage(im,0,0);return {state:p.dataset.nativeSea,before,after:v.currentTime,loop:v.loop,rocks:[[150,213],[290,70],[433,43],[55,160]].map(([x,y])=>g.getImageData(x,y,1,1).data[3]),water:g.getImageData(400,150,1,1).data[3]}});
 if(report.state==='playing'){expect(report.loop).toBe(true);expect(report.after-report.before).toBeGreaterThan(.5);}else await expect(page.locator('#heroPhoto')).toBeVisible();
 expect(report.rocks).toEqual([0,0,0,0]);expect(report.water).toBeGreaterThan(220);
 const lights=await page.locator('#wallPhoto .light').evaluateAll(elements=>elements.map(el=>{const a=el.getAnimations()[0],t=a.effect.getTiming(),dur=Number(t.duration),delay=Number(t.delay);a.pause();const points=[];for(const p of [0,.2,.35,.4,.6,.8,1]){a.currentTime=dur+delay+p*dur;const s=getComputedStyle(el),m=new DOMMatrixReadOnly(s.transform==='none'?'matrix(1,0,0,1,0,0)':s.transform);points.push({x:m.e,y:m.f,scale:m.a,brightness:Number(s.filter.match(/brightness\(([^)]+)\)/)?.[1]||1)})}return {left:parseFloat(el.style.left||getComputedStyle(el).left),duration:dur,points}}));
 expect(lights).toHaveLength(2);for(const l of lights){expect(l.left).toBeLessThan(210);expect(l.duration).toBeGreaterThanOrEqual(4500);expect(Math.max(...l.points.map(p=>p.x))-Math.min(...l.points.map(p=>p.x))).toBeLessThan(4);expect(Math.max(...l.points.map(p=>p.y))-Math.min(...l.points.map(p=>p.y))).toBeLessThan(4);expect(Math.max(...l.points.map(p=>p.scale))-Math.min(...l.points.map(p=>p.scale))).toBeGreaterThan(.12);expect(Math.max(...l.points.map(p=>p.brightness))-Math.min(...l.points.map(p=>p.brightness))).toBeGreaterThan(1)}
 console.log('WAVE_CYCLE',JSON.stringify({report,lights}));
}

test.use({browserName:'webkit',viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
test('WebKit mobile approved local motion autoplays and visibly renders the three scenes',async({page},testInfo)=>{
 await page.route('https://**/*',r=>r.abort());
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.goto('fun-guide/',{waitUntil:'domcontentloaded'});
 await expect(page.locator('#travelMotionToggle')).toHaveCount(0);
 await expect(page.locator('#heroCoastMotion')).toBeVisible();
 await expect(page.locator('#wallPhoto .v16-card-motion')).toBeVisible();
 await expect(page.locator('#foodCard .v16-card-motion')).toBeVisible();
 for(const [name,selector,stable] of [['coast','.cover-photo',null],['flame','.inspiration-card.taste',(x,y)=>x<.40],['town','.inspiration-card.culture',(x,y)=>x>.90]]){
  const card=page.locator(selector);await card.scrollIntoViewIfNeeded();await card.locator('img').evaluate(i=>i.decode());if(name==='coast'){await expect.poll(()=>page.locator('.cover-photo').getAttribute('data-native-sea'),{timeout:15000}).toMatch(/playing|fallback/);await expect.poll(()=>page.locator('#seaMotion').getAttribute('data-lily-engine'),{timeout:10000}).toBe('separate-silhouettes');}
  const a=await card.screenshot({animations:'allow'});await page.waitForTimeout(1450);const b=await card.screenshot({animations:'allow'});await page.waitForTimeout(1100);const c=await card.screenshot({animations:'allow'});
  let check=stable;if(name==='coast'){const r=await page.evaluate(()=>{const p=document.querySelector('.cover-photo').getBoundingClientRect(),s=document.querySelector('.coast-v32-stage').getBoundingClientRect();return {px:p.x,py:p.y,pw:p.width,ph:p.height,sx:s.x,sy:s.y,sw:s.width,sh:s.height}});check=(x,y)=>{const X=(r.px+x*r.pw-r.sx)*1672/r.sw,Y=(r.py+y*r.ph-r.sy)*941/r.sh;return (X>60&&X<1050&&Y>25&&Y<145)||([[650,677,12],[790,534,7],[933,507,6]].some(([a,b,d])=>Math.abs(X-a)<d&&Math.abs(Y-b)<d));}}
  const d1=compareMotionFrames(a,b,check),d2=compareMotionFrames(a,c,check),stats=d1.changed>d2.changed?d1:d2;expect(stats.stablePixels).toBeGreaterThan(100);
  console.log('WEBKIT_MOTION_PIXELS',name,stats);await testInfo.attach(name+'-A',{body:a,contentType:'image/png'});await testInfo.attach(name+'-B',{body:b,contentType:'image/png'});
  expect(stats.changed).toBeGreaterThan(name==='town'?30:name==='coast'?180:75);expect(stats.stableChanged).toBeLessThanOrEqual(Math.max(30,Math.floor(stats.stablePixels*.005)));
 }
 await validateWaveTravel(page);
 for(const id of ['seaMotion','seaGold','fireMotion']){const c=page.locator('#'+id);const frame=Number(await c.getAttribute('data-frames'));await expect.poll(async()=>Number(await c.getAttribute('data-frames'))).toBeGreaterThan(frame)}
});
test('coastal scene honors reduced-motion setting and keeps the still photo visible',async({page})=>{await page.route('https://**/*',r=>r.abort());await page.emulateMedia({reducedMotion:'reduce'});await page.goto('fun-guide/',{waitUntil:'domcontentloaded'});await page.evaluate(()=>localStorage.setItem('miaoshu.travel.motion.preference.v1','off'));await page.reload();await expect(page.locator('#travelMotionToggle')).toHaveCount(0);await expect(page.locator('.coast-v32-stage')).toBeHidden();await expect(page.locator('#heroPhoto')).toBeVisible();await expect(page.locator('#wallPhoto .v16-card-motion')).toBeVisible();expect(await page.evaluate(()=>matchMedia('(prefers-reduced-motion:reduce)').matches)).toBe(true);});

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
 await page.locator('.cover-photo').scrollIntoViewIfNeeded();await expect.poll(()=>page.evaluate(()=>window.__travelCold.lily),{timeout:12000}).toBeGreaterThan(0);await expect.poll(()=>page.evaluate(()=>window.__travelCold.sun)).toBeGreaterThan(0);
 const t=await page.evaluate(()=>window.__travelCold);console.log('TRAVEL_COLD_START',JSON.stringify(t));expect(t.image).toBeGreaterThan(0);await expect.poll(()=>page.locator('.cover-photo').getAttribute('data-native-sea'),{timeout:15000}).toMatch(/playing|fallback/);expect(t.lily).toBeGreaterThanOrEqual(t.image);expect(t.sun).toBeGreaterThanOrEqual(t.image);
 const card=page.locator('.cover-photo');await card.scrollIntoViewIfNeeded();const a=await card.screenshot({animations:'allow'});await page.waitForTimeout(1450);const b=await card.screenshot({animations:'allow'});await page.waitForTimeout(1100);const c=await card.screenshot({animations:'allow'});
 const geo=await page.evaluate(()=>{const p=document.querySelector('.cover-photo').getBoundingClientRect(),s=document.querySelector('.coast-v32-stage').getBoundingClientRect();return {px:p.x,py:p.y,pw:p.width,ph:p.height,sx:s.x,sy:s.y,sw:s.width,sh:s.height}});const stable=(x,y)=>{const X=(geo.px+x*geo.pw-geo.sx)*1672/geo.sw,Y=(geo.py+y*geo.ph-geo.sy)*941/geo.sh;return X>60&&X<1050&&Y>25&&Y<145};const aa=compareMotionFrames(a,b,stable),bb=compareMotionFrames(a,c,stable);const stats=aa.changed>bb.changed?aa:bb;expect(stats.changed).toBeGreaterThan(180);expect(stats.stableChanged).toBeLessThanOrEqual(Math.max(30,Math.floor(stats.stablePixels*.005)));
 for(const [name,body] of [['first',a],['second',b],['third',c]])await testInfo.attach('cold-mobile-'+name,{body,contentType:'image/png'});
});

test('iPhone uses native compact MP4 and starts independent layers even when autoplay is blocked',async({page})=>{
 await page.route('https://**/*',r=>r.abort());
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.addInitScript(()=>{
  Object.defineProperty(navigator,'userAgent',{configurable:true,get:()=> 'Mozilla/5.0 (iPhone; CPU iPhone OS 27_2 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1'});
  const play=HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play=function(){return this.id==='seaNativeV27'?Promise.reject(new DOMException('Simulated iPhone autoplay denial','NotAllowedError')):play.call(this)};
 });
 await page.goto('fun-guide/',{waitUntil:'domcontentloaded'});
 const cover=page.locator('.cover-photo');
 await cover.scrollIntoViewIfNeeded();
 await expect(cover).toHaveAttribute('data-native-sea-engine','native-mobile');
 // The native source must be selected, not a JS MediaSource object URL.
 await expect(page.locator('#seaNativeV27')).toHaveAttribute('src',/sea-native-mobile-v32\.mp4/);
 for (const id of ['seaMotion','seaGold','treeV26']){
  const layer=page.locator('#'+id);
  await expect.poll(async()=>Number(await layer.getAttribute('data-frames')||0),{timeout:10000}).toBeGreaterThan(0);
  const before=Number(await layer.getAttribute('data-frames'));await expect.poll(async()=>Number(await layer.getAttribute('data-frames'))).toBeGreaterThan(before);
 }
 await expect.poll(()=>cover.getAttribute('data-native-sea'),{timeout:12000}).toMatch(/playing|fallback/);
 await expect(page.locator('#heroPhoto')).toBeVisible();
});

test('explicit visitor choice can enable coastal motion while device requests reduced motion',async({page})=>{
 await page.route('https://**/*',r=>r.abort());
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('fun-guide/?motion=on',{waitUntil:'domcontentloaded'});
 await page.locator('.cover-photo').scrollIntoViewIfNeeded();
 await expect(page.locator('html')).toHaveAttribute('data-coast-motion','on');
 await expect(page.locator('.coast-v32-stage')).toBeVisible();
 await expect.poll(async()=>Number(await page.locator('#seaMotion').getAttribute('data-frames')||0),{timeout:10000}).toBeGreaterThan(0);
 await page.goto('fun-guide/?motion=off',{waitUntil:'domcontentloaded'});
 await expect(page.locator('.coast-v32-stage')).toBeHidden();
});
