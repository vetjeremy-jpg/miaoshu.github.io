'use strict';
(() => {
const $=id=>document.getElementById(id);
function text(tag,value,className){const node=document.createElement(tag);node.textContent=value;if(className)node.className=className;return node;}
function result(id,title,items,warning=false){const out=$(id);out.replaceChildren(text('strong',title,warning?'high':''));if(items.length){const ul=document.createElement('ul');for(const item of items)ul.append(text('li',item));out.append(ul);} }
const norm=value=>value.normalize('NFKC').trim();
const rules=[
 [/(驗證碼|一次性密碼|OTP|短信碼|簡訊碼|安全碼|密碼|passcode|verification code)/iu,'出現密碼或驗證碼相關字詞；不要向對方交付任何秘密。'],
 [/(限時|立即|緊急|最後通知|凍結|停權|停用|逾期|urgent|within\s+\d+)/iu,'出現催促、威脅或期限，用官方管道核實。'],
 [/(轉帳|匯款|付款|解凍金|保證金|刷卡|銀行|金流|pay(?:ment)?|wire transfer)/iu,'出現付款或銀行相關字詞；先核實交易，不付款給陌生對象。'],
 [/(下載|安裝|apk\b|遠端|遠控|共享螢幕|anydesk|teamviewer|VPN|無障礙)/iu,'出現安裝、遠端或權限相關字詞；不要依來訊安裝或授權。'],
 [/(保證獲利|穩賺|高報酬|群組老師|投資群|帶單|解鎖出金|保證賺|金牌老師)/iu,'出現高報酬或投資招攬話術，請查證金融機構是否合法。'],
 [/(客服|檢警|檢察官|公務員|銀行專員|包裹|物流|中獎|退費|退款|補助|普發)/iu,'出現常被冒用的身分或情境，請自行進入官方入口查證。'],
 [/(錄音|視訊|借錢|救急|我是你|AI\s*換臉|深偽|聲音複製)/iu,'涉及聲音、影像或親友急借錢，改用已知電話獨立確認。']
];
const shortHosts=new Set(['bit.ly','tinyurl.com','t.co','reurl.cc','is.gd','cutt.ly','goo.gl','ow.ly','rb.gy']);
function inspectUrl(raw){
 const warning=[];let candidate=raw.replace(/[，。；、！？"'<>\)\]】」]+$/gu,'');
 if(/^www\./i.test(candidate))candidate='https://'+candidate;
 let u;try{u=new URL(candidate);}catch{return ['網址格式無法解析，不能核實其目的地。'];}
 if(!['https:','http:'].includes(u.protocol))return ['非 HTTP/HTTPS 網址，不要直接執行或開啟。'];
 if(u.protocol==='http:')warning.push('網址使用 HTTP，連線不具 HTTPS 的傳輸加密。');
 if(u.username||u.password)warning.push('網址含帳密／@ 結構，顯示資訊可能誤導；請勿操作。');
 const h=u.hostname.toLowerCase().replace(/\.$/,'');
 if(shortHosts.has(h))warning.push('網址屬常見縮網址服務，實際目的地未驗證。');
 if(/^\d{1,3}(?:\.\d{1,3}){3}$/.test(h)||h.includes(':'))warning.push('網址以 IP 位址作為主機，不代表可信身分。');
 if(/(^|\.)xn--/.test(h))warning.push('網址含國際化網域編碼，可能與熟悉字形相似；也可能是合法網址。');
 if(h.split('.').length>5)warning.push('網址有許多子網域，請獨立確認真正服務網域。');
 if(/(?:openai|chatgpt|apple|google|microsoft|line|facebook|instagram|gov\.tw|165\.npa)/i.test(h)&&!['openai.com','chatgpt.com','apple.com','google.com','microsoft.com','line.me','facebook.com','instagram.com','gov.tw'].some(x=>h===x||h.endsWith('.'+x)))warning.push('網址有熟悉品牌或官方字樣，但主機不在列出的常見官方網域範圍。請以官方App確認。');
 if(/[?&](?:token|code|password|key|access_token|auth)=/i.test(u.search))warning.push('網址參數疑似含敏感憑證；不要分享或再次貼上。');
 return warning;
}
function scan(raw){
 const s=norm(raw);if(!s)return {title:'請先輸入內容',items:[],warning:false};
 const items=rules.filter(([re])=>re.test(s)).map(([,msg])=>msg);
 const urls=s.match(/(?:https?:\/\/|www\.)[^\s<>"'，。；、！？]+/giu)||[];
 for(const u of urls.slice(0,20))for(const w of inspectUrl(u))if(!items.includes(w))items.push(w);
 if(/(?:javascript|data|file|hxxps?):\s*\S+/i.test(s))items.push('內容有非一般網頁連結或經偽裝的連結格式，請勿開啟。');
 if(urls.length===0&&/(?:[a-z0-9-]+\.)+[a-z]{2,}/i.test(s))items.push('文字可能含未加通訊協定的網域；未自動開啟或解析，請獨立核對。');
 items.push('未連線至輸入的網址、未查即時黑名單。請以已知的官方入口核實。');
 const count=items.length-1;
 return {title:count?'發現 '+count+' 項可疑或需留意線索':'未命中本頁規則，不代表安全',items,warning:count>0};
}
function phone(raw){
 const s=norm(raw);if(!s)return {title:'請先輸入號碼',items:[],warning:false};
 if(/隱藏|無號碼|未知|anonymous|private|unknown/i.test(s))return {title:'無法核對顯示號碼',items:['隱藏或未知的來電不表示一定是詐騙。不要依陌生來電提供個資，改用已知官方電話核實。'],warning:true};
 if(!/^[+0-9\s().-]+$/.test(s)||((s.match(/\+/g)||[]).length>1)||(/\+/.test(s)&&!s.startsWith('+')))return {title:'格式無法辨識',items:['只支援電話數字、空格、括號、短橫及國際國碼。不能判斷來電身分。'],warning:true};
 const v=s.replace(/[\s().-]/g,'');let items=[],title='格式需獨立確認',warning=false;
 if(/^09\d{8}$/.test(v)){title='符合常見台灣行動電話格式';items.push('十碼 09 開頭；只確認格式，沒有身分或業者查詢。');}
 else if(/^\+8869\d{8}$/.test(v)){title='符合常見 +886 台灣行動號碼格式';items.push('國際格式通常省略前導 0。顯示 +886 仍可能是偽冒來話。');}
 else if(/^0[2-8]\d{7,8}$/.test(v)){title='可能是台灣市話格式';items.push('僅檢查常見長度，未驗證實際區碼或是否存在。');}
 else if(/^\+8860/.test(v)){title='國際格式可能多了前導零';items.push('台灣 +886 國碼之後通常省略國內前導 0，請確認來源。');warning=true;}
 else if(/^\+[1-9]\d{6,14}$/.test(v)){title='可能是國際電話格式';const c=[['886','台灣'],['852','香港'],['853','澳門'],['81','日本'],['82','韓國'],['86','中國大陸'],['65','新加坡'],['44','英國'],['1','北美編號區']].find(([n])=>v.startsWith('+'+n));items.push(c?'可能的國碼：'+c[1]+'（僅依前綴判讀）':'不在本站常見國碼清單，無法判斷地區。');}
 else if(['165','110','119'].includes(v)){title='符合台灣常見公共服務短碼格式';items.push('顯示短碼也可能遭偽冒；應由本人主動從可信裝置撥打。');}
 else {title='非本站可辨識的常見格式';warning=true;items.push('可能是特殊門號、分機、號碼缺漏或其他國家格式，不能據此認定詐騙。');}
 items.push('不查詢持有人、實際所在位置或詐騙名單。即使格式正常，也必須獨立查證。');return {title,items,warning};
}
$('scan-button').addEventListener('click',()=>{const r=scan($('message').value);result('message-result',r.title,r.items,r.warning);});
$('phone-button').addEventListener('click',()=>{const r=phone($('phone').value);result('phone-result',r.title,r.items,r.warning);});
for(const [button,input,out] of [['clear-message','message','message-result'],['clear-phone','phone','phone-result']])$(button).addEventListener('click',()=>{$(input).value='';$(out).replaceChildren();$(input).focus();});
window.addEventListener('pagehide',()=>{for(const id of ['message','phone','query'])$(id).value='';for(const id of ['message-result','phone-result'])$(id).replaceChildren();});
const checks=[...$('checks').querySelectorAll('input')];
const update=()=>{const count=checks.filter(x=>x.checked).length;$('progress').value=count;$('check-progress').textContent='已完成 '+count+' / '+checks.length+' 項（自我回報，非正式安全評級）';};
checks.forEach(x=>x.addEventListener('change',update));$('clear-checks').addEventListener('click',()=>{checks.forEach(x=>x.checked=false);update();});update();
let kb=[];
const safeSources=new Set(['165.npa.gov.tw','165dashboard.tw','www.cib.npa.gov.tw','www.ncc.gov.tw','www.cisa.gov','help.openai.com','support.google.com','support.apple.com','support.microsoft.com','docs.github.com','www.facebook.com','help.instagram.com','help.line.me','srt.facebook.com','consumer.ftc.gov']);
function renderKB(){
 const q=norm($('query').value).toLowerCase().split(/\s+/).filter(Boolean);const cat=$('category').value;
 const rows=kb.filter(x=>(!cat||x.category===cat)&&q.every(w=>[x.title,x.category,x.summary,...x.tags,...x.steps].join(' ').toLowerCase().includes(w)));
 $('kb-results').replaceChildren();$('kb-state').textContent='顯示 '+rows.length+' / '+kb.length+' 篇公開知識；查核資料日期見各篇。';
 for(const row of rows){
  const article=text('article','','panel');article.append(text('p',row.category,'kb-category'),text('h3',row.title),text('p',row.summary));
  const ol=document.createElement('ol');for(const step of row.steps)ol.append(text('li',step));article.append(ol,text('p','來源查核：'+row.checked,'fine'));
  for(const source of row.sources){let u;try{u=new URL(source.url);}catch{continue;}if(u.protocol!=='https:'||!safeSources.has(u.hostname))continue;
    const a=text('a',source.label+' ↗','text-link');a.href=u.href;a.target='_blank';a.rel='noopener noreferrer';article.append(a,document.createElement('br'));}
  $('kb-results').append(article);
 }
 if(!rows.length)$('kb-results').append(text('p','未找到對應知識，請改用較短的關鍵字，或查閱165。'));
}
async function loadKB(){ $('kb-retry').hidden=true;$('kb-state').textContent='正在讀取公開知識檔…';try{
 const response=await fetch('./knowledge.json',{credentials:'omit',referrerPolicy:'no-referrer'});if(!response.ok)throw Error('Unavailable');
 const data=await response.json();if(data.version!==1||!Array.isArray(data.articles))throw Error('Invalid');
 kb=data.articles;$('category').replaceChildren(new Option('全部主題',''));for(const c of [...new Set(kb.map(x=>x.category))])$('category').append(new Option(c,c));renderKB();
 }catch{$('kb-state').textContent='知識庫暫時無法讀取，其他檢查與應變區仍可使用。';$('kb-retry').hidden=false;} }
$('query').addEventListener('input',renderKB);$('category').addEventListener('change',renderKB);$('kb-retry').addEventListener('click',loadKB);loadKB();
})();