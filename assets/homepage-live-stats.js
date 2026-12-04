/* Update homepage counters from the published content sources.
   Static values remain visible as a no-JavaScript and fetch-failure fallback. */
(()=>{'use strict';
const summary=document.querySelector('[data-homepage-live-stats]');
if(!summary)return;
const getText=async path=>{
 const response=await fetch(path,{cache:'no-cache',credentials:'same-origin'});
 if(!response.ok)throw new Error('Could not read '+path);
 return response.text();
};
const parseHtml=async path=>new DOMParser().parseFromString(await getText(path),'text/html');
const tasks=[
 ['novels',async()=> (await parseHtml('books/index.html')).querySelectorAll('article.book').length],
 ['comics',async()=> (await parseHtml('comics/index.html')).querySelectorAll('article.novel-card[data-book-id]').length],
 ['photos',async()=>{
  const response=await fetch('data/gallery-albums.json',{cache:'no-cache',credentials:'same-origin'});
  if(!response.ok)throw new Error('Could not read photo catalog');
  const data=await response.json();
  return (data.albums||[]).reduce((total,album)=>total+(Array.isArray(album.photos)?album.photos.length:0),0);
 }],
 ['videos',async()=> (await parseHtml('videos/index.html')).querySelectorAll('.video-pick[data-video]').length]
];
const format=new Intl.NumberFormat('zh-TW');
const setCount=(name,value)=>{
 if(!Number.isSafeInteger(value)||value<0)return;
 const number=summary.querySelector('[data-homepage-stat="'+name+'"] b');
 if(number)number.textContent=format.format(value);
 if(window.MOONLIT_CATALOG&&window.MOONLIT_CATALOG.counts)window.MOONLIT_CATALOG.counts[name]=value;
 if(name==='novels'){
  const shortcut=document.querySelector('.homepage-shortcuts a[href="books/"] span');
  if(shortcut)shortcut.textContent=value+' 本完整作品';
  const button=document.getElementById('show-all-novels');
  if(button&&button.getAttribute('aria-expanded')!=='true')button.textContent='查看全部 '+value+' 本小說 ↓';
 }
};
Promise.allSettled(tasks.map(async([name,load])=>setCount(name,await load())));
})();