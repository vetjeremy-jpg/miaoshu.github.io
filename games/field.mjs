export const field={
 letter:{
  place:"22:40　電報所",
  opening:"你進門時，雨水順著屋簷打在銅盆裡。報務員剛把一只空信封推過來，門外就響起兩聲叩門。一個撐黑傘的人說：「我來領第八封。」奇怪的是，今晚應該知道編號的，只有在你面前的這個人。",
  options:[
   ["先問門外的人","黑傘沒有收。「叫我看電影的人讓我來的。」他一轉身，油紙傘就沒入雨裡。你至少知道，這個編號已經傳到了戲院。","戲院或許不是旁枝。"],
   ["先按住那只信封","你用掌心壓平信封。背面還黏著半張節目單，上頭印著「映後朗讀」。報務員盯著你的手，終於說：「那個環節還沒有取消。」","先別急著相信這只是一封寄丟的信。"]
  ],
  focus:"兩次閃燈，究竟是誰給誰的暗號？",
  confront:[
   {room:1,title:"渡船人說，那是船燈",need:"ferry",proof:["line","window"],ok:"渡船人把菸熄在濕木欄上。「你說得對，船沒離岸。那兩下是我替她回的。她若走到燈塔，戲院的人就會先把朗讀擱下。」",wrong:"他看了一眼：「你這只能說那晚有人經過。要說不是船，得拿得出能分辨從哪裡亮起的證物。」", result:["雙閃不是船燈","渡船人承認替戲院回訊：先延後朗讀。防波堤才是那晚真正走得通的路。"]},
   {room:3,title:"沈梨說，她不過借了鑰匙",need:"keeper",proof:["ticket","sealed","reel"],ok:"沈梨把片盒扣上。「信不是我要藏一輩子的。我只要他們今天別念。」她把一張摺得很小的紙推給你。「你再去看看燈塔的窗沿，有個地方我沒敢寫進簿子。」",wrong:"她用手指把證物推回來。「你證明我在戲院，不等於證明我碰過那封信。」",result:["沈梨改口","她承認藉著交接暫緩取走父親的信；她說燈塔窗沿夾著另一張紙。"]}
  ],
  revisit:{room:2,title:"順著窗沿再摸一次",need:1,result:["被抽走的那張節目單","窗縫裡夾著一張節目單底稿。「映後代讀」下有被刮掉的「待本人同意」。你原本要追的不是竊賊，而是一個不願讓別人決定何時拆信的人。"]}
 },
 screen:{
  place:"23:17　戲院後門",
  opening:"電一回來，銀幕上那道不會動的影子還在。第三排有人站起來，喊了一個三年前失蹤的名字。後門旁有人伸手要拉總開關；你知道，只要燈一亮，剛才看見的東西就沒人能證明了。",
  options:[
   ["請他等等再開燈","那人手停在開關上。一道影子隨他移了一寸，另一道還懸在比門框高的地方。你看清了，兩道影子不像來自同一處。","先比較兩道影子的方向。"],
   ["走到第三排旁邊","喊出名字的人沒有走向銀幕。他把一張沒印票價的座位票攥在手裡，說：「我們以為今晚只是來看電影的。」","第三排不是一般觀眾席。"]
  ],
  focus:"那道影子是為了讓全場看見，還是只給某些人看？",
  confront:[
   {room:1,title:"搬運工堅稱，另一個人就站在側台",need:"ferry",proof:["window","reel"],ok:"他照你說的，重新走一遍。空銀幕上只有一道影子。他在木門邊站了很久，才說：「那晚的第二個人，原來不是從我身後走進去的。」",wrong:"「我沒說自己在觀眾席。」他搖頭。得拿一件能解釋第二道影子從哪來的東西。",result:["側台重走筆錄","搬運工重新走過側台，只投出一道影子。第二道另有來源。"]},
   {room:3,title:"沈梨說，那格影像只是放錯",need:"keeper",proof:["ticket","ledger","sealed"],ok:"她看了證物一眼，沒有再碰片盒。「那不是放錯。我一直沒想好，到底該不該讓第三排的人知道我有這卷。」「去看投影窗後那面玻璃吧，我還留了一樣東西。」",wrong:"「機器怎麼運作，跟我為什麼放那格，是兩回事。」她把證物放回桌上。",result:["放映師的補述","她不是誤放影像；玻璃後還留著一樣和第三排有關的東西。"]}
  ],
  revisit:{room:2,title:"查看反光玻璃後的夾層",need:1,result:["沒有按下去的放映鍵","玻璃後壓著家屬尚未填寫的放映同意單。她安排了影子，卻沒準備在當晚把完整影像硬塞給他們。現在，誰有權開那盞燈，輪到你決定。"]}
 }
};
export function normalizeStory(s){if(!s.story||typeof s.story!=="object")s.story={choice:null,follow:[],revisit:false};return s.story;}
export function challenge(c,s,i,id){
 const item=field[c.id].confront[i],story=normalizeStory(s);
 if(!item||!s.finds.includes(item.need)||!s.finds.includes(id))return null;
 if(!item.proof.includes(id))return false;
 if(!story.follow.includes(i))story.follow.push(i);
 return true;
}
export function canRevisit(c,s){const story=normalizeStory(s);return story.follow.includes(field[c.id].revisit.need);}
export function readyForClosing(c,s){const story=normalizeStory(s);return story.follow.length===field[c.id].confront.length&&story.revisit;}
