const norm=s=>String(s||'').replace(/台/g,'臺').replace(/\s|[縣市](?=$)/g,'');
const districtNorm=s=>norm(s).replace(/[區鄉鎮市]$/,'');
export function parseRegions(input,meta,areas){
 const list=[],unknown=[],chunks=String(input).split(/[、，,；;\n]+/).map(x=>x.trim()).filter(Boolean);
 for(const chunk of chunks){let q=norm(chunk),county=null,district='';
  if(/^(?:臺北(?:市)?)?(?:北投(?:區)?)?陽明山(?:國家公園)?$/.test(q)||/^陽明山(?:、)?北投(?:區)?$/.test(q)){let r={code:'taipei',county:'臺北市',district:'',label:'北投・陽明山',focus:'陽明山國家公園'};if(!list.some(x=>x.focus===r.focus))list.push(r);continue}
  const cs=Object.entries(meta.county_codes).sort((a,b)=>b[0].length-a[0].length);
  let exact=cs.find(([name])=>name.replace(/台/g,'臺')===chunk.replace(/台/g,'臺'));if(exact)county=exact[1];
  for(let [name,code] of county?[]:cs){let c=norm(name);if(q===c||q===name){county=code;break}if(q.startsWith(c)&&q.length>c.length){let tail=q.slice(c.length).replace(/^[縣市]/,'');let found=(areas[code]||[]).find(d=>districtNorm(d)===districtNorm(tail));if(found){county=code;district=found;break}}}
  if(!county){let cand=[];for(const[code,ds]of Object.entries(areas))for(const d of ds)if(districtNorm(q)===districtNorm(d))cand.push([code,d]);if(cand.length===1){[county,district]=cand[0]}}
  if(!county){unknown.push(chunk);continue}let name=cs.find(x=>x[1]===county)?.[0]||county;if(!list.some(x=>x.code===county&&x.district===district&&!x.focus))list.push({code:county,county:name,district,label:district||name})
 }return {regions:list,unknown}
}
export const km=(a,b)=>{let y=(a.lat-b.lat)*111.2,x=(a.lon-b.lon)*111.2*Math.cos((a.lat+b.lat)*Math.PI/360);return Math.hypot(x,y)};
const valid=r=>r&&r.name&&r.id&&Number.isFinite(r.lat)&&Number.isFinite(r.lon)&&(r.address||(r.category==='sight'&&r.curated&&r.sourceURL))&&r.operating_status!=='permanently_closed'&&!/私人|私宅|住宅|僅預約|不開放|停車場|加油站|辦公室|服務中心|派出所|生命紀念|殯葬|龜山島|小琉球島|離島巡航|登山口|高山山屋/.test(r.name);
const nameOf=r=>r.name.trim().replace(/\s+/g,' ');
const popular=/傳統藝術|傳藝|冬山河|羅東林業|梅花湖|蘭陽博物館|北投圖書館|北投溫泉博物館|北投普濟寺|新北投車站|地熱谷|淡水老街|紅毛城|漁人碼頭|大溪老街|石門水庫|慈湖|中壢老街溪|虎頭山|角板山|博物館|文化園區|老街|國家森林|國家公園|國家風景區|遊憩區|文化館|濕地|燈塔|瀑布|步道/;
function rank(r,mode){let p=0;if(r.curated)p+=60;if(['attraction','restaurant','hotel'].includes(r.sourceKey))p+=20;if(popular.test(r.name)&&r.category==='sight')p+=28;if(/館|園區|老街|夜市|海岸/.test(r.name))p+=6;if(/教育館|教育中心|驛站|遊客中心|資訊站|管理處/.test(r.name))p-=23;if(r.category==='sight'&&/圖書館|游泳池|健身房|運動中心|球場/.test(r.name)&&!popular.test(r.name))p-=60;if(r.category==='food'&&/咖啡|飲料|冰店|甜點|麵包|麻糬|冰城|茶飲/.test(r.name))p-=18;if(r.category==='food'&&/餐廳|小吃|牛肉|海鮮|麵店|鵝肉|食堂|料理|飯|火鍋/.test(r.name))p+=12;if(/森林遊樂區|國家公園/.test(r.name)&&mode==='大眾運輸')p-=10;if(r.coordinateQuality==='reference')p-=5;if(r.name.length>38)p-=15;return p;}
function selectNear(rows,a,used,mode,category,limit){let max=mode==='大眾運輸'?2.8:7;let candidates=rows.filter(r=>r.category===category&&valid(r)&&!used.has(r.id)&&!used.has(nameOf(r))&&km(a,r)<=max&&(category!=='sight'||(km(a,r)>.16&&!/夜市|夜景|登山|海上|賞鯨/.test(r.name)))&&(!a.district||mode!=='大眾運輸'||r.district===a.district||km(a,r)<1)).sort((x,y)=>(rank(y,mode)-rank(x,mode))+(km(a,x)-km(a,y))*8);if(category==='food'){let meals=candidates.filter(r=>!/冰城|芋冰|麻糬|甜點|飲料|茶飲|冰品|蛋糕|餅舖|糕餅|豆花|冰店|星巴克|STARBUCKS/.test(r.name));if(meals.length)candidates=meals}return candidates.slice(0,limit)}
export function buildDay(rows,region,mode,used,usedDistricts){
 let focus=region.focus&&rows.find(r=>r.name===region.focus&&valid(r));let pool=rows.filter(r=>valid(r)&&r.countyCode===region.code&&(!region.district||districtNorm(r.district)===districtNorm(region.district))&&(!focus||km(focus,r)<=6));
 let sights=pool.filter(r=>r.category==='sight'&&!used.has(r.id)&&!used.has(nameOf(r)));
 let foods=pool.filter(x=>x.category==='food'&&valid(x));let ranked=sights.map(r=>({r,rank:rank(r,mode)+(focus&&r.id===focus.id?120:0)+(usedDistricts.has(r.district)?-22:10)+Math.min(20,foods.filter(x=>km(r,x)<(mode==='大眾運輸'?1.8:4)).length*2)})).sort((a,b)=>b.rank-a.rank);
 let anchor=ranked[0]?.r;if(!anchor)return [];
 const slots=[],add=(r,when,label)=>{if(!r)return;used.add(r.id);used.add(nameOf(r));slots.push({r,when,label});};
 add(anchor,'09:30','上午景點');usedDistricts.add(anchor.district);
 let second=selectNear(pool,anchor,used,mode,'sight',1)[0];let near=selectNear(pool,anchor,used,mode,'food',35);if(second)near=near.sort((x,y)=>((km(anchor,x)+km(x,second))-(km(anchor,y)+km(y,second)))*12+rank(y,mode)-rank(x,mode));let lunch=near[0];add(lunch,'12:00','午餐建議');add(second,'14:00','下午景點');
 let dinner=selectNear(pool,second||anchor,used,mode,'food',1)[0];add(dinner,'17:30','晚餐建議');
 return {slots,last:slots.at(-1)?.r||anchor,pool,anchor}
}
export function buildPlan(regions,byCode,days,mode){let used=new Set(),districts=new Set(),out=[];
 for(let i=0;i<days;i++){let region=regions[Math.min(i,regions.length-1)],day=buildDay(byCode[region.code]||[],region,mode,used,districts);if(!day.slots?.length){out.push({region,slots:[]});continue}if(i<days-1){let stay=selectNear(day.pool,day.last,used,mode,'stay',1)[0];if(stay){used.add(stay.id);used.add(nameOf(stay));day.slots.push({r:stay,when:'住宿',label:'住宿候選'})}}out.push({region,slots:day.slots})}return out}
