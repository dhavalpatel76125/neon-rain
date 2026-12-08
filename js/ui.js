/* Neon Rain - interface: buttons, keys, touch, the world picker, the cat hunt HUD and minimap */
let toastT=0,lastWetT=-1e9;function toast(m){const t=$('toast');t.textContent=m;t.classList.add('show');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('show'),2200)}
const setBtn=(k,on)=>{const b=document.querySelector(`#tools [data-k="${k}"]`);if(b)b.setAttribute('aria-pressed',on)};
const setLbl=(k,t)=>{const b=document.querySelector(`#tools [data-k="${k}"]`);if(b)b.textContent=t};
function layout(){stage.style.width=state.vert?Math.min(innerWidth,Math.round(innerHeight*9/16))+'px':'100%';resize()}
/* the source shown by the code overlay: the real functions that draw the world */
function codeText(){return[render,renderCity,renderTerrain,shadeT,waterPass,skyCell,aurora,godRays,drawSprite,objSample,buildChunk,shadowChunk,blockData,update].map(f=>f.toString()).join('\n\n')}
/* switching worlds. Picking the world you are already in keeps your cats and timer. A terrain world shows "Building..."
   until the land around the start has been generated (in the background: the page keeps running) */
function goWorld(i){if(i<0||i>=WORLDS.length)return;closePicker();
  if(i===WIX){toast('You are already in '+WORLDS[i].nm);return}
  setWorld(i);const msg=(i+1)+' · '+WORLDS[i].nm+(started?' · '+cats.length+' cats are hiding here':'');
  if(TERR&&!TS.ready){pendToast=msg;toast('Building '+WORLDS[i].nm+'…')}else toast(msg)}
function toggle(k){
  if(k==='c'){if(cine.on){cine.on=false;if(TERR&&!state.drone)findFreeT()}else cineStart();setBtn('c',cine.on);toast(cine.on?(TERR?'Cinematic: a slow flight around. Press C to take over':'Cinematic: it walks by itself. Press C to take over'):'Cinematic off')}
  else if(k==='v'){state.vert=!state.vert;layout();setBtn('v',state.vert);toast(state.vert?'9:16 frame, ready for reels':'Full screen')}
  else if(k==='k'){state.code=!state.code;document.body.classList.toggle('code',state.code);setBtn('k',state.code);if(state.code&&!$('src').textContent)$('src').textContent=codeText()}
  else if(k==='h'){state.clean=!state.clean;document.body.classList.toggle('clean',state.clean)}
  else if(k==='l'){const prev=TM;TM=(TM+1)%TIMES.length;const T=TIMES[TM];if(T.auto)DAYT=[0,.25,.5,.75][prev]||0;else if(T.si>0){if(TERR)tsSun(T.az,T.el);else buildShadows(T.az,T.el)}
    setLbl('l','Time: '+T.nm);toast(T.auto?'Time: Auto · a whole day in four minutes':T.nm)}
  else if(k==='t'){TI=(TI+1)%THEMES.length;setLbl('t','Theme: '+THEMES[TI].nm);toast(THEMES[TI].nm+' theme')}
  else if(k==='r'){const was=WT;if(was.wet)lastWetT=time;WI=(WI+1)%WEATHERS.length;WT=WEATHERS[WI];
    if(WT.clear&&!WT.petals&&time-lastWetT<20&&P.day>.5&&P.si>.2)RAINB=40;   // the sky clears in sunshine soon after rain: a rainbow (not after snow)
    initDrops();nextL=WT.lt?2:0;if(rainG)rainG.gain.value=WT.snd;setLbl('r','Weather: '+WT.nm);toast(WT.nm)}
  else if(k==='p'){state.reel=!state.reel;document.body.classList.toggle('reel',state.reel);
    if(state.reel){state.vert=true;if(!cine.on)cineStart();state.clean=true;toast('Reel mode: start your screen recorder. Click the caption to edit it')}
    else{state.vert=false;state.clean=false}
    document.body.classList.toggle('clean',state.clean);setBtn('v',state.vert);setBtn('c',cine.on);setBtn('p',state.reel);layout()}
  else if(k==='f'){fwOn=!fwOn;fwT=0;setBtn('f',fwOn);if(fwOn&&started)audioInit();toast(fwOn?'Fireworks!':'Fireworks off')}
  else if(k==='n'){state.music=!state.music;if(state.music)musicOn();else musicOff();setBtn('n',state.music);toast(state.music?'Music on':'Music off')}
  else if(k==='m'){state.sound=!state.sound;if(state.sound)audioInit();if(master)master.gain.value=state.sound?1:0;if(ac&&ac.state==='suspended')ac.resume();setBtn('m',state.sound);toast(state.sound?'Sound on':'Muted')}
  else if(k==='x'||k==='+'||k==='-'){adaptQ=false;qi=k==='x'?(qi+1)%QN.length:clamp(qi+(k==='+'?1:-1),0,QN.length-1);resize();setLbl('x','HD: '+QN[qi]);toast('Quality: '+QN[qi])}
  else if(k==='g'){state.drone=!state.drone;if(!state.drone){if(TERR)findFreeT();else findFree()}setBtn('g',state.drone);toast(state.drone?(TERR?'Drone view: flying high above the land':'Drone view: flying above the streets'):(TERR?'Back on the ground':'Back on the street'))}
  else if(k==='o'){if(pickerOpen())closePicker();else openPicker()}
}
/* ---------- world picker ---------- */
const pickerOpen=()=>$('worlds').classList.contains('open');
function buildPicker(){const l=$('wlist');l.innerHTML='';
  WORLDS.forEach((w,i)=>{const b=document.createElement('button');b.type='button';b.dataset.w=i;
    const n=document.createElement('b');n.textContent=(i+1)+' · '+w.nm;const d=document.createElement('span');d.textContent=w.desc;b.append(n,d);
    b.addEventListener('click',e=>{e.stopPropagation();goWorld(i)});l.appendChild(b)})}
function openPicker(){if(document.pointerLockElement){try{document.exitPointerLock()}catch(e){}}
  document.querySelectorAll('#wlist button').forEach((b,i)=>b.setAttribute('aria-current',i===WIX?'true':'false'));
  $('worlds').classList.add('open');setBtn('o',true);const cur=document.querySelector(`#wlist button[data-w="${WIX}"]`);if(cur)cur.focus()}
function closePicker(){if(!pickerOpen())return;$('worlds').classList.remove('open');setBtn('o',false);const b=document.querySelector('#tools [data-k="o"]');if(b)b.blur()}

/* ---------- cats HUD + radar minimap ---------- */
function burst(x,y,z,n,sp,col,life){for(let i=0;i<n;i++){const u=Math.random()*2-1,th=Math.random()*6.283,s=Math.sqrt(1-u*u),v=sp*(.6+Math.random()*.5);
  FW.push({x,y,z,vx:s*Math.cos(th)*v,vy:s*Math.sin(th)*v,vz:u*v,l:life*(.7+Math.random()*.5),m:life*1.2,col})}}
function skyBurst(){const a=yaw+(Math.random()-.5)*1.4,r=10+Math.random()*16,x=px+Math.cos(a)*r,y=py+Math.sin(a)*r,gz=TERR?Math.max(groundAt(x,y),CZ-6):0;
  burst(x,y,gz+9+Math.random()*9,70,2.6,NEON[(Math.random()*NEON.length)|0],2.2);flash=Math.max(flash,.18);boom(r)}
const fmtT=t=>{const s=Math.floor(t);return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};
const ARW=['&gt;','v','&lt;','^'];
function drawHud(){
  $('hud').textContent=`Cats ${found}/${cats.length} · ${fmtT(playT)}`+(best?` · best ${fmtT(best)}`:'');
  const RX=12,RY=6,g=[];
  if(TERR)terrainMap(g,RX,RY);else cityMap(g,RX,RY);
  const sx=TERR?5:1,sy=TERR?10:2;
  const put=(x,y,s)=>{let dx=x-px,dy=y-py;dx-=WS*Math.round(dx/WS);dy-=WS*Math.round(dy/WS);const i=Math.round(dx/sx)+RX,j=Math.round(dy/sy)+RY;if(i>=0&&i<=2*RX&&j>=0&&j<=2*RY)g[j][i]=s};
  if(!TERR)for(const c of cars)put(c.ax===0?c.pos:c.lane,c.ax===0?c.lane:c.pos,'<i>=</i>');
  for(const c of cats)if(!c.found)put(c.x,c.y,'<em>c</em>');
  g[RY][RX]='<b>'+ARW[((Math.round(yaw/(Math.PI/2))%4)+4)%4]+'</b>';
  $('map').innerHTML=g.map(r=>r.join('')).join('\n');
}

/* ---------- input ---------- */
/* keys by their place on the keyboard (e.code), so number keys work on AZERTY and '-' / '_' are not mistaken for digits */
function keyOf(e){const c=e.code||'';
  if(/^Digit[0-9]$/.test(c)||/^Numpad[0-9]$/.test(c))return c.slice(-1);
  if(/^Key[A-Z]$/.test(c))return c.slice(3).toLowerCase();
  if(c.startsWith('Arrow'))return c.toLowerCase();
  if(c==='Minus'||c==='NumpadSubtract')return '-';if(c==='Equal'||c==='NumpadAdd')return '+';
  if(c==='Space')return ' ';if(c==='Enter'||c==='NumpadEnter')return 'enter';if(c==='Escape')return 'escape';if(c==='ShiftLeft'||c==='ShiftRight')return 'shift';
  return (e.key||'').toLowerCase()}
function takeOver(){if(cine.on){cine.on=false;setBtn('c',false);if(TERR&&!state.drone)findFreeT()}}
let drag=false,jt=null,ltc=null,capEdited=false;
function initUI(){
  buildPicker();
  document.querySelectorAll('#tools button').forEach(b=>b.addEventListener('click',e=>{toggle(b.dataset.k);if(b.dataset.k!=='o')b.blur();e.stopPropagation()}));
  $('worlds').addEventListener('click',e=>{if(e.target===$('worlds'))closePicker()});
  $('wclose').addEventListener('click',e=>{e.stopPropagation();closePicker()});
  for(const el of[$('cap')]){el.addEventListener('mousedown',e=>e.stopPropagation());el.addEventListener('touchstart',e=>e.stopPropagation())}
  $('cap1').addEventListener('input',()=>{capEdited=true});
  addEventListener('keydown',e=>{if(e.target&&e.target.isContentEditable){if(e.key==='Escape'||e.key==='Enter'){e.preventDefault();e.target.blur()}return}
    const k=keyOf(e);if(e.ctrlKey||e.metaKey||e.altKey)return;
    // holding a key down repeats it: fine for walking and turning, not for rebuilding a world or the atlas 30 times a second
    if(e.repeat&&!'wasdqe'.includes(k)&&!k.startsWith('arrow')&&k!=='shift'){if(k.startsWith('arrow')||k===' ')e.preventDefault();return}
    if(k.length===1&&k>='1'&&k<='8'){e.preventDefault();goWorld(+k-1);return}
    if(pickerOpen()){if(k==='escape'||k==='o'){e.preventDefault();closePicker()}return}
    if(!started&&(k==='enter'||k===' ')){e.preventDefault();start();return}
    keys[k]=true;if(started&&['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','q','e'].includes(k))takeOver();
    if('cvkhmtrpfngxlo'.includes(k)&&k.length===1)toggle(k);else if(k==='+'||k==='=')toggle('+');else if(k==='-'||k==='_')toggle('-');
    if(k.startsWith('arrow')||k===' ')e.preventDefault()});
  addEventListener('keyup',e=>{keys[keyOf(e)]=false;keys[(e.key||'').toLowerCase()]=false;if(e.key==='Shift')keys.shift=false});
  addEventListener('blur',()=>{for(const k in keys)keys[k]=false});
  stage.addEventListener('mousedown',()=>{if(!started)return;drag=true;if(document.pointerLockElement!==stage){try{const p=stage.requestPointerLock();if(p&&p.catch)p.catch(()=>{})}catch(e){}}});
  addEventListener('mouseup',()=>{drag=false});
  addEventListener('mousemove',e=>{if(!started||pickerOpen())return;if(document.pointerLockElement===stage||drag){if(e.movementX||e.movementY)takeOver();yaw+=e.movementX*.0026;pitch=clamp(pitch-e.movementY*.0016,-.5,.6)}});
  const jEl=$('joy');
  stage.addEventListener('touchstart',e=>{if(!started)return;e.preventDefault();document.body.classList.add('touched');
    for(const t of e.changedTouches){if(t.clientX<innerWidth/2&&!jt){jt={id:t.identifier,x:t.clientX,y:t.clientY};jEl.style.left=t.clientX+'px';jEl.style.top=t.clientY+'px';jEl.style.display='block';takeOver()}
      else if(!ltc){ltc={id:t.identifier,x:t.clientX,y:t.clientY};takeOver()}}},{passive:false});
  stage.addEventListener('touchmove',e=>{e.preventDefault();
    for(const t of e.changedTouches){if(jt&&t.identifier===jt.id){joy.x=clamp((t.clientX-jt.x)/45,-1,1);joy.y=clamp((t.clientY-jt.y)/45,-1,1)}
      else if(ltc&&t.identifier===ltc.id){yaw+=(t.clientX-ltc.x)*.006;pitch=clamp(pitch-(t.clientY-ltc.y)*.003,-.5,.6);ltc.x=t.clientX;ltc.y=t.clientY}}},{passive:false});
  const tEnd=e=>{for(const t of e.changedTouches){if(jt&&t.identifier===jt.id){jt=null;joy.x=joy.y=0;jEl.style.display='none'}if(ltc&&t.identifier===ltc.id)ltc=null}};
  stage.addEventListener('touchend',tEnd);stage.addEventListener('touchcancel',tEnd);
  $('go').addEventListener('click',start);
  // phones fire bursts of resize events while the address bar slides: rebuild the buffers once it settles
  let rzT=0;addEventListener('resize',()=>{clearTimeout(rzT);rzT=setTimeout(layout,150)});
}
function start(){if(started)return;started=true;document.body.classList.add('started');cine.on=false;setBtn('c',false);if(TERR&&!state.drone)findFreeT();
  if(state.sound)audioInit();if(state.music)musicOn();if(ac&&ac.state==='suspended')ac.resume();
  if(!isTouch){try{const p=stage.requestPointerLock();if(p&&p.catch)p.catch(()=>{})}catch(e){}}
  toast(isTouch?'Left thumb walks, right thumb looks':'WASD to walk, mouse to look. Esc frees the mouse. O picks a world')}
