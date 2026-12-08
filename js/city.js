/* Neon Rain - city worlds: an endless city made of 12-cell blocks (neon, bazaar, tokyo), facade shading, sun shadows, the city ray caster.
   Every block is generated on its own from a hash of the world seed and its block coordinates, so the city goes on forever
   and a block is always the same when you come back. Only a moving window of 16 x 16 blocks (192 x 192 cells) around the
   player is kept in the cell arrays: world cell X,Y lives at X mod 192, Y mod 192. The view reaches at most 66 units */
const NBW=16,WN=NBW*BS;
const MH=new Float32Array(WN*WN),MB=new Int32Array(WN*WN).fill(-1),reach=new Uint8Array(WN*WN),BLD=[],BFREE=[];
const wi=(x,y)=>{x%=WN;if(x<0)x+=WN;y%=WN;if(y<0)y+=WN;return y*WN+x};
const bmod=v=>v-Math.floor(v/BS)*BS;
const SPLITS=[[3,3,3],[4,-1,4],[5,4],[4,5],[9],[3,-1,5],[2,3,4],[6,3],[3,6]];
const WALLS=[[.17,.18,.26],[.21,.16,.22],[.14,.19,.21],[.22,.2,.18],[.18,.18,.2]];
const WINC=[[1,.78,.45],[.75,.9,1],[1,.5,.85],[.45,1,.85],[1,.62,.3],[.85,.85,1]];
const NEON=[[1,.18,.6],[.2,.9,1],[1,.85,.2],[.62,.38,1],[.25,1,.5],[1,.35,.18]];
const WARM=[1,.8,.5],COOL=[.8,.9,1],TV=[.5,.7,1];
const WORDS=['RAMEN','HOTEL','BAR','OPEN','24H','NOODLE','CYBER','LOVE','TAXI','SUSHI','CAFE','CLUB','DATA','ARCADE','CHAI','PIZZA','VIDEO','RADIO','JAZZ','MOTEL','PAWN','LIVE','NIGHT','RAIN','KARAOKE','DINER','BOOKS','REPAIR'];
const CARC=[[.95,.72,.12],[.7,.12,.14],[.75,.76,.8],[.14,.14,.16],[.18,.32,.75],[.12,.55,.5]];
const COATS=[[.38,.32,.3],[.22,.28,.45],[.45,.2,.24],[.25,.38,.32],[.48,.43,.38],[.2,.2,.24]];
const UMBS=[[.9,.22,.55],[.25,.75,.9],[.85,.75,.25],[.75,.75,.82],[.18,.18,.22],[.5,.28,.9]];
const cars=[],peds=[],flyers=[];
/* extras: wires, lanterns, trees, torii, vending machines, cows, temple flags and spires, pagoda eaves, temple bells and oil lamps */
let WIRES=[],LANTS=[],CTREES=[],TORIIS=[],VENDS=[],FLAGS=[],SHIKS=[],EAVES=[],SPIRES=[],BELLS=[],DIYAS=[],DOMES=[],BANYANS=[],CARTS=[];const COWS=[];
const TKW=[[.12,.12,.14],[.14,.13,.15],[.1,.11,.13],[.16,.15,.15]];   // concrete of the Tokyo neon districts
let CITY=null,PEDS=peds,CURB=null;
const laneOff=(ax,dir)=>ax===0?(dir>0?2:1):(dir>0?1:2);   // the cinematic walks the middle of the street, clear of the pavements

/* ---------- one block ---------- */
function addBuilding(x0,y0,w,h){
  const S=CITY,id=CURB.id0+CURB.blds.length*7;
  if(S.style==='neon'){const D=CURB.dist;   // neon districts: taller towers, more signs and crowns
    const big=w*h>=16;let ht=2.2+Math.pow(rnd(),1.6-.5*D)*(big?20:11)*(1+.45*D);if(big&&rnd()<.25+.3*D)ht+=8;
    const b={id,x0,y0,w,h,ht,wall:pick(WALLS),wc:pick(WINC),wc2:pick(WINC),lit:.35+rnd()*.4+.15*D,fh:pick([.3,.36,.42]),wpc:pick([2,3,3,4]),
      st:rnd()<.6?0:rnd()<.5?1:2,shop:rnd()<.75+.2*D,shc:pick(NEON),crown:rnd()<.3+.4*D?pick(NEON):null,ant:ht>9&&rnd()<.4,sg:null,sty:0};
    if(rnd()<.62+.33*D){
      const face=Math.floor(rnd()*4),fw=face<2?h:w,text=pick(WORDS),n=text.length,col=pick(NEON),fl=rnd()<.25,sd=rnd()*100,k=rnd();
      if(k<.45&&ht>3){const p=Math.min(.22,(ht-1)/(6*n+1));
        if(p>.06){const H=(6*n+1)*p,top=Math.min(ht-.2,.8+H+rnd()*Math.max(0,ht-1-H));b.sg={k:'v',face,text,col,fl,sd,u0:.05,u1:.05+5*p/fw,v0:top-H,v1:top}}}
      else if(k<.75){const gw=4*n+1,p=Math.min(.3,fw*.88/gw),u0=.5-gw*p/fw/2;b.sg={k:'r',face,text,col,fl,sd,u0,u1:1-u0,v0:ht+.08,v1:ht+.08+7*p*1.15}}
      else{const gw=4*n+1,p=Math.min(.14,fw*.88/gw),H=7*p*1.1,u0=.5-gw*p/fw/2,v0=rnd()<.6?.64:Math.max(.64,ht*(.4+rnd()*.4)-H);b.sg={k:'h',face,text,col,fl,sd,u0,u1:1-u0,v0,v1:v0+H}}
    }
    if(b.sg){const g=b.sg;g.sc=g.k!=='v'&&rnd()<.4;g.msg=g.text+'  '+pick(WORDS)+'  ';g.ch=g.k==='v'&&rnd()<.45;g.on=1}
    putBuilding(b);return}
  if(S.style==='bazaar'){
    const ht=1.5+Math.pow(rnd(),1.6)*(w*h>=16?4.3:3.3);
    const b={id,x0,y0,w,h,ht,wall:pick(S.walls),wc:pick(S.winc),wc2:pick(S.winc),lit:.3+rnd()*.35,fh:pick([.72,.78,.85]),wpc:pick([1.1,1.3,1.5]),
      st:rnd()<.5?0:1,shop:rnd()<.85,shc:pick(S.shut),rail:pick(S.rails),crown:rnd()<.38?1:null,garl:rnd()<.55,ant:false,sg:null,sty:1};
    if(rnd()<.78){const face=Math.floor(rnd()*4),fw=face<2?h:w,text=pick(S.words),n=text.length,gw=4*n+3,p=Math.min(.12,fw*.84/gw),H=9*p*1.05,u0=.5-gw*p/fw/2,v0=.64;
      const bd=pick(S.boards);b.sg={k:'b',face,text,col:bd[0],tc:bd[1],bc:bd[2],tube:rnd()<.55,u0,u1:1-u0,v0,v1:v0+H,on:1}}
    // a second, smaller painted board on an upper floor
    if(ht>2.3&&hsh(id,41)<.45){const face=Math.floor(hsh(id,42)*4),fw=face<2?h:w,text=S.words[Math.floor(hsh(id,43)*S.words.length)],gw=4*text.length+3,p=Math.min(.075,fw*.6/gw),H=9*p*1.05,
      u0=.5-gw*p/fw/2+(hsh(id,44)-.5)*Math.max(0,.9-gw*p/fw)*.8,v0=.66+b.fh*(1+Math.floor(hsh(id,45)*Math.max(1,(ht-.9-.66)/b.fh-1)))+.3*b.fh,bd=S.boards[Math.floor(hsh(id,46)*S.boards.length)];
      if(v0+H<ht-.25)b.sg2={k:'b',face,text,col:bd[0],tc:bd[1],bc:bd[2],tube:false,u0,u1:u0+gw*p/fw,v0,v1:v0+H,on:1}}
    putBuilding(b);return}
  // tokyo lanes. In a few districts, taller concrete blocks hung with vertical neon and roof signs
  const D=CURB.dist;
  if(D>0&&rnd()<.3+.6*D){const big=w*h>=16,ht=(big?6:4.6)+rnd()*(big?4:2.6);
    const b={id,x0,y0,w,h,ht,wall:pick(TKW),wc:pick(S.winc),wc2:pick(WINC),lit:.45+rnd()*.35,fh:pick([.36,.42]),wpc:pick([2,3,3]),st:rnd()<.5?0:2,shop:true,shc:pick(S.neon),crown:rnd()<.45?pick(S.neon):null,ant:ht>8&&rnd()<.35,sg:null,sty:0};
    const face=Math.floor(rnd()*4),fw=face<2?h:w,text=pick(S.words),n=text.length,col=pick(S.neon),fl=rnd()<.15,sd=rnd()*100;
    if(rnd()<.7){const p=Math.min(.2,(ht-1)/(6*n+1));if(p>.06){const H=(6*n+1)*p,top=Math.min(ht-.2,.8+H+rnd()*Math.max(0,ht-1-H));b.sg={k:'v',face,text,col,fl,sd,u0:.05+rnd()*.3,u1:0,v0:top-H,v1:top};b.sg.u1=b.sg.u0+5*p/fw}}
    else{const gw=4*n+1,p=Math.min(.3,fw*.88/gw),u0=.5-gw*p/fw/2;b.sg={k:'r',face,text,col,fl,sd,u0,u1:1-u0,v0:ht+.08,v1:ht+.08+7*p*1.15}}
    if(b.sg){const g=b.sg;g.sc=false;g.msg=g.text+'  ';g.ch=g.k==='v'&&rnd()<.3;g.on=1;if(g.u1>.97){g.u0-=g.u1-.97;g.u1=.97}}
    putBuilding(b);return}
  const ht=1.6+Math.pow(rnd(),1.3)*(w*h>=16?3.9:2.9);
  const b={id,x0,y0,w,h,ht,wall:pick(S.walls),wc:pick(S.winc),wc2:pick(S.winc),lit:.4+rnd()*.35,fh:pick([.7,.76,.82]),wpc:pick([.9,1.1,1.3]),
    st:rnd()<.5?0:1,shop:rnd()<.8,shc:pick(S.noren),crown:rnd()<.4?pick(S.crowns):null,ant:false,sg:null,sty:2,plaster:rnd()<.3};
  if(rnd()<.92){
    const face=Math.floor(rnd()*4),fw=face<2?h:w,text=pick(S.words),n=text.length,col=pick(S.neon),fl=rnd()<.12,sd=rnd()*100,k=rnd();
    if(k<.66&&ht>2){const p=Math.min(.12,(ht-.9)/(6*n+1));
      if(p>.045){const H=(6*n+1)*p,top=Math.min(ht-.15,.75+H+rnd()*Math.max(0,ht-.9-H));b.sg={k:'v',face,text,col,fl,sd,u0:.06+rnd()*.5,u1:0,v0:top-H,v1:top};b.sg.u1=b.sg.u0+5*p/fw}}
    else if(k<.75){const gw=4*n+1,p=Math.min(.16,fw*.8/gw),u0=.5-gw*p/fw/2;b.sg={k:'r',face,text,col,fl,sd,u0,u1:1-u0,v0:ht+.06,v1:ht+.06+7*p*1.15}}
    else{const gw=4*n+1,p=Math.min(.1,fw*.85/gw),H=7*p*1.1,u0=.5-gw*p/fw/2,v0=.66;b.sg={k:'h',face,text,col,fl,sd,u0,u1:1-u0,v0,v1:v0+H}}
    if(b.sg){const g=b.sg;g.sc=false;g.msg=g.text+'  ';g.ch=g.k==='v'&&rnd()<.25;g.on=1;if(g.u1>.97){g.u0-=g.u1-.97;g.u1=.97}}
  }
  putBuilding(b);
}
function putBuilding(b){const B=CURB,k=B.blds.length;B.blds.push(b);
  for(let y=b.y0;y<b.y0+b.h;y++)for(let x=b.x0;x<b.x0+b.w;x++)B.occ[(y-B.by*BS)*BS+(x-B.bx*BS)]=k}
/* landmark blocks. Temple: a stepped plinth, a pillared hall and a two-step sandstone tower, crowned by a curved ribbed spire
   (shikhara) with its ribbed disc and golden pot, and a saffron flag; bells hang in the doorways and oil lamps line the plinth.
   Pagoda: tiers stepping in, each with a flared eave, and a ringed spire. Shrine: a small hall under one big eave, with a torii */
function addLandmark(lm,bx,by){
  const x0=bx*BS+RD,y0=by*BS+RD,E=CURB.ex,id0=CURB.id0,cx=x0+4.5,cy=y0+4.5;
  const tier=(inset,ht,wall,top,o)=>putBuilding(Object.assign({id:id0+inset,x0:x0+inset,y0:y0+inset,w:9-2*inset,h:9-2*inset,ht,wall,wc:WARM,wc2:WARM,lit:0,fh:.5,wpc:1,st:0,shop:false,shc:WARM,
    crown:1,garl:false,rail:[.5,.2,.03],ant:false,sg:null,sty:3,tier:inset,top},o||{}));
  const part=(id,x,y,w,h,ht,wall,t,top)=>putBuilding({id:id0+id,x0:x,y0:y,w,h,ht,wall,wc:WARM,wc2:WARM,lit:0,fh:.5,wpc:1,st:0,shop:false,shc:WARM,crown:1,garl:false,rail:[.5,.2,.03],ant:false,sg:null,sty:3,tier:t,top});
  const diyaRing=(x,y,w,h,z,n)=>{const m=n>>2;for(let k=0;k<n;k++){const side=k%4,t=(Math.floor(k/4)+.5)/m;let X,Y;
    if(side===0){X=x-.06;Y=y+t*h}else if(side===1){X=x+w+.06;Y=y+t*h}else if(side===2){X=x+t*w;Y=y-.06}else{X=x+t*w;Y=y+h+.06}E.diyas.push({x:X,y:Y,z,ph:rnd()*9})}};
  const bells=(x,y,r,z)=>{for(const [dx,dy] of [[-r,0],[r,0],[0,-r],[0,r]])E.bells.push({x:x+dx,y:y+dy,z,ph:rnd()*9})};
  if(lm.kind==='temple'){// sandstone: a low stepped plinth, a pillared hall, two tiers, and the tall curved spire (shikhara) over the sanctum
    for(const [inset,ht] of [[0,.5],[1,1.8],[2,2.9],[3,3.6]])tier(inset,ht,inset%2?[.36,.28,.17]:[.42,.34,.22],3.6);
    E.shiks.push({x:cx,y:cy,z:3.65,w:6.2,h:7.5});E.flags.push({x:cx,y:cy,z:11.05,ph:rnd()*9});
    bells(cx,cy,3.62,1.02);diyaRing(x0,y0,9,9,.5,44)}
  else if(lm.kind==='jain'){// a white marble Jain derasar: a high plinth, a carved hall, a main spire ringed by small ones, a red and white flag
    for(const [inset,ht] of [[0,.65],[1,1.9],[2,2.7]])tier(inset,ht,inset%2?[.58,.56,.53]:[.64,.62,.58],2.7);
    E.shiks.push({x:cx,y:cy,z:2.72,w:4.6,h:6,col:MARB});
    for(const [dx,dy] of [[-3,-3],[3,-3],[-3,3],[3,3]])E.shiks.push({x:cx+dx,y:cy+dy,z:1.92,w:1.5,h:2.3,col:MARB});
    E.flags.push({x:cx,y:cy,z:8.65,ph:rnd()*9,jain:true});bells(cx,cy,3.62,1.02);diyaRing(x0,y0,9,9,.65,36)}
  else if(lm.kind==='swami'){// a domed temple in the Swaminarayan style: pink sandstone, a carved hall, a great central dome and spired corner pavilions
    for(const [inset,ht] of [[0,.6],[1,2.1],[2,2.6]])tier(inset,ht,inset%2?[.5,.37,.31]:[.54,.4,.34],2.6);
    E.domes.push({x:cx,y:cy,z:2.62,w:4.4,h:3.6,col:SANDP});
    for(const [dx,dy] of [[-3,-3],[3,-3],[-3,3],[3,3]])E.shiks.push({x:cx+dx,y:cy+dy,z:2.12,w:1.6,h:2.6,col:SANDP});
    E.flags.push({x:cx,y:cy,z:6.15,ph:rnd()*9});bells(cx,cy,3.62,1.02);diyaRing(x0,y0,9,9,.6,40)}
  else if(lm.kind==='devri'){// a small whitewashed roadside shrine on its plinth at a street corner, houses behind it
    addBuilding(x0,y0,9,2);addBuilding(x0+7,y0+2,2,7);
    const sx=x0+1,sy=y0+3;part(21,sx,sy,5,5,.35,[.6,.56,.48],0,1.3);part(22,sx+1,sy+1,3,3,1.3,[.7,.66,.58],1,1.3);
    E.shiks.push({x:sx+2.5,y:sy+2.5,z:1.32,w:2.7,h:3.2,col:WHITEW});E.flags.push({x:sx+2.5,y:sy+2.5,z:4.45,ph:rnd()*9});
    bells(sx+2.5,sy+2.5,1.62,.74);diyaRing(sx,sy,5,5,.35,16)}
  else if(lm.kind==='banyan'){// a great banyan on a raised platform (otlo) in a small square, lamps at its foot, houses behind
    addBuilding(x0,y0,9,2);addBuilding(x0+7,y0+2,2,7);
    const sx=x0+.4,sy=y0+2.5;part(31,sx,sy,6,6,.55,[.5,.4,.28],0,.55);
    E.banyans.push({x:sx+3,y:sy+3,z:.55,w:8.8,h:6.6,lk:1});
    for(const [dx,dy] of [[-.9,0],[0,.9]])E.diyas.push({x:sx+3+dx,y:sy+3+dy,z:.55,ph:rnd()*9});diyaRing(sx,sy,6,6,.55,12)}
  else if(lm.kind==='pagoda'){// wide low tiers stepping in, dark wood and red, a flared eave on every tier, and a ringed spire
    const tiers=[[1,1.25],[2,2.4],[3,3.5],[4,4.6]];
    for(const [inset,ht] of tiers){const b={id:id0+inset,x0:x0+inset,y0:y0+inset,w:9-2*inset,h:9-2*inset,ht,wall:[.2,.07,.05],wc:[1,.8,.5],wc2:[1,.8,.5],lit:.5,fh:.5,wpc:1,st:0,shop:false,shc:WARM,
      crown:null,ant:false,sg:null,sty:4,tier:inset};putBuilding(b);E.eaves.push({x:x0+4.5,y:y0+4.5,z:ht,w:9-2*inset+1.2})}
    E.spires.push({x:x0+4.5,y:y0+4.5,z:4.6});
    // torii gates on the four streets around it
    E.toriis.push({x:x0+4.5,y:y0-1.2},{x:x0+4.5,y:y0+9+1.2},{x:x0-1.2,y:y0+4.5},{x:x0+9+1.2,y:y0+4.5});
  }else{// a small shrine: one hall, one heavy eave, a torii on the street in front
    const b={id:id0,x0:x0+2,y0:y0+2,w:5,h:5,ht:1.3,wall:[.22,.08,.05],wc:[1,.8,.5],wc2:[1,.8,.5],lit:.5,fh:.5,wpc:1,st:0,shop:false,shc:WARM,crown:null,ant:false,sg:null,sty:4,tier:1};
    putBuilding(b);E.eaves.push({x:x0+4.5,y:y0+4.5,z:1.3,w:6.4});
    for(let q=0;q<3;q++){const s=(q+.5)*3;E.trees.push({x:x0+s,y:y0+.4,lk:1,s:.8+rnd()*.3})}
    E.toriis.push({x:x0+4.5,y:y0-1.2},{x:x0+4.5,y:y0+.9});
  }
}
/* which blocks hold a landmark: the famous ones near the start, and further out temples (bazaar), pagodas and shrines (tokyo) */
function landmarkAt(bx,by){const S=CITY;for(const l of S.landmarks||[])if(l.bx===bx&&l.by===by)return l;
  if(S.style==='neon')return null;const s0=WORLD.start,dx=(bx+.5)*BS-s0[0],dy=(by+.5)*BS-s0[1];if(dx*dx+dy*dy<70*70)return null;
  const h=hsh3(bx,by,WORLD.seed+5);
  // the bazaar: big temples, Jain derasars and domed temples now and then, small roadside shrines and banyan squares more often
  if(S.style==='bazaar')return h<.012?{kind:'temple'}:h<.02?{kind:'jain'}:h<.028?{kind:'swami'}:h<.044?{kind:'devri'}:h<.058?{kind:'banyan'}:null;
  return h<.022?{kind:'pagoda'}:h<.06?{kind:'shrine'}:null}
/* one block as plain data: its buildings, which local cells they cover, which free cells the streets reach, and its extras.
   Kept in a cache, so the same block is never generated twice while you stay around */
const BMEMO=new Map();
function blockData(bx,by){const k=bx+','+by;let B=BMEMO.get(k);if(B)return B;if(BMEMO.size>4000)BMEMO.clear();
  const sv=seed;seed=pseed(WORLD.seed,bx,by);
  B={bx,by,blds:[],occ:new Int16Array(BS*BS).fill(-1),reach:new Uint8Array(BS*BS),ex:null,id0:(Math.imul(bx,73856093)^Math.imul(by,19349663))&0xffffff,
    dist:CITY.style==='neon'?sstep(.6,.78,vnoise(bx*.16+3.1,by*.16+7.7)):CITY.style==='tokyo'?sstep(.62,.8,vnoise(bx*.14+5.3,by*.14+1.9)):0,lm:null,lamps:null};
  B.ex={wires:[],trees:[],vends:[],lants:[],toriis:[],shiks:[],flags:[],eaves:[],spires:[],bells:[],diyas:[],domes:[],banyans:[],carts:[]};
  const prev=CURB;CURB=B;const lm=landmarkAt(bx,by);B.lm=lm;
  if(lm)addLandmark(lm,bx,by);
  else{const sx=pick(SPLITS),sy=pick(SPLITS);let y=by*BS+RD;
    for(const hy of sy){if(hy<0){y-=hy;continue}let x=bx*BS+RD;
      for(const wx of sx){if(wx<0){x-=wx;continue}if(rnd()<.93)addBuilding(x,y,wx,hy);x+=wx}y+=hy}}
  // free cells the streets reach: the road strips, and lot cells joined to a road (an alley, a gap between buildings)
  const R=B.reach,O=B.occ,q=[];
  for(let j=0;j<BS;j++)for(let i=0;i<BS;i++){const c=j*BS+i;if(O[c]>=0)continue;if(i<RD||j<RD||i===BS-1||j===BS-1){R[c]=1;q.push(c)}}
  while(q.length){const c=q.pop(),i=c%BS,j=(c/BS)|0;for(const d of[[1,0],[-1,0],[0,1],[0,-1]]){const a=i+d[0],b=j+d[1];if(a<0||b<0||a>=BS||b>=BS)continue;const n=b*BS+a;if(!R[n]&&O[n]<0){R[n]=1;q.push(n)}}}
  CURB=prev;seed=sv;BMEMO.set(k,B);return B}
/* the extras need the neighbours' buildings (wires go from roof to roof), so they are made after, from their own seed */
function blockEx(B){if(B.exDone)return B.ex;B.exDone=true;if(CITY.style!=='neon'){const sv=seed;seed=pseed(WORLD.seed+3,B.bx,B.by);blockExtras(B);seed=sv}return B.ex}
/* the street lamps a block owns (on its west and north streets). In front of a landmark they stand off its centre line */
function blockLamps(B){if(B.lamps)return B.lamps;const w=(B.lm||blockData(B.bx-1,B.by).lm)?5.2:7.5,n=(B.lm||blockData(B.bx,B.by-1).lm)?5.2:7.5;
  return B.lamps=[[.25,w],[2.75,w],[n,.25],[n,2.75]]}
/* height of any world cell, and whether people can get there (used before its block is in the window) */
function cellH(X,Y){const bx=Math.floor(X/BS),by=Math.floor(Y/BS),B=blockData(bx,by),k=B.occ[(Y-by*BS)*BS+(X-bx*BS)];return k<0?0:B.blds[k].ht}
function cellReach(X,Y){const bx=Math.floor(X/BS),by=Math.floor(Y/BS),B=blockData(bx,by);return B.reach[(Y-by*BS)*BS+(X-bx*BS)]===1}
/* wires, trees, vending machines, lanterns and a few torii for one block. A block owns the street on its west and north side */
function blockExtras(B){const S=CITY,E=B.ex,bx=B.bx,by=B.by;
  if(S.style==='bazaar'){// electric wires sag across the streets from building to building
    for(const ax of[0,1])for(let q=0;q<2;q++){
      if(rnd()<.45)continue;const along=(ax?by:bx)*BS+RD+.6+q*4.2+rnd()*3.4,a=(ax?bx:by)*BS;   // road from a to a+RD
      const x1=ax?a-.02:along,y1=ax?along:a-.02,x2=ax?a+RD+.02:along+(rnd()-.5)*1.6,y2=ax?along+(rnd()-.5)*1.6:a+RD+.02;
      const h1=cellH(Math.floor(ax?a-1:x1),Math.floor(ax?y1:a-1)),h2=cellH(Math.floor(ax?a+RD:x2),Math.floor(ax?y2:a+RD));
      if(h1<1.6||h2<1.6){if(rnd()<.5)continue}
      const z1=Math.min(Math.max(h1,1.7)-.15,1.4+rnd()*1.2),z2=Math.min(Math.max(h2,1.7)-.15,1.4+rnd()*1.2);
      E.wires.push({x1,y1,z1,x2,y2,z2,s:.18+rnd()*.25})}
    // fruit and vegetable handcarts parked at the edge of the street
    for(const ax of[0,1]){if(rnd()<.55)continue;const along=(ax?by:bx)*BS+RD+1+rnd()*7,lane=(ax?bx:by)*BS+(rnd()<.5?.5:RD-.5);E.carts.push({x:ax?lane:along,y:ax?along:lane,lk:1})}
    return}
  // tokyo: cherry blossom trees on the pavements, vending machines, lanterns on the shopfronts, wires, now and then a torii
  for(const ax of[0,1])for(let q=0;q<3;q++){
    if(rnd()<.45)continue;const along=(ax?by:bx)*BS+RD+.8+q*2.7+rnd()*1.2,side=rnd()<.5?.32:RD-.32,lane=(ax?bx:by)*BS+side;
    if(rnd()<.72)E.trees.push({x:ax?lane:along,y:ax?along:lane,lk:1,s:.8+rnd()*.35});else E.vends.push({x:ax?lane:along,y:ax?along:lane})}
  for(const b of B.blds){if(b.sty!==2||!b.shop)continue;
    for(let face=0;face<4;face++){if(rnd()<.55)continue;const fw=face<2?b.h:b.w,n=Math.max(1,Math.floor(fw/1.6));
      for(let j=0;j<n;j++){const s=(j+.5)*fw/n,o=.09;let x,y;
        if(face===0){x=b.x0-o;y=b.y0+b.h-s}else if(face===1){x=b.x0+b.w+o;y=b.y0+s}else if(face===2){x=b.x0+b.w-s;y=b.y0-o}else{x=b.x0+s;y=b.y0+b.h+o}
        // the lantern hangs in the street in front of its wall, never inside a block or a closed yard
        const ph=rnd()*9,X=Math.floor(x),Y=Math.floor(y),lx=X-bx*BS,ly=Y-by*BS;
        const free=lx>=0&&ly>=0&&lx<BS&&ly<BS?B.occ[ly*BS+lx]<0&&B.reach[ly*BS+lx]===1:cellReach(X,Y)&&cellH(X,Y)<=0;if(free)E.lants.push({x,y,z:.56,ph})}}}
  if(rnd()<.08){const ax=rnd()<.5,along=(ax?by:bx)*BS+RD+1.5+rnd()*6,lane=(ax?bx:by)*BS+RD/2;E.toriis.push({x:ax?lane:along,y:ax?along:lane})}
  for(const ax of[0,1]){if(rnd()<.5)continue;
    const along=(ax?by:bx)*BS+RD+1+rnd()*7,a=(ax?bx:by)*BS,x1=ax?a-.02:along,y1=ax?along:a-.02,x2=ax?a+RD+.02:along+(rnd()-.5),y2=ax?along+(rnd()-.5):a+RD+.02;
    const z=1.5+rnd()*.6;E.wires.push({x1,y1,z1:z,x2,y2,z2:z+(rnd()-.5)*.3,s:.12+rnd()*.15})}
}
/* ---------- the window: put blocks in, take them out ---------- */
const BLKS=[];for(let i=0;i<NBW*NBW;i++)BLKS.push({bx:1e9,by:1e9,B:null,ix:[],fb:false,sk:''});
const CW={bx:1e9,by:1e9,maxH:0};
function commitBlock(K,bx,by){
  if(K.B)for(const ix of K.ix){BLD[ix]=null;BFREE.push(ix)}
  const B=blockData(bx,by);K.bx=bx;K.by=by;K.B=B;K.ix=[];K.fb=false;K.sk='';
  const map=B.blds.map(b=>{const ix=BFREE.length?BFREE.pop():BLD.length;BLD[ix]=b;b.ix=ix;K.ix.push(ix);if(b.ht>CW.maxH)CW.maxH=b.ht;return ix});
  for(let j=0;j<BS;j++)for(let i=0;i<BS;i++){const n=wi(bx*BS+i,by*BS+j),c=j*BS+i,k=B.occ[c];
    if(k<0){MH[n]=0;MB[n]=-1}else{MH[n]=B.blds[k].ht;MB[n]=map[k]}reach[n]=B.reach[c]}}
/* the window follows the player one block at a time: blocks [p-8, p+7] on each axis */
function streamCity(force){const pbx=Math.floor(px/BS),pby=Math.floor(py/BS);if(!force&&pbx===CW.bx&&pby===CW.by)return false;
  CW.bx=pbx;CW.by=pby;const h=NBW/2;let ch=false;
  for(let sy=0;sy<NBW;sy++)for(let sx=0;sx<NBW;sx++){const bx=pbx-h+((sx-(pbx-h))&(NBW-1)),by=pby-h+((sy-(pby-h))&(NBW-1)),K=BLKS[sy*NBW+sx];
    if(K.bx!==bx||K.by!==by){commitBlock(K,bx,by);ch=true}}
  if(ch)cityExtrasRebuild();return ch}
function cityExtrasRebuild(){const L={wires:[],trees:[],vends:[],lants:[],toriis:[],shiks:[],flags:[],eaves:[],spires:[],bells:[],diyas:[],domes:[],banyans:[],carts:[]};
  for(const K of BLKS){if(!K.B)continue;const E=blockEx(K.B);for(const k in L){const a=E[k];if(a.length)for(const o of a)L[k].push(o)}}
  WIRES=L.wires;CTREES=L.trees;VENDS=L.vends;LANTS=L.lants;TORIIS=L.toriis;SHIKS=L.shiks;FLAGS=L.flags;EAVES=L.eaves;SPIRES=L.spires;BELLS=L.bells;DIYAS=L.diyas;DOMES=L.domes;BANYANS=L.banyans;CARTS=L.carts}
/* entering a city world: the window around the start, the pools of moving things, the cats, and the street light for what is in view */
const POOL={neon:[56,130,16,0],bazaar:[70,450,0,10],tokyo:[44,160,0,0]};
const HELM=[[.7,.1,.08],[.08,.08,.1],[.85,.85,.82],[.1,.2,.55]],SCOC=[[.75,.75,.78],[.12,.12,.14],[.6,.1,.1],[.15,.3,.6],[.85,.82,.75]];
function genCity(wd){
  CITY=wd.city;const S=CITY;seed=wd.seed;
  BMEMO.clear();for(const K of BLKS){K.bx=K.by=1e9;K.B=null;K.ix=[];K.fb=false;K.sk=''}BLD.length=0;BFREE.length=0;CW.bx=CW.by=1e9;CW.maxH=0;CSH.key='';
  cars.length=peds.length=flyers.length=COWS.length=cats.length=0;
  streamCity(true);CLPX0=px;CLPY0=py;
  const n=POOL[S.style];
  for(let i=0;i<n[0];i++){const c={};carSpawn(c,true);if(c.k)cars.push(c)}
  for(let i=0;i<n[1];i++){const p={li:i};pedSpawn(p,true);peds.push(p)}
  for(let i=0;i<n[2];i++){const f={};flySpawn(f,true);flyers.push(f)}
  for(let i=0;i<n[3];i++){const c={};cowSpawn(c,true);COWS.push(c)}
  placeCatsCity(wd);
  LINES=S.lines;peds.forEach((p,i)=>p.li=i%LINES.length);PEDS=peds;
}
/* moving things live in a pool around the player: anything that falls far behind is put back somewhere out of sight */
function carSpawn(c,init){const S=CITY;
  for(let t=0;t<8;t++){const ax=rnd()<.5?0:1,dir=rnd()<.5?1:-1,pl=ax===0?py:px,pa=ax===0?px:py,k=Math.floor(pl/BS)+Math.floor((rnd()-.5)*9),lane=k*BS+(ax===0?(dir>0?1.95:1.05):(dir>0?1.05:1.95));
    const pos=init?pa+(rnd()-.5)*120:pa+(rnd()<.5?-1:1)*(48+rnd()*12);
    if(cars.some(o=>o!==c&&o.ax===ax&&Math.abs(o.lane-lane)<.1&&Math.abs(o.pos-pos)<4))continue;
    let kind=0,col,taxi=false;const r=rnd();
    if(S.style==='neon'){const ci=Math.floor(rnd()*CARC.length);col=CARC[ci];taxi=ci===0}
    else if(S.style==='bazaar'){kind=r<.4?4:r<.72?1:r<.92?0:2;col=kind===4?pick(SCOC):kind===2?pick(S.buses):pick(S.cars)}else{kind=3;col=pick(S.cars);taxi=r<.25}
    const spd=S.style==='neon'?2.6+rnd()*3:S.style==='bazaar'?1.7+rnd()*1.8:2.2+rnd()*2.4;
    Object.assign(c,{ax,dir,lane,pos,spd,v:spd,col,taxi,view:0,facing:false,mir:false,k:CARK[kind],hk:0});
    if(kind===4){c.rc=pick(S.coats);c.sk=pick(S.skins);c.hc=rnd()<.45?pick(HELM):HAIR}   // a scooter and its rider (some in helmets)
    return}}
function pedSpawn(p,init){const S=CITY,a=rnd()*TAU,d=init?Math.sqrt(rnd())*50:36+rnd()*14,tx=px+Math.cos(a)*d,ty=py+Math.sin(a)*d,ax=rnd()<.5?0:1,side=rnd()<.5?.22:RD-.22;
  p.ax=ax;p.lane=Math.floor((ax?tx:ty)/BS)*BS+side+(rnd()-.5)*.1;p.pos=ax?ty:tx;p.bm=null;p.z=0;
  // the bazaar is crowded: many people walk the very street you are in
  if(S.style==='bazaar'&&rnd()<.4){const lx=bmod(px),ly=bmod(py),onV=lx<RD,onH=ly<RD;
    if(onV||onH){const v=onV&&(!onH||rnd()<.5),e=.15+rnd()*.75;p.ax=v?1:0;p.lane=Math.floor((v?px:py)/BS)*BS+(rnd()<.5?e:RD-e);   // spread over the street, not in single file
      p.pos=(v?py:px)+(init?(rnd()*2-1)*25:(rnd()<.5?-1:1)*(25+rnd()*8))}}
  if(S.style==='neon'){p.spd=(rnd()<.5?-1:1)*(.35+rnd()*.3);p.col=pick(COATS);p.umb=rnd()<.55?pick(UMBS):null;p.fr=PEDF;p.fu=UMBF;p.frH=PEDH;p.fuH=UMBH;p.skin=null;p.hair=null;p.col2=null}
  else{const sari=S.style==='bazaar'&&rnd()<.45,kurta=!sari&&S.style==='bazaar'&&rnd()<.4;p.spd=(rnd()<.5?-1:1)*(.3+rnd()*.3);p.col=pick(S.coats);p.col2=pick(S.coats);p.umb=rnd()<S.umbP?pick(S.umbs):null;
    p.fr=sari?SARFH:PEDFH;p.fu=sari?SUMFH:UMBFH;p.frH=sari?SARH:kurta?PEDKH:PEDH;p.fuH=sari?SUMH:kurta?UMBKH:UMBH;p.skin=pick(S.skins);p.hair=HAIR}
  p.x=p.ax===0?p.pos:p.lane;p.y=p.ax===0?p.lane:p.pos}
function flySpawn(f,init){const ax=rnd()<.5?0:1,pl=ax?px:py,pa=ax?py:px;f.ax=ax;f.lane=(Math.floor(pl/BS)+Math.floor((rnd()-.5)*9))*BS+1.5;f.pos=pa+(init?(rnd()-.5)*140:(rnd()<.5?-1:1)*(60+rnd()*15));f.alt=5+rnd()*10;f.spd=(rnd()<.5?-1:1)*(5+rnd()*5);f.col=pick(NEON);f.mir=false}
function cowSpawn(c,init){const ax=rnd()<.5?0:1,side=rnd()<.5?.62:RD-.62,white=rnd()<.6,pl=ax?px:py,pa=ax?py:px;
  Object.assign(c,{ax,lane:(Math.floor(pl/BS)+Math.floor((rnd()-.5)*7))*BS+side,pos:pa+(init?(rnd()-.5)*90:(rnd()<.5?-1:1)*(40+rnd()*10)),spd:(rnd()<.5?-1:1)*(.06+rnd()*.08),
    col:white?[.44,.42,.4]:[.3,.19,.12],c2:white?[.34,.3,.27]:[.42,.4,.37],f:0,mir:false,stop:rnd()*6,ph:rnd()*9,lk:1,rot:0})}
/* cats only go where the player can walk to: reachable free cells within 66 units of the start, chosen from the world seed */
function placeCatsCity(wd){seed=wd.seed+77;cats.length=0;const s0=wd.start,R=66;
  for(let tries=0;cats.length<12&&tries<9000;tries++){const x=s0[0]+(rnd()*2-1)*R,y=s0[1]+(rnd()*2-1)*R,X=Math.floor(x),Y=Math.floor(y);
    if(!cellReach(X,Y)||cellH(X,Y)>0)continue;
    const lx=bmod(x),ly=bmod(y),road=lx<RD||ly<RD,edge=(lx<RD&&(lx<.4||lx>RD-.4))||(ly<RD&&(ly<.4||ly>RD-.4));
    if(road&&(!edge||rnd()<.6))continue;const dx=x-s0[0],dy=y-s0[1];if(dx*dx+dy*dy<64)continue;
    if(cats.some(c=>(c.x-x)**2+(c.y-y)**2<100))continue;
    cats.push({x,y,found:false,ph:rnd()*9,col:pick(CATC),mt:2+rnd()*4,z:0,lk:1})}}

/* ---------- baked per block, nearest first, a few milliseconds per frame ----------
   sun shadows (for every spot, the height below which it is in shadow) and the street surface: puddle noise,
   coloured light spilling from shop windows, and the pools under street lamps */
const SHR=2,SHW=WN*SHR,SHM=new Float32Array(SHW*SHW),CSH={key:'',az:0,el:0};
const FGR=4,FGW=WN*FGR,FLG=new Float32Array(FGW*FGW*5);
const pmod=(v,m)=>{v%=m;return v<0?v+m:v};
function buildShadows(az,el){const k=az.toFixed(2)+'/'+el.toFixed(2);if(k===CSH.key)return;CSH.key=k;CSH.az=az;CSH.el=el}
function cityBake(ms,R){const t0=performance.now(),list=[],sun=P.si>.01;
  for(const K of BLKS){if(!K.B||K.bx<=CW.bx-NBW/2||K.bx>=CW.bx+NBW/2-1||K.by<=CW.by-NBW/2||K.by>=CW.by+NBW/2-1)continue;   // the outer ring waits for its neighbours
    const dx=Math.max(K.bx*BS-px,0,px-(K.bx+1)*BS),dy=Math.max(K.by*BS-py,0,py-(K.by+1)*BS),d=dx*dx+dy*dy;if(d>R*R)continue;
    const ns=sun&&K.sk!==CSH.key;if(!K.fb||ns)list.push([d,K,ns])}
  list.sort((a,b)=>a[0]-b[0]);
  for(const [d,K,ns] of list){if(!K.fb){bakeFloorBlock(K);K.fb=true}if(ns){bakeShadowBlock(K);K.sk=CSH.key}if(performance.now()-t0>ms)break}}
function bakeShadowBlock(K){const sx=Math.cos(CSH.az),sy=Math.sin(CSH.az),te=Math.tan(Math.max(.06,CSH.el)),maxS=Math.min(60,(CW.maxH+.5)/te),b0=CW.bx-NBW/2,b1=CW.by-NBW/2;
  for(let j=0;j<BS*SHR;j++)for(let i=0;i<BS*SHR;i++){const x=K.bx*BS+(i+.5)/SHR,y=K.by*BS+(j+.5)/SHR;let h=0;
    for(let s=.35;s<maxS;s+=.5){const X=Math.floor(x+sx*s),Y=Math.floor(y+sy*s),qx=Math.floor(X/BS)-b0,qy=Math.floor(Y/BS)-b1;
      const m=(qx>=0&&qx<NBW&&qy>=0&&qy<NBW?MH[wi(X,Y)]:cellH(X,Y))-s*te;if(m>h)h=m}
    SHM[pmod(K.by*BS*SHR+j,SHW)*SHW+pmod(K.bx*BS*SHR+i,SHW)]=h}}
const shadowH=(x,y)=>SHM[pmod(Math.floor(y*SHR),SHW)*SHW+pmod(Math.floor(x*SHR),SHW)];
const shadowAt=(x,y,z)=>shadowH(x,y)>z;
function bakeFloorBlock(K){const G=FLG,bx=K.bx,by=K.by,LL=[];
  for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){const L=blockLamps(blockData(bx+a,by+b));for(const q of L)LL.push(a*BS+q[0],b*BS+q[1])}
  const sp=(cx,cy,d,o)=>{if(d>.9)return;const n=wi(cx,cy);if(MH[n]<=0)return;const b=BLD[MB[n]];if(!b||!b.shop)return;const k=1-d/.9,kk=k*k*.2;G[o+1]+=b.shc[0]*kk;G[o+2]+=b.shc[1]*kk;G[o+3]+=b.shc[2]*kk};
  for(let j=0;j<BS*FGR;j++)for(let i=0;i<BS*FGR;i++){const lx=i/FGR,ly=j/FGR,X=bx*BS+lx,Y=by*BS+ly,o=(pmod(by*BS*FGR+j,FGW)*FGW+pmod(bx*BS*FGR+i,FGW))*5;
    G[o]=vnoise(X*.75,Y*.75);G[o+1]=G[o+2]=G[o+3]=G[o+4]=0;
    let m=99;for(let q=0;q<LL.length;q+=2){const a=lx-LL[q],c=ly-LL[q+1],d=a*a+c*c;if(d<m)m=d}
    if(m<4){const k=1-m/4;G[o+4]=k*k*.26}
    const cxI=Math.floor(X),cyI=Math.floor(Y),ex=X-cxI,ey=Y-cyI;sp(cxI-1,cyI,ex,o);sp(cxI+1,cyI,1-ex,o);sp(cxI,cyI-1,ey,o);sp(cxI,cyI+1,1-ey,o)}}

/* ---------- shading ---------- */
function signFlicker(){for(let k=0;k<BLD.length;k++){const b=BLD[k];if(!b)continue;const g=b.sg;if(g&&g.fl)g.on=flick(g)}}
function flick(sg){if(!sg.fl)return 1;const t=time+sg.sd;if(Math.sin(t*1.3)+Math.sin(t*3.1)*.7<-1.15)return .06;return hsh(Math.floor(time*20),sg.sd*977|0)>.1?1:.3}
function signPix(sg,u,z){
  const n=sg.text.length,on=sg.on,c=sg.col,vert=sg.k==='v',gw=vert?5:4*n+1,gh=vert?6*n+1:7;
  const gxp=clamp(Math.floor((u-sg.u0)/(sg.u1-sg.u0)*gw),0,gw-1),gyp=clamp(Math.floor((sg.v1-z)/(sg.v1-sg.v0)*gh),0,gh-1);
  let lt=-1,lx=0,ly=0,ch=null;
  if(vert){if(gxp>=1&&gxp<=3&&gyp>=1&&gyp<=gh-2){ly=(gyp-1)%6;if(ly<5){lt=Math.floor((gyp-1)/6);lx=gxp-1;ch=sg.text[lt]}}}
  else if(gyp>=1&&gyp<=5&&gxp>=1&&gxp<=gw-2){let vx=gxp-1;if(sg.sc)vx+=Math.floor(time*7+sg.sd*10);lx=vx%4;ly=gyp-1;
    if(lx<3){lt=Math.floor(vx/4);ch=sg.sc?sg.msg[lt%sg.msg.length]:sg.text[lt]}}
  if(ch){const g=FONT[ch];let lon=on;if(sg.ch&&lt>=Math.floor(time*4+sg.sd)%(n+4))lon*=.08;
    if(g&&g.charCodeAt(ly*3+lx)===49){const k=1.75*lon+.05;oR=c[0]*k;oG=c[1]*k;oB=c[2]*k;oC=-1;return}}
  if(gxp===0||gyp===0||gxp===gw-1||gyp===gh-1){const k=.5*on+.04;oR=c[0]*k;oG=c[1]*k;oB=c[2]*k;oC=(gyp===0||gyp===gh-1)?45:124;return}
  oR=.02+c[0]*.05*on;oG=.02+c[1]*.05*on;oB=.03+c[2]*.05*on;oC=-1;
}
/* hand-painted shop board: a coloured panel with white or black letters. Lit by the sun, not glowing */
function boardPix(sg,u,z){
  const n=sg.text.length,gw=4*n+3,gh=9;
  const gxp=clamp(Math.floor((u-sg.u0)/(sg.u1-sg.u0)*gw),0,gw-1),gyp=clamp(Math.floor((sg.v1-z)/(sg.v1-sg.v0)*gh),0,gh-1);
  oC=-1;let c=sg.col;
  if(gxp===0||gyp===0||gxp===gw-1||gyp===gh-1){c=sg.bc;oC=(gyp===0||gyp===gh-1)?61:124}
  else if(gyp>=2&&gyp<=6&&gxp>=2&&gxp<=gw-3){const vx=gxp-2,lx=vx%4,ly=gyp-2;
    if(lx<3){const g=FONT[sg.text[(vx/4)|0]];if(g&&g.charCodeAt(ly*3+lx)===49)c=sg.tc}}
  AR=c[0];AG=c[1];AB=c[2];
  const tl=sg.tube?.55*NT:0;oR=c[0]*(1+tl*2)+tl*.12;oG=c[1]*(1+tl*2)+tl*.12;oB=c[2]*(1+tl*2)+tl*.1;
}
/* light on facades. Night: warm street bounce, contact shadow, neon glow around signs.
   Day: sun + sky light with real shadows, and glass that mirrors the sky and glints at the sun */
const FN=[[-1,0],[1,0],[0,-1],[0,1]];
let MAT=0,HX=0,HY=0,AR=0,AG=0,AB=0,SHH=0,CLW=1;
/* what stays the same all the way up one column of a wall: worked out once (wallCol), not for every cell */
let WCs=false,WCs2=false,WLI0=0,WLI1=0,WSGD=-1,WDAY=0;
function wallCol(b,face,u,fw){const sg=b.sg,s2=b.sg2;
  WCs=!!(sg&&sg.face===face&&u>=sg.u0&&u<=sg.u1);WCs2=!!(s2&&s2.face===face&&u>=s2.u0&&u<=s2.u1);WDAY=P.day;
  WLI0=P.amb*(face<2?.9:1);WLI1=SI*Math.max(0,FN[face][0]*SX+FN[face][1]*SY)*CEL*CLW;
  WSGD=sg&&sg.face===face&&NT>0&&sg.k!=='b'?Math.max(0,sg.u0-u,u-sg.u1)*fw:-1}
function shadeWall(b,face,u,s,fw,z){
  const sg=b.sg,inSg=WCs&&z>=sg.v0&&z<=sg.v1;
  if(inSg&&sg.k!=='b'){oC=-1;signPix(sg,u,z);if(WDAY>0){const k=1-.4*WDAY;oR*=k;oG*=k;oB*=k}return}
  if(inSg){boardPix(sg,u,z);MAT=6}else if(WCs2&&z>=b.sg2.v0&&z<=b.sg2.v1){boardPix(b.sg2,u,z);MAT=6}else{MAT=0;shadeWall0(b,face,u,s,fw,z)}
  if(NT>0&&z<1.7){const k=(1-z/1.7)*(1-z/1.7)*NT;oR+=.08*k;oG+=.055*k;oB+=.035*k}
  if(WSGD>=0&&WSGD<.8){const dz=Math.max(0,sg.v0-z,z-sg.v1),d=WSGD*WSGD+dz*dz;
    if(d<.64){const k=(1-Math.sqrt(d)/.8),kk=k*k*.38*sg.on*NT,c=sg.col;oR+=c[0]*kk;oG+=c[1]*kk;oB+=c[2]*kk}}
  if(WDAY>0&&MAT!==3){
    const li=WLI0+(SHH>z&&SI>.01?0:WLI1);let r,g,bb;
    if(MAT===1||MAT===2){const k=.5+.3*li;r=SKYH[0]*k*.75+.03;g=SKYH[1]*k*.75+.035;bb=SKYH[2]*k*.8+.05;
      if(MAT===1){r+=oR*.5*NT;g+=oG*.5*NT;bb+=oB*.5*NT}
      if(li>WLI0&&WLI1>.15*SI){const lam=WLI1/(SI*CLW||1),gl=SI*lam*lam*.45;r+=P.sun[0]*gl;g+=P.sun[1]*gl;bb+=P.sun[2]*gl}}
    else if(MAT===4){const w=b.wall;r=oR*.4+w[0]*2*li;g=oG*.4+w[1]*2*li;bb=oB*.4+w[2]*2*li}
    else if(MAT>=6){r=AR*3*li;g=AG*3*li;bb=AB*3*li}
    else{const w=b.wall,a=(MAT===5?3.5:3)*(.92+.16*hsh3(b.id,Math.floor(s*3),Math.floor(z*4)));r=w[0]*a*li;g=w[1]*a*li;bb=w[2]*a*li}
    const d=WDAY;oR+=(r-oR)*d;oG+=(g-oG)*d;oB+=(bb-oB)*d}
  if(z<.1){oR*=.6;oG*=.6;oB*=.6}
}
function shadeWall0(b,face,u,s,fw,z){
  if(b.sty){if(b.sty===1)shadeBazaar(b,face,u,s,fw,z);else if(b.sty===2)shadeTokyo(b,face,u,s,fw,z);else shadeTier(b,face,u,s,fw,z);return}
  oC=-1;
  const sh=face<2?.72:1,w=b.wall;
  if(z>b.ht){if(b.ant&&z>b.ht+2.05){const on=Math.sin(time*3+b.id)>.55?1.5:.12;oR=on;oG=oB=on*.08;oC=111;MAT=3;return}oR=oG=oB=.16*sh;oC=124;MAT=5;return}
  if(b.crown&&z>b.ht-.07){const c=b.crown,p=.75+.25*Math.sin(time*2+b.id);oR=c[0]*1.25*p;oG=c[1]*1.25*p;oB=c[2]*1.25*p;oC=61;MAT=3;return}
  if(z>b.ht-.13){oR=w[0]*1.8*sh;oG=w[1]*1.8*sh;oB=w[2]*1.8*sh;oC=95;MAT=5;return}
  if(s<.035||s>fw-.035){oR=w[0]*2.1*sh;oG=w[1]*2.1*sh;oB=w[2]*2.1*sh;oC=124;MAT=5;return}
  if(z<.62){
    if(b.shop){
      if(z>.07&&z<.48){const q=s/1.05,seg=Math.floor(q),fq=q-seg,h=hsh3(b.id,face,seg);
        if(fq>.07&&h<.78){const c=h<.32?b.shc:h<.56?WARM:COOL,k=(.5+.3*h)*(z<.12?.6:1);oR=c[0]*k;oG=c[1]*k;oB=c[2]*k;MAT=4;return}}
      else if(z>=.48&&z<.6){const c=b.shc;oR=c[0]*.32;oG=c[1]*.32;oB=c[2]*.32;oC=61;MAT=4;return}
    }
    oR=w[0]*.85*sh;oG=w[1]*.85*sh;oB=w[2]*.85*sh;oC=58;return
  }
  const fxw=s*b.wpc,wn=Math.floor(fxw),ffx=fxw-wn,fz=(z-.62)/b.fh,fi=Math.floor(fz),ffz=fz-fi;
  if(ffz<.1){oR=w[0]*1.4*sh;oG=w[1]*1.4*sh;oB=w[2]*1.4*sh;oC=95;MAT=5;return}
  const inW=b.st===0?(ffx>.2&&ffx<.8&&ffz>.24&&ffz<.78):b.st===1?(ffz>.3&&ffz<.78&&ffx>.06):(ffx>.34&&ffx<.66&&ffz>.12);
  if(inW){const h=hsh3(b.id*7+face,wn,fi);
    if(h<b.lit){let c=h<b.lit*.22?b.wc2:b.wc,k=.5+.5*hsh3(b.id+3,wn+face*97,fi);if(h<.018){k*=.55+.45*Math.sin(time*13+wn*5+fi);c=TV}
      oR=c[0]*k;oG=c[1]*k;oB=c[2]*k;MAT=1;return}
    oR=.04;oG=.045;oB=.07;oC=46;MAT=2;return}
  oR=w[0]*sh;oG=w[1]*sh;oB=w[2]*sh;oC=58;
}
const MARI=[[1,.62,.08],[1,.4,.02],[1,.82,.15]];
/* India bazaar: pastel walls, a balcony railing on every floor, shutters and open shops at street level, marigold garlands */
/* a wall column is shaded top to bottom: what depends only on the column (shop bay, window column) or only on the floor is kept */
let SBb=null,SBf=-1,SBs=-1,SBseg=0,SBfq=0,SBhs=0,SBix=0,SBgx=0,SBwn=0,SBffx=0,SBfi=-99,SBbalc=false,SBac=false,SBwh=0,SBwk=0,SBgy=-99,SBrow=0,SBg=0;
function shadeBazaar(b,face,u,s,fw,z){
  const sh=face<2?.8:1,w=b.wall;oC=-1;MAT=0;
  if(b!==SBb||face!==SBf||s!==SBs){SBb=b;SBf=face;SBs=s;SBfi=-99;SBgy=-99;const q=s/1.25;SBseg=Math.floor(q);SBfq=q-SBseg;SBhs=b.shop?hsh3(b.id,face,SBseg):1;SBgx=SBfq*7;SBix=Math.floor(SBgx);
    const fxw=s*b.wpc;SBwn=Math.floor(fxw);SBffx=fxw-SBwn}
  if(b.crown&&z>b.ht-.11){const k=((s*7)|0)%3,c=MARI[k],p=.55+.45*NT,tw=.85+.15*Math.sin(time*2.4+s*5+b.id);
    oR=c[0]*p*tw*(.6+.6*NT);oG=c[1]*p*tw*(.6+.6*NT);oB=c[2]*p*tw*.6;oC=k===1?42:111;AR=c[0]*.32;AG=c[1]*.3;AB=c[2]*.3;MAT=NT>.5?3:7;if(NT>.5)MAT=3;return}
  if(z>b.ht-.2){oR=w[0]*1.35*sh;oG=w[1]*1.35*sh;oB=w[2]*1.35*sh;oC=95;MAT=5;return}
  if(s<.045||s>fw-.045){oR=w[0]*1.15*sh;oG=w[1]*1.15*sh;oB=w[2]*1.15*sh;oC=124;MAT=5;return}
  if(b.garl&&z>.62&&z<.8){const zc=.79-.1*Math.abs(Math.sin(s*Math.PI*.9));if(Math.abs(z-zc)<.028){const k=((s*14)|0)%3,c=MARI[k],p=.35+.75*NT;
    oR=c[0]*p;oG=c[1]*p;oB=c[2]*p*.7;oC=k?111:42;AR=c[0]*.33;AG=c[1]*.3;AB=c[2]*.25;MAT=7;return}}
  if(z<.66){
    if(b.shop&&z<.56){const seg=SBseg,fq=SBfq,h=SBhs;
      if(fq<.07){oR=w[0]*.9*sh;oG=w[1]*.9*sh;oB=w[2]*.9*sh;oC=124;MAT=5;return}
      if(h<.62){// open shop: shelves of colourful goods under a warm tube light
        if(z<.05){oR=oG=oB=.05;oC=95;AR=AG=AB=.08;MAT=7;return}
        const gy=Math.floor(z*9);if(gy!==SBgy){SBgy=gy;SBrow=hsh3(b.id*3+seg,7,gy);SBg=hsh3(b.id+seg,SBix,gy)}
        const row=SBrow,gc=GOODS[(row*GOODS.length)|0],gx=SBgx,ix=SBix,g=SBg,lit=.38+.5*NT,shelf=(z*9)%1<.2,gap=gx-ix<.14;
        if(shelf||gap){oR=.1*lit;oG=.075*lit;oB=.05*lit;oC=shelf?95:124;AR=.07;AG=.05;AB=.035;MAT=7;return}
        const k=.55+.45*g;oR=gc[0]*lit*.62*k;oG=gc[1]*lit*.62*k;oB=gc[2]*lit*.62*k;oC=-1;AR=gc[0]*.15*k+.03;AG=gc[1]*.15*k+.03;AB=gc[2]*.15*k+.03;MAT=7;return}
      // rolled-down shutter: ribbed metal
      const c=b.shc,rib=((z*42)|0)&1;oR=c[0]*(rib?.9:.7)*sh;oG=c[1]*(rib?.9:.7)*sh;oB=c[2]*(rib?.9:.7)*sh;oC=rib?61:45;AR=c[0]*(rib?.95:.8);AG=c[1]*(rib?.95:.8);AB=c[2]*(rib?.95:.8);MAT=7;return}
    oR=w[0]*.85*sh;oG=w[1]*.85*sh;oB=w[2]*.85*sh;oC=58;return}
  const fz=(z-.66)/b.fh,fi=Math.floor(fz),ffz=fz-fi,wn=SBwn,ffx=SBffx,rc=b.rail;
  if(ffz<.05){oR=w[0]*1.3*sh;oG=w[1]*1.3*sh;oB=w[2]*1.3*sh;oC=95;MAT=5;return}         // balcony slab
  if(fi!==SBfi){SBfi=fi;SBbalc=hsh3(b.id,fi,face)>=.4;SBac=hsh3(b.id*5+face,wn,fi)<.22&&(ffx>.83)===(hsh3(b.id,wn,fi+9)<.5);SBwh=hsh3(b.id*7+face,wn,fi);SBwk=hsh3(b.id+3,wn+face*97,fi)}
  const balc=SBbalc;
  if(!balc&&ffz<.27){oR=w[0]*sh;oG=w[1]*sh;oB=w[2]*sh;oC=ffz<.09?95:58;return}               // plain wall, no balcony on this floor
  if(ffz<.27){const bar=(s*9)%1<.38;                                                         // railing
    if(bar||ffz>.22){oR=rc[0]*sh;oG=rc[1]*sh;oB=rc[2]*sh;oC=ffz>.22?61:124;AR=rc[0];AG=rc[1];AB=rc[2];MAT=7;return}
    oR=w[0]*.45*sh;oG=w[1]*.45*sh;oB=w[2]*.45*sh;oC=58;AR=w[0]*.5;AG=w[1]*.5;AB=w[2]*.5;MAT=7;return}
  const inW=b.st===0?(ffx>.2&&ffx<.8&&ffz>.36&&ffz<.86):(ffx>.12&&ffx<.88&&ffz>.4&&ffz<.86);
  // a concrete sunshade (chajja) over each window throws a dark line on the wall under it
  if(ffz>=.86&&ffz<.95&&ffx>.08&&ffx<.92){if(ffz>.91){oR=w[0]*1.25*sh;oG=w[1]*1.25*sh;oB=w[2]*1.25*sh;oC=95;MAT=5;return}
    oR=w[0]*.38*sh;oG=w[1]*.38*sh;oB=w[2]*.38*sh;oC=45;AR=w[0]*.42;AG=w[1]*.42;AB=w[2]*.42;MAT=7;return}
  // window air-conditioner boxes on some floors
  if(!inW&&ffz>.42&&ffz<.66&&(ffx<.17||ffx>.83)&&SBac){const g=(ffz*14|0)&1;
    oR=.42*sh;oG=.42*sh;oB=.4*sh;oC=g?61:35;AR=.5;AG=.5;AB=.48;MAT=7;return}
  if(inW){const edge=ffx<.27||ffx>.73||ffz>.8||(b.st===1&&(ffx<.18||ffx>.82));
    if(edge){oR=rc[0]*.8*sh;oG=rc[1]*.8*sh;oB=rc[2]*.8*sh;oC=124;AR=rc[0];AG=rc[1];AB=rc[2];MAT=7;return}
    const h=SBwh;
    if(h<b.lit){const c=h<b.lit*.3?b.wc2:b.wc,k=.45+.4*SBwk;oR=c[0]*k;oG=c[1]*k;oB=c[2]*k;MAT=1;return}
    oR=.05;oG=.045;oB=.05;oC=46;MAT=2;return}
  oR=w[0]*sh;oG=w[1]*sh;oB=w[2]*sh;oC=58;
}
const GOODS=[[1,.3,.3],[1,.8,.2],[.3,.8,.4],[.3,.5,1],[1,.5,.8],[.9,.9,.85],[1,.55,.15],[.6,.3,.9]];
/* Tokyo lanes: dark timber, warm paper windows with a lattice, noren curtains over the shop doors */
function shadeTokyo(b,face,u,s,fw,z){
  const sh=face<2?.78:1,w=b.wall;oC=-1;MAT=0;
  if(z>b.ht-.16){if(b.crown&&z<b.ht-.05){const c=b.crown,p=.2+NT*(.9+.1*Math.sin(time*2+b.id));oR=c[0]*p;oG=c[1]*p;oB=c[2]*p;oC=61;AR=c[0]*.3;AG=c[1]*.3;AB=c[2]*.3;MAT=7;return}
    oR=.07*sh;oG=.075*sh;oB=.09*sh;oC=61;AR=.07;AG=.075;AB=.09;MAT=7;return}                           // tiled eave
  if(s<.04||s>fw-.04){oR=w[0]*.8*sh;oG=w[1]*.8*sh;oB=w[2]*.8*sh;oC=124;MAT=5;return}
  if(z<.62){
    if(b.shop){const q=s/1.4,seg=Math.floor(q),fq=q-seg,h=hsh3(b.id,face,seg);
      if(fq<.08){oR=w[0]*.7*sh;oG=w[1]*.7*sh;oB=w[2]*.7*sh;oC=124;MAT=5;return}
      if(h<.75){if(z>.4&&z<.56){const c=b.shc,slit=(fq*6)%1<.08;   // noren curtain
          if(slit){oR=.25*NT+.03;oG=.18*NT+.02;oB=.1*NT+.02;MAT=7;AR=.05;AG=.04;AB=.03;return}
          const k=.35+.3*NT;oR=c[0]*k;oG=c[1]*k;oB=c[2]*k;oC=z>.53?95:124;AR=c[0]*.35;AG=c[1]*.35;AB=c[2]*.35;MAT=7;return}
        if(z<.4&&z>.04){const k=.3+.75*NT,f=hsh3(b.id,seg,(z*10)|0);oR=1*k*(.8+.2*f);oG=.72*k*(.8+.2*f);oB=.42*k;MAT=4;return}}}
    if(z<.56&&z>.04){const lat=(s*7)%1<.14||(z*9)%1<.14;   // sliding lattice doors
      if(lat){oR=w[0]*1.1*sh;oG=w[1]*1.1*sh;oB=w[2]*1.1*sh;oC=43;MAT=5;return}
      const k=.12+.55*NT;oR=.9*k;oG=.78*k;oB=.58*k;AR=.3;AG=.28;AB=.24;MAT=7;return}
    oR=w[0]*.85*sh;oG=w[1]*.85*sh;oB=w[2]*.85*sh;oC=58;return}
  const fz=(z-.62)/b.fh,fi=Math.floor(fz),ffz=fz-fi,fxw=s*b.wpc,wn=Math.floor(fxw),ffx=fxw-wn;
  if(ffz<.1){oR=w[0]*.7*sh;oG=w[1]*.7*sh;oB=w[2]*.7*sh;oC=95;MAT=5;return}               // timber beam
  const inW=ffx>.22&&ffx<.78&&ffz>.26&&ffz<.78;
  if(inW){const lat=((ffx-.22)*8.9)%1<.14||((ffz-.26)*7.7)%1<.16,h=hsh3(b.id*7+face,wn,fi),on=h<b.lit;
    if(lat){oR=w[0]*sh*1.2;oG=w[1]*sh*1.2;oB=w[2]*sh*1.2;oC=43;MAT=5;return}
    const k=on?(.55+.35*hsh3(b.id+3,wn+face*97,fi))*(.15+.85*NT):.06;const c=b.wc;oR=c[0]*k+.02;oG=c[1]*k+.02;oB=c[2]*k+.02;AR=.31;AG=.29;AB=.25;MAT=7;return}
  if(b.plaster){oR=.26*sh;oG=.24*sh;oB=.2*sh;oC=58;AR=.29;AG=.27;AB=.23;MAT=7;return}
  oR=w[0]*sh;oG=w[1]*sh;oB=w[2]*sh;oC=(s*3)%1<.07?124:58;
}
/* temple tiers and pagoda tiers */
function shadeTier(b,face,u,s,fw,z){
  const sh=face<2?.8:1,w=b.wall;oC=-1;MAT=0;
  if(b.sty===3){
    const top=b.top||3.6,fl=Math.max(0,1-z/top)*.27*NT+NT*sstep(1.05,.5,z)*.09,u2=s/fw,nk=.6+.4*P.day;   // warm floodlight from the ground at night, and the glow of the oil lamps along the plinth
    const put=(k,ch)=>{oR=w[0]*k*sh*nk+fl;oG=w[1]*k*sh*nk+fl*.72;oB=w[2]*k*sh*nk+fl*.42;oC=ch;if(k<.9){AR=w[0]*k;AG=w[1]*k;AB=w[2]*k;MAT=7}else MAT=k>1.1?5:0};
    if(b.tier===0){// the plinth: stone steps all round, a bright tread edge over a shaded riser
      const q=z/b.ht*(b.ht>.45?3:2),fq=q-Math.floor(q),j=(s*2.4)%1<.07;
      if(fq>.8)put(1.5,61);else if(fq<.18)put(.5,95);else put(j?.7:.95,j?124:-1);return}
    if(z>b.ht-.12){const k=((s*6)|0)%3,c=MARI[k],p=.4+.7*NT;oR=c[0]*p;oG=c[1]*p;oB=c[2]*p*.6;oC=111;AR=.36;AG=.2;AB=.03;MAT=7;return}
    if(b.tier===1){const zz=z*1.8/b.ht;   // a small shrine's hall is the same design, scaled
      if(Math.abs(u2-.5)<.14&&zz<1.32){// the doorway: a carved frame, and in the dark sanctum a small idol lit by a flickering lamp
        if(Math.abs(u2-.5)>.105||zz>1.24){put(zz>1.24?1.45:1.3,zz>1.24?61:((zz*14)|0)&1?124:35);return}
        const du=Math.abs(u2-.5)/.105,fk=NT*(.82+.18*Math.sin(time*7+s*3)*Math.sin(time*4.3)),lamp=fk*(1-du*.75)*sstep(1.15,.55,zz);
        let r=.02+lamp*.62,g=.015+lamp*.33,bb=.012+lamp*.1;oC=-1;
        if(zz>.55&&zz<1.02){const iz=(zz-.55)/.47,wd=iz<.14?.36:iz<.68?.25-.12*(iz-.14)/.54:iz<.9?.12:0;
          if(du<wd){const rim=du>wd-.06;r=r*.25+.03+(rim?fk*.32:0);g=g*.25+.02+(rim?fk*.18:0);bb=bb*.25+.015;oC=iz<.14?61:iz<.68?(rim?40:35):64}   // the idol: a plinth, a robed body and a crowned head, rim-lit by the lamp
          else if(iz>.86&&iz<.97&&du<.05){r=.06+fk*.75;g=.045+fk*.52;bb=.02+fk*.13;oC=94}   // the bright tip of the crown
          else{const hr=Math.hypot(du,(iz-.79)*1.5);if(Math.abs(hr-.3)<.05){r+=fk*.5+.02;g+=fk*.3+.015;bb+=fk*.07;oC=111}}}   // a full brass halo (prabhavali) round the head
        else if(zz<.62&&du<.5&&NT>.3){r+=fk*.5;g+=fk*.3;bb+=fk*.08;oC=42}   // the lamp itself
        oR=r;oG=g;oB=bb;AR=.03;AG=.025;AB=.02;MAT=7;return}
      // the pillared hall: carved pillars with capitals and bases, a deep gallery between them, a frieze above
      if(zz>1.56){if(zz>1.72){put(1.45,61);return}const f=((s*7)|0)&1;put(f?1.15:.72,f?35:111);return}
      const q=s/.78,fq=q-Math.floor(q);
      if(fq<.3){if(zz>1.43){put(1.45,61);return}if(zz<.64){put(1.35,61);return}put(((fq*24)|0)&1?1.2:1.02,124);return}
      const gk=1-.55*NT;oR=w[0]*.3*sh*gk+fl*.3+.015*NT;oG=w[1]*.3*sh*gk+fl*.22+.01*NT;oB=w[2]*.3*sh*gk+fl*.12+.008*NT;oC=58;AR=w[0]*.3;AG=w[1]*.3;AB=w[2]*.3;MAT=7;return}   // the gallery stays dark at night, so the pillars read
    // the upper tiers: horizontal mouldings and the edges of pilasters only (no window-like niches)
    const band=(z*1.5+b.tier*.37)%1,rib=(s/1.15)%1;
    if(band<.07)put(1.42,61);             // a carved moulding catching the light
    else if(band<.15)put(.48,45);         // the deep groove under it, in shadow
    else if(band<.19)put(1.2,95);         // a thin second moulding
    else if(rib<.06)put(1.22,124);        // the edge of a projecting pilaster
    else if(rib<.11)put(.62,58);          // its shadow side
    else put(.9+.2*rib,-1);               // stone, a little brighter toward the next projection
    return}
  // pagoda tier: white plaster band, red pillars, dark wood, heavy tiled roof edge on top
  if(z>b.ht-.22){oR=.06*sh;oG=.065*sh;oB=.08*sh;oC=z>b.ht-.08?95:61;AR=.08;AG=.085;AB=.1;MAT=7;return}
  const p=(s*1.6)%1;
  if(p<.16){oR=.42*sh;oG=.06*sh;oB=.04*sh;oC=124;AR=.42;AG=.07;AB=.05;MAT=7;return}
  if(z>b.ht-.5){oR=.28*sh;oG=.26*sh;oB=.22*sh;oC=58;AR=.31;AG=.3;AB=.27;MAT=7;return}
  if(b.tier===1&&z<.6&&p>.3&&p<.85){const k=.15+.6*NT;oR=.95*k;oG=.7*k;oB=.4*k;MAT=4;return}
  oR=w[0]*sh;oG=w[1]*sh;oB=w[2]*sh;oC=58;
}
function shadeRoof(b,X,Y){oC=-1;MAT=0;
  const lx=X-b.x0,ly=Y-b.y0,e=Math.min(lx,ly,b.w-lx,b.h-ly),w=b.wall;
  if(e<.1){if(b.crown&&b.sty!==1&&b.sty!==3){const c=b.crown,p=.75+.25*Math.sin(time*2+b.id);oR=c[0]*1.25*p;oG=c[1]*1.25*p;oB=c[2]*1.25*p;oC=61;MAT=3}
    else{oR=w[0]*1.7;oG=w[1]*1.7;oB=w[2]*1.7;oC=35;MAT=5}}
  else{const gx=Math.floor(lx*2.5),gy=Math.floor(ly*2.5),h=hsh3(b.id+77,gx,gy);
    if(b.sty>=2){const k=.55+.2*(((b.sty===2?ly:lx+ly)*5)%1);oR=w[0]*k;oG=w[1]*k;oB=w[2]*k;oC=b.sty===4?61:45}
    else if(e>.3&&h<.1&&b.sty===1){oR=oG=.06;oB=.07;oC=79;AR=.07;AG=.07;AB=.08;MAT=7}             // black plastic water tanks
    else if(e>.3&&h<.1){oR=oG=.3;oB=.33;oC=35;MAT=5}                                              // air-con boxes / water tanks
    else if(e>.3&&h<.14&&!b.sty){const c=b.wc;oR=c[0]*.7;oG=c[1]*.7;oB=c[2]*.7;oC=61;MAT=2}       // skylights
    else if(e>.3&&h<.15&&!b.sty){const on=Math.sin(time*3+gx+gy)>.5?1.4:.1;oR=on;oG=oB=on*.08;oC=111;MAT=3} // warning light
    else{const k=.55+.25*hsh3(b.id,Math.floor(lx*6),Math.floor(ly*6));oR=w[0]*k;oG=w[1]*k;oB=w[2]*k;oC=h>.6?58:46}}
  if(P.day>0&&MAT!==3){const sh=SI>.01&&shadowAt(X,Y,b.ht),li=P.amb*1.1+SI*SEL*(sh?0:1)*(CSK<1?.45+.55*cloudAt(X,Y):1);let r,g,bb;
    if(MAT===2){r=SKYH[0]*.6+oR*.3*NT;g=SKYH[1]*.6+oG*.3*NT;bb=SKYH[2]*.65+oB*.3*NT}
    else if(MAT===7){r=AR*2.6*li;g=AG*2.6*li;bb=AB*2.6*li}
    else{const a=MAT===5?3.4:2.6;r=w[0]*a*li;g=w[1]*a*li;bb=w[2]*a*li;if(MAT===5&&oC===35&&e>=.1){r=g=.8*li;bb=.84*li}}
    const d=P.day;oR+=(r-oR)*d;oG+=(g-oG)*d;oB+=(bb-oB)*d}
}
let FPD=0,FSR=0,FSG=0,FSB=0,FLK=0;
function floorSample(X,Y,lights){
  const gx=X*FGR,gy=Y*FGR,ix=Math.floor(gx),iy=Math.floor(gy),ax=gx-ix,ay=gy-iy,x0=pmod(ix,FGW),y0=pmod(iy,FGW),x1=(x0+1)%FGW,y1=(y0+1)%FGW;
  const a=(y0*FGW+x0)*5,b=(y0*FGW+x1)*5,c=(y1*FGW+x0)*5,d=(y1*FGW+x1)*5,w0=(1-ax)*(1-ay),w1=ax*(1-ay),w2=(1-ax)*ay,w3=ax*ay,G=FLG;
  FPD=G[a]*w0+G[b]*w1+G[c]*w2+G[d]*w3;
  if(lights){FSR=G[a+1]*w0+G[b+1]*w1+G[c+1]*w2+G[d+1]*w3;FSG=G[a+2]*w0+G[b+2]*w1+G[c+2]*w2+G[d+2]*w3;FSB=G[a+3]*w0+G[b+3]*w1+G[c+3]*w2+G[d+3]*w3;FLK=G[a+4]*w0+G[b+4]*w1+G[c+4]*w2+G[d+4]*w3}}
function shadeFloor(wx,wy,ox,oy,d){   // world position, and offset from the camera (no wrap-around needed for nearby things)
  const X=wx,Y=wy,lx=bmod(X),ly=bmod(Y),onV=lx<RD,onH=ly<RD;let refl,pd=false;oC=-1;
  if(onV||onH){
    const eV=lx<.45||lx>RD-.45,eH=ly<.45||ly>RD-.45,walk=onV&&onH?(eV&&eH):onV?eV:eH;
    if(walk){MAT=11;oR=oG=.07;oB=.085;refl=.16;const j=onV&&!onH?ly:lx;if((j*2.2)%1<.09){oR=oG=.11;oB=.13;oC=95}}
    else{MAT=10;oR=.03;oG=.034;oB=.048;refl=.3;
      if(!onH){if(Math.abs(lx-1.5)<.045&&(ly/1.2)%1<.5){oR=.42;oG=.36;oB=.1;oC=61;MAT=12}
        else if(((ly>RD+.15&&ly<RD+.95)||(ly>BS-.95&&ly<BS-.15))&&(lx*2.6)%1<.5){oR=oG=.26;oB=.28;oC=61;MAT=12}}
      else if(!onV){if(Math.abs(ly-1.5)<.045&&(lx/1.2)%1<.5){oR=.42;oG=.36;oB=.1;oC=61;MAT=12}
        else if(((lx>RD+.15&&lx<RD+.95)||(lx>BS-.95&&lx<BS-.15))&&(ly*2.6)%1<.5){oR=oG=.26;oB=.28;oC=61;MAT=12}}
    }
  }else{MAT=13;const t=((X*2|0)+(Y*2|0))&1;oR=oG=t?.055:.045;oB=t?.065:.055;refl=.2}
  floorSample(X,Y,NT>0);
  if(FPD>.63){pd=true;refl=.78;oR*=.45;oG*=.45;oB*=.55;if(oC===95)oC=-1}
  if(P.day>0){let a0,a1,a2;   // daylight: real surface colours lit by sun and sky, with building shadows
    if(MAT===12){if(oR>.3){a0=.85;a1=.72;a2=.2}else a0=a1=a2=.85}
    else if(MAT===11){a0=a1=oC===95?.34:.43;a2=a0*.97}
    else if(MAT===13){a0=a1=oR>.05?.35:.3;a2=a0*.96}
    else{a0=a1=.27;a2=.29}
    if(pd){a0*=.45;a1*=.45;a2*=.5}
    if(WT.wet){a0*=.7;a1*=.7;a2*=.72}
    const ft=CITY.floorTint;if(ft&&MAT!==12){a0*=ft[0];a1*=ft[1];a2*=ft[2]}
    const su=SI*SEL*(SI>.01&&shadowAt(X,Y,0)?0:1)*(CSK<1?.45+.55*cloudAt(X,Y):1),am=P.amb,d=P.day;
    oR+=(a0*(am*.86+su*P.sun[0])-oR)*d;oG+=(a1*(am*.92+su*P.sun[1])-oG)*d;oB+=(a2*(am*1.05+su*P.sun[2])-oB)*d}
  // fallen petals: small and scattered, so near the camera they stay petals instead of big pink bricks
  if(WT.petals){const px18=Math.floor(X*18),py18=Math.floor(Y*18);if(hsh(px18,py18)<.05){const k=.3+.35*P.day;oR+=k*.9;oG+=k*.42;oB+=k*.55;oC=hsh(px18+1,py18)<.5?44:39}}
  // lamp pools and shop windows spilling coloured light onto the pavement (baked, scaled by how dark it is)
  if(NT>0){const kk=FLK*NT;oR+=kk+FSR*NT;oG+=kk*.7+FSG*NT;oB+=kk*.38+FSB*NT}
  // headlight beams ahead of cars, red glow behind them
  if(d<27)for(let q=0;q<HLn;q+=4){const ax=ox-HL[q],ay=oy-HL[q+1];if(ax>6||ax<-6||ay>6||ay<-6)continue;const a=ax*HL[q+2]+ay*HL[q+3];
    if(a<-1.7||a>5.5)continue;const l=Math.abs(ax*HL[q+3]-ay*HL[q+2]);
    if(a>.5){const b=a-.5,w=.22+b*.22;if(l<w){const k=(1-b/5)*(1-l/w)*.42*HK;oR+=k;oG+=k*.95;oB+=k*.8}}
    else if(a<-.5&&l<.3){const k=(1-(-a-.5)/1.2)*(1-l/.3)*.3*HK;oR+=k;oG+=k*.05;oB+=k*.06}}
  return refl;
}

/* ---------- city renderer: one ray per column through the building grid, then sky and wet streets ---------- */
function renderCity(){
  SBb=null;
  for(let c=0;c<cols;c++){FCR[c]=FOG[0];FCG[c]=FOG[1];FCB[c]=FOG[2]}
  signFlicker();const shOn=SI>.01&&P.day>0;
  // walls: one ray per column, front to back, every building it passes
  for(let x=0;x<cols;x++){
    const cx=CX[x],dx=fx+rx*cx,dy=fy+ry*cx;let mx=Math.floor(px),my=Math.floor(py);
    const ddx=Math.abs(1/dx),ddy=Math.abs(1/dy),sx=dx<0?-1:1,sy=dy<0?-1:1;
    let sdx=dx<0?(px-mx)*ddx:(mx+1-px)*ddx,sdy=dy<0?(py-my)*ddy:(my+1-py)*ddy,clip=rows,fb=-1,t=0,side=0,inB=null;
    let wxm=((mx%WN)+WN)%WN,wym=((my%WN)+WN)%WN;   // the wrapped window cell, stepped along with the ray
    for(let st=0;st<240&&clip>0;st++){
      if(sdx<sdy){t=sdx;sdx+=ddx;mx+=sx;side=0;wxm+=sx;if(wxm>=WN)wxm-=WN;else if(wxm<0)wxm+=WN}else{t=sdy;sdy+=ddy;my+=sy;side=1;wym+=sy;if(wym>=WN)wym-=WN;else if(wym<0)wym+=WN}
      if(t>MAXD)break;
      const ci=wym*WN+wxm,bid=MH[ci]>0?MB[ci]:-1;
      if(inB&&bid!==inB.ix){ // leaving a building: if we look down on it, paint its roof
        if(EYE>inB.ht){const hh=EYE-inB.ht,r0=Math.max(0,Math.ceil(hor+hh*fR/t-.5));
          for(let r=r0;r<clip;r++){const tr=hh*fR/(r+.5-hor),f2=1-Math.exp(-tr*.045),i=r*cols+x;shadeRoof(inB,px+dx*tr,py+dy*tr);
            CR[i]=oR+(FOG[0]-oR)*f2;CG[i]=oG+(FOG[1]-oG)*f2;CB[i]=oB+(FOG[2]-oB)*f2;CH[i]=oC;Z[i]=tr;K[i]=1}
          if(r0<clip)clip=r0}
        inB=null;if(clip<=0)break}
      if(bid<0||(inB&&bid===inB.ix))continue;
      const b=BLD[bid];inB=b;let face,s,fw;
      if(side===0){face=sx>0?0:1;s=py+t*dy-b.y0;fw=b.h;if(face===1)s=fw-s}
      else{face=sy>0?2:3;s=px+t*dx-b.x0;fw=b.w;if(face===2)s=fw-s}
      const u=s/fw,sg=b.sg;let top=b.ht;
      if(sg&&sg.k==='r'&&sg.face===face&&u>=sg.u0&&u<=sg.u1)top=sg.v1;
      if(b.ant&&Math.abs(u-.5)<.02)top=Math.max(top,b.ht+2.2);
      const inv=fR/t,yT=hor+(EYE-top)*inv,yB=hor+EYE*inv;if(fb<0)fb=yB;
      const r0=Math.max(0,Math.ceil(yT-.5)),r1=Math.min(clip,Math.ceil(yB-.5));
      if(r0<r1){const fo=1-Math.exp(-t*.045);HX=px+dx*t+FN[face][0]*.06;HY=py+dy*t+FN[face][1]*.06;SHH=shOn?shadowH(HX,HY):-1;CLW=CSK<1?.45+.55*cloudAt(HX,HY):1;
        wallCol(b,face,u,fw);const f0=FOG[0],f1=FOG[1],f2=FOG[2];
        for(let r=r0;r<r1;r++){shadeWall(b,face,u,s,fw,EYE-(r+.5-hor)/inv);const i=r*cols+x;
          CR[i]=oR+(f0-oR)*fo;CG[i]=oG+(f1-oG)*fo;CB[i]=oB+(f2-oB)*fo;CH[i]=oC;Z[i]=t;K[i]=1}
        clip=r0}
    }
    FB[x]=fb<0?hor:fb;
  }
  // cars close enough to light the road
  HLn=0;for(const c of cars){if(HLn>=HL.length)break;const wx=c.ax===0?c.pos:c.lane,wy=c.ax===0?c.lane:c.pos;let dx=wx-px,dy=wy-py;
    if(dx*dx+dy*dy>400)continue;HL[HLn++]=dx;HL[HLn++]=dy;HL[HLn++]=c.ax===0?c.dir:0;HL[HLn++]=c.ax===0?0:c.dir}
  // sky and wet streets. Distance, fog and the Fresnel mirror factor are the same all along a row of the street
  const wref=WT.refl*(CITY.reflK||1),E2=EYE*EYE;
  for(let r=0;r<rows;r++){const dyr=r+.5-hor;let d=0,fo=0,F=0;
    if(dyr>.05){d=EYE*fR/dyr;fo=1-Math.exp(-d*.045);const q=1-EYE/Math.sqrt(E2+d*d),q2=q*q;F=.3+.7*q2*q2*q}
    for(let x=0;x<cols;x++){const i=r*cols+x;if(K[i])continue;
      if(dyr<=.05){skyCell(x,r,-dyr/fR);CR[i]=oR;CG[i]=oG;CB[i]=oB;CH[i]=oC;K[i]=4;continue}
      if(d>MAXD){if(SKY_T>1){farCity(i,x,r,d)}else{CR[i]=FOG[0];CG[i]=FOG[1];CB[i]=FOG[2]}K[i]=2;Z[i]=d;continue}
      const cx=CX[x],ox=(fx+rx*cx)*d,oy=(fy+ry*cx)*d,wx=px+ox,wy=py+oy,refl=shadeFloor(wx,wy,ox,oy,d)*wref;
      let fr=oR,fg=oG,fbb=oB,ch=oC;if(WT.snow){const sn=.07+.4*P.day;fr+=sn;fg+=sn*1.04;fbb+=sn*1.12}const fb=FB[x],mr=Math.floor(2*fb-(r+.5));
      if(mr>=0&&mr<r){let mx=x;const wob=SINT[((time*2.3+r*1.9+wx*2.1)*SINK|0)&4095];if(wob>.8)mx=Math.min(cols-1,x+1);else if(wob<-.8)mx=Math.max(0,x-1);
        const j=mr*cols+mx;
        // Fresnel (F, per row): wet asphalt mirrors more at grazing angles (far away) than straight down
        if(K[j]===1){const s=refl*F*1.15;fr+=CR[j]*s;fg+=CG[j]*s;fbb+=CB[j]*s;if(refl>.5&&CR[j]+CG[j]+CB[j]>.5)ch=126}
        else if(K[j]===4){fr+=CR[j]*refl*.5*F;fg+=CG[j]*refl*.5*F;fbb+=CB[j]*refl*.5*F}}
      if(WT.wet&&d<16&&hsh3(x,r,(time*9|0)+x*13)>.988){fr+=.3;fg+=.38;fbb+=.5;ch=hsh(x,r)>.5?111:46}
      CR[i]=fr+(FOG[0]-fr)*fo;CG[i]=fg+(FOG[1]-fg)*fo;CB[i]=fbb+(FOG[2]-fbb)*fo;CH[i]=ch;K[i]=2;Z[i]=d}
  }
  // street lamps, cars, people
  const bx=Math.floor(px/BS),by=Math.floor(py/BS);
  const cone=(WT.dens>0&&!WT.petals?1:.35)*NT;
  for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++)for(const L of blockLamps(blockData(bx+i,by+j))){const lx=(bx+i)*BS+L[0],ly=(by+j)*BS+L[1];drawSprite(lx,ly,.3,0,1.1,lampSample,false);lampCone(lx,ly,cone)}
  for(const c of cars){const wx=c.ax===0?c.pos:c.lane,wy=c.ax===0?c.lane:c.pos;let dx=px-wx,dy=py-wy;
    const dl=Math.hypot(dx,dy)||1;if(dl>MAXD)continue;const cdx=c.ax===0?c.dir:0,cdy=c.ax===0?0:c.dir,cv2=(cdx*dx+cdy*dy)/dl,kk=c.k;spr=c;
    if(Math.abs(cv2)>.72){c.view=0;c.facing=cv2>0;drawSprite(wx,wy,kk.fw,0,kk.h,carSample,true)}
    else{c.view=1;c.mir=(cdx*rx+cdy*ry)<0;drawSprite(wx,wy,kk.sw,0,kk.h,carSample,true)}}
  for(const p of peds){const wx=p.ax===0?p.pos:p.lane,wy=p.ax===0?p.lane:p.pos;spr=p;const f=Math.floor(Math.abs(p.pos)*7)&1,dep=(wx-px)*fx+(wy-py)*fy,hd=dep>.2&&.46*fR>15.4*dep;   // close up: a face, arms, a sari border
    p.bm=hd?(p.umb?p.fuH[f]:p.frH[f]):(p.umb?p.fu[f]:p.fr[f]);drawSprite(wx,wy,p.umb?.32:.2,0,p.umb?.6:.46,pedSample,false)}
  for(const f of flyers){const wx=f.ax===0?f.pos:f.lane,wy=f.ax===0?f.lane:f.pos,s=Math.sign(f.spd);spr=f;
    f.mir=((f.ax===0?s:0)*rx+(f.ax===0?0:s)*ry)<0;drawSprite(wx,wy,1.3,f.alt,.36,flySample,false)}
  for(const ct of cats){if(ct.found)continue;let dx=ct.x-px,dy=ct.y-py;spr=ct;
    if(dx*fx+dy*fy>7)drawSprite(ct.x,ct.y,.08,.12,.04,eyeSample,false);else drawSprite(ct.x,ct.y,.24,0,.21,catSample,false)}
  if(CITY.style!=='neon')drawCityExtras();
  // steam from street vents
  if(CITY.steam)for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++)for(let v=0;v<2;v++){const hv=hsh(bx+i+999,(by+j)*2+v);if(hv<.5)continue;
    const vx=(bx+i)*BS+(v?6.2:1.5),vy=(by+j)*BS+(v?1.5:6.2);
    for(let k=0;k<5;k++){const a=(time*.3+k/5+hv*7)%1;drawPuff(vx+a*.5,vy,.3+a*.7,.15+a*1.1,(1-a)*Math.min(1,a*4)*.22)}}
}
/* past the last street we draw (seen from the drone) the bazaar and Tokyo keep going: hazy far roofs by day, and at night
   a city that glows on to the horizon: warm haze, lit streets, and a carpet of windows and lanterns */
const FARC={2:[[1,.74,.42],[1,.6,.28],[.95,.9,.8]],3:[[1,.8,.52],[1,.34,.2],[1,.62,.32]]};
function farCity(i,x,r,d){const s=1-MAXD/d,dd=P.day,k=SKY_T===3?.74:.8,m=.55+.45*dd,n=NT;
  let sr=FOG[0]*k*m+.012*n,sg=FOG[1]*k*m+.01*n,sb=FOG[2]*k*(.6+.4*dd)+.02*n,ch=32;
  const h=hsh(Math.floor(SKA2[x]*300),Math.floor(Math.log(d)*36));
  if(dd>.5&&h<.25)ch=58;
  if(n>.05){const de=(r+.5-hor)/fR,hz=Math.exp(-de*16),gc=SKY_T===2?.92:.85;
    sr+=.085*n*(.35+hz);sg+=.085*n*(.35+hz)*(SKY_T===2?.58:.45);sb+=.085*n*(.35+hz)*(SKY_T===2?.26:.3);
    if(d<190){const cx=CX[x],wx=px+(fx+rx*cx)*d,wy=py+(fy+ry*cx)*d,lx=bmod(wx),ly=bmod(wy);   // the streets, still lit
      if(lx<RD||ly<RD){const f=(1-d/190)*.16*n;sr+=f;sg+=f*.66*gc;sb+=f*.3;if(h>.55&&h<.75)ch=46}}
    if(n>.2&&h<.2*n){const C=FARC[SKY_T][(h*97|0)%3],w=(.22+h*1.4)*n*(.4+.6*s);sr+=C[0]*w;sg+=C[1]*w;sb+=C[2]*w;ch=h<.05?39:46}}
  CR[i]=FOG[0]+(sr-FOG[0])*s;CG[i]=FOG[1]+(sg-FOG[1])*s;CB[i]=FOG[2]+(sb-FOG[2])*s;CH[i]=ch}
function near(o,lim){let dx=o.x-px,dy=o.y-py;return dx*dx+dy*dy<lim*lim}
/* a billboard pulled toward the camera by s units: used for eaves, which hang in front of their tier */
function towardCam(o,s){let dx=px-o.x,dy=py-o.y;const d=Math.hypot(dx,dy);if(d<=s+.3)return false;TCX=o.x+dx/d*s;TCY=o.y+dy/d*s;return true}
let TCX=0,TCY=0;
function drawCityExtras(){
  for(const c of COWS){spr=c;const wx=c.ax===0?c.pos:c.lane,wy=c.ax===0?c.lane:c.pos,s=c.spd<0?-1:1,dx=wx-px,dy=wy-py,d=Math.hypot(dx,dy)||1;
    c.rot=c.ax===0?(s>0?0:Math.PI):(s>0?Math.PI/2:-Math.PI/2);c.f=c.stop>0?0:Math.floor(Math.abs(c.pos)*9)&1;
    const cv=-(Math.cos(c.rot)*dx+Math.sin(c.rot)*dy)/d,ac=Math.abs(cv);   // facing you, walking away, or seen from the side
    const side=()=>{c.view=0;c.mir=((c.ax===0?s:0)*rx+(c.ax===0?0:s)*ry)>0;drawSprite(wx,wy,.8,0,.44,cowSample,false)},end=()=>{c.view=cv>0?1:2;c.mir=false;drawSprite(wx,wy,.34,0,.46,cowSample,false)};
    if(ac<.64)side();else if(ac<.8){SPRDM=1;SPRDT=1-(ac-.64)/.16;side();SPRDM=2;end();SPRDM=0}else end()}
  for(const t of CTREES){if(!near(t,MAXD)||near(t,1.6))continue;spr=t;const dx=t.x-px,dy=t.y-py,dep=dx*fx+dy*fy;t.bm=dep>.2&&1.85*t.s/dep*fR>CHERRY.length*1.1?CHERRY_HD:CHERRY;drawSprite(t.x,t.y,1.45*t.s,0,1.85*t.s,cherrySample,false)}
  for(const v of VENDS){if(!near(v,MAXD))continue;spr=v;drawSprite(v.x,v.y,.26,0,.46,vendSample,true)}
  for(const l of LANTS){const dx=l.x-px,dy=l.y-py;if(dx*dx+dy*dy>1600||dx*fx+dy*fy<.2)continue;spr=l;drawSprite(l.x,l.y,.24,l.z,.34,lantSample,true)}
  for(const t of TORIIS){if(!near(t,MAXD+4))continue;spr=t;const dx=t.x-px,dy=t.y-py,d=Math.hypot(dx,dy)||1,fs=-(dx*SX+dy*SY)/d;
    TLI=(P.amb+SI*((.25+.75*Math.max(0,fs))*CEL+.35*SEL))*1.9+.1;TGL=NT*.1;drawSprite(t.x,t.y,1.9,0,1.55,toriiSample,false)}
  for(const t of SHIKS){if(!near(t,MAXD+12))continue;spr=t;drawSprite(t.x,t.y,t.w,t.z,t.h,shikSample,false)}
  for(const t of DOMES){if(!near(t,MAXD+12))continue;spr=t;drawSprite(t.x,t.y,t.w,t.z,t.h,domeSample,false)}
  for(const t of BANYANS){if(!near(t,MAXD+10))continue;spr=t;drawSprite(t.x,t.y,t.w,t.z,t.h,banyanSample,false)}
  for(const c of CARTS){if(!near(c,MAXD))continue;spr=c;drawSprite(c.x,c.y,.85,0,.48,cartSample,false)}
  for(const e of EAVES){if(!near(e,MAXD+6)||!towardCam(e,e.w*.5-.55))continue;spr=e;drawSprite(TCX,TCY,e.w,e.z-.22,.5+e.w*.03,eaveSample,false)}
  for(const t of SPIRES){if(!near(t,MAXD+8))continue;spr=t;drawSprite(t.x,t.y,.62,t.z,3.5,spireSample,false)}
  for(const f of FLAGS){if(!near(f,MAXD+12))continue;spr=f;drawSprite(f.x,f.y,3.2,f.z,1.8,flagSample,false)}
  for(const b of BELLS){if(!near(b,30))continue;spr=b;drawSprite(b.x+Math.sin(time*1.7+b.ph)*.02,b.y,.17,b.z,.22,bellSample,false)}
  const dR=state.drone?60:28;for(const d of DIYAS){if(!near(d,dR))continue;spr=d;drawSprite(d.x,d.y,.13,d.z,.17,diyaSample,true)}   // seen from the drone the lamps still twinkle round the temples
  const wc=.012+.02*NT;
  for(const w of WIRES){let dx=(w.x1+w.x2)*.5-px,dy=(w.y1+w.y2)*.5-py;if(dx*dx+dy*dy>1600)continue;drawWire(w,wc,wc,wc*1.15)}
}

/* ---------- city simulation ---------- */
const solid=(x,y)=>MH[wi(Math.floor(x),Math.floor(y))]>(state.drone?8.2:0);
function findFree(){const ix=Math.floor(px),iy=Math.floor(py);if(MH[wi(ix,iy)]<=0)return;
  for(let r=1;r<24;r++)for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){if(Math.max(Math.abs(i),Math.abs(j))!==r)continue;const n=wi(ix+i,iy+j);
    if(MH[n]<=0&&reach[n]){px=ix+i+.5;py=iy+j+.5;return}}}
function tryMove(nx,ny){const r=.18;
  if(!solid(nx-r,py-r)&&!solid(nx+r,py-r)&&!solid(nx-r,py+r)&&!solid(nx+r,py+r))px=nx;
  if(!solid(px-r,ny-r)&&!solid(px+r,ny-r)&&!solid(px-r,ny+r)&&!solid(px+r,ny+r))py=ny}
function cineStartCity(){
  const lx=((px%BS)+BS)%BS,ly=((py%BS)+BS)%BS;let ax;
  if(lx<RD&&ly>=RD)ax=1;else if(ly<RD&&lx>=RD)ax=0;else if(lx<RD&&ly<RD)ax=Math.abs(Math.cos(yaw))>Math.abs(Math.sin(yaw))?0:1;
  else{px=Math.floor(px/BS)*BS+1.5;py=Math.floor(py/BS)*BS+7;ax=1}
  cine.ax=ax;cine.dir=ax===0?(Math.cos(yaw)>=0?1:-1):(Math.sin(yaw)>=0?1:-1);
  cine.lat=Math.floor((ax===0?py:px)/BS)*BS+laneOff(ax,cine.dir);cine.lastI=-99;cine.on=true;
}
function cineCity(dt){
  const sp=state.drone?3.2:1.3;if(cine.ax===0){px+=cine.dir*sp*dt;py+=(cine.lat-py)*Math.min(1,dt*1.5)}else{py+=cine.dir*sp*dt;px+=(cine.lat-px)*Math.min(1,dt*1.5)}
  const along=cine.ax===0?px:py,la=((along%BS)+BS)%BS,iid=Math.floor(along/BS);
  if(la>1.2&&la<1.8&&iid!==cine.lastI){cine.lastI=iid;const r=Math.random();
    if(r<.45){const hx=cine.ax===0?cine.dir:0,hy=cine.ax===1?cine.dir:0,nx=r<.22?-hy:hy,ny=r<.22?hx:-hx,base=Math.floor(along/BS)*BS;
      cine.ax=nx!==0?0:1;cine.dir=nx!==0?nx:ny;cine.lat=base+laneOff(cine.ax,cine.dir);cine.lastI=Math.floor((cine.ax===0?px:py)/BS)}}
  const ty=cine.ax===0?(cine.dir>0?0:Math.PI):(cine.dir>0?Math.PI/2:-Math.PI/2);yaw+=wrapA(ty-yaw)*Math.min(1,dt*1.8);
  pitch+=((state.drone?-.2:.05)+.03*Math.sin(time*.21)-pitch)*Math.min(1,dt*.8);if(!state.drone)bob+=dt*7;
}
let CLPX0=1e9,CLPY0=1e9;
function updateCity(dt){
  // a long jump: put the people, cars and cows around the new place at once, instead of only far away as things fall behind
  if(CLPX0<1e8&&(Math.abs(px-CLPX0)>20||Math.abs(py-CLPY0)>20)){streamCity(false);for(const c of cars)carSpawn(c,true);for(const p of peds)pedSpawn(p,true);for(const f of flyers)flySpawn(f,true);for(const c of COWS)cowSpawn(c,true)}
  CLPX0=px;CLPY0=py;
  streamCity(false);cityBake(started||cine.on?2:5,74);
  for(const c of cars){let target=c.spd;const pl=c.ax===0?py:px,pa=c.ax===0?px:py;if(c.hk>0)c.hk-=dt;
    if(Math.abs(pl-c.lane)<.5){const g=(pa-c.pos)*c.dir;if(g>-.3&&g<2.2){target=0;if(started&&!cine.on&&c.v>1.2&&!(c.hk>0)){c.hk=3;honk(.07)}}}
    for(const o of cars){if(o===c||o.ax!==c.ax||o.dir!==c.dir||Math.abs(o.lane-c.lane)>.1)continue;const g=(o.pos-c.pos)*c.dir;if(g>0&&g<c.k.gap)target=0}
    c.v+=(target-c.v)*Math.min(1,dt*(target<c.v?4:1.2));c.pos+=c.v*c.dir*dt;
    if(Math.abs((c.ax===0?c.pos:c.lane)-px)>64||Math.abs((c.ax===0?c.lane:c.pos)-py)>64)carSpawn(c,false)}
  for(const p of peds){p.pos+=p.spd*dt;p.x=p.ax===0?p.pos:p.lane;p.y=p.ax===0?p.lane:p.pos;if(Math.abs(p.x-px)>52||Math.abs(p.y-py)>52)pedSpawn(p,false)}
  for(const f of flyers){f.pos+=f.spd*dt;if(Math.abs((f.ax===0?f.pos:f.lane)-px)>90||Math.abs((f.ax===0?f.lane:f.pos)-py)>90)flySpawn(f,false)}
  for(const c of COWS){if(Math.abs((c.ax===0?c.pos:c.lane)-px)>56||Math.abs((c.ax===0?c.lane:c.pos)-py)>56){cowSpawn(c,false);continue}
    if(c.stop>0){c.stop-=dt;continue}c.pos+=c.spd*dt;if(Math.random()<dt*.06)c.stop=3+Math.random()*8;if(Math.random()<dt*.02)c.spd=-c.spd}
}
/* city minimap rows */
function cityMap(g,RX,RY){const ix=Math.floor(px),iy=Math.floor(py);
  for(let j=-RY;j<=RY;j++){const row=[];for(let i=-RX;i<=RX;i++)row.push(MH[wi(ix+i,iy+j*2)]>0||MH[wi(ix+i,iy+j*2+1)]>0?'#':' ');g.push(row)}}
