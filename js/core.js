/* Neon Rain - core: helpers, palettes, time of day, weather, the WebGL text renderer, frame buffers and the shared sky.
   All scripts are classic scripts, so every top-level name here is shared with the other files. */
const $=id=>document.getElementById(id);
const stage=$('stage'),cv=$('gl'),gcv=$('glow'),gx2=gcv.getContext('2d');
const gl=cv.getContext('webgl',{antialias:false,alpha:false,depth:false,stencil:false});
const isTouch=matchMedia('(pointer:coarse)').matches;
if(isTouch)document.body.classList.add('touch');

/* the math helpers (hsh, vnoise, rnd, clamp, sstep...) live in gen.js, which the generation workers share */

/* 3x5 pixel font for neon signs and painted boards */
const FONT={A:'010101111101101',B:'110101110101110',C:'011100100100011',D:'110101101101110',E:'111100110100111',F:'111100110100100',G:'011100101101011',H:'101101111101101',I:'111010010010111',J:'001001001101010',K:'101101110101101',L:'100100100100111',M:'101111101101101',N:'110101101101101',O:'010101101101010',P:'110101110100100',Q:'010101101110011',R:'110101110101101',S:'011100010001110',T:'111010010010010',U:'101101101101111',V:'101101101101010',W:'101101101111101',X:'101101010101101',Y:'101101010010010',Z:'111001010100111','0':'111101101101111','1':'010110010010111','2':'110001010100111','3':'110001010001110','4':'101101111001001','5':'111100110001110','6':'011100110101010','7':'111001010010010','8':'010101010101010','9':'010101011001110','-':'000000111000000',' ':'000000000000000'};

/* ---------- world-wide values ---------- */
const BS=12,RD=3;let MAXD=46,EYE=.45;
let WS=1e9,CZ=.45,FOGD=.045,WORLD=null,WIX=0,TERR=false;   // wrap size, camera height used for projection, fog density, current world

const THEMES=[{nm:'Neon'},{nm:'Matrix',tint:[.3,1,.45],matrix:true},{nm:'Amber',tint:[1,.66,.18]},{nm:'Ice',tint:[.55,.85,1]},{nm:'Mono',tint:[.92,.92,.95]},
  {nm:'Noir',noir:true},{nm:'Vapor',duo:[[.35,.05,.55],[.3,1,.95]]},{nm:'Thermal',pal:[[0,0,0],[.3,0,.55],[.85,.1,.3],[1,.55,0],[1,1,.6],[1,1,1]]},
  {nm:'Gameboy',pal:[[.06,.22,.06],[.19,.38,.19],[.55,.67,.06],[.7,.8,.12]],steps:true,bg:.55},{nm:'Sepia',duo:[[.12,.07,.03],[1,.88,.66]]},
  {nm:'Blueprint',duo:[[.04,.12,.42],[.85,.93,1]],bg:.6}];
/* time of day: every value fades smoothly when you switch */
const TIMES=[
  {nm:'Night',H:[.17,.07,.21],T:[.012,.012,.035],fog:[.06,.035,.09],sun:[1,1,1],cl:[.9,.7,1.1],si:0,amb:0,az:0,el:.8,day:0,night:1,bg:.16,glow:.8,tb:.36},
  {nm:'Dawn',H:[.95,.62,.5],T:[.22,.32,.58],fog:[.62,.52,.56],sun:[1,.72,.5],cl:[1.2,1,1],si:.75,amb:.42,az:.3,el:.2,day:.85,night:.35,bg:.34,glow:.45,tb:.16},
  {nm:'Day',H:[.74,.84,.95],T:[.22,.46,.86],fog:[.66,.74,.84],sun:[1,.97,.9],cl:[1.6,1.6,1.65],si:.85,amb:.55,az:.9,el:.95,day:1,night:0,bg:.42,glow:.25,tb:.1},
  {nm:'Sunset',H:[1,.48,.22],T:[.2,.14,.36],fog:[.62,.36,.3],sun:[1,.5,.22],cl:[1.3,.75,.7],si:.8,amb:.34,az:3.4,el:.14,day:.85,night:.55,bg:.32,glow:.55,tb:.18},
  {nm:'Auto',auto:true}];   // a continuous day: about four minutes from midnight to midnight (fx.js)
let TM=0,SI=0,SX=1,SY=0,CEL=1,SEL=0,TEL=1,NT=1,HK=1,OC=0;
const P=JSON.parse(JSON.stringify(TIMES[0]));
/* weather. oc = how much it greys the sky, wet = puddles and splashes */
const WEATHERS=[{nm:'Rain',dens:.011,spd:1,wind:.35,refl:1,lt:[10,26],snd:.12,oc:1,wet:true},{nm:'Storm',dens:.022,spd:1.5,wind:.7,refl:1.1,lt:[3,8],snd:.22,oc:1,wet:true},
  {nm:'Snow',dens:.012,spd:.16,wind:.1,refl:.35,lt:null,snd:.025,snow:true,oc:.5},{nm:'Clear',dens:0,spd:1,wind:0,refl:.45,lt:null,snd:0,clear:true,oc:0},
  {nm:'Petals',dens:.0058,spd:.085,wind:.2,refl:.45,lt:null,snd:0,clear:true,petals:true,oc:0}];
const MCH=[..."0123456789<>=+*:"].map(c=>c.charCodeAt(0));
let TI=0,WI=0,WT=WEATHERS[0];

/* ---------- WebGL text renderer ---------- */
let uG=null,uB=null,uE=null,dataTex=null,atlasTex=null,glowOp=-1,glOK=false,glLost=false;
/* (re)creates the shader, quad and textures. Runs at start and again after the GPU drops the context (phone tab switches) */
function glSetup(){
  glOK=false;if(!gl)return false;
  const VS='attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  const FS=`#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D D,A;uniform vec2 G;uniform float N,B,E;varying vec2 v;
void main(){vec2 q=vec2(v.x,1.-v.y)*G;vec2 c=floor(q),f=fract(q);vec4 d=texture2D(D,(c+.5)/G);float a8=floor(d.a*255.+.5),hi=step(127.5,a8),ci=a8-128.*hi;
float a=texture2D(A,vec2((ci+f.x)/N,f.y)).r,bb=min(1.,B*(1.+E*hi));gl_FragColor=vec4(d.rgb*(a+bb*(1.-a)),1.);}`;
  try{
    const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error('shader: '+gl.getShaderInfoLog(o));return o};
    const prog=gl.createProgram();gl.attachShader(prog,sh(gl.VERTEX_SHADER,VS));gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(prog);
    if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw new Error('link: '+gl.getProgramInfoLog(prog));gl.useProgram(prog);
    const vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    const ap=gl.getAttribLocation(prog,'p');gl.enableVertexAttribArray(ap);gl.vertexAttribPointer(ap,2,gl.FLOAT,false,0,0);
    const mkTex=(unit,filter)=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);
      for(const [k,v] of [[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,filter],[gl.TEXTURE_MAG_FILTER,filter]])gl.texParameteri(gl.TEXTURE_2D,k,v);return t};
    dataTex=mkTex(0,gl.NEAREST);atlasTex=mkTex(1,gl.LINEAR);
    gl.uniform1i(gl.getUniformLocation(prog,'D'),0);gl.uniform1i(gl.getUniformLocation(prog,'A'),1);
    uG=gl.getUniformLocation(prog,'G');uB=gl.getUniformLocation(prog,'B');uE=gl.getUniformLocation(prog,'E');gl.uniform1f(uE,0);gl.uniform1f(gl.getUniformLocation(prog,'N'),95);
  }catch(e){if(!gl.isContextLost())console.warn('Neon Rain: WebGL setup failed',e);return false}
  glOK=true;glowOp=-1;return true}
glSetup();
if(gl){cv.addEventListener('webglcontextlost',e=>{e.preventDefault();glLost=true},false);
  cv.addEventListener('webglcontextrestored',()=>{glLost=false;if(glSetup()&&cols)resize()},false)}
function buildAtlas(gw,gh){const c=document.createElement('canvas');c.width=gw*95;c.height=gh;const x=c.getContext('2d');
  x.fillStyle='#000';x.fillRect(0,0,c.width,gh);x.fillStyle='#fff';x.textAlign='center';x.textBaseline='middle';
  x.font=`${gh<16?700:800} ${Math.max(6,Math.round(Math.min(gh*.8,gw/.62)))}px "JetBrains Mono",Consolas,Menlo,monospace`;
  for(let i=0;i<95;i++)x.fillText(String.fromCharCode(32+i),i*gw+gw/2,gh*.53);
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,atlasTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c)}

/* ---------- frame buffers ---------- */
const RAMP=" .`',:;-~=+*icoxz#%&8@",RC=[...RAMP].map(c=>c.charCodeAt(0)),RL=RC.length;
const DITH=new Float32Array(256).map(()=>(Math.random()-.5)*.3);
/* value noise from a 256 x 256 table of lattice hashes: the same look as vnoise for fine detail, several times cheaper per cell */
const VNT=new Float32Array(65536);for(let j=0;j<256;j++)for(let i=0;i<256;i++)VNT[j*256+i]=hsh(i,j);
function vn2(x,y){const fx0=Math.floor(x),fy0=Math.floor(y),fx=x-fx0,fy=y-fy0,ix=fx0&255,iy=fy0&255,ix1=(ix+1)&255,iy1=((iy+1)&255)<<8,iy0=iy<<8;
  const ux=fx*fx*(3-2*fx),uy=fy*fy*(3-2*fy),a=VNT[iy0+ix],b=VNT[iy0+ix1],c=VNT[iy1+ix],d=VNT[iy1+ix1];return a+(b-a)*ux+(c-a)*uy+(a-b-c+d)*ux*uy}
const FOG=[.06,.035,.09],SKYH=[.17,.07,.21],SKYT=[.012,.012,.035],GRH=[.56,.6,.66],GRT=[.36,.4,.47],GRF=[.5,.54,.6];
const QN=['Low','Medium','High','Ultra','Max'],QC=[160,220,300,420,560],QM=[7,5.5,4.5,3.5,2.8];let qi=!isTouch&&innerWidth>=1000?3:2;   // HD on big screens, High on phones and tablets
let cols=0,rows=0,N=0,CR,CG,CB,CH,Z,K,LT,FB,CX,AT,D8,DU,D32,gimg,GD32,GA,GW2=0,GH2=0,fR=1,fC=1,tanH=1,drops=[];
/* per column: fog colour (sprites fade to it) and horizon colour; per cell: what lies under a water surface */
let FCR,FCG,FCB,HZR,HZG,HZB,WXA,WYA,WDA,TMPR,TMPG,TMPB,TMPC;
function resize(){
  const w=stage.clientWidth,h=stage.clientHeight,dpr=Math.min(2,devicePixelRatio||1);
  const cw=Math.max(QM[qi],w/QC[qi]);cols=Math.max(30,Math.floor(w/cw));rows=Math.max(20,Math.floor(h/(cw*1.75)));N=cols*rows;
  // one atlas texel per screen pixel: letters stay razor sharp at every quality
  const gw=Math.max(4,Math.round(w/cols*dpr)),gh=Math.max(7,Math.round(h/rows*dpr));
  cv.width=cols*gw;cv.height=rows*gh;gl.viewport(0,0,cv.width,cv.height);buildAtlas(gw,gh);
  // the bloom layer is blurred by 10 px anyway: half resolution is plenty
  GW2=(cols+1)>>1;GH2=(rows+1)>>1;gcv.width=GW2;gcv.height=GH2;gimg=gx2.createImageData(GW2,GH2);GD32=new Uint32Array(gimg.data.buffer);GA=new Float32Array(GW2*3);
  CR=new Float32Array(N);CG=new Float32Array(N);CB=new Float32Array(N);Z=new Float32Array(N);CH=new Int16Array(N);K=new Uint8Array(N);LT=new Float32Array(N);
  FB=new Float32Array(cols);CX=new Float32Array(cols);AT=new Float32Array(cols);D8=new Uint8ClampedArray(N*4);DU=new Uint8Array(D8.buffer);D32=new Uint32Array(D8.buffer);
  FCR=new Float32Array(cols);FCG=new Float32Array(cols);FCB=new Float32Array(cols);HZR=new Float32Array(cols);HZG=new Float32Array(cols);HZB=new Float32Array(cols);
  WXA=new Float64Array(N);WYA=new Float64Array(N);WDA=new Float32Array(N);TMPR=new Float32Array(cols);TMPG=new Float32Array(cols);TMPB=new Float32Array(cols);TMPC=new Int16Array(cols);
  const rcw=w/cols,rch=h/rows;let fr=(rows/2)/Math.tan(27.5*Math.PI/180),fc=fr*rch/rcw,th=(cols/2)/fc;
  if(th<.62){th=.62;fc=(cols/2)/th;fr=fc*rcw/rch}fR=fr;fC=fc;tanH=th;
  for(let x=0;x<cols;x++){CX[x]=(2*(x+.5)/cols-1)*tanH;AT[x]=Math.atan(CX[x])}
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,dataTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,cols,rows,0,gl.RGBA,gl.UNSIGNED_BYTE,DU);
  gl.uniform2f(uG,cols,rows);
  initDrops();
}
function initDrops(){drops=[];const nd=Math.floor(N*WT.dens),fl=WT.snow||WT.petals;
  for(let i=0;i<nd;i++){const n=Math.random();drops.push({x:Math.random()*cols,y:Math.random()*rows,n,s:(22+n*48)*rows/60*WT.spd,l:fl?1:1+Math.floor(n*n*(WT.nm==='Storm'?6:4)),b:(fl?.3:.1)+n*.38})}}

/* ---------- state ---------- */
let px=50.55,py=64.5,yaw=-Math.PI/2,pitch=.04,time=0,flash=0,nextL=5,flick2=-1,thunderAt=-1,bob=0,lastYaw=yaw,codeOff=0,started=false;
let fx=0,fy=0,rx=0,ry=0,hor=0,oR=0,oG=0,oB=0,oC=-1,spr=null,lightHit=false,sprRaw=false;
const keys={},joy={x:0,y:0},LIGHTS=[],HL=new Float32Array(96);let HLn=0;
let LINES=['nice rain tonight','have you seen a cat?','the noodle place never closes','i heard meowing somewhere','watch out for the taxis','my umbrella glows, nice right?','this city never sleeps','wait... is everything made of letters?','cats like quiet corners','listen. was that a meow?'];
const DIRS=['east','south-east','south','south-west','west','north-west','north','north-east'];
const state={vert:false,code:false,clean:false,sound:true,reel:false,music:true,drone:false};
const cine={on:true,ax:1,dir:-1,lat:50.55,lastI:-99,th:0,lock:0};
/* cats, fireworks */
const cats=[],FW=[];
const CATC=[[.14,.13,.16],[.55,.3,.12],[.6,.6,.62],[.35,.3,.28]];
let found=0,playT=0,hudT=0,best=0,fwOn=false,fwT=0,celeb=0;

/* ---------- the sky, shared by every world ----------
   writes the colour into oR,oG,oB and the glyph into oC. el = height above the horizon (tan), ang = compass angle */
let AUR=0,AURC=0;   // northern lights strength this frame (only Norway), and sky clear factor
/* everything in the sky that depends only on the compass angle is worked out once per screen column per frame (skyPrep):
   the angle, the sun's direction and horizon glow, the moon's direction, and the far skyline of the city worlds.
   SKY_T: 0 none, 1 neon towers, 2 bazaar roofs with domes and water tanks, 3 Tokyo hills */
let SKY_T=0,SKANG,SKA2,SKDA,SKGK,SKMD,SKTH,SKSL,S1I,S1U,S2I,S2U,SKQ1,SKQ2,SKYF=0;
/* the two cloud noises of the sky, read from small tables of their lattice hashes made once per frame (same values as vnoise, much cheaper per cell) */
const SNW=26,SNH=44,SN1=new Float32Array(SNW*SNH),SN2=new Float32Array(SNW*SNH);let S1X0=0,S2X0=0;
function vtab(T,x0,u,v){let ix=Math.floor(u),iy=Math.floor(v);const fx=u-ix,fy=v-iy;ix-=x0;iy+=2;if(ix<0||ix>=SNW-1||iy<0||iy>=SNH-1)return vnoise(u,v);
  const ux=fx*fx*(3-2*fx),uy=fy*fy*(3-2*fy),q=iy*SNW+ix,a=T[q],b=T[q+1],c=T[q+SNW],d=T[q+SNW+1];return a+(b-a)*ux+(c-a)*uy+(a-b-c+d)*ux*uy}
function skyPrep(type){
  SKY_T=type||0;
  if(!SKANG||SKANG.length!==cols){SKANG=new Float32Array(cols);SKA2=new Float32Array(cols);SKDA=new Float32Array(cols);SKGK=new Float32Array(cols);SKMD=new Float32Array(cols);SKTH=new Float32Array(cols);SKSL=new Float32Array(cols);
    S1I=new Int32Array(cols);S1U=new Float32Array(cols);S2I=new Int32Array(cols);S2U=new Float32Array(cols);SKQ1=new Float32Array(cols);SKQ2=new Float32Array(cols)}
  SKYF++;
  const vis=1-OC*.8;
  for(let x=0;x<cols;x++){const ang=yaw+AT[x],a2=ang-6.283185*Math.floor(ang/6.283185),da=wrapA(a2-P.az),cd=da>-1.5708&&da<1.5708?Math.cos(da):0,c2=cd*cd;
    SKANG[x]=ang;SKA2[x]=a2;SKDA[x]=da;SKGK[x]=c2*c2*c2*.3*vis;SKMD[x]=wrapA(a2-1.1);
    if(SKY_T===1){const sl=a2/6.283185*140,si=Math.floor(sl),hs=hsh(si,77);SKSL[x]=sl;SKTH[x]=.015+hs*hs*hs*.16+(hsh(si,78)>.85?.05:0)}
    else if(SKY_T===2){// low flat roofs, a few temple domes and black water tanks
      const sl=a2/6.283185*180,si=Math.floor(sl),fq=sl-si,hs=hsh(si,91);let th=.012+hs*.022;
      if(hsh(si,92)>.9){const q=2*fq-1;th+=.03*Math.sqrt(Math.max(0,1-q*q))+(Math.abs(q)<.08?.012:0)}
      else if(hsh(si,93)>.7&&fq>.3&&fq<.55)th+=.01;
      SKSL[x]=sl;SKTH[x]=th}
    else if(SKY_T===3){const sl=a2/6.283185*9;SKSL[x]=sl;SKTH[x]=.022+.05*vnoise(sl,3.3,9)+.018*vnoise(sl*4,7.1,36)}}
  let amin=1e9;for(let x=0;x<cols;x++)if(SKANG[x]<amin)amin=SKANG[x];
  S1X0=Math.floor(amin*2.2+time*.015)-1;S2X0=Math.floor(amin*5.3-time*.01)-2;
  for(let j=0;j<SNH;j++)for(let i=0;i<SNW;i++){SN1[j*SNW+i]=hsh(S1X0+i,j-2);SN2[j*SNW+i]=hsh(S2X0+i,j-2)}
  // the cloud noise along each column: its lattice column and smooth weight, worked out once
  for(let x=0;x<cols;x++){const u1=SKANG[x]*2.2+time*.015,u2=SKANG[x]*5.3-time*.01,i1=Math.floor(u1),i2=Math.floor(u2),f1=u1-i1,f2=u2-i2;
    SKQ1[x]=u1;SKQ2[x]=u2;S1I[x]=i1-S1X0;S1U[x]=f1*f1*(3-2*f1);S2I[x]=i2-S2X0;S2U[x]=f2*f2*(3-2*f2)}
}
/* everything in the sky that depends only on the height above the horizon: worked out once per row (cells come row by row) */
let SRf=-1,SRel=NaN,SRtt=0,SRi1=0,SRu1=0,SRi2=0,SRu2=0,SR0=0,SG0=0,SB0=0,SRk=0,SRcm=0,SRspk=0,SRstar=0;
function skyRow(el){SRf=SKYF;SRel=el;const tt=clamp(el*1.15,0,1);SRtt=tt;
  let v=el*6,iy=Math.floor(v),fy=v-iy;SRu1=fy*fy*(3-2*fy);SRi1=iy+2;v=el*14+3;iy=Math.floor(v);fy=v-iy;SRu2=fy*fy*(3-2*fy);SRi2=iy+2;
  SR0=SKYH[0]+(SKYT[0]-SKYH[0])*tt;SG0=SKYH[1]+(SKYT[1]-SKYH[1])*tt;SB0=SKYH[2]+(SKYT[2]-SKYH[2])*tt;
  SRk=.09*(1-tt*.6)*(WT.clear?.3:1);SRcm=1+P.day*(1.5+OC*2);SRspk=.97+.025*P.day;SRstar=Math.floor(el*fR)+7001}
function vt2(T,ix,ux,iy,uy,u,v){if(ix<0||ix>=SNW-1||iy<0||iy>=SNH-1)return vnoise(u,v);const q=iy*SNW+ix,a=T[q],b=T[q+1],c=T[q+SNW],d=T[q+SNW+1];return a+(b-a)*ux+(c-a)*uy+(a-b-c+d)*ux*uy}
function skyCell(x,r,el,refl){
  if(el!==SRel||SRf!==SKYF)skyRow(el);
  const tt=SRtt,a2=SKA2[x],n=vt2(SN1,S1I[x],S1U[x],SRi1,SRu1,SKQ1[x],el*6),cl=n*n*SRk,oc=OC,cm=SRcm;
  let sr=SR0+cl*P.cl[0]*cm,sg=SG0+cl*P.cl[1]*cm,sb=SB0+cl*P.cl[2]*cm;
  // texture: a few dots low in the sky (fewer by day), and in rain or snow soft dithered cloud streaks
  let ch=tt<.22&&hsh(x,r)>SRspk?46:32;
  if(!WT.clear&&tt<.8){const cn=n*.62+vt2(SN2,S2I[x],S2U[x],SRi2,SRu2,SKQ2[x],el*14+3)*.38+(hsh(r,x)-.5)*.16;if(cn>.78)ch=126;else if(cn>.66)ch=45}
  if(SI>.01){const da=SKDA[x],de=el-TEL,q2=da*da+de*de,vis=1-oc*.8;   // the sun, its halo, and the glow it puts on the horizon
    if(q2<.0025&&oc<1){sr=P.sun[0]*2.4;sg=P.sun[1]*2.4;sb=P.sun[2]*2.2;ch=64}
    else{let hk=0;if(q2<.2025){const q=1-Math.sqrt(q2)/.45;hk=q*q*.45*vis}const g=hk+SKGK[x]*(1-tt);sr+=P.sun[0]*g;sg+=P.sun[1]*g;sb+=P.sun[2]*g}}
  AU_I=0;if(AUR>.01&&el>-.02)aurora(x,el);
  if(WT.clear&&NT>.8){
    if(el>.06&&!refl){const s=hsh(Math.floor(a2*fC),SRstar);if(s>.992){const tw=.5+.5*Math.sin(time*3+s*900),b=s>.9985?.75:.45;sr+=b*tw;sg+=b*tw;sb+=b*1.15*tw;ch=s>.9993?42:s>.9985?43:46}}
    const da=SKMD[x],de=el-.32;
    if(da<.16&&da>-.16){const q=Math.sqrt(da*da+de*de);
      if(q<.075){const k=.95-vnoise(da*60+9,de*60)*.3;sr=k;sg=k*.97;sb=k*.85;ch=-1}else if(q<.16){const k=(.16-q)/.085*.12;sr+=k;sg+=k;sb+=k*1.1}}}
  if(AUR>.01&&AU_I>.02){sr+=AU_R;sg+=AU_G;sb+=AU_B;if(AU_I>.16&&ch!==-1&&ch!==64)ch=AU_I>.5?124:AU_I>.3?33:58}
  if(SKY_T&&el<SKTH[x]){// far skyline beyond the streets
    const th=SKTH[x],sl=SKSL[x],dd=P.day;
    if(SKY_T===1){const si=Math.floor(sl),fq=sl-si;sr=.035+(FOG[0]*.82-.035)*dd;sg=.022+(FOG[1]*.82-.022)*dd;sb=.06+(FOG[2]*.86-.06)*dd;ch=dd>.5?58:32;
      if(NT>.2&&fq>.12&&fq<.88&&hsh(Math.floor(sl*5),Math.floor(el*50))<.2){const k=(.2+hsh(Math.floor(el*50),Math.floor(sl*5))*.2)*NT;sr+=k;sg+=k*.72;sb+=k*.4;ch=46}
      if(th>.1&&el>th-.012&&Math.abs(fq-.5)<.15&&Math.sin(time*2.5+si)>.4){sr=1.3;sg=.1;sb=.1;ch=111}}
    else{// hazy far roofs or hills: a darker shade of the fog, with a few warm windows at night in the bazaar
      const k=SKY_T===3?.74:.8;sr=FOG[0]*k*(.55+.45*dd)+.012*NT;sg=FOG[1]*k*(.55+.45*dd)+.01*NT;sb=FOG[2]*k*(.6+.4*dd)+.02*NT;ch=dd>.5?58:32;
      if(NT>.2&&hsh(Math.floor(sl*6),Math.floor(el*60))<(SKY_T===2?.09:.07)){const w=.24*NT;sr+=w;sg+=w*(SKY_T===2?.7:.5);sb+=w*(SKY_T===2?.35:.3);ch=46}}}
  else if(SKY_T>1&&NT>.05){const g=NT*Math.exp(-el*10)*.075;sr+=g;sg+=g*(SKY_T===2?.55:.42);sb+=g*.3}   // the glow of a big city at night above its far roofs
  if(RAINB>.01&&!refl&&el>-.01&&rainbow(x,el)){sr+=RBR;sg+=RBG;sb+=RBB}   // a rainbow after the rain (fx.js)
  if(flash>.01){const f=flash*(.25+n*.9);sr+=f*.55;sg+=f*.6;sb+=f*.85}
  oR=sr;oG=sg;oB=sb;oC=ch;
}
/* northern lights: curtains of vertical rays with a sharp lower edge, green at the bottom, violet higher up, folding slowly.
   Everything that depends only on the compass angle is worked out once per screen column (auroraPrep) */
let AU_R=0,AU_G=0,AU_B=0,AU_I=0,AUB0,AUB1,AUK0,AUK1;
function auroraPrep(){
  if(!AUB0||AUB0.length!==cols){AUB0=new Float32Array(cols);AUB1=new Float32Array(cols);AUK0=new Float32Array(cols);AUK1=new Float32Array(cols)}
  const t=time;
  for(let x=0;x<cols;x++){const ang=yaw+AT[x],a2=ang-6.283185*Math.floor(ang/6.283185),da=wrapA(a2+1.5708);
    if(da>2.4||da<-2.4){AUK0[x]=AUK1[x]=0;continue}
    const win=sstep(2.4,1.2,Math.abs(da))*AUR*.78;
    for(let c=0;c<2;c++){const base=(c?.5:.3)+.07*Math.sin(a2*2.1+t*.06+c*2)+.04*Math.sin(a2*5.3-t*.09+c)+.05*(vnoise(a2*2.6+t*.035,c*9)-.5);
      const ray=vnoise(a2*46+Math.sin(a2*3+t*.11)*3+t*.18,c*5+t*.05),ray2=vnoise(a2*120+t*.3,c*7),k=(.22+1.05*ray*ray+.25*ray2)*(c?.55:1)*win;
      if(c){AUB1[x]=base;AUK1[x]=k}else{AUB0[x]=base;AUK0[x]=k}}}
}
function aurora(x,el){
  AU_I=0;AU_R=AU_G=AU_B=0;if(x<0||x>=cols)return;
  let tot=0,r=0,g=0,b=0;
  for(let c=0;c<2;c++){const kk=c?AUK1[x]:AUK0[x];if(kk<=0)continue;
    const d=el-(c?AUB1[x]:AUB0[x]);if(d<-.015)continue;
    const edge=d<0?(1+d/.015)*.45:Math.min(1,.45+d/.03),fall=Math.exp(-Math.max(0,d)/(c?.22:.34)),k=edge*fall*kk;
    const m=d<=0?0:d>=.42?1:d/.42;r+=k*(.06+.7*m*m);g+=k*(1-.75*m);b+=k*(.3+.6*m);tot+=k}
  AU_I=tot;AU_R=r;AU_G=g;AU_B=b;
}
