import {loadMotherRefs,createPlaceCard} from '../shared/place-card.js?v=20261230-public-sync-20270101';
'use strict';
const $=x=>document.getElementById(x); let collection=[], deepCollection=[], page=1, per=18, filtered=[];
const norm=s=>(s||'').normalize('NFKC').replaceAll('台','臺').toLowerCase();
const categories=['山上景點','秘境景點','知名景點','山上美食','私藏美食','知名美食'];
const cities=['基隆市','臺北市','新北市','桃園市','新竹市','新竹縣','苗栗縣','臺中市','彰化縣','南投縣','雲林縣','嘉義市','嘉義縣','臺南市','高雄市','屏東縣','宜蘭縣','花蓮縣','臺東縣','澎湖縣','金門縣','連江縣'];
function el(tag,text,cls){const x=document.createElement(tag);if(text!==undefined)x.textContent=text;if(cls)x.className=cls;return x}
function selectOptions(id,arr){arr.forEach(v=>{let o=el('option',v);o.value=v;$(id).appendChild(o)})}
function addP(box,label,val){if(!val)return;let p=el('p');p.append(el('strong',label+'：'),document.createTextNode(val));box.append(p)}
function card(x){return createPlaceCard(x,{section:'hidden',rank:x.selected?.[$('pickGroup').value]||null})}
function render(reset=true){if(reset)page=1;const query=norm($('q').value.trim()),city=$('city').value,cat=$('cat').value,pending=$('pending').checked,group=$('pickGroup').value;const deep=group==='within'||group==='relaxed'||group==='deep'||group.startsWith('deep-')||group==='restricted';filtered=(deep?deepCollection:collection).filter(x=>x.pending===(group==='restricted'||pending)&&(!group||deep||x.selected?.[group])&&(!group.startsWith('deep-')||x.region===group.slice(5)&&x.level==='strict')&&(group!=='deep'||x.level==='strict')&&(group!=='relaxed'||x.level==='relaxed')&&(!city||city===x.county)&&(!cat||cat===x.category)&&(!query||norm([x.name,x.county,x.district,x.category,x.mountain].join(' ')).includes(query)));
filtered.sort((a,b)=>deep?0:group?(a.selected[group]-b.selected[group]):(b.ref>=1098)-(a.ref>=1098)|| (a.category==='山上景點'?0:1)-(b.category==='山上景點'?0:1)||a.ref-b.ref);
const totalPages=Math.max(1,Math.ceil(filtered.length/per));page=Math.min(page,totalPages);$('results').textContent=group==='restricted'?'僅紀錄':pending?'待查／封閉資訊':group==='national100'?'全臺私藏秘境 原榜精選｜依名次排序':group==='north100'?'北臺灣私藏秘境 原榜精選｜依名次排序':group==='deep'?'極冷門秘境':group==='relaxed'?'秘境中的秘境私藏':'私房好去處';$('cards').replaceChildren(...filtered.slice((page-1)*per,page*per).map(card));if(!filtered.length)$('cards').append(el('p','找不到符合的地點，請調整篩選。'));$('pageNo').textContent=page+' / '+totalPages;$('prev').disabled=page<=1;$('next').disabled=page>=totalPages;}
$('pickGroup').addEventListener('change',()=>{$('pending').checked=false;$('q').value='';$('city').value='';$('cat').value='';render()});$('pending').addEventListener('change',()=>{if($('pending').checked)$('pickGroup').value='';render()});selectOptions('city',cities);selectOptions('cat',categories);
['q','city','cat','pending','pickGroup'].forEach(i=>$(i).addEventListener(i==='q'?'input':'change',()=>render()));
$('clear').addEventListener('click',()=>{$('q').value='';$('city').value='';$('cat').value='';$('pending').checked=false;$('pickGroup').value='';render()});
$('prev').addEventListener('click',()=>{page--;render(false);$('hidden-search').scrollIntoView()});$('next').addEventListener('click',()=>{page++;render(false);$('hidden-search').scrollIntoView()});
function openGroup(group){$('pickGroup').value=group;$('pending').checked=false;$('q').value='';$('city').value='';$('cat').value='';render();$('hidden-search').scrollIntoView()}
$('withinStrict').addEventListener('click',()=>openGroup('deep'));$('withinRelaxed').addEventListener('click',()=>openGroup('relaxed'));
$('nationalTop').addEventListener('click',()=>openGroup('national100'));$('northTop').addEventListener('click',()=>openGroup('north100'));
document.querySelectorAll('[data-cat]').forEach(b=>b.addEventListener('click',()=>{$('cat').value=b.dataset.cat;$('pending').checked=false;render();$('hidden-search').scrollIntoView()}));
Promise.all([loadMotherRefs(),...['collection.json','secret-within.json'].map(url=>fetch(url).then(r=>{if(!r.ok)throw Error(r.status);return r.json()}))]).then(([,a,d])=>{collection=a;deepCollection=d;render()}).catch(()=>{$('results').textContent='資料未載入，請重新整理。'});
