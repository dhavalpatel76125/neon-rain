/* Neon Rain - the frame: light for this moment, draw the world, add fireworks, weather and voices, then turn colours into letters */
function render(){
  if(glLost)return;   // the GPU dropped the context (phone tab switch): wait for it to come back
  if(TERR&&(!TS.ready||TS.hold))return;   // the land is still being made (a new world, a long jump): keep the last picture a moment
  const ya=yaw+(cine.on?Math.sin(time*.37)*.05:0);
  fx=Math.cos(ya);fy=Math.sin(ya);rx=-fy;ry=fx;hor=rows/2+pitch*rows+Math.sin(bob)*rows*.006;
  K.fill(0);CH.fill(-1);Z.fill(1e9);LT.fill(0);
  // light for this moment: rain or snow turns a sunny sky into soft grey overcast
  const oc=WT.oc*(TERR&&WORLD.ocK!==undefined?WORLD.ocK:1),ocD=oc*P.day*.65;OC=oc;
  SI=P.si*(1-.75*oc);SX=Math.cos(P.az);SY=Math.sin(P.az);CEL=Math.cos(P.el);SEL=Math.sin(P.el);TEL=Math.tan(P.el);NT=P.night;HK=.25+.75*NT;
  for(let c=0;c<3;c++){SKYH[c]=P.H[c]+(GRH[c]-P.H[c])*ocD;SKYT[c]=P.T[c]+(GRT[c]-P.T[c])*ocD;FOG[c]=P.fog[c]+(GRF[c]-P.fog[c])*ocD}
  if(TERR){// out in the wild the night sky is deep blue, not the purple glow of city lights; a faint glow stays on the horizon so ridges read
    const nh=WORLD.nightH||NIGHTH,nk=NT*NT*.85;for(let c=0;c<3;c++){SKYH[c]+=(nh[c]-SKYH[c])*nk;FOG[c]+=(nh[c]*.5-FOG[c])*nk}
    // northern lights only in a real night sky (not at sunset or dawn)
    AUR=WORLD.aurora?clamp((NT-.72)/.23,0,1)*(WT.clear?1:WT.snow?.35:.2):0;if(AUR>.01)auroraPrep();
    skyPrep(0);if(RAINB>0)rainbowPrep();cloudPrep();renderTerrain()}
  else{AUR=0;skyPrep(CITY.skyline||0);if(RAINB>0)rainbowPrep();cloudPrep();renderCity()}
  // fireworks and sparkles
  for(const p of FW){let dx=p.x-px,dy=p.y-py;dx-=WS*Math.round(dx/WS);dy-=WS*Math.round(dy/WS);const dep=dx*fx+dy*fy;if(dep<.3)continue;
    const c=Math.floor(cols/2+(dx*rx+dy*ry)/dep*fC),r=Math.floor(hor+(CZ-p.z)/dep*fR);if(c<0||c>=cols||r<0||r>=rows)continue;
    const i=r*cols+c;if(Z[i]<=dep||K[i]===6)continue;const k=p.l/p.m,b=.4+1.4*k;CR[i]+=p.col[0]*b;CG[i]+=p.col[1]*b;CB[i]+=p.col[2]*b;CH[i]=k>.6?42:k>.3?43:46}
  if(TERR){waterPass();horizonBlend();hazePass()}
  godRays();
  // rain, snow or petals on the lens
  const fl0=WT.snow||WT.petals,rch=fl0?0:47,mtx=THEMES[TI].matrix,sR=WT.petals?1:WT.snow?.8:.5,sG=WT.petals?.52:WT.snow?.85:.6,sB=WT.petals?.66:WT.snow?.95:.85;
  for(let q=0;q<drops.length;q++){const d=drops[q];for(let k=0;k<d.l;k++){const r=Math.floor(d.y)-k;if(r<0||r>=rows)continue;const c=Math.floor(d.x+k*.35);if(c<0||c>=cols)continue;
    const i=r*cols+c,lt=LT[i]*9,s=d.b*(1-k/(d.l+1))*(1+lt),L0=Math.max(CR[i],CG[i],CB[i]);CR[i]=CR[i]*.6+sR*s+lt*.06;CG[i]=CG[i]*.6+sG*s+lt*.04;CB[i]=CB[i]*.6+sB*s;
    if(s>L0*.5)CH[i]=mtx?MCH[(hsh(q,r)*10)|0]:rch||(WT.petals?PETG[q&3]:(d.n>.6?42:46))}}
  // the two nearest people say something (sometimes a hint about a cat)
  let t1=null,t2=null,d1=4.5,d2=4.5;
  for(const p of PEDS){let dx=p.x-px,dy=p.y-py;dx-=WS*Math.round(dx/WS);dy-=WS*Math.round(dy/WS);
    const dep=dx*fx+dy*fy;if(dep<.6||dep>4.5||Math.abs((dx*rx+dy*ry)/dep)>tanH*.85)continue;if(dep<d1){d2=d1;t2=t1;d1=dep;t1=p}else if(dep<d2){d2=dep;t2=p}}
  for(const p of[t1,t2])if(p)say(p);
  // colour + glyph per cell in one pass (theme, outlines, letter, packed RGBA), then the GPU draws the letters.
  // Blank sky cells (and far land dissolved into the haze) carry a flag (bit 7 of the letter index): the shader shows their
  // background brighter by day, so skies read as light, not as a dull dark wash
  const gOn=glowOn();if(gOn!==glowWas){glowWas=gOn;document.body.classList.toggle('noglow',!gOn)}
  const fl=1+flash*.6,TH=THEMES[TI],tn=TH.tint,mt=Math.floor(time*3),DA=RL*.06,TB=P.tb,ti=TI,isM=!!TH.matrix,noir=!!TH.noir,duo=TH.duo,pal=TH.pal;
  gl.uniform1f(uB,TH.bg||P.bg);gl.uniform1f(uE,(ti?.3:.55)*P.day);const go=TH.bg?.3:P.glow;if(Math.abs(go-glowOp)>.02){glowOp=go;gcv.style.opacity=go}
  const zf=TERR?HZD:1e9,gw=GW2,GAc=GA,GD=GD32;if(gOn)GAc.fill(0);
  for(let y=0;y<rows;y++){const edgeY=y>0&&y<rows-1;
    for(let x=0;x<cols;x++){const i=y*cols+x,l=LT[i];let r=CR[i]*fl+l,g=CG[i]*fl+l*.75,b=CB[i]*fl+l*.45;
      if(ti){const q=Math.max(r,g,b)*.75+(r+g+b)*.0833;
        if(tn){r=tn[0]*q;g=tn[1]*q;b=tn[2]*q}
        else if(noir){if(r>g*1.7&&r>b*1.7&&r>.2){r*=1.15;g*=.15;b*=.15}else{const m=Math.min(1.3,q*1.25);r=g=b=m}}
        else if(duo){const t=clamp(q*1.25,0,1),A=duo[0],B=duo[1],s=.3+.9*t;r=(A[0]+(B[0]-A[0])*t)*s;g=(A[1]+(B[1]-A[1])*t)*s;b=(A[2]+(B[2]-A[2])*t)*s}
        else if(pal){const p=pal,n=p.length-1;let t=clamp(q*1.15,0,1)*n;if(TH.steps)t=Math.min(n,Math.round(t));const k=Math.min(n-1,Math.floor(t)),f=t-k;
          r=p[k][0]+(p[k+1][0]-p[k][0])*f;g=p[k][1]+(p[k+1][1]-p[k][1])*f;b=p[k][2]+(p[k+1][2]-p[k][2])*f}}
      let c=CH[i];const kk=K[i];
      // building silhouettes: outline where a wall meets something much farther away, with a soft rim of sky glow
      if(kk===1&&edgeY&&x>0&&x<cols-1&&!isM){const z=Z[i]*1.6+1.5,h=Z[i-1]>z||Z[i+1]>z,v=Z[i-cols]>z;
        if(h||v){c=h&&v?(Z[i+1]>z?92:47):h?124:45;const sk=K[i-cols]===4||K[i-1]===4||K[i+1]===4;
          r=r*1.35+(sk?.08:.03);g=g*1.35+(sk?.04:.03);b=b*1.35+(sk?.12:.04)}}
      if(r<0)r=0;if(g<0)g=0;if(b<0)b=0;
      const L=r>g?(r>b?r:b):(g>b?g:b);
      if(c<0){if(L<.03)c=32;else if(isM)c=MCH[(hsh(i,mt+((hsh(i,5)*7)|0))*MCH.length)|0];else c=RC[clamp((Math.sqrt(L)*(RL-1)+DITH[Math.imul(i,2654435761)>>>24]*DA)|0,1,RL-1)]}
      const k=L>0?Math.min(1,TB+L*.95)/L:0;let o0=r*k,o1=g*k,o2=b*k;
      if(L>1){const w=Math.min(.8,(L-1)*.45);o0+=(1-o0)*w;o1+=(1-o1)*w;o2+=(1-o2)*w}
      const hiB=c===32&&(kk===4||(kk>=6&&Z[i]>zf))?128:0;
      D32[i]=((o0*255+.5)|0)|(((o1*255+.5)|0)<<8)|(((o2*255+.5)|0)<<16)|((c-32+hiB)<<24);
      if(gOn){const gk=(L<1?L:1)*200,q=(x>>1)*3,gr=r*gk,gg=g*gk,gb=b*gk;GAc[q]+=gr<255?gr:255;GAc[q+1]+=gg<255?gg:255;GAc[q+2]+=gb<255?gb:255}}
    if(gOn&&((y&1)||y===rows-1)){const ro=(y>>1)*gw,sc=(y&1)?.25:.5;
      for(let q=0;q<gw;q++){const a=q*3,s2=(q*2+1<cols?sc:sc*2);GD[ro+q]=((GAc[a]*s2)|0)|(((GAc[a+1]*s2)|0)<<8)|(((GAc[a+2]*s2)|0)<<16)|0xff000000;GAc[a]=GAc[a+1]=GAc[a+2]=0}}}
  if(gOn)gx2.putImageData(gimg,0,0);
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,dataTex);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,cols,rows,gl.RGBA,gl.UNSIGNED_BYTE,DU);
  gl.drawArrays(gl.TRIANGLES,0,3);
}
const PETG=[42,39,44,96],NIGHTH=[.07,.1,.2];
/* the soft bloom layer is a big blurred canvas: phones and the Low preset skip it */
let glowWas=true;const glowOn=()=>!isTouch&&qi>0;

/* ---------- simulation ---------- */
function update(dt,dtr){
  time+=dt;
  if(TM===4)DAYT=(DAYT+dt/DAYLEN)%1;
  {const T=TM===4?autoTarget(DAYT):TIMES[TM],kk=1-Math.exp(-dtr*1.3);for(const q of['si','amb','el','day','night','bg','glow','tb'])P[q]+=(T[q]-P[q])*kk;P.az+=wrapA(T.az-P.az)*kk;
    for(const q of['H','T','fog','sun','cl'])for(let c=0;c<3;c++)P[q][c]+=(T[q][c]-P[q][c])*kk}
  autoShadows();if(RAINB>0)RAINB=Math.max(0,RAINB-dt);
  if(TERR){tsUpdate();}
  if(TERR&&TS.ready&&!TS.hold){
    if(cine.on)cineTerrain(dt);
    else{const f=(keys.w||keys.arrowup?1:0)-(keys.s||keys.arrowdown?1:0)-joy.y,s=(keys.d?1:0)-(keys.a?1:0)+joy.x;
      yaw+=((keys.arrowright||keys.e?1:0)-(keys.arrowleft||keys.q?1:0))*dt*1.9;
      const sp=1.6*(keys.shift?2.1:1)*(state.drone?4:1)*dt,cf=Math.cos(yaw),sf=Math.sin(yaw);
      if(f||s){tryMoveT(px+(cf*f-sf*s)*sp,py+(sf*f+cf*s)*sp);if(!state.drone)bob+=dt*(keys.shift?12:8)}
      terrainEye(dt)}
    updateTerrain(dt);updateFlocks(dt);
  }else if(!TERR){
    const tE=state.drone?8.5:.45;EYE+=(tE-EYE)*Math.min(1,dt*1.4);if(Math.abs(tE-EYE)<.002)EYE=tE;MAXD=46+(EYE-.45)*2.4;
    if(cine.on)cineCity(dt);
    else{
      const f=(keys.w||keys.arrowup?1:0)-(keys.s||keys.arrowdown?1:0)-joy.y,s=(keys.d?1:0)-(keys.a?1:0)+joy.x;
      yaw+=((keys.arrowright||keys.e?1:0)-(keys.arrowleft||keys.q?1:0))*dt*1.9;
      const sp=1.6*(keys.shift?2.1:1)*(state.drone?2.5:1)*dt,cf=Math.cos(yaw),sf=Math.sin(yaw);
      if(f||s){tryMove(px+(cf*f-sf*s)*sp,py+(sf*f+cf*s)*sp);if(!state.drone)bob+=dt*(keys.shift?12:8)}
    }
    updateCity(dt);CZ=EYE;
  }
  if(started&&found<cats.length)playT+=dt;
  const low=TERR?CZ-groundAt(px,py)<1.2:EYE<1;
  for(const ct of cats){if(ct.found)continue;let dx=ct.x-px,dy=ct.y-py;dx-=WS*Math.round(dx/WS);dy-=WS*Math.round(dy/WS);const dd=Math.hypot(dx,dy);
    if(started&&!cine.on&&low&&dd<.6){ct.found=true;found++;meow(.35);burst(ct.x,ct.y,(ct.z||0)+.25,30,1.3,[.5,1,.6],1.1);
      if(found===cats.length){celeb=30;fwT=0;const nb=!best||playT<best;if(nb){best=playT;try{localStorage.setItem(WIX===0?'neonrain-best':'neonrain-best-'+WORLD.key,String(best))}catch(e){}}
        toast(`You found all ${cats.length} cats in ${fmtT(playT)}!${nb?' New best time.':''}`)}
      else toast(`Cat found! ${found} of ${cats.length}`);continue}
    if(dd<7){ct.mt-=dt;if(ct.mt<=0){ct.mt=4+Math.random()*5;if(started)meow(.22*(1-dd/7)+.01)}}}
  hudT-=dt;if(hudT<=0){hudT=.15;drawHud()}
  if(fwOn||celeb>0){celeb-=dt;fwT-=dt;if(fwT<=0){fwT=.5+Math.random()*1.1;skyBurst()}}
  for(let i=FW.length-1;i>=0;i--){const p=FW[i];p.l-=dt;if(p.l<=0){FW[i]=FW[FW.length-1];FW.pop();continue}
    const dr=Math.pow(.35,dt);p.vx*=dr;p.vy*=dr;p.vz=p.vz*dr-1.1*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt}
  if(mus&&live()){const t=ac.currentTime;if(mus.next<t)mus.next=t+.05;while(mus.next<t+.35){musicStep(mus.next);mus.next+=.25}}
  if(WT.lt){nextL-=dt;if(nextL<=0){flash=1;nextL=WT.lt[0]+Math.random()*(WT.lt[1]-WT.lt[0]);flick2=time+.14;thunderAt=time+.6+Math.random()*1.8}}
  if(flick2>0&&time>flick2){flash=.85;flick2=-1}flash*=Math.exp(-dt*7);
  if(thunderAt>0&&time>thunderAt){thunder();thunderAt=-1}
  const dyaw=wrapA(yaw-lastYaw);lastYaw=yaw;
  for(const d of drops){d.y+=d.s*dt;d.x+=-WT.wind*d.s*dt-dyaw*fC*(.6+d.n*.6);if(WT.snow)d.x+=Math.sin(time*1.3+d.n*40)*dt*2;
    else if(WT.petals){d.x+=Math.sin(time*1.1+d.n*40)*dt*3.2;d.y+=Math.sin(time*2.3+d.n*17)*dt*.8}
    if(d.y-d.l>rows){d.y=-Math.random()*4;d.x=Math.random()*cols}d.x=((d.x%cols)+cols)%cols}
  if(state.code){codeOff+=dt*30;const h=$('src').scrollHeight||1;$('src').style.transform=`translateY(${-(codeOff%h)}px)`}
}

/* ---------- go ---------- */
let last=performance.now();
let msAvg=0;
/* adaptive quality: if a frame keeps taking more than ~24 ms for about 2 seconds, step down one preset (never below High on its own).
   It stops for good once you pick a quality yourself (X, + or -), and never changes anything while you record a reel */
let adaptQ=true,slowT=0,adaptCool=0;
function adaptQuality(dtr){
  if(!adaptQ||qi<=2||state.reel||document.hidden)return;
  if(dtr>.4){slowT=0;return}   // one long stall (a world being built, a tab switch) is not a slow frame rate
  if(adaptCool>0){adaptCool-=dtr;return}
  if(msAvg>24){slowT+=dtr;if(slowT>2){qi--;slowT=0;adaptCool=3;resize();setLbl('x','HD: '+QN[qi]);toast('Lowered quality for smooth play — press X to change')}}
  else slowT=Math.max(0,slowT-dtr)}
function frame(now){const dtr=Math.min(5,Math.max(0,(now-last)/1000)),dt=Math.min(.05,dtr);last=now;const t0=performance.now();update(dt,dtr);render();
  msAvg+=(performance.now()-t0-msAvg)*.1;window.__frameMs=msAvg;adaptQuality(dtr);requestAnimationFrame(frame)}
if(!gl||!glOK){$('msg').textContent='This browser has WebGL turned off, so the city cannot be drawn.';const g=$('go');if(g)g.style.display='none'}
else{
  initUI();setWorld(0);
  const fontReady=document.fonts&&document.fonts.load?Promise.race([document.fonts.load('800 30px "JetBrains Mono"'),new Promise(r=>setTimeout(r,2500))]):Promise.resolve();
  fontReady.catch(()=>{}).then(()=>{setLbl('x','HD: '+QN[qi]);layout();requestAnimationFrame(frame)});
}
