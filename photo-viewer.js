/* Accessible photo exhibition for homepage and gallery. */
(()=>{
 if(!window.HTMLDialogElement||!HTMLDialogElement.prototype.showModal)return;
 const photoLinks=document.querySelectorAll('.gallery:not(.gallery-album-grid) figure>a:has(img),#miaoshu-album .album-photo>a:has(img)');
 if(!photoLinks.length)return;
 const albums=new Map();
 for(const link of photoLinks){
  const album=link.closest('.gallery,#miaoshu-album');
  if(!albums.has(album))albums.set(album,[]);
  albums.get(album).push(link);
 }
 let links=[];
 const dialog=document.createElement('dialog');
 dialog.className='photo-viewer';
 dialog.setAttribute('aria-labelledby','photo-viewer-title');
 dialog.setAttribute('aria-describedby','photo-viewer-description');
 dialog.innerHTML='<div class="photo-viewer-shell"><header class="photo-viewer-bar"><span class="photo-viewer-count" role="status" aria-live="polite"></span><button type="button" class="photo-viewer-reload" hidden>重試照片</button><button type="button" class="photo-viewer-close" aria-label="關閉照片展覽">關閉 ×</button></header><div class="photo-viewer-stage"><button type="button" class="photo-viewer-prev" aria-label="上一張照片">‹</button><img class="photo-viewer-image" alt=""><p class="photo-viewer-loading" role="status">照片載入中…</p><button type="button" class="photo-viewer-next" aria-label="下一張照片">›</button></div><footer class="photo-viewer-caption"><h2 id="photo-viewer-title"></h2><p id="photo-viewer-description" class="photo-story"></p><span class="photo-viewer-hint">左右滑動或使用方向鍵切換 · Esc 關閉</span></footer></div>';
 document.body.append(dialog);
 const image=dialog.querySelector('.photo-viewer-image'),status=dialog.querySelector('.photo-viewer-loading'),count=dialog.querySelector('.photo-viewer-count'),title=dialog.querySelector('h2'),description=dialog.querySelector('#photo-viewer-description');
 const retry=dialog.querySelector('.photo-viewer-reload');
 let current=0,returnFocus=null,previousOverflow='',touch=null,requestId=0,pendingFull=null,loadTimer,originalFailed=false;
 const neighbors=new Map();
 const galleryControls=window.setupGalleryPhotoControls?.(dialog,offset=>show(current+offset));
 function warmNeighbors(){
  if(navigator.connection&&navigator.connection.saveData)return;
  const urls=[current,(current+1)%links.length,(current-1+links.length)%links.length].map(i=>{const p=links[i].querySelector('img');return p.currentSrc||p.src});
  for(const [url,img] of neighbors){if(!urls.includes(url)){img.src='';neighbors.delete(url)}}
  for(const url of urls.slice(1)){if(neighbors.has(url))continue;const img=new Image();img.decoding='async';img.referrerPolicy=links[current].querySelector('img').referrerPolicy;neighbors.set(url,img);img.src=url}
 }
 function photoTitle(link){
  return link.closest('figure').querySelector('figcaption h3, figcaption strong')?.textContent||
   link.querySelector('img').alt||'攝影作品';
 }
 function show(index){
  clearTimeout(loadTimer);
  originalFailed=false;
  current=(index+links.length)%links.length;
  const link=links[current],photo=link.querySelector('img'),figure=link.closest('figure'),caption=figure.querySelector('figcaption');
  title.textContent=photoTitle(link);
  description.textContent=caption?.querySelector('.photo-story')?.textContent ||
   (caption?[...caption.querySelectorAll('p:not(.photo-meta)')].map(p=>p.textContent).join('　'):'');
  galleryControls?.setIndex(current);
  count.textContent=(current+1)+' ／ '+links.length;
  image.alt=photo.alt;
  retry.hidden=true;status.hidden=false;status.textContent='照片載入中…';
  // The already-loaded thumbnail gives immediate feedback while the original downloads.
  const id=++requestId,preview=photo.currentSrc||photo.src,full=photo.dataset.fullSrc||preview;
  if(pendingFull){pendingFull.onload=null;pendingFull.onerror=null;pendingFull=null}
  image.referrerPolicy=photo.referrerPolicy;
  image.hidden=!(photo.complete&&photo.naturalWidth>0);image.src=preview;
  if(!image.hidden)status.hidden=true;
  if(galleryControls){
   loadTimer=setTimeout(()=>{
    if(id!==requestId||!dialog.open)return;
    if(image.hidden){
     status.textContent='照片載入較慢，可重試或切換照片。';
     status.hidden=false;
    }
    retry.hidden=false;
   },8000);
  }
  if(full!==preview){
   const original=new Image();pendingFull=original;
   original.decoding='async';original.referrerPolicy=photo.referrerPolicy;
   original.onload=()=>{if(id!==requestId)return;clearTimeout(loadTimer);pendingFull=null;retry.hidden=true;image.src=full;image.hidden=false;status.hidden=true};
   original.onerror=()=>{if(id!==requestId)return;pendingFull=null;originalFailed=true;if(!image.hidden)clearTimeout(loadTimer);retry.hidden=false};
   original.src=full;
  }
  if(!image.hidden&&!pendingFull)clearTimeout(loadTimer);
  warmNeighbors();
 }
 image.addEventListener('load',()=>{if(!pendingFull){clearTimeout(loadTimer);if(!originalFailed)retry.hidden=true}image.hidden=false;status.hidden=true});
 image.addEventListener('error',()=>{image.hidden=true;status.hidden=false;status.textContent='照片暫時無法載入。';retry.hidden=false});
 retry.addEventListener('click',()=>{
  dialog.querySelector('.photo-viewer-close').focus({preventScroll:true});
  image.removeAttribute('src');
  show(current);
 });
 for(const albumLinks of albums.values())albumLinks.forEach((link,index)=>link.addEventListener('click',event=>{
  if(event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  event.preventDefault();links=albumLinks;returnFocus=!event.isTrusted&&document.activeElement?.matches('.gallery-start')?document.activeElement:link;show(index);previousOverflow=document.body.style.overflow;
  document.body.style.overflow='hidden';dialog.showModal();
  if(galleryControls)galleryControls.reset(links.map(photoTitle),current);else dialog.querySelector('.photo-viewer-close').focus();
 }));
 dialog.querySelector('.photo-viewer-close').addEventListener('click',()=>dialog.close());
 dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close()});
 dialog.addEventListener('close',()=>{clearTimeout(loadTimer);for(const img of neighbors.values())img.src='';neighbors.clear();requestId++;if(pendingFull){pendingFull.onload=null;pendingFull.onerror=null;pendingFull=null}document.body.style.overflow=previousOverflow;returnFocus?.focus({preventScroll:true})});
 if(!galleryControls){
  dialog.querySelector('.photo-viewer-prev').addEventListener('click',()=>show(current-1));
  dialog.querySelector('.photo-viewer-next').addEventListener('click',()=>show(current+1));
  dialog.addEventListener('keydown',event=>{
   if(event.altKey||event.ctrlKey||event.metaKey)return;
   if(event.key==='ArrowLeft'){event.preventDefault();show(current-1)}
   if(event.key==='ArrowRight'){event.preventDefault();show(current+1)}
  });
  const stage=dialog.querySelector('.photo-viewer-stage');
  stage.addEventListener('touchstart',event=>{touch=event.touches.length===1?{x:event.touches[0].clientX,y:event.touches[0].clientY}:null},{passive:true});
  stage.addEventListener('touchmove',event=>{if(event.touches.length!==1)touch=null},{passive:true});
  stage.addEventListener('touchcancel',()=>{touch=null},{passive:true});
  stage.addEventListener('touchend',event=>{
   if(!touch||event.touches.length){touch=null;return}
   const point=event.changedTouches[0],dx=point.clientX-touch.x,dy=point.clientY-touch.y;touch=null;
   if(Math.abs(dx)>65&&Math.abs(dx)>Math.abs(dy)*1.5)show(current+(dx<0?1:-1));
  },{passive:true});
 }
})();
