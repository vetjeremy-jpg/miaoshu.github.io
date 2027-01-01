// Taipei City government's Open Data API. Static station index is partitioned by location.
const indexBase=new URL('./bus-taipei/',import.meta.url);
const endpoint='https://tcgbusfs.blob.core.windows.net/blobbus/GetEstimateTime.gz';
const src='https://data.taipei/dataset/detail?id=f11a5af0-7b37-48ef-98cc-f6f102ed43c6';
const version='20261226';
const timeMs=s=>Date.parse(String(s||'').replaceAll('/','-').replace(' ','T')+'+08:00');
const valid=x=>typeof x==='number'&&Number.isFinite(x);
const low=(a,b)=>Math.hypot((a[4]-b.lat)*111195,(a[5]-b.lon)*111195*Math.cos(b.lat*Math.PI/180));
let manifestP;
async function localJson(path){const res=await fetch(new URL(path+'?v='+version,indexBase));if(!res.ok)throw Error('站牌資料讀取失敗');return res.json()}
async function nearby(r){
 const m=await (manifestP??=localJson('manifest.json').catch(e=>{manifestP=null;throw e}));
 // Use only neighboring 2.2-km cells intersecting a 500-m circle.
 const keys=[];
 for(let y=Math.floor((r.lat-.005)*50);y<=Math.floor((r.lat+.005)*50);y++)for(let x=Math.floor((r.lon-.006)*50);x<=Math.floor((r.lon+.006)*50);x++){const k=y+'-'+x;if(m.tiles.includes(k))keys.push(k)}
 const points=(await Promise.all(keys.map(k=>localJson(k+'.json')))).flat().map(s=>({s,d:low(s,r)})).filter(v=>v.d<=500).sort((a,b)=>a.d-b.d);
 const picked=new Set();
 for(const v of points){if(picked.size<3)picked.add(v.s[2]);else break}
 return points.filter(v=>picked.has(v.s[2]));
}
let inFlight=null,last=null;
async function arrivals(){
 if(last&&Date.now()-last.at<15000)return last.data;
 if(inFlight)return inFlight;
 inFlight=(async()=>{
  if(!('DecompressionStream' in window))throw Error('瀏覽器不支援');
  const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),12000);
  try{
   const res=await fetch(endpoint,{credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',signal:ctl.signal});
   if(!res.ok||!res.body)throw Error('即時資料暫停');
   const j=await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).json();
   const t=timeMs(j.EssentialInfo?.UpdateTime),age=Date.now()-t;
   if(!Number.isFinite(t)||age>180000||age< -60000||!Array.isArray(j.BusInfo))throw Error('資料已過期');
   // Compact map, no source recordings or GPS positions are retained.
   const rows=new Map();for(const v of j.BusInfo){const secs=Number(v.EstimateTime);if(Number.isFinite(secs))rows.set(v.RouteID+':'+v.StopID,secs)}
   const data={time:j.EssentialInfo.UpdateTime,rows};last={at:Date.now(),data};return data;
  }finally{clearTimeout(timer)}
 })();
 try{return await inFlight}finally{inFlight=null}
}
export function addPlaceBus(container,r){
 if(r.countyCode!=='taipei'||!valid(r.lat)||!valid(r.lon)||r.lat<24.9||r.lat>25.3||container.querySelector('.place-bus'))return;
 const wrap=document.createElement('details');wrap.className='place-bus';wrap.style.cssText='margin:10px 0;padding:10px 14px;border:1px solid #e1d8c9;border-radius:10px;background:#faf6ee;color:#3d3a33';
 const sum=document.createElement('summary');sum.textContent='附近公車・即時到站（臺北市）';sum.style.cssText='font-weight:600;cursor:pointer;min-height:30px';
 const body=document.createElement('div');body.setAttribute('aria-live','polite');let loaded=false;
 async function refresh(){
  body.replaceChildren();
  const p=document.createElement('p');p.style.cssText='margin:7px 0';p.textContent='查詢附近站牌…';body.append(p);
  try{
   const candidates=await nearby(r);if(!wrap.open)return;
   if(!candidates.length){p.textContent='500公尺內未找到臺北市公車站位。';return}
   const e=await arrivals();if(!wrap.isConnected||!wrap.open)return;
   const found=candidates.map(v=>({...v,sec:e.rows.get(v.s[1]+':'+v.s[0])})).filter(v=>valid(v.sec)&&v.sec>=0).sort((a,b)=>a.sec-b.sec||a.d-b.d);
   if(!found.length){p.textContent='附近站牌目前沒有可用到站時間。';}
   else {
    p.textContent='';
    const list=document.createElement('ul');list.style.cssText='padding-left:0;list-style:none;margin:6px 0';
    for(const {s,d,sec} of found.slice(0,6)){
     const li=document.createElement('li');li.style.cssText='margin:6px 0;padding:5px 0;border-bottom:1px solid #e6ddd0;font-size:14px;line-height:1.5';
     const title=document.createElement('strong');title.textContent=s[6]+' 往 '+s[7]+'｜'+(sec<60?'即將到站':Math.ceil(sec/60)+' 分鐘');
     const detail=document.createElement('small');detail.style.cssText='display:block;color:#61594d';detail.textContent=s[3]+' · 直線約 '+Math.round(d/10)*10+' 公尺';li.append(title,detail);list.append(li);
    }
    p.replaceWith(list)
   }
   const foot=document.createElement('small');foot.style.cssText='display:block;margin-top:5px;color:#61594d';foot.append('更新 '+e.time.slice(11,16)+' · ');
   const a=document.createElement('a');a.href=src;a.target='_blank';a.rel='noopener noreferrer';a.textContent='臺北市公運處';foot.append(a,' · 預估，非實際步行距離');
   const b=document.createElement('button');b.type='button';b.textContent='更新到站';b.style.cssText='margin-top:8px;border:1px solid #ccbaa5;padding:7px 10px;border-radius:6px;background:#fff';b.onclick=refresh;body.append(foot,b);
  }catch{if(wrap.open&&wrap.isConnected){p.textContent='即時公車資料暫時無法取得，稍後再試。';const b=document.createElement('button');b.type='button';b.textContent='重試';b.onclick=refresh;body.append(b)}}
 }
 wrap.addEventListener('toggle',()=>{if(wrap.open){refresh();loaded=true}else if(loaded)body.replaceChildren()});
 wrap.append(sum,body);container.append(wrap);
}
