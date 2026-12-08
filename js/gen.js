/* Neon Rain - world generation, shared by the page and the generation workers (this one file runs in both).
   Everything here is a pure function of (world seed, world coordinates) and nothing is periodic, so every terrain world
   goes on forever and always comes out the same. No DOM in this file. */
const IN_WORKER=typeof window==='undefined';
const TAU=Math.PI*2;
/* ---------- math helpers (shared with every other script) ---------- */
const hsh=(a,b)=>{let h=(Math.imul(a|0,374761393)+Math.imul(b|0,668265263))|0;h=Math.imul(h^(h>>>13),1274126177);h^=h>>>16;return(h>>>0)/4294967296};
const hsh3=(a,b,c)=>hsh((a|0)+Math.imul(c|0,1442695041),b);
function vnoise(x,y,P){let ix=Math.floor(x),iy=Math.floor(y);const fx=x-ix,fy=y-iy,ux=fx*fx*(3-2*fx),uy=fy*fy*(3-2*fy);let ix1=ix+1,iy1=iy+1;
  if(P){ix=((ix%P)+P)%P;iy=((iy%P)+P)%P;ix1=(ix+1)%P;iy1=(iy+1)%P}
  const a=hsh(ix,iy),b=hsh(ix1,iy),c=hsh(ix,iy1),d=hsh(ix1,iy1);return a+(b-a)*ux+(c-a)*uy+(a-b-c+d)*ux*uy}
let seed=20261205;
const rnd=()=>{seed=(seed+0x6D2B79F5)|0;let t=Math.imul(seed^(seed>>>15),1|seed);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296};
const pick=a=>a[Math.floor(rnd()*a.length)];
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const wrapA=a=>a-Math.PI*2*Math.round(a/(Math.PI*2));
const sstep=(a,b,x)=>{x=(x-a)/(b-a);x=x<0?0:x>1?1:x;return x*x*(3-2*x)};
/* a seed for one block, one chunk or one feature: the same place always gets the same numbers */
const pseed=(s,a,b)=>(Math.imul(hsh3(a,b,s)*4294967296|0,2654435761)^(s*977))|0;

/* materials and the terrain window. TW: the window of the infinite world kept in memory (a moving, wrapped window:
   world cell X,Y lives at X&TM1, Y&TM1). CS: one chunk, the unit that is generated and swapped. TW0: the old map size,
   kept as the scale of every noise and landmark so the famous places look the way they always did */
const M_GRASS=0,M_ROCK=1,M_SNOW=2,M_SAND=3,M_WSAND=4,M_FOREST=5,M_PYR=6,M_MEADOW=7,M_DIRT=8,M_CLIFF=9,M_JUNGLE=10,M_ICE=11,M_FIELD=12;
const TW=1024,TM1=TW-1,TL=512,TLM=TL-1,CS=64,NCW=TW/CS,TW0=512;

/* ---------- non-periodic value noise ---------- */
function pn(u,v,s){const ix=Math.floor(u),iy=Math.floor(v),fx=u-ix,fy=v-iy,ux=fx*fx*(3-2*fx),uy=fy*fy*(3-2*fy);
  const a=hsh3(ix,iy,s),b=hsh3(ix+1,iy,s),c=hsh3(ix,iy+1,s),d=hsh3(ix+1,iy+1,s);return a+(b-a)*ux+(c-a)*uy+(a-b-c+d)*ux*uy}
function fbm(x,y,P0,oct,s){let sum=0,amp=1,tot=0,P=P0;for(let o=0;o<oct;o++){const f=P/TW0;sum+=pn(x*f,y*f,s+o*31)*amp;tot+=amp;amp*=.5;P*=2}return sum/tot}
function ridged(x,y,P0,oct,s){let sum=0,amp=.5,w=1,P=P0,tot=0;
  for(let o=0;o<oct;o++){const f=P/TW0;let n=1-Math.abs(2*pn(x*f,y*f,s+o*17)-1);n*=n;n*=w;w=clamp(n*2.2,0,1);sum+=n*amp;tot+=amp;amp*=.5;P*=2}return sum/tot}
function mkR(s){return()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^(s>>>15),1|s);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296}}

/* ---------- features: lakes, fjord arms, islands, pyramids and oases scattered over the endless land ----------
   one possible feature per grid cell of size W.fc, decided by the cell's own hash. W.fR is the farthest any feature reaches */
const FEAT=new Map();
function featCell(W,ix,iy){const k=W.key+ix+','+iy;let f=FEAT.get(k);if(f!==undefined)return f;if(FEAT.size>6000)FEAT.clear();
  const r=mkR(pseed(W.seed+101,ix,iy));f=W.feat(ix,iy,r)||null;
  if(f){f.id=ix*7919+iy*104729;const dx=f.x-W.lc[0],dy=f.y-W.lc[1];if(Math.sqrt(dx*dx+dy*dy)<f.R+W.keep)f=null}
  FEAT.set(k,f);return f}
function featuresIn(W,xa,ya,xb,yb){const out=[],fc=W.fc,R=W.fR;
  for(let iy=Math.floor((ya-R)/fc);iy<=Math.floor((yb+R)/fc);iy++)for(let ix=Math.floor((xa-R)/fc);ix<=Math.floor((xb+R)/fc);ix++){
    const f=featCell(W,ix,iy);if(f&&f.x+f.R>=xa&&f.x-f.R<=xb&&f.y+f.R>=ya&&f.y-f.R<=yb)out.push(f)}return out}
/* the height at one point (slower than a chunk, fine for placing things) */
function hP(W,x,y){return W.H(x,y,featuresIn(W,x,y,x,y))}
function slopeP(W,x,y){const a=hP(W,x-.5,y),b=hP(W,x+.5,y),c=hP(W,x,y-.5),d=hP(W,x,y+.5);return Math.hypot(b-a,d-c)}
/* find a flat dry spot near (x,y) */
function flatSpot(W,r,x,y,R,minH,maxS){for(let k=0;k<120;k++){const a=r()*TAU,d=r()*R,qx=x+Math.cos(a)*d,qy=y+Math.sin(a)*d;
  if(hP(W,qx,qy)>minH&&slopeP(W,qx,qy)<maxS)return[qx,qy]}return[x,y]}

/* ---------- things placed in the world: plain records, turned into sprites on the page ----------
   pal: a palette name, or {cab:[r,g,b]} for a painted cabin, {per:[coat,skin]} for a person.
   mv 1: walks around its home (or follows path), mv 2: a boat. own: the point whose chunk keeps it (a caravan's centre) */
const STATIC_T=['pine','broad','palm','chalet','cabin','farm','hut','umb','rock'];
const OBJW={pine:1.25,broad:2.3,palm:2.2,chalet:5,cabin:3.4,farm:7,hut:3.6,umb:1.1,rock:1.6,fire:.5,person:.2,camel:.95,cow:.62,sheep:.36,sphinx:19,boat:1.5,sail:1.6};
let GOUT=null;
function gobj(W,t,x,y,o){o=o||{};o.t=t;o.x=x;o.y=y;if(o.z===undefined){const h=hP(W,x,y);o.z=W.ice?Math.max(W.wl,h):h}
  if(STATIC_T.indexOf(t)>=0){const s0=W.start,R=OBJW[t]*(o.s||1)*.5+(t==='cabin'||t==='chalet'||t==='farm'||t==='hut'?6:2.5),dx=x-s0[0],dy=y-s0[1];if(dx*dx+dy*dy<R*R)return o}
  GOUT.push(o);return o}
const COATS_T=[[.75,.2,.2],[.2,.45,.8],[.9,.8,.6],[.3,.6,.3],[.85,.55,.15],[.6,.3,.7],[.92,.92,.9]],SKINS_T=[[.55,.4,.3],[.45,.32,.22],[.7,.55,.42],[.35,.24,.16]];
function gperson(W,r,x,y,R,o){return gobj(W,'person',x,y,Object.assign({pal:{per:[COATS_T[r()*7|0],SKINS_T[r()*4|0]]},mv:1,spd:.35+r()*.25,R:R||5,fs:7,ang:r()*TAU},o||{}))}
function ganimal(W,r,t,x,y,pal,spd,R,o){return gobj(W,t,x,y,Object.assign({pal,mv:1,spd,R,ang:r()*TAU,stop:r()*3,rot:r()*TAU},o||{}))}
function gboat(W,t,x,y,pal,o){return gobj(W,t,x,y,Object.assign({pal,mv:2,z:W.wl,rot:0},o||{}))}
function gpath(W,r,t,pal,spd,cx,cy,R,e,a0,o){return gobj(W,t,cx+Math.cos(a0)*R,cy+Math.sin(a0)*R*e,Object.assign({pal,mv:1,spd,R:0,path:{cx,cy,R,e,a0},stop:0,own:[cx,cy]},o||{}))}
/* a point on the shore of a shape: walk out from (cx,cy) along angle a until the land drops into the water */
function shoreRay(W,cx,cy,a,r0,r1,ey){for(let rr=r0;rr<r1;rr+=1.5){const x=cx+Math.cos(a)*rr,y=cy+Math.sin(a)*rr/(ey||1);if(hP(W,x,y)<W.wl+.25)return[x-Math.cos(a)*3,y-Math.sin(a)*3/(ey||1)]}return null}

/* ---------- the five terrain worlds ----------
   H: height at a point (F = the features that reach it), M: material and colour of a cell, sc: what grows where,
   central: the famous things around the start, feat: what a feature cell holds, fobj: the things of one feature.
   lc: the landmark at the centre (no feature may come within keep of its reach), fo: how far a feature's things spread */
const GW={};
GW.snow={key:'snow',seed:4401,wl:9,ice:true,hmax:175,start:[256,306],lc:[256,256],fc:460,fR:200,keep:300,fo:120,
 feat(ix,iy,r){if(r()>.72)return null;const k=.55+r()*.42;return{x:(ix+.22+r()*.56)*this.fc,y:(iy+.22+r()*.56)*this.fc,k,e:1+r()*.35,R:195*k+6,v:r()<.8}},
 H(x,y,F){const s=this.seed,wx=x+26*(fbm(x,y,4,3,s)-.5),wy=y+26*(fbm(x+97,y+31,4,3,s+5)-.5),rg=ridged(wx,wy,4,6,s+11),base=fbm(x,y,2,3,s+21),nz=(fbm(x,y,8,3,s+3)-.5)*38;
   let dn=Math.hypot(x-256,(y-256)*1.25)+nz;for(let q=0;q<F.length;q++){const f=F[q],d=Math.hypot((x-f.x)/f.k,(y-f.y)*f.e/f.k)+nz;if(d<dn)dn=d}
   const floor=4.5+10*sstep(24,72,dn)+7*sstep(72,115,dn),mtn=Math.pow(rg,1.55)*128+base*22,m=sstep(58,170,dn);return floor+Math.max(0,mtn-12)*m},
 M(x,y,i,h,sl){const s=this.seed,n=fbm(x,y,16,3,s+40),v=n-.5,sline=36+(fbm(x,y,8,2,s+41)-.5)*18;
   if(h<this.wl)return alb(i,M_ICE,.4,.52,.64,v);
   const sn=h>sline?sstep(1.55,1.05,sl):0;
   if(sl>1.3&&sn<.5){const st=.62+.7*fbm(x,y,128,2,s+42);return alb(i,M_CLIFF,.24*st,.24*st,.26*st,v)}
   if(sn>.25||((h>sline-8||n>.62)&&sl<.9)){const k=.92+v*.12,a=sn>0&&sn<.75?.55+.45*sn:1;return alb(i,a<.9?M_ROCK:M_SNOW,.88*k*a+.3*(1-a),.9*k*a+.3*(1-a),.96*k*a+.31*(1-a),v)}
   if(sl>.85)return alb(i,M_ROCK,.37,.36,.36,v);
   if(fbm(x,y,16,4,s+50)>.5&&h<sline-4&&sl<.75)return alb(i,M_FOREST,.1,.16,.12,v);
   alb(i,M_SNOW,.82,.85,.9,v)},
 sc:{st:2.4,p:(m,h,sl,wl)=>m===M_FOREST?.85:(m===M_SNOW&&h<40&&sl<.7&&h>wl+1?.05:0),mk:(W,r,x,y,h)=>gobj(W,'pine',x,y,{pal:'pineS',s:.75+r()*.6,z:Math.max(W.wl,h)})},
 central(r){const W=this,wl=W.wl;
   [[218,300],[296,304],[200,232],[320,236],[256,196],[240,312]].forEach(([x,y],k)=>{const p=flatSpot(W,r,x,y,18,wl+1.5,.3),o=gobj(W,'chalet',p[0],p[1],{pal:'chalet',rot:Math.atan2(256-p[1],256-p[0]),smk:3.6,sdx:.5});
     if(k<2){const f=flatSpot(W,r,o.x+3,o.y+4,4,wl+1,.35),fi=gobj(W,'fire',f[0],f[1],{pal:'fire'});for(let q=0;q<2;q++)gperson(W,r,fi.x+(q?1.2:-1.1),fi.y+.8,2.5,{spd:.25})}});
   for(let k=0;k<6;k++){const p=flatSpot(W,r,256+(r()-.5)*140,256+(r()-.5)*120,30,wl+.6,.4);gperson(W,r,p[0],p[1],7)}},
 fobj(f,r){const W=this,wl=W.wl,n=f.v?2+(r()*4|0):0;   // a lake village: chalets facing the ice, a campfire, people
   for(let q=0;q<n;q++){const a=r()*TAU,d=(56+r()*22)*f.k,p=flatSpot(W,r,f.x+Math.cos(a)*d,f.y+Math.sin(a)*d/f.e,14,wl+1.5,.3);
     const o=gobj(W,'chalet',p[0],p[1],{pal:'chalet',rot:Math.atan2(f.y-p[1],f.x-p[0]),smk:3.6,sdx:.5});
     if(q===0&&r()<.75){const g=flatSpot(W,r,o.x+3,o.y+4,4,wl+1,.35),fi=gobj(W,'fire',g[0],g[1],{pal:'fire'});gperson(W,r,fi.x+1.2,fi.y+.8,2.5,{spd:.25});gperson(W,r,fi.x-1.1,fi.y+.8,2.5,{spd:.25})}}
   for(let q=0;q<2;q++){const a=r()*TAU,d=(50+r()*30)*f.k,p=flatSpot(W,r,f.x+Math.cos(a)*d,f.y+Math.sin(a)*d/f.e,20,wl+.6,.4);gperson(W,r,p[0],p[1],7)}}};

GW.valley={key:'valley',seed:5512,wl:7,hmax:120,start:[252,301],lc:[256,262],fc:440,fR:200,keep:300,fo:120,
 feat(ix,iy,r){if(r()>.7)return null;const k=.55+r()*.37;return{x:(ix+.22+r()*.56)*this.fc,y:(iy+.22+r()*.56)*this.fc,k,e:1+r()*.35,R:200*k+6,farm:r()<.65}},
 H(x,y,F){const s=this.seed,wx=x+30*(fbm(x,y,4,3,s)-.5),wy=y+30*(fbm(x+51,y+13,4,3,s+5)-.5),rg=ridged(wx,wy,4,5,s+11),base=fbm(x,y,2,4,s+21),nz=(fbm(x,y,8,3,s+3)-.5)*44;
   let dn=Math.hypot((x-256)*.9,(y-262)*1.15)+nz;for(let q=0;q<F.length;q++){const f=F[q],d=Math.hypot((x-f.x)/f.k,(y-f.y)*f.e/f.k)+nz;if(d<dn)dn=d}
   const floor=3+8*sstep(22,60,dn)+4*fbm(x,y,16,2,s+7)+9*sstep(70,120,dn),mtn=Math.pow(rg,1.35)*82+base*26,m=sstep(62,175,dn);return floor+Math.max(0,mtn-14)*m},
 M(x,y,i,h,sl){const s=this.seed,n=fbm(x,y,16,3,s+40),v=n-.5,wl=this.wl;
   if(h<wl+.3)return alb(i,h<wl?M_DIRT:M_WSAND,.42,.38,.28,v);
   if(h>62+(n-.5)*16&&sl<1.1)return alb(i,M_SNOW,.88,.9,.95,v);
   if(sl>1.05)return alb(i,M_ROCK,.36,.35,.33,v);
   if(fbm(x,y,16,4,s+50)>.53&&sl<.85&&h<50)return alb(i,M_FOREST,.06,.15,.05,v);
   if(h>42)return alb(i,M_GRASS,.27,.32,.15,v);
   const fl=fbm(x,y,32,2,s+60);if(fl>.62&&sl<.3)return alb(i,M_MEADOW,.26,.42,.1,v+.25);
   alb(i,M_GRASS,.2+v*.08,.4+v*.06,.1,v)},
 sc:{st:2.6,p:(m,h,sl)=>m===M_FOREST?.8:(m===M_GRASS&&h<40&&sl<.5?.02:0),mk:(W,r,x,y,h)=>{if(h>34||r()<.25)gobj(W,'pine',x,y,{pal:'pine',s:.8+r()*.5,z:h});else gobj(W,'broad',x,y,{pal:r()<.12?'broadA':'broad',s:.75+r()*.5,z:h})}},
 farmAt(r,x,y,cx,cy){const W=this,wl=W.wl,fp=flatSpot(W,r,x,y,14,wl+1.5,.18),farm=gobj(W,'farm',fp[0],fp[1],{pal:'farm',rot:Math.atan2(cy-fp[1],cx-fp[0]),smk:3.7,sdx:2.2});return farm},
 central(r){const W=this,wl=W.wl,farm=W.farmAt(r,292,318,256,262);
   for(let k=0;k<9;k++){const p=flatSpot(W,r,farm.x-14+(r()-.5)*30,farm.y+(r()-.5)*26,10,wl+1,.4);ganimal(W,r,'cow',p[0],p[1],r()<.6?'cowW':'cowB',.12+r()*.08,9,{fs:6})}
   for(let k=0;k<14;k++){const p=flatSpot(W,r,farm.x+12+(r()-.5)*28,farm.y-14+(r()-.5)*20,10,wl+1,.45);ganimal(W,r,'sheep',p[0],p[1],'sheep',.1+r()*.12,7,{fs:9})}
   for(let k=0;k<3;k++)gperson(W,r,farm.x+(r()-.5)*10,farm.y+3+r()*4,6);
   for(let k=0;k<3;k++){const p=flatSpot(W,r,236+(r()-.5)*40,300+(r()-.5)*10,16,wl+.6,.3);gperson(W,r,p[0],p[1],5)}
   for(let k=0;k<2;k++)gboat(W,'boat',236+k*30,250+k*8,k?'boatB':'boat',{rot:r()*TAU})},
 fobj(f,r){const W=this,wl=W.wl,a=r()*TAU,d=(78+r()*20)*f.k,fx=f.x+Math.cos(a)*d,fy=f.y+Math.sin(a)*d/f.e;
   if(f.farm){const farm=W.farmAt(r,fx,fy,f.x,f.y),nc=3+(r()*5|0),ns=4+(r()*6|0);
     for(let k=0;k<nc;k++){const p=flatSpot(W,r,farm.x-12+(r()-.5)*26,farm.y+(r()-.5)*22,10,wl+1,.4);ganimal(W,r,'cow',p[0],p[1],r()<.6?'cowW':'cowB',.12+r()*.08,9,{fs:6})}
     for(let k=0;k<ns;k++){const p=flatSpot(W,r,farm.x+10+(r()-.5)*24,farm.y-12+(r()-.5)*18,10,wl+1,.45);ganimal(W,r,'sheep',p[0],p[1],'sheep',.1+r()*.12,7,{fs:9})}
     gperson(W,r,farm.x+(r()-.5)*8,farm.y+3+r()*3,6)}
   else for(let k=0;k<2;k++){const b=a+(k?.5:-.5),p=flatSpot(W,r,f.x+Math.cos(b)*d,f.y+Math.sin(b)*d/f.e,12,wl+1.2,.3);gobj(W,'cabin',p[0],p[1],{pal:{cab:k?[.75,.58,.12]:[.55,.1,.07]},rot:Math.atan2(f.y-p[1],f.x-p[0]),smk:k?0:2.4,sdx:.8})}
   const b=flatSpot(W,r,f.x,f.y,30*f.k,-99,9);if(hP(W,b[0],b[1])<wl-.4)gboat(W,'boat',b[0],b[1],r()<.5?'boat':'boatB',{rot:r()*TAU});
   for(let k=0;k<2;k++){const q=r()*TAU,p=flatSpot(W,r,f.x+Math.cos(q)*62*f.k,f.y+Math.sin(q)*62*f.k/f.e,14,wl+.6,.35);gperson(W,r,p[0],p[1],5)}}};

GW.fjord={key:'fjord',seed:6623,wl:8,hmax:115,start:[262,350],lc:[256,256],fc:540,fR:590,keep:110,fo:270,
 feat(ix,iy,r){if(r()>.75)return null;const L=130+r()*100,Wd=48+r()*34,a=r()*Math.PI;return{x:(ix+.25+r()*.5)*this.fc,y:(iy+.25+r()*.5)*this.fc,L,Wd,c:Math.cos(a),s:Math.sin(a),ph:r()*TAU,wob:8+r()*10,R:2.4*L+22}},
 /* e: how far inside a fjord (below 1 is water). The famous fjord, and fjord arms scattered over the land, each a wobbly ellipse */
 E(x,y,F){let ex=(x-256)/196,ey=(y-256+Math.sin(x/TW0*TAU*2)*12)/88,e=Math.sqrt(ex*ex+ey*ey);
   for(let q=0;q<F.length;q++){const f=F[q],dx=x-f.x,dy=y-f.y,u=(dx*f.c+dy*f.s)/f.L,v=(-dx*f.s+dy*f.c+Math.sin(u*3+f.ph)*f.wob)/f.Wd,ei=Math.sqrt(u*u+v*v);if(ei<e)e=ei}
   return e<2.4?e:2.4},
 H(x,y,F){const s=this.seed,wl=this.wl,e=this.E(x,y,F)+(fbm(x,y,8,3,s+3)-.5)*.2;
   if(e<1)return wl-2.5-28*Math.sqrt(1-e);
   if(e<1.1)return wl+.35+(e-1)*18+fbm(x,y,32,2,s+9)*1.2;
   const rg=ridged(x+20*(fbm(x,y,4,2,s)-.5),y,4,6,s+11),hi=27+Math.pow(rg,1.3)*62+fbm(x,y,4,3,s+21)*9,k=sstep(1.1,1.38,e);
   return wl+2.15+(hi-wl)*Math.pow(k,.8)+(rg-.5)*8*k+Math.max(0,e-1.75)*22*rg},
 M(x,y,i,h,sl){const s=this.seed,n=fbm(x,y,16,3,s+40),v=n-.5,wl=this.wl,sline=40+(fbm(x,y,8,2,s+41)-.5)*18;
   if(h<wl)return alb(i,M_DIRT,.22,.2,.17,v);
   if(h<wl+.5)return alb(i,M_WSAND,.3,.28,.24,v);
   if(h>sline&&sl<1.3)return alb(i,M_SNOW,.86,.89,.95,v);
   if(sl>1.15){const st=.58+.75*fbm(x,y,128,2,s+42);return alb(i,M_CLIFF,.19*st,.19*st,.21*st,v)}
   if(sl>.8)return alb(i,M_ROCK,.3,.3,.31,v);
   if(h<40&&h>wl+2.5&&fbm(x,y,16,4,s+50)>.42)return alb(i,M_FOREST,.05,.11,.07,v);
   if(h<wl+4)return alb(i,M_GRASS,.2,.3,.12,v);
   alb(i,M_GRASS,.24,.26,.16,v)},
 sc:{st:2.5,p:(m,h,sl)=>m===M_FOREST?.8:(m===M_GRASS&&sl<.6&&h<36?.06:0),mk:(W,r,x,y,h)=>gobj(W,'pine',x,y,{pal:'pine',s:.75+r()*.55,z:h})},
 CABC:[[.55,.1,.07],[.75,.58,.12],[.85,.84,.8],[.55,.1,.07],[.2,.32,.45]],
 cabins(r,list,n0,max,tries,at){const W=this,wl=W.wl;let n=n0;
   for(let k=0;k<tries&&n<max;k++){const q=at(r()),p=flatSpot(W,r,q[0],q[1],14,wl+.8,.35);if(hP(W,p[0],p[1])>wl+6)continue;if(list.some(c=>(c[0]-p[0])**2+(c[1]-p[1])**2<64))continue;list.push(p);
     gobj(W,'cabin',p[0],p[1],{pal:{cab:W.CABC[n%5]},rot:Math.atan2(q[3]-p[1],q[2]-p[0]),smk:n%3===2?2.4:0,sdx:.8});n++}},
 central(r){const W=this,wl=W.wl;
   W.cabins(r,[],0,18,80,v=>{const a=v*TAU,x=256+Math.cos(a)*206;return[x,256+Math.sin(a)*92-Math.sin(x/TW0*TAU*2)*12,256,256]});
   for(let k=0;k<10;k++){const a=r()*TAU,x=256+Math.cos(a)*165,y=256+Math.sin(a)*72-Math.sin((256+Math.cos(a)*165)/TW0*TAU*2)*12;if(hP(W,x,y)<wl-.5)gboat(W,'boat',x,y,r()<.5?'boat':'boatB',{rot:r()*TAU})}
   gboat(W,'boat',272,330,'boat',{rot:.3});gboat(W,'boat',246,334,'boatB',{rot:2.2});
   for(let k=0;k<2;k++)gboat(W,'sail',256,256,k?'sailR':'sail',{cx:256+(k?50:-50),cy:252,R:22+k*8,w:(k?-1:1)*.025,ph:r()*TAU,own:[256+(k?50:-50),252]});
   for(let k=0;k<4;k++){const p=flatSpot(W,r,262+(r()-.5)*60,352,10,wl+.6,.4);gperson(W,r,p[0],p[1],5)}},
 /* a village on the shore of each fjord arm: cabins, boats at their moorings, sometimes a sailboat */
 fobj(f,r){const W=this,wl=W.wl,at=(u,v)=>[f.x+u*f.L*f.c-v*f.Wd*f.s,f.y+u*f.L*f.s+v*f.Wd*f.c];
   const a0=r()*TAU,spread=.6+r()*.9;
   W.cabins(r,[],r()*5|0,4+(r()*5|0),40,v=>{const a=a0+(v-.5)*spread*2,p=at(Math.cos(a)*1.07,Math.sin(a)*1.07);return[p[0],p[1],f.x,f.y]});
   const nb=2+(r()*3|0);for(let k=0;k<nb;k++){const a=a0+(r()-.5)*spread*2,p=at(Math.cos(a)*.82,Math.sin(a)*.82);if(hP(W,p[0],p[1])<wl-.5)gboat(W,'boat',p[0],p[1],r()<.5?'boat':'boatB',{rot:r()*TAU})}
   if(r()<.55){const R=Math.min(f.Wd*.45,24);gboat(W,'sail',f.x,f.y,r()<.5?'sailR':'sail',{cx:f.x,cy:f.y,R,w:(r()<.5?-1:1)*.025,ph:r()*TAU,own:[f.x,f.y]})}
   for(let k=0;k<2;k++){const a=a0+(r()-.5)*spread,p=at(Math.cos(a)*1.1,Math.sin(a)*1.1),q=flatSpot(W,r,p[0],p[1],10,wl+.6,.4);gperson(W,r,q[0],q[1],5)}}};

/* Egypt: dunes everywhere, the Giza trio and the Sphinx at the start, and further out more pyramid groups, oases and caravans */
const DUNES=[[9,4,5,1],[3,-10,2.1,1],[16,7,1.1,0],[23,-14,.45,0]];
function pyrH(h,x,y,PY){for(let q=0;q<PY.length;q++){const p=PY[q],c=Math.max(Math.abs(x-p[0]),Math.abs(y-p[1])),half=p[2]/1.27;if(c>half+16)continue;
  const k=sstep(half+16,half+5,c);h+=(p[3]-h)*k;const pz=p[3]+p[2]-c*1.27;if(pz>h)h=pz}return h}
function pyrM(i,x,y,h,v,PY){for(let q=0;q<PY.length;q++){const p=PY[q],c=Math.max(Math.abs(x-p[0]),Math.abs(y-p[1])),half=p[2]/1.27,base=p[3],ph=p[2];
  if(c<half-.4&&h>base+.2){const top=h>base+ph*.84&&ph>20,k=top?1.08:.95+v*.12;alb(i,M_PYR,(top?.9:.82)*k,(top?.78:.63)*k,(top?.6:.4)*k,v);return true}
  if(c<half+12){alb(i,M_DIRT,.78+v*.06,.63+v*.05,.43,v);return true}}return false}
GW.egypt={key:'egypt',seed:2560,wl:2,hmax:45,start:[336,312],lc:[268,272],fc:600,fR:100,keep:160,fo:140,
 PYR:[[300,234,28,8],[250,280,26,9.2],[214,314,13,7.6]],OAS:[358,212,13],
 feat(ix,iy,r){const q=r(),x=(ix+.25+r()*.5)*this.fc,y=(iy+.25+r()*.5)*this.fc;
   if(q<.34){const n=1+(r()*3|0),py=[];let R=0;for(let k=0;k<n;k++){const ph=k?10+r()*12:16+r()*12,a=r()*TAU,d=k?32+r()*24:0;py.push([x+Math.cos(a)*d,y+Math.sin(a)*d,ph,5.5+r()*3]);R=Math.max(R,d+ph/1.27+17)}return{t:'giza',x,y,py,R}}
   if(q<.72){const rr=8+r()*8;return{t:'oasis',x,y,r:rr,R:rr+14}}return null},
 H(x,y,F){const s=this.seed,wl=this.wl,w=fbm(x,y,4,3,s)*TAU*1.4;let h=5+fbm(x,y,2,3,s+5)*7;
   for(let q=0;q<4;q++){const D=DUNES[q],ph=TAU*(D[0]*x+D[1]*y)/TW0+w;   // big dunes: long windward slope, crest, short slip face
     if(D[3]){const f=ph/TAU-Math.floor(ph/TAU),p=f<.75?f/.75:(1-f)/.25;h+=D[2]*Math.pow(p,1.6)}else{const p=Math.sin(ph+.55*Math.sin(ph)),f=(p+1)*.5;h+=D[2]*Math.pow(f,1.7)}}
   {const sx=Math.abs(x-292),sy=Math.abs(y-302);if(sx<44&&sy<30){const k=sstep(44,20,sx)*sstep(30,14,sy);h+=(10-h)*k}}
   h=pyrH(h,x,y,this.PYR);for(let q=0;q<F.length;q++)if(F[q].t==='giza')h=pyrH(h,x,y,F[q].py);
   const oas=(ox,oy,r)=>{const d0=Math.hypot(x-ox,y-oy);if(d0>r+13)return;const od=d0+(fbm(x,y,32,2,s+7)-.5)*5;if(od<r+10){const k=sstep(r+10,r-3,od);h+=(wl-1.6-h)*k}};
   oas(this.OAS[0],this.OAS[1],this.OAS[2]);for(let q=0;q<F.length;q++)if(F[q].t==='oasis')oas(F[q].x,F[q].y,F[q].r);
   return h},
 M(x,y,i,h,sl,F){const s=this.seed,n=fbm(x,y,16,3,s+40),v=n-.5,wl=this.wl,OA=this.OAS;
   if(pyrM(i,x,y,h,v,this.PYR))return;for(let q=0;q<F.length;q++)if(F[q].t==='giza'&&pyrM(i,x,y,h,v,F[q].py))return;
   if(h<wl)return alb(i,M_SAND,.55,.48,.34,v);
   let od=Math.hypot(x-OA[0],y-OA[1])-OA[2];for(let q=0;q<F.length;q++)if(F[q].t==='oasis'){const d=Math.hypot(x-F[q].x,y-F[q].y)-F[q].r;if(d<od)od=d}
   if(od<9&&h<wl+1.6){const w=od<3;return alb(i,w?M_WSAND:M_GRASS,w?.5:.3,.42,w?.3:.15,v)}
   if(sl>.75)return alb(i,M_ROCK,.74,.6,.42,v);
   const k=.94+v*.14;alb(i,M_SAND,.84*k,.67*k,.42*k,v)},
 sc:null,
 palms(r,ox,oy,orr,n){for(let k=0;k<n;k++){const a=k/n*TAU+r()*.3,rr=orr+3+r()*7;gobj(this,'palm',ox+Math.cos(a)*rr,oy+Math.sin(a)*rr,{pal:'palm',s:.8+r()*.45,mir:r()<.5})}},
 central(r){const W=this,OA=W.OAS,PY=W.PYR;W.palms(r,OA[0],OA[1],OA[2],18);
   for(let k=0;k<5;k++)gobj(W,'palm',OA[0]+(r()-.5)*50,OA[1]+20+r()*20,{pal:'palm',s:.8+r()*.3,mir:r()<.5});
   gobj(W,'sphinx',292,302,{pal:'sph'});
   for(let k=0;k<6;k++)gpath(W,r,'camel','camel',.75,268,272,96,.8,1.9+k*.022,{fs:3});
   gpath(W,r,'person',{per:[[.9,.88,.8],null]},.75,268,272,96,.8,1.9+6*.022,{fs:7});
   for(let k=0;k<5;k++)ganimal(W,r,'camel',OA[0]+(r()-.5)*24,OA[1]+(r()-.5)*24,'camel',.2,8,{fs:3});
   for(let k=0;k<12;k++){const t=k%3,c=t===0?[318,300]:t===1?[PY[0][0]+26,PY[0][1]+20]:[PY[1][0]+24,PY[1][1]+24];gperson(W,r,c[0]+(r()-.5)*14,c[1]+(r()-.5)*14,6)}},
 fobj(f,r){const W=this;
   if(f.t==='oasis'){W.palms(r,f.x,f.y,f.r,10+(r()*7|0));for(let k=0;k<2+(r()*3|0);k++)ganimal(W,r,'camel',f.x+(r()-.5)*2*(f.r+8),f.y+(r()-.5)*2*(f.r+8),'camel',.2,8,{fs:3});
     for(let k=0;k<2;k++)gperson(W,r,f.x+f.r+4+r()*4,f.y+(r()-.5)*10,5);return}
   // a caravan walks round the pyramids, a guide in front; a few visitors at the foot
   const R=f.R+14+r()*16,a0=r()*TAU,dir=r()<.5?1:-1,n=3+(r()*4|0);
   for(let k=0;k<n;k++)gpath(W,r,'camel','camel',.75*dir,f.x,f.y,R,.82,a0-dir*k*.03,{fs:3});
   gpath(W,r,'person',{per:[[.9,.88,.8],null]},.75*dir,f.x,f.y,R,.82,a0+dir*.03,{fs:7});
   const p=f.py[0];for(let k=0;k<3;k++)gperson(W,r,p[0]+p[2]*.9+(r()-.5)*10,p[1]+p[2]*.7+(r()-.5)*10,6)}};

/* Tropical Beach: the main island with its huts at the start, and an endless archipelago of smaller islands around it */
GW.beach={key:'beach',seed:8834,wl:6,hmax:48,start:[182,262],lc:[256,256],fc:360,fR:290,keep:70,fo:160,
 feat(ix,iy,r){if(r()>.62)return null;const k=.3+r()*.45,e=.8+r()*.4;return{x:(ix+.25+r()*.5)*this.fc,y:(iy+.25+r()*.5)*this.fc,k,e,R:285*k/Math.min(1,e)+5}},
 H(x,y,F){const s=this.seed,WL=this.wl,n1=(fbm(x,y,8,3,s+3)-.5)*34,n2=(fbm(x,y,32,2,s+4)-.5)*6;let rn=Math.hypot(x-256,y-256)+n1+n2,kk=1;
   // the far islands: ragged coasts (a stronger warp), and hills scaled to the island, so small ones are low and ringed with beach, not round domes
   if(F.length){const n3=(fbm(x,y,20,2,s+6)-.5)*36;for(let q=0;q<F.length;q++){const f=F[q],d=Math.hypot(x-f.x,(y-f.y)*f.e)/f.k+n1*.8+n2+n3;if(d<rn){rn=d;kk=f.k}}}
   if(rn>260)rn=260;
   let h=rn<70?WL+1.8+(70-rn)*.03:WL+1.8-(rn-70)*.082;
   if(rn<74)h+=(fbm(x,y,4,4,s+21)*.55+ridged(x,y,4,5,s+11)*.75)*30*sstep(74,30,rn)*(kk<1?.25+.75*kk*kk:1);
   h-=24*sstep(128,190,rn);
   if(rn>60&&rn<100){const rk=fbm(x,y,16,2,s+31);if(rk>.7)h+=(rk-.7)*14}
   return h},
 M(x,y,i,h,sl){const s=this.seed,n=fbm(x,y,16,3,s+40),v=n-.5,e=h-this.wl;
   if(e<0)return alb(i,M_SAND,.82,.74,.56,v);
   if(sl>.7)return alb(i,M_ROCK,.36,.33,.3,v);
   if(e<.35)return alb(i,M_WSAND,.62,.54,.4,v);
   if(e<1.9+n*1.2){const k=.95+v*.1;return alb(i,M_SAND,.9*k,.82*k,.64*k,v)}
   if(e<3+n*2)return alb(i,M_GRASS,.24,.38,.12,v);
   alb(i,M_JUNGLE,.07,.21,.06,v)},
 sc:{st:2.2,p:(m,h,sl,wl)=>m===M_JUNGLE?.75:m===M_GRASS?.4:(m===M_SAND&&h>wl+.6&&h<wl+2.5?.06:0),
   mk:(W,r,x,y,h,m)=>{if(m===M_JUNGLE&&r()<.6)gobj(W,'broad',x,y,{pal:'broad',s:.8+r()*.5,z:h});else gobj(W,'palm',x,y,{pal:'palm',s:.75+r()*.5,mir:r()<.5,z:h})}},
 shoreLife(r,cx,cy,n,r0,r1,ey,pPeople){const W=this,WL=W.wl;
   for(let k=0;k<n;k++){const a=r()*TAU,p=shoreRay(W,cx,cy,a,r0,r1,ey);if(!p)continue;const q=r();
     if(q<.3)gobj(W,'hut',p[0]+Math.cos(a)*1.5,p[1]+Math.sin(a)*1.5,{pal:'hut',rot:a});
     else if(q<.75){const u=gobj(W,'umb',p[0]-Math.cos(a)*2,p[1]-Math.sin(a)*2,{pal:r()<.5?'umbR':'umbB'});if(r()<pPeople)gperson(W,r,u.x+.8,u.y+.5,3)}
     else gperson(W,r,p[0],p[1],5)}},
 rocks(r,cx,cy,n,r0,ey,smax){const W=this;for(let k=0;k<n;k++){const a=r()*TAU;let rr=r0;while(rr<r0+60&&hP(W,cx+Math.cos(a)*rr,cy+Math.sin(a)*rr/ey)>W.wl+.2)rr+=.5;
   const d=rr+r()*2-.5;gobj(W,'rock',cx+Math.cos(a)*d,cy+Math.sin(a)*d/ey,{pal:'rock',s:.5+r()*smax})}},
 central(r){const W=this,WL=W.wl;W.shoreLife(r,256,256,26,60,120,1,1);
   for(const [hx,hy] of [[149,274],[141,281],[134,289]])gobj(W,'hut',hx,hy,{pal:'hut',z:WL-.45,rot:2.6});   // overwater huts on stilts left of the sunset
   gobj(W,'palm',171.8,255.4,{pal:'palm',s:1.15,mir:false});gobj(W,'palm',170.6,266.3,{pal:'palm',s:1.05,mir:true});
   for(let k=0;k<4;k++)gperson(W,r,180+(r()-.5)*8,276+(r()-.5)*10,5);
   for(let k=0;k<5;k++)gboat(W,'sail',256,256,k%2?'sailR':'sail',{cx:256,cy:256,R:120+k*9,w:(k%2?-1:1)*(.006+r()*.004),ph:k<2?Math.PI+(k?.18:-.12):r()*TAU,own:[256,256]});
   for(let k=0;k<6;k++){const a=r()*TAU;gboat(W,'boat',256+Math.cos(a)*104,256+Math.sin(a)*104,r()<.5?'boat':'boatB',{rot:r()*TAU})}
   W.rocks(r,256,256,22,76,1,.9)},
 fobj(f,r){const W=this,R0=70*f.k;W.shoreLife(r,f.x,f.y,4+(r()*8|0),R0*.5,R0*1.9,f.e,.8);
   if(r()<.6)gboat(W,'sail',f.x,f.y,r()<.5?'sailR':'sail',{cx:f.x,cy:f.y,R:R0*1.5+18,w:(r()<.5?-1:1)*(.008+r()*.006),ph:r()*TAU,own:[f.x,f.y]});
   for(let k=0;k<1+(r()*3|0);k++){const a=r()*TAU;gboat(W,'boat',f.x+Math.cos(a)*(R0*1.45+8),f.y+Math.sin(a)*(R0*1.45+8)/f.e,r()<.5?'boat':'boatB',{rot:r()*TAU})}
   W.rocks(r,f.x,f.y,3+(r()*6|0),R0*.8,f.e,.7)}};
for(const k in GW)GW[k].key=k;

/* ---------- one chunk ---------- */
let CA=null;   // the chunk being painted
function alb(i,m,r,g,b,v){const C=CA;if(m===M_FOREST){const s0=C.W.start,dx=C.x0+(i&63)-s0[0],dy=C.y0+(i>>6)-s0[1];if(dx*dx+dy*dy<196){m=M_GRASS;r=r*1.6+.1;g=g*1.6+.12;b=b*1.4+.05}}
  C.MT[i]=m;const a=i*6;C.AN[a]=r;C.AN[a+1]=g;C.AN[a+2]=b;const q=(v+.5)*255;C.VR[i]=q<0?0:q>255?255:q|0}
/* a wide window of point heights every 2 units (2048 x 2048 world units) for shadows and sky light, filled one chunk at a time */
const H2N=1024,H2M=1023;let H2=null,H2K=null,H2X=null,H2W=null;
function h2Reset(W){if(!H2){H2=new Float32Array(H2N*H2N);H2K=new Int32Array(32*32*2);H2X=new Float32Array(32*32)}H2K.fill(0x7fffffff);H2W=W}
function h2Put(cx,cy,get){const sl=((cy&31)<<5)|(cx&31),W=H2W;let mx=-1e9;
  for(let j=0;j<32;j++){const row=((cy*32+j)&H2M)*H2N;for(let i=0;i<32;i++){let h=get(i,j);if(h<W.wl)h=W.wl;H2[row+((cx*32+i)&H2M)]=h;if(h>mx)mx=h}}
  H2K[sl*2]=cx;H2K[sl*2+1]=cy;H2X[sl]=mx}
function h2Ensure(cx,cy){const sl=((cy&31)<<5)|(cx&31);if(H2K[sl*2]===cx&&H2K[sl*2+1]===cy)return H2X[sl];
  const W=H2W,x0=cx*64,y0=cy*64,F=featuresIn(W,x0,y0,x0+64,y0+64);h2Put(cx,cy,(i,j)=>W.H(x0+i*2,y0+j*2,F));return H2X[sl]}
function h2At(x,y){x*=.5;y*=.5;const ix=Math.floor(x),iy=Math.floor(y),ax=x-ix,ay=y-iy,x0=ix&H2M,y0=iy&H2M,x1=(x0+1)&H2M,y1=(y0+1)&H2M;
  const a=H2[y0*H2N+x0],b=H2[y0*H2N+x1],c=H2[y1*H2N+x0],d=H2[y1*H2N+x1];return a+(b-a)*ax+(c-a)*ay+(a-b-c+d)*ax*ay}
/* soft cast shadows for one chunk (32 x 32 light texels): march toward the light; the closest miss gives the soft edge */
function shadowChunk(cx,cy,az,el,out){const W=H2W,sx=Math.cos(az),sy=Math.sin(az),te=Math.tan(Math.max(.05,el)),x0=cx*64,y0=cy*64;
  let mn=1e9;for(let j=0;j<32;j++)for(let i=0;i<32;i++){const h=H2[((cy*32+j)&H2M)*H2N+((cx*32+i)&H2M)];if(h<mn)mn=h}
  const reach=Math.min(420,Math.max(8,(W.hmax-mn)/te));
  const xa=Math.floor((x0+Math.min(0,sx*reach))/64),xb=Math.floor((x0+64+Math.max(0,sx*reach))/64),ya=Math.floor((y0+Math.min(0,sy*reach))/64),yb=Math.floor((y0+64+Math.max(0,sy*reach))/64);
  let top=-1e9;for(let b=ya;b<=yb;b++)for(let a=xa;a<=xb;a++){const m=h2Ensure(a,b);if(m>top)top=m}
  for(let j=0;j<32;j++)for(let i=0;i<32;i++){const x=x0+i*2,y=y0+j*2,h0=H2[((cy*32+j)&H2M)*H2N+((cx*32+i)&H2M)]+.3;let vis=1,d=2.2;
    while(d<reach){const rz=h0+d*te;if(rz>top)break;const hx=h2At(x+sx*d,y+sy*d),k=(rz-hx)/(.35+d*.045);if(k<vis){vis=k;if(vis<=0){vis=0;break}}d+=d<16?1.2:d*.08}
    out[j*32+i]=vis*vis*(3-2*vis)}}
/* sky light and ambient occlusion: hollows see less sky than ridges */
const SKP=72,SKA=new Float32Array(SKP*SKP),SKB1=new Float32Array(SKP*SKP),SKB2=new Float32Array(SKP*SKP),SKT=new Float32Array(SKP*SKP);
function boxBlur(src,dst,r){const n=SKP,k=1/(2*r+1),T=SKT;
  for(let y=0;y<n;y++){let s=0;for(let x=-r;x<=r;x++)s+=src[y*n+clamp(x,0,n-1)];for(let x=0;x<n;x++){T[y*n+x]=s*k;s+=src[y*n+Math.min(n-1,x+r+1)]-src[y*n+Math.max(0,x-r)]}}
  for(let x=0;x<n;x++){let s=0;for(let y=-r;y<=r;y++)s+=T[clamp(y,0,n-1)*n+x];for(let y=0;y<n;y++){dst[y*n+x]=s*k;s+=T[Math.min(n-1,y+r+1)*n+x]-T[Math.max(0,y-r)*n+x]}}}
function skyChunk(cx,cy,out){for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++)h2Ensure(cx+a,cy+b);
  const ox=cx*32-20,oy=cy*32-20,A=SKA;for(let j=0;j<SKP;j++)for(let i=0;i<SKP;i++)A[j*SKP+i]=H2[((oy+j)&H2M)*H2N+((ox+i)&H2M)];
  boxBlur(A,SKB1,3);boxBlur(SKB1,SKB1,3);boxBlur(A,SKB2,10);boxBlur(SKB2,SKB2,10);
  for(let j=0;j<32;j++)for(let i=0;i<32;i++){const q=(j+20)*SKP+i+20,h=A[q],d1=Math.max(0,SKB1[q]-h),d2=Math.max(0,SKB2[q]-h),gx=(A[q-1]-A[q+1])*.25,gy=(A[q-SKP]-A[q+SKP])*.25,nz=1/Math.sqrt(1+gx*gx+gy*gy),up=Math.max(0,h-SKB1[q]);
    out[j*32+i]=clamp(1-d1*.075-d2*.022+up*.02,.32,1.08)*(.6+.4*nz)}}
/* the things of the start area and of each feature are made once (each from its own seed) and kept by the chunk they stand in */
const OMEMO=new Map();
function memoObjs(key,make){let L=OMEMO.get(key);if(L)return L;if(OMEMO.size>800)OMEMO.clear();const sv=GOUT;GOUT=[];make();L=GOUT;GOUT=sv;OMEMO.set(key,L);return L}
const centralObjs=W=>memoObjs(W.key+'/c',()=>W.central(mkR(W.seed+55)));
const featObjs=(W,f)=>memoObjs(W.key+'/f'+f.id,()=>W.fobj(f,mkR(pseed(W.seed+33,f.id,7))));
function featuresNear(W,xa,ya,xb,yb){const out=[],fc=W.fc;
  for(let iy=Math.floor(ya/fc);iy<=Math.floor(yb/fc);iy++)for(let ix=Math.floor(xa/fc);ix<=Math.floor(xb/fc);ix++){const f=featCell(W,ix,iy);if(f&&f.x>=xa&&f.x<=xb&&f.y>=ya&&f.y<=yb)out.push(f)}return out}
const ownsAt=(o,cx,cy)=>{const ox=o.own?o.own[0]:o.x,oy=o.own?o.own[1]:o.y;return Math.floor(ox/CS)===cx&&Math.floor(oy/CS)===cy};
function chunkObjects(W,cx,cy,H,AN,MT){const x0=cx*CS,y0=cy*CS,out=[],sv=GOUT;GOUT=out;
  if(W.sc){const r=mkR(pseed(W.seed+7,cx,cy)),n=Math.round(64/W.sc.st),st=64/n,s0=W.start;   // vegetation on a jittered grid
    for(let gy=0;gy<n;gy++)for(let gx=0;gx<n;gx++){const lx=(gx+r())*st,ly=(gy+r())*st,i=(ly|0)*64+(lx|0),nz=AN[i*6+5],sl=Math.sqrt(Math.max(0,1-nz*nz))/nz,m=MT[i],p=W.sc.p(m,H[i],sl,W.wl),q=r();
      if(p>0&&q<p){const x=x0+lx,y=y0+ly,dx=x-s0[0],dy=y-s0[1];if(dx*dx+dy*dy>100)W.sc.mk(W,r,x,y,H[i],m)}}}
  GOUT=sv;
  for(const o of centralObjs(W))if(ownsAt(o,cx,cy))out.push(Object.assign({},o));
  for(const f of featuresNear(W,x0-W.fo,y0-W.fo,x0+CS+W.fo,y0+CS+W.fo))for(const o of featObjs(W,f))if(ownsAt(o,cx,cy))out.push(Object.assign({},o));
  return out}
/* everything the page needs for one chunk, packed into two transferable arrays:
   floats: heights 4096, albedo+normal 6x4096, half-res heights, sky light, sun shadow, moon shadow (32x32 each), tile maxima 8x8 */
const CF={H:0,AN:4096,H1:28672,SKY:29696,SUN:30720,MOON:31744,TMX:32768,N:32832};
const HP=new Float32Array(66*66);
function buildChunk(W,cx,cy,az,el){
  if(H2W!==W)h2Reset(W);
  const x0=cx*CS,y0=cy*CS,F=featuresIn(W,x0-2,y0-2,x0+66,y0+66),FL=new Float32Array(CF.N),BY=new Uint8Array(8192);
  for(let j=0;j<66;j++)for(let i=0;i<66;i++)HP[j*66+i]=W.H(x0+i-1,y0+j-1,F);
  const H=FL.subarray(0,4096),AN=FL.subarray(CF.AN,CF.H1),H1=FL.subarray(CF.H1,CF.SKY),TMX=FL.subarray(CF.TMX,CF.N),MT=BY.subarray(0,4096),VR=BY.subarray(4096);
  let mx=W.wl;
  for(let j=0;j<64;j++)for(let i=0;i<64;i++){const p=(j+1)*66+i+1,q=j*64+i,h=HP[p];H[q]=h;if(h>mx)mx=h;
    const nx=(HP[p-1]-HP[p+1])*.5,ny=(HP[p-66]-HP[p+66])*.5,l=1/Math.sqrt(nx*nx+ny*ny+1);AN[q*6+3]=nx*l;AN[q*6+4]=ny*l;AN[q*6+5]=l}
  CA={x0,y0,AN,MT,VR,W};
  for(let j=0;j<64;j++)for(let i=0;i<64;i++){const q=j*64+i,nz=AN[q*6+5];W.M(x0+i,y0+j,q,H[q],Math.sqrt(Math.max(0,1-nz*nz))/nz,F)}
  for(let j=0;j<32;j++)for(let i=0;i<32;i++){const x=2*i+1,y=2*j+1;let s=0;   // half resolution, tent filtered
    for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++)s+=HP[(y+b)*66+x+a]*(a?1:2)*(b?1:2);H1[j*32+i]=s/16}
  for(let ty=0;ty<8;ty++)for(let tx=0;tx<8;tx++){let m=W.wl;for(let y=ty*8;y<=ty*8+8;y++)for(let x=tx*8;x<=tx*8+8;x++){const h=HP[(y+1)*66+x+1];if(h>m)m=h}TMX[ty*8+tx]=m+.05}
  h2Put(cx,cy,(i,j)=>HP[(2*j+1)*66+2*i+1]);
  skyChunk(cx,cy,FL.subarray(CF.SKY,CF.SUN));shadowChunk(cx,cy,az,el,FL.subarray(CF.SUN,CF.MOON));shadowChunk(cx,cy,1.1,.32,FL.subarray(CF.MOON,CF.TMX));
  return{FL,BY,objs:chunkObjects(W,cx,cy,H,AN,MT),maxH:mx}}
function sunChunk(W,cx,cy,az,el){if(H2W!==W)h2Reset(W);const S=new Float32Array(1024);shadowChunk(cx,cy,az,el,S);return S}
/* cats: twelve per world, hidden on land within catR of the start, often next to something */
function genCats(W,catR){const r=mkR(W.seed+77),s0=W.start,near=centralObjs(W).filter(o=>!o.mv),out=[];
  for(let tries=0;out.length<12&&tries<4000;tries++){const relax=tries>2000;let x,y;
    if(near.length&&r()<.55){const o=near[r()*near.length|0],a=r()*TAU,rr=(OBJW[o.t]||2)*(o.s||1)*.5+.4+r()*.8;x=o.x+Math.cos(a)*rr;y=o.y+Math.sin(a)*rr}
    else{const a=r()*TAU,d=14+r()*(catR-14);x=s0[0]+Math.cos(a)*d;y=s0[1]+Math.sin(a)*d}
    const dx=x-s0[0],dy=y-s0[1],dd=dx*dx+dy*dy,R=catR*(relax?1.5:1),sp=relax?10:18;if(dd<196||dd>R*R)continue;
    const h=hP(W,x,y);if(h<W.wl+.25||slopeP(W,x,y)>.9)continue;
    if(out.some(c=>(c.x-x)**2+(c.y-y)**2<sp*sp))continue;out.push({x,y,z:h})}
  return out}

/* ---------- running as a generation worker ---------- */
if(IN_WORKER){
  // every job is answered: with its chunk, or with a 'fail' so the page can try again (m.boom: a test of that path)
  onmessage=e=>{const m=e.data,W=Object.prototype.hasOwnProperty.call(GW,m.wk)?GW[m.wk]:null;
    try{if(!W||m.boom)throw new Error('bad job');
      if(m.type==='chunk'){const c=buildChunk(W,m.cx,m.cy,m.az,m.el);postMessage({type:'chunk',jid:m.jid,ep:m.ep,wk:m.wk,cx:m.cx,cy:m.cy,v:m.v,FL:c.FL,BY:c.BY,objs:c.objs,maxH:c.maxH},[c.FL.buffer,c.BY.buffer])}
      else if(m.type==='sun'){const S=sunChunk(W,m.cx,m.cy,m.az,m.el);postMessage({type:'sun',jid:m.jid,ep:m.ep,wk:m.wk,cx:m.cx,cy:m.cy,v:m.v,S},[S.buffer])}}
    catch(err){postMessage({type:'fail',kind:m.type,jid:m.jid,ep:m.ep,wk:m.wk,cx:m.cx,cy:m.cy,v:m.v,err:String(err&&err.message||err)})}}}
