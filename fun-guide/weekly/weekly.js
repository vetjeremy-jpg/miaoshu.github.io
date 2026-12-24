const section=document.getElementById('weekly-picks');
const str=(v,n=2000)=>typeof v==='string'&&v.trim().length>0&&v.length<=n;
const date=v=>str(v,10)&&/^\d{4}-\d{2}-\d{2}$/.test(v);
const path=(v,ext)=>str(v,180)&&new RegExp('^weekly/[a-zA-Z0-9_-]+\\.'+ext+'$').test(v);
const source=v=>{try{return new URL(v).protocol==='https:'}catch{return false}};
function node(tag,text,cls){const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e}
function valid(r){return r&&str(r.id,100)&&str(r.title,100)&&str(r.region,50)&&str(r.summary,500)&&str(r.alt,150)&&path(r.image,'(?:jpg|jpeg|webp|png)')&&path(r.detail,'html')&&date(r.checkedAt)&&source(r.sourceUrl)}
async function update(){try{const response=await fetch('weekly/current.json',{cache:'no-cache'});if(!response.ok)return;const m=await response.json();if(m.status!=='published'||!date(m.week)||!str(m.theme,100)||!str(m.intro,700)||!Array.isArray(m.items)||m.items.length!==3||!m.items.every(valid)||['id','title','image','detail'].some(k=>new Set(m.items.map(x=>x[k])).size!==3))return;
const images=await Promise.all(m.items.map(item=>new Promise(resolve=>{const im=new Image();im.onload=()=>resolve(true);im.onerror=()=>resolve(false);im.src=item.image})));if(!images.every(Boolean))return;
const pages=await Promise.all(m.items.map(item=>fetch(item.detail,{cache:'no-cache'}).then(r=>r.ok && /text\/html/i.test(r.headers.get('Content-Type')||'')).catch(()=>false)));if(!pages.every(Boolean))return;
section.querySelector('[data-week-date]').textContent=m.week;section.querySelector('[data-week-theme]').textContent=m.theme;section.querySelector('[data-week-intro]').textContent=m.intro;const grid=section.querySelector('[data-week-items]');for(const item of m.items){const a=node('a',null,'weekly-card');a.href=item.detail;const im=node('img');im.src=item.image;im.alt=item.alt;im.width=1536;im.height=1024;im.loading='lazy';im.decoding='async';const c=node('div',null,'weekly-card-content');c.append(node('small',item.region),node('h3',item.title),node('p',item.summary),node('small','原創 AI 意象','editorial-credit'),node('small','資料查核 '+item.checkedAt),node('span','閱讀詳細介紹 →','weekly-read'));a.append(im,c);grid.append(a)}section.hidden=false;}catch{/* Do not publish empty recommendations or placeholders. */}}
if(section)update();
