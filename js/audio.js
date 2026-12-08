/* Neon Rain - sound: rain, thunder, meows, horns and generative synthwave, all made from noise and oscillators */
let ac=null,master=null,rainG=null,noise=null,mus=null;
/* only make new sounds when they can actually be heard: a suspended context (hidden tab, a sandbox that blocks audio) would pile them up */
const live=()=>ac&&state.sound&&ac.state==='running';
document.addEventListener('visibilitychange',()=>{if(!ac)return;try{if(document.hidden)ac.suspend();else if(started&&state.sound)ac.resume()}catch(e){}});
function meow(v){if(!live()||v<=0)return;try{const t=ac.currentTime,o=ac.createOscillator(),f=ac.createBiquadFilter(),g=ac.createGain();
  o.type='sawtooth';o.frequency.setValueAtTime(520,t);o.frequency.linearRampToValueAtTime(820,t+.12);o.frequency.linearRampToValueAtTime(470,t+.45);
  f.type='bandpass';f.frequency.value=1100;f.Q.value=3;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.05);g.gain.exponentialRampToValueAtTime(.0001,t+.5);
  o.connect(f);f.connect(g);g.connect(master);o.start(t);o.stop(t+.55)}catch(e){}}
function audioInit(){if(ac)return;try{ac=new(window.AudioContext||window.webkitAudioContext)();
  const len=ac.sampleRate*2;noise=ac.createBuffer(1,len,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<len;i++)d[i]=Math.random()*2-1;
  master=ac.createGain();master.gain.value=state.sound?1:0;master.connect(ac.destination);
  rainG=ac.createGain();rainG.gain.value=WT.snd;rainG.connect(master);
  const s1=ac.createBufferSource();s1.buffer=noise;s1.loop=true;const hp=ac.createBiquadFilter();hp.type='highpass';hp.frequency.value=500;const lp=ac.createBiquadFilter();lp.frequency.value=5200;
  s1.connect(hp);hp.connect(lp);lp.connect(rainG);s1.start();
  const s2=ac.createBufferSource();s2.buffer=noise;s2.loop=true;s2.playbackRate.value=.5;const lp2=ac.createBiquadFilter();lp2.frequency.value=280;const g2=ac.createGain();g2.gain.value=.3;
  s2.connect(lp2);lp2.connect(g2);g2.connect(rainG);s2.start()}catch(e){ac=null}}
function thunder(){if(!live())return;try{const t=ac.currentTime,s=ac.createBufferSource();s.buffer=noise;s.playbackRate.value=.35;
  const lp=ac.createBiquadFilter();lp.frequency.setValueAtTime(900,t);lp.frequency.exponentialRampToValueAtTime(110,t+2.6);
  const g=ac.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.8,t+.08);g.gain.exponentialRampToValueAtTime(.0001,t+3.3);
  s.connect(lp);lp.connect(g);g.connect(master);s.start(t);s.stop(t+3.4)}catch(e){}}
function boom(r){if(!live())return;try{const t=ac.currentTime+r/45,s=ac.createBufferSource();s.buffer=noise;s.playbackRate.value=.6;
  const lp=ac.createBiquadFilter();lp.frequency.setValueAtTime(700,t);lp.frequency.exponentialRampToValueAtTime(80,t+.9);
  const g=ac.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.4,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+1.1);
  s.connect(lp);lp.connect(g);g.connect(master);s.start(t);s.stop(t+1.2)}catch(e){}}
function honk(v){if(!live())return;try{const t=ac.currentTime;for(const fq of[370,466]){const o=ac.createOscillator(),lp=ac.createBiquadFilter(),g=ac.createGain();
  o.type='square';o.frequency.value=fq;lp.frequency.value=1400;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.02);g.gain.setValueAtTime(v,t+.28);g.gain.exponentialRampToValueAtTime(.0001,t+.36);
  o.connect(lp);lp.connect(g);g.connect(master);o.start(t);o.stop(t+.4)}}catch(e){}}
/* generative synthwave: pads, sub bass, sparkly arpeggio, all scheduled live */
const mf=m=>440*Math.pow(2,(m-69)/12),CHORDS=[[57,60,64,67],[53,57,60,64],[50,53,57,62],[52,55,59,64]];
function tone(type,fq,t,dur,vol,cut,att,det){const o=ac.createOscillator(),f=ac.createBiquadFilter(),g=ac.createGain();o.type=type;o.frequency.value=fq;if(det)o.detune.value=det;f.frequency.value=cut;
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+att);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(f);f.connect(g);g.connect(mus.bus);o.start(t);o.stop(t+dur+.05)}
function musicOn(){audioInit();if(!ac||mus)return;try{const t=ac.currentTime,out=ac.createGain();out.gain.setValueAtTime(0,t);out.gain.linearRampToValueAtTime(.5,t+3);out.connect(master);
  const bus=ac.createGain(),dl=ac.createDelay(1),fb=ac.createGain(),lp=ac.createBiquadFilter();dl.delayTime.value=.375;fb.gain.value=.38;lp.frequency.value=1600;
  bus.connect(out);bus.connect(dl);dl.connect(lp);lp.connect(fb);fb.connect(dl);lp.connect(out);mus={out,bus,next:t+.15,step:0}}catch(e){mus=null}}
function musicOff(){if(!mus)return;const m=mus;mus=null;try{const t=ac.currentTime;m.out.gain.cancelScheduledValues(t);m.out.gain.setValueAtTime(m.out.gain.value,t);m.out.gain.linearRampToValueAtTime(0,t+1.2);setTimeout(()=>m.out.disconnect(),1500)}catch(e){}}
function musicStep(t){const s=mus.step++,ch=CHORDS[Math.floor(s/16)%4];
  if(s%16===0){for(const n of ch){tone('sawtooth',mf(n),t,4.4,.03,650,1.5,-8);tone('sawtooth',mf(n),t,4.4,.03,650,1.5,8)}tone('sine',mf(ch[0]-24),t,3.9,.22,300,.2)}
  if(s%2===0&&Math.random()<.6){const n=ch[(Math.random()*4)|0]+12+(Math.random()<.3?12:0);tone('triangle',mf(n),t,.7,.06,2600,.01)}}
