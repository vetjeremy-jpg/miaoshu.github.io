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
 const lights=await page.locator('.town-glimmer').evaluate(svg=>[...svg.querySelectorAll('.town-light')].map(el=>{const a=el.getAnimations()[0],t=a.effect.getTiming(),dur=Number(t.duration),delay=Number(t.delay);a.pause();const points=[];for(const p of [0,.2,.4,.6,.8,1]){a.currentTime=dur+delay+p*dur;const s=getComputedStyle(el),m=new DOMMatrixReadOnly(s.transform==='none'?'matrix(1,0,0,1,0,0)':s.transform);points.push({x:m.e,y:m.f,opacity:Number(s.opacity)})}return {cx:Number(el.getAttribute('cx')),cy:Number(el.getAttribute('cy')),duration:dur,points}}));
 expect(lights).toHaveLength(2);for(const l of lights){expect(l.cx).toBeLessThan(210);expect(l.cy).toBeLessThan(235);expect(l.duration).toBeGreaterThan(7000);expect(Math.max(...l.points.map(p=>p.x))-Math.min(...l.points.map(p=>p.x))).toBeLessThan(3);expect(Math.max(...l.points.map(p=>p.y))-Math.min(...l.points.map(p=>p.y))).toBeLessThan(2);expect(Math.max(...l.points.map(p=>p.opacity))-Math.min(...l.points.map(p=>p.opacity))).toBeGreaterThan(.2)}
 console.log('WAVE_CYCLE',JSON.stringify({report,lights}));
}

test.use({browserName:'webkit',viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
test('WebKit mobile travel motion is local, visible and voluntarily enabled on reduced motion',async({page},testInfo)=>{
 await page.route('https://**/*',r=>r.abort());
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('fun-guide/',{waitUntil:'domcontentloaded'});
 const toggle=page.locator('#travelMotionToggle');
 await expect(toggle).toHaveText('開啟動態效果');
 await expect(page.locator('#heroCoastMotion')).toBeHidden();
 await expect(page.locator('.inspiration-card.taste svg')).toBeHidden();
 await expect(page.locator('.inspiration-card.culture svg')).toBeHidden();
 await toggle.click();await expect(toggle).toHaveText('暫停動態效果');
 await expect(page.locator('#heroCoastMotion')).toBeVisible();
 await expect(page.locator('.inspiration-card.taste svg')).toBeVisible();
 await expect(page.locator('.inspiration-card.culture svg')).toBeVisible();
 for(const [name,selector,stable] of [['coast','.cover-photo',(x,y)=>y<.35||x<.1||y>.94],['flame','.inspiration-card.taste',(x,y)=>x<.48],['town','.inspiration-card.culture',(x,y)=>x>.9]]){
  const card=page.locator(selector);await card.scrollIntoViewIfNeeded();await card.locator('img').evaluate(i=>i.decode());
  async function frame(ms){await card.evaluate((n,time)=>{for(const a of n.getAnimations({subtree:true})){a.pause();a.currentTime=time}},ms);return await card.screenshot({animations:'allow'})}
  const a=await frame(200),b=await frame(1550),stats=compareMotionFrames(a,b,stable);
  console.log('WEBKIT_MOTION_PIXELS',name,stats);await testInfo.attach(name+'-A',{body:a,contentType:'image/png'});await testInfo.attach(name+'-B',{body:b,contentType:'image/png'});
  expect(stats.changed).toBeGreaterThan(name==='town'?350:name==='coast'?2200:850);expect(stats.stableChanged).toBeLessThanOrEqual(Math.max(12,Math.floor(stats.stablePixels*.002)));
 }
 await validateWaveTravel(page);
 await toggle.click();await expect(toggle).toHaveText('開啟動態效果');await expect(page.locator('#heroCoastMotion')).toBeHidden();
 await page.reload();await expect(toggle).toHaveText('開啟動態效果');
 await page.emulateMedia({reducedMotion:'no-preference'});await expect(toggle).toHaveText('開啟動態效果');
 await toggle.click();await expect(page.locator('#heroCoastMotion')).toBeVisible();
});

test('explicit site motion link revives old off choice and persists without changing system preference',async({page})=>{await page.route('https://**/*',r=>r.abort());await page.emulateMedia({reducedMotion:'reduce'});await page.goto('fun-guide/',{waitUntil:'domcontentloaded'});await page.evaluate(()=>localStorage.setItem('miaoshu.travel.motion.preference.v1','off'));await page.goto('fun-guide/?motion=on',{waitUntil:'domcontentloaded'});await expect(page.locator('#travelMotionToggle')).toHaveText('暫停動態效果');await expect(page.locator('#heroCoastMotion')).toBeVisible();await expect(page.locator('.town-glimmer')).toBeVisible();expect(await page.evaluate(()=>({selected:localStorage.getItem('miaoshu.travel.motion.preference.v1'),system:matchMedia('(prefers-reduced-motion:reduce)').matches}))).toEqual({selected:'on',system:true});await page.goto('fun-guide/',{waitUntil:'domcontentloaded'});await expect(page.locator('#travelMotionToggle')).toHaveText('暫停動態效果');await expect(page.locator('#heroCoastMotion')).toBeVisible();await page.locator('#travelMotionToggle').click();await page.reload();await expect(page.locator('#heroCoastMotion')).toBeHidden();});
