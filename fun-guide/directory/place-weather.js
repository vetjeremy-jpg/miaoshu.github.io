// Query only the publicly listed point (never the visitor's location).
const modelUrl='https://api.open-meteo.com/v1/forecast';
const codes={0:'晴朗',1:'大致晴朗',2:'局部多雲',3:'陰天',45:'有霧',48:'霧淞',51:'毛毛雨',53:'毛毛雨',55:'毛毛雨',56:'凍毛雨',57:'凍毛雨',61:'小雨',63:'中雨',65:'大雨',66:'凍雨',67:'凍雨',71:'小雪',73:'中雪',75:'大雪',77:'雪粒',80:'陣雨',81:'陣雨',82:'強陣雨',85:'陣雪',86:'強陣雪',95:'雷雨',96:'雷雨夾冰雹',99:'雷雨夾冰雹'};
const cache=new Map();
export function ratingBand(rating){
 if(typeof rating!=='number'||!Number.isFinite(rating)||rating<1||rating>5)return null;
 const display=Math.round(rating*10);
 return display>=44?'red':display>=37?'yellow':'green';
}
function valid(n){return typeof n==='number'&&Number.isFinite(n)}
export function describeWeather(j){
 const c=j.current,d=j.daily;
 if(!c||!d||!valid(c.temperature_2m)||!Array.isArray(d.time)||!valid(d.temperature_2m_min?.[0])||!valid(d.temperature_2m_max?.[0])||!valid(d.precipitation_probability_max?.[0])||d.precipitation_probability_max[0]<0||d.precipitation_probability_max[0]>100||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(c.time))throw Error('資料不完整');
 return {now:Math.round(c.temperature_2m),condition:codes[c.weather_code]||'天氣預報',min:Math.round(d.temperature_2m_min[0]),max:Math.round(d.temperature_2m_max[0]),rain:Math.round(d.precipitation_probability_max[0]),time:c.time.replace('T',' '),day:d.time[0],tomorrow:valid(d.temperature_2m_min?.[1])&&valid(d.temperature_2m_max?.[1])&&valid(d.precipitation_probability_max?.[1])?{min:Math.round(d.temperature_2m_min[1]),max:Math.round(d.temperature_2m_max[1]),rain:Math.round(d.precipitation_probability_max[1])}:null};
}
async function fetchWeather(lat,lon){
 const key=lat+','+lon,old=cache.get(key);
 if(old&&Date.now()-old.at<600000)return old.data;
 const q=new URLSearchParams({latitude:lat,longitude:lon,current:'temperature_2m,weather_code',daily:'temperature_2m_min,temperature_2m_max,precipitation_probability_max',timezone:'Asia/Taipei',forecast_days:'2'});
 const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),8000);
 try{
  const res=await fetch(modelUrl+'?'+q,{credentials:'omit',referrerPolicy:'no-referrer',signal:ctrl.signal});
  if(!res.ok)throw Error('天氣查詢失敗');
  const data=describeWeather(await res.json());
  if(cache.size>=32)cache.delete(cache.keys().next().value);
  cache.set(key,{at:Date.now(),data});return data;
 }finally{clearTimeout(timer)}
}
export function addPlaceWeather(container,r){
 if(!valid(r.lat)||!valid(r.lon)||r.lat<20||r.lat>27||r.lon<117||r.lon>124||container.querySelector('.place-weather'))return;
 const box=document.createElement('section');box.className='place-weather';box.setAttribute('aria-label','附近天氣預報');
 box.style.cssText='margin:12px 0;padding:12px 14px;border-radius:10px;border:1px solid #e1d8c9;background:#faf6ee;color:#3d3a33';
 const head=document.createElement('strong');head.textContent='附近天氣';
 const status=document.createElement('p');status.setAttribute('role','status');status.style.cssText='margin:6px 0;font-size:15px;line-height:1.6';status.textContent='讀取附近天氣…';
 const small=document.createElement('small');small.style.cssText='font-size:12px;color:#62594d';small.append('模式預報 · ');
 const a=document.createElement('a');a.href='https://open-meteo.com/';a.target='_blank';a.rel='noopener noreferrer';a.textContent='Open-Meteo';small.append(a);
 box.append(head,status,small);container.append(box);
 fetchWeather(r.lat.toFixed(2),r.lon.toFixed(2)).then(v=>{
  if(!box.isConnected)return;
  status.textContent=v.condition+' '+v.now+'°C｜今日 '+v.min+'–'+v.max+'°C｜今日最高降雨機率 '+v.rain+'%';
  if(v.tomorrow){const p=document.createElement('p');p.style.cssText='margin:4px 0 6px;font-size:14px';p.textContent='明日 '+v.tomorrow.min+'–'+v.tomorrow.max+'°C｜最高降雨機率 '+v.tomorrow.rain+'%';box.insertBefore(p,small)}
  small.append(' · '+v.time+'（臺灣時間）');
 }).catch(()=>{if(box.isConnected)status.textContent='天氣暫時無法取得，稍後再試。'})
}
