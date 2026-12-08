/* Neon Rain - the eight worlds. City worlds are a style for the endless city generator (city.js); terrain worlds are generated
   chunk by chunk from their seed (gen.js: heights, materials, features, things) and streamed in around the player (stream.js). */
const WORLDS=[
/* ---------------- 1. Neon City ---------------- */
{nm:'Neon City',desc:'The original: cyberpunk rain, neon signs, flying cars',type:'city',key:'neon',seed:20261205,time:0,weather:0,start:[50.55,64.5,-Math.PI/2],
 city:{style:'neon',skyline:1,steam:true,lines:LINES.slice()}},
/* ---------------- 2. India Bazaar ---------------- */
{nm:'India Bazaar',desc:'Pastel walls, painted shop boards, autos, cows, temples',type:'city',key:'bazaar',seed:7719,time:2,weather:3,start:[74.5,38.4,-2.92,.2],
 city:{style:'bazaar',skyline:2,skins:[[.3,.19,.12],[.36,.23,.15],[.26,.16,.1],[.4,.27,.18]],steam:false,floorTint:[1.14,1.03,.86],reflK:.45,landmarks:[{bx:4,by:2,kind:'temple'},{bx:2,by:6,kind:'temple'}],
  walls:[[.34,.17,.25],[.1,.27,.26],[.35,.2,.06],[.3,.21,.1],[.23,.29,.11],[.17,.25,.33],[.31,.29,.25],[.2,.3,.24],[.25,.2,.31],[.33,.12,.1]],
  winc:[[1,.78,.45],[.9,.95,1],[1,.62,.3]],shut:[[.18,.2,.24],[.1,.2,.14],[.24,.24,.25],[.1,.14,.26]],
  rails:[[.32,.32,.31],[.06,.22,.1],[.06,.12,.3],[.3,.06,.05],[.05,.05,.05],[.33,.27,.05]],
  boards:[[[.29,.04,.05],[.33,.33,.32],[.31,.26,.05]],[[.34,.27,.03],[.02,.02,.02],[.26,.05,.03]],[[.04,.1,.29],[.33,.33,.32],[.31,.26,.05]],
    [[.04,.2,.08],[.33,.33,.31],[.32,.27,.05]],[[.32,.32,.31],[.29,.03,.03],[.05,.1,.29]],[[.35,.15,.02],[.04,.08,.26],[.33,.33,.31]]],
  words:['CHAI','SWEETS','PAAN','MOBILE','TAILOR','DHABA','JUICE','KIRANA','MEDICAL','LASSI','SAREES','TIFFIN','FARSAN','KHAMAN','THALI','CHEMIST','JAI AMBE STORES','PAN HOUSE'],
  cars:[[.85,.85,.82],[.6,.6,.62],[.7,.12,.1],[.15,.25,.6],[.12,.12,.13]],buses:[[.75,.15,.1],[.15,.3,.65],[.85,.45,.1]],
  coats:[[.45,.08,.22],[.47,.25,.04],[.08,.3,.15],[.42,.4,.33],[.1,.17,.42],[.4,.06,.06],[.45,.38,.06],[.44,.44,.42],[.28,.1,.38]],umbs:[[.1,.1,.12],[.12,.2,.5]],umbP:.12,
  lines:['chai is ready, come come!','fresh jalebi, very hot','have you seen a cat?','the cow has right of way','only ten rupees, sir','mind the auto-rickshaw','my cousin sells mobiles','wait... is everything made of letters?','i heard meowing near the temple','cats love the sweet shop']}},
/* ---------------- 3. Tokyo Lanes ---------------- */
{nm:'Tokyo Lanes',desc:'Lanterns, paper windows, a pagoda and falling petals',type:'city',key:'tokyo',seed:3141,time:0,weather:4,start:[48.6,51.6,-.86,.15],
 city:{style:'tokyo',skyline:3,skins:[[.46,.36,.28],[.43,.33,.25],[.5,.39,.31]],steam:true,landmarks:[{bx:4,by:3,kind:'pagoda'}],
  walls:[[.13,.08,.055],[.1,.07,.05],[.16,.11,.07],[.09,.08,.08],[.14,.1,.08]],winc:[[1,.82,.55],[1,.75,.45],[1,.88,.66]],
  noren:[[.1,.15,.42],[.55,.08,.06],[.45,.43,.4],[.06,.06,.07]],crowns:[[1,.2,.12],[1,.45,.12]],
  neon:[[1,.25,.2],[1,.85,.5],[1,.95,.9],[1,.6,.15],[.95,.3,.45],[.4,.85,1]],
  words:['RAMEN','SUSHI','SAKE','UDON','IZAKAYA','TEA','MANGA','KARAOKE','BAR','HOTEL','GYOZA','SOBA'],
  cars:[[.08,.08,.09],[.82,.82,.8],[.55,.7,.2],[.6,.6,.62],[.4,.08,.08]],
  coats:[[.4,.08,.12],[.08,.12,.35],[.35,.3,.25],[.1,.1,.12],[.45,.2,.3],[.2,.3,.2]],umbs:[[.75,.12,.1],[.12,.18,.45],[.6,.6,.62]],umbP:.3,
  lines:['irasshaimase!','the ramen here is the best','have you seen a cat?','the petals are falling again','last train is at midnight','cats sleep by the pagoda','wait... is everything made of letters?','i heard a meow in the alley','karaoke later?','mind the taxi']}},
/* ---------------- 4. Snow Peaks ---------------- */
{nm:'Snow Peaks',desc:'Alpine ridges, pine forests, a frozen lake, cosy chalets',type:'terrain',key:'snow',seed:4401,time:2,weather:2,wl:9,ice:true,ocK:.4,
 fogD:.003,tmax:330,haze:[.62,.76,1.02],water:[.6,.7,.8],deep:[.5,.6,.72],clar:.2,mapH:60,catR:110,start:[256,306,-Math.PI/2],
 cine:{cx:256,cy:262,r:96,alt:36,spd:5.5,look:.95,pitch:-.12},
 lines:['the lake froze last night','did you see the chalet fire?','have you seen a cat?','the snow is perfect today','i heard meowing by the pines','wait... is everything made of letters?'],},
/* ---------------- 5. Green Valley ---------------- */
{nm:'Green Valley',desc:'Summer meadows, a blue lake, a farm, cows and sheep',type:'terrain',key:'valley',seed:5512,time:2,weather:3,wl:7,mirror:.3,
 fogD:.0033,tmax:320,haze:[.6,.74,1.02],water:[.1,.3,.42],deep:[.03,.1,.2],clar:.45,mapH:45,catR:110,foam:.25,foamK:9,foamS:1.2,start:[252,301,-1.62,-.02],
 cine:{cx:256,cy:268,r:90,alt:28,spd:5,look:.95,pitch:-.11},
 lines:['the cows are happy today','fresh milk at the farm','have you seen a cat?','the lake is so clear','i heard meowing by the barn','wait... is everything made of letters?','the sheep keep running off'],},
/* ---------------- 6. Norway Fjord ---------------- */
{nm:'Norway Fjord',desc:'Steep dark walls, red cabins, boats and the northern lights',type:'terrain',key:'fjord',seed:6623,time:0,weather:3,wl:8,aurora:true,nightH:[.03,.06,.12],mirror:.6,
 fogD:.003,tmax:320,haze:[.62,.76,1.02],water:[.07,.2,.22],deep:[.02,.05,.08],clar:.3,wave:.55,mapH:55,catR:150,foam:.12,foamK:14,foamS:1,start:[262,350,-1.62,.1],
 cine:{cx:256,cy:252,r:60,alt:7,spd:5,look:1.25,pitch:-.03},
 lines:['the lights are dancing tonight','the fjord is so still','have you seen a cat?','my boat is the red one','i heard meowing by the cabins','wait... is everything made of letters?'],},
/* ---------------- 7. Egypt ---------------- */
{nm:'Egypt',desc:'Dunes, the pyramids of Giza, the Sphinx, camels, an oasis',type:'terrain',key:'egypt',seed:2560,time:2,weather:3,wl:2,shimmer:true,ripples:true,sheen:true,
 fogD:.0021,tmax:330,haze:[.98,.86,.72],water:[.12,.42,.42],deep:[.05,.2,.25],clar:.5,mapH:30,catR:120,foam:.1,foamK:12,foamS:1,start:[336,312,-2.5],
 cine:{cx:262,cy:274,r:96,alt:26,spd:5,look:1.12,pitch:-.1},
 lines:['the pyramids are older than writing','did the sphinx just blink?','have you seen a cat? the old gods loved cats','too hot for walking','i heard meowing by the oasis','camel ride? very cheap','wait... is everything made of letters?'],},
/* ---------------- 8. Tropical Beach ---------------- */
{nm:'Tropical Beach',desc:'Island sunset, turquoise shallows, palms, huts and sailboats',type:'terrain',key:'beach',seed:8834,time:3,weather:3,wl:6,mirror:.15,
 fogD:.003,tmax:285,haze:[.75,.8,1],water:[.08,.55,.56],deep:[.02,.14,.32],clar:.55,mapH:26,catR:110,foam:1.4,foamK:4.2,foamS:1.6,start:[182,262,3.25],
 cine:{cx:256,cy:256,r:132,alt:15,spd:6,look:1.15,pitch:-.08},
 lines:['the water is so warm','look at that sunset','have you seen a cat?','coconut water, fresh!','i heard meowing by the huts','wait... is everything made of letters?','the sailboats come back at dusk'],}
];

/* ---------- switching worlds ----------
   A city world is built at once (a few hundred small blocks). A terrain world starts streaming: the generation workers
   make the chunks around the start, nearest first, and the world is shown as soon as everything in view is there */
function setWorld(i){
  WIX=i;WORLD=WORLDS[i];const wd=WORLD;TERR=wd.type==='terrain';
  found=0;playT=0;celeb=0;FW.length=0;thunderAt=flick2=-1;flash=0;RAINB=0;lastWetT=-1e9;flockW='';
  if(TM!==4){TM=wd.time;const T0=TIMES[TM];for(const k in T0)P[k]=Array.isArray(T0[k])?T0[k].slice():T0[k]}   // Auto keeps running across worlds
  WI=wd.weather;WT=WEATHERS[WI];
  px=wd.start[0];py=wd.start[1];yaw=wd.start[2];pitch=wd.start[3]||.04;lastYaw=yaw;WS=1e9;
  if(TERR){
    TER={wd,wl:wd.wl,ice:!!wd.ice,maxH:wd.wl+40,t0:time};FOGD=wd.fogD;TFAR=wd.tmax;MAXD=TFAR;EYE=.45;CZ=wd.wl+EYE;
    placeCatsT(wd);LINES=wd.lines;PEDS=[];TPEOPLE=[];
    TS.onReady=()=>{if(!canStand(px,py))findFreeT();CZ=groundAt(px,py)+(state.drone?14:EYE);if(cine.on)cineStart();
      if(pendToast){toast(pendToast);pendToast=''}};
    tsStart(wd);
  }else{
    TER=null;TS.W=null;TS.ready=false;TS.ep++;   // late chunks of the terrain world we left are ignored
    genCity(wd);FOGD=.045;
    EYE=state.drone?8.5:.45;MAXD=46+(EYE-.45)*2.4;CZ=EYE;if(P.si>0)buildShadows(P.az,P.el);
    cityBake(1e9,44);   // street light and shadows for everything in view now, the rest between frames
  }
  if(cine.on)cineStart();
  try{best=+localStorage.getItem(i===0?'neonrain-best':'neonrain-best-'+wd.key)||0}catch(e){best=0}
  initDrops();nextL=5;if(rainG)rainG.gain.value=WT.snd;
  setLbl('l','Time: '+TIMES[TM].nm);setLbl('r','Weather: '+WT.nm);
  if(!capEdited){const c=$('cap1');if(c)c.textContent=TERR?'This whole world is made of text':'This whole city is made of text'}
  const bs=document.querySelector('#brand span');if(bs)bs.textContent=i===0?'a city made of text':wd.nm;
  hudT=0;
}
let pendToast='';
function cineStart(){if(TERR)cineStartT();else cineStartCity()}
