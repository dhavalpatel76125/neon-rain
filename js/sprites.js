/* Neon Rain - sprites: the billboard drawer, every bitmap, and the samplers that turn a bitmap cell into a coloured letter */

/* ---------- the billboard drawer ----------
   SPRDM 1: draw only cells whose hash is below SPRDT, 2: only those at or above it (two sprites cross-dissolve) */
let SPRDM=0,SPRDT=1;
function drawSprite(wx,wy,ww,z0,wh,fn,streak){
  let dx=wx-px,dy=wy-py;dx-=WS*Math.round(dx/WS);dy-=WS*Math.round(dy/WS);
  const dep=dx*fx+dy*fy;if(dep<.2||dep>MAXD)return;
  const lat=dx*rx+dy*ry,sxc=cols/2+lat/dep*fC,hw=ww*.5/dep*fC;if(sxc+hw<0||sxc-hw>cols)return;
  const yt=hor+(CZ-z0-wh)/dep*fR,yb=hor+(CZ-z0)/dep*fR;if(yb<0||yt>rows)return;
  const fo=1-Math.exp(-dep*FOGD),thinX=hw*2<1,thinY=yb-yt<1;
  const c0=thinX?Math.floor(sxc):Math.floor(sxc-hw),c1=thinX?c0:Math.ceil(sxc+hw)-1;
  const r0=thinY?Math.floor((yt+yb)/2):Math.floor(yt),r1=thinY?r0:Math.ceil(yb)-1;
  // out in the wild: below the row the land had reached at this distance, the land is in front (see renderTerrain)
  let kd=-1;if(TERR&&sprRaw&&CLPD&&dep>=DK[0]){kd=0;while(kd<NDK-1&&DK[kd+1]<=dep)kd++}
  // a thing right in front of the lens dissolves instead of filling the screen
  const near=dep<.9&&!SPRDM,nk=(dep-.2)/.7;
  LIGHTS.length=0;
  for(let c=Math.max(0,c0);c<=Math.min(cols-1,c1);c++){
    const u=thinX?.5:(c+.5-(sxc-hw))/(2*hw);if(u<0||u>=1)continue;
    const fr=FCR[c],fg=FCG[c],fb=FCB[c];let rE=Math.min(rows-1,r1);if(kd>=0){const lim=CLPD[c*NDK+kd]-1;if(lim<rE)rE=lim}
    for(let r=Math.max(0,r0);r<=rE;r++){
      const v=thinY?.5:(r+.5-yt)/(yb-yt);if(v<0||v>=1)continue;
      const i=r*cols+c;if(Z[i]<=dep)continue;
      if(SPRDM){const hv=hsh(c,r);if(SPRDM===1?hv>=SPRDT:hv<SPRDT)continue}   // dissolve: draw only some cells
      else if(near&&hsh(c,r)>=nk)continue;
      lightHit=false;if(!fn(u,v))continue;
      if(!lightHit&&P.day>0&&!sprRaw){const dk=1+P.day*1.1;oR*=dk;oG*=dk;oB*=dk}
      CR[i]=oR+(fr-oR)*fo;CG[i]=oG+(fg-oG)*fo;CB[i]=oB+(fb-oB)*fo;CH[i]=oC;Z[i]=dep;K[i]=3;
      if(lightHit&&streak)LIGHTS.push(c,r,oR,oG,oB);
    }}
  for(let q=0;q<LIGHTS.length;q+=5){const c=LIGHTS[q],r=LIGHTS[q+1],m0=Math.floor(2*yb-(r+.5)),len=Math.max(2,Math.round((yb-r)*2.4));
    for(let k=0;k<len;k++){const rr=m0+k;if(rr<0)continue;if(rr>=rows)break;const i=rr*cols+c;if(K[i]!==2)continue;
      const s=.45*(1-k/len)*HK;CR[i]+=LIGHTS[q+2]*s;CG[i]+=LIGHTS[q+3]*s;CB[i]+=LIGHTS[q+4]*s;if(s>.15)CH[i]=124}}
}

/* ---------- city bitmaps ---------- */
const CAR_F=["......TTTT......","...BBBBBBBBBB...","..BggggggggggB..",".BggggggggggggB.","BBBBBBBBBBBBBBBB","LLLBBBBBBBBBBLLL","BBBBkkkkkkkkBBBB","BBBBBBBBBBBBBBBB","tt............tt"];
const CAR_S=["...........TTTT.............","........BBBBBBBBBBB.........",".......BggggggBgggggB.......","......BgggggggBggggggB......","BBBBBBBBBBBBBBBBBBBBBBBBBBBB","RBBBBBBBBBBBBBdBBBBBBBBBBBBF","BBBBBBBBBBBBBBBBBBBBBBBBBBBB","...tttt............tttt.....","....tt..............tt......"];
/* auto-rickshaw: yellow canopy, green body, one wheel in front */
const RICK_F=["...KKKKKKK...","..YYYYYYYYY..","..Y.ggggg.Y..","..Y.ggggg.Y..","..Y..ppp..Y..","..YGGGGGGGY..","..GGGGLGGGG..","...GGGGGGG...","t....ttt....t","t....ttt....t"];
const RICK_S=[".....KKKKKKKKKK...","....YYYYYYYYYYYY..","...Y.....Y.....Y..","..Y.pp...Y.....Y..",".Y..pp...Y.....Y..","FGGGGGGGGGGGGGGGGR",".GGGGGGGGGGGGGGGG.","..GGGGGGGGGGGGGG..","..ttt.......ttt...","...t.........t...."];
const BUS_F=["..BBBBBBBBBB..",".BDDDDDDDDDDB.","BggggggggggggB","BggggggggggggB","BggggggggggggB","BBBBBBBBBBBBBB","ssssssssssssss","BBBBBBBBBBBBBB","LLBBBkkkkBBBLL","BBBBBBBBBBBBBB","tt..........tt","tt..........tt"];
const BUS_S=["..BBBBBBBBBBBBBBBBBBBBBBBBBBBBB.",".BBBBBBBBBBBBBBBBBBBBBBBBBDDDDDB","BBwwww.wwww.wwww.wwww.wwww.ggggB","BBwwww.wwww.wwww.wwww.wwww.ggggB","BBwwww.wwww.wwww.wwww.wwww.ggggB","BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB","ssssssssssssssssssssssssssssssss","BBBBBBBBBBBBBBBBBBBBBBBBBBBBdBBB","RBBBBBBBBBBBBBBBBBBBBBBBBBBBdBBF","BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB",".....ttttt..............ttttt...","......ttt................ttt...."];
const CARK=[{F:CAR_F,S:CAR_S,fw:.52,sw:1.15,h:.44,gap:1.7},{F:RICK_F,S:RICK_S,fw:.36,sw:.7,h:.44,gap:1.25},{F:BUS_F,S:BUS_S,fw:.66,sw:2.5,h:.78,gap:3.3},{F:CAR_F,S:CAR_S,fw:.46,sw:.98,h:.38,gap:1.5},null];   // [4]: the scooter (below)
const PA=["...H...","..HHH..","..HHH..","...H...",".BBBBB.","BBBBBBB","B.BBB.B","B.BBB.B","B.BBB.B","..BBB..","..P.P..","..P.P..","..P.P..",".PP.PP."];
const PB=PA.slice(0,10).concat(["..P.P..","..P..P.",".P...P.","PP...PP"]);
const SA=["...H...","..HHH..","..HHH..","...H...",".BBBBB.","BBBBBBB","B.BBBBB","B.BBBBB","B.BBBBB","..BBBB.","..BBBB.",".BBBBB.",".BBBBBB","..P.P.."];   // sari / long dress
const SB=SA.slice(0,13).concat([".P...P."]);
const umbr=f=>[".UUUUUUU.","UUUUUUUUU","....|...."].concat(f.map(r=>'.'+r+'.'));
const PEDF=[PA,PB],UMBF=[umbr(PA),umbr(PB)],SARF=[SA,SB],SUMF=[umbr(SA),umbr(SB)];
/* bazaar and Tokyo people: black hair on top of a skin-toned face */
const hairy=bm=>['..hhh..'].concat(bm.slice(1)),PAh=hairy(PA),PBh=hairy(PB),SAh=hairy(SA),SBh=hairy(SB);
const PEDFH=[PAh,PBh],UMBFH=[umbr(PAh),umbr(PBh)],SARFH=[SAh,SBh],SUMFH=[umbr(SAh),umbr(SBh)],HAIR=[.04,.03,.03];
const LAMPS=[[.25,7.5],[2.75,7.5],[7.5,.25],[7.5,2.75]];
const FLY=["....BBBBB...","...BggggBB..","RBBBBBBBBBBF","..cc....cc.."];
const CAT=["C...C..","CC.CC..","CeCeC..","CCCCC.T",".CCC..T","CCCCCTT"];
/* an Indian zebu cow, side view facing left: horns curving out, a hump over the shoulders, a dewlap under the neck, long legs, a tufted tail */
const COW_A=[
"h...h...............",
".hHHh....UUU........",
".HeHH...UUUUUBBBB...",
"HHHHHBBBBBBBBBBBBBB.",
"nHHHDBBBBBWWBBBBBBBT",
"...DDBBBBBBWWBBBBBBT",
"....DBBBBBBBBBBBBBB.T",
".....BB..........BB.t",
"......l.l.....l.l...",
"......l.l.....l.l...",
"......l.l.....l.l...",
"......g.g.....g.g..."].map(r=>r.slice(0,20).padEnd(20,'.'));
const COW_B=COW_A.slice(0,8).concat(["......l..l...l...l..",".....l...l...l....l.",".....l....l.l.....l.",".....g....g.g.....g."]);
/* paper lantern: black caps, a cord, full-width ribs */
const LANT=["...k...","...k...","..kkk..",".RRRRR.","rrrrrrr","RRRRRRR","rrrrrrr","RRRRRRR",".rrrrr.","..kkk..","...y..."];
const TORI=["kk.............kk","kkkkkkkkkkkkkkkkk",".RRRRRRRRRRRRRRR.","...R....R....R...",".RRRRRRRRRRRRRRR.","...R.........R...","...R.........R...","...R.........R...","...R.........R...","...R.........R...","...R.........R...","...R.........R...","..kkk.......kkk.."];
const VENDB=["WWWWW","WcmcW","WmcmW","WcmcW","WWWWW","WbbbW","WkkkW","WWWWW"];
const CHERRY=["....PPPPP....","..PPpPPPpPP..",".PPPPPpPPPPP.","PPpPPPPPPpPPP","PPPPPpPPPPPPP",".PPpPPPPPpPP.","..PPPPtPPPP..","....P.t.P....","......t......","......t......","......t......",".....ttt....."];
/* temple flag: a saffron double pennant on a pole that rises from the golden pot (the pole is the centre column, so it stays on the spire from every side) */
const FLAG_A=["........|SSSSSSSS","........|SSSSSS..","........|SSSS....","........|SS......","........|SSSSSSS.","........|SSSSS...","........|SSS.....","........|S.......","........|........"],
  FLAG_B=["........|SSSSSSS.","........|SSSSSSS.","........|SSSSS...","........|SS......","........|SSSSSS..","........|SSSSSS..","........|SSS.....","........|SS......","........|........"];
/* shikhara: the curved, ribbed temple spire, with the ribbed stone disc (amalaka) and the golden pot (kalash) on top */
const SHIK=[
"........k........",
".......kkk.......",
"......kkkkk......",
"........k........",
".....aaaaaaa.....",
"....aAaAaAaAa....",
".....aaaaaaa.....",
"......sSsSs......",
".....sSsSsSs.....",
".....=======.....",
"....sSsSsSsSs....",
"....sSsSsSsSs....",
"...===========...",
"...sSsSsSsSsSs...",
"...sSsSsSsSsSs...",
"..sSsSsSsSsSsSs..",
"..=============..",
"..sSsSsSsSsSsSs..",
".sSsSsSsSsSsSsSs.",
".sSsSsSsSsSsSsSs.",
".===============.",
".sSsSsSsSsSsSsSs.",
"sSsSsSsSsSsSsSsSs",
"sSsSsSsSsSsSsSsSs",
"================="];
/* pagoda eave: dark tiles with upturned corners over a red edge */
const EAVE=["/....................\\","\\TTTTTTTTTTTTTTTTTTTT/",".TTTTTTTTTTTTTTTTTTTT.","..tttttttttttttttttt..","..RRRRRRRRRRRRRRRRRR.."];
/* pagoda spire (sorin): nine bronze rings on a mast, a jewel on top */
const SPIRE=["...o...","..ooo..","...o...","...|...","..===..","...|...","..===..","...|...","..===..","...|...","..===..","...|...","..===..","...|...","..===..","...|...","..===..","...|...","..===..","...|...","..===..",".=====.","..bbb.."];

/* ---------- city samplers ---------- */
function carSample(u,v){
  const c=spr,bm=c.view?c.k.S:c.k.F;if(c.view&&c.mir)u=1-u;
  const ch=bm[Math.floor(v*bm.length)][Math.floor(u*bm[0].length)];oC=-1;
  switch(ch){
    case'T':if(!c.taxi)return false;oR=1.3;oG=1;oB=.3;return true;
    case'B':oR=c.col[0]*.48;oG=c.col[1]*.48;oB=c.col[2]*.48;return true;
    case'g':oR=.07;oG=.11;oB=.16;return true;
    case'L':if(c.facing){oR=1.6;oG=1.5;oB=1.2}else{oR=1.4;oG=.08;oB=.1}lightHit=true;return true;
    case'F':oR=1.3;oG=1.2;oB=.9;lightHit=true;return true;
    case'R':oR=1.2;oG=.06;oB=.08;lightHit=true;return true;
    case't':oR=oG=oB=.05;oC=111;return true;
    case'd':oR=.5;oG=.5;oB=.55;return true;
    case'k':oR=oG=.05;oB=.06;oC=61;return true;
    case'Y':oR=.43;oG=.35;oB=.04;return true;
    case'G':oR=.05;oG=.28;oB=.12;return true;
    case'K':oR=oG=oB=.04;oC=61;return true;
    case'p':oR=.22;oG=.15;oB=.11;return true;
    case's':oR=oG=oB=.42;oC=61;return true;
    case'w':if(NT>.3){oR=.9*NT;oG=.75*NT;oB=.45*NT;lightHit=true}else{oR=.07;oG=.11;oB=.16}return true;
    case'D':oR=1.3;oG=.6;oB=.1;lightHit=true;return true;
    case'h':{const h=c.hc||NOHAIR;oR=h[0];oG=h[1];oB=h[2];return true}case'H':case'A':{const k=c.sk||[.4,.28,.2];oR=k[0];oG=k[1];oB=k[2];return true}
    case'C':{const k=c.rc||[.5,.5,.5];oR=k[0];oG=k[1];oB=k[2];return true}case'P':oR=.12;oG=.12;oB=.15;return true;
  }return false}
function pedSample(u,v){
  const p=spr,bm=p.bm,ch=bm[Math.floor(v*bm.length)][Math.floor(u*bm[0].length)];oC=-1;
  switch(ch){case'H':case'A':if(p.skin){oR=p.skin[0];oG=p.skin[1];oB=p.skin[2]}else{oR=.45;oG=.34;oB=.28}return true;
    case'h':{const h=p.hair||NOHAIR;oR=h[0];oG=h[1];oB=h[2];return true}case'B':oR=p.col[0];oG=p.col[1];oB=p.col[2];return true;
    case'L':oR=p.col[0]*1.4+.03;oG=p.col[1]*1.4+.03;oB=p.col[2]*1.4+.03;oC=124;return true;
    case'D':{const c=p.col2||p.col;oR=c[0]*1.1;oG=c[1]*1.1;oB=c[2]*1.1;return true}case'G':oR=GOLD[0];oG=GOLD[1];oB=GOLD[2];oC=61;return true;
    case'e':oR=.03;oG=.025;oB=.025;return true;case'n':{const k=p.skin||[.45,.34,.28];oR=k[0]*.62;oG=k[1]*.5;oB=k[2]*.5;return true}
    case'k':oR=.06;oG=.05;oB=.04;oC=61;return true;case'S':oR=.07;oG=.06;oB=.05;oC=95;return true;case'Q':oR=.62;oG=.6;oB=.55;return true;
    case'P':oR=.09;oG=.09;oB=.12;return true;case'U':case'u':oR=p.umb[0];oG=p.umb[1];oB=p.umb[2];if(ch==='u')oC=39;return true;case'|':oR=oG=oB=.3;oC=124;return true}
  return false}
function lampSample(u,v){if(v<.08){const k=.15+.85*NT;oR=1.5*k+.25*(1-k);oG=1.1*k+.25*(1-k);oB=.65*k+.27*(1-k);oC=-1;return true}if(Math.abs(u-.5)<.13){oR=oG=.2;oB=.23;oC=124;return true}return false}
function flySample(u,v){const f=spr;if(f.mir)u=1-u;const ch=FLY[Math.floor(v*4)][Math.floor(u*12)];oC=-1;
  switch(ch){case'B':oR=.16;oG=.15;oB=.2;return true;case'g':oR=.25;oG=.4;oB=.5;return true;case'F':oR=1.5;oG=1.4;oB=1.1;return true;
    case'R':{const k=Math.sin(time*6+f.pos)>0?1.4:.2;oR=k;oG=.06;oB=.08;return true}case'c':oR=f.col[0]*1.2;oG=f.col[1]*1.2;oB=f.col[2]*1.2;return true}
  return false}
const blink=ct=>(time+ct.ph)%4<.15;
function catSample(u,v){const ct=spr,ch=CAT[Math.floor(v*6)][Math.floor(u*7)];oC=-1;
  if(ch==='e'&&!blink(ct)){oR=.5;oG=1.7;oB=.6;return true}
  if(ch!=='.'){oR=ct.col[0]*ct.lk;oG=ct.col[1]*ct.lk;oB=ct.col[2]*ct.lk;return true}return false}
function eyeSample(){if(blink(spr))return false;oR=.5;oG=1.7;oB=.6;oC=34;return true}
function cowSample(u,v){const c=spr;if(c.mir)u=1-u;const bm=c.view===1?COWF:c.view===2?COWK:c.f?COW_B:COW_A,ch=bm[(v*bm.length)|0][(u*bm[0].length)|0];oC=-1;const L=c.lk||1;
  switch(ch){case'B':oR=c.col[0]*L;oG=c.col[1]*L;oB=c.col[2]*L;return true;case'W':oR=c.c2[0]*L;oG=c.c2[1]*L;oB=c.c2[2]*L;return true;
    case'U':oR=c.col[0]*1.08*L;oG=c.col[1]*1.06*L;oB=c.col[2]*1.04*L;return true;case'D':oR=c.col[0]*.82*L;oG=c.col[1]*.8*L;oB=c.col[2]*.78*L;return true;
    case'H':oR=c.col[0]*.9*L;oG=c.col[1]*.88*L;oB=c.col[2]*.85*L;return true;case'h':oR=.42*L;oG=.4*L;oB=.33*L;oC=39;return true;
    case'n':oR=.2*L;oG=.12*L;oB=.11*L;return true;case'g':oR=oG=oB=.05;oC=95;return true;
    case'e':oR=oG=oB=.02;return true;case'T':oR=oG=oB=.08*L;oC=124;return true;case't':oR=oG=oB=.05;oC=35;return true;case'l':oR=c.col[0]*.55*L;oG=c.col[1]*.5*L;oB=c.col[2]*.5*L;oC=124;return true}
  return false}
function lantSample(u,v){const ch=LANT[(v*11)|0][(u*7)|0];oC=-1;
  if(ch==='k'){oR=oG=oB=.03;oC=v<.2?124:61;return true}
  if(ch==='y'){oR=.5*(.3+NT);oG=.36*(.3+NT);oB=.08;oC=124;return true}
  if(ch==='R'||ch==='r'){const k=.18+NT*(.85+.12*Math.sin(time*2.3+spr.ph)),e=Math.abs(u-.5)<.34,rb=ch==='r'?.62:1;oR=((e?1.25:.95)*k+.2)*rb;oG=((e?.32:.16)*k+.03)*rb;oB=(.05*k+.03)*rb;oC=ch==='r'?45:-1;if(NT>.3)lightHit=true;return true}
  return false}
let TLI=1,TGL=0;   // the torii being drawn: daylight on its face, and the glow of the lanterns on it at night
function toriiSample(u,v){const ch=TORI[(v*13)|0][(u*17)|0];oC=-1;
  if(ch==='R'){lightHit=true;const g=TGL*(.5+.5*v);oR=.46*TLI+g;oG=.07*TLI+g*.42;oB=.04*TLI+g*.12;return true}
  if(ch==='k'){lightHit=true;oR=oG=.03*TLI+.01;oB=.035*TLI+.012;oC=61;return true}return false}
function vendSample(u,v){const ch=VENDB[(v*8)|0][(u*5)|0];oC=-1;lightHit=true;
  switch(ch){case'W':oR=.95;oG=1.02;oB=1.15;return true;case'c':oR=.35;oG=.7;oB=1.2;oC=111;return true;case'm':oR=1.2;oG=.35;oB=.3;oC=111;return true;
    case'b':oR=.9;oG=.85;oB=.4;oC=46;return true;case'k':oR=oG=oB=.05;lightHit=false;return true}
  return false}
function cherrySample(u,v){const bm=spr.bm||CHERRY,row=bm[(v*bm.length)|0],ch=row[(u*row.length)|0];oC=-1;const L=spr.lk,up=NT*(EYE>1?.18:.1)*(.4+.6*v);   // pink uplight from the lanterns and shops at night
  const cx=(u*row.length)|0,cy=(v*bm.length)|0,hv=hsh(cx+((spr.x*13)|0),cy+((spr.y*7)|0)),sh=(1.12-.42*v)*(.84+.3*hv);
  switch(ch){case'P':oR=.47*L*sh+up;oG=.21*L*sh+up*.45;oB=.31*L*sh+up*.6;oC=hv>.86?42:hv<.1?37:hv<.2?38:-1;return true;case'p':oR=.56*L*sh+up;oG=.36*L*sh+up*.5;oB=.44*L*sh+up*.62;oC=hv>.5?42:44;return true;case'b':oR=.16*L;oG=.09*L;oB=.08*L;oC=47;return true;case't':oR=.1*L;oG=.06*L;oB=.05*L;oC=124;return true}
  return false}
function flagSample(u,v){const bm=(Math.sin(time*5+spr.ph)>0)?FLAG_A:FLAG_B,ry=(v*9)|0,ch=bm[ry][(u*17)|0];oC=-1;
  if(ch==='S'){lightHit=true;const k=.5+.6*P.day+.12*NT;
    if(spr.jain&&(ry&1)){oR=.95*k;oG=.92*k;oB=.86*k}else if(spr.jain){oR=.9*k;oG=.1*k;oB=.08*k}else{oR=1*k;oG=.55*k;oB=.12*k}oC=ry===3||ry===7?47:-1;return true}
  if(ch==='|'){oR=.3;oG=.25;oB=.15;oC=124;return true}return false}
/* shikhara: lit like the tower under it. The sun lights the side that faces it; at night a soft warm floodlight, and the golden pot glows */
function shikSample(u,v){const row=SHIK[(v*25)|0],ch=row[(u*17)|0];if(ch==='.')return false;oC=-1;
  const nr=(u-.5)*2,nf=Math.sqrt(Math.max(0,1-nr*nr)),lam=Math.max(0,nr*(rx*SX+ry*SY)-nf*(fx*SX+fy*SY))*CEL+.25*SEL,li=P.amb+SI*lam,d=P.day,dk=1+d*1.1;
  if(ch==='k'){const g=.35+.75*NT;oR=1*g;oG=.7*g;oB=.18*g;if(NT>.4)lightHit=true;oC=v<.05?94:-1;
    if(d>0){oR=(oR*(1-d)+.95*2.6*li*d)/dk;oG=(oG*(1-d)+.68*2.6*li*d)/dk;oB=(oB*(1-d)+.2*2.6*li*d)/dk}return true}
  let k=1;if(ch==='S'){k=1.18;oC=124}else if(ch==='='){k=1.3;oC=61}else if(ch==='a'){k=1.1;oC=111}else if(ch==='A'){k=.75;oC=124}else k=.86;
  const c=spr.col,w0=c?c[0]*.6:.42,w1=c?c[1]*.6:.34,w2=c?c[2]*.6:.22,fl=.06*NT+.1*NT*v;   // night: faint warm light rising from below
  let r=w0*k+fl,g=w1*k+fl*.72,b=w2*k+fl*.42;
  if(d>0){const s=3*li*k;r+=(w0*s-r)*d;g+=(w1*s-g)*d;b+=(w2*s-b)*d}
  oR=r/dk;oG=g/dk;oB=b/dk;return true}
function eaveSample(u,v){const row=EAVE[(v*5)|0],ch=row[(u*22)|0];if(ch==='.')return false;
  if(ch==='R'){oR=.42;oG=.06;oB=.04;oC=61;return true}if(ch==='t'){oR=.05;oG=.045;oB=.05;oC=45;return true}
  oR=.08;oG=.085;oB=.1;oC=ch==='T'?61:ch.charCodeAt(0);return true}
function spireSample(u,v){const row=SPIRE[(v*23)|0],ch=row[(u*7)|0];if(ch==='.')return false;
  if(ch==='o'){const g=.4+.7*NT;oR=.95*g;oG=.7*g;oB=.25*g;oC=v<.1?111:-1;return true}
  oR=.16;oG=.12;oB=.08;oC=ch==='b'?35:ch.charCodeAt(0);return true}

/* a soft cone of light under each street lamp: rain sparkles inside it */
function lampCone(wx,wy,amt){
  let dx=wx-px,dy=wy-py;dx-=WS*Math.round(dx/WS);dy-=WS*Math.round(dy/WS);
  const dep=dx*fx+dy*fy;if(dep<.5||dep>26)return;
  const sxc=cols/2+(dx*rx+dy*ry)/dep*fC,yh=hor+(CZ-1.06)/dep*fR,yg=hor+CZ/dep*fR,hg=1.1/dep*fC,fo=Math.exp(-dep*.06)*amt;
  const r0=Math.max(0,Math.floor(yh)),r1=Math.min(rows-1,Math.ceil(yg));
  for(let r=r0;r<=r1;r++){const t=clamp((r+.5-yh)/(yg-yh),0,1),hw=.12/dep*fC+t*hg,c0=Math.max(0,Math.floor(sxc-hw)),c1=Math.min(cols-1,Math.ceil(sxc+hw));
    for(let c=c0;c<=c1;c++){const i=r*cols+c;if(Z[i]<dep-.6)continue;const s=1-Math.abs(c+.5-sxc)/hw;if(s>0)LT[i]+=s*s*(1-t*.6)*.1*fo}}
}
/* steam, chimney smoke, campfire smoke */
function drawPuff(wx,wy,sz,zc,amt,tint){
  let dx=wx-px,dy=wy-py;dx-=WS*Math.round(dx/WS);dy-=WS*Math.round(dy/WS);
  const dep=dx*fx+dy*fy;if(dep<.8||dep>(TERR?90:30))return;
  const sxc=cols/2+(dx*rx+dy*ry)/dep*fC,yc=hor+(CZ-zc)/dep*fR,rc=sz*.5/dep*fC,rr=sz*.5/dep*fR;
  const c0=Math.max(0,Math.floor(sxc-rc)),c1=Math.min(cols-1,Math.ceil(sxc+rc)),r0=Math.max(0,Math.floor(yc-rr)),r1=Math.min(rows-1,Math.ceil(yc+rr));
  const tr=tint?tint[0]:.8,tg=tint?tint[1]:.72,tb=tint?tint[2]:.9;
  for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++){const du=(c+.5-sxc)/rc,dv=(r+.5-yc)/rr,q=du*du+dv*dv;if(q>=1)continue;const i=r*cols+c;if(Z[i]<=dep)continue;
    const s=amt*(1-q)*(.6+.4*vnoise(c*.5+time,r*.5));CR[i]+=tr*s;CG[i]+=tg*s;CB[i]+=tb*s;if(s>.07)CH[i]=-1}
}
/* overhead wires: a sagging curve in the world, drawn as a thin line of dashes with a depth test */
const WPX=new Float32Array(40),WPY=new Float32Array(40),WPD=new Float32Array(40);
function drawWire(w,cr,cg,cb){
  const n=16;let ok=0;
  for(let k=0;k<=n;k++){const t=k/n;let dx=w.x1+(w.x2-w.x1)*t-px,dy=w.y1+(w.y2-w.y1)*t-py;dx-=WS*Math.round(dx/WS);dy-=WS*Math.round(dy/WS);
    const z=w.z1+(w.z2-w.z1)*t-w.s*4*t*(1-t),dep=dx*fx+dy*fy;WPD[k]=dep;if(dep<.3)continue;ok++;
    WPX[k]=cols/2+(dx*rx+dy*ry)/dep*fC;WPY[k]=hor+(CZ-z)/dep*fR}
  if(!ok)return;
  for(let k=0;k<n;k++){if(WPD[k]<.3||WPD[k+1]<.3)continue;
    const x0=WPX[k],y0=WPY[k],x1=WPX[k+1],y1=WPY[k+1],ddx=x1-x0,ddy=y1-y0,len=Math.max(Math.abs(ddx),Math.abs(ddy));
    if((x0<0&&x1<0)||(x0>=cols&&x1>=cols)||(y0<0&&y1<0)||(y0>=rows&&y1>=rows))continue;
    const m=ddx!==0?ddy/ddx:99,am=Math.abs(m),ch=am<.22?45:am<.6?126:am>3?124:(m>0?92:47),st=Math.max(1,Math.ceil(len));
    for(let s=0;s<=st;s++){const t=s/st,c=Math.floor(x0+ddx*t),r=Math.floor(y0+ddy*t);if(c<0||c>=cols||r<0||r>=rows)continue;
      const i=r*cols+c,d=WPD[k]+(WPD[k+1]-WPD[k])*t;if(Z[i]<=d)continue;CR[i]=CR[i]*.45+cr;CG[i]=CG[i]*.45+cg;CB[i]=CB[i]*.45+cb;CH[i]=ch;Z[i]=d;K[i]=3}}
}

/* people talk. Sometimes they tell you where a cat went */
function say(p){
  const wx=p.x,wy=p.y;let dx=wx-px,dy=wy-py;dx-=WS*Math.round(dx/WS);dy-=WS*Math.round(dy/WS);
  const dep=dx*fx+dy*fy,sxc=cols/2+(dx*rx+dy*ry)/dep*fC,r=Math.floor(hor+(CZ-(p.z||0)-(p.umb?.62:.5))/dep*fR)-1;if(r<0||r>=rows)return;
  let line=LINES[p.li%LINES.length],bd=TERR?24:10;
  for(const ct of cats){if(ct.found)continue;let a=ct.x-wx,b=ct.y-wy;a-=WS*Math.round(a/WS);b-=WS*Math.round(b/WS);const d=Math.hypot(a,b);
    if(d<bd){bd=d;line='a cat went '+DIRS[(Math.round(Math.atan2(b,a)/(Math.PI/4))+8)%8]}}
  const hc=Math.round(sxc),hr=r+2;if(hc>=0&&hc<cols&&hr<rows&&Z[hr*cols+hc]<dep-.05)return; // hidden behind something
  const txt='"'+line+'"',c0=clamp(Math.round(sxc-txt.length/2),0,Math.max(0,cols-txt.length));
  for(let k=0;k<txt.length&&c0+k<cols;k++){const i=r*cols+c0+k;CR[i]=.92;CG[i]=.92;CB[i]=1;CH[i]=txt.charCodeAt(k);K[i]=5;LT[i]=0}
}

/* ---------- terrain objects: text-art bitmaps with a palette ----------
   palette entry: [r,g,b, glyph ('' = auto, true = the bitmap letter itself), kind]
   kind 0 = lit by sun and sky, 1 = always glowing, 2 = window (glows at night), 3 = fire (flickers) */
function mkPal(o){const p=new Array(128).fill(null);
  for(const k in o){const v=o[k],g=v[3]===true?k.charCodeAt(0):v[3]?v[3].charCodeAt(0):-1;p[k.charCodeAt(0)]=[v[0],v[1],v[2],g,v[4]||0,v[3]===true?1:0]}return p}
const padBm=a=>{const w=Math.max(...a.map(r=>r.length));return a.map(r=>r.padEnd(w,' '))};
let OLR=1,OLG=1,OLB=1,WINK=1;
function objSample(u,v){
  const o=spr;if(o.mir)u=1-u;const bm=o.bm,row=bm[(v*bm.length)|0],e=o.pal[row.charCodeAt((u*row.length)|0)];
  if(!e)return false;const em=e[4];
  if(em===0){oR=e[0]*OLR;oG=e[1]*OLG;oB=e[2]*OLB;
    if(o.rim){const ri=(v*bm.length)|0;if(ri===0||bm[ri-1].charCodeAt((u*row.length)|0)===32){const k=.3+.5*SI;oR=oR*(1+k)+P.sun[0]*SI*.18;oG=oG*(1+k)+P.sun[1]*SI*.15;oB=oB*(1+k*.8)+P.sun[2]*SI*.1}}}   // the top edge catches the sun
  else if(em===1){oR=e[0];oG=e[1];oB=e[2];lightHit=true}
  else if(em===2){const k=WINK;oR=e[0]*k+.05*OLR;oG=e[1]*k+.06*OLG;oB=e[2]*k+.08*OLB}
  else{const k=.72+.28*Math.sin(time*11+o.ph+v*9)*Math.sin(time*6.7+u*7);oR=e[0]*k;oG=e[1]*k;oB=e[2]*k;lightHit=true}
  const dk=em?.09:e[5]?.035+.1*NT:.09+.14*NT;oC=e[3]>0&&(oR>dk||oG>dk||oB>dk)?e[3]:-1;   // dim, moonlit things take a sparse letter like the land around them; drawn strokes (\ / | _) keep their shape longer
  return true}

/* trees */
const PINE=padBm([
"      n      ",
"     nsn     ",
"     nnn     ",
"    nsnnn    ",
"    nnnsn    ",
"   nnsnnnn   ",
"    nnnnn    ",
"   nnnnsnn   ",
"  nnsnnnnnn  ",
"   nnnnnnn   ",
"  nnnnsnnnn  ",
" nnsnnnnnsnn ",
"  nnnnnnnnn  ",
" nnnnsnnnnnn ",
"nnsnnnnnnsnnn",
"     ttt     ",
"      t      ",
"      t      "]);
const BROAD=padBm([
"       lLLlL       ",
"    LlLLLLLlLLL    ",
"  LLlLLlLLLLLLLLd  ",
" LlLLLLLLlLLLLLLLd ",
"LLLLlLLLLLLLLlLLLLd",
"LlLLLLLLLLLLLLLLLdd",
"LLLLLLlLLLLLLLLLddd",
" LLLLLLLLLLLLLLLdd ",
" dLLLLLLLLLLLLLddd ",
"  ddLLLLLLLLLLddd  ",
"    dddLLtLLddd    ",
"       ddtdd       ",
"         t         ",
"         t         ",
"         t         ",
"        ttt        "]);
const PALM=padBm([
"  \\__     __/  ",
" __\\ \\_ _/ /__ ",
"/    \\o/o/    \\",
"   _/ (|) \\_   ",
"  /   ||    \\  ",
"      ||       ",
"      ||       ",
"       ||      ",
"       ||      ",
"        ||     ",
"        ||     ",
"        ||     ",
"       ||      ",
"      ||       ",
"     ====      "]);
/* buildings */
const CHALET=padBm([
"          ##           ",
"     _____##_____      ",
"    /SSSSSSSSSSSS\\     ",
"   /SSSSSSSSSSSSSS\\    ",
"  /SSSSSSSSSSSSSSSS\\   ",
" /__________________\\  ",
"  |===|WW|===|WW|==|   ",
"  |===|WW|===|WW|==|   ",
"  |==================| ",
"  |=|WW|==|DD|==|WW|=| ",
"  |=|WW|==|DD|==|WW|=| ",
"  |=======|DD|=======| ",
"  ''''''''''''''''''''  "]);
const CABIN=padBm([
"      /\\         ",
"     /RR\\______  ",
"    /RRRRRRRRRR\\ ",
"   /RRRRRRRRRRRR\\",
"   |ccWWcccWWccc|",
"   |ccWWcccWWccc|",
"   |cccccDDccccc|",
"   |ccWWcDDcWWcc|",
"   |cccccDDccccc|",
"   ''''''''''''''"]);
const FARM=padBm([
"                  ___        ",
"   /\\____________|###|___    ",
"  /RR\\RRRRRRRRRRRRRRRRRR\\   ",
" /RRRR\\RRRRRRRRRRRRRRRRRRR\\  ",
"/RRRRRR\\RRRRRRRRRRRRRRRRRRR\\ ",
"|cWWccc|wwwwwwwwwwwwwwwwwww| ",
"|cWWccc|wwWWwwwwWWwwwwWWwww| ",
"|ccccDc|wwWWwwwwWWwwwwWWwww| ",
"|ccccDc|wwwwwwwwwwwwwwwwwww| ",
"|ccccDc|wwwwwwwDDDwwwwwwwww| ",
"''''''''''''''''''''''''''''' "]);
const HUT=padBm([
"        __        ",
"      _/^^\\_      ",
"    _/^^^^^^\\_    ",
"  _/^^^^^^^^^^\\_  ",
" /^^^^^^^^^^^^^^\\ ",
"   |##|WW|##|     ",
"   |##|WW|##|     ",
"   |##########|   ",
"  =============== ",
"   |    |    |    ",
"   |    |    |    ",
"   |    |    |    "]);
const UMB=padBm([
"   _.-^-._   ",
" .'r w r w'. ",
"/r w r w r w\\",
"      |      ",
"      |      ",
"      |      ",
"      |      "]);
/* water craft */
const BOAT=padBm([
"      |      ",
"     _|__    ",
"    |WWW|    ",
" ___|___|___ ",
" \\hhhhhhhhh/ ",
"  \\_______/  "]);
const SAIL=padBm([
"       |\\      ",
"       |S\\     ",
"       |SS\\    ",
"       |SSS\\   ",
"       |SSSS\\  ",
"       |SSSSS\\ ",
"       |SSSSSS\\",
"   ____|_______",
"   \\hhhhhhhhh/ ",
"    \\_______/  "]);
/* animals and people */
const CAMEL_A=padBm([
"            __  ",
"    _  _   (o_> ",
"   / \\/ \\  //   ",
" _/bbbbbbb\\//   ",
"/bbbbbbbbbbb/   ",
"  bbbbbbbbb     ",
"   |  |  ||     ",
"   |  |  | |    ",
"   ^  ^  ^ ^    "]);
const CAMEL_B=padBm([
"            __  ",
"    _  _   (o_> ",
"   / \\/ \\  //   ",
" _/bbbbbbb\\//   ",
"/bbbbbbbbbbb/   ",
"  bbbbbbbbb     ",
"   |  \\  |/     ",
"   |   \\ /|     ",
"   ^    ^  ^    "]);
const SHEEP_A=padBm([
"  .ooooo.  ",
" ooooooooo>",
"oooooooooHe",
" ooooooooo ",
"  |  | |   ",
"  |  | |   "]);
const SHEEP_B=padBm([
"  .ooooo.  ",
" ooooooooo>",
"oooooooooHe",
" ooooooooo ",
"  /  \\ |   ",
" /    \\|   "]);
const TCOW_A=padBm([
"            ^ ^ ",
" BBBBBBBBBBBHHH ",
"BBWWBBBBWWBBHeH ",
"BBWWWBBBBBBBHHn ",
"TBBBBBBBWWBB    ",
" BBBBBBBBBBB    ",
"  |  |   |  |   ",
"  |  |   |  |   "]);
const TCOW_B=padBm([
"            ^ ^ ",
" BBBBBBBBBBBHHH ",
"BBWWBBBBWWBBHeH ",
"BBWWWBBBBBBBHHn ",
"TBBBBBBBWWBB    ",
" BBBBBBBBBBB    ",
"  \\  |   /  |   ",
"   \\ |  /   |   "]);
const MAN_A=padBm([" o ","/H\\","|B|","/ \\"]),MAN_B=padBm([" o ","/H\\","|B|","|| "]);
const PERSON_A=padBm(["  hh  "," hhhh ","  hh  "," BBBB ","BBBBBB","B BB B","B BB B","  BB  ","  LL  ","  LL  ","  LL  "," LL LL"]);
const PERSON_B=padBm(["  hh  "," hhhh ","  hh  "," BBBB ","BBBBBB","B BB B","B BB B","  BB  ","  LL  ","  L L "," L   L","LL   L"]);
const BIRD_A=["\\_ _/"," \\v/ "],BIRD_B=["_   _"," \\v/ "],BIRD_C=["     ","-\\v/-"];
const FIRE=padBm([
"   f    ",
"  fF  f ",
" fFYf F ",
" FYYFfF ",
"fFYyYFf ",
" \\XXXX/ ",
"=XXXXXX="]);
const ROCK=padBm([
"   .--.   ",
" _/####\\_ ",
"/########\\",
"##########"]);
/* the great Sphinx of Giza: side view looking east, and front view */
const SPH_S=padBm([
"                                   hhhhh          ",
"                                 HHHHHHHH         ",
"                                hhhhhhhhff        ",
"                                HHHHHHfefn        ",
"                                hhhhhhffffn       ",
"                                HHHHHHfffmm       ",
"                                hhhhhhhfff        ",
"                                HHHHHHHHff        ",
"     ttbbbbbbbbbbbbbbbbbbbbbbbbbhhhhhhhhbb        ",
"   tttbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb       ",
"  ttbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb      ",
"  bbbbsbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbppppp",
"  bbbsssbbbbbbbbbbbbbbbbbbbbbbbbbbbbsssbbbbpppppppp",
"SSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSS"]);
/* front: the striped nemes headdress flares out from a narrow face down to the shoulders; the two paws reach toward you */
const SPH_F=padBm([
"          hhhh          ",
"        HHHHHHHH        ",
"       hhhhhhhhhh       ",
"      HHHffffffHHH      ",
"      hhhweffewhhh      ",
"     HHHHffffffHHHH     ",
"     hhhhffnnffhhhh     ",
"    HHHHHffnnffHHHHH    ",
"    hhhhhfmmmmfhhhhh    ",
"   HHHHHHHffffHHHHHHH   ",
"   hhhhhhhkkkkhhhhhhh   ",
"  HHHHHHHHccccHHHHHHHH  ",
"  bbbbbbbbccccbbbbbbbb  ",
" bbbbbbbbbbccbbbbbbbbbb ",
" pppppp  ssssss  pppppp ",
" pppppp  ssssss  pppppp ",
"ppppppp  ssssss  ppppppp",
"SSSSSSSSSSSSSSSSSSSSSSSS"]);
/* three-quarter view: the face turned to the left, the long body going back to the right */
const SPH_Q=padBm([
"    hhhhh                               ",
"  HHHHHHHHH                             ",
" hhhhhhhhhhh                            ",
"HHfffffHHHHHH                           ",
"hfwefwefhhhhh                           ",
"HffffnfHHHHHHH                          ",
"hfffnnfhhhhhhh                          ",
"HffmmmfHHHHHHHH                         ",
"h fffffhhhhhhhhbbbbbbbbbbbbbb           ",
"  kkkkHHHHHHHHHbbbbbbbbbbbbbbbbbbbbbb   ",
"  ccchhhhhhhhhbbbbbbbbbbbbbbbbbbbbbbbbb ",
" bcccbbHHHHHbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
" bcccbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
"pppccbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbsbbbb",
"pppppppbbbbbsssbbbbbbbbbbbbbbbbbbbsssbbb",
"pppppppppbbsssssbbbbbbbbbbbbbbbbbbbbbbbb",
"ppppppppppppbbbbbbbbbbbbbbbbbbbbbbbbbbb ",
"SSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSS"]);
/* from behind: the haunches and curled tail, the back of the headdress with its pigtail */
const SPH_B=padBm([
"        hhhh        ",
"       HHHHHH       ",
"      hhhhhhhh      ",
"      HHHHHHHH      ",
"       hhhhhh       ",
"        HHHH        ",
"         hh         ",
"     bbbbbbbbbb     ",
"    bbbbbbbbbbbb    ",
"   bbbbbbbbbbbbbb   ",
"  bbbbbbbbbbbbbbbb  ",
" bbbbbbbbsbbbbbbbbb ",
" bbbbbbbbsbbbbbbtbb ",
"bbbbbbbbbsbbbbbbtbbb",
"bbbbbbbbbsbbbbbtttbb",
"SSSSSSSSSSSSSSSSSSSS"]);

/* ---------- near detail: finer bitmaps for trees seen up close ---------- */
const PINE_HD=padBm([
"            n            ",
"           nsn           ",
"           nNn           ",
"          nnNsn          ",
"         snnNnns         ",
"           nNn           ",
"         nsnNnsn         ",
"        nnnnNnnnn        ",
"      snnsnnNnnsnns      ",
"          nnNnn          ",
"        nnsnNnnsn        ",
"      nnnnnnNnnnnnn      ",
"    snnnsnnnNnnnsnnns    ",
"        nnnnNnnnn        ",
"      nnsnnnNnnnsnn      ",
"    nnnnnnnnNnnnnnnnn    ",
"  snnnnsnnnnNnnnnsnnnns  ",
"       nnnnnNnnnnn       ",
"     nnsnnnnNnnnnsnn     ",
"   nnnnnnnnnNnnnnnnnnn   ",
" snnnsnnnnnnNnnnnnsnnnns ",
"      nnnnnnNnnnnnn      ",
"    nnnsnnnnNnnnnsnnn    ",
"  nnnnnnnnnnNnnnnnnnnnn  ",
"snnnnnsnnnnnNnnnnnsnnnnns",
" NnnnnnnnnnnNnnnnnnnnnnN ",
"  NNnnnnnnnNNNnnnnnnnNN  ",
"           ttt           ",
"           ttt           ",
"           ttt           ",
"          ttttt          "]);
const BROAD_HD=padBm([
"            lLlLLl  lL           ",
"       LlLLLLLlLLLlLLLLLl        ",
"     LLlLLLLlLLLLLLlLLLLLLd      ",
"   lLLLLLLlLLLLLlLLLLLLLLLLd     ",
"  LLLlLLLLLLLLLLLLLLlLLLLLLLd    ",
" LlLLLLLdLLLLlLLLLLLLLLLdLLLdd   ",
" LLLLLLddLLLLLLLLLLLlLLLddLLLd   ",
"LLlLLLLLLLLLLlLLLLLLLLLLLLLLLdd  ",
"LLLLLlLLLLLLLLLLLLLLLLLLlLLLddd  ",
" LLLLLLLLLdLLLLLLLLLLdLLLLLLdd   ",
" dLLLLLLLddLLLLLLlLLLddLLLLLddd  ",
"  dLLLLLLLLLLLLLLLLLLLLLLLLddd   ",
"   ddLLLLLLLLLLLLLLLLLLLLLddd    ",
"     dddLLLLtLLLLLtLLLLddd       ",
"        dddddtLLLtddddd          ",
"             tt tt               ",
"              ttt                ",
"              tt                 ",
"              tt                 ",
"              tt                 ",
"             tttt                "]);
const PALM_HD=padBm([
"              ._ _.              ",
"      _.--~~-.\\ | /.-~~--._      ",
"   .-'_.-~~-._\\\\|//_.-~~-._'-.   ",
"  / .'  //  ,'oOOo',  \\\\  '. \\  ",
" / /   //  / (oOo)  \\  \\\\   \\ \\ ",
" '/   /'  /  /(|)\\  \\  '\\   \\' ",
"      '   '  ' ||  '  '   '      ",
"               ||                ",
"               ||                ",
"                ||               ",
"                ||               ",
"                ||               ",
"                 ||              ",
"                 ||              ",
"                 ||              ",
"                ||               ",
"                ||               ",
"               ||                ",
"              ====               "]);
const CHERRY_HD=padBm([
"         PpPPPpPP          ",
"     PPpPPPPPPPPpPPPP      ",
"   PPPPPpPPPPpPPPPPPpPP    ",
"  PpPPPPPPPPPPPPPpPPPPPP   ",
" PPPPPpPPbPPPPPPPPPPPpPPP  ",
"PPpPPPPPPPbPPPpPPPbPPPPPPP ",
"PPPPPPpPPPPbPPPPPbPPPPpPPP ",
" PPpPPPPPPPPbPPPbPPPPPPPP  ",
"  PPPPPpPPPPPbPbPPPPpPPP   ",
"   PPPPPPPPPPPtPPPPPPPP    ",
"     PPpPP PPtPP PPpP      ",
"        P   tt   P         ",
"            tt             ",
"            tt             ",
"            tt             ",
"           tttt            "]);
/* ---------- the other sides of houses, animals and boats (the side view is the main bitmap) ---------- */
const CHALET_F=padBm([
"         ##          ",
"        /##\\         ",
"       /SSSS\\        ",
"      /SSSSSS\\       ",
"     /SSSSSSSS\\      ",
"    /SSSSSSSSSS\\     ",
"   /SSSSSSSSSSSS\\    ",
"  /______________\\   ",
"   |===|WW|===|      ",
"   |===|WW|===|      ",
"  |'''''''''''''|    ",
"   |=|WW|DD|WW|      ",
"   |=|WW|DD|WW|      ",
"   |====|DD|===|     ",
"  '''''''''''''''    "]);
const CABIN_F=padBm([
"      /\\      ",
"     /RR\\     ",
"    /RRRR\\    ",
"   /RRRRRR\\   ",
"  /RRRRRRRR\\  ",
"  |ccWWWWcc|  ",
"  |cccccccc|  ",
"  |cDDccWWc|  ",
"  |cDDccccc|  ",
"  ''''''''''  "]);
const FARM_F=padBm([
"        /\\         ",
"       /RR\\        ",
"      /RRRR\\       ",
"     /RRRRRR\\      ",
"    /RRRRRRRR\\     ",
"   /RRRRRRRRRR\\    ",
"   |wwwwWWwwww|    ",
"   |wwwwwwwwww|    ",
"   |ww|DDDD|ww|    ",
"   |ww|DDDD|ww|    ",
"   |ww|DDDD|ww|    ",
"   ''''''''''''    "]);
const noDoor=(bm,c)=>bm.map(r=>r.replace(/D/g,c));
const CHALET_B=noDoor(CHALET_F,'='),CABIN_B=noDoor(CABIN_F,'c'),FARM_B=noDoor(FARM_F,'w'),HUT_B=HUT.map(r=>r.replace(/W/g,'#'));
const CAMEL_F=padBm([
"   __   ",
"  (oo)  ",
"   \\/   ",
"   ||   ",
" _/bb\\_ ",
"(bbbbbb)",
" bbbbbb ",
" |    | ",
" ^    ^ "]);
const CAMEL_K=padBm([
"        ",
"  _/\\_  ",
" /bbbb\\ ",
"(bbbbbb)",
"(bb||bb)",
" bb||bb ",
" |    | ",
" |    | ",
" ^    ^ "]);
const TCOW_F=padBm(["^    ^","\\HHHH/"," HeeH "," HHHH ","  nn  ","BBBBBB","BWBBWB"," |  | "]),TCOW_K=padBm(["      "," BBBB ","BBWWBB","BBBBBB","BBTBBB","BBTBBB"," |  | "," |  | "]);
const BOAT_F=padBm(["   |   ","  _|_  "," |WWW| ","_|___|_","\\hhhhh/"," \\___/ "]);
const SAIL_F=padBm(["   |\\  ","   |S  ","   |S  ","   |S\\ ","   |SS ","   |SS ","   |SS "," __|__ "," \\hhh/ ","  \\_/  "]);
/* the bazaar cow from the front and from behind */
const COWF=["h....h","hhHHhh",".HeeH.",".HHHH.","..nn..","DUBBUD","BBBBBB",".BWWB.",".l..l.",".l..l.",".l..l.",".g..g."];
const COWK=["......","..UU..",".BBBB.","BBBBBB","BBBBBB","BBTBBB","BBTBBB",".BtBB.",".l..l.",".l..l.",".l..l.",".g..g."];
/* temple bells and the little clay oil lamps (diyas) along the plinth, lit at night */
const BELLB=["..k..",".ooo.","ooooo","OOOOO","..y.."],DIYAB=[".f.",".F.","cyc",".c."];
function bellSample(u,v){const ch=BELLB[(v*5)|0][(u*5)|0];if(ch==='.')return false;oC=-1;
  if(ch==='k'){oR=oG=oB=.05;oC=124;return true}
  const k=ch==='O'?1.15:ch==='y'?.6:.85;oR=.5*k+.16*NT;oG=.36*k+.09*NT;oB=.1*k+.02*NT;oC=ch==='O'?61:ch==='y'?46:111;return true}
function diyaSample(u,v){const ch=DIYAB[(v*4)|0][(u*3)|0];if(ch==='.')return false;oC=-1;
  if(ch==='c'){oR=.25+.2*NT;oG=.11+.08*NT;oB=.05;oC=95;return true}
  if(NT<.15){if(ch!=='y')return false;oR=.25;oG=.2;oB=.12;return true}
  const fk=NT*(.75+.25*Math.sin(time*9+spr.ph)*Math.sin(time*5.7+spr.ph*2));lightHit=true;
  if(ch==='y'){oR=1.6*fk;oG=1.15*fk;oB=.4*fk;oC=42;return true}
  if(ch==='F'){oR=1.5*fk;oG=.8*fk;oB=.15*fk;oC=94;return true}
  oR=.95*fk;oG=.38*fk;oB=.05*fk;oC=39;return true}

/* ---------- people seen up close: finer bitmaps with a face, arms, a belt and shoes; a sari with its pallu and gold border ---------- */
const PH_A=[
".....hhhh.....","....hhhhhh....","....hHHHHh....","....HeHHeH....","....HHHHHH....",".....HnnH.....","......HH......",
"...BBBBBBBB...","..BBBBBBBBBB..","..BBBBLLBBBB..","..BB.BLLB.BB..","..BB.BBBB.BB..","..AA.BBBB.AA..","..AA.BBBB.AA..","..AA.kkkk.AA..",
".....PPPP.....","....PPPPPP....","....PPPPPP....","....PP..PP....","....PP..PP....","....PP..PP....","....PP..PP....",
"....PP..PP....","....PP..PP....","....PP..PP....","....PP..PP....","....PP..PP....","...SSS..SSS..."];
const PH_B=PH_A.slice(0,18).concat(["....PP..PP....","....PP..PP....","...PP....PP...","...PP....PP...","...PP....PP...","..PP......PP..","..PP......PP..","..PP......PP..","..PP......PP..",".SSS......SSS."]);
/* a kurta to the knees over light pyjamas */
const PK_A=PH_A.slice(0,14).concat(["..AABBBBBBAA..","....BBBBBB....","....BBLLBB....","....BBBBBB....","....BBBBBB....","....BBBBBB....","....PP..PP....","....PP..PP....","....PP..PP....","....PP..PP....","....PP..PP....","....PP..PP....","....PP..PP....","...SSS..SSS..."].map(r=>r.replace(/P/g,'Q')));
const PK_B=PK_A.slice(0,21).concat(["...QQ....QQ...","...QQ....QQ...","..QQ......QQ..","..QQ......QQ..","..QQ......QQ..","..QQ......QQ..",".SSS......SSS."]);
const SH_A=[
".....hhhh.....","....hhhhhh....","....hHHHHh....","....HeHHeH....","....HHHHHH....","...hhHnnH.....","...hh.HH......",
"...DDBBBBBB...","..ADDDBBBBBA..","..AADDDBBBAA..","..AA.DDDB.AA..","..AA.BDDD.AA..","..AA.BBDD.AA..","..AA.BBBD.AA..",
"....BBBBDD....","....BBBLBD....","....BBBLBB....","....BBBLBB....","...BBBBLBBB...","...BBBBLBBB...","...BBBBLBBB...","...BBBBLBBB...","...BBBBLBBB...",
"..BBBBBLBBBB..","..BBBBBLBBBB..","..GGGGGGGGGG..","..GGGGGGGGGG..","....SS..SS...."];
const SH_B=SH_A.slice(0,23).concat(["..BBBBBLBBBB..",".BBBBBBLBBBB..",".GGGGGGGGGGG..","..GGGGGGGGGG..","...SS....SS..."]);
const umbrHD=bm=>["......UUUUUUUUUU......","...UUUUUUUUUUUUUUUU...",".UUUUUUUUUUUUUUUUUUUU.","UUUUUUUUUUUUUUUUUUUUUU","u..u...u..|...u...u..u","..........|...........","..........|...........","..........|..........."].concat(bm.map(r=>'....'+r+'....'));
const PEDH=[PH_A,PH_B],PEDKH=[PK_A,PK_B],SARH=[SH_A,SH_B],UMBH=[umbrHD(PH_A),umbrHD(PH_B)],UMBKH=[umbrHD(PK_A),umbrHD(PK_B)],SUMH=[umbrHD(SH_A),umbrHD(SH_B)];
const NOHAIR=[.07,.06,.06],GOLD=[.8,.58,.14];

/* ---------- the scooter: the most common thing on an Indian street, with its rider ---------- */
const SCOOT_S=[".......hhh......",".......HHh......","......CCCC......","......CCCCA.....","......CCC.AA....",".....PPPP..AAk..",".RBBBBBPP....kB.","..BBBBBBPPPPBBF.","..BBBB.....BBB..",".ttt........ttt.","..t..........t.."];
const SCOOT_F=["..hhh..","..HHH..",".CCCCC.","ACCCCCA","kAPPPAk",".kBBBk.","..BLB..","..BBB..","..BBB..","...t...","...t..."];
/* a fruit and vegetable handcart (lari) parked by the pavement */
const CART=["....yYyrRrgGg...","..yYyYrRrRgGgGg.",".yYyYyrRrRrgGgG.","wWWWWWWWWWWWWWWw",".wwwwwwwwwwwwww.","..|..........|..",".(O)........(O).","..'..........'.."];
function cartSample(u,v){const ch=CART[(v*8)|0][(u*16)|0];oC=-1;const L=spr.lk||1;
  switch(ch){case'y':oR=.9*L;oG=.72*L;oB=.12*L;oC=111;return true;case'Y':oR=.7*L;oG=.52*L;oB=.08*L;oC=41;return true;
    case'r':oR=.85*L;oG=.14*L;oB=.08*L;oC=111;return true;case'R':oR=.62*L;oG=.08*L;oB=.05*L;oC=64;return true;
    case'g':oR=.24*L;oG=.55*L;oB=.14*L;oC=42;return true;case'G':oR=.12*L;oG=.34*L;oB=.08*L;oC=37;return true;
    case'W':oR=.46*L;oG=.3*L;oB=.14*L;oC=61;return true;case'w':oR=.3*L;oG=.19*L;oB=.09*L;return true;
    case'O':oR=oG=oB=.06;oC=111;return true;case'(':case')':case'|':case"'":oR=.22*L;oG=.14*L;oB=.07*L;oC=ch.charCodeAt(0);return true}
  return false}

/* ---------- temples: a great dome (ghummat) with a lotus ring and a golden finial, and a banyan tree ---------- */
const DOME=["........k........",".......kkk.......","........k........","......aaaaa......","....dDdDdDdDd....","...dDdDdDdDdDd...","..dDdDdDdDdDdDd..",".dDdDdDdDdDdDdDd.",".dDdDdDdDdDdDdDd.",
"dDdDdDdDdDdDdDdDd","dDdDdDdDdDdDdDdDd","=================","|.|.|.|.|.|.|.|.|","================="];
function domeSample(u,v){const row=DOME[(v*14)|0],ch=row[(u*17)|0];if(ch==='.')return false;oC=-1;
  const c=spr.col||SANDP,nr=(u-.5)*2,nf=Math.sqrt(Math.max(0,1-nr*nr)),lam=Math.max(0,nr*(rx*SX+ry*SY)-nf*(fx*SX+fy*SY))*CEL+.35*SEL,li=P.amb+SI*lam,d=P.day,dk=1+d*1.1;
  if(ch==='k'){const g=.35+.75*NT;oR=g;oG=.7*g;oB=.18*g;if(NT>.4)lightHit=true;if(d>0){oR=(oR*(1-d)+.95*2.6*li*d)/dk;oG=(oG*(1-d)+.68*2.6*li*d)/dk;oB=(oB*(1-d)+.2*2.6*li*d)/dk}return true}
  let k=ch==='D'?1.12:ch==='d'?.9:ch==='a'?1.18:ch==='='?1.25:.7;oC=ch==='D'?124:ch==='='?61:ch==='a'?111:ch==='|'?124:-1;
  const sh=.55+.45*nf,fl=.07*NT+.1*NT*v;let r=c[0]*k*sh+fl,g=c[1]*k*sh+fl*.72,b=c[2]*k*sh+fl*.42;
  if(d>0){const s=3*li*k;r+=(c[0]*s-r)*d;g+=(c[1]*s-g)*d;b+=(c[2]*s-b)*d}oR=r/dk;oG=g/dk;oB=b/dk;return true}
const BANYAN=[
"...........LlLLLlLLL...........",".......LLlLLLLLLLlLLLLlL........","....LLLlLLLLLlLLLLLLLLLLLlL.....","..LLLLLLLLLLLLLLLLLlLLLLLLLLLL..",".LLlLLLLLLlLLLLLLLLLLLLLlLLLLLL.",
"LLLLLLLLLLLLLLLLlLLLLLLLLLLLLLLL","LLlLLLLlLLLLLLLLLLLLLLlLLLLLlLLL",".LLLLLLLLLLLLLLLLLLLLLLLLLLLLLL.","..LLlLLrLLLLLLLLLLLLLLLrLLlLLL..","....r..r..r.LLttttLL.r...r..r...",
"....r..r..r...tttt..r...r...r...","...r...r..r...tttt..r....r...r..","...r...r...r..tttt...r...r...r..","...r....r..r.tttttt..r....r..r..","..r.....r..rttttttttr.....r...r.","..r.....r...tttttttt.......r..r."].map(r=>r.padEnd(32,"."));
function banyanSample(u,v){const row=BANYAN[(v*16)|0],ch=row[(u*32)|0];if(ch==='.')return false;oC=-1;
  const L=spr.lk||1,hv=hsh(((u*32)|0)+((spr.x*7)|0),((v*16)|0)+3),d=P.day,up=NT*.05;
  if(ch==='L'||ch==='l'){const k=(ch==='l'?1.3:.85+.3*hv)*(1.05-.35*v);oR=(.06*k+up*.6)*L;oG=(.17*k+up*.5)*L;oB=(.05*k+up*.3)*L;oC=hv>.86?42:hv<.12?38:ch==='l'?37:-1;return true}
  if(ch==='t'){oR=.17*L;oG=.12*L;oB=.08*L;oC=hv>.5?124:35;return true}
  oR=.13*L;oG=.1*L;oB=.07*L;oC=124;return true}
const SANDP=[.56,.42,.36],MARB=[.72,.7,.66],WHITEW=[.74,.7,.62];
CARK[4]={F:SCOOT_F,S:SCOOT_S,fw:.24,sw:.62,h:.5,gap:.9,scoot:true};
