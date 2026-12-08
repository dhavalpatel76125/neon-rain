/* Neon Rain - terrain worlds: a voxel-space height field renderer.
   It writes into the same cell buffers as the city (colour, glyph, depth, kind, light), so themes, weather,
   fireworks, cats and reel mode all keep working. 1 unit = about 4 m, like the city. */
let TER=null,LMF=1;   // the terrain world on screen (its window arrays live in stream.js), and the cross-fade of old to new shadows
/* letters per material, from dark/sparse to bright/dense */
const MGLY=[" .,'\";vw"," .:;=%#@"," .`',:;*"," .,-:=+%"," .,:-=%#"," .^^AA&#"," ._-==#%"," .,'\":*%"," .,:;o%#"," .:;|%#M"," .:;%&@8"," .-_==#%"," .,:;=|#"].map(s=>[...s].map(c=>c.charCodeAt(0)));
/* steep rock, cliff and snow take their letter from which way the slope faces on screen: \ / or |, two choices per brightness level */
const ORI=[[" .`\\\\\\NN"," .'`\\\\\\N"],[" .,///Z%"," ..,///Z"],[" .:|||IH"," .':|||I"]].map(p=>p.map(s=>[...s].map(c=>c.charCodeAt(0))));

const wd2=(ax,ay,bx,by)=>{const dx=ax-bx,dy=ay-by;return dx*dx+dy*dy};

function hAt(x,y){const ix=Math.floor(x),iy=Math.floor(y),ax=x-ix,ay=y-iy,x0=ix&TM1,y0=iy&TM1,x1=(x0+1)&TM1,y1=(y0+1)&TM1;
  const a=TH[y0*TW+x0],b=TH[y0*TW+x1],c=TH[y1*TW+x0],d=TH[y1*TW+x1];return a+(b-a)*ax+(c-a)*ay+(a-b-c+d)*ax*ay}
function hAt1(x,y){x*=.5;y*=.5;const ix=Math.floor(x),iy=Math.floor(y),ax=x-ix,ay=y-iy,x0=ix&TLM,y0=iy&TLM,x1=(x0+1)&TLM,y1=(y0+1)&TLM;
  const a=TH1[y0*TL+x0],b=TH1[y0*TL+x1],c=TH1[y1*TL+x0],d=TH1[y1*TL+x1];return a+(b-a)*ax+(c-a)*ay+(a-b-c+d)*ax*ay}
const groundAt=(x,y)=>{const h=hAt(x,y);return h<TER.wl?TER.wl:h};
const matAt=(x,y)=>TMT[((Math.floor(y+.5))&TM1)*TW+((Math.floor(x+.5))&TM1)];

/* the sun of the chosen time of day: the stream relights every chunk in the background and fades the shadows over */
function terrainSun(T,az,el){tsSun(az,el)}

/* palettes */
const PAL={
  pine:mkPal({n:[.07,.2,.09,'^'],s:[.11,.28,.12,'^'],N:[.045,.13,.06,'|'],t:[.2,.12,.07,'|']}),
  pineS:mkPal({n:[.06,.17,.08,'^'],s:[.85,.88,.94,'*'],N:[.04,.11,.06,'|'],t:[.2,.12,.07,'|']}),
  broad:mkPal({L:[.11,.27,.07,'%'],l:[.2,.42,.1,'*'],d:[.06,.15,.05,'&'],t:[.22,.14,.08,'|']}),
  broadA:mkPal({L:[.3,.27,.06,'%'],l:[.45,.35,.08,'*'],d:[.18,.12,.04,'&'],t:[.22,.14,.08,'|']}),
  palm:mkPal({'-':[.11,.3,.07,true],'~':[.14,.36,.09,true],'.':[.1,.28,.07,true],"'":[.09,.26,.06,true],',':[.1,.28,.07,true],O:[.36,.24,.1,true],'\\':[.12,.32,.08,true],'/':[.12,.32,.08,true],_:[.1,.28,.07,true],'(':[.42,.32,.18,true],')':[.42,.32,.18,true],'|':[.42,.32,.2,true],o:[.3,.2,.08,true],'=':[.36,.3,.2,true]}),
  chalet:mkPal({S:[.86,.88,.94,'='],'/':[.22,.13,.07,true],'\\':[.22,.13,.07,true],_:[.22,.13,.07,true],'|':[.26,.15,.08,true],'=':[.36,.2,.09,'='],W:[1,.72,.35,'#',2],D:[.12,.07,.04],'#':[.3,.29,.28,true],"'":[.25,.2,.15,true]}),
  farm:mkPal({R:[.5,.12,.08,'='],'/':[.25,.1,.06,true],'\\':[.25,.1,.06,true],_:[.25,.1,.06,true],'|':[.45,.42,.38,true],c:[.85,.82,.74,'#'],w:[.6,.14,.09,'|'],W:[1,.75,.4,'#',2],D:[.2,.12,.06],'#':[.35,.33,.3,true],"'":[.25,.22,.15,true]}),
  hut:mkPal({'^':[.55,.42,.2,true],'/':[.4,.3,.14,true],'\\':[.4,.3,.14,true],_:[.4,.3,.14,true],'|':[.36,.24,.12,true],'#':[.5,.36,.2,'#'],W:[1,.7,.35,'#',2],'=':[.42,.3,.16,true]}),
  umbR:mkPal({_:[.85,.2,.15,true],'.':[.85,.2,.15,true],'-':[.85,.2,.15,true],'^':[.85,.2,.15,true],"'":[.85,.2,.15,true],'/':[.85,.2,.15,true],'\\':[.85,.2,.15,true],r:[.9,.18,.14,'#'],w:[.95,.93,.88,'#'],'|':[.6,.6,.6,true]}),
  umbB:mkPal({_:[.15,.4,.85,true],'.':[.15,.4,.85,true],'-':[.15,.4,.85,true],'^':[.15,.4,.85,true],"'":[.15,.4,.85,true],'/':[.15,.4,.85,true],'\\':[.15,.4,.85,true],r:[.12,.38,.9,'#'],w:[.95,.92,.5,'#'],'|':[.6,.6,.6,true]}),
  boat:mkPal({'|':[.3,.22,.15,true],_:[.5,.4,.3,true],W:[1,.8,.45,'#',2],'\\':[.55,.12,.08,true],'/':[.55,.12,.08,true],h:[.6,.14,.1,'=']}),
  boatB:mkPal({'|':[.3,.22,.15,true],_:[.5,.4,.3,true],W:[1,.8,.45,'#',2],'\\':[.12,.25,.55,true],'/':[.12,.25,.55,true],h:[.9,.9,.88,'=']}),
  sail:mkPal({'|':[.35,.28,.2,true],'\\':[.85,.84,.8,true],S:[.95,.94,.9],_:[.5,.4,.3,true],h:[.85,.85,.82,'='],'/':[.6,.6,.6,true]}),
  sailR:mkPal({'|':[.35,.28,.2,true],'\\':[.9,.3,.2,true],S:[.92,.35,.22],_:[.5,.4,.3,true],h:[.15,.3,.6,'='],'/':[.6,.6,.6,true]}),
  camel:mkPal({b:[.62,.45,.26],')':[.55,.4,.22,true],'_':[.55,.4,.22,true],'/':[.55,.4,.22,true],'\\':[.55,.4,.22,true],'(':[.55,.4,.22,true],o:[.1,.08,.06,true],'>':[.55,.4,.22,true],'|':[.5,.36,.2,true],'^':[.4,.3,.18,true]}),
  sheep:mkPal({o:[.88,.86,.8],'.':[.88,.86,.8,true],'>':[.3,.25,.22,true],H:[.25,.2,.18],e:[.05,.05,.05],'|':[.25,.2,.18,true],'/':[.25,.2,.18,true],'\\':[.25,.2,.18,true]}),
  cowB:mkPal({B:[.42,.25,.14],W:[.85,.82,.78],H:[.4,.24,.13],e:[.04,.03,.03],n:[.6,.42,.38],'^':[.8,.78,.7,true],T:[.3,.2,.12],'|':[.3,.18,.1,true],'/':[.3,.18,.1,true],'\\':[.3,.18,.1,true]}),
  cowW:mkPal({B:[.85,.83,.8],W:[.12,.1,.1],H:[.82,.8,.77],e:[.04,.03,.03],n:[.7,.5,.48],'^':[.8,.78,.7,true],T:[.3,.28,.26],'|':[.5,.48,.46,true],'/':[.5,.48,.46,true],'\\':[.5,.48,.46,true]}),
  fire:mkPal({f:[1.3,.45,.08,'^',3],F:[1.6,.75,.15,'*',3],Y:[1.9,1.4,.4,'#',3],y:[1.7,1.1,.3,'@',3],'\\':[.3,.18,.1,true],'/':[.3,.18,.1,true],X:[.9,.3,.05,'%',3],'=':[.28,.27,.26,true]}),
  rock:mkPal({'.':[.4,.39,.37,true],'-':[.4,.39,.37,true],_:[.4,.39,.37,true],'/':[.36,.35,.33,true],'\\':[.3,.29,.28,true],'#':[.42,.41,.39,'%']}),
  sph:mkPal({h:[1,.81,.5,'='],H:[.74,.55,.28,'-'],f:[1.03,.82,.53,'#'],e:[.36,.27,.16,'o'],n:[.82,.63,.4,'#'],m:[.66,.5,.31,'-'],b:[1.02,.8,.5],s:[.62,.47,.29],t:[.76,.58,.34],p:[.97,.76,.47,'#'],S:[.85,.7,.49,'_'],w:[.64,.48,.28,'-'],c:[.94,.75,.46],k:[.58,.43,.25,'_']}),
  bird:mkPal({'\\':[.08,.08,.1,true],'/':[.08,.08,.1,true],_:[.08,.08,.1,true],v:[.08,.08,.1,true],'-':[.08,.08,.1,true]}),
  gull:mkPal({'\\':[.92,.92,.95,true],'/':[.92,.92,.95,true],_:[.92,.92,.95,true],v:[.6,.6,.62,true],'-':[.92,.92,.95,true]})
};
function cabinPal(c){return mkPal({R:[.25,.24,.26,'='],'/':[.18,.17,.18,true],'\\':[.18,.17,.18,true],_:[.18,.17,.18,true],'|':[c[0]*.6,c[1]*.6,c[2]*.6,true],c:[c[0],c[1],c[2],'='],W:[1,.78,.42,'#',2],D:[.12,.08,.05],"'":[.2,.18,.15,true]})}
function personPal(c,skin){return mkPal({h:skin||[.55,.4,.3],B:c,L:[c[0]*.4+.05,c[1]*.4+.05,c[2]*.4+.07],o:skin||[.55,.4,.3],H:c,'/':c,'\\':c,'|':[.2,.2,.25]})}
/* object types: bitmap(s), world size, how far away it is still drawn */
const OT={
  pine:{bm:PINE,hd:PINE_HD,w:1.25,h:3,vd:155},broad:{bm:BROAD,hd:BROAD_HD,w:2.3,h:2.5,vd:155},palm:{bm:PALM,hd:PALM_HD,w:2.2,h:3.2,vd:170},
  chalet:{bm:CHALET,w:5,h:3.4,vd:260,views:{F:[CHALET_F,3.7,3.5],B:[CHALET_B,3.7,3.5]}},cabin:{bm:CABIN,w:3.4,h:2.3,vd:260,views:{F:[CABIN_F,2.3,2.2],B:[CABIN_B,2.3,2.2]}},
  farm:{bm:FARM,w:7,h:3.6,vd:260,views:{F:[FARM_F,3.9,3.7],B:[FARM_B,3.9,3.7]}},hut:{bm:HUT,w:3.6,h:3.3,vd:220,views:{F:[HUT,3.6,3.3],B:[HUT_B,3.6,3.3]}},
  umb:{bm:UMB,w:1.1,h:.72,vd:90},boat:{bm:BOAT,w:1.5,h:.9,vd:200,views:{F:[BOAT_F,.8,.9],B:[BOAT_F,.8,.9]}},sail:{bm:SAIL,w:1.6,h:1.9,vd:240,views:{F:[SAIL_F,.75,1.9],B:[SAIL_F,.75,1.9]}},
  camel:{fr:[CAMEL_A,CAMEL_B],w:.95,h:.62,vd:150,views:{F:[CAMEL_F,.42,.62],B:[CAMEL_K,.42,.6]}},sheep:{fr:[SHEEP_A,SHEEP_B],w:.36,h:.22,vd:90},
  cow:{fr:[TCOW_A,TCOW_B],w:.62,h:.38,vd:110,views:{F:[TCOW_F,.3,.38],B:[TCOW_K,.3,.36]}},
  person:{fr:[PERSON_A,PERSON_B],w:.2,h:.46,vd:80},fire:{bm:FIRE,w:.5,h:.45,vd:200},rock:{bm:ROCK,w:1.6,h:.7,vd:150},
  sphinx:{bm:SPH_S,bmF:SPH_F,bmQ:SPH_Q,bmB:SPH_B,w:19,h:5.4,wF:6.4,wB:6,vd:330},bird:{fr:[BIRD_A,BIRD_B,BIRD_C],w:.5,h:.2,vd:160},gull:{fr:[BIRD_A,BIRD_B,BIRD_C],w:.55,h:.22,vd:160}
};

/* ---------- the renderer ---------- */
/* fog by distance comes from a table (one per world, covering 0..400 units): tens of thousands of cells per frame */
const FOGT=new Float32Array(4097),FOGS=4095/400;let FOGTk=-1,SHN=0,SHF=null,HZD=1e9,TMAXF=300,T55F=200;
let TSKG=3,WRAP=0,WRAPK=1,TMTX=false,SDX=0,SDY=0,SDZ=1,aRk=0,aGk=0,aBk=0,sRk=0,sGk=0,sBk=0,mRk=0,mGk=0,mBk=0,nRk=0,nGk=0,nBk=0,TFAR=300;
let SNOWW=false,SWR=0,SWG=0,SWB=0,SLR=0,SLG=0,SLB=0,SMR=0,SMG=0,SMB=0;
const MDX=Math.cos(1.1)*Math.cos(.32),MDY=Math.sin(1.1)*Math.cos(.32),MDZ=Math.sin(.32);
const FLW=[[1,.82,.18],[.95,.95,.9],[.62,.38,.95]];   // wildflowers: yellow, white, violet
/* a flower is about one screen cell at any distance: the grid it is picked from gets finer close to the camera */
let FLQ=0;function flowerAt(x,y,tr){const c=tr<2.5?128:tr<5?64:tr<10?32:tr<20?16:8,ix=Math.floor(x*c),iy=Math.floor(y*c),h=hsh(ix*7+c+911,iy);
  if(h<=.86)return false;const f=vn2(x*.07+31,y*.07+11);if(h<=(f>.55?.86+(1-f)*.25:.985))return false;FLQ=hsh(ix,iy*3+c);return true}   // how rare a flower is here: drifts of them, a few between
function terrainLight(){
  SDX=SX*CEL;SDY=SY*CEL;SDZ=SEL;
  // a low sun gets more light from the whole sky, so evening shadows keep their colour instead of crushing to black
  const am=P.amb+.12*P.day*clamp((.45-P.el)/.3,0,1),tr=SKYH[0]*.6+SKYT[0]*.4,tg=SKYH[1]*.6+SKYT[1]*.4,tb=SKYH[2]*.6+SKYT[2]*.4,tm=Math.max(tr,tg,tb,.001);
  aRk=am*(.55+.45*tr/tm)*.82;aGk=am*(.55+.45*tg/tm)*.86;aBk=am*(.55+.45*tb/tm)*.95+.06*P.day;   // a cool fill from the blue sky
  const lo=1-SEL,sk=SI*1.22*(1+.8*lo*lo);sRk=P.sun[0]*sk;sGk=P.sun[1]*sk;sBk=P.sun[2]*sk;   // a low sun is warmer and stronger on gentle ground
  WRAP=.35*lo;WRAPK=1/(1+WRAP);
  const mk=NT*(1-OC*.7)*2.4;mRk=.3*mk;mGk=.37*mk;mBk=.56*mk;
  const na=NT*.075;nRk=na*.7;nGk=na*.85+AUR*.012;nBk=na*1.4+AUR*.006;
  WINK=.12+1.05*NT;
  // falling snow settles on gentle ground: its colour under this light, worked out once per frame
  SNOWW=!!WT.snow;SWR=.85*aRk+.04*NT;SWG=.88*aGk+.05*NT;SWB=.95*aBk+.07*NT;SLR=.935*sRk;SLG=.968*sGk;SLB=1.045*sBk;SMR=1.105*mRk;SMG=1.144*mGk;SMB=1.235*mBk;
}
/* warm pools of light at night: campfires, and windows of houses */
const LPX=new Float32Array(10),LPY=new Float32Array(10),LPK=new Float32Array(10),LPR=new Float32Array(10);let NFL=0;
function terrainLamps(){NFL=0;if(NT<.05)return;
  forChunks(95,S=>{for(const f of S.lamps){if(NFL>=10)return;const dx=f.x-px,dy=f.y-py;if(dx*dx+dy*dy>8100)continue;
    LPX[NFL]=f.x;LPY[NFL]=f.y;LPR[NFL]=f.r;LPK[NFL]=NT*f.k*(f.fire?.82+.18*Math.sin(time*9+f.ph)*Math.sin(time*5.3):1);NFL++}})}
/* per column, the row the land had reached when the march passed each of these distances: a sprite at depth d cannot show
   below that row for the largest distance under d, so the billboards skip cells the land already hides */
const DK=new Float32Array([2,3.2,5.1,8.2,13,21,33.5,53.7,86,137,220,352,1e9]),NDK=12;
const HRD=26,HRZ=23;let CLPD=null,CLPX=null;   // beyond HRD units every odd column takes the land from its two neighbours
function renderTerrain(){
  const T=TER,WL=T.wl,cz=CZ,fd=FOGD,hz=T.wd.haze,dayH=P.day*(1-OC*.6)*.25,mxH=T.maxH;
  terrainLight();terrainLamps();TMTX=!!THEMES[TI].matrix;
  if(FOGTk!==fd){FOGTk=fd;for(let k=0;k<4096;k++)FOGT[k]=1-Math.exp(-k/FOGS*fd)}
  const g0=groundAt(px,py),gh=cz-g0,high=gh>2.5,tSkip=high?3:TSKG,rowK=.55/(Math.max(.3,gh)*fR),stK=.021;   // rowK: ground covered by one screen row, per distance squared
  // high above the land the view reaches a little further (the window holds at least 384 units on every side)
  const tmax=Math.min(370,TFAR+(gh>20?Math.min(40,(gh-20)*1.5):0)),t55=tmax*.68;TMAXF=tmax;T55F=t55;
  // where the far land has melted into the haze (fog above .75): its letters dissolve there and the final pass shows it like the sky
  {let z=0;for(;z<tmax;z+=2){let fo=FOGT[(z*FOGS)|0];if(z>t55){const s=(z-t55)/(tmax-t55),s2=s*s*(3-2*s);fo+=(1-fo)*s2*s2}if(fo>.75)break}HZD=z}
  for(let x=0;x<cols;x++){skyCell(x,-1,0,true);HZR[x]=oR;HZG[x]=oG;HZB[x]=oB;
    FCR[x]=oR+(hz[0]*oR*1.6-oR)*dayH;FCG[x]=oG+(hz[1]*oG*1.6-oG)*dayH;FCB[x]=oB+(hz[2]*oB*1.6-oB)*dayH}
  SHN=T.wd.sheen?SI*(1-SEL)*(1-SEL)*(1-OC)*.8:0;if(!SHF||SHF.length!==cols)SHF=new Float32Array(cols);
  for(let x=0;x<cols;x++){if(SHN<=0){SHF[x]=0;continue}const dx=fx+rx*CX[x],dy=fy+ry*CX[x],c=(dx*SX+dy*SY)/Math.hypot(dx,dy);SHF[x]=c>0?c*c*c*SHN:0}
  // the march starts where the ground can first come onto the screen: nothing nearer can show above the bottom row
  let t0=.12;const rb=rows-hor;
  if(rb>1){const tA=Math.min(30,gh*fR/rb);if(tA>.2){let hN=WL;const x0=Math.floor(px-tA),x1=Math.floor(px+tA)+1,y0=Math.floor(py-tA),y1=Math.floor(py+tA)+1;
    for(let j=y0;j<=y1;j++){const o=(j&TM1)*TW;for(let i=x0;i<=x1;i++){const m=TH[o+(i&TM1)];if(m>hN)hN=m}}   // the highest ground within that reach
    if(cz>hN)t0=clamp(.88*(cz-hN)*fR/rb,.12,30)}}
  const FK=1/(fR*Math.max(.05,cz-WL)),useCl=CSK<1;
  if(!CLPD||CLPD.length!==cols*NDK){CLPD=new Int16Array(cols*NDK);CLPX=new Int16Array(cols)}
  for(let x=0;x<cols;x++){
    const dx=fx+rx*CX[x],dy=fy+ry*CX[x],aix=Math.abs(dx)>1e-9?Math.abs(1/dx):1e9,aiy=Math.abs(dy)>1e-9?Math.abs(1/dy):1e9,cb=x*NDK,tStop=(x&1)?HRD:tmax;
    let clip=rows,t=t0,h=hAt(px+dx*t,py+dy*t),pg=h,pt=t,pyy=hor+(cz-(h<WL?WL:h))*fR/t,n=0,bxT=-1,FU=-1,kk=0,dkn=DK[0],cl=1,clT=-99;
    while(clip>0){
      {let st=.016+t*stK;if(t<24){const rs=t*t*rowK,cp=t<8?.5:.7;if(rs>st)st=rs<cp?rs:cp}
        if(t<FU){let s2=t*t*FK;if(s2>FU-t)s2=FU-t;if(s2>st)st=s2}   // over open water one step can cover a whole screen row
        t+=st}
      if(t>tStop)break;
      if(t>=dkn){do{CLPD[cb+kk]=clip;kk++}while(t>=DK[kk]);dkn=DK[kk]}
      let wx=px+dx*t,wy=py+dy*t;
      if(t>tSkip&&t>=bxT){// on entering a 32-unit block: skip it whole if its highest point still lands below what is already drawn
        const tx2=Math.floor(wx*.03125),ty2=Math.floor(wy*.03125),tk2=(ty2&31)*32+(tx2&31);
        {const hm=TMX2[tk2],ex=(dx>0?(tx2*32+32-wx):(wx-tx2*32))*aix,ey=(dy>0?(ty2*32+32-wy):(wy-ty2*32))*aiy,te=t+(ex<ey?ex:ey)+.02;bxT=te;
          if(hor+(cz-hm)*fR/(cz>hm?te:t)>=clip){t=te;if(t>tStop)break;if(t>=dkn){do{CLPD[cb+kk]=clip;kk++}while(t>=DK[kk]);dkn=DK[kk]}
            wx=px+dx*t;wy=py+dy*t;const g2=t<100?hAt(wx,wy):hAt1(wx,wy);pyy=hor+(cz-(g2<WL?WL:g2))*fR/t;pt=t;pg=g2;continue}
          FU=hm<=WL+.06?te:-1}}   // a block of open water: big steps, about one screen row each
      let g;
      if(t<80){const ix=Math.floor(wx),iy=Math.floor(wy),ax=wx-ix,ay=wy-iy,x0=ix&TM1,y0=(iy&TM1)*TW,x1=(x0+1)&TM1,y1=((iy+1)&TM1)*TW,a=TH[y0+x0],b=TH[y0+x1],c=TH[y1+x0];g=a+(b-a)*ax+(c-a)*ay+(a-b-c+TH[y1+x1])*ax*ay}
      else if(t<100){const a=hAt(wx,wy),b=hAt1(wx,wy),s=(t-80)*.05;g=a+(b-a)*s}else g=hAt1(wx,wy);
      const hs=g<WL?WL:g,y=hor+(cz-hs)*fR/t;
      if(y<clip){
        let r0=Math.ceil(y-.5);if(r0<0)r0=0;
        const dyy=pyy-y;if(useCl&&t-clT>t*.06+.5){cl=cloudAt(wx,wy);clT=t}   // cloud shadow: it changes slowly, so only every few units
        for(let r=clip-1;r>=r0;r--){let f=dyy>1e-6?(pyy-(r+.5))/dyy:1;f=f<0?0:f>1?1:f;
          const tr=pt+(t-pt)*f;shadeT(r*cols+x,x,tr,px+dx*tr,py+dy*tr,pg+(g-pg)*f,WL,cl,t55,tmax)}
        clip=r0}
      pyy=y;pt=t;pg=g;
      if((++n&7)===0){const ym=hor+(cz-mxH)*fR/t;if(ym>=clip&&(cz<mxH||clip<=hor))break}
    }
    for(;kk<NDK;kk++)CLPD[cb+kk]=clip;CLPX[x]=clip;
  }
  // far land on odd columns: half the horizontal resolution is plenty out there, so it comes from the two neighbours
  for(let x=1;x<cols;x+=2){const cl=CLPX[x];if(cl<=0)continue;const xr=x+1<cols?x+1:x-1;
    for(let r=0;r<cl;r++){const i=r*cols+x,a=i-1,b=r*cols+xr,ka=K[a],kb=K[b];if(!ka&&!kb)continue;
      const za=ka?Z[a]:1e9,zb=kb?Z[b]:1e9;let s;
      if(za>=HRZ&&zb>=HRZ){if(ka===7&&kb===7){CR[i]=(CR[a]+CR[b])*.5;CG[i]=(CG[a]+CG[b])*.5;CB[i]=(CB[a]+CB[b])*.5;CH[i]=(r&1)?CH[a]:CH[b];Z[i]=za<zb?za:zb;K[i]=7;continue}s=a}
      else if(za>=HRZ)s=a;else if(zb>=HRZ)s=b;else s=za>zb?a:b;
      const ks=K[s];if(!ks)continue;CR[i]=CR[s];CG[i]=CG[s];CB[i]=CB[s];CH[i]=CH[s];Z[i]=Z[s];K[i]=ks;if(ks===6){WXA[i]=WXA[s];WYA[i]=WYA[s];WDA[i]=WDA[s]}}}
  // sky above, and haze where the land runs out
  for(let r=0;r<rows;r++){const dyr=r+.5-hor;
    for(let x=0;x<cols;x++){const i=r*cols+x;if(K[i])continue;
      if(dyr<=.05){skyCell(x,r,-dyr/fR);CR[i]=oR;CG[i]=oG;CB[i]=oB;CH[i]=oC}
      else{CR[i]=HZR[x];CG[i]=HZG[x];CB[i]=HZB[x];CH[i]=32}
      K[i]=4}}
  drawTerrainObjects();
}
function shadeT(i,x,tr,wx,wy,g,WL,cl,t55,tmax){
  let ar,ag,ab,nx,ny,nz,sN,sO,sky,mv,m,vr;
  if(tr>55){// far away one texel covers several cells: nearest samples are enough and much cheaper
    const ci=(Math.floor(wy+.5)&TM1)*TW+(Math.floor(wx+.5)&TM1),a=ci*6,q=((Math.floor(wy*.5+.5)&TLM)*TL+(Math.floor(wx*.5+.5)&TLM))*4;
    ar=TA[a];ag=TA[a+1];ab=TA[a+2];nx=TA[a+3];ny=TA[a+4];nz=TA[a+5];sN=TLA[q];sO=TLA[q+1];sky=TLA[q+2];mv=TLA[q+3];m=TMT[ci];vr=TVR[ci]*.00392-.5;
  }else{
  const ix=Math.floor(wx),iy=Math.floor(wy),ax=wx-ix,ay=wy-iy,x0=ix&TM1,y0=iy&TM1,x1=(x0+1)&TM1,y1=(y0+1)&TM1;
  const a=(y0*TW+x0)*6,b=(y0*TW+x1)*6,c=(y1*TW+x0)*6,d=(y1*TW+x1)*6,w0=(1-ax)*(1-ay),w1=ax*(1-ay),w2=(1-ax)*ay,w3=ax*ay;
  ar=TA[a]*w0+TA[b]*w1+TA[c]*w2+TA[d]*w3;ag=TA[a+1]*w0+TA[b+1]*w1+TA[c+1]*w2+TA[d+1]*w3;ab=TA[a+2]*w0+TA[b+2]*w1+TA[c+2]*w2+TA[d+2]*w3;
  nx=TA[a+3]*w0+TA[b+3]*w1+TA[c+3]*w2+TA[d+3]*w3;ny=TA[a+4]*w0+TA[b+4]*w1+TA[c+4]*w2+TA[d+4]*w3;nz=TA[a+5]*w0+TA[b+5]*w1+TA[c+5]*w2+TA[d+5]*w3;
  const mi=((Math.floor(wy+.5))&TM1)*TW+((Math.floor(wx+.5))&TM1);m=TMT[mi];vr=TVR[mi]*.00392-.5;
  // light map: sun shadow (old and new, cross-faded), sky/ambient occlusion, moon shadow
  const lu=wx*.5,lv=wy*.5,li=Math.floor(lu),lj=Math.floor(lv),la=lu-li,lb=lv-lj,i0=li&TLM,j0=lj&TLM,i1=(i0+1)&TLM,j1=(j0+1)&TLM;
  const q0=(j0*TL+i0)*4,q1=(j0*TL+i1)*4,q2=(j1*TL+i0)*4,q3=(j1*TL+i1)*4,v0=(1-la)*(1-lb),v1=la*(1-lb),v2=(1-la)*lb,v3=la*lb;
  sN=TLA[q0]*v0+TLA[q1]*v1+TLA[q2]*v2+TLA[q3]*v3;sO=TLA[q0+1]*v0+TLA[q1+1]*v1+TLA[q2+1]*v2+TLA[q3+1]*v3;
  sky=TLA[q0+2]*v0+TLA[q1+2]*v1+TLA[q2+2]*v2+TLA[q3+2]*v3;mv=TLA[q0+3]*v0+TLA[q1+3]*v1+TLA[q2+3]*v2+TLA[q3+3]*v3;
  }
  // fine detail close to the camera so the ground never looks blocky
  if(tr<7){const k=1-tr/7,n1=vn2(wx*3.3,wy*3.3)-.5,n2=tr<2.5?(vn2(wx*9.1+5,wy*9.1)-.5)*(1-tr/2.5):0,dn=(n1*.5+n2*.6)*k;ar*=1+dn;ag*=1+dn;ab*=1+dn*.9;vr+=dn*1.4}
  // grass and meadows: broad drifts of olive and yellow-green, and more varied letters
  let vk=1.3;if(m===M_GRASS||m===M_MEADOW){vk=2.2;if(tr<170){const tn=(vn2(wx*.05+17,wy*.05+3)-.5)*.3+(tr<60?(vn2(wx*.31+5,wy*.31+9)-.5)*.18:0);ar*=1+tn*1.5;ag*=1+tn*.45;ab*=1-tn*.5}}
  const ndl=nx*SDX+ny*SDY+nz*SDZ,shd=(sO+(sN-sO)*LMF)*cl;let lam=(ndl+WRAP)*WRAPK;lam=lam>0?lam*shd:0;   // wrap lighting: low sun still grazes gentle slopes; cloud shadows drift over
  let mo=nx*MDX+ny*MDY+nz*MDZ;mo=mo>0?mo*mv:0;
  let r=ar*(aRk*sky+sRk*lam+mRk*mo+nRk*sky),gg=ag*(aGk*sky+sGk*lam+mGk*mo+nGk*sky),bb=ab*(aBk*sky+sBk*lam+mBk*mo+nBk*sky);
  if(NFL)for(let k=0;k<NFL;k++){const ex=wx-LPX[k],ey=wy-LPY[k],q=ex*ex+ey*ey,R=LPR[k];if(q<R*R){const a=1-Math.sqrt(q)/R,kk=a*a*LPK[k];r+=ar*kk*2.4+kk*.05;gg+=ag*kk*1.25+kk*.022;bb+=ab*kk*.35}}
  let gc=-1;
  if(m===M_PYR){if(tr<34){const cs=g*2.7,fq=cs-Math.floor(cs),odd=Math.floor(cs)&1,f=1-tr/34,k=1+(odd?.07:-.07)*f;r*=k;gg*=k;bb*=k;if(fq<.2&&tr<26)gc=95}}
  else if(m===M_SNOW&&SI>.3&&tr>2.5&&tr<30&&hsh(Math.floor(wx*4),Math.floor(wy*4))>.994){r+=.5*SI;gg+=.5*SI;bb+=.55*SI;gc=42}
  else if(m===M_SAND&&tr<45&&TER.wd.ripples){const rp=Math.sin((wx*.8+wy*.55)*3.1+vn2(wx*.2,wy*.2)*6);if(rp>.9){gc=126;const k=1.06;r*=k;gg*=k;bb*=k}}
  else if(vk>2&&tr<45&&flowerAt(wx,wy,tr)){// wildflowers in the grass, thick in some drifts
    const q=FLQ,fc=q<.45?FLW[0]:q<.75?FLW[1]:FLW[2],li=1.7*(sky+lam*.9);
    r=fc[0]*(aRk*sky+sRk*lam+mRk*mo)*li+nRk;gg=fc[1]*(aGk*sky+sGk*lam+mGk*mo)*li+nGk;bb=fc[2]*(aBk*sky+sBk*lam+mBk*mo)*li+nBk;gc=q<.75?42:43}
  // desert sand against a low sun: light scattered forward through the grains glows warm, slopes take a sheen, crests glint
  if(SHF[x]>.003&&(m===M_SAND||m===M_DIRT||m===M_WSAND)&&tr<230){const f=SHF[x]*(.08+.6*(1-nz)+.5*lam)*(tr<30?1:1-(tr-30)/200);
    // the glowing evening sky lights the slopes that face the sun more than those turned away: the dunes keep their shape against the light
    // and sand takes the low sun hard (little wrap), so the slip faces fall into shade
    const sw=WRAP*.2,l2=ndl+sw>0?(ndl+sw)/(1+sw)*shd:0,dl=l2-lam;r+=ar*sRk*dl;gg+=ag*sGk*dl;bb+=ab*sBk*dl;
    let sg=1+(nx*SX+ny*SY)*2.4*SHN;sg=sg<.55?.55:sg>1.5?1.5:sg;r*=sg;gg*=sg;bb*=sg;
    r+=f*1.05;gg+=f*.62;bb+=f*.26;
    if(gc<0&&tr<42&&lam>.55&&SHF[x]>.06&&hsh3(Math.floor(wx*5),Math.floor(wy*5),(time*3|0))>.992){const k=.9*SHF[x]/SHN;r+=k*1.3;gg+=k*1.05;bb+=k*.6;gc=hsh(i,7)>.5?39:42}}
  if(SNOWW&&m!==M_ROCK&&m!==M_CLIFF&&nz>.75){const k=.45*(nz-.75)*4*(1-vr*.6);r+=(SWR+SLR*lam+SMR*mo-r)*k;gg+=(SWG+SLG*lam+SMG*mo-gg)*k;bb+=(SWB+SLB*lam+SMB*mo-bb)*k}
  if(g<WL){CR[i]=r;CG[i]=gg;CB[i]=bb;CH[i]=-1;Z[i]=tr;K[i]=6;WXA[i]=wx;WYA[i]=wy;WDA[i]=WL-g;return}
  let fo=FOGT[(tr*FOGS)|0],fr=FCR[x],fg=FCG[x],fb=FCB[x];
  if(tr>t55){const s=(tr-t55)/(tmax-t55),s2=s*s*(3-2*s);fo+=(1-fo)*s2*s2;fr+=(HZR[x]-fr)*s2;fg+=(HZG[x]-fg)*s2;fb+=(HZB[x]-fb)*s2}
  const L=r>gg?(r>bb?r:bb):(gg>bb?gg:bb);
  CR[i]=r+(fr-r)*fo;CG[i]=gg+(fg-gg)*fo;CB[i]=bb+(fb-bb)*fo;
  if(gc<0){
    if(fo>.75&&(DITH[Math.imul(i,2246822519)>>>24]+.15)*3.333<(fo-.75)*4.5)gc=32;   // far away the letters melt into the haze instead of standing out like a skyline
    else{let gi=(Math.sqrt(L)*6.2+vr*vk+DITH[Math.imul(i,2654435761)>>>24]*1.4)*(1-fo*fo*.8);gi=gi<0?0:gi>7?7:gi|0;
      // only steep, broken rock takes its letter from the way the face leans (\ / |), and only here and there, so cliffs are not hatched
      if(nz<.6&&gi>=2&&(m===M_ROCK||m===M_CLIFF)&&hsh(Math.floor(wx*2)+313,Math.floor(wy*2))>.35){const sl=nx*rx+ny*ry,o=sl>.3?0:sl<-.3?1:nz<.45?2:-1;gc=o<0?MGLY[m][gi]:ORI[o][(Math.imul(i,2246822519)>>>23)&1][gi]}
      else gc=MGLY[m][gi]}}
  else if(fo>.6)gc=-1;
  CH[i]=TMTX?-1:gc;Z[i]=tr;K[i]=7;
}
/* calm water takes a sparse letter (about half its cells stay blank, so the reflection carries the picture); crests and troughs are broken up */
const WRC=[..." ..,'`~-"].map(c=>c.charCodeAt(0));
/* a sine table for the waves: thousands of water cells per frame, and waves do not need full precision */
const SINT=new Float32Array(4096).map((_,k)=>Math.sin(k/4096*Math.PI*2)),SINK=4096/(Math.PI*2);
/* how much of the bottom shows through, per colour, by depth x clarity (0..12): red fades first, then green */
const EXT=new Float32Array(257*3);for(let k=0;k<=256;k++){const d=k*12/256,tB=Math.exp(-d*.55),tG=tB*Math.exp(-d*.35);EXT[k*3]=tG*Math.exp(-d*1.5);EXT[k*3+1]=tG;EXT[k*3+2]=tB}
/* water: see-through shallows, mirror reflections with wobble and Fresnel, sun glitter, shoreline foam, or ice */
function waterPass(){
  const T=TER,wd=T.wd,WL=T.wl,ice=T.ice,h0=Math.max(.05,CZ-WL),tmax=TMAXF,t55=T55F;
  const wc=wd.water,dc=wd.deep,clar=wd.clar,foamD=wd.foam||0,wavy=wd.wave===undefined?1:wd.wave,mir=wd.mirror||0;
  const lw=P.amb*.95+SI*SEL*.75+NT*.05*(1-OC*.5),lwR=lw*(.8+.2*P.sun[0]),lwG=lw*(.85+.15*P.sun[1]),lwB=lw;
  const sunOK=SI>.02&&OC<.95,moonOK=WT.clear&&NT>.75,sk=SI*(1-OC*.8);
  // under a low sun the sea mirrors the sky a little darker than the sky itself, so the horizon line stays
  const rk=1-.28*(ice?0:P.day*sstep(.5,.1,P.el)),rW=Math.max(0,Math.floor(hor)-2);   // the water lies below the horizon (the eye is always above it)
  for(let x=0;x<cols;x++){
    let axis=-1,sR=-1,sG=0,sB=0;const ang=yaw+AT[x],dA=wrapA(ang-P.az),dM=wrapA(ang-1.1),sunC=sunOK&&!ice&&dA<.7&&dA>-.7,moonC=moonOK&&!ice&&dM<.6&&dM>-.6,fcr=FCR[x],fcg=FCG[x],fcb=FCB[x];
    for(let r=rW;r<rows;r++){const i=r*cols+x,ki=K[i];
      if(ki!==6){if(ki!==3)axis=-1;continue}   // a billboard standing in front of the water does not start a new mirror
      if(axis<0)axis=r;
      const d=Z[i];if(d>HRD&&(x&1)&&x+1<cols)continue;   // far water on odd columns: from the neighbours, below
      const dep=WDA[i],wx=WXA[i],wy=WYA[i],ct=h0/Math.sqrt(h0*h0+d*d);
      const q1=1-ct,q2=q1*q1;let F=.02+.98*q2*q2*q1;if(F<mir)F=mir;   // still water (a fjord, a lake) mirrors well even close by
      const wv=ice?0:(SINT[((wx*1.7+wy*.9+time*1.9)*SINK|0)&4095]+SINT[((wx*.8-wy*1.6-time*1.3)*SINK|0)&4095]*.8+(d<40?SINT[(((wx+wy)*3.1+time*3.3)*SINK|0)&4095]*.35:0))*wavy;
      // reflection: mirror this row about the top of its water run (the shoreline behind it), wobbled by the waves
      const amp=Math.min(2.6,7/d+.25);let rr=2*axis-r-1+Math.round(wv*amp*.55),cc=x+(wv>1.25?1:wv<-1.25?-1:0);cc=cc<0?0:cc>=cols?cols-1:cc;
      let RR,RG,RB;
      if(rr>=0&&rr<axis&&K[rr*cols+cc]!==6){let j=rr*cols+cc;
        if(K[j]===3&&Z[j]<d-2){// something standing in front of the water (a palm on the beach) is not in its mirror: look beside it for what lies behind
          let q=-1;for(let s=1;s<8&&q<0;s++){const a=cc-s,b=cc+s;if(a>=0){const ja=rr*cols+a;if(K[ja]!==6&&!(K[ja]===3&&Z[ja]<d-2))q=ja}if(q<0&&b<cols){const jb=rr*cols+b;if(K[jb]!==6&&!(K[jb]===3&&Z[jb]<d-2))q=jb}}
          j=q}
        if(j>=0){RR=CR[j];RG=CG[j];RB=CB[j]}else{skyCell(x,rr,(hor-(rr+.5))/fR,true);RR=oR;RG=oG;RB=oB}}
      else if(rr<0){if(sR<0){skyCell(x,-8,(hor+8.5)/fR,true);sR=oR;sG=oG;sB=oB}RR=sR;RG=sG;RB=sB}
      else{skyCell(x,rr,(hor-(rr+.5))/fR);RR=oR;RG=oG;RB=oB}
      RR*=rk;RG*=rk;RB*=rk;
      let br,bg,bb,ch;
      if(ice){// frozen lake: pale ice, a dull mirror, cracks and snow drifts
        F=.06+F*.62;br=CR[i];bg=CG[i];bb=CB[i];
        const dr=vn2(wx*.13,wy*.13),cw=d<30?.012*(1-d/30):0,cr=cw>0?Math.abs(vn2(wx*.42,wy*.42)-.5):1,cr2=cw>0?Math.abs(vn2(wx*1.1+7,wy*1.1)-.5):1;
        if(dr>.6){const k=(dr-.6)*2.5;br+=(CR[i]*1.45-br)*k;bg+=(CG[i]*1.4-bg)*k;bb+=(CB[i]*1.3-bb)*k;F*=1-k*.8}
        const crack=cr<cw||cr2<cw*.7;ch=crack?(hsh(x,r)>.5?47:92):dr>.68?61:d<40&&hsh3(x,r,7)>.9?95:45;if(crack){br*=.55;bg*=.6;bb*=.7}
      }else{
        // the bottom shows through shallow water, but red fades first, then green: shallows turn clear turquoise, not grey
        const de2=dep*clar,dk=Math.min(1,dep*.12);let tR=0,tG=0,tB=0;if(de2<12){const e=((de2*21.333+.5)|0)*3;tR=EXT[e];tG=EXT[e+1];tB=EXT[e+2]}
        const wr=(wc[0]+(dc[0]-wc[0])*dk)*lwR,wg=(wc[1]+(dc[1]-wc[1])*dk)*lwG,wb=(wc[2]+(dc[2]-wc[2])*dk)*lwB;
        br=wr+(CR[i]*.9-wr)*tR;bg=wg+(CG[i]*.95-wg)*tG;bb=wb+(CB[i]-wb)*tB;
        const crest=wv>1.05?(wv-1.05)*.12:0;br+=crest*lwR;bg+=crest*lwG;bb+=crest*lwB;
        const wn=wv+(hsh(x,r)-.5)*1.2,hc=hsh(r*7+3,x);ch=wn>1.55?(hc<.6?126:39):wn>1.15?(hc<.35?45:hc<.7?39:-2):wn<-1.85?(hc<.5?95:-2):-2}
      // fog on the water body (the reflection already carries the fog of what it shows)
      let fo=FOGT[(d*FOGS)|0],fr=fcr,fg=fcg,fb=fcb;
      if(d>t55){const s=(d-t55)/(tmax-t55),s2=s*s*(3-2*s);fo+=(1-fo)*s2*s2;fr+=(HZR[x]-fr)*s2;fg+=(HZG[x]-fg)*s2;fb+=(HZB[x]-fb)*s2}
      br+=(fr-br)*fo;bg+=(fg-bg)*fo;bb+=(fb-bb)*fo;
      let cr=br*(1-F)+RR*F,cg=bg*(1-F)+RG*F,cb=bb*(1-F)+RB*F;
      // a path of sun glitter (and moon glitter at night) on the water
      const er=(r+.5-hor)/fR;
      if(sunC){const qa=dA*dA/(.0012+er*.022);if(qa<4.6){const de=er-TEL,gk=Math.exp(-qa-de*de/(.01+er*.2))*sk;
        if(gk>.01){cr+=P.sun[0]*gk*.55;cg+=P.sun[1]*gk*.55;cb+=P.sun[2]*gk*.5;const sp=hsh3(x,r,(time*5|0)+((wx*2)|0));
          if(sp>1-gk*.85){const k=1.3+gk;cr+=P.sun[0]*k;cg+=P.sun[1]*k;cb+=P.sun[2]*k*.9;ch=sp>.985?42:43}}}}
      if(moonC){const qa=dM*dM/(.002+er*.03);if(qa<4.6){const de=er-.33,gk=Math.exp(-qa-de*de/(.005+er*.06))*NT*.9;
        if(gk>.01){cr+=.6*gk*.4;cg+=.62*gk*.4;cb+=.7*gk*.4;const sp=hsh3(x,r,(time*4|0)+((wy*2)|0));if(sp>1-gk*.7){cr+=.6;cg+=.62;cb+=.7;ch=sp>.99?42:43}}}}
      // foam where the water meets the shore
      if(foamD>0&&dep<foamD){const n=vn2(wx*.3+time*.04,wy*.3),ph=dep*wd.foamK+time*wd.foamS+n*4,edge=1-dep/foamD,band=Math.sin(ph),wash=.06+.05*Math.sin(time*1.3+n*6);
        if(dep<wash||(dep>.12&&band>1-edge*edge*.22)){const k=(dep<wash?.85:.35+.5*edge)*(1-fo*.8),fr2=aRk*.9+sRk*.75+mRk*.5+.03,fg2=aGk*.9+sGk*.75+mGk*.5+.03,fb2=aBk*.95+sBk*.7+mBk*.5+.04;
          cr+=(fr2-cr)*k;cg+=(fg2-cg)*k;cb+=(fb2-cb)*k;ch=dep<wash?61:126}}
      if(ch===-2){if(hsh(x*131+r,77)<.5)ch=32;else{const L=cr>cg?(cr>cb?cr:cb):(cg>cb?cg:cb);let k=(Math.sqrt(L)*7.4+DITH[Math.imul(i,2654435761)>>>24]*2)|0;ch=WRC[k<1?1:k>7?7:k]}}
      CR[i]=cr;CG[i]=cg;CB[i]=cb;CH[i]=TMTX?-1:ch;
    }
  }
  for(let x=1;x+1<cols;x+=2)for(let r=rW;r<rows;r++){const i=r*cols+x;if(K[i]!==6||Z[i]<=HRD)continue;const a=i-1,b=i+1,ka=K[a]===6,kb=K[b]===6;
    if(ka&&kb){CR[i]=(CR[a]+CR[b])*.5;CG[i]=(CG[a]+CG[b])*.5;CB[i]=(CB[a]+CB[b])*.5;CH[i]=(r&1)?CH[a]:CH[b]}
    else{const s=ka?a:kb?b:-1;if(s>=0){CR[i]=CR[s];CG[i]=CG[s];CB[i]=CB[s];CH[i]=CH[s]}}}
}
/* past the far end of the march the land or sea fades smoothly into the horizon instead of stopping in a band */
function horizonBlend(){const h0=Math.max(0,Math.ceil(hor-.5));if(h0>=rows)return;
  for(let x=0;x<cols;x++){let r=h0;while(r<rows&&K[r*cols+x]===4)r++;if(r>=rows||r===h0)continue;
    const j=r*cols+x,cr=CR[j],cg=CG[j],cb=CB[j],n=r-h0;if(n<1)continue;
    for(let q=h0;q<r;q++){const i=q*cols+x,f=(q+1-h0)/(n+1),f2=f*f;CR[i]=HZR[x]+(cr-HZR[x])*f2;CG[i]=HZG[x]+(cg-HZG[x])*f2;CB[i]=HZB[x]+(cb-HZB[x])*f2;if(f>.5)CH[i]=CH[j]}}}
/* desert heat haze: distant rows near the horizon shimmer sideways */
function hazePass(){
  const amt=P.day*(1-OC)*(WT.clear?1:.3);if(amt<.3||!TER.wd.shimmer)return;
  const r0=Math.max(1,Math.floor(hor-2)),r1=Math.min(rows-1,Math.ceil(hor+rows*.12));
  for(let r=r0;r<r1;r++){const o=Math.round((Math.sin(time*6.3+r*1.7)+Math.sin(time*3.7+r*.6)*.6)*.75*amt);if(!o)continue;
    const base=r*cols;for(let x=0;x<cols;x++){TMPR[x]=CR[base+x];TMPG[x]=CG[base+x];TMPB[x]=CB[base+x];TMPC[x]=CH[base+x]}
    for(let x=0;x<cols;x++){const i=base+x,k=K[i];if((k!==7&&k!==3&&k!==6)||Z[i]<55)continue;const sx=x+o;if(sx<0||sx>=cols)continue;
      const j=base+sx;if(K[j]===4&&Z[i]<200)continue;CR[i]=TMPR[sx];CG[i]=TMPG[sx];CB[i]=TMPB[sx];CH[i]=TMPC[sx]}}
}
/* billboards: light each one from the light map, from the side that faces us */
function objLight(x,y,dx,dy,d){
  const q=((Math.floor(y*.5)&TLM)*TL+(Math.floor(x*.5)&TLM))*4,sv=TLA[q+1]+(TLA[q]-TLA[q+1])*LMF,sk=TLA[q+2],mv=TLA[q+3];
  const fs=-(dx*SX+dy*SY)/d,lam=Math.min(1,(.22+.78*Math.max(0,fs))*CEL+.5*SEL)*sv*(CSK<1?cloudAt(x,y):1),fm=-(dx*Math.cos(1.1)+dy*Math.sin(1.1))/d,ml=(.15+.45*Math.max(0,fm))*mv;
  OLR=aRk*sk+sRk*lam+mRk*ml+nRk*sk;OLG=aGk*sk+sGk*lam+mGk*ml+nGk*sk;OLB=aBk*sk+sBk*lam+mBk*ml+nBk*sk;
}
const VEG={pine:1,broad:1,palm:1};
function drawObj(o,tz){
  const dx=o.x-px,dy=o.y-py,dep=dx*fx+dy*fy,ot=OT[o.t];if(dep<.25||dep>ot.vd)return;
  const lat=dx*rx+dy*ry,w=ot.w*(o.s||1);if(Math.abs(lat)-w>dep*tz)return;
  // a tree or an animal wholly behind a hill: three columns of the land line tell, before any lighting or drawing
  if(!ot.views&&o.t!=='sphinx'&&dep>=DK[1]&&CLPD){let kd=0;while(kd<NDK-1&&DK[kd+1]<=dep)kd++;
    const sxc=cols/2+lat/dep*fC,hw=w*.5/dep*fC,yt=hor+(CZ-o.z-ot.h*(o.s||1))/dep*fR,c0=Math.max(0,Math.floor(sxc-hw)),c1=Math.min(cols-1,Math.ceil(sxc+hw)-1),cm=Math.min(cols-1,Math.max(0,Math.floor(sxc)));
    if(c0<=c1&&CLPD[c0*NDK+kd]<=yt&&CLPD[c1*NDK+kd]<=yt&&CLPD[cm*NDK+kd]<=yt&&c1-c0<6)return}
  const d=Math.sqrt(dx*dx+dy*dy);objLight(o.x,o.y,dx,dy,d);spr=o;
  if(o.t==='sphinx'){drawSphinx(o,dx,dy,d);return}
  if(ot.views){drawMV(o,ot,dx,dy,d);return}
  // a tree you are about to walk through dissolves instead of filling the screen with big blocks
  if(VEG[o.t]&&dep<w*1.1){if(dep<w*.55)return;SPRDM=1;SPRDT=(dep-w*.55)/(w*.55)}
  const h=ot.h*(o.s||1);if(ot.hd)o.bm=h/dep*fR>ot.bm.length*1.1?ot.hd:ot.bm;   // close up, trees switch to a finer bitmap
  drawSprite(o.x,o.y,w,o.z,h,objSample,false);SPRDM=0}
/* houses, animals and boats have a front, a side and a back: the view comes from where the camera stands, so they no longer
   turn to face you. A short dissolve between views hides the switch */
function drawMV(o,ot,dx,dy,d){const vx=-dx/d,vy=-dy/d,c=Math.cos(o.rot),s=Math.sin(o.rot),cv=c*vx+s*vy,sv=c*vy-s*vx,ac=Math.abs(cv),V=ot.views,sc=o.s||1,fb=cv>0?'F':'B';
  const view=k=>{if(k==='S'){o.bm=o.fbm||ot.bm;o.mir=ot.mirS?sv>0:sv<0;drawSprite(o.x,o.y,ot.w*sc,o.z,ot.h*sc,objSample,false)}
    else{const v=V[k];o.bm=v[0];o.mir=false;drawSprite(o.x,o.y,v[1]*sc,o.z,v[2]*sc,objSample,false)}};
  if(ac<.62)view('S');else if(ac<.78){SPRDM=1;SPRDT=1-(ac-.62)/.16;view('S');SPRDM=2;view(fb);SPRDM=0}else view(fb)}
let TPEOPLE=[];
function drawTerrainObjects(){
  sprRaw=true;const tz=tanH+.05,cx=Math.floor(px/CS),cy=Math.floor(py/CS),RB=Math.ceil(340/CS);
  // the chunks in front of the camera: big things (houses, the Sphinx) far out, trees nearer, moving things from each chunk's own list
  for(let j=-RB;j<=RB;j++)for(let i=-RB;i<=RB;i++){const S=slotAt(cx+i,cy+j);if(!S)continue;
    const qx=(S.cx+.5)*CS-px,qy=(S.cy+.5)*CS-py,dp=qx*fx+qy*fy;if(dp<-CS*.75)continue;const d2=chunkD2(S);
    if(S.mov.length&&d2<330*330)for(const o of S.mov)drawObj(o,tz);
    if(Math.abs(qx*rx+qy*ry)>Math.max(dp,0)*tz+70)continue;
    if(d2<340*340)for(const o of S.big)drawObj(o,tz);
    if(d2<160*160){const L=S.small;for(let k=0;k<L.length;k++)drawObj(L[k],tz)}}
  forChunks(100,S=>{
    for(const f of S.fires){if(wd2(f.x,f.y,px,py)>8100)continue;for(let k=0;k<4;k++){const a=(time*.22+k/4+f.ph)%1;drawPuff(f.x+a*.6,f.y+a*.3,.4+a*1.6,f.z+.5+a*2.6,(1-a)*Math.min(1,a*5)*.14*(.4+.6*NT),[.55,.52,.5])}}
    for(const s of S.smoke){if(wd2(s.x,s.y,px,py)>12000)continue;for(let k=0;k<4;k++){const a=(time*.16+k/4+s.ph)%1;drawPuff(s.x+a*1.2,s.y+a*.5,.5+a*2,s.z+a*3,(1-a)*Math.min(1,a*5)*.1,[.6,.6,.62])}}});
  drawFlocks();
  // cats: glowing eyes far away, the whole cat up close
  for(const ct of cats){if(ct.found)continue;const dx=ct.x-px,dy=ct.y-py;spr=ct;
    const dep=dx*fx+dy*fy;if(dep<.2||dep>90)continue;
    if(dep>7)drawSprite(ct.x,ct.y,.08,ct.z+.12,.04,eyeSample,false);else{objLight(ct.x,ct.y,dx,dy,Math.hypot(dx,dy)||1);ct.lk=Math.max(.35,(OLR+OLG+OLB)*.75);drawSprite(ct.x,ct.y,.24,ct.z,.21,catSample,false)}}
  sprRaw=false;
}

/* the Sphinx faces east. Side view, a three-quarter view, the front and the back, with a short dissolve between views so it never pops;
   the side and three-quarter views get shorter as you come round to the front, like the real body would */
function drawSphinx(o,dx,dy,d){
  o.rim=true;const OS=OT.sphinx,vx=-dx/d,vy=-dy/d,ax=Math.abs(vx),sb=Math.sqrt(Math.max(0,1-ax*ax)),len=19*sb+5.6*ax;
  const side=()=>{o.bm=OS.bm;o.mir=vy<0;drawSprite(o.x,o.y,len,o.z,OS.h,objSample,false)};
  const quarter=()=>{o.bm=OS.bmQ;o.mir=vy>0;drawSprite(o.x+1.5,o.y,len,o.z,OS.h,objSample,false)};
  const front=()=>{o.bm=OS.bmF;o.mir=false;drawSprite(o.x+4.6,o.y,OS.wF,o.z,OS.h,objSample,false)};
  const back=()=>{o.bm=OS.bmB;o.mir=false;drawSprite(o.x-2,o.y,OS.wB,o.z,OS.h*.92,objSample,false)};
  const mix=(A,B,t)=>{SPRDM=1;SPRDT=1-t;A();SPRDM=2;B();SPRDM=0};
  if(vx>0){if(ax<.42)side();else if(ax<.5)mix(side,quarter,(ax-.42)/.08);else if(ax<.84)quarter();else if(ax<.92)mix(quarter,front,(ax-.84)/.08);else front()}
  else{if(ax<.84)side();else if(ax<.92)mix(side,back,(ax-.84)/.08);else back()}
  SPRDM=0}

/* ---------- moving things: each chunk keeps its own animals, people and boats; only those near the player move ---------- */
function updateTerrain(dt){
  const T=TER;LMF=Math.min(1,LMF+dt*.9);const lt=time-(T.t0||0);TPEOPLE=[];
  forChunks(340,S=>{const near=chunkD2(S)<210*210;
    for(const o of S.mov){
      if(o.mv===2){if(o.R){const a=o.ph+lt*o.w;o.x=o.cx+Math.cos(a)*o.R;o.y=o.cy+Math.sin(a)*o.R;o.rot=a+(o.w>0?1.5708:-1.5708)}
        o.z=T.wl-.06+Math.sin(time*1.4+o.ph)*.045+Math.sin(time*2.3+o.ph*2)*.02;continue}
      if(!near&&!o.path)continue;
      if(o.path){const p=o.path,sg=o.spd<0?-1:1;o.pa+=o.spd/p.R*dt;o.x=p.cx+Math.cos(o.pa)*p.R;o.y=p.cy+Math.sin(o.pa)*p.R*p.e;o.ang=Math.atan2(Math.cos(o.pa)*p.e*sg,-Math.sin(o.pa)*sg);o.dist+=Math.abs(o.spd)*dt;o.f=Math.floor(o.dist*(o.fs||5))&1}
      else if(o.stop>0){o.stop-=dt;o.f=0}else{
        o.ang+=(Math.random()-.5)*dt*1.2;const R=o.R||8;
        if(wd2(o.x,o.y,o.hx,o.hy)>R*R)o.ang+=wrapA(Math.atan2(o.hy-o.y,o.hx-o.x)-o.ang)*Math.min(1,dt*1.5);
        const nx=o.x+Math.cos(o.ang)*o.spd*dt,ny=o.y+Math.sin(o.ang)*o.spd*dt,g=T.ice?groundAt(nx,ny):hAt(nx,ny);
        if(g<T.wl+.15||Math.abs(g-(T.ice?groundAt(o.x,o.y):hAt(o.x,o.y)))>o.spd*dt*1.6+.02)o.ang+=Math.PI*(.6+Math.random()*.4);else{o.x=nx;o.y=ny;o.dist+=o.spd*dt}
        if(Math.random()<dt*.05)o.stop=2+Math.random()*6;
        o.f=Math.floor(o.dist*(o.fs||5))&1}
      o.z=T.ice?groundAt(o.x,o.y):hAt(o.x,o.y);
      const fr=OT[o.t].fr;o.fbm=o.bm=fr[o.f];o.rot=o.ang;o.mir=(Math.cos(o.ang)*rx+Math.sin(o.ang)*ry)<0;if(o.flip)o.mir=!o.mir}
    if(S.people.length&&chunkD2(S)<64*64)for(const p of S.people)TPEOPLE.push(p)});
  PEDS=TPEOPLE;
}
/* where the player may stand: anywhere on land, in water up to about knee deep, or on ice */
function canStand(x,y){const h=hAt(x,y);return TER.ice||h>TER.wl-.2}
function tryMoveT(nx,ny){if(state.drone||canStand(nx,py))px=nx;if(state.drone||canStand(px,ny))py=ny}
function findFreeT(){if(canStand(px,py))return;
  for(let r=1;r<200;r++)for(let k=0;k<16;k++){const a=k/16*Math.PI*2,x=px+Math.cos(a)*r,y=py+Math.sin(a)*r;if(hAt(x,y)>TER.wl+.3){px=x;py=y;return}}}
/* cinematic: a slow orbit around the world's centrepiece, looking a little inward and down, never through the ground.
   Far from the start it circles a point just ahead instead, so the flight works anywhere in the endless world */
const cineR=c=>c.r*(state.vert?.7:1);   // a tall 9:16 frame is narrow: fly closer so the centrepiece fills it
function cineStartT(){const c=TER.wd.cine,R=cineR(c);let cx=c.cx,cy=c.cy;if(Math.hypot(px-cx,py-cy)>R+260){cx=px+Math.cos(yaw)*R;cy=py+Math.sin(yaw)*R}
  cine.cx=cx;cine.cy=cy;cine.th=Math.atan2(py-cy,px-cx);cine.lock=0;cine.on=true}
function cineTerrain(dt){
  const c=TER.wd.cine,ccx=cine.cx,ccy=cine.cy,R=cineR(c);cine.th+=c.spd/R*dt;cine.lock=Math.min(1,cine.lock+dt*.25);
  const tx=ccx+Math.cos(cine.th)*R,ty=ccy+Math.sin(cine.th)*R,dx=tx-px,dy=ty-py;
  const k=Math.min(1,dt*(.6+3*cine.lock*cine.lock));px+=dx*k;py+=dy*k;
  let gmax=groundAt(px,py);for(let s=1;s<=4;s++){const a=cine.th+s*.045*Math.sign(c.spd);gmax=Math.max(gmax,groundAt(ccx+Math.cos(a)*R,ccy+Math.sin(a)*R))}
  const alt=Math.max(c.alt,gmax+4);CZ+=(alt-CZ)*Math.min(1,dt*.8);CZ=Math.max(CZ,groundAt(px,py)+1.5);
  const look=state.vert?Math.max(c.look,1.45):c.look,pt=state.vert?c.pitch*.4:c.pitch;   // a tall 9:16 frame has a narrow view: aim nearly at the centrepiece
  const ty2=cine.th+Math.sign(c.spd)*(Math.PI/2+look);yaw+=wrapA(ty2-yaw)*Math.min(1,dt*.9);
  pitch+=(pt+.02*Math.sin(time*.21)-pitch)*Math.min(1,dt*.7);
}
/* camera height: eyes above the ground, or a drone 14 units up */
function terrainEye(dt){
  const g=groundAt(px,py);
  if(state.drone){let m=g;for(let k=0;k<8;k++){const a=k*.785;m=Math.max(m,groundAt(px+Math.cos(a)*6,py+Math.sin(a)*6))}CZ+=(m+14-CZ)*Math.min(1,dt*1.2)}
  else CZ+=(g+EYE-CZ)*Math.min(1,dt*(CZ>g+3?1.6:12));
  if(CZ<g+.25)CZ=g+.25;
}
/* the shaded text minimap: ^ peaks, ~ water, . land */
function terrainMap(g,RX,RY){const T=TER,sx=5,sy=10,hs=T.wd.mapH||30;
  for(let j=-RY;j<=RY;j++){const row=[];for(let i=-RX;i<=RX;i++){const x=px+i*sx,y=py+j*sy,h=hAt(x,y);
    if(h<T.wl)row.push(T.ice?'<i>-</i>':'<i>~</i>');else{const e=(h-T.wl)/hs;row.push(e>1?'^':e>.6?'A':e>.3?':':e>.1?'.':',')}}g.push(row)}}
/* cats: twelve per world, worked out from the world seed (gen.js), on land within catR of the start */
function placeCatsT(wd){seed=wd.seed+77;cats.length=0;for(const c of genCats(GW[wd.key],wd.catR||120))cats.push({x:c.x,y:c.y,z:c.z,found:false,ph:rnd()*9,col:pick(CATC),mt:2+rnd()*4,lk:1})}
