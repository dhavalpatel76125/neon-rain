/* Neon Rain - light and life: the Auto day cycle, god rays, cloud shadows, a rainbow after the rain, and flocks of birds */

/* ---------- Time: Auto. A whole day in about four minutes: the sun rises in the east, crosses the sky and sets,
   the colours of the sky run through dawn, day and sunset, and lamps, windows and the northern lights fade in at dusk ---------- */
let DAYT=0;const AUTO={nm:'Auto',H:[0,0,0],T:[0,0,0],fog:[0,0,0],sun:[0,0,0],cl:[0,0,0]};
const DAYLEN=240;
function autoTarget(p){const q=p*4,k=Math.floor(q)%4,f=q-Math.floor(q),t=f*f*(3-2*f),A=TIMES[k],B=TIMES[(k+1)%4];
  for(const n of['H','T','fog','sun','cl'])for(let c=0;c<3;c++)AUTO[n][c]=A[n][c]+(B[n][c]-A[n][c])*t;
  for(const n of['si','amb','day','night','bg','glow','tb'])AUTO[n]=A[n]+(B[n]-A[n])*t;
  // sunrise a little before the Dawn colours, sunset a little after Sunset: the sun stands where those two presets put it
  const pr=.212,ps=.776,s=(p-pr)/(ps-pr);let az,el;
  if(s>=0&&s<=1){az=.3+6.2*(p-.25);el=.95*Math.sin(Math.PI*s)}
  else{const n2=((p-ps+1)%1)/(1-(ps-pr)),a0=.3+6.2*(ps-.25),a1=.3+6.2*(pr-.25)+TAU;az=a0+(a1-a0)*n2;el=-.25*Math.sin(Math.PI*n2)}
  AUTO.az=wrapA(az);AUTO.el=Math.max(.02,el);AUTO.si*=sstep(-.02,.1,el);return AUTO}
/* shadows follow the moving sun a step at a time, in the background (terrain: the generation workers; city: a few blocks per frame) */
function autoShadows(){if(TM!==4||P.si<.02)return;
  if(TERR){if(TS.W&&TS.ready&&!TS.relight&&(Math.abs(wrapA(P.az-TS.az))>.035||Math.abs(P.el-TS.el)>.015))tsSun(P.az,P.el)}
  else if(Math.abs(wrapA(P.az-CSH.az))>.05||Math.abs(P.el-CSH.el)>.02||!CSH.key)buildShadows(P.az,P.el)}

/* ---------- cloud shadows: the clouds' own noise, drifting with the wind, darkens the sunlight on the ground ----------
   worked out once per frame on a coarse 64 x 64 grid (8 units apart) around the player, then read with a bilinear lookup */
let CSK=1,CLX0=0,CLY0=0;const CLD=new Float32Array(64*64);
function cloudPrep(){CSK=1;if(P.day<.05||SI<.03)return;
  // a clear sky has only a few small clouds, so only a few light shadows cross the land
  const cov=WT.clear?.68:WT.snow?.5:.46,amt=(WT.clear?.3:.42)*Math.min(1,P.day*1.3),wx=time*(1.8+WT.wind*7),wy=time*.8;
  CLX0=Math.floor(px/8)*8-256;CLY0=Math.floor(py/8)*8-256;
  for(let j=0;j<64;j++)for(let i=0;i<64;i++){const X=CLX0+i*8-wx,Y=CLY0+j*8-wy,n=vn2(X*.0085,Y*.0085)*.68+vn2(X*.023+31,Y*.023)*.32;CLD[j*64+i]=1-amt*sstep(cov,cov+.16,n)}
  CSK=0}
function cloudAt(x,y){const u=(x-CLX0)*.125,v=(y-CLY0)*.125;if(u<0||v<0||u>=63||v>=63)return 1;const i=u|0,j=v|0,a=u-i,b=v-j,q=j*64+i,c0=CLD[q]+(CLD[q+1]-CLD[q])*a,c1=CLD[q+64]+(CLD[q+65]-CLD[q+64])*a;return c0+(c1-c0)*b}

/* ---------- a rainbow: when the rain stops on a sunny day, an arc 42 degrees from the point opposite the sun, fading after ~40 s ---------- */
let RAINB=0,RBR=0,RBG=0,RBB=0,RBS=0,RBK=0,RBC=null;
function rainbowPrep(){if(!RBC||RBC.length!==cols)RBC=new Float32Array(cols);
  const se=Math.min(P.el,.42),cs=Math.cos(se),aaz=P.az+Math.PI;RBS=Math.sin(se);   // a high noon sun would hide the bow below the horizon: keep it in view
  for(let x=0;x<cols;x++)RBC[x]=Math.cos(SKANG[x]-aaz)*cs;
  RBK=sstep(0,4,40-RAINB)*sstep(0,10,RAINB)*Math.min(1,SI*1.6)*(1-OC*.8)}
function rainbow(x,el){if(RBK<.01)return false;const q=1/Math.sqrt(1+el*el),ct=q*RBC[x]-el*q*RBS;if(ct>.83||ct<.6)return false;
  const th=Math.acos(ct);let k,t;
  if(th>.69&&th<.745){t=(th-.69)/.055;k=Math.sin(t*Math.PI)}           // the main bow, violet inside, red outside
  else if(th>.875&&th<.92){t=1-(th-.875)/.045;k=Math.sin(t*Math.PI)*.33}  // the faint second bow, colours reversed
  else if(th<.69){const g=.05*RBK*(th-.59)/.1;if(g<=0)return false;RBR=RBG=RBB=g;return true}   // the sky is a little brighter inside the bow
  else return false;
  k*=RBK*.5*Math.min(1,.4+el*6);
  RBR=(sstep(.5,.9,t)+.45*(1-sstep(0,.18,t)))*k;RBG=sstep(.18,.45,t)*(1-sstep(.68,.95,t))*k;RBB=(1-sstep(.28,.58,t))*k;return true}

/* ---------- god rays: light shafts from a low sun (and faintly from the moon) through the gaps between mountains and buildings.
   Screen space, on a half-resolution grid: open sky near the light is the source, and every cell looks back toward the light
   and sums how much of that open sky lies on the way. Cells too far away to reach the source are skipped, and each march
   starts where it enters the source, so the shafts can be strong and still cheap ---------- */
let GRM=null,GRL=null,GRR=null;const GRW=new Float32Array(16),GRP={k:2.4,r2:.13,sky:.6,gnd:.4,reach:.8};   // strength, source size, light on open sky / on things
function godRays(){
  let az,el,str,cr,cg,cb;const sunK=SI*(1-sstep(.3,.75,P.el))*(1-OC*.85);
  if(sunK>.05){az=P.az;el=P.el;str=sunK;cr=P.sun[0];cg=P.sun[1]*.82;cb=P.sun[2]*.55}
  else if(WT.clear&&NT>.8&&!TERR){return}
  else if(WT.clear&&NT>.8){az=1.1;el=.32;str=.3*NT;cr=.55;cg=.62;cb=.8}else return;
  const da=wrapA(az-yaw);if(Math.abs(da)>1.2)return;
  const sx=cols/2+Math.tan(da)*fC,sy=hor-Math.tan(el)*fR;if(sx<-cols*.5||sx>cols*1.5||sy>rows*.85)return;
  const hw=(cols+1)>>1,hh=(rows+1)>>1,n=hw*hh,qw=(cols+3)>>2;if(!GRM||GRM.length!==n){GRM=new Float32Array(n);GRL=new Float32Array(qw*hh+2)}
  const NS=10,dec=.94,lx=sx*.5,ly=sy*.5,Rx=hw*Math.sqrt(GRP.r2),R2=1/(Rx*Rx),Ry=Rx/Math.sqrt(3.2);
  for(let s=0;s<NS;s++)GRW[s]=Math.pow(dec,s);
  // the source: open sky around the light; everything solid in front of it casts a shadow into the rays
  const mi0=Math.max(0,Math.floor(lx-Rx)),mi1=Math.min(hw-1,Math.ceil(lx+Rx)),mj0=Math.max(0,Math.floor(ly-Ry)),mj1=Math.min(hh-1,Math.ceil(ly+Ry));
  if(mi0>mi1||mj0>mj1)return;
  GRM.fill(0);let any=0;
  for(let j=mj0;j<=mj1;j++){const r0=2*j,r1=r0+1<rows?r0+1:r0;
    for(let i=mi0;i<=mi1;i++){const q=((i-lx)*(i-lx)+(j-ly)*(j-ly)*3.2)*R2;if(q>=1)continue;const c0=2*i,c1=c0+1<cols?c0+1:c0;
      const m=((K[r0*cols+c0]===4)+(K[r0*cols+c1]===4)+(K[r1*cols+c0]===4)+(K[r1*cols+c1]===4))*.25*(1-q)*(1-q);GRM[j*hw+i]=m;any+=m}}
  if(any<.5)return;   // the light is hidden behind the land
  // the rays, on a grid of 4 x 2 cells (they are soft and long, and read back smoothly): a cell farther than R/.35
  // from the light cannot reach the source (each march covers 65% of the way), and a march starts where it enters the source
  const RE=GRP.reach,ext=1/(1-RE),ri0=Math.max(0,Math.floor((lx-Rx*ext-.5)*.5)),ri1=Math.min(qw-1,Math.ceil((lx+Rx*ext-.5)*.5)),rj0=Math.max(0,Math.floor(ly-Ry*ext)),rj1=Math.min(hh-1,Math.ceil(ly+Ry*ext));
  if(ri0>ri1||rj0>rj1)return;
  const lim=ext*ext,kN=NS/RE;
  for(let j=rj0;j<=rj1;j++){
    for(let i=ri0;i<=ri1;i++){const cx=2*i+.5,ex=cx-lx,ey=j-ly,q=(ex*ex+ey*ey*3.2)*R2;let acc=0;
      if(q<lim){const dx=-ex*RE/NS,dy=-ey*RE/NS;
        let s0=q>1?Math.ceil((1-1/Math.sqrt(q))*kN)-1:0;if(s0<0)s0=0;let x=cx+dx*s0,y=j+dy*s0;
        for(let s=s0;s<NS;s++){x+=dx;y+=dy;const xi=x|0,yi=y|0;if(xi<0||yi<0||xi>=hw||yi>=hh)continue;acc+=GRM[yi*hw+xi]*GRW[s]}}
      GRL[j*qw+i]=acc/NS}}
  // add the light: strongest in the open sky and the haze, softer over the land, and the more air in front of a thing the more
  // of the shafts lie over it, so near ground stays clear. One row of light serves two screen rows
  const k0=str*GRP.k,ks=GRP.sky,kg=GRP.gnd,zR=1/(TERR?90:28),c0=Math.max(0,4*ri0-2),c1=Math.min(cols-1,4*ri1+5);if(!GRR||GRR.length<cols)GRR=new Float32Array(cols);
  for(let j=rj0;j<=rj1;j++){const jb=j*qw;let mx=0;
    for(let c=c0;c<=c1;c++){const u=(c+.5)*.25-.5;let i0=Math.floor(u),f=u-i0;if(i0<ri0){i0=ri0;f=0}else if(i0>=ri1){i0=ri1;f=0}const l=(f>0?GRL[jb+i0]*(1-f)+GRL[jb+i0+1]*f:GRL[jb+i0])*k0;GRR[c]=l;if(l>mx)mx=l}
    if(mx<.004*k0)continue;
    for(let r=2*j;r<=2*j+1&&r<rows;r++){const ro=r*cols;
      for(let c=c0;c<=c1;c++){const l=GRR[c];if(l<.004*k0)continue;const p=ro+c;let k;if(K[p]===4)k=l*ks;else{const zz=Z[p]*zR;k=l*kg*(zz<1?zz:1)}CR[p]+=cr*k;CG[p]+=cg*k;CB[p]+=cb*k}}}}

/* ---------- flocks: a few flocks of birds (gulls at the beach) wheel over the land by day; at night they are gone ---------- */
const FLOCKS=[];let flockW='';
function initFlocks(){FLOCKS.length=0;const gull=WORLD.key==='beach',nf=gull?3:4;
  for(let f=0;f<nf;f++){const a=Math.random()*TAU,r=40+Math.random()*100,cx=px+Math.cos(a)*r,cy=py+Math.sin(a)*r,F={tx:cx,ty:cy,alt:(gull?8:14)+Math.random()*16,b:[],gull,t:0};
    const nb=7+(Math.random()*9|0);for(let k=0;k<nb;k++)F.b.push({x:cx+(Math.random()-.5)*10,y:cy+(Math.random()-.5)*10,z:0,vx:Math.random()-.5,vy:Math.random()-.5,ph:Math.random()*9,pal:gull?PAL.gull:PAL.bird,bm:BIRD_A,mir:false});
    FLOCKS.push(F)}}
function updateFlocks(dt){if(!TERR||!TS.ready)return;if(flockW!==WORLD.key){flockW=WORLD.key;initFlocks()}
  for(const F of FLOCKS){let cx=0,cy=0,vx=0,vy=0;const B=F.b,n=B.length;for(const b of B){cx+=b.x;cy+=b.y;vx+=b.vx;vy+=b.vy}cx/=n;cy/=n;vx/=n;vy/=n;
    F.t-=dt;if(F.t<=0||Math.hypot(F.tx-px,F.ty-py)>170){const a=Math.random()*TAU,r=40+Math.random()*110;F.tx=px+Math.cos(a)*r;F.ty=py+Math.sin(a)*r;F.t=8+Math.random()*10}
    if(Math.hypot(cx-px,cy-py)>300){const a=Math.random()*TAU;for(const b of B){b.x=px+Math.cos(a)*200+(Math.random()-.5)*10;b.y=py+Math.sin(a)*200+(Math.random()-.5)*10}continue}
    const g=Math.max(groundAt(cx,cy),TER.wl),gz=g+F.alt;
    for(const b of B){let ax=(cx-b.x)*.35+(vx-b.vx)*.8+(F.tx-cx)*.02,ay=(cy-b.y)*.35+(vy-b.vy)*.8+(F.ty-cy)*.02;
      for(const o of B){if(o===b)continue;const dx=b.x-o.x,dy=b.y-o.y,q=dx*dx+dy*dy;if(q<1.4&&q>1e-4){ax+=dx/q*1.2;ay+=dy/q*1.2}}
      b.vx+=ax*dt;b.vy+=ay*dt;const sp=Math.hypot(b.vx,b.vy),lim=sp>7?7/sp:sp<3.5?3.5/(sp||1):1;b.vx*=lim;b.vy*=lim;
      if(!b.z)b.z=gz;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=(gz+Math.sin(time*.7+b.ph)*1.5-b.z)*Math.min(1,dt*.8);if(b.z<g+3)b.z=g+3;
      const fl=Math.sin(time*(9+b.ph%3)+b.ph);b.bm=fl>.35?BIRD_A:fl<-.35?BIRD_C:BIRD_B}}}
function drawFlocks(){const vis=P.day*(1-NT)*(WT.dens>.015?0:1);if(vis<.25)return;
  const sk=Math.max(.35,aRk+sRk*.7);OLR=OLG=OLB=sk;
  for(const F of FLOCKS){const w=F.gull?.55:.5;for(const b of F.b){spr=b;if(b.z<-1e3)continue;drawSprite(b.x,b.y,w,b.z,.21,objSample,false)}}}
