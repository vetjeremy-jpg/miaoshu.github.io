const $=id=>document.getElementById(id);
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n};
const cats=['全部',...new Set(methods.map(m=>m[0]))];
let active='全部';
function render(){
 const term=$('query').value.trim().toLocaleLowerCase('zh-TW');
 const shown=methods.filter(m=>(active==='全部'||m[0]===active)&&(!term||[...m.slice(0,4),sources[m[4]][0]].join(' ').toLocaleLowerCase('zh-TW').includes(term)));
 $('count').textContent=shown.length?'顯示 '+shown.length+' 則方法':'沒有找到相關方法，可以換個關鍵字。';
 $('cards').replaceChildren(...shown.map(([cat,title,body,exercise,ix])=>{
 const box=el('details',null,'card'); const s=el('summary',title); s.append(el('span',cat,'tag'));box.append(s,el('p',body),el('p','試寫：'+exercise,'exercise'));
 const a=el('a','出處：'+sources[ix][0]);a.href='#ref-'+(ix+1);box.append(a);return box;
 }));
}
for(const cat of cats){const b=el('button',cat);b.type='button';b.setAttribute('aria-pressed',String(cat===active));b.addEventListener('click',()=>{active=cat;for(const btn of $('filters').children)btn.setAttribute('aria-pressed',String(btn===b));render()});$('filters').append(b)}
$('query').addEventListener('input',render);
sources.forEach(([name,url,status],i)=>{const li=el('li');li.id='ref-'+(i+1);const a=el('a',name);a.href=url;li.append(a,el('div',status,'meta'));$('bibliography').append(li)});
try{
 const key='miaoshu-writing-workshop-v1';
 const state=JSON.parse(localStorage.getItem(key)||'{}');
 const checks=[...document.querySelectorAll('.checks input')];checks.forEach((c,i)=>{c.checked=!!state.checks?.[i]});
 $('journal').value=state.note||'';
 const save=()=>{try{localStorage.setItem(key,JSON.stringify({checks:checks.map(c=>c.checked),note:$('journal').value}));$('feedback').textContent='已儲存在這個瀏覽器。'}catch{$('feedback').textContent='此瀏覽器暫時無法儲存。'}};
 checks.forEach(c=>c.addEventListener('change',save));$('journal').addEventListener('input',save);
}catch{$('feedback').textContent='此瀏覽器暫時無法讀取儲存。'}
render();
