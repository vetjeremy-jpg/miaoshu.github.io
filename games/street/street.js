import {headVertices,headTriangles} from './head-mesh.mjs?v=skin4';
const $=id=>document.getElementById(id), canvas=$('scene'), gl=canvas.getContext('webgl',{antialias:true,alpha:false});
if(!gl){$('summary').textContent='這台裝置沒有開啟 WebGL，無法顯示 3D 街區。可以回遊戲館選其他遊戲。';$('go').hidden=true;throw Error('WebGL unavailable');}
const vert='attribute vec3 p,c; uniform vec3 eye; uniform vec2 view; uniform float aspect; varying vec3 color; varying float dep; varying vec3 wp; void main(){vec3 d=p-eye;float x=d.x*cos(view.x)-d.z*sin(view.x);float z=d.z*cos(view.x)+d.x*sin(view.x);float y=d.y*cos(view.y)-z*sin(view.y);z=z*cos(view.y)+d.y*sin(view.y);float clipZ=c.g<.02?z*.99985:z*1.002-.13;gl_Position=vec4(x*1.22/aspect,y*1.22,clipZ,z);color=c;dep=z;wp=p;}';
const frag=`precision highp float;
varying vec3 color; varying float dep; varying vec3 wp; uniform float localPass; uniform vec2 feet;
float noise(vec2 p){vec2 i=floor(p), f=fract(p);f=f*f*(3.-2.*f);
vec4 n=fract(vec4(dot(i,vec2(.2167,.4321)))+vec4(0.,.2167,.4321,.6488));n=fract(n*(n+12.83)*(n+7.17));
return mix(mix(n.x,n.y,f.x),mix(n.z,n.w,f.x),f.y);}
void main(){if(color.g<.02){
 vec3 skyDir=normalize(vec3(wp.x,max(.0,wp.y),wp.z));float elev=skyDir.y;
 vec3 sky=mix(vec3(.19,.24,.28),vec3(.032,.071,.13),smoothstep(.03,.79,elev));
 vec2 uv=skyDir.xz*8.+vec2(elev*11.,elev*4.);
 float c1=noise(uv*.45)+noise(uv*1.1)*.32;
 float cloud=smoothstep(.65,1.05,c1)*(1.-smoothstep(.21,.84,elev));
 sky=mix(sky,vec3(.27,.31,.34),cloud*.30);
 float md=length(skyDir-normalize(vec3(.34,.47,1.)));
 sky+=vec3(.135,.15,.17)*(1.-smoothstep(.018,.21,md));
 gl_FragColor=vec4(sky,1.);return;
 }
 float fog=smoothstep(4.,65.,dep); vec3 c=color;
if(localPass<.5||localPass>1.5){float p=noise(wp.xz*.7); float fb=noise(wp.xz*18.+wp.y*11.);
float lanternZ=mod(wp.z+9.,14.)-7.;
float lanternX=abs(wp.x)-7.7;
float falloff=1./(1.+.19*(lanternX*lanternX+lanternZ*lanternZ)+.045*pow(wp.y-3.7,2.));
if(wp.y<.13){float water=smoothstep(.27,.59,p+noise(wp.xz*3.)*.27);
float crossLane=abs(wp.x)-6.5;float strip=1./(1.+crossLane*crossLane*.27);float lamp=1./(1.+lanternZ*lanternZ*.11);
vec3 reflected=mix(vec3(.14,.43,.57),vec3(.73,.32,.097),smoothstep(-2.,2.,wp.x));
c=c*(.44+.20*fb)+reflected*strip*lamp*water*(.49+.27*fb);
vec2 sd=(wp.xz-feet)*vec2(1.7,1.15);c*=1.-.56*(1.-smoothstep(.026,.51,dot(sd,sd))); }
else if(localPass<.5 && max(c.r,max(c.g,c.b))<.60 && wp.y>1.7){
float mortar=smoothstep(.035,.055,fract(wp.y*5.));c*=.84+.16*fb+.13*mortar*(.55+p);
}
vec3 key=mix(vec3(.74,.92,1.07),vec3(1.19,.94,.70),smoothstep(-9.,9.,wp.x));
if(localPass>1.5){
 float weave=noise(wp.xz*76.+wp.y*93.);
 float rust=smoothstep(.03,.15,c.r-c.g)*(1.-smoothstep(.32,.46,c.g));
 c*=mix(1.,.92+.16*weave,rust);
 // The moving coat and face respond to the street lights rather than to wall grain.
 vec3 rim=mix(vec3(.06,.115,.16),vec3(.19,.109,.054),smoothstep(-3.,3.,wp.x));
 c+=rim*pow(falloff,1.5)*(.36+.27*weave);
}
c=mix(c*key*(.786+.35*falloff),vec3(.14,.205,.246),fog*.92);
}else{
 float skin=smoothstep(.07,.13,c.r-c.g);
 float fine=noise(wp.xy*124.+wp.z*77.);
 float brushed=noise(vec2(wp.x*290.,wp.z*36.+wp.y*77.));
 vec3 cold=vec3(.13,.205,.28)*(.16+.36*noise(vec2(wp.z*4.,wp.x*13.+wp.y*7.)));
 vec3 warm=vec3(.104,.052,.021)*smoothstep(1.08,1.53,wp.z);
 c=c*mix(.92+.12*brushed,.93+.13*fine,skin)+cold*(1.-skin*.78)+warm*(.50+skin*.62);
}
gl_FragColor=vec4(pow(max(c,vec3(0.)),vec3(.97)),1.);}`;
function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
const pr=gl.createProgram();gl.attachShader(pr,shader(gl.VERTEX_SHADER,vert));gl.attachShader(pr,shader(gl.FRAGMENT_SHADER,frag));gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pr));gl.useProgram(pr);
const P=gl.getAttribLocation(pr,'p'), C=gl.getAttribLocation(pr,'c'), U=n=>gl.getUniformLocation(pr,n), eye=U('eye'),view=U('view'),aspect=U('aspect'), localPass=U('localPass'),feet=U('feet');gl.enableVertexAttribArray(P);gl.enableVertexAttribArray(C);gl.enable(gl.DEPTH_TEST);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), lerp=(a,b,t)=>a+(b-a)*t;
let seed=4632;const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
function panel(out,p,q,s,t,c,k=1){for(const v of [p,q,s,p,s,t])out.push(...v,...c.map(a=>a*k));}
function box(o,x,y,z,w,h,d,c){
 const a=[x,y,z],b=[x+w,y,z],f=[x+w,y+h,z],e=[x,y+h,z],g=[x,y,z+d],i=[x+w,y,z+d],j=[x+w,y+h,z+d],k=[x,y+h,z+d];
 panel(o,a,b,f,e,c,.76);panel(o,g,i,j,k,c,.95);panel(o,a,g,k,e,c,.68);panel(o,b,i,j,f,c,.86);panel(o,e,f,j,k,c,1.17);panel(o,a,b,i,g,c,.49);
}
const staticMesh=[], S=staticMesh, solids=[];
function solid(x,z,w,d){solids.push([x,z,w,d]);}
box(S,-80,-.29,-68,160,.25,140,[.12,.19,.23]);

for(let z=-44;z<55;z+=4)box(S,-.055,-.026,z,.11,.009,1.75,[.34,.36,.35]);
for(const x of [-8.6,7.4]){box(S,x,-.03,-51,1.2,.16,105,[.23,.29,.31]);for(let z=-49;z<52;z+=.8)box(S,x,.131,z,1.19,.012,.025,[.14,.21,.24]);}
function building(x,z,w,d,h,kind){
 const colors=[[.27,.33,.36],[.31,.315,.34],[.31,.27,.28],[.22,.31,.35]];
 const c=colors[kind];solid(x,z,w,d);box(S,x,0,z,w,h,d,c);box(S,x-.08,h-.075,z-.08,w+.16,.22,d+.16,[.37,.42,.44]);
 const shop=.37+r()*.27;
 for(let y=2.2;y<h-1;y+=1.58){
  box(S,x-.025,y-.21,z-.045,w+.05,.06,d+.09,[.41,.44,.45]);
  for(let i=.37;i<w-.85;i+=1.24){const a=r();const col=a>.73?[.78,.54,.28]:[.13,.27+a*.14,.34+a*.17];for(const zz of [z-.027,z+d+.007]){box(S,x+i-.069,y-.07,zz,.88,1.03,.012,[.1,.14,.17]);box(S,x+i,y,zz-.006,.73,.89,.031,col);box(S,x+i+.34,y,zz-.018,.045,.89,.06,[.21,.26,.28]);}}
  for(let i=.46;i<d-.9;i+=1.3){const a=r();for(const xx of [x-.039,x+w+.003])box(S,xx,y,z+i,.037,.9,.72,a>.8?[.69,.46,.26]:[.11,.23+a*.15,.30+a*.21]);}
 }
 for(let i=.3;i<d-1;i+=1.45){
  const side=x<0?x+w+.01:x-.049;box(S,side,.15,z+i,.038,1.48,1.12,[.11,shop*.6,shop*.76]);
  box(S,side-.08,1.63,z+i,.2,.13,1.11,kind===2?[.77,.37,.26]:[.37,.69,.67]);
 }
}
for(let i=0;i<10;i++){let z=i*9-43+(r()-.5)*1.7;building(-15.5-r()*2,z,5.2+r()*2,5.6+r()*1.4,5+r()*10,i%4);building(9.2+r()*1.5,z-3,6+r()*3,5.2+r()*1.7,6+r()*12,(i+1)%4);}
for(let i=0;i<30;i++){const x=r()*110-55,z=45+r()*34;box(S,x,0,z,3+r()*8,8+r()*17,2+r()*5,[.17,.27,.34]);}
for(const z of [-30,-16,-3,11,25,37]) for(const x of [-7.8,7.7]){
 box(S,x,0,z,.084,3.75,.084,[.22,.28,.29]);box(S,x-.18,3.6,z-.125,.44,.125,.25,[.82,.95,.83]);
 for(let i=0;i<5;i++)box(S,x-.2+(r()-.5)*1.9,-.02,z+(r()-.5)*2.9,.72,.006,.2,[.19,.30,.30]);
}
function leaf(o,x,y,z,rad,c){
 const at=(j,k)=>{let a=j*2*Math.PI/7,b=(k/4-.5)*Math.PI;return[x+Math.cos(a)*Math.cos(b)*rad,y+Math.sin(b)*rad*1.12,z+Math.sin(a)*Math.cos(b)*rad];};
 for(let k=0;k<4;k++)for(let j=0;j<7;j++)panel(o,at(j,k),at(j+1,k),at(j+1,k+1),at(j,k+1),c,.70+.47*k/4+.13*Math.cos(j));
}
for(const z of [-21,-6,8,22,35]) for(const x of [-6.9,7.1]){
 box(S,x,0,z,.23,2.65,.25,[.27,.21,.16]);
 for(let i=0;i<13;i++){const g=r(),vx=x-.9+r()*1.8,vz=z-.9+r()*1.8,vy=1.94+r()*1.45;leaf(S,vx,vy,vz,.36+r()*.35,[.12+g*.09,.23+g*.14,.19+g*.10]);}
}
function taper(o,x,z,rows,c){
 const rings=rows.map(([y,wx,zmin,zmax,rr])=>[
 [x-wx+rr,y,z+zmin],[x+wx-rr,y,z+zmin],[x+wx,y,z+zmin+rr],[x+wx,y,z+zmax-rr],
 [x+wx-rr,y,z+zmax],[x-wx+rr,y,z+zmax],[x-wx,y,z+zmax-rr],[x-wx,y,z+zmin+rr]
 ]);
 const shades=[.8,1,.88,.97,.77,.9,.69,.92];
 const last=rings.at(-1);
 for(let j=0;j<rings.length-1;j++)for(let i=0;i<8;i++){const n=(i+1)%8;panel(o,rings[j][i],rings[j][n],rings[j+1][n],rings[j+1][i],c,shades[i]*(j===0?.78:j===2?1.16:1));}
 for(let i=1;i<7;i++)panel(o,last[0],last[i],last[i+1],last[i+1],c,1.28);
}
function tire(o,x,y,z,c){
 const N=12;
 for(let j=0;j<N;j++){ const A=j/N*Math.PI*2,B=(j+1)/N*Math.PI*2;
 const p=(a,t,r)=>[x+t,y+Math.cos(a)*r,z+Math.sin(a)*r];
 panel(o,p(A,0,.345),p(B,0,.345),p(B,.2,.345),p(A,.2,.345),c,.74+.18*Math.cos(A));
 for(const k of [0,.2]){
 panel(o,p(A,k,.345),p(B,k,.345),p(B,k,.195),p(A,k,.195),c,.82+.22*Math.cos(A));
 panel(o,p(A,k,.195),p(B,k,.195),p(B,k,.063),p(A,k,.063),[.28,.30,.31],.76+.26*Math.cos(A));
 }
 }
}
function van(x,z,c){
 solid(x,z,1.95,3.9);
 const center=x+.975;
 for(const wx of [x-.05,x+1.82])for(const wz of [.68,3.07])tire(S,wx,.35,z+wz,[.085,.10,.11]);
 taper(S,center,z,[[.31,.77,.12,3.86,.19],[.55,.98,.00,3.93,.18],[.82,.96,.055,3.89,.16],[.97,.89,.17,3.78,.16]],c);
 taper(S,center,z,[[.91,.77,.68,3.37,.18],[1.18,.73,.90,3.22,.15],[1.49,.64,1.12,3.08,.13]],[.123,.245,.303]);
 taper(S,center,z,[[1.47,.66,1.10,3.1,.13],[1.55,.64,1.14,3.08,.16]],c);
 box(S,x+.12,.51,z+.003,1.72,.066,.055,[.37,.39,.39]);
 box(S,x+.44,.61,z-.013,1.07,.115,.045,[.08,.12,.14]);
 box(S,x+.81,.45,z-.016,.31,.102,.047,[.53,.54,.46]);
 for(const j of [.19,1.47]){
 box(S,x+j,.72,z+.032,.28,.106,.055,[.79,.83,.75]);
 box(S,x+j,.68,z+3.87,.27,.113,.05,[.63,.20,.13]);
 }
 for(const j of [x-.035,x+1.95]){box(S,j,.72,z+.80,.028,.027,2.6,[.37,.43,.45]);box(S,j,.84,z+1.5,.064,.043,.17,[.56,.61,.60]);box(S,j,1.03,z+1.07,.108,.105,.18,c);}
}
van(-5.4,2,[.28,.43,.48]);van(3.8,14,[.46,.29,.29]);van(-5.7,24,[.28,.36,.42]);van(3.9,-7,[.32,.36,.28]);
for(const [x,z] of [[2,4],[-2,15],[1,26],[-5,-8],[-2,-15]]){solid(x,z,.88,.88);box(S,x,0,z,.88,.88,.88,[.34,.32,.25]);for(let n=0;n<3;n++)box(S,x-.03,.13+n*.27,z-.025,.95,.048,.93,[.43,.41,.32]);}
box(S,-100,-2,-100,200,102,200,[.015,.012,.03]);
const stat=gl.createBuffer(), dyn=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,stat);const staticVertexCount=S.length/6;gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(S),gl.STATIC_DRAW);S.length=0;
function bind(b){gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.vertexAttribPointer(P,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(C,3,gl.FLOAT,false,24,12);}
let quality=(matchMedia('(pointer:coarse)').matches?.83:1.08), frameEMA=16.7, samples=0, turnX=0,turnY=0,motion=0, stride=0, vx=0,vz=0;
// Compact fixed buffers: generate capsule rings once per joint, with no per-face arrays.
const NS=8, NR=5, ringXYZ=new Float32Array((NR+1)*NS*3);
const sin8=Float32Array.from({length:NS},(_,j)=>Math.sin(j/NS*Math.PI*2));
const cos8=Float32Array.from({length:NS},(_,j)=>Math.cos(j/NS*Math.PI*2));
const ring=Float32Array.from({length:NR+1},(_,i)=>Math.sin(i/NR*Math.PI));
const axis=Float32Array.from({length:NR+1},(_,i)=>(1-Math.cos(i/NR*Math.PI))*.5);
const lighting=Float32Array.from({length:NS*NR},(_,i)=>.72+.28*Math.sin((i%NS+.5)/NS*6.283+1.0)+.22*Math.sin((Math.floor(i/NS)+.5)/NR*3.14));
const model={arr:new Float32Array(47*NS*NR*36+headTriangles.length*6),n:0}, hand={arr:new Float32Array(32*NS*NR*36),n:0};
gl.bindBuffer(gl.ARRAY_BUFFER,dyn);gl.bufferData(gl.ARRAY_BUFFER,model.arr.byteLength,gl.DYNAMIC_DRAW);
const mViews=new Map(), hViews=new Map();
function submit(o,views){
 let view=views.get(o.n);if(!view){view=o.arr.subarray(0,o.n);views.set(o.n,view);}
 gl.bufferSubData(gl.ARRAY_BUFFER,0,view);gl.drawArrays(gl.TRIANGLES,0,o.n/6);
}
function pod(o,a,b,r1,r2,c,rs=1){
 const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],d=Math.hypot(dx,dy,dz)||1,ux=dx/d,uy=dy/d,uz=dz/d;
 let vx=uz,vz=-ux;if(Math.hypot(vx,vz)<.05){vx=1;vz=0;}
 const n=Math.hypot(vx,vz);vx/=n;vz/=n;
 const wx=uy*vz,wy=uz*vx-ux*vz,wz=-uy*vx;
 for(let i=0;i<=NR;i++){
  const R=ring[i]*(r1+(r2-r1)*i/NR), stretch=axis[i];
  const X=a[0]+dx*stretch,Y=a[1]+dy*stretch,Z=a[2]+dz*stretch;
  for(let j=0;j<NS;j++){
   const q=cos8[j]*R,k=sin8[j]*R*rs, u=(i*NS+j)*3;
   ringXYZ[u]=X+vx*q+wx*k;ringXYZ[u+1]=Y+wy*k;ringXYZ[u+2]=Z+vz*q+wz*k;
  }
 }
 const arr=o.arr; let ptr=o.n, r,g,bk;
 function v(n){arr[ptr++]=ringXYZ[n];arr[ptr++]=ringXYZ[n+1];arr[ptr++]=ringXYZ[n+2];arr[ptr++]=r;arr[ptr++]=g;arr[ptr++]=bk;}
 for(let i=0;i<NR;i++)for(let j=0;j<NS;j++){
  const a=(i*NS+j)*3,b=(i*NS+(j+1)%NS)*3,l=lighting[i*NS+j];r=c[0]*l;g=c[1]*l;bk=c[2]*l;
  v(a);v(b);v(b+NS*3);v(a);v(b+NS*3);v(a+NS*3);
 }
 o.n=ptr;
}
// Render-only meshes; the simulation and its controls are unchanged.
const shapeScratch=new Float32Array(16*12*3), headScratch=new Float32Array(headVertices.length);
function ringsMesh(o,at,rings,col,paint){
 const N=16, a=shapeScratch;
 for(let i=0;i<rings.length;i++){
  const [y,xs,front,back,shift=0]=rings[i];
  for(let j=0;j<N;j++){
   const t=j/N*6.2831853, co=Math.cos(t), [x,Y,z]=at(Math.sin(t)*xs,y,shift+co*(co>0?front:back));
   a.set([x,Y,z],3*(i*N+j));
  }
 }
 let n=o.n;
 for(let i=0;i<rings.length-1;i++)for(let j=0;j<N;j++){
  const k=i*N+j,l=i*N+(j+1)%N, theta=(j+.5)/N*6.2831853;
  const light=.72+.21*Math.cos(theta-.65)+.091*Math.sin(theta*2+.4)+(i%2?.025:0);
  const cc=paint?paint(i,theta):col;
  for(const v of [k,l,l+N,k,l+N,k+N]){
   const m=v*3; o.arr[n++]=a[m];o.arr[n++]=a[m+1];o.arr[n++]=a[m+2];o.arr[n++]=cc[0]*light;o.arr[n++]=cc[1]*light;o.arr[n++]=cc[2]*light;
  }
 }
 o.n=n;
}
function propShell(o,at,left,right,low,high,back,front,bevel,color){
 // Exterior only: a chamfered screen prop with no modeled internal parts.
 const u=bevel, contour=[[left+u,low],[right-u,low],[right,low+u],[right,high-u],[right-u,high],[left+u,high],[left,high-u],[left,low+u]];
 const ring=contour.map(([x,y])=>[at(x,y,back),at(x,y,front)]);
 let n=o.n;
 const v=(p,k)=>{o.arr[n++]=p[0];o.arr[n++]=p[1];o.arr[n++]=p[2];o.arr[n++]=color[0]*k;o.arr[n++]=color[1]*k;o.arr[n++]=color[2]*k;};
 for(let i=0;i<8;i++){
  const a=ring[i],b=ring[(i+1)%8],k=[.45,.65,.86,1.17,1.26,1.06,.71,.53][i];
  v(a[0],k);v(b[0],k);v(b[1],k);v(a[0],k);v(b[1],k);v(a[1],k);
 }
 for(let i=1;i<7;i++){for(const j of [0,i,i+1])v(ring[j][0],.63);for(const j of [0,i+1,i])v(ring[j][1],.54);}
 o.n=n;
}
function ranger(o,x,z,t){
 const warm=[.63,.36,.20], soft=[.25,.28,.31], jacket=[.55,.30,.18], boot=[.14,.16,.18],skin=[.74,.51,.39];
 const a=rival.angle,c=Math.cos(a),s=Math.sin(a), step=rival.walk;
 const flinch=Math.max(0,rival.stun)*.27, y=.014*Math.cos(t*2)*step-flinch*.25, at=(u,v,w)=>[x+u*c+w*s,v+y,z-u*s+(w-flinch*Math.max(0,v-.65))*c];
 const limb=(a,b,p,q,col,k)=>pod(o,at(...a),at(...b),p,q,col,k);
 const raised=alertAt>=0||muzzle>0, h=raised?rival.raise:0;
 const charcoal=[.13,.15,.16];
 const cloth=[[.84,0,0,0],[.91,.163,.107,.103],[1.05,.186,.129,.117],[1.20,.205,.154,.136],[1.37,.227,.155,.15],[1.48,.225,.121,.129],[1.53,.157,.086,.087],[1.56,.07,.059,.059],[1.57,0,0,0]];
 ringsMesh(o,at,cloth,warm,(i,a)=>i===0||i===6?[.41,.225,.15]:Math.cos(a)<-.14?[.48,.252,.17]:warm);
 limb([0,1.395,.014],[0,1.635,.034],.066,.072,skin,.95);
 // Preserve the scan-derived contours at 360 degrees as the rival turns.
 const headPose=at;
 const posedHead=headScratch;
 for(let i=0;i<headVertices.length;i+=6){
  const p=headPose(headVertices[i],headVertices[i+1],headVertices[i+2]);
  posedHead[i]=p[0];posedHead[i+1]=p[1];posedHead[i+2]=p[2];
 }
 let cursor=o.n;
 for(const i of headTriangles){
  const q=i*6;
  o.arr[cursor++]=posedHead[q];o.arr[cursor++]=posedHead[q+1];o.arr[cursor++]=posedHead[q+2];
  o.arr[cursor++]=headVertices[q+3];o.arr[cursor++]=headVertices[q+4];o.arr[cursor++]=headVertices[q+5];
 }
 o.n=cursor;
 for(const side of [-1,1])limb([side*.023,1.405,.148],[side*.085,1.394,.137],.009,.007,[.45,.26,.17],.45);
 limb([0,1.00,.136],[0,1.47,.157],.010,.011,[.33,.20,.16],.55);
 // Cosmetic hit feedback only. Stains fade in as the brief spray disappears.
 const hits=player?.n||0;
 if(hits){
  const dr=Math.max(0,.43-rival.stun), ox=[.028,-.051,.046][(hits-1)%3], oy=1.372-((hits-1)%3)*.034;
  const dark=[.39,.065,.066],wet=[.55,.078,.079];
  const drip=Math.min(.21,.058+.34*dr+.010*Math.min(4,hits));
  limb([ox-.045,oy-.075,.15],[ox+.024,oy+.031,.16],.070,.042,dark,.34);
  limb([ox-.009,oy-.025,.165],[ox+.016,oy+.026,.156],.032,.024,wet,.34);
  limb([ox+.012,oy-.018,.165],[ox+.026,oy-drip,.158],.021,.006,[.42,.074,.074],.32);
  if(hits>1)limb([-.048,1.16,.159],[-.088,1.25,.142],.035,.029,[.35,.065,.068],.39);
  if(dr<.24){
   for(let i=0;i<6;i++){
    const f=i%2===0?-1:1,k=.42+i*.12,u=ox+f*(.018+i*.011+dr*k),v=oy+(.16-.053*i)*dr*3.2-dr*dr*3.8,w=.174+dr*(.58+i*.1);
    const p=(.015-i*.0010)*(1-dr*2.8);
    limb([u-f*p,v+p,w-p],[u+f*p,v-p*.8,w+p],p,p*.70,i%2?wet:dark,.68);
   }
  }
 }
 for(const side of [-1,1]){
 const q=Math.sin(t+side*Math.PI*.5)*step, f=Math.max(0,q), knee=[side*.13,.46+f*.085,q*.21+.047],foot=[side*.15,.086+f*.12,q*.37];
 limb([side*.12,.99,0],knee,.095,.085,soft,.88);
 limb([knee[0],knee[1]+.065,knee[2]],foot,.071,.06,jacket,.92);
 limb([foot[0],foot[1]+.015,foot[2]-.09],[foot[0],foot[1]-.023,foot[2]+.13],.069,.061,boot,.74);
 const raise=(side===1?h:h*.76)*(1-Math.min(.82,flinch*5));
 const elbow=[side*.278,1.11+raise*.24,-q*.14+raise*.25], wrist=[side*(.25-raise*.15),1.04+Math.abs(q)*.12+raise*.36+(side<0?flinch*1.4:0),-q*.28+.115+raise*.42];
 if(side===1){
  limb([wrist[0],wrist[1]-.06,wrist[2]+.048],[wrist[0],wrist[1]+.092,wrist[2]+.055],.037,.035,charcoal,.85);
  propShell(o,(x,y,z)=>at(wrist[0]+x,wrist[1]+y,wrist[2]+z),-.028,.028,.043,.093,.001,.248,.008,[.21,.245,.27]);
  if(muzzle>0)limb([wrist[0],wrist[1]+.07,wrist[2]+.245],[wrist[0],wrist[1]+.09,wrist[2]+.43],.065,.018,[1,.68,.23],.83);
 }
 limb([side*.18,1.46,0],elbow,.10,.07,warm,.9);
 limb([elbow[0],elbow[1]+.05,elbow[2]],wrist,.068,.053,jacket,.94);
 limb([wrist[0],wrist[1]+.045,wrist[2]-.02],[wrist[0],wrist[1]-.064,wrist[2]+.05],.055,.046,skin,.94);
 }
}
function hands(o){
 const sw=.017*Math.sin(stride)-clamp(turnX,-.8,.8)*.012, rise=.010*Math.abs(Math.cos(stride))*motion+Math.sin(frameTime*1.9)*.003, q=recoil;
 const base=(x,y,z)=>[x+sw+(z-1.22)*.092,y+rise+.025*q+(z-1.15)*q*.06,1.18+(z-1.18)*.83-.11*q];
 const limb=(a,b,p,r,c,k)=>pod(o,base(...a),base(...b),p,r,c,k);
 const cold=[.165,.216,.26], cuff=[.22,.273,.32], skin=[.63,.447,.34], shadow=[.52,.35,.274], nail=[.68,.49,.39];
 // Two sleeves and palms, with separated knuckles and fingertips.
 limb([.61,-.57,.87],[.230,-.269,1.248],.110,.073,cold,.80);
 limb([.481,-.465,1.043],[.305,-.358,1.189],.047,.037,[.152,.195,.234],.72);
 limb([-.28,-.61,.92],[.167,-.293,1.207],.108,.072,[.145,.187,.235],.86);
 limb([-.038,-.467,1.06],[.120,-.345,1.158],.046,.035,[.139,.177,.213],.79);
 limb([.289,-.328,1.145],[.253,-.294,1.199],.065,.057,cuff,.86);
 limb([.082,-.364,1.114],[.128,-.326,1.16],.061,.056,cuff,.93);
 limb([.299,-.373,1.111],[.216,-.218,1.275],.071,.061,skin,.83);
 limb([.073,-.386,1.122],[.213,-.245,1.253],.068,.057,shadow,.88);
 for(let i=0;i<3;i++){
  const y=-.281-i*.031,z=1.206-i*.023;
  limb([.267,y,z-.018],[.213,y+.005,z+.086],.025,.022,skin,.93);
  limb([.232,y+.003,z+.067],[.172,y+.010,z+.090],.024,.016,skin,.88);
  limb([.181,y+.019,z+.084],[.167,y+.020,z+.088],.011,.010,nail,.76);
 }
 limb([.12,-.317,1.225],[.172,-.245,1.304],.034,.024,skin,.94);
 limb([.155,-.272,1.276],[.225,-.222,1.287],.022,.018,skin,.90);
 limb([.25,-.270,1.246],[.234,-.205,1.39],.025,.017,skin,.94);
 // Beveled silhouette and restrained reflected street light; pure visual prop.
 const frame=[.132,.153,.178], steel=[.256,.295,.338];
 limb([.201,-.365,1.134],[.199,-.192,1.248],.071,.064,frame,.84);
 propShell(o,base,.129,.270,-.214,-.137,1.101,1.567,.013,frame);
 propShell(o,base,.139,.260,-.160,-.100,1.074,1.550,.010,steel);
 propShell(o,base,.148,.251,-.144,-.103,1.070,1.110,.008,[.278,.311,.345]);
 for(let i=0;i<4;i++){const z=1.128+i*.023;propShell(o,base,.246,.261,-.154,-.109,z,z+.006,.002,[.16,.188,.216]);}
 propShell(o,base,.172,.225,-.104,-.087,1.117,1.174,.004,[.119,.142,.17]);
 propShell(o,base,.189,.211,-.101,-.086,1.49,1.52,.004,[.234,.257,.276]);
 if(beam>.105)limb([.201,-.134,1.55],[.192,-.127,1.99],.046,.012,[1.0,.68,.29],.8);
}
let state='ready', player, rival, keys={}, joy={x:0,y:0}, beam=0, flash=0, hit=0, remaining=60, last=0, age=0, frameTime=0, turn=null, move=null, recoil=0;
let audio=null, streetBed=null, crackBuffer=null, streetBuffer=null;
let recordedReport=null, reportDecode=null;
const reportBytes=fetch(new URL('./close-report.mp3',import.meta.url))
 .then(r=>r.ok?r.arrayBuffer():null).catch(()=>null);
function loadRecordedReport(){
 if(!audio||reportDecode)return;
 reportDecode=reportBytes.then(bytes=>bytes&&audio.decodeAudioData(bytes)).then(b=>{recordedReport=b;}).catch(()=>{recordedReport=null;});
}
function newSound(seconds, sample){
 const b=audio.createBuffer(1,Math.round(audio.sampleRate*seconds),audio.sampleRate), out=b.getChannelData(0);
 let rnd=12345, low=0;
 for(let i=0;i<out.length;i++){
  rnd=(Math.imul(rnd,1664525)+1013904223)>>>0;
  const n=rnd/2147483648-1;low+=.065*(n-low);
  out[i]=sample(i/audio.sampleRate,n,low);
 }
 return b;
}
function crack(close){
 if(!audio||audio.state!=='running')return;
 crackBuffer??=newSound(.29,(t,n,low)=>{
  // A close, sharp arcade report, plus short echoes from the wet street.
  const attack=Math.min(1,t*3900), fade=Math.min(1,(.29-t)*135);
  const snap=(n-low*.68)*1.65*Math.exp(-t*77);
  const chest=(.69*Math.sin(2*Math.PI*(153*t+1.35*(1-Math.exp(-55*t))))+low*.92)*Math.exp(-t*44);
  const reflections=[.031,.059,.104].reduce((v,lag,i)=>{
   const d=t-lag;
   return v+(d>0?(n*.56+low*.86)*[.45,.27,.17][i]*Math.min(1,d*900)*Math.exp(-d*(40-i*8)):0);
  },0);
  return Math.tanh(2*(snap+chest+reflections))*.97*attack*fade;
 });
 const src=audio.createBufferSource(),g=audio.createGain();
 src.buffer=recordedReport||crackBuffer;src.playbackRate.value=close?1:.87;
 g.gain.value=recordedReport?(close?1.01:.25):(close?.85:.29);
 src.connect(g).connect(audio.destination);src.start();
}
function streetMix(){
 if(streetBed&&(state!=='play'||document.hidden)){streetBed.stop();streetBed=null;}
 if(streetBed||state!=='play'||document.hidden||!audio||audio.state!=='running')return;
 streetBuffer??=newSound(3,(t,n,low)=>{
  const wind=.78+.10*Math.sin(t*Math.PI*2/3)+.08*Math.sin(t*Math.PI*2*2/3);
  return (.17*n+low*.45)*wind*Math.min(1,t*65,(3-t)*65);
 });
 const src=audio.createBufferSource(),g=audio.createGain();
 src.buffer=streetBuffer;src.loop=true;g.gain.value=.28;
 src.connect(g).connect(audio.destination);src.start();streetBed=src;
}
async function enableStreetSound(){
 const Audio=window.AudioContext||window.webkitAudioContext;
 try{if(Audio){audio??=new Audio();const wake=audio.resume();loadRecordedReport();await wake;streetMix();}}catch{}
}
function tone(f,end,d,gain=.10){
 if(!audio||audio.state!=='running')return;
 const a=audio.currentTime,v=audio.createOscillator(),g=audio.createGain();
 v.type='sine';v.frequency.setValueAtTime(f,a);v.frequency.exponentialRampToValueAtTime(end,a+d);
 g.gain.setValueAtTime(.0001,a);g.gain.exponentialRampToValueAtTime(gain,a+.012);g.gain.exponentialRampToValueAtTime(.0001,a+d);
 v.connect(g).connect(audio.destination);v.start(a);v.stop(a+d+.01);
}
const max=6;
function reset(){player={x:0,z:-2,yaw:0,pitch:0,n:0,cool:0};rival={x:-.45,z:8,n:0,cool:2.8,stun:0,angle:3.14,walk:0,phase:0};remaining=60;age=0; incoming.on=false;muzzle=0;rival.raise=0;lastCharge=false;hudNodes.charge.hidden=true;hudNodes.dash.classList.toggle('warn',false);$('hurt').classList.toggle('on',false);turnX=turnY=motion=stride=vx=vz=0;beam=0;flash=0;hit=0;recoil=0;dashTime=dashCool=0;alertAt=-1;keys={};joy={x:0,y:0};$('knob').style.transform='';hud();}
const put=(id,value)=>{const e=hudNodes[id];if(e&&e.textContent!==String(value))e.textContent=value;};
function hud(){put('you',player.n);put('bot',rival.n);put('clock',Math.ceil(remaining));put('dashMeter',dashCool>0?dashCool.toFixed(1)+' 秒':'可閃躲');}
function modal(title,body,button){$('headline').textContent=title;$('summary').textContent=body;$('go').textContent=button;$('overlay').hidden=false;$('touch').hidden=true;}
function pause(){if(state!=='play')return;state='pause';streetMix();turn=move=null;keys={};joy={x:0,y:0};$('knob').style.transform='';if(document.pointerLockElement===canvas)document.exitPointerLock();modal('暫停','比分和秒數都會保留。','繼續對戰');}
function end(){state='end';streetMix();if(document.pointerLockElement===canvas)document.exitPointerLock();modal(player.n===rival.n?'平手':player.n>rival.n?'你贏了！':'對手領先',`這一局 ${player.n}：${rival.n}。`,'再來一局');}
function go(){if(state==='play')return;if(state!=='pause')reset();$('overlay').hidden=true;$('touch').hidden=false;$('hint').textContent='';state='play';last=performance.now();void enableStreetSound();}
function free(x,z,rad=.28){return x>-9&&x<9&&z>-12&&z<36&&!solids.some(([a,b,w,d])=>x+rad>a&&x-rad<a+w&&z+rad>b&&z-rad<b+d);}
function moveEntity(e,dx,dz){if(free(e.x+dx,e.z))e.x+=dx;if(free(e.x,e.z+dz))e.z+=dz;}
function visible(x,z,a,b){
 const dx=a-x,dz=b-z;
 for(let i=0;i<solids.length;i++){
  const [u,v,w,h]=solids[i];
  if((x<=u&&a<=u)||(x>=u+w&&a>=u+w)||(z<=v&&b<=v)||(z>=v+h&&b>=v+h))continue;
  let lo=0,hi=1;
  if(Math.abs(dx)>1e-7){const t=(u-x)/dx,j=(u+w-x)/dx;lo=Math.max(lo,Math.min(t,j));hi=Math.min(hi,Math.max(t,j));}
  if(Math.abs(dz)>1e-7){const t=(v-z)/dz,j=(v+h-z)/dz;lo=Math.max(lo,Math.min(t,j));hi=Math.min(hi,Math.max(t,j));}
  if(lo<hi)return false;
 }
 return true;
}
const hudNodes=['you','bot','clock','dashMeter','charge','aim','hint','dash','hurt'].reduce((o,id)=>(o[id]=$(id),o),{});
let lastCharge=false,lastHit=false, dashTime=0,dashCool=0, burstX=0,burstZ=0,alertAt=-1,alertX=0,alertZ=0,muzzle=0;
const incoming={on:false,t:0,d:.25,sx:0,sz:0,ex:0,ez:0,hit:false,key:""};
function dash(){
 if(state!=='play'||dashCool>0)return;
 dashTime=.24;dashCool=1.55;
 const x=(keys.d?1:0)-(keys.a?1:0)+joy.x,z=(keys.w?1:0)-(keys.s?1:0)-joy.y;
 const len=Math.hypot(x,z), side=Math.cos(player.yaw), depth=-Math.sin(player.yaw);
 const right=free(player.x+side*1.55,player.z+depth*1.55);
 const left=free(player.x-side*1.55,player.z-depth*1.55);
 const dx=Math.abs(x)>.24?Math.sign(x):right||!left?1:-1;
 const mx=len>.3?x/len:dx,mz=len>.3?z/len:0;
 burstX=Math.cos(player.yaw)*mx+Math.sin(player.yaw)*mz;
 burstZ=-Math.sin(player.yaw)*mx+Math.cos(player.yaw)*mz;
 tone(210,440,.13,.045);
}
function fireRival(){
 const b=incoming;b.on=true;b.t=0;b.hit=false;b.key="";b.sx=rival.x;b.sz=rival.z;b.ex=alertX;b.ez=alertZ;
 b.d=clamp(Math.hypot(b.ex-b.sx,b.ez-b.sz)/31,.25,.52);
 muzzle=.12;crack(false);
}
function advanceRivalShot(dt){
 const b=incoming;if(!b.on)return;
 const a=Math.min(1,b.t/b.d),v=Math.min(1,(b.t+=dt)/b.d);
 const x0=lerp(b.sx,b.ex,a),z0=lerp(b.sz,b.ez,a),x1=lerp(b.sx,b.ex,v),z1=lerp(b.sz,b.ez,v);
 const dx=x1-x0,dz=z1-z0,d=dx*dx+dz*dz, f=d>0?clamp(((player.x-x0)*dx+(player.z-z0)*dz)/d,0,1):0;
 const near=Math.hypot(player.x-(x0+f*dx),player.z-(z0+f*dz));
 if(!visible(x0,z0,x1,z1)){b.on=false;put('hint','曳光被擋住了');hit=.81;return;}
 if(near<.69&&visible(x0,z0,player.x,player.z)){
  b.on=false;b.hit=true;flash=.58;hit=.94;rival.n++;put('hint','你被打中了');tone(205,83,.19,.075);if(rival.n===max)end();
 }else if(v>=1){b.on=false;hit=.88;put('hint','成功閃躲！');tone(308,437,.14,.055);}
}
function paintIncoming(o){
 const b=incoming;if(!b.on)return;
 const head=clamp(b.t/b.d,0,1),tail=Math.max(0,head-.19);
 const point=t=>[lerp(b.sx,b.ex,t),lerp(1.42,1.48,t),lerp(b.sz,b.ez,t)];
 if(head>0)pod(o,point(tail),point(head),.024,.048,[1,.53,.18],1);
}
function pulse(){if(state!=='play'||player.cool>0)return;player.cool=.47;recoil=1;beam=.18;crack(true);const x=rival.x-player.x,z=rival.z-player.z,l=Math.hypot(x,z),y=rivalY()-eyeH(),along=x*Math.sin(player.yaw)+z*Math.cos(player.yaw);const spread=Math.hypot(x*Math.cos(player.yaw)-z*Math.sin(player.yaw), y*Math.cos(player.pitch)-along*Math.sin(player.pitch));
 if(along>0&&l<43&&spread<.57+l*.012&&visible(player.x,player.z,rival.x,rival.z)){hit=.7;tone(680,1030,.21,.09);player.n++;rival.stun=.43;$('hint').textContent='命中 +1';if(player.n===max)end();}else{hit=.42;put('hint','未命中 · 對準橘外套再射擊');}hud();}
const eyeH=()=>1.62+Math.sin(stride*2)*.021*motion, rivalY=()=>1.40;
function update(dt){
 const decay=1-Math.exp(-dt*28);player.yaw+=turnX*decay;turnX*=1-decay;
player.pitch=clamp(player.pitch+turnY*decay,-.72,.72);turnY*=1-decay;
age+=dt;remaining=Math.max(0,remaining-dt);if(!remaining){hud();end();return;}
 for(const [k,d] of [['arrowleft',-1],['arrowright',1]])if(keys[k])player.yaw+=d*dt*1.9;
 if(keys.arrowup)player.pitch=clamp(player.pitch+dt,-.7,.7);if(keys.arrowdown)player.pitch=clamp(player.pitch-dt,-.7,.7);
 let xx=(keys.d?1:0)-(keys.a?1:0)+joy.x,zz=(keys.w?1:0)-(keys.s?1:0)-joy.y,total=Math.max(1,Math.hypot(xx,zz));
 const ax=(Math.cos(player.yaw)*xx+Math.sin(player.yaw)*zz)*4.5/total,az=(-Math.sin(player.yaw)*xx+Math.cos(player.yaw)*zz)*4.5/total,k=1-Math.exp(-dt*13);
 vx=lerp(vx,ax,k);vz=lerp(vz,az,k);const ox=player.x,oz=player.z;moveEntity(player,vx*dt,vz*dt);
 if(dashTime>0){const f=Math.min(dt,dashTime);dashTime-=f;moveEntity(player,burstX*f*8.5,burstZ*f*8.5);}
 dashCool=Math.max(0,dashCool-dt);
 motion=lerp(motion,clamp(Math.hypot(player.x-ox,player.z-oz)/Math.max(.001,dt*4.5),0,1),k);stride+=motion*dt*10;
 player.cool=Math.max(0,player.cool-dt);if(keys[' '])pulse();
 const tx=Math.sin(age*.77)*4.2, tz=clamp(player.z+8+Math.cos(age*.49)*6,1,32), dx=tx-rival.x,dz=tz-rival.z, l=Math.max(1,Math.hypot(dx,dz));
 const rx=rival.x,rz=rival.z;
 if(rival.stun>0)rival.stun-=dt;else if(alertAt<0&&muzzle<=0)moveEntity(rival,dx/l*dt*2.7,dz/l*dt*2.7);
 const v=Math.hypot(rival.x-rx,rival.z-rz);
 rival.walk=lerp(rival.walk,clamp(v/Math.max(.001,dt*2.6),0,1),k);
 rival.phase+=rival.walk*dt*9;
 const a=v>.001?Math.atan2(rival.x-rx,rival.z-rz):Math.atan2(player.x-rival.x,player.z-rival.z);
 rival.angle+=Math.atan2(Math.sin(a-rival.angle),Math.cos(a-rival.angle))*k*.8;
 advanceRivalShot(dt);muzzle=Math.max(0,muzzle-dt);rival.cool-=dt;
 if(rival.cool<=.98&&rival.cool>0&&alertAt<0&&!incoming.on&&rival.stun<=0&&Math.hypot(player.x-rival.x,player.z-rival.z)<18&&visible(player.x,player.z,rival.x,rival.z)){
  alertAt=age;alertX=player.x;alertZ=player.z;tone(370,545,.19,.07);
 }
 rival.raise=lerp(rival.raise,alertAt>=0||muzzle>0?1:0,k*.7);
 if(rival.cool<=0){
  const aimed=alertAt>=0;rival.cool=3.15+Math.random()*.7;alertAt=-1;
  if(aimed&&rival.stun<=0)fireRival();
  else if(aimed){put('hint','成功打斷對手');hit=Math.max(.64,hit);}
 }
 const charged=alertAt>=0;if(charged!==lastCharge){
  hudNodes.charge.hidden=!charged;hudNodes.dash.classList.toggle('warn',charged);lastCharge=charged;
 }
 const aimHit=hit>0&&hudNodes.hint.textContent.includes('+1');if(aimHit!==lastHit){hudNodes.aim.classList.toggle('hit',aimHit);lastHit=aimHit;}
 hudNodes.hurt.classList.toggle('on',flash>0);
 beam=Math.max(0,beam-dt);flash=Math.max(0,flash-dt);hit=Math.max(0,hit-dt);recoil=Math.max(0,recoil-dt*5);if(!hit)put('hint',player.n===0&&age<20?'把白點移到橘外套對手身上，再按射擊':'');hud();
}
function draw(ts){
 const ms=ts-last,dt=clamp(ms*.001,0,.10);last=ts;frameTime=ts*.001;
 if(state!=='play'&&ms<46){requestAnimationFrame(draw);last-=ms;return;}
 if(state==='play'){
  update(dt);
  if(ms>0&&ms<100){frameEMA=lerp(frameEMA,ms,.045);if(++samples%120===0&&frameEMA>25&&quality>.65)quality=Math.max(.65,quality-.10);}
 }
 const bw=canvas.clientWidth,bh=canvas.clientHeight,scale=Math.min(quality,Math.sqrt(1024000/Math.max(1,bw*bh)));const W=Math.round(bw*scale),H=Math.round(bh*scale);if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H;}
 gl.viewport(0,0,W,H);gl.clearColor(.13,.195,.235,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 const yaw=state==='ready'?Math.sin(frameTime*.45)*.14:player.yaw, pitch=player.pitch+recoil*.029;
 gl.uniform2f(feet,rival.x,rival.z);gl.uniform3f(eye,player.x,eyeH(),player.z);gl.uniform2f(view,yaw,pitch);gl.uniform1f(aspect,W/Math.max(1,H));bind(stat);gl.drawArrays(gl.TRIANGLES,0,staticVertexCount);
 model.n=0;ranger(model,rival.x,rival.z,rival.phase);paintIncoming(model);
 bind(dyn);gl.uniform1f(localPass,2);submit(model,mViews);gl.uniform1f(localPass,0);
 if(state==='play'){
  hand.n=0;hands(hand);gl.clear(gl.DEPTH_BUFFER_BIT);gl.uniform3f(eye,0,0,0);gl.uniform2f(view,0,0);gl.uniform1f(localPass,1);submit(hand,hViews);gl.uniform1f(localPass,0);
 }
 requestAnimationFrame(draw);
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
document.addEventListener('click',()=>{if(state==='play'&&audio?.state!=='running')void enableStreetSound();},{capture:true});
for(const id of ['leave-top','leave-overlay'])$(id).addEventListener('click',()=>{
 state='end';streetMix();keys={};joy={x:0,y:0};move=turn=null;incoming.on=false;
 if(document.pointerLockElement===canvas)document.exitPointerLock();
 if(audio&&audio.state==='running')audio.suspend().catch(()=>{});
});
$('go').onclick=go;$('pause').onclick=()=>state==='pause'?go():pause();
window.addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(state!=='play')return;if([' ','w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','escape','shift'].includes(k)){e.preventDefault();keys[k]=true;if(k==='shift'&&!e.repeat)dash();if(k==='escape')pause();}});
window.addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=false;});
window.addEventListener('blur',()=>{if(state==='play')pause();});
function look(dx,dy){turnX+=clamp(dx,-100,100)*.0057;turnY=clamp(turnY-clamp(dy,-100,100)*.0048,-.5,.5);}
canvas.addEventListener('pointerdown',e=>{if(state!=='play')return;if(e.pointerType==='mouse'){const lock=canvas.requestPointerLock?.();if(lock?.catch)lock.catch(()=>{});pulse();}else{turn={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);}});
canvas.addEventListener('pointermove',e=>{if(state!=='play')return;if(e.pointerType==='mouse'&&(document.pointerLockElement===canvas||e.buttons))look(e.movementX,e.movementY);if(turn?.id===e.pointerId){look(e.clientX-turn.x,e.clientY-turn.y);turn.x=e.clientX;turn.y=e.clientY;}});
for(const ev of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(ev,e=>{if(turn?.id===e.pointerId)turn=null;});
const stick=$('joy');stick.addEventListener('pointerdown',e=>{move={id:e.pointerId,x:e.clientX,y:e.clientY};stick.setPointerCapture(e.pointerId);});
stick.addEventListener('pointermove',e=>{if(move?.id!==e.pointerId)return;const dx=e.clientX-move.x,dy=e.clientY-move.y,n=Math.max(32,Math.hypot(dx,dy));joy={x:dx/n,y:dy/n};$('knob').style.transform=`translate(${joy.x*30}px,${joy.y*30}px)`;});
for(const ev of ['pointerup','pointercancel','lostpointercapture'])stick.addEventListener(ev,e=>{if(move?.id===e.pointerId){move=null;joy={x:0,y:0};$('knob').style.transform='';}});
$('pulse').onclick=pulse;hudNodes.dash.onclick=dash;
reset();requestAnimationFrame(draw);
