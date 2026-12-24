(()=>{'use strict';
 const draft=document.getElementById('draft'),status=document.getElementById('draft-status'),download=document.getElementById('download-draft');
 const key='miaoshu-writing-workshop-draft-v1';
 try{draft.value=localStorage.getItem(key)||''}catch{}
 const sync=(save)=>{
  const changed=draft.value.trim().length>0;
  const count=[...draft.value.replace(/\s/gu,'')].length;
  download.disabled=!changed;
  let message=count?count+' 字元（不含空白）':'還沒輸入文字';
  if(save){try{localStorage.setItem(key,draft.value);if(count)message+=' · 已存於這個瀏覽器'}catch{message+=' · 無法本機儲存，請下載備份'}}
  status.textContent=message;
 };
 draft.addEventListener('input',()=>sync(true));sync(false);
 download.addEventListener('click',()=>{
  if(download.disabled)return;
  const url=URL.createObjectURL(new Blob([draft.value],{type:'text/plain;charset=utf-8'}));
  const a=document.createElement('a');a.href=url;a.download='喵叔寫作工房－草稿.txt';a.click();
  setTimeout(()=>URL.revokeObjectURL(url),3000);
 });
 for(const a of document.querySelectorAll('a[data-topic]')){
  a.addEventListener('click',()=>{
   const query=document.getElementById('query');query.value='';
   const tag=[...document.getElementById('filters').children].find(b=>b.textContent===a.dataset.topic);
   if(tag)tag.click();
  });
 }
})();
