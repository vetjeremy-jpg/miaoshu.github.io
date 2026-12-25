const { test, expect } = require('@playwright/test');
const {readFileSync}=require('node:fs');
const {resolve}=require('node:path');
const {createHash}=require('node:crypto');

const VIEWPORTS=[320,375,390,430];
// Owner-approved native lossless exception: the original mobile sky cap of 60KiB
// remains the baseline allotment; only the verified galaxy's payload premium is
// removed from aggregate budgets. All other image/interaction gates stay fixed.
const GALAXY_BASELINE_KB=60;
const GALAXY_NATIVE_KB=650;
const GALAXY_NATIVE='moonlit-galaxy-1224-cloud-depth-lossless.webp';

test('native galaxy is the exact reviewed 2172x724 lossless WebP',()=>{
  const data=readFileSync(resolve(__dirname,'../assets/optimized',GALAXY_NATIVE));
  expect(data.length).toBe(660192);
  expect(createHash('sha256').update(data).digest('hex')).toBe('f3c72d05a8e342a2e7a74d630cce659ac73e98b7b0b339404193c5bd41077d61');
  expect(data.toString('ascii',12,16)).toBe('VP8L');
  expect(data[20]).toBe(0x2f);
  const bits=data.readUInt32LE(21);
  expect([(bits&0x3fff)+1,((bits>>>14)&0x3fff)+1]).toEqual([2172,724]);
});
const BUDGET={
  requests:28,
  transferKB:850,
  imageKB:420,
  largestImageKB:275,
  lcpMs:2500,
  cls:0.40,
  interactionMs:200
};

test.describe('homepage performance regression contract',()=>{
  for(const width of VIEWPORTS){
    test(width+'px stays inside the mobile performance budget',async({page})=>{
      await page.setViewportSize({width,height:932});

      await page.addInitScript(()=>{
        window.__moonlitPerf={lcp:0,cls:0,longTasks:[]};
        try{new PerformanceObserver(list=>{for(const e of list.getEntries())window.__moonlitPerf.longTasks.push({start:Math.round(e.startTime),duration:Math.round(e.duration)})}).observe({type:'longtask',buffered:true})}catch{}
        new PerformanceObserver(list=>{
          const entries=list.getEntries();
          if(entries.length) window.__moonlitPerf.lcp=entries[entries.length-1].startTime;
        }).observe({type:'largest-contentful-paint',buffered:true});
        new PerformanceObserver(list=>{
          for(const e of list.getEntries()) if(!e.hadRecentInput) window.__moonlitPerf.cls+=e.value;
        }).observe({type:'layout-shift',buffered:true});
      });

      await page.goto('./',{waitUntil:'load'});
      await page.waitForTimeout(600);

      const metrics=await page.evaluate(()=>{
        const resources=performance.getEntriesByType('resource');
        const local=resources.filter(r=>r.name.startsWith(location.origin));
        const bytes=r=>r.transferSize||r.encodedBodySize||0;
        const images=local.filter(r=>r.initiatorType==='img'||r.name.includes('/moonlit-galaxy-1224-')||r.name.endsWith('/moonlit-lower-stars-photographic.webp'));
        const imageEls=[...document.images].map(img=>({
          src:img.currentSrc||img.src,
          naturalWidth:img.naturalWidth,
          naturalHeight:img.naturalHeight,
          renderedWidth:img.getBoundingClientRect().width,
          renderedHeight:img.getBoundingClientRect().height,
          loading:img.loading
        }));
        return {
          requests:local.length,
          sky:local.filter(r=>r.name.includes('/moonlit-galaxy-1224-')).map(r=>({name:r.name,kb:bytes(r)/1024})),
          photoStars:local.filter(r=>r.name.endsWith('/moonlit-lower-stars-photographic.webp')).map(r=>bytes(r)/1024),
          galleryCatalogRequests:local.filter(r=>r.name.endsWith('/data/gallery-albums.json')).length,
          transferKB:local.reduce((n,r)=>n+bytes(r),0)/1024,
          imageKB:images.reduce((n,r)=>n+bytes(r),0)/1024,
          largestImageKB:Math.max(0,...images.filter(r=>!r.name.endsWith('/moonlit-galaxy-1224-cloud-depth-lossless.webp')).map(r=>bytes(r)/1024)),
          lcp:window.__moonlitPerf.lcp,
          cls:window.__moonlitPerf.cls,
          images:imageEls
        };
      });

      expect(metrics.galleryCatalogRequests).toBe(0);
      expect(metrics.sky).toHaveLength(1);
      expect(metrics.sky[0].name).toContain(GALAXY_NATIVE);
      expect(metrics.sky[0].kb).toBeLessThanOrEqual(GALAXY_NATIVE_KB);
      const nativeGalaxyPremiumKB=Math.max(0,metrics.sky[0].kb-GALAXY_BASELINE_KB);
      expect(metrics.photoStars).toHaveLength(1);
      expect(metrics.photoStars[0]).toBeLessThan(20);
      expect(metrics.requests,width+'px request count').toBeLessThanOrEqual(BUDGET.requests);
      expect(metrics.transferKB-nativeGalaxyPremiumKB,width+'px transferred KB excluding only approved native galaxy premium').toBeLessThanOrEqual(BUDGET.transferKB);
      expect(metrics.imageKB-nativeGalaxyPremiumKB,width+'px image KB excluding only approved native galaxy premium').toBeLessThanOrEqual(BUDGET.imageKB);
      expect(metrics.largestImageKB,width+'px largest non-galaxy image KB').toBeLessThanOrEqual(BUDGET.largestImageKB);
      expect(metrics.lcp,width+'px LCP').toBeGreaterThan(0);
      expect(metrics.lcp,width+'px LCP').toBeLessThanOrEqual(BUDGET.lcpMs);
      expect(metrics.cls,width+'px CLS').toBeLessThanOrEqual(BUDGET.cls);

      const oversized=metrics.images.filter(img=>img.renderedWidth>0&&img.naturalWidth>Math.max(1200,img.renderedWidth*4));
      expect(oversized,width+'px oversized decoded images').toEqual([]);

      const hero=page.locator('.hero-primary');
      const t0=await page.evaluate(()=>performance.now());
      await hero.click();
      await page.waitForFunction(start=>location.hash==='#tonight'&&performance.now()-start<1000,t0);
      const heroDelay=await page.evaluate(start=>performance.now()-start,t0);
      console.log('[HOME PERF BASELINE]',JSON.stringify(await page.evaluate(({width,t0,heroDelay})=>({width,t0,heroDelay,canvas:[document.querySelector('#moonMotion')?.width,document.querySelector('#moonMotion')?.height],heroHeight:document.querySelector('.hero')?.clientHeight,canvasRunning:document.querySelector('.hero')?.dataset.canvasRunning,longTasks:window.__moonlitPerf.longTasks.filter(e=>e.start+e.duration>t0-1000)}),{width,t0,heroDelay})));
      expect(heroDelay,width+'px hero interaction delay').toBeLessThanOrEqual(BUDGET.interactionMs);

      await page.locator('#book').scrollIntoViewIfNeeded();
      const toggle=page.locator('#show-all-novels');
      await expect(toggle).toBeVisible();
      await toggle.scrollIntoViewIfNeeded();
      const before=await toggle.getAttribute('aria-expanded');
      const t1=await page.evaluate(()=>performance.now());
      await toggle.click();
      await expect(toggle).not.toHaveAttribute('aria-expanded',before);
      const toggleDelay=await page.evaluate(start=>performance.now()-start,t1);
      console.log('[SHELF PERF BASELINE]',JSON.stringify(await page.evaluate(({width,t1,toggleDelay})=>({width,t1,toggleDelay,canvasRunning:document.querySelector('.hero')?.dataset.canvasRunning,skyVisible:document.querySelector('.hero')?.dataset.skyVisible,longTasks:window.__moonlitPerf.longTasks.filter(e=>e.start+e.duration>t1-1000)}),{width,t1,toggleDelay})));
      expect(toggleDelay,width+'px shelf interaction delay').toBeLessThanOrEqual(BUDGET.interactionMs);
    });
  }
});
