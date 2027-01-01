const base=new URL('./',import.meta.url);
const categories=['food','sight','stay'];
export const roadLabels={'2':'台2線全線（含北海岸）','3':'台3線全線（含客庄）','9':'台9線全線（含北宜與花東）','11':'台11線・東海岸','61':'台61線・西濱'};
const sections={
 '2':[['northcoast','北海岸（淡水至基隆周邊）',r=>(r.countyCode==='newtaipei'&&['淡水區','三芝區','石門區','金山區','萬里區'].includes(r.district)||r.countyCode==='keelung'&&['中山區','安樂區','仁愛區','中正區'].includes(r.district))&&r.lat>=25.12&&r.lon<=121.82]],
 '3':[['hakka','客庄（桃竹苗至東勢周邊）',r=>(r.countyCode==='taoyuan'&&['大溪區','龍潭區'].includes(r.district)||r.countyCode==='hsinchucounty'&&['關西鎮','橫山鄉','竹東鎮','北埔鄉','峨眉鄉'].includes(r.district)||r.countyCode==='miaoli'&&['三灣鄉','南庄鄉','獅潭鄉','大湖鄉','卓蘭鎮'].includes(r.district)||r.countyCode==='taichung'&&['東勢區','石岡區'].includes(r.district))]],
 '9':[['eastvalley','花東縱谷（花蓮至臺東市周邊）',r=>(r.countyCode==='hualien'&&['花蓮市','吉安鄉','壽豐鄉','鳳林鎮','光復鄉','瑞穗鄉','玉里鎮','富里鄉'].includes(r.district)||r.countyCode==='taitung'&&['池上鄉','關山鎮','鹿野鄉','卑南鄉','臺東市','台東市'].includes(r.district))]]
};
export const roadSections=id=>[['all','全線'],...(sections[id]||[]).map(([k,label])=>[k,label])];
export const sectionLabel=(id,key)=>roadSections(id).find(([k])=>k===key)?.[1]||'全線';
export async function loadRoute(path){
 if(!/^route-manifest\.json$|^refs\/[a-z0-9-]+\.json$/.test(path))throw Error('無效路線索引');
 const res=await fetch(new URL(path,base));if(!res.ok)throw Error('路線索引讀取失敗');return res.json();
}
export async function scopedRefs(meta,route,system,station,section,byId){
 if(!route)throw Error('無效路線');
 if(system==='ROAD'){
  const f=sections[route.id]?.find(([k])=>k===section)?.[2];
  const result=Object.fromEntries(await Promise.all(Object.entries(route.paths).map(async([c,path])=>[c,await loadRoute(path)])));
  for(const c of categories){if(result[c].some(([id])=>!byId.has(id)))throw Error('地點ID不一致');if(f)result[c]=result[c].filter(([id])=>f(byId.get(id)));}
  return result;
 }
 if(station!=='all'){
   if(!route.stations.includes(station))throw Error('車站不屬本路線');
   return loadRoute(meta.stations[station].path);
 }
 const output=Object.fromEntries(categories.map(c=>[c,new Map()]));
 const stations=[...new Set(route.stations)];
 // Limit concurrent requests; use only existing station indexes and deduplicate parent IDs.
 for(let i=0;i<stations.length;i+=12){
   const chunk=await Promise.all(stations.slice(i,i+12).map(id=>loadRoute(meta.stations[id].path)));
   for(const refs of chunk)for(const c of categories)for(const [id,d] of refs[c]){
    if(!byId.has(id))throw Error('地點ID不一致');
    if(!output[c].has(id)||output[c].get(id)>d)output[c].set(id,d);
   }
 }
 return Object.fromEntries(categories.map(c=>[c,[...output[c]].sort((a,b)=>a[1]-b[1]||a[0].localeCompare(b[0]))]));
}
export async function mapRouteScope(params,byId,version){
 const meta=await loadRoute('route-manifest.json');if(meta.release!==version||meta.total!==byId.size)throw Error('路線資料版本不一致');
 const system=params.get('rs'),id=params.get('rr'),station=params.get('rst')||'all',section=params.get('rseg')||'all';
 const matches=(system==='ROAD'?meta.roads:meta.routes.filter(r=>r.system===system)).filter(r=>r.id===id);
 const route=matches.find(r=>system==='ROAD'||station==='all'||r.stations.includes(station));if(!route)throw Error('無效路線地圖');
 const refs=await scopedRefs(meta,route,system,station,section,byId);
 const ids=new Set(categories.flatMap(c=>refs[c].map(([id])=>id)));
 return {ids,label:system==='ROAD'?(roadLabels[id]||route.name)+'｜'+sectionLabel(id,section):route.name+'｜'+(station==='all'?'全線各站周邊':meta.stations[station].name)};
}
