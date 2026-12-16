function box(c,fill,x,y,w,h){c.fillStyle=fill;c.fillRect(x,y,w,h)}
function poly(c,fill,points,stroke){
 c.beginPath();c.moveTo(points[0][0],points[0][1]);for(let i=1;i<points.length;i++)c.lineTo(points[i][0],points[i][1]);c.closePath();c.fillStyle=fill;c.fill();
 if(stroke){c.strokeStyle=stroke;c.stroke()}
}
function rule(c,color,x,y,X,Y){c.strokeStyle=color;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()}
// The perspective is scenery only. The two timing lanes remain perfectly horizontal.
export function drawStation(c,w,h){
 const sky=c.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#081421');sky.addColorStop(.46,'#334956');sky.addColorStop(1,'#152431');box(c,sky,0,0,w,h);
 for(let i=0;i<29;i++){
  const X=w*(i/29), H=h*(.027+(i*19%27)*.002);
  box(c,i%2?'#203846':'#263f4d',X,h*.37-H,w*.034,H);
  if(i%3!==2)for(let q=0;q<4;q++)box(c,q%2?'#ccad7763':'#a9d0e654',X+q*w*.007,h*.365-H*.55,Math.max(1,w*.004),1.4);
 }
 poly(c,'#263847',[[0,h*.065],[w,h*.242],[w,h*.33],[0,h*.238]],'#0f171e');
 poly(c,'#152733',[[0,0],[w,h*.225],[w,h*.259],[0,h*.14]],'#536776');
 poly(c,'#3a4e59',[[0,h*.124],[w,h*.244],[w,h*.255],[0,h*.159]]);
 poly(c,'#c9deeb99',[[0,h*.164],[w,h*.255],[w,h*.261],[0,h*.181]]);
 const iw=Math.max(64,w/10);
 for(let i=0;i<=w/iw;i++){
  const p=i*iw+iw*.36,n=p/w,y=h*(.158+n*.103),foot=h*(.434-n*.064),s=Math.max(4,9-n*5);
  poly(c,'#4d5e64',[[p-s,y],[p+s,y+2],[p+s,foot],[p-s,foot+3]],'#233a43');
  box(c,'#8c9999',p+s-2,y,2,foot-y);
  if(i%2===0)rule(c,'#fff1bfaa',p-11,y+4,p+7,y+6);
 }
 const platform=c.createLinearGradient(0,h*.345,0,h*.47);
 platform.addColorStop(0,'#354752');platform.addColorStop(.58,'#58676b');platform.addColorStop(1,'#3a464c');
 poly(c,platform,[[0,h*.404],[w,h*.354],[w,h*.407],[0,h*.463]]);
 rule(c,'#e8c786b9',0,h*.443,w,h*.396);rule(c,'#e8cc956a',0,h*.447,w,h*.401);
 for(let X=13;X<w;X+=Math.max(24,w*.053)){
  const Y=h*(.439-X/w*.047);
  rule(c,'#ccb38b47',X,Y,X+4,Y-.3);
 }
 for(const f of [.47,.73]){
  const y=h*f,t=h*.079;
  box(c,'#172730',0,y-t,w,t*2.46);box(c,'#2c414a',0,y+t*1.18,w,h*.013);
  for(let i=-1;i<w/19;i++){
   const k=i*19;poly(c,i%3===0?'#44545a':'#354750',[[k,y-t*.69],[k+5,y-t*.69],[k+12,y+t*.89],[k+4,y+t*.89]]);
  }
  for(const q of [-.41,.66]){
   rule(c,'#101b21',0,y+t*q+2,w,y+t*q+2);rule(c,'#829ca5',0,y+t*q,w,y+t*q);
  }
  poly(c,'#414f56',[[0,y+t*1.32],[w,y+t*1.32],[w,y+t*1.65],[0,y+t*2.13]]);
  rule(c,'#f4cd7973',0,y+t*1.39,w,y+t*1.39);
 }
 rule(c,'#bbd5e342',0,h*.935,w,h*.926);
 for(let j=0;j<49;j++){
  const X=(j*67.41)%w,Y=h*(.34+((j*39)%51)*.012);
  rule(c,j%4?'#d6e9ee12':'#c4dce333',X,Y,X+7+j%16,Y);
 }
}
const palette=[['#dde6e9','#8a9da5','#426a85','#1f3446','#ffedc9'],['#cedcdb','#729297','#398577','#163a43','#d9fff6']];
export function drawTrain(c,start,y,length,H,lane){
 const [silver,side,stripe,glass,light]=palette[lane];
 const L=Math.max(48,length),nose=Math.min(H*.61,L*.21), D=Math.min(H*.23,L*.12);
 const A=y-H*.46,B=y+H*.46,E=start+L;
 c.lineWidth=1;
 poly(c,'#08131bb8',[[start-12,B],[E+16,B],[E+26,B+H*.24],[start-9,B+H*.30]]);
 // Three visible surfaces: roof, sculpted front, and passenger side.
 poly(c,silver,[[start+nose,A],[E-D,A],[E+4,A+D],[start+5,A+D+H*.19]],'#bccfd3');
 const metal=c.createLinearGradient(0,A,0,B);
 metal.addColorStop(0,silver);metal.addColorStop(.23,side);metal.addColorStop(.56,side);metal.addColorStop(1,'#536871');
 poly(c,metal,[[start+5,A+D+H*.17],[E+4,A+D],[E+4,B-H*.10],[start+6,B]],'#445760');
 poly(c,stripe,[[start+2,y+H*.14],[E+4,y+H*.06],[E+4,y+H*.18],[start+5,y+H*.23]]);
 c.beginPath();c.moveTo(start+nose,A);c.quadraticCurveTo(start+1,A+H*.09,start-6,y+H*.09);
 c.quadraticCurveTo(start-7,B-H*.03,start+6,B);
 c.lineTo(start+nose*.85,y+H*.25);c.lineTo(start+nose*1.14,A+D);c.closePath();c.fillStyle=silver;c.fill();c.strokeStyle='#718b9a';c.stroke();
 poly(c,glass,[[start+nose*.64,A+H*.16],[start+nose*1.15,A+H*.22],[start+nose*.8,y+H*.034],[start+1,y+H*.065]]);
 poly(c,'#638ba3b8',[[start+nose*.64,A+H*.18],[start+nose*1.03,A+H*.23],[start+nose*.45,A+H*.275]]);
 rule(c,'#f1fcff88',start+nose*1.18,A+D+H*.045,E-5,A+D-H*.014);
 rule(c,'#22394494',start+8,B-H*.068,E+2,B-H*.143);
 const stride=Math.max(12,Math.min(30,L*.19));
 for(let q=start+nose+3,i=0;q<E-8;q+=stride,i++){
  const W=Math.min(stride*.74,E-q-4),Y=A+D+H*.13;
  if(i%4===2){box(c,'#718794',q,Y-H*.035,W,H*.47);box(c,glass,q+2,Y+1,Math.max(1,W-4),H*.22);}
  else{box(c,'#071822ad',q-1,Y-1,W+2,H*.22+2);box(c,glass,q,Y,W,H*.22);box(c,i%3?'#acccd398':'#ffe3afaa',q+1.2,Y+2,Math.max(1,W-3),H*.112);}
 }
 box(c,light,start-4,y+H*.15,4,Math.max(2,H*.068));box(c,light,start+3,y+H*.2,3,Math.max(2,H*.052));
 poly(c,lane?'#a5eec43f':'#fbe3a537',[[start-3,y+H*.19],[start-H*.74,y+H*.53],[start-10,y+H*.59]]);
 c.lineWidth=1;
}
