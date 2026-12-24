(()=>{"use strict";
const data={scene:["練習一 ／ 場景","市場快要收攤","先寫市場在哪裡、聽到什麼聲音，以及眼前的人正在做什麼。","平鋪：市場很吵，大家急著回家。","改寫：水果攤收起遮陽傘，熟客還在秤最後兩顆梨。旁邊的麵攤已把瓦斯關了，一個孩子卻拿著空碗站在門口。","換一位視角人物，新增或刪掉一個他聽得見的聲音。確認讀者知道他身在哪裡。","#classical-craft"],
person:["練習二 ／ 人物","同一個人，兩個身份","別急著形容人物，先看看別人怎麼稱呼他、怎麼對待他。","平鋪：店長勢利，員工很委屈。","改寫：早上店長讓清潔工從後門進去。下午得知她是今天來談新合作的代表，他轉身把門扶住，忽然問她要喝什麼。","對照店長前後的稱呼和動作，讓讀者自己看出他的態度。","#classical-craft"],
pace:["練習三 ／ 節奏","一封等了三年的信","等待三年可以一句帶過，收到信的那一刻則值得慢慢寫。","平鋪：她每天等信，等了三年，終於把信打開。","改寫：三年的冬夏在門口斑駁的郵箱上留下痕跡。今日收到陌生寄件人寫的信，她拿著信封站了很久，最後先撥了電話。","把沒有新變化的等待縮短，仔細寫她為什麼先打電話。這通電話會影響什麼？","#wharton-time-between-peaks"],
climax:["練習四 ／ 高潮","一座即將關閉的書店","寫到高潮，讓讀者親眼看到人物怎麼做最難的決定。","平鋪：大家齊心拯救書店，政府終於答應補助。","改寫：補助條件是騰出長桌辦商業活動。店主看見正在桌邊寫功課的孩子，決定放棄一半補助，把書店縮小保留公共桌。","列出接受、拒絕、另提條件三個方案，寫清楚誰承擔代價。最後寫清楚書店因此有了什麼變化。","#domorenovel-plot-study"]};
const select=document.getElementById("practice-topic"),panel=document.getElementById("practice-result");
if(!select||!panel)return;
function line(tag,value,cls){const n=document.createElement(tag);n.textContent=value;if(cls)n.className=cls;return n}
function render(){const d=data[select.value]||data.scene;const els=[line("p",d[0],"eyebrow"),line("h3",d[1]),line("p",d[2]),line("p",d[3],"exercise"),line("p",d[4],"exercise"),line("p","動手寫："+d[5])];const a=line("a","對照來源與方法 →");a.href=d[6];panel.replaceChildren(...els,a)}
select.addEventListener("change",render);render();
})();