import {card as motherCard,expandTuple,manifest,index} from '../directory/data.js?v=travel-first-v2';
let motherRefs, motherPromise;
export const loadMotherRefs=()=>motherPromise??=(async()=>{
 const [m,r]=await Promise.all([manifest(),fetch(new URL('./mother-refs.json',import.meta.url)).then(v=>{if(!v.ok)throw Error('精選索引讀取失敗');return v.json()})]);
 if(m.version!==r.release||JSON.stringify(m.map_index.fields)!==JSON.stringify(r.fields)){
   // The formal main directory remains authoritative across future updates.
   const all=await index();const wanted=new Set(Object.keys(r.rows));
   const current=Object.fromEntries(all.filter(v=>wanted.has(v.id)).map(v=>[v.id,v]));
   motherRefs={m,rows:current};return;
 }
 motherRefs={m,rows:r.rows};
})();
'use strict';
// The same typography and controls for secret and popular collections.
// Candidate origin or missing precise address never grants coordinates or a navigation claim.
export function createPlaceCard(x,opts={}){
 const el=(tag,text,cls)=>{let n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n};
 if(x.motherID&&motherRefs?.rows[x.motherID]){
  const wrapper=el('div',null,'collection-mother');wrapper.dataset.motherId=x.motherID;
  if(opts.rank)wrapper.append(el('p','第 '+opts.rank+' 名','collection-rank'));
  const card=motherCard(expandTuple(motherRefs.rows[x.motherID],motherRefs.m),{mapPath:'../map/'});
  if(x.motherNavHold){wrapper.append(el('p','地點身份已核對，精準位置尚待查核。','pd-meta'));card.querySelector(':scope > .pd-links')?.remove();}
  if(x.statusNote)wrapper.append(el('p',x.statusNote,'pd-meta'));if(x.verifiedSource){const a=el('a','查閱官方最新資訊','pd-meta');a.href=x.verifiedSource;a.target='_blank';a.rel='noopener noreferrer';wrapper.append(a);}
  wrapper.append(card);return wrapper;
 }
 const c=el('article',null,'pd-card');
 const label=x.pending?'待查／先勿前往':opts.rank?('第 '+opts.rank+' 名'):x.generic_name_flag?'區域情報':opts.section==='popular'?'熱門精選':x.level==='strict'?'極冷門秘境':x.level==='relaxed'?'私藏好去處':'私房景點';
 c.append(el('span',label,'pd-label'+(x.pending?' warn-label':opts.rank?' rank-label':' curated')),el('h3',x.name),el('p',[x.category,x.county,x.district].filter(Boolean).join(' · '),'pd-meta'));
 if(!x.pending&&!x.generic_name_flag)c.append(el('p','精選來源線索，尚未與主目錄核對身份。','pd-meta'));
 if(x.statusNote)c.append(el('p',x.statusNote,'pd-meta'));
 if(x.description)c.append(el('p',x.description.length>112?x.description.slice(0,112)+'…':x.description));
 const detail=el('details',null,'pd-details'),body=el('div');detail.append(el('summary','查看詳細介紹'),body);
 const add=(label,value)=>{if(value){let p=el('p');p.append(el('strong',label+'：'),document.createTextNode(String(value)));body.append(p)}};
 add('介紹',x.description);add('類別',x.subtype);add('地點',x.address||[x.county,x.district].filter(Boolean).join(''));add('收錄特色',x.popularity);if(!x.pending&&!x.statusNote)add('前往方式',x.travel);add('注意事項',x.note);if(x.verifiedSource||x.listSource){let a=el('a',x.verifiedSource?'查閱已核資料來源':'查閱名單來源');a.href=x.verifiedSource||x.listSource;a.target='_blank';a.rel='noopener noreferrer';body.append(a)}
 if(x.article&&!x.pending){let l=el('a','閱讀喵叔相關文章');l.href=x.article.replace(/^\/fun-guide\//,'../');body.append(l)}
 body.append(el('p',x.pending?'有待查或限制，勿當作可前往資訊。':x.generic_name_flag?'此為區域資訊，尚無單一已核定位。':'營業及通行依最新公告；地圖搜尋結果請核對店名與地址。','pd-meta'));
 c.append(detail);
 const links=el('div',null,'pd-links');const external=(title,href)=>{const a=el('a',title);a.href=href;a.target='_blank';a.rel='noopener noreferrer';return a};
 if(!x.pending&&!x.generic_name_flag&&!x.navRestricted&&!/尚未重新核實.*合法開放|不提供入口與導航|勿依未核門牌前往/.test(x.statusNote||'')){const q=encodeURIComponent([x.name,x.county,x.district].filter(Boolean).join(' '));
   if(x.catalogMatch?.confidence==='confirmed'&&x.catalogMatch.id){const m=x.catalogMatch;const query=new URLSearchParams({category:m.category,city:m.countyCode,id:m.id});links.append(external('地圖上看','https://vetjeremy-jpg.github.io/miaoshu.github.io/fun-guide/map/?'+query))}
   else {links.append(external('地圖上看','https://www.google.com/maps/search/?api=1&query='+q))}
   const verified=null;if(verified){const location=encodeURIComponent(x.name+' '+verified);links.append(external('Google 導航、評價','https://www.google.com/maps/search/?api=1&query='+location),external('Apple 導航','https://maps.apple.com/directions?destination='+location+'&mode=driving'));}else links.append(external('Google 地圖、評價','https://www.google.com/maps/search/?api=1&query='+q),external('Apple 地圖查找','https://maps.apple.com/?q='+q));
   if(x.catalogMatch&&x.catalogMatch.confidence!=='confirmed')body.append(el('p','既有目錄同名資料，實際地址或入口仍需核對。','pd-meta'));
 }else links.append(el('span','定位或前往限制待核，暫不提供導航。','nav-limited'));
 c.append(links);return c;
};
