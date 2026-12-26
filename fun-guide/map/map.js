import {manifest,index,detail as recordDetail,queryString,compare,googleRating,navigationURLs,openMapRecord,recordLabel,operatingInfo,recordLicenseLinks,referenceLocation,publicVenueRecord,referenceLabel} from '../directory/data.js?v=public-recreation-reference-v9-20261226';
'use strict';
(() => {
const $=id=>document.getElementById(id), map=$('map'), tiles=$('tiles'), pins=$('pins'), canvas=$('outline'), context=canvas.getContext('2d');
const TILE='https://tile.openstreetmap.org/{z}/{x}/{y}.png', minZ=6,maxZ=18;
const category=r=>r.category;
const refSuffix=r=>referenceLocation(r)?('｜'+referenceLabel(r)):'';
const pinIcon=r=>referenceLocation(r)?'約':spec[category(r)][0];
const pinColor=r=>referenceLocation(r)?'#8b6b35':spec[category(r)][1];
const spec={food:['🍴','#b64e2b'],sight:['◆','#167f6b'],stay:['▣','#754071']};
let referenceCount=0,cultureReferenceCount=0,all=[],shown=[],regions=[],chosen=null,page=1,queryTimer=null,selectionSeq=0,z=7,cx=0,cy=0,enabled=true,frame=0,tilesLoaded=0;
const cache=new Map(), pointers=new Map();
// In-page full viewport works on desktop, installed apps and iOS Safari; no native permission/prompt.
let mapFocused=false, mapOverlay=null;
function showMapOverlay(panel){
  if(!mapFocused)return;
  mapOverlay=panel;
  document.body.classList.toggle('map-filter-open',panel==='filter');
  document.body.classList.toggle('map-places-open',panel==='places');
  $('mapFilterToggle').setAttribute('aria-expanded',String(panel==='filter'));
  $('mapPlacesToggle').setAttribute('aria-expanded',String(panel==='places'));
}
function setMapFocused(active){
  mapFocused=active;
  if(!active)showMapOverlay(null);
  document.body.classList.toggle('map-fullscreen',active);
  if(!active){mapOverlay=null;document.body.classList.remove('map-filter-open','map-places-open');}
  $('fullscreenMap').textContent=active?'退出全螢幕':'全螢幕地圖';
  $('fullscreenMap').setAttribute('aria-pressed',String(active));
  $('mapFilterToggle').hidden=!active;
  $('mapPlacesToggle').hidden=!active;
  $('mapFilterToggle').setAttribute('aria-expanded','false');
  $('mapPlacesToggle').setAttribute('aria-expanded','false');
  schedule();
}
$('fullscreenMap').onclick=()=>setMapFocused(!mapFocused);
$('mapFilterToggle').onclick=()=>{const panel=mapOverlay==='filter'?null:'filter';showMapOverlay(panel);if(panel)$('query').focus();};
$('mapPlacesToggle').onclick=()=>showMapOverlay(mapOverlay==='places'?null:'places');
document.addEventListener('keydown',e=>{
  if(!mapFocused||e.key!=='Escape')return;
  e.preventDefault();
  if(mapOverlay){const control=mapOverlay==='filter'?$('mapFilterToggle'):$('mapPlacesToggle');showMapOverlay(null);control.focus();}
  else {setMapFocused(false);$('fullscreenMap').focus();}
});

const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)), scale=()=>256*2**z;
function project(lon,lat,zoom=z){const k=256*2**zoom,a=clamp(lat,-85.05112878,85.05112878)*Math.PI/180;return [k*(lon+180)/360,k*(1-Math.log(Math.tan(a)+1/Math.cos(a))/Math.PI)/2];}
function viewport(){return {w:map.clientWidth,h:map.clientHeight,left:cx-map.clientWidth/2,top:cy-map.clientHeight/2};}
function updateCenter(){const n=scale();cx=clamp(cx,0,n);cy=clamp(cy,0,n);}
function schedule(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;draw();});}
function zoomTo(next,px=map.clientWidth/2,py=map.clientHeight/2){next=clamp(next,minZ,maxZ);if(next===z)return;const v=viewport(),ratio=2**(next-z);cx=(v.left+px)*ratio-px+v.w/2;cy=(v.top+py)*ratio-py+v.h/2;z=next;updateCenter();schedule();}
function zoomAt(r){z=16;[cx,cy]=project(r.lon,r.lat);schedule();}
function fit(rows=shown){if(!rows.length)return;let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;for(const r of rows){const [x,y]=r.xy||project(r.lon,r.lat,0);x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}z=clamp(Math.floor(Math.log2(Math.min(Math.max(1,map.clientWidth-80)/Math.max(.00001,x1-x0),Math.max(1,map.clientHeight-70)/Math.max(.00001,y1-y0)))),minZ,14);cx=(x0+x1)/2*2**z;cy=(y0+y1)/2*2**z;schedule();}
function reset(){z=7;[cx,cy]=project(120.5,23.65);if(all.length)fit(all);else schedule();}
function drawOutline(v){const ratio=Math.min(devicePixelRatio||1,2);canvas.width=v.w*ratio;canvas.height=v.h*ratio;context.scale(ratio,ratio);context.clearRect(0,0,v.w,v.h);context.fillStyle='#c8e3eb';context.fillRect(0,0,v.w,v.h);context.strokeStyle='#759f8e';context.fillStyle='#e7edcf';context.lineWidth=.9;for(const c of regions){for(const ring of c.rings){context.beginPath();for(let i=0;i<ring.length;i++){const p=project(...ring[i]);if(i===0)context.moveTo(p[0]-v.left,p[1]-v.top);else context.lineTo(p[0]-v.left,p[1]-v.top);}context.closePath();context.fill();context.stroke();}}}
function drawTiles(v){const visible=new Set();if(enabled){const n=2**z;for(let y=Math.floor(v.top/256);y<=Math.floor((v.top+v.h-1)/256);y++){if(y<0||y>=n)continue;for(let x=Math.floor(v.left/256);x<=Math.floor((v.left+v.w-1)/256);x++){if(x<0||x>=n)continue;const key=[z,x,y].join('/');visible.add(key);let im=cache.get(key);if(!im){im=new Image();im.alt='';im.draggable=false;im.referrerPolicy='strict-origin-when-cross-origin';im.decoding='async';im.addEventListener('load',()=>{tilesLoaded++;$('tile-status').hidden=true;});im.addEventListener('error',()=>{im.hidden=true;if(!tilesLoaded)$('tile-status').hidden=false;});im.src=TILE.replace('{z}',z).replace('{x}',x).replace('{y}',y);cache.set(key,im);}if(im.parentNode!==tiles)tiles.append(im);im.style.left=(x*256-v.left)+'px';im.style.top=(y*256-v.top)+'px';}}}for(const [k,im] of cache){if(!visible.has(k)&&im.parentNode===tiles)im.remove();}while(cache.size>120){let key=[...cache.keys()].find(k=>!visible.has(k));if(!key)break;cache.delete(key);}}
function draw(){const v=viewport();if(!v.w||!v.h)return;drawOutline(v);drawTiles(v);pins.replaceChildren();
const cells=new Map(),dim=z<12?80:z<15?62:48;
const multiplier=2**z;for(const r of shown){const p=r.xy||project(r.lon,r.lat,0),x=p[0]*multiplier-v.left,y=p[1]*multiplier-v.top;if(x<12||x>v.w-12||y<18||y>v.h-22)continue;const key=Math.floor(x/dim)+','+Math.floor(y/dim);let c=cells.get(key);if(!c){c={rows:[],x:0,y:0};cells.set(key,c)}c.rows.push({r,x,y});c.x+=x;c.y+=y;}
const occupied=[],frag=document.createDocumentFragment();
for(const cell of cells.values()){const size=cell.rows.length,x=cell.x/size,y=cell.y/size;if(size>1){const selected=cell.rows.find(v=>v.r.id===chosen?.id);if(selected){const b=document.createElement('button');b.type='button';b.textContent=pinIcon(selected.r);if(referenceLocation(selected.r))b.classList.add('reference-pin');b.title=selected.r.name+refSuffix(selected.r);b.setAttribute('aria-label',selected.r.name+refSuffix(selected.r));b.setAttribute('aria-pressed','true');b.style.cssText='left:'+selected.x+'px;top:'+selected.y+'px;--pin:'+pinColor(selected.r)+';z-index:6';b.onclick=e=>{e.stopPropagation();select(selected.r,false)};frag.append(b)}const b=document.createElement('button');b.type='button';b.textContent=String(size);b.className='cluster';b.title=size+' 個地點，放大查看';b.setAttribute('aria-label',size+' 個地點，放大查看');b.style.cssText='left:'+x+'px;top:'+y+'px;--pin:#493353';b.addEventListener('click',e=>{e.stopPropagation();if(z<maxZ){cx=v.left+x;cy=v.top+y;zoomTo(Math.min(maxZ,z+2),map.clientWidth/2,map.clientHeight/2)}else showCluster(cell.rows.map(v=>v.r));});frag.append(b);continue}
const {r}=cell.rows[0],b=document.createElement('button'),[icon,color]=spec[category(r)];b.type='button';b.textContent=pinIcon(r);if(referenceLocation(r))b.classList.add('reference-pin');b.title=r.name+refSuffix(r);b.setAttribute('aria-label',r.name+' '+r.cat+refSuffix(r));b.setAttribute('aria-pressed',String(r.id===chosen?.id));b.style.cssText='left:'+x+'px;top:'+y+'px;--pin:'+pinColor(r);b.addEventListener('click',e=>{e.stopPropagation();select(r,false);});frag.append(b);
const width=Math.min(280,Math.max(34,r.name.length*13+10)),box=[x-width/2,y+17,x+width/2,y+36];if(r.id===chosen?.id||(!occupied.some(o=>box[0]<o[2]+5&&box[2]>o[0]-5&&box[1]<o[3]+3&&box[3]>o[1]-3)&&box[0]>=0&&box[2]<=v.w&&box[3]<=v.h-20)){occupied.push(box);const l=document.createElement('span');l.className='label';l.textContent=r.name+(referenceLocation(r)?'（約）':'');l.style.left=x+'px';l.style.top=(y+17)+'px';frag.append(l);}}
pins.append(frag);}
function showCluster(rows){selectionSeq++;chosen=null;showMapOverlay('places');const d=$('detail');d.replaceChildren();const title=document.createElement('h2');title.textContent=rows.length+' 個相鄰地點';d.append(title);for(const r of rows.slice(0,24)){const b=document.createElement('button');b.type='button';b.textContent=r.name+refSuffix(r);b.onclick=()=>select(r,false);d.append(b)}if(rows.length>24){const p=document.createElement('p');p.textContent='其餘地點可用搜尋或分頁名單查看。';d.append(p)}}
function link(label,url){const a=document.createElement('a');a.textContent=label;a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;}
function select(r,move){const token=++selectionSeq;chosen=r;showMapOverlay('places');if(move)zoomAt(r);const d=$('detail');d.replaceChildren();const title=document.createElement('h2');title.textContent=r.name;const meta=document.createElement('p');meta.textContent=r.city+'・'+(r.district||'')+'｜'+r.cat+refSuffix(r);const p=document.createElement('p');p.textContent='讀取地址與介紹…';const urls=navigationURLs(r),google=link('Google 導航、評價',urls.google),transit=link('大眾運輸',urls.transit),apple=link('Apple 導航',urls.apple);d.append(title,meta,p,google,transit,apple);
recordDetail(r).then(v=>{if(token!==selectionSeq)return;const urls=navigationURLs(v);google.href=urls.google;transit.href=urls.transit;apple.href=urls.apple;meta.textContent=r.city+'・'+(r.district||'')+'｜'+r.cat+refSuffix(v)+(v.address?'｜'+(openMapRecord(v)?'來源地址：':'')+v.address:'');p.textContent=v.detail||v.note||'請向原始來源確認。';if(v.sourceURL&&/^https?:\/\//.test(v.sourceURL))d.append(link('資料來源',v.sourceURL));if((v.sourceKey==='moc-culture'||publicVenueRecord(v))&&/^https?:\/\//.test(v.licenseURL||''))d.append(link('政府資料開放授權',v.licenseURL));if(v.sourceKey==='taxdoor'){if(v.sourceCoordinateURL&&/^https?:\/\//.test(v.sourceCoordinateURL))d.append(link('官方門牌座標來源',v.sourceCoordinateURL));if(v.fdaCrossMatched&&v.sourceFDAURL&&/^https?:\/\//.test(v.sourceFDAURL))d.append(link('食品業者登錄來源',v.sourceFDAURL));}const status=document.createElement('p');const rating=googleRating(v);status.textContent=recordLabel(v)+'｜'+(rating===null?'Google 評分未核實':'Google Maps ★ '+rating.toFixed(1))+(v.added_at?'｜加入 '+v.added_at.slice(0,10):'');d.append(status);if(openMapRecord(v)){const source=document.createElement('p');source.textContent=operatingInfo(v)+(v.sourceDate?'｜來源版本：'+v.sourceDate:'');d.append(source,link('Overture Maps Foundation','https://overturemaps.org/'));for(const l of recordLicenseLinks(v))d.append(link(l.label,l.url));}}).catch(()=>{if(token===selectionSeq)p.textContent='詳細資料暫時無法讀取，定位仍可使用。'});
d.scrollIntoView({block:'nearest'});for(const b of $('places').children)b.setAttribute('aria-current',String(b.dataset.id===r.id));schedule();}
function renderList(){const per=24,num=Math.max(1,Math.ceil(shown.length/per));page=Math.min(page,num);const out=$('places');out.replaceChildren(...shown.slice((page-1)*per,page*per).map(r=>{const b=document.createElement('button');b.type='button';b.dataset.id=r.id;b.setAttribute('aria-current',String(r.id===chosen?.id));b.textContent=pinIcon(r)+' '+r.name;const s=document.createElement('small');s.textContent=r.city+'・'+(r.district||'')+'｜'+r.cat+refSuffix(r);b.append(s);b.onclick=()=>select(r,true);return b;}));$('prevPage').disabled=page<=1;$('nextPage').disabled=page>=num;$('pageInfo').textContent='第 '+page+' / '+num+' 頁';}
function filter(auto=false){const q=$('query').value.trim().toLocaleLowerCase('zh-TW'),c=$('category').value,city=$('city').value;shown=all.filter(r=>(c==='all'||category(r)===c)&&(city==='all'||r.countyCode===city)&&(!q||[r.name,r.city,r.district,r.cat,r.address].filter(Boolean).join(' ').toLocaleLowerCase('zh-TW').includes(q))).sort((a,b)=>compare(a,b));page=1;$('count').textContent=shown.length.toLocaleString('zh-TW')+' 個符合地點｜共 '+all.length.toLocaleString('zh-TW')+' 個已定位地點'+(referenceCount?'（含 '+referenceCount.toLocaleString('zh-TW')+(cultureReferenceCount?' 個參考位置，非精準入口）':' 個門牌參考位置，非精準店門）'):'');$('list-summary').textContent='由新到舊排列，點名稱可放大定位。';renderList();$('directoryLink').href='../directory/?'+queryString({category:c,city,q});if(chosen&&!shown.some(r=>r.id===chosen.id)){chosen=null;selectionSeq++;$('detail').textContent='請從目前篩選的地點中選擇。';}if(auto&&shown.length)fit(shown);else schedule();}
$('query').addEventListener('input',()=>{clearTimeout(queryTimer);queryTimer=setTimeout(()=>filter(true),120)});$('prevPage').onclick=()=>{page--;renderList()};$('nextPage').onclick=()=>{page++;renderList()};$('category').onchange=()=>filter(true);$('city').onchange=()=>filter(true);$('fit').onclick=()=>fit();$('plus').onclick=()=>zoomTo(z+1);$('minus').onclick=()=>zoomTo(z-1);$('reset').onclick=()=>{$('query').value='';$('city').value='all';$('category').value='all';filter();reset();};$('base').onclick=()=>{enabled=!enabled;$('base').setAttribute('aria-pressed',String(enabled));$('tile-status').hidden=true;schedule();};$('base').setAttribute('aria-pressed','true');
map.addEventListener('wheel',e=>{e.preventDefault();const r=map.getBoundingClientRect();zoomTo(z+(e.deltaY<0?1:-1),e.clientX-r.left,e.clientY-r.top);},{passive:false});
let pinch=null;map.addEventListener('pointerdown',e=>{if(e.target.closest('button,a'))return;map.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);map.classList.add('drag');if(pointers.size===2){const [a,b]=[...pointers.values()];pinch=Math.hypot(a[0]-b[0],a[1]-b[1]);}});
map.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId))return;const prev=pointers.get(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);if(pointers.size===2){const [a,b]=[...pointers.values()],dist=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch&&Math.abs(Math.log2(dist/pinch))>.55){const rect=map.getBoundingClientRect();zoomTo(z+(dist>pinch?1:-1),(a[0]+b[0])/2-rect.left,(a[1]+b[1])/2-rect.top);pinch=dist;}}else if(pointers.size===1){cx-=e.clientX-prev[0];cy-=e.clientY-prev[1];updateCenter();schedule();}});
function end(e){pointers.delete(e.pointerId);pinch=null;if(!pointers.size)map.classList.remove('drag');}
map.addEventListener('pointerup',end);map.addEventListener('pointercancel',end);
map.addEventListener('keydown',e=>{if(e.target!==map)return;if(e.key==='+'||e.key==='=')zoomTo(z+1);else if(e.key==='-')zoomTo(z-1);else if(e.key==='ArrowLeft')cx-=80;else if(e.key==='ArrowRight')cx+=80;else if(e.key==='ArrowUp')cy-=80;else if(e.key==='ArrowDown')cy+=80;else return;e.preventDefault();updateCenter();schedule();});
new ResizeObserver(schedule).observe(map);
async function get(path){const r=await fetch(path);if(!r.ok)throw new Error(path);return r.json();}
reset();get('../counties.json').then(r=>{regions=r;schedule();}).catch(()=>{});
Promise.all([manifest(),index()]).then(([m,records])=>{all=records.map(r=>({...r,xy:project(r.lon,r.lat,0)}));referenceCount=records.filter(referenceLocation).length;cultureReferenceCount=records.filter(r=>referenceLocation(r)&&(r.sourceKey==='moc-culture'||publicVenueRecord(r))).length;const refLegend=$('referenceLegend');if(refLegend){refLegend.hidden=!referenceCount;if(cultureReferenceCount)refLegend.textContent='約 來源參考位置（非精準入口）';}if(records.some(openMapRecord)){const credit=document.querySelector('.credit');if(credit)credit.append(document.createTextNode(' · '),link('Overture Maps Foundation','https://overturemaps.org/'));}for(const county of m.county_order){const o=document.createElement('option');o.value=m.county_codes[county];o.textContent=county;$('city').append(o)}const p=new URLSearchParams(location.search),q=p.get('q'),c=p.get('category'),city=p.get('city'),id=p.get('id');if(q)$('query').value=q;if(c&&[...$('category').options].some(o=>o.value===c))$('category').value=c;if(city&&[...$('city').options].some(o=>o.value===city))$('city').value=city;filter(true);const selected=shown.find(r=>r.id===id);if(selected)select(selected,true);}).catch(()=>{$('count').textContent='無法讀取定位資料，請稍後重新載入。';$('list-summary').textContent='';});
})();