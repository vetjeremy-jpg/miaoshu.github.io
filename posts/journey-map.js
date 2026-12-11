(()=>{const journeys=Array.isArray(window.MIAOSHU_JOURNEYS)?[...window.MIAOSHU_JOURNEYS].sort((a,b)=>b.date.localeCompare(a.date)):[];const timeline=document.getElementById("journey-timeline"),map=document.getElementById("journey-map"),filters=document.getElementById("journey-filters"),detail=document.getElementById("journey-detail"),nodes=document.getElementById("journey-nodes");if(!timeline||!map||!filters||!detail||!nodes||!journeys.length)return;
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));const bounds={minLat:21.8,maxLat:25.5,minLng:119.3,maxLng:122.1};let activeRegion="全部",activeYear="全部",selected=null;
let nodePositions=[];
const pos=l=>({x:Math.max(8,Math.min(92,8+((l.lng-bounds.minLng)/(bounds.maxLng-bounds.minLng))*84)),y:Math.max(8,Math.min(92,8+((bounds.maxLat-l.lat)/(bounds.maxLat-bounds.minLat))*84))});
const visible=()=>journeys.filter(j=>(activeRegion==="全部"||j.region===activeRegion)&&(activeYear==="全部"||j.date.startsWith(activeYear+"-")));
function updateURL(){const u=new URL(location.href);if(selected)u.searchParams.set("journey",selected);else u.searchParams.delete("journey");for(const [key,value] of [["region",activeRegion],["year",activeYear]]){if(value!=="全部")u.searchParams.set(key,value);else u.searchParams.delete(key)}try{history.replaceState(history.state,"",u)}catch{}}
function select(id,source){const j=journeys.find(x=>x.id===id);if(!j)return;selected=id;document.querySelectorAll("[data-journey-id]").forEach(el=>el.classList.toggle("is-active",el.dataset.journeyId===id));detail.innerHTML='<span>'+esc(j.date)+' · '+esc(j.region)+'</span><strong>'+esc(j.title)+'</strong><small>'+esc(j.location.name)+' · '+esc(j.journeyPoints.join(" → "))+'</small><div class="journey-detail-actions"><a href="'+esc(j.articleUrl)+'">閱讀札記 →</a>'+(j.documentUrl?'<a href="'+esc(j.documentUrl)+'" target="_blank" rel="noopener">閱讀 PDF ↗</a>':"")+'<button type="button" data-show-timeline="'+esc(j.id)+'">在時間軸查看 ↓</button></div>';if(source)updateURL();nodes.querySelectorAll("[data-journey-id]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.journeyId===id)));}
function render(sync=false){const list=visible();timeline.innerHTML=list.map(j=>{const p=j.date.split("-");return '<li tabindex="0" data-journey-id="'+esc(j.id)+'" id="timeline-'+esc(j.id)+'"><time datetime="'+esc(j.date)+'"><span>'+p[0]+'</span>'+p[1]+'.'+p[2]+'</time><div><span class="timeline-type">'+esc(j.region+"・"+j.category)+'</span><h3>'+esc(j.title)+'</h3><p>'+esc(j.summary)+'</p><a href="'+esc(j.articleUrl)+'">閱讀這篇札記 ↓</a> <a class="journey-map-link" href="?journey='+encodeURIComponent(j.id)+'#journey-map-title">在地圖定位 →</a></div></li>'}).join("");
const groups=new Map();list.forEach(j=>{const key=j.region;const g=groups.get(key)||[];g.push(j);groups.set(key,g)});nodePositions=[];nodes.innerHTML=[...groups.entries()].map(([region,items])=>{const lat=items.reduce((a,j)=>a+j.location.lat,0)/items.length,lng=items.reduce((a,j)=>a+j.location.lng,0)/items.length;nodePositions.push(pos({lat,lng}));if(items.length===1){const j=items[0];return '<button type="button" class="journey-node" data-journey-id="'+esc(j.id)+'" aria-label="'+esc(j.region+"・"+j.location.name+"："+j.title)+'"><span>1</span></button>'}return '<button type="button" class="journey-node journey-cluster" data-region-cluster="'+esc(region)+'" aria-label="'+esc(region+"，"+items.length+"篇札記")+'"><span>'+items.length+'</span></button>'}).join("");
positionNodes();
timeline.querySelectorAll("[data-journey-id]").forEach(el=>{el.addEventListener("click",e=>{if(!e.target.closest("a"))select(el.dataset.journeyId,"timeline")});el.addEventListener("keydown",e=>{if(e.target!==el)return;if(e.key==="Enter"||e.key===" "){e.preventDefault();select(el.dataset.journeyId,"timeline")}})});nodes.querySelectorAll("[data-journey-id]").forEach(b=>b.addEventListener("click",()=>select(b.dataset.journeyId,"map")));nodes.querySelectorAll("[data-region-cluster]").forEach(b=>b.addEventListener("click",()=>{activeRegion=b.dataset.regionCluster;syncFilters();render(true)}));if(list.length)select(list.some(x=>x.id===selected)?selected:list[0].id,sync?"filter":undefined);else{selected=null;timeline.innerHTML="<li>目前沒有符合條件的札記，請調整年份或地區。</li>";detail.textContent="沒有符合條件的札記。";if(sync)updateURL()}}
function syncFilters(){filters.querySelectorAll("button").forEach(b=>{const region=b.dataset.region,year=b.dataset.year;const on=!!((region&&region===activeRegion)||(year&&year===activeYear));b.classList.toggle("is-active",on);b.setAttribute("aria-pressed",String(on))})}
const regions=["全部",...new Set(journeys.map(j=>j.region))],years=["全部",...new Set(journeys.map(j=>j.date.slice(0,4)))];filters.innerHTML=[
 ["年份","year",years],
 ["地區","region",regions]
].map(([label,key,values])=>'<div class="journey-filter-group" role="group" aria-label="'+label+'"><span class="journey-filter-label" aria-hidden="true">'+label+'</span>'+values.map(value=>'<button type="button" data-'+key+'="'+esc(value)+'">'+esc(value)+'</button>').join("")+'</div>').join("");
filters.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;if(b.dataset.region)activeRegion=b.dataset.region;if(b.dataset.year)activeYear=b.dataset.year;syncFilters();render(true)});detail.addEventListener("click",e=>{const b=e.target.closest("[data-show-timeline]");if(!b)return;const row=document.getElementById("timeline-"+b.dataset.showTimeline);if(row){row.focus({preventScroll:true});row.scrollIntoView({behavior:"instant",block:"center"})}});
function restoreURL(){const params=new URLSearchParams(location.search),deep=params.get("journey"),found=journeys.find(j=>j.id===deep);activeRegion=regions.includes(params.get("region"))?params.get("region"):found?.region||"全部";activeYear=years.includes(params.get("year"))?params.get("year"):"全部";selected=found?.id||null;syncFilters();render()}
restoreURL();addEventListener("popstate",restoreURL);
// In-page map links work without re-downloading this document. Their ordinary
// href still works for opening in another tab or when enhancement is unavailable.
document.addEventListener("click",e=>{
 const link=e.target.closest(".journey-map-link,.journal-actions a");
 if(!link||link.target||link.hasAttribute("download")||e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
 const target=new URL(link.href);
 if(target.origin!==location.origin||target.pathname!==location.pathname||target.hash!=="#journey-map-title")return;
 const id=target.searchParams.get("journey");
 if(!journeys.some(j=>j.id===id))return;
 try{if(location.href!==target.href)history.pushState(history.state,"",target)}catch{return}
 e.preventDefault();
 restoreURL();
 const heading=document.getElementById("journey-map-title");
 heading?.focus({preventScroll:true});
 heading?.scrollIntoView({behavior:"instant",block:"start"});
});
// Reposition the existing buttons on resize so keyboard focus stays on the map.
function positionNodes(){
 const width=map.clientWidth,height=map.clientHeight;
 if(!width||!height)return;
 const placed=[];
 [...nodes.children].forEach((button,index)=>{
  const point=nodePositions[index];
  const x=Math.max(24,Math.min(width-24,point.x*width/100));
  const originalY=Math.max(30,Math.min(height-24,point.y*height/100));
  let y=originalY;
  const overlaps=()=>placed.some(other=>Math.hypot(other.x-x,other.y-y)<52);
  for(let step=1;step<5&&overlaps();step++){
   const down=originalY+step*52;
   const up=originalY-step*52;
   if(down<=height-24)y=down;
   if(overlaps()&&up>=30)y=up;
  }
  placed.push({x,y});
  button.style.left=x+"px";
  button.style.top=y+"px";
 });
}
if(typeof ResizeObserver==="function")new ResizeObserver(positionNodes).observe(map);
else window.addEventListener("resize",positionNodes);
})();
