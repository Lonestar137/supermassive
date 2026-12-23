'use strict';
const $ = id => document.getElementById(id);
const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
const backdrop = document.createElement('canvas');
const bg = backdrop.getContext('2d');
const starField={x:0,y:0,layers:[]};
const {PI, sin, cos, hypot, random} = Math;
const tau = 2 * PI;
let orbit, separation, contactAngle;
const mint = '#73ffcb', amber = '#ffbf4d';
let scale, cx, cy, ratio, state, angle, speed, elapsed, mass, core, next;
let matter, sparks, history, finish, clock = 0, sound = true, audio;
let star, nextStar, cloudIndex;
levels.forEach((l,i)=>$('level').add(new Option(`${i+1} · ${l.name}`)));
const survivalStart={player:12,core:0,track:'The Night Side'};
let level = 0, particles;
let modifiers, fractionalMass, payout;
// 65 thousandths per second. Allow for accumulated fixed-step rounding.
const passiveCoreMass=seconds=>Math.floor(seconds*65+1e-8);
const opponentIntakePercent=120;
let survival=false, chaos=false, round=1, score, scoreRemainder, multiplier, wave, noticeUntil, notice;
const modes=['campaign','survival','chaos'];
const currentMode=()=>chaos?'chaos':survival?'survival':'campaign';
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
let launchProgress=0, galaxyTime=0;
const zooming=()=>state==='launching'||state==='returning';
const zoomDuration=()=>reducedMotion.matches ? .35 : 1.65;
let reveal;
let scorePops;
let supernovas;
const collapseTime=.45, shockRange=190, shockTime=.55, afterglowTime=1.5;
const clusterGap=.32, popLife=1.45;
const clockText=seconds=>[Math.floor(seconds/60),Math.floor(seconds%60)].map(n=>String(n).padStart(2,'0')).join(':');
const formatScore=value=>value.toLocaleString('en-US');
const held = new Set();

// The menu and the simulation share one transport. Only idle music can
// start automatically, so a deliberate pause or stop survives mode changes.
let mix, selectedTrack=0, playback='idle', cue=0, repeatSong=false, seeking=false, pickedSong=false;
try {
  const saved=loadSetting('track');
  const index=soundtrack.findIndex(song=>song.title===saved);
  if(index>=0) { selectedTrack=index; pickedSong=true; }
  repeatSong=loadSetting('rotate')==='false';
} catch { /* Use the default playlist. */ }
function enableAudio() {
  if (!window.AudioContext) return;
  audio ??= new AudioContext();
  mix ??= createGameAudio(audio,()=>playSong(selectedTrack+(repeatSong?0:1)),error=>{
    if(playback!=='playing') return;
    playback=error?.name==='NotAllowedError'?'idle':'unavailable';
    seeking=false;
    cue=0;
    showPlayer();
  });
  return audio.resume();
}
function startMenuMusic() {
  if(state!=='ready' || playback!=='idle' || !sound || document.hidden) return;
  enableAudio();
  syncAudio();
  playSong(selectedTrack,cue);
}
function updateMusicPrompt() {
  $('menuMusic').hidden=playback!=='idle' || !sound || !window.AudioContext ||
    !$('masterGain').valueAsNumber || !$('musicGain').valueAsNumber;
}
function syncAudio() {
  updateMusicPrompt();
  mix?.mix(sound ? $('masterGain').value/100 : 0,$('musicGain').value/100,$('effectsGain').value/100);
  $('waves').setAttribute('d',sound ? 'M16 8q4 4 0 8M19 5q7 7 0 14' : 'M16 9l6 6m0-6-6 6');
  $('sound').setAttribute('aria-label',sound ? 'Mute sound' : 'Enable sound');
}
function showPosition() {
  const seconds=seeking ? Number($('seek').value) : playback==='playing' ? mix.position() : cue;
  if(!seeking) $('seek').value=seconds;
  const time=clockText(seconds);
  $('playTime').textContent=time;
  $('seek').setAttribute('aria-valuetext',`${time} of ${$('duration').textContent}`);
}
function showPlayer() {
  updateMusicPrompt();
  const song=soundtrack[selectedTrack], running=playback==='playing';
  $('tracks').selectedIndex=selectedTrack;
  $('trackNumber').textContent=`${selectedTrack+1} / ${soundtrack.length}`;
  $('instrument').textContent=song.sound;
  $('tempo').textContent=`${song.bpm} BPM`;
  $('playState').textContent=running?'Now playing':playback==='idle'?'Tidal Forces':playback;
  $('seek').max=song.duration;
  $('duration').textContent=clockText(Math.round(song.duration));
  $('playIcon').setAttribute('d',running?'M6 5h4v14H6ZM14 5h4v14h-4Z':'M6 4v16l13-8Z');
  $('playTrack').title=running?'Pause music':'Play music';
  $('playTrack').setAttribute('aria-label',$('playTrack').title);
  $('repeatTrack').setAttribute('aria-pressed',String(repeatSong));
  $('repeatTrack').title=repeatSong?'Repeat on · Click to rotate songs':'Repeat song';
  showPosition();
}
function playSong(index,offset=0) {
  if(!mix) return;
  selectedTrack=(index+soundtrack.length)%soundtrack.length;
  seeking=false;
  playback='playing';
  mix.track(selectedTrack,offset);
  showPlayer();
}
function chooseSong(index) {
  pickedSong=true;
  enableAudio();
  syncAudio();
  playSong(index);
  try { localStorage.setItem('supermassive.track',soundtrack[selectedTrack].title); } catch { /* Session only. */ }
}
function haltSong(stop) {
  cue=stop?0:mix.position();
  playback=stop?'stopped':'paused';
  seeking=false;
  mix?.track(-1);
  showPlayer();
}
soundtrack.forEach(song=>$('tracks').add(new Option(song.title)));
$('tracks').onchange=()=>chooseSong($('tracks').selectedIndex);
$('previousTrack').onclick=()=>chooseSong(selectedTrack-1);
$('nextTrack').onclick=()=>chooseSong(selectedTrack+1);
$('playTrack').onclick=()=>{
  if(playback==='playing') return haltSong(false);
  enableAudio();
  syncAudio();
  playSong(selectedTrack,cue);
};
$('stopTrack').onclick=()=>haltSong(true);
$('repeatTrack').onclick=()=>{
  repeatSong=!repeatSong;
  try { localStorage.setItem('supermassive.rotate',String(!repeatSong)); } catch { /* Session only. */ }
  showPlayer();
};
$('seek').oninput=()=>{ seeking=true; showPosition(); };
$('seek').onchange=()=>{
  seeking=false;
  cue=Number($('seek').value);
  if(playback==='playing') playSong(selectedTrack,cue);
  else showPosition();
};
showPlayer();
setInterval(()=>{
  if(!$('mixer').hidden && playback==='playing' && !seeking) showPosition();
},200);
function mixer(open) {
  $('mixer').hidden=!open;
  $('music').setAttribute('aria-expanded',String(open));
  if(open) showPlayer();
}
$('music').onclick=()=>mixer($('mixer').hidden);
function menuSound(semitones=0) {
  if(!sound || !mix) return;
  if(audio.state!=='running') audio.resume();
  mix.select(semitones);
}
// Listen to actual selections, never to programmatic playback or HUD updates.
document.addEventListener('click',e=>{
  const button=e.target.closest('#mixer button,#catalog button,#music,#menuMusic,#sound');
  if(!button) return;
  const closing=button.matches('.refund,#stopTrack,[aria-expanded="false"],[aria-pressed="false"]');
  menuSound(closing?-7:button.matches('.buy')?7:0);
});
document.addEventListener('change',e=>{
  if(e.target.matches('#level,#tracks')) menuSound();
});
$('shop').addEventListener('close',()=>menuSound(-7));
$('mixer').addEventListener('input',e=>{
  const slider=e.target;
  if(sound && slider.type==='range' && $('masterGain').valueAsNumber && $('effectsGain').valueAsNumber) {
    mix?.tick(slider.valueAsNumber/Number(slider.max));
  }
});
for(const slider of document.querySelectorAll('#volumes input')) {
  const key=`supermassive.${slider.id}`;
  const showValue=()=>{ slider.nextElementSibling.textContent=slider.value+'%'; };
  try { slider.value=loadSetting(slider.id) ?? slider.value; } catch { /* Storage unavailable. */ }
  showValue();
  slider.oninput=()=>{ showValue(); syncAudio(); };
  slider.onchange=()=>{
    try { localStorage.setItem(key,slider.value); } catch { /* Keep the session setting. */ }
  };
}

const coast = .72, boost = 3.6;
// Heavier holes respond more slowly, but always reach 63% boost within 320 ms.
const boostTime = () => Math.min(.32,.055+(mass-8)*.015)*100/modifiers.boost;
const cometSize = value => 2 + value*2.5;
const gravity = 48000;
const player = {}, centerBH = {};

function polarPosition(p) {
  const c=cos(p.a), s=sin(p.a);
  p.x=p.r*c; p.y=p.r*s;
  p.vx=-p.v*c-p.spin*p.y;
  p.vy=-p.v*s+p.spin*p.x;
  return p;
}

// Expected free flight from the radar edge to the intended intercept.
const crossingTime=(r,v)=>(300-r)/(v+11+(200-r)*.22);

// Start outside the actual viewport, including on wide or portrait screens.
// Ease out the extra travel distance before entering the gravity simulation.
function incoming(intercept,flight,spin,crossingRadius=orbit) {
  const v=85+random()*50;
  const crossing=crossingTime(crossingRadius,v);
  const approach=Math.max(.32,flight-crossing);
  const a=intercept-spin*(approach+crossing*300/Math.max(crossingRadius,115));
  const edge=Math.min(cx/Math.abs(cos(a)),(sin(a)>0?innerHeight-cy:cy)/Math.abs(sin(a)))/scale;
  const nominal=300+v*approach;
  const r=Math.max(edge+50,nominal);
  return polarPosition({a,r,v,spin,intercept,approach,remaining:approach,
    extra:r-nominal,age:0});
}

// Each grain has its own crossing time and angle. Slightly later grains
// cross farther clockwise so coasting through the cloud sweeps up its tail.
function cloud(center, flight, spin, count, spread, crossingRadius=orbit,direction=1) {
  const palette=cloudColors[cloudIndex++%cloudColors.length];
  for(let i=0;i<count;i++) {
    const delay = (random()+random()+random()-1.5)*.55;
    const time = flight+delay;
    const crossing = center + direction*delay*.48 + (random()+random()-1)*spread;
    const drift = spin + (random()-.5)*.16;
    const grain=incoming(crossing,time,drift,crossingRadius);
    grain.size=.8+random()**2*1.7;
    grain.mistPhase=center+i*2.4;
    grain.tint=palette[delay+(random()-.5)*.45>0?0:1];
    particles.push(grain);
  }
}
function launch(first = false) {
  const gentle=system?.gentle;
  const difficulty = Math.min(1,elapsed/40);
  const flight = first ? 2.7 : gentle ? 2.15 : 2.1 - difficulty*.55 + random()*.75;
  const spin = (random()-.5)*(gentle ? .09 : .18+difficulty*.24);
  // Integrate the boost curve from coasting, leaving time to react even
  // when a heavy player needs a long run-up to reach a fast comet.
  const ramp = boostTime();
  const reach = boost*flight - (boost-coast)*ramp*(1-Math.exp(-flight/ramp));
  const min = coast*flight + .55;
  const max = Math.min(5.25,reach-.45);
  // Aim at a reachable bend, reversing the cloud sweep on the left loop.
  let phase;
  const guided=eight && eight.guide>.12;
  if(guided) {
    phase=angle+flight*(.85+random()*.26);
    const start=Math.floor(phase/PI)*PI;
    phase=start+Math.max(.78,Math.min(PI-.78,phase-start));
  }
  const bend=guided && eightPoint(phase);
  const crossingRadius=bend?hypot(bend.x,bend.y):orbit;
  const lead=guided ? eight.rate*flight : 0;
  const intercept = bend ? Math.atan2(bend.y,bend.x)+lead :
    angle + (first ? 3.55 : gentle ? [3.2,4.1,2.7][wave%3] : min+random()*(max-min));
  const tidal=system?.fracture && wave%system.fracture===2;
  const value = tidal ? 5 : gentle ? 1 : first ? 2 : 1+Math.floor(random()*3);
  matter.push({...incoming(intercept,flight,spin,crossingRadius),value,tidal,trail:[],bendPhase:bend?phase:null});
  const [dense,thin]=system?.streams??[100,44];
  const reverse=bend && (system.retro || (!eight.height && sin(phase)<0));
  cloud(intercept,flight,spin,dense,gentle||eight ? .32 : .42,crossingRadius,reverse?-1:1);
  cloud(intercept+1.5+random()*3,flight+.35,-spin,thin,.7);
  wave++;
  if(tidal && wave===3) announce('Tidal breakup · Follow the orange debris',3);
  if(wave%3===2 && (!gentle || wave>=5)) {
    // Offer a reachable alternative to flying straight into the dense cloud.
    const novaPhase=guided && phase+(phase-angle<flight ? .7 : -.7);
    const alternate=guided && eightPoint(novaPhase);
    const target=alternate ? Math.atan2(alternate.y,alternate.x)+lead : intercept+(intercept-angle<(min+max)/2 ? 1 : -1)*Math.min(1.15,(max-min)/2);
    const lane=alternate?hypot(alternate.x,alternate.y):orbit;
    const nova=incoming(target,flight,spin,lane);
    // Age starts at the radar edge. Allow one pass, even on a wide orbit.
    particles.push({...nova,expiry:Math.max(.85,crossingTime(lane,nova.v)+.25),
      bendPhase:alternate?novaPhase:null,nova:true,size:2.5,tint:rose,mistPhase:target});
    objective();
  }
  next += flight;
}

function award(points,percent=100) {
  // Quarter multipliers and percentage perks can earn fractional points.
  scoreRemainder+=points*percent*multiplier*4;
  const whole=Math.floor(scoreRemainder/400);
  scoreRemainder%=400;
  score+=whole;
  if(survival) progress.accrue(whole);
  $('points').textContent=formatScore(score);
  return whole;
}
// Roll consecutive catches into one visible gain, excluding Survival's clock bonus.
function awardCatch(points,percent) {
  const gain=award(points,percent);
  if(!gain) return;
  let pop=scorePops.at(-1);
  if(!pop || clock-pop.last>clusterGap) {
    pop={points:0,born:clock};
    scorePops.push(pop);
  }
  pop.points+=gain;
  pop.last=clock;
  pop.x=player.x;
  pop.y=player.y-playerRadius();
}
const timeBonus=()=>20+10*Math.floor(elapsed/30);
function objective() {
  if(survival) return evaporation.hint();
  if(elapsed<noticeUntil) {
    $('message').textContent=notice;
    return;
  }
  if(particles.some(p=>p.nova)) {
    $('message').innerHTML='<span class="special">✦ Nova incoming</span>';
  } else {
    $('message').textContent=eight?'Be the last black hole left':'Eat or be eaten';
  }
}
function announce(text,duration) {
  notice=text;
  $('message').textContent=text;
  noticeUntil=elapsed+duration;
}
function novaTimeLeft(n) {
  return Math.max(0,n.remaining+n.expiry-n.age);
}
function setMultiplier(value) {
  const increased=value>multiplier;
  multiplier=value;
  const label=$('multiplier');
  for(const animation of label.getAnimations()) animation.cancel();
  label.textContent=value.toFixed(2)+'×';
  if(!increased) return;

  // Keep the highlight on reduced motion, without changing the text size.
  const scaleTo=size=>`scale(${reducedMotion.matches?1:size})`;
  label.animate([
    {transform:'scale(1)',easing:'ease-out'},
    {offset:.18,transform:scaleTo(1.95),color:'#fff6ff',
      textShadow:'0 0 4px #ff49c6, 0 0 10px #ff2ca9',easing:'ease-in-out'},
    {offset:.72,transform:scaleTo(.94),easing:'ease-out'},
    {transform:'scale(1)'}
  ],460);
}
function resolveNova(n,caught,consumed,stolen=false) {
  setMultiplier(caught ? multiplier+.25 : 1);
  if(caught) mix?.reward(multiplier);
  announce(caught ? `✦ Nova caught · ${multiplier.toFixed(2)}× score` :
    `${stolen?'Rival absorbed Nova':consumed?'Core absorbed Nova':'✦ Supernova'} · Multiplier reset to 1×`,1.45);
  if(caught || consumed || stolen) burst(n.x,n.y,stolen?rivalColor:caught?'#ff98ed':mint);
  // Negative age is the collapse. The flash, sound and impulse start at zero.
  else {
    supernovas.push({x:n.x,y:n.y,age:-collapseTime,hit:new Set(),left:novaTimeLeft(n)});
    mix?.collapse(collapseTime);
  }
}
function shockRadius(age) {
  return shockRange*(1-(1-Math.min(1,age/shockTime))**2);
}
function scatter(wave,p,radius) {
  // Approach paths are scripted outside the radar. Once a wave reaches
  // one, release it into free flight so the impulse lasts past this step.
  if(p.bound || wave.hit.has(p)) return;
  const dx=p.x-wave.x, dy=p.y-wave.y;
  if(dx*dx+dy*dy>radius*radius) return;
  wave.hit.add(p);
  p.stream=false;
  const distance=hypot(dx,dy);
  const kick=320*(1-distance/shockRange)**1.5/(p.value?2+p.value:1);
  if(p.remaining>0) {
    p.remaining=0;
    polarPosition(p);
  }
  p.vx+=kick*(distance?dx/distance:1);
  p.vy+=kick*(distance?dy/distance:0);
}
function advanceSupernovas(dt) {
  for(const wave of supernovas) {
    const collapsing=wave.age<0;
    wave.age+=dt;
    if(wave.age<0 || !wave.hit) continue;
    if(collapsing) mix?.supernova();
    const radius=shockRadius(wave.age);
    for(const p of particles) scatter(wave,p,radius);
    for(const p of matter) scatter(wave,p,radius);
    if(wave.age>=shockTime) wave.hit=null;
  }
  while(supernovas.length && supernovas[0].age>=afterglowTime) supernovas.shift();
}
function reset(preview = false) {
  modifiers=progress.begin(survival,chaos);
  const initial=chaos?chaosSystem(round):survival?survivalStart:levels[level];
  if(preview && playback==='idle' && !pickedSong) {
    selectedTrack=Math.max(0,soundtrack.findIndex(song=>song.title===initial.track));
    cue=0;
    showPlayer();
  }
  score=scoreRemainder=wave=noticeUntil=0;
  setMultiplier(1);
  $('points').textContent='0';
  $('record').textContent=`Best ${formatScore(progress.best(level).score)}`;
  fractionalMass=0;
  centerBH.intakeRemainder=0;
  payout=0;
  mass = initial.player;
  core = initial.core;
  elapsed = 0;
  starField.x=starField.y=0;
  particles = [];
  $('level').selectedIndex = level;
  angle = -.66; speed = coast; finish = 0;
  star = null;
  cloudIndex = Math.floor(random()*cloudColors.length);
  nextStar = 5+random()*3;
  sparks = [];
  scorePops = [];
  supernovas = [];
  for (const bh of [player,centerBH]) Object.assign(bh,{dx:0,dy:0,vx:0,vy:0,x:0,y:0});
  prepareSystem(initial);
  matter = [];
  next = 0;
  if(survival) {
    $('systemName').hidden=true;
    evaporation.reset();
    return;
  }
  if(eight) angle=0;
  placePair();
  positionSystem();
  positionEscorts();
  history = Array.from({length:70}, (_,j) => eight?eightPoint(angle-j*.006):({
    x:orbit*cos(angle-j*.012),y:orbit*sin(angle-j*.012)
  }));
  $('systemName').textContent=system ? `${chaos?'Chaos '+round:level+1} · ${system.name}` : '';
  $('systemName').hidden=!system;
  if(system) {
    const units=document.createElement('small');
    units.textContent=chaos?`Best streak: ${progress.best(level).streak??0}`:`1 unit = ${system.unit.toLocaleString('en-US')} M☉`;
    $('systemName').append(units);
  }
  if(!preview) launch(true);
  updateHUD();
}
function updateHUD() {
  const precision = Math.abs(mass-core)<.01 ? 3 : 2;
  $('you').textContent = mass.toFixed(precision);
  $('enemy').textContent = core.toFixed(precision);
  $('yp').style.width = mass/(mass+core)*100 + '%';
  $('cp').style.width = core/(mass+core)*100 + '%';
}
// Carry sub-thousandths per opponent, including when red becomes the Chaos core.
function opponentIntake(body,amount) {
  const total=amount*opponentIntakePercent+(body.intakeRemainder??0);
  body.intakeRemainder=total%100;
  return Math.floor(total/100);
}
// Only collected matter earns the bonus. Passive growth and mergers bypass it.
function absorbMatter(playerGain,coreGain,rivalGain,playerPercent=100) {
  if(rivalGain) feedRival(opponentIntake(eight?.bodies[2]??rival,rivalGain));
  const intake=coreGain ? opponentIntake(eight?.bodies[1]??centerBH,coreGain) : 0;
  grow(playerGain,intake,playerPercent);
}
// Integer thousandths avoid floating-point wins on a tie after many catches.
function grow(playerGain,coreGain,percent=100) {
  // Carry fractions so a small modifier pays out even on individual grains.
  fractionalMass+=playerGain*percent;
  const gained=Math.floor(fractionalMass/100);
  fractionalMass%=100;
  mass=(Math.round(mass*1000)+gained)/1000;
  if(!survival) progress.accrue(gained);
  core=(Math.round(core*1000)+coreGain)/1000;
  updateHUD();
  placePair();
  checkContact();
}
function mode(value) {
  const fromLaunch=(zooming()||state==='revealing') && value==='playing';
  if(state==='ready' && value!=='ready') galaxy.dismiss();
  state = value;
  if(survival) evaporation.cancel();
  mixer(false);
  mix?.mode(value,zoomDuration());
  syncAudio();
  document.body.dataset.state = value;
  document.body.dataset.mode=currentMode();
  if(!fromLaunch) held.clear();
  const playing = value === 'playing', paused = value === 'paused';
  const transition=zooming()||value==='revealing'||value==='ejecting'||value==='evaporating';
  const ended=value==='won'||value==='lost';
  const final = level===levels.length-1;
  for(const id of modes) $(id).setAttribute('aria-pressed',String(id===currentMode()));
  $('menuRecord').textContent=chaos?`Best streak ${progress.best(level).streak??0}`:$('record').textContent;
  $('menu').hidden=!(ended||paused);
  $('modes').inert=transition;
  $('level').hidden=survival||chaos;
  $('endless').hidden=!survival&&!chaos;
  $('endless').textContent=chaos?'Chaos':'Survival';
  $('level').disabled = playing || transition || value==='merge';
  $('restart').hidden = value === 'ready'||transition;
  $('plasma').hidden = true;
  $('upgrades').disabled = value==='merge'||transition;
  $('results').hidden=$('reward').hidden=!ended;
  if(ended) {
    const best=progress.best(level);
    $('record').textContent=`Best ${formatScore(best.score)}`;
    $('results').textContent=`Score ${formatScore(score)} · Best ${formatScore(best.score)}`;
    if(survival) $('results').textContent+=` · Longest ${clockText(best.time)}`;
    if(chaos) $('results').textContent+=` · Streak ${round-(value==='won'?0:1)} · Best ${best.streak}`;
  }
  if(!$('reward').hidden) $('reward').textContent=`◆ +${payout} Flux · Upgrades →`;
  $('start').hidden = playing || value === 'merge'||value==='ejecting'||value==='evaporating';
  $('start').inert=transition;
  $('start').querySelector('span').textContent = paused ? 'Resume' : value === 'ready'||transition ? (survival?'Start survival':'Start orbit') :
    chaos ? (value==='won'?`System ${round+1} →`:'New run') :
    survival ? 'Try again' : value==='won' ? (final ? 'Play again' : `Level ${level+2} →`) : 'Retry level';
  $('pause').disabled = !(playing || paused);
  $('pause').setAttribute('aria-label', paused ? 'Resume' : 'Pause');
  $('symbol').setAttribute('d', paused ? 'M8 6l9 6-9 6Z' : 'M8 5v14M16 5v14');
  $('status').textContent = ({ready:'System ready',playing:'Tracking',paused:'Paused',merge:'Merging',ejecting:'Ejection',won:'Core absorbed',lost:'Signal lost'})[value];
  $('message').textContent = ({won:chaos?`System ${round} cleared`:final?'Campaign complete':`${levels[level].name} complete`,
    lost:survival?`Survived ${clockText(elapsed)}`:defeatedByRival?'Rival absorbed you':chaos?`System ${round} · Signal lost`:`Level ${level+1} · Signal lost`,
    paused:chaos?`System ${round} · Chaos paused`:survival?'Survival paused':`Level ${level+1} · Orbit paused`})[value] || '';
  if(playing && system && !elapsed) announce(system.lesson,4.5);
  else if(playing) objective();
  $('hint').textContent = ended ? `You ${mass.toFixed(3)} · ${defeatedByRival?'Rival':'Core'} ${(defeatedByRival?rival.mass:core).toFixed(3)}` :
    'Hold to accelerate · Release to coast';
  $('opponentLabel').textContent=survival?'Hawking loss':'Core mass';
  canvas.setAttribute('aria-label',survival?'Flick one particle into another to feed your black hole. Use left and right to select, up and down to aim, and Space to fire.':'Orbital radar. Catch the white comets with your amber black hole.');
  if(survival) {
    $('hint').textContent=ended ? 'Evaporated · '+evaporation.summary() : 'Flick particles into each other to gain mass';
    if(value==='evaporating'||ended) $('status').textContent='Evaporated';
  }
  if(ended && eight?.ejected) {
    $('status').textContent='Ejection';
    $('message').textContent=value==='won'?'Last rival ejected':'You were ejected';
    $('hint').textContent=value==='won'?'Last black hole standing':'Stay inside the red boundary';
  }
  if(value==='ejecting') $('hint').textContent='';
}
function start(restart = false) {
  if(zooming()||state==='revealing'||state==='ejecting'||state==='evaporating') return;
  if (!restart && (state === 'playing' || state === 'merge')) return;
  enableAudio();
  const entering=state==='ready';
  const advancing=!restart && state==='won' && (chaos||level<levels.length-1);
  if(advancing) {
    // The remnant is the new player viewed at the previous system's scale.
    reveal={radius:radius(eight?.ejected?mass:mass+core),phase:contactAngle+speed*1.3+1.7,time:0,
      duration:reducedMotion.matches ? .35 : 2.6};
  }
  if(chaos) {
    if(advancing) round++;
    else if(restart || state!=='paused') round=1;
  } else if (!restart && state==='won') level=(level+1)%levels.length;
  if(!restart && state==='won') paintRadar();
  if (restart || state !== 'paused') reset();
  if(entering) launchProgress=0;
  mode(entering?'launching':advancing?'revealing':'playing');
  if(!entering) menuSound();
  if(playback==='idle') playSong(selectedTrack,cue);
}
function pause() {
  if (state === 'playing') {
    mode('paused');
    menuSound(-7);
  } else if (state === 'paused') start();
}
$('start').onclick = () => start();
$('menu').onclick=()=>{
  // Keep the current orbit or merger visible until the galaxy covers it.
  launchProgress=1;
  round=1;
  mode('returning');
};
function chooseMode(id) {
  if(currentMode()===id || state!=='ready') return;
  survival=id==='survival';
  chaos=id==='chaos';
  round=1;
  resize();
  reset(true);
  mode('ready');
  menuSound([0,4,7][modes.indexOf(id)]);
}
for(const id of modes) $(id).onclick=()=>chooseMode(id);
$('upgrades').onclick=$('reward').onclick=()=>{
  if(state==='playing') mode('paused');
  mixer(false);
  progress.open();
  menuSound(4);
};
$('level').onchange = () => {
  level = $('level').selectedIndex;
  $('level').blur();
  paintRadar();
  reset(true);
  mode('ready');
};
$('restart').onclick = () => start(true);
$('pause').onclick = pause;
$('sound').onclick = () => {
  sound = !sound;
  syncAudio();
};
window.onblur = () => { if (state === 'playing') mode('paused'); else mixer(false); };
window.onkeydown = e => {
  if($('shop').open) return;
  if(e.code==='Escape' && !$('mixer').hidden) { mixer(false); return; }
  if(e.target.closest('#mixer') && !$('mixer').hidden) return;
  if(e.target===$('level')) return;
  if(state==='ready' && (e.code==='ArrowLeft'||e.code==='ArrowRight')) {
    e.preventDefault();
    const next=modes.indexOf(currentMode())+(e.code==='ArrowRight'?1:-1);
    chooseMode(modes[(next+modes.length)%modes.length]);
    return;
  }
  if(e.target.matches('#menu,#menuMusic,#upgrades,#reward,#menuNova') && e.code==='Space') return;
  if(survival && state==='playing' && evaporation.key(e)) return;
  if (e.code === 'Space') {
    e.preventDefault();
    if (!e.repeat) { start(); if(!survival) held.add('space'); }
  } else if (!e.repeat && (e.code === 'KeyP' || e.code === 'Escape')) pause();
  else if (!e.repeat && e.code === 'KeyM') $('sound').click();
  else if (!e.repeat && e.code === 'KeyR') start(true);
  else if (!e.repeat && e.code === 'KeyU') $('upgrades').click();
};
window.onkeyup = e => { if (e.code === 'Space') held.delete('space'); };
const canThrust=()=>state==='playing'||state==='launching'||state==='revealing';
window.onpointerdown = e => {
  if (e.target.closest('#mixer')) return;
  if (!e.target.closest('#music') && !$('mixer').hidden) mixer(false);
  if(survival) {
    if(state==='playing' && e.target===canvas && e.button===0) evaporation.grab(e);
    return;
  }
  if (canThrust() && !e.target.closest('button,select') && e.button === 0) held.add(e.pointerId);
};
window.onpointermove = e => { if(survival) evaporation.aim(e); };
window.onpointerup = window.onpointercancel = e => {
  held.delete(e.pointerId);
  if(survival) evaporation.release(e);
};
// On iOS a sustained touch can open the selection loupe even with touch-action
// disabled. Keep pointer events for thrust and leave native controls alone.
function suppressRadarCallout(e) {
  if(e.cancelable && canThrust()) e.preventDefault();
}
canvas.addEventListener('touchstart',suppressRadarCallout,{passive:false});
canvas.addEventListener('contextmenu',suppressRadarCallout);
canvas.addEventListener('selectstart',suppressRadarCallout);

const radius = value => 6 + value * .95;
const playerRadius = () => radius(mass);
const coreRadius = () => radius(core);
function collect(j) {
  const [p] = matter.splice(j,1);
  burst(p.x,p.y,amber);
  mix?.impact(false,p.value);
  awardCatch(p.value*80);
  grow(p.value*80,0,modifiers.comets);
}
function checkContact() {
  if(state!=='playing') return;
  if(eight) return checkEightContact();
  if(rival) {
    checkRival();
    if(state!=='playing') return;
  }
  if (separation>playerRadius()+coreRadius()) return;
  finishRun(centerBH);
}
function finishRun(other) {
  contactAngle=Math.atan2(player.y-other.y,player.x-other.x);
  payout=progress.finish(!defeatedByRival && mass>core,level,score,elapsed,round);
  mode('merge');
}
function burst(x,y,color) {
  for (let j=0;j<32;j++) {
    const a=random()*tau, v=random()*145;
    sparks.push({x,y,dx:v*cos(a),dy:v*sin(a),color,life:.22+random()*.45});
  }
}
function emitDust(p,age=0) {
  p.trail.push({x:p.x-p.vx*age,y:p.y-p.vy*age,age,
    dx:(random()-.5)*44,dy:(random()-.5)*44,size:.6+random()*1.4});
}
// The controlled orbit loses separation slowly at first, then spirals in.
// Split the *relative* displacement so even flybys keep the barycenter fixed.
function placePair() {
  if(eight) return placeEight();
  const t=elapsed/(100+level*12);
  const gap=Math.max(0,246-46*t-175*t**5)*modifiers.distance/100;
  // A late flyby can perturb contact, but cannot hold the holes apart forever.
  const drift=Math.min(1,gap/(playerRadius()+coreRadius()));
  const dx=gap*cos(angle)+(player.dx-centerBH.dx)*drift;
  const dy=gap*sin(angle)+(player.dy-centerBH.dy)*drift;
  const fraction=core/(mass+core);
  separation=hypot(dx,dy);
  orbit=separation*fraction;
  player.x=dx*fraction; player.y=dy*fraction;
  centerBH.x=player.x-dx; centerBH.y=player.y-dy;
}

function perturb(bh,dt) {
  // Progressively relax the lane assist before Crossroads. Close flybys
  // and the satellite can pull the later orbits farther off their tracks.
  const assist=1-level*.115;
  const damping=4*Math.sqrt(assist);
  let ax=-12*assist*bh.dx-damping*bh.vx, ay=-12*assist*bh.dy-damping*bh.vy;
  // Most of the mutual attraction is balanced by orbital motion.
  const other=bh===player ? centerBH : player;
  const dx=other.x-bh.x,dy=other.y-bh.y;
  const mutual=.28*gravity*(other===player ? mass : core)/(dx*dx+dy*dy)**1.5;
  ax+=dx*mutual; ay+=dy*mutual;
  if(rival) {
    const x=rival.x-bh.x,y=rival.y-bh.y;
    const pull=gravity*rival.mass/(x*x+y*y+65**2)**1.5;
    ax+=x*pull; ay+=y*pull;
  }
  for(const p of matter) {
    const x=p.x-bh.x,y=p.y-bh.y;
    const d2=x*x+y*y+45**2;
    const pull=gravity*12*p.value**2/(d2*Math.sqrt(d2));
    ax+=pull*x; ay+=pull*y;
  }
  bh.vx+=ax*dt; bh.vy+=ay*dt;
  bh.dx+=bh.vx*dt; bh.dy+=bh.vy*dt;
  const distance=hypot(bh.dx,bh.dy);
  const limit=36+24*(1-assist);
  if(distance>limit) {
    const k=limit/distance;
    bh.dx*=k; bh.dy*=k;
    bh.vx*=.7; bh.vy*=.7;
  }
}

function fall(p,dt) {
  if(p.stream) {
    if(hypot(p.x-player.x,p.y-player.y)>playerRadius()+20 &&
       hypot(p.x-centerBH.x,p.y-centerBH.y)>coreRadius()+14) {
      p.age+=dt;
      p.r-=p.v*dt;
      p.a+=p.spin*dt;
      polarPosition(p);
      return;
    }
    p.stream=false;
  }
  if (p.remaining>0) {
    p.remaining=Math.max(0,p.remaining-dt);
    p.r=300+p.v*p.remaining+p.extra*(p.remaining/p.approach)**2;
    p.a+=p.spin*dt;
    polarPosition(p);
    const excessSpeed=2*p.extra*p.remaining/p.approach**2;
    p.vx-=excessSpeed*cos(p.a);
    p.vy-=excessSpeed*sin(p.a);
    return;
  }
  p.age+=dt;
  const cx=centerBH.x-p.x,cy=centerBH.y-p.y;
  const px=player.x-p.x,py=player.y-p.y;
  const dc2=cx*cx+cy*cy+100,dp2=px*px+py*py+100;
  const corePull=gravity*core/dc2;
  const playerPull=gravity*mass/dp2*modifiers.pull/100;
  // A dissipative capture: grains inside the stronger local well circularize
  // in its moving frame, then lose angular momentum and spiral inward.
  if (!p.value && !p.bound && playerPull>corePull*2 &&
      dp2<(playerRadius()+12+mass*.33)**2) {
    const relX=p.vx-player.motionX;
    const relY=p.vy-player.motionY;
    if (relX*relX+relY*relY < 3*gravity*mass/Math.sqrt(dp2)) {
      p.bound=true;
      p.phase=Math.atan2(-py,-px);
      p.distance=hypot(px,py);
      p.direction=py*relX-px*relY<0?-1:1;
    }
  }
  if (p.bound) {
    p.distance=Math.max(playerRadius(),p.distance-dt*10);
    const rate=p.direction*Math.sqrt(gravity*mass/p.distance**3);
    p.phase+=rate*dt;
    const x=p.distance*cos(p.phase),y=p.distance*sin(p.phase);
    p.x=player.x+x; p.y=player.y+y;
    p.vx=-y*rate; p.vy=x*rate;
    return;
  }
  const c=corePull/Math.sqrt(dc2),m=playerPull/Math.sqrt(dp2);
  let ax=cx*c+px*m,ay=cy*c+py*m;
  for(const s of companions) {
    const x=s.x-p.x,y=s.y-p.y;
    const d2=x*x+y*y+80**2;
    const pull=gravity*2*s.remainingMass/s.initialMass/(d2*Math.sqrt(d2));
    ax+=x*pull; ay+=y*pull;
  }
  if(rival) {
    const x=rival.x-p.x,y=rival.y-p.y;
    const d2=x*x+y*y+100;
    const pull=gravity*rival.mass/(d2*Math.sqrt(d2));
    ax+=x*pull; ay+=y*pull;
  }
  for (const comet of matter) {
    if (comet===p) continue;
    const x=comet.x-p.x,y=comet.y-p.y;
    const d2=x*x+y*y+32**2;
    const pull=gravity*comet.value/(d2*Math.sqrt(d2));
    ax+=x*pull; ay+=y*pull;
  }
  // Bleed off angular momentum from long-lived flybys near the core.
  const drag=p.age>1.5 && dc2<200**2 ? .48 : 0;
  p.vx+=dt*(ax-p.vx*drag); p.vy+=dt*(ay-p.vy*drag);
  p.x+=dt*p.vx; p.y+=dt*p.vy;
  p.r=Math.sqrt(p.x*p.x+p.y*p.y);
}
function sweepClouds(dt) {
  const reach=playerRadius(), inner=coreRadius();
  let caught=0, missedCount=0, stolenCount=0;
  for(let i=particles.length-1;i>=0;i--) {
    const p=particles[i];
    fall(p,dt);
    const {x,y}=p;
    const consumed=(x-centerBH.x)**2+(y-centerBH.y)**2<=inner**2;
    const pickup=(reach+p.size)*(p.nova?modifiers.magnet/100:1);
    const captured=!consumed && (x-player.x)**2+(y-player.y)**2<=pickup**2;
    const stolen=!captured && !consumed && rival &&
      (x-rival.x)**2+(y-rival.y)**2<=radius(rival.mass)**2;
    if (consumed) missedCount++;
    else if(stolen) stolenCount++;
    else if (captured) {
      caught++;
      sparks.push({x,y,dx:(player.x-x)*6,dy:(player.y-y)*6,color:amber,life:.16});
    } else {
      // A trapped Nova has already been intercepted. Let it spiral in.
      if(p.nova) {
        const escaping=p.age>0 && p.r>=259 && x*p.vx+y*p.vy>0;
        if(p.bound || (!escaping && novaTimeLeft(p)>0)) continue;
      } else if(p.age<12) continue;
    }
    if(p.nova) resolveNova(p,captured,consumed,stolen);
    particles[i]=particles[particles.length-1];
    particles.pop();
  }
  if (!caught && !missedCount && !stolenCount) return;
  mix?.feed(caught,missedCount+stolenCount);
  if(caught) awardCatch(caught*4,modifiers.yield);
  absorbMatter(caught*4,missedCount*2,stolenCount*2,modifiers.particles);
}

// Stellar mass uses the same integer thousandths as grow().
function stellarMass(radius,initialMass) {
  return {radius,initialRadius:radius,initialMass,remainingMass:initialMass,
    flow:0,coreFlow:0,rivalFlow:0,fraction:0,coreFraction:0,rivalFraction:0};
}
// A flyby is behind the playfield. Its projected path grazes the player's
// orbit, moving clockwise so coasting alongside it can prolong the siphon.
function launchStar() {
  const a=random()*tau, nx=cos(a), ny=sin(a);
  const offset=orbit+55+random()*35;
  const x=nx*offset,y=ny*offset;
  const edgeX=(cx/scale-Math.sign(ny)*x)/Math.abs(ny);
  const edgeY=((nx>0?cy:innerHeight-cy)/scale+Math.sign(nx)*y)/Math.abs(nx);
  const distance=Math.min(edgeX,edgeY)+145;
  const velocity=Math.max(74+random()*12,distance/9);
  star={x:x+ny*distance,y:y-nx*distance,vx:-ny*velocity,vy:nx*velocity,
    ...stellarMass(39+random()*11,1500)};
  nextStar=elapsed+24+random()*6;
}

function advanceStar(dt) {
  positionEscorts();
  for(const s of escorts) {
    if(s.remainingMass) siphon(s,dt);
    if(state!=='playing') return;
  }
  if(system?.gentle) return;
  if(system?.paths) {
    let strongest=null,peak=.025;
    for(let i=companions.length-1;i>=0;i--) {
      const s=companions[i];
      siphon(s,dt);
      if(!s.remainingMass) companions.splice(i,1);
      if(state!=='playing') return;
      if(!s.remainingMass) continue;
      const flow=Math.max(s.flow,s.coreFlow,s.rivalFlow);
      if(flow>=peak) { strongest=s; peak=flow; }
    }
    showSiphon(strongest);
    return;
  }
  if(!star && elapsed>=nextStar) launchStar();
  if(!star) return;
  const s=star;
  // The depth term keeps the gravitational pull finite even when a horizon
  // passes directly in front of the star. It never enters collision handling.
  for(const bh of [player,centerBH]) {
    const x=bh.x-s.x,y=bh.y-s.y;
    const d2=x*x+y*y+225**2;
    const pull=.16*gravity*(bh===player?mass:core)/(d2*Math.sqrt(d2));
    s.vx+=x*pull*dt;
    s.vy+=y*pull*dt;
  }
  s.x+=s.vx*dt;
  s.y+=s.vy*dt;
  const outward=s.x*s.vx+s.y*s.vy>0;
  if(outward && (Math.abs(s.x)>cx/scale+160 || s.y < -cy/scale-160 ||
    s.y>(innerHeight-cy)/scale+160)) {
    star=null;
    $('plasma').hidden=true;
    return;
  }
  const nearby=hypot(s.x,s.y)<orbit+s.radius+playerRadius()+165;
  siphon(s,dt);
  if(!s.remainingMass) {
    star=null;
    $('plasma').hidden=true;
    return;
  }
  if(state!=='playing') return;
  showSiphon(s,nearby);
}
function showSiphon(s,nearby=false) {
  const hud=$('plasma');
  const feeds=s ? Number(s.flow>=.025)+Number(s.coreFlow>=.025)+Number(s.rivalFlow>=.025) : 0;
  hud.hidden=!feeds && !nearby;
  if(hud.hidden) return;
  const action=feeds===3?'All siphoning':feeds===2?'Both siphoning':
    s.rivalFlow>=.025?'Rival siphoning':s.coreFlow>=.025?'Core siphoning':'Siphoning';
  const label=feeds ? `${action} · ${s.type?.name??'Star'} · ${Math.ceil(100*s.remainingMass/s.initialMass)}% left` :
    'Fly near the star to siphon plasma';
  if(hud.textContent!==label) hud.textContent=label;
}
function siphonShare(s,body,r,dt,flow,fraction) {
  const reach=(s.radius+r+(s.type?.reach??115))*(body===player?modifiers.plasma/100:1);
  const distance=hypot(s.x-body.x,s.y-body.y);
  // Escorts deliver their advertised steady rate within their bound orbit.
  // Allow one unit for barycenter motion as multiple escorts feed in one step.
  const span=s.escort ? reach-r-35 : reach;
  const strength=smooth(Math.max(0,Math.min(1,(reach-distance)/span)));
  const rate=s.escort ? 30 : s.type ? s.type.rate*strength : 850;
  const light=s.escort ? .18*strength : strength;
  s[flow]+=(light-s[flow])*(1-Math.exp(-dt*14));
  s[fraction]+=strength*rate*dt;
  const gain=Math.floor(s[fraction]);
  s[fraction]-=gain;
  return gain;
}
function siphon(s,dt) {
  const available=s.remainingMass;
  const gain=Math.min(available,siphonShare(s,player,playerRadius(),dt,'flow','fraction'));
  const stolen=Math.min(available-gain,siphonShare(s,centerBH,coreRadius(),dt,'coreFlow','coreFraction'));
  const rivalGain=rival ? Math.min(available-gain-stolen,
    siphonShare(s,rival,radius(rival.mass),dt,'rivalFlow','rivalFraction')) : 0;
  if(!rival) s.rivalFlow=0;
  if(gain || stolen || rivalGain) {
    s.remainingMass-=gain+stolen+rivalGain;
    // A loose envelope collapses faster than a compact stellar core.
    s.radius=s.initialRadius*(s.remainingMass/s.initialMass)**(s.type?.shrink??1/3);
    mix?.feed(gain/4,(stolen+rivalGain)/4,true);
    if(gain && !s.escort) awardCatch(gain,10);
    absorbMatter(gain,stolen,rivalGain);
  }
}

function step(dt) {
  if (state === 'paused') return;
  clock += dt;
  if(state==='revealing') {
    reveal.time+=dt;
    if(reveal.time>=reveal.duration) mode('playing');
    return;
  }
  if(state==='ready'||zooming()) {
    if(state==='ready') galaxy.step(dt);
    if(!reducedMotion.matches) galaxyTime+=dt;
    const delta=dt/zoomDuration();
    if(state==='launching') {
      launchProgress=Math.min(1,launchProgress+delta);
      if(launchProgress===1) mode('playing');
    } else if(state==='returning') {
      launchProgress=Math.max(0,launchProgress-delta);
      if(launchProgress===0) {
        reset(true);
        mode('ready');
      }
    }
    return;
  }
  if(supernovas.length) advanceSupernovas(dt);
  while(scorePops.length && clock-scorePops[0].last>=popLife) scorePops.shift();
  for (const p of sparks) { p.life-=dt; p.x+=p.dx*dt; p.y+=p.dy*dt; }
  sparks = sparks.filter(p=>p.life>0);
  if(state==='evaporating') return evaporation.finish(dt);
  if(state==='ejecting') return advanceEjection(dt);
  if (state === 'merge') {
    // A second encounter can start while the first escape is still visible.
    if(eight?.departing) integrateOrbit(eight,dt,false);
    finish = Math.min(1, finish+dt/2.6);
    if (finish === 1) mode(!defeatedByRival && mass>core?'won':'lost');
  }
  if (state !== 'playing') return;
  const previousTime=elapsed;
  elapsed += dt;
  if(survival) {
    if(Math.floor(elapsed)>Math.floor(previousTime)) award(timeBonus(),modifiers.time);
    return evaporation.step(dt);
  }
  // Follow the orbit loosely so a close pass never jerks the background.
  const follow=1-Math.exp(-dt/.48);
  starField.x+=(player.x-starField.x)*follow;
  starField.y+=(player.y-starField.y)*follow;
  const oldX=player.x,oldY=player.y;
  if(eight) {
    const previousGuide=eight.guide;
    integrateOrbit(eight,dt,held.size>0);
    if(previousGuide>.35 && eight.guide<=.35) announce('Orbit destabilizing · Follow the amber path',3);
    speed=eight.speed;
    angle=eight.guide>.12?eight.phase:Math.atan2(eight.bodies[0].y,eight.bodies[0].x);
  } else {
    const response = held.size ? boostTime() : 1/14;
    speed += ((held.size ? boost : coast)-speed)*(1-Math.exp(-dt/response));
    angle += dt*speed;
    perturb(centerBH,dt);
    perturb(player,dt);
  }
  placePair();
  if(companions.length || rival) positionSystem();
  // Count crossed thousandths so the passive gain tracks simulation time.
  const baseline=passiveCoreMass(elapsed)-passiveCoreMass(previousTime);
  if(baseline) {
    // Apply both opponents' gains before grow checks for contact.
    if(chaos && rival) feedRival(baseline);
    grow(0,baseline);
  } else checkContact();
  if(state!=='playing') return;
  player.motionX=(player.x-oldX)/dt;
  player.motionY=(player.y-oldY)/dt;
  history.unshift({x:player.x,y:player.y});
  history.pop();
  if(noticeUntil && elapsed>=noticeUntil) {
    noticeUntil=0;
    objective();
  }
  advanceStar(dt);
  if(state!=='playing') return;
  if(system?.disk) supplyDisk(dt);
  sweepClouds(dt);
  if(state!=='playing') return;
  for (let j=matter.length-1;j>=0;j--) {
    const p = matter[j];
    for (const dust of p.trail) dust.age+=dt;
    while (p.trail.length && p.trail[0].age>.6) p.trail.shift();
    emitDust(p);
    fall(p,dt);
    const {x,y}=p;
    const size = cometSize(p.value);
    if (hypot(x-player.x,y-player.y) < playerRadius()+size) {
      collect(j);
    } else if (hypot(x-centerBH.x,y-centerBH.y) <= coreRadius()+size) {
      matter.splice(j,1);
      burst(x,y,mint);
      mix?.impact(true);
      absorbMatter(0,p.value*45,0);
    } else if(rival && hypot(x-rival.x,y-rival.y)<=radius(rival.mass)+size) {
      matter.splice(j,1);
      burst(x,y,rivalColor);
      mix?.impact(true);
      absorbMatter(0,0,p.value*45);
    } else if(p.tidal && !p.remaining && (p.r<orbit+48 || hypot(x-player.x,y-player.y)<88)) {
      matter.splice(j,1);
      fragment(p);
    } else if(p.age>12) matter.splice(j,1);
    if (state !== 'playing') break;
  }
  next -= dt;
  if (next<=0 && state==='playing') launch();
}

function ring(c,x,y,r,color,w=1,a=0,b=tau) {
  c.strokeStyle=color; c.lineWidth=w; c.beginPath(); c.arc(x,y,r,a,b); c.stroke();
}
function disk(c,x,y,r,color) {
  c.fillStyle=color; c.beginPath(); c.arc(x,y,r,0,tau); c.fill();
}
function glow(c,x,y,r,color) {
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color); g.addColorStop(1,color.slice(0,7)+'00');
  c.fillStyle=g; c.fillRect(x-r,y-r,r*2,r*2);
}
function line(c,x,y,u,v,color,w=1) {
  c.strokeStyle=color; c.lineWidth=w; c.beginPath(); c.moveTo(x,y); c.lineTo(u,v); c.stroke();
}
function resize() {
  ratio=Math.min(2,devicePixelRatio);
  const W=innerWidth,H=innerHeight, narrow=W<=H;
  cx=W/2; cy=H*(survival?.5:narrow?.488:.455);
  scale=Math.min(W/630,H/(narrow?1020: H<550?920:820));
  if(survival) {
    evaporation.cancel();
    scale=Math.min(W/630,H/(narrow?980:860));
  }
  canvas.width=backdrop.width=W*ratio; canvas.height=backdrop.height=H*ratio;
  paintRadar();
}
// These textures use black as zero light. Tint once on load, then render
// with additive blending. The procedural art keeps working during loading.
const art={disks:{}};
function loadArt(name,ready) {
  const image=new Image();
  image.onload=()=>ready(image);
  image.src=`art/${name}.webp`;
}
function tintLight(image,color) {
  const tile=document.createElement('canvas');
  tile.width=tile.height=image.width;
  const c=tile.getContext('2d');
  c.drawImage(image,0,0);
  c.globalCompositeOperation='multiply';
  c.fillStyle=color;
  c.fillRect(0,0,tile.width,tile.height);
  return tile;
}
function drawVeil(c,w,h,opacity) {
  if(!art.veil) return;
  const width=Math.max(w,h*.72), height=Math.max(h,w*.72);
  c.save();
  c.globalCompositeOperation='lighter';
  c.globalAlpha=opacity;
  c.drawImage(art.veil,(w-width)/2,(h-height)/2,width,height);
  c.restore();
}

// Bake seamless depth layers once per palette. Keep the stars independent
// of gameplay randomness, viewport size and the stationary radar markings.
function bakeStars(color) {
  if(starField.color===color) return;
  starField.color=color;
  let seed=713;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  starField.layers=[.16,.46,1].map((depth,j)=>{
    const tile=document.createElement('canvas');
    tile.width=tile.height=1024;
    const c=tile.getContext('2d');
    for(let i=0;i<[1250,510,145][j];i++) {
      const x=rand()*1024,y=rand()*1024;
      const size=.35+depth*(.4+rand()**3*1.05);
      c.globalAlpha=(.18+rand()*.53)*(.55+depth*.45);
      // Wrap halos that straddle a tile edge.
      const star=(u,v)=>{
        if(size>1.2) glow(c,u,v,size*4,color+'66');
        disk(c,u,v,size,color);
      };
      star(x,y);
      const dx=x<8?1024:x>1016?-1024:0,dy=y<8?1024:y>1016?-1024:0;
      if(dx) star(x+dx,y);
      if(dy) star(x,y+dy);
      if(dx&&dy) star(x+dx,y+dy);
    }
    return {depth,pattern:ctx.createPattern(tile,'repeat')};
  });
}
function drawStars() {
  const motion=reducedMotion.matches?0:1;
  const zoom=Math.max(.65,Math.min(1.3,scale));
  ctx.save();
  ctx.globalCompositeOperation='lighter';
  for(const {depth,pattern} of starField.layers) {
    const x=depth*motion*(-elapsed*6-starField.x*.095);
    const y=depth*motion*(elapsed*2.4-starField.y*.095);
    ctx.setTransform(ratio*zoom,0,0,ratio*zoom,(cx+x*zoom)*ratio,(cy+y*zoom)*ratio);
    ctx.fillStyle=pattern;
    ctx.fillRect(-cx/zoom-x,-cy/zoom-y,innerWidth/zoom,innerHeight/zoom);
  }
  ctx.restore();
}
function paintRadar() {
  const W=innerWidth,H=innerHeight;
  bg.setTransform(ratio,0,0,ratio,0,0);
  bg.fillStyle=chaos?'#19090c':survival?'#060b1b':'#020e0e'; bg.fillRect(0,0,W,H);
  drawVeil(bg,W,H,chaos?.24:.37);
  bg.translate(cx,cy);
  bg.scale(scale,scale);
  const w=W/scale,h=H/scale;
  glow(bg,0,0,570,chaos?'#a92b20aa':survival?'#383d9088':levels[level].sky);
  bakeStars(chaos?'#ffcd84':survival?'#bbcaff':'#95ffdd');
  if(survival) return evaporation.radar(bg);
  for(let i=0;i<w;i+=40) for(const x of i?[i,-i]:[0]) {
    line(bg,x,-h,x,h,'#327c6a38',.8);
    for(let y=-Math.ceil(h/80)*80;y<h;y+=80) if(x%80===0) {
      line(bg,x-3,y,x+3,y,'#438b7866');
      line(bg,x,y-3,x,y+3,'#438b7866');
    }
  }
  for(let y=0;y<h;y+=40) for(const j of y?[y,-y]:[0]) line(bg,-w,j,w,j,'#327c6a38',.8);
  for(const r of [80,120,160,240,274,285]) ring(bg,0,0,r,'#33947866');
  bg.setLineDash([3,6]);
  for(const r of [180,220,259]) ring(bg,0,0,r,'#52b89955');
  bg.setLineDash([]);
  bg.textAlign='center'; bg.textBaseline='middle'; bg.font='11px Mono, monospace';
  for(let j=0;j<360;j++) {
    const a=j*PI/180;
    bg.save(); bg.rotate(a);
    line(bg,0,-274,0,j%10===0?-261:j%5===0?-266:-271,j%10===0?'#72eec0':'#398c73',j%10===0?1.5:.8);
    if(j%30===0) {
      ring(bg,0,0,285,'#5dc9acaa',2,-PI/2-.115,-PI/2+.115);
      if(j%90===0) line(bg,0,-289,0,-238,mint,2);
      bg.translate(0,-301); bg.rotate(-a);
      bg.fillStyle='#69b39f'; bg.fillText(String(j).padStart(3,'0'),0,0);
    }
    bg.restore();
  }
}
function drawTracks() {
  if(eight) return drawEight();
  const inner=separation-orbit;
  ctx.setLineDash([5,6]);
  ring(ctx,0,0,inner,'#70ffcdab',1.4);
  ctx.setLineDash([]);
  ring(ctx,0,0,orbit,'#67efbbac',1.45);
  for(let j=0;j<100;j++) {
    const a=j*tau/100;
    disk(ctx,orbit*cos(a),orbit*sin(a),j%5?1:2,mint);
  }
  line(ctx,-7,0,7,0,mint);
  line(ctx,0,-7,0,7,mint);
  ring(ctx,0,0,4,mint,1);
}
window.onresize=resize;
document.fonts.ready.then(resize);
function singularity(r,color,opacity=1) {
  if(r<1) return;
  const plasma=art.disks[color];
  ctx.save();
  ctx.globalAlpha=opacity;
  ctx.globalCompositeOperation='lighter';
  glow(ctx,0,0,r*3,color+'26');
  if(plasma) {
    // The mask's inner ring is 1/6 of the texture width from its centre.
    // Faster inner gas passes the diffuse outer wisps.
    // The texture curls clockwise outwards. Turn it the other way so
    // the wakes trail the flow, independent of the player's orbit.
    const phase=reducedMotion.matches?0:-clock*(color===amber?1.25:.82);
    ctx.scale(r,r);
    ctx.rotate(phase);
    ctx.globalAlpha=opacity*.91;
    ctx.drawImage(plasma,-3,-3,6,6);
    ctx.rotate(phase*.81+2);
    ctx.globalAlpha=opacity*.24;
    ctx.drawImage(plasma,-2.7,-2.7,5.4,5.4);
  } else glow(ctx,0,0,1.9*r,color+'aa');
  ctx.restore();
  drawEventHorizon(r,color);
}
function drawEventHorizon(r,color) {
  disk(ctx,0,0,r,'#000405');
  ring(ctx,0,0,r,color,2.2);
  ring(ctx,0,0,r+.6,'#fffef3',.95);
}
function comet(p,opacity=1) {
  ctx.save();
  if(eight?.guide>.12 && p.bendPhase!=null && finish===0 && p.r>orbit+16 && p.age<1.3) {
    const aim=eightPoint(p.bendPhase);
    ctx.setLineDash([2,5]);
    line(ctx,aim.x,aim.y,p.x,p.y,'#baffed88');
    ctx.setLineDash([]);
    ring(ctx,aim.x,aim.y,5,'#e1fff8',1.5);
  } else if (!eight && finish===0 && p.r>orbit+16 && !(p.age>1.3)) {
    const intercept=p.intercept ?? p.a+p.spin*(p.r-orbit)/p.v;
    ctx.save();
    ctx.rotate(intercept);
    line(ctx,orbit-6,0,orbit+6,0,'#e1fff8',2);
    ctx.setLineDash([2,5]);
    line(ctx,orbit+8,0,p.x*cos(intercept)+p.y*sin(intercept),p.y*cos(intercept)-p.x*sin(intercept),'#baffed88');
    ctx.restore();
  }
  const size = cometSize(p.value);
  // A fixed lifetime turns recent positions into a speed-proportional tail.
  for (const d of p.trail) {
    const fade = 1-d.age/.6;
    ctx.globalAlpha = opacity*.11*fade;
    disk(ctx,d.x,d.y,size*.7*fade,'#7defff');
    ctx.globalAlpha = opacity*fade**.7;
    disk(ctx,d.x+d.dx*d.age,d.y+d.dy*d.age,d.size*fade,'#cbfff8');
  }
  ctx.globalAlpha=opacity;
  ctx.translate(p.x,p.y);
  ctx.rotate(Math.atan2(p.vy,p.vx));
  glow(ctx,0,0,size*3.6,p.tidal?'#ff6723ff':'#baffedbb');
  if(p.tidal) ring(ctx,0,0,size+5+2*sin(clock*10),'#ffae67',1.7);
  if(art.comet) {
    disk(ctx,0,0,size,'#021416');
    ring(ctx,0,0,size*1.3,p.tidal?'#ffc27c':'#caffff',.95);
    ctx.globalCompositeOperation='lighter';
    ctx.drawImage(p.tidal?art.tidal:art.comet,-size*1.9,-size*1.9,size*3.8,size*3.8);
  } else disk(ctx,0,0,size,p.tidal?'#ffca83':'#f3fffb');
  ctx.restore();
}
// Bake the turbulent gas and stellar surface once. The same smooth noise
// at several scales gives both large drifting lobes and fine filaments.
const smooth = t => t*t*(3-2*t);
const noiseGrid=Float32Array.from({length:256*256},random);
function noise(x,y) {
  const ix=Math.floor(x),iy=Math.floor(y);
  const u=smooth(x-ix),v=smooth(y-iy);
  const a=ix&255,b=(ix+1)&255,c=(iy&255)*256,d=((iy+1)&255)*256;
  return (1-v)*(noiseGrid[c+a]*(1-u)+noiseGrid[c+b]*u)
    +v*(noiseGrid[d+a]*(1-u)+noiseGrid[d+b]*u);
}
function turbulence(x,y) {
  const u=x+1.4*noise(x,y),v=y+1.4*noise(y+10,x);
  return .44*noise(u,v)+.28*noise(u*2.3,v*2.3)+.18*noise(u*5,v*5)+.1*noise(u*12,v*12);
}
function gasTint(color,core) {
  const mist=document.createElement('canvas');
  mist.width=mist.height=96;
  const c=mist.getContext('2d');
  c.fillStyle=color;
  c.fillRect(0,0,96,96);
  const pixels=c.getImageData(0,0,96,96);
  for(let y=0;y<96;y++) for(let x=0;x<96;x++) {
    const r2=((x-48)**2+(y-48)**2)/2304;
    const density=turbulence(x/14,y/14);
    pixels.data[(y*96+x)*4+3]=Math.max(0,1-r2)**3*density**2*590;
  }
  c.putImageData(pixels,0,0);
  return {color,core,mist};
}
const cyan=gasTint('#37defc','#abffff'),blue=gasTint('#457fff','#a9caff');
const violet=gasTint('#a06aff','#e3bdff'),rose=gasTint('#ff529b','#ffb2de');
const copper=gasTint('#ff793a','#ffd0a1'),jade=gasTint('#21e4b7','#a4ffe5');
const gasTints=[cyan,blue,violet,rose,copper,jade];
const cloudColors=[[cyan,blue],[rose,violet],[jade,cyan],[copper,rose],[blue,violet]];

// Overlapping translucent wisps build up luminous gas where particles cluster.
function drawMist(fade=1) {
  ctx.save();
  ctx.globalCompositeOperation='lighter';
  for(const p of particles) {
    if(p.bound) continue;
    const r=26+p.size*9;
    const tail=Math.min(.08,20/Math.max(1,hypot(p.vx,p.vy)));
    // Let the gas drift independently of the grain and its velocity trail.
    const t=clock*(.8+p.size*.19)+p.mistPhase;
    const stretch=.07*sin(t*1.3);
    ctx.save();
    ctx.translate(p.x-p.vx*tail+3*cos(t),p.y-p.vy*tail+3*sin(t*.83));
    ctx.rotate(p.mistPhase+.32*sin(t*.74));
    ctx.scale(1+stretch,1-stretch);
    ctx.globalAlpha=.065*fade*(p.age>11?Math.max(0,12-p.age):1);
    ctx.drawImage(p.tint.mist,-r,-r,2*r,2*r);
    ctx.restore();
  }
  ctx.restore();
}
function drawClouds(fade=1) {
  ctx.save();
  ctx.globalCompositeOperation='lighter';
  for(const p of particles) {
    const {x,y}=p;
    const opacity=fade*(p.age>11 ? Math.max(0,12-p.age) : 1);
    ctx.globalAlpha=opacity*.4;
    const tail=Math.min(.065,18/Math.sqrt(p.vx*p.vx+p.vy*p.vy));
    if(p.bound) {
      const start=p.phase-(p.direction>0 ? .43 : 0);
      ring(ctx,player.x,player.y,p.distance,'#ffcd69',p.size,start,start+.43);
    } else line(ctx,x,y,x-p.vx*tail,y-p.vy*tail,p.tint.color,p.size*.85);
    ctx.globalAlpha=opacity*.94;
    const light=p.bound?art.bound:p.tint.grain;
    if(light) {
      const radius=p.size*6;
      ctx.drawImage(light,x-radius,y-radius,2*radius,2*radius);
    } else disk(ctx,x,y,p.size,p.bound?'#fff2ae':p.tint.core);
  }
  ctx.restore();
}
// Bake the granular surface and fine corona rays once, then rotate the
// texture underneath the animated prominences.
function makePhotosphere(kind) {
  const image=document.createElement('canvas');
  image.width=image.height=400;
  const c=image.getContext('2d');
  c.translate(200,200);
  for(let i=0;i<1300;i++) {
    const a=random()*tau,r=100+random()**3*75;
    line(c,97*cos(a),97*sin(a),r*cos(a),r*sin(a),starTypes[kind].color+'1a',random()*2);
  }
  const surface=c.getImageData(100,100,200,200);
  for(let y=0;y<200;y++) for(let x=0;x<200;x++) {
    const r2=((x-100)**2+(y-100)**2)/10000;
    if(r2>1) continue;
    const z=Math.sqrt(1-r2);
    const u=(x-100)/(1+z),v=(y-100)/(1+z);
    const heat=turbulence(u/13,v/13);
    const cells=turbulence(u/3,v/3);
    const light=heat*1.55+cells*.64+z*.54-.96;
    const i=4*(y*200+x);
    const cool=kind==='blue'||kind==='dwarf'||kind==='neutron';
    surface.data[i]=cool?(kind==='blue'?32:152)+light*148:209+light*112;
    surface.data[i+1]=cool?120+light*128:kind==='yellow'?145+light*136:49+light*183;
    surface.data[i+2]=cool?255:24+light**2*106;
    surface.data[i+3]=255;
  }
  c.putImageData(surface,100,100);
  ring(c,0,0,100,starTypes[kind].color,2);
  return image;
}
const photospheres=Object.fromEntries(Object.keys(starTypes).map(kind=>[kind,makePhotosphere(kind)]));
function drawStar(s) {
  const color=s.type?.color??'#ff712c';
  const margin=s.radius*3.4;
  if(Math.abs(s.x)>cx/scale+margin || s.y< -cy/scale-margin || s.y>(innerHeight-cy)/scale+margin) return;
  ctx.save();
  ctx.translate(s.x,s.y);
  ctx.rotate(clock*.085);
  ctx.scale(s.radius/100,s.radius/100);
  glow(ctx,0,0,340,color+'85');
  glow(ctx,0,0,200,color+'ea');
  ctx.drawImage(photospheres[s.kind??'giant'],-200,-200);
  ctx.globalCompositeOperation='lighter';
  if(s.kind==='neutron') {
    ctx.save();
    ctx.rotate(-.55);
    ctx.scale(.68,1);
    ring(ctx,0,0,167,'#dfcaff',8);
    line(ctx,-370,0,370,0,'#c39affbb',16);
    ctx.restore();
  }
  for(let j=0;j<32;j++) {
    ctx.rotate(2.4);
    const flare=(.5+.5*sin(clock*.93+j*7))**3;
    const height=103+flare*(24+17*sin(j*3.4));
    const sweep=16*sin(clock*.45+j*12);
    glow(ctx,98,0,15+flare*53,color+'59');
    for(let k=0;k<4;k++) {
      ctx.strokeStyle=color+'52';
      ctx.lineWidth=k===0?3:1;
      ctx.beginPath();
      ctx.moveTo(96,-15+k);
      ctx.bezierCurveTo(height+k*2,-34+sweep,height+4,17+sweep+k,97,10);
      ctx.stroke();
    }
  }
  ctx.restore();
  if(s.flow>.006) drawPlasma(s,player,s.flow);
  if(s.coreFlow>.006) drawPlasma(s,centerBH,s.coreFlow);
  if(rival && s.rivalFlow>.006) drawPlasma(s,rival,s.rivalFlow);
}
function drawPlasma(s,target,flow) {
  const dx=target.x-s.x,dy=target.y-s.y;
  const length=hypot(dx,dy);
  const intensity=Math.sqrt(flow)*smooth(Math.min(1,length/s.radius));
  const base=.56*Math.min(length,s.radius);
  const span=length-base;
  const lift=span*(.68+.035*sin(clock*2));
  // A monotone quadratic guide: every strand leaves the photosphere
  // and narrows toward the horizon without reversing along the flow axis.
  const height=t=>-(1-t)*(s.radius*.55+lift*t);
  const width=t=>(12+6*intensity)*(1-t)**1.4;
  ctx.save();
  ctx.translate(s.x,s.y);
  ctx.rotate(Math.atan2(dy,dx));
  ctx.globalCompositeOperation='lighter';
  ctx.globalAlpha=intensity;
  ctx.lineCap='round';
  const source=Math.min(.4,s.radius*.2/span);
  const color=s.type?.color??'#ff9737';
  glow(ctx,base+source*span,height(source),s.radius*1.08,color+'de');
  const gradient=ctx.createLinearGradient(base,0,length,0);
  gradient.addColorStop(0,color+'00');
  gradient.addColorStop(.21,color+'ba');
  gradient.addColorStop(.74,target===player?'#ffb75d91':target===rival?'#ff365ece':'#54ffbcce');
  gradient.addColorStop(1,'#fffed9');
  ctx.strokeStyle=gradient;
  for(let j=0;j<23;j++) {
    const spread=2*(j/22)-1;
    ctx.beginPath();
    for(let i=0;i<=32;i++) {
      const t=i/32;
      const ripple=.13*sin(t*7-clock*3+j*.8)*sin(PI*t);
      ctx.lineTo(base+span*t,height(t)+width(t)*(spread+ripple));
    }
    ctx.globalAlpha=intensity*(1-.82*Math.abs(spread));
    ctx.lineWidth=j%3===0?2.6:1;
    ctx.stroke();
  }
  for(let i=0;i<65;i++) {
    const t=((i*.618+clock*(.68+(i%7)*.072))%1)**1.4;
    const x=base+span*t;
    const y=height(t)+width(t)*sin(i*7+t*3);
    ctx.globalAlpha=intensity*sin(PI*t);
    disk(ctx,x,y,.6+i%3*.4,target===player?'#ffdc86':target===rival?rivalColor:mint);
  }
  ctx.restore();
}
// Stable directions keep the ejecta coherent without consuming gameplay RNG.
const novaRays=Array.from({length:112},(_,i)=>{
  const a=i*2.39996, f=.5+.5*sin(i*73.17);
  return {x:cos(a),y:sin(a),speed:.24+.76*f,width:.7+1.6*f,
    tint:[rose,violet,cyan,rose][i%4]};
});
// Both the four-point star and the surrounding gas wind up over the
// last second. Carry their phase into collapse, including an early escape.
function drawNovaCharge(left,collapse=0,bound=false) {
  const still=reducedMotion.matches;
  const winding=Math.max(0,1-left)**3;
  const turn=still?0:1.2*(winding-1)-left*1.1+collapse*(2.1+collapse);
  const pulse=still?.5:.5+.5*cos(tau*(left+.6*(1-winding)));
  const urgency=bound?0:Math.max(0,1-left);
  const power=(.28+.72*pulse)*(.4+.6*urgency);
  const radius=Math.max(36,22/scale)*(.94+.22*power);
  const squeeze=1-.88*smooth(collapse);
  // Play the corona back and forth until the non-looping implosion starts.
  const frame=still || !art.novaMotion ? null : collapse>0 ?
    40+Math.floor(23*collapse) : 39-Math.abs(39-Math.floor(clock*32)%78);
  ctx.save();
  ctx.rotate(turn);
  drawNovaLight(frame===null?radius*squeeze:radius,frame,frame===null?1:squeeze);
  ctx.globalCompositeOperation='lighter';
  ctx.rotate(.55+turn*.38);
  ctx.globalAlpha=power*(1-collapse);
  const span=radius*squeeze*(1+.45*power);
  glow(ctx,0,0,span*1.2,'#ff199866');
  // Swept, opposing lobes make the bloom's rotation visible at phone size.
  for(let i=0;i<2;i++) {
    ctx.rotate(PI);
    ctx.drawImage(rose.mist,-span*.14,-span*.6,span*1.8,span*1.2);
    glow(ctx,span*.65,0,span*.44,'#ff72dfba');
  }
  ctx.restore();
}
// The 12 × 8 sheet holds the rolling corona (0–39), implosion (40–62)
// and expanding shell (63–95). Sample in simulation time so pause freezes it.
function drawNovaFrame(frame,radius) {
  const tile=art.novaMotion.width/12;
  ctx.drawImage(art.novaMotion,frame%12*tile,Math.floor(frame/12)*tile,tile,tile,
    -radius,-radius,2*radius,2*radius);
}
function drawSupernova(wave) {
  ctx.save();
  ctx.translate(wave.x,wave.y);
  ctx.globalCompositeOperation='lighter';
  const age=wave.age, animated=art.novaMotion && !reducedMotion.matches;
  if(age<0) {
    drawNovaCharge(wave.left,1+age/collapseTime);
    ctx.restore();
    return;
  }
  const life=age/afterglowTime, fade=(1-life)**2;
  const r=shockRadius(age), flash=Math.exp(-age*6);
  if(animated) {
    ctx.globalAlpha=1-smooth(life);
    drawNovaFrame(63+Math.floor(33*life),36+r);
  } else {
    ctx.globalAlpha=fade;
    glow(ctx,0,0,72+r*.63,'#a224ff99');
  }
  // A thin luminous front follows the very same radius as the impulse.
  if(age<shockTime) {
    const strength=1-age/shockTime;
    ctx.globalAlpha=strength;
    ring(ctx,0,0,r,'#ff45d94d',12*strength);
    ring(ctx,0,0,r,'#ffcafa',1.8);
    ring(ctx,0,0,r*.93,'#9895ff99',1);
  }
  if(!animated) drawNovaAfterglow(age,life,fade,r);
  ctx.globalAlpha=flash;
  ctx.scale(1,.055);
  glow(ctx,0,0,205,'#ffc5fcff');
  ctx.restore();
}
function drawNovaAfterglow(age,life,fade,r) {
  const travel=shockRange*(1-Math.exp(-age*3.6));
  for(const ray of novaRays) {
    const d=travel*ray.speed, x=d*ray.x, y=d*ray.y;
    const tail=d*.28*(1-life)**3;
    ctx.globalAlpha=fade*.52;
    const size=19+d*.27;
    ctx.drawImage(ray.tint.mist,x-size,y-size,size*2,size*2);
    ctx.globalAlpha=fade;
    line(ctx,x-tail*ray.x,y-tail*ray.y,x,y,ray.tint.color,ray.width);
    disk(ctx,x,y,ray.width*.85,ray.tint.core);
  }
  ctx.globalAlpha=fade;
  drawNovaLight(44+r*.5);
  ctx.globalAlpha=Math.exp(-age*6);
  glow(ctx,0,0,112,'#ff47ceff');
}
// Keep the pink corona visible even over bright gas and the radar markings.
function drawNovaLight(radius,frame=null,bloom=1) {
  ctx.save();
  ctx.globalCompositeOperation='source-over';
  glow(ctx,0,0,radius*bloom,'#26041cea');
  ctx.globalCompositeOperation='lighter';
  glow(ctx,0,0,radius*bloom,'#ff18bc55');
  if(frame!==null) {
    drawNovaFrame(frame,radius);
  } else if(art.nova) {
    ctx.drawImage(art.nova,-radius,-radius,2*radius,2*radius);
  } else {
    ring(ctx,0,0,radius*.46,'#ff96e8',radius*.04);
    ctx.beginPath();
    for(let i=0;i<8;i++) {
      const r=radius*(i%2?.11:.37);
      ctx.lineTo(r*cos(i*PI/4),r*sin(i*PI/4));
    }
    ctx.closePath();
    ctx.fillStyle='#fff5ff';
    ctx.fill();
  }
  ctx.restore();
}
function drawNova(n) {
  const pulse=reducedMotion.matches?0:sin(clock*6);
  ctx.save();
  if(!n.bound && n.r>orbit+16 && n.age<1.3 && (!eight || (eight.guide>.12 && n.bendPhase!=null))) {
    const {x,y}=eight ? eightPoint(n.bendPhase) :
      {x:orbit*cos(n.intercept),y:orbit*sin(n.intercept)};
    ctx.setLineDash([4,5]);
    line(ctx,x,y,n.x,n.y,'#ff93eccc',1.5);
    ctx.setLineDash([]);
    ring(ctx,x,y,9+pulse*2,'#ff8bdc',2);
  }
  ctx.translate(n.x,n.y);
  if(!n.bound) {
    const t=Math.min(.32,60/Math.max(1,hypot(n.vx,n.vy)));
    const x=-n.vx*t,y=-n.vy*t;
    const tail=ctx.createLinearGradient(0,0,x,y);
    tail.addColorStop(0,'#ff4dc9');
    tail.addColorStop(1,'#ff38ba00');
    line(ctx,0,0,x,y,tail,5);
  }
  drawNovaCharge(novaTimeLeft(n),0,n.bound);
  ctx.restore();
}
function drawPair() {
  if(companions.length || rival) drawSystem();
  for(const s of escorts) if(s.remainingMass) drawStar(s);
  if(star) drawStar(star);
  drawMist();
  drawTracks();
  for(const wave of supernovas) drawSupernova(wave);
  drawTrail(1);
  ctx.save();
  ctx.translate(centerBH.x,centerBH.y);
  singularity(coreRadius(),mint);
  ctx.restore();
  if(rival) drawRival();
  drawPlayer(player.x,player.y,playerRadius());
  drawClouds();
  for(const p of matter) comet(p);
  for(const p of particles) if(p.nova) drawNova(p);
}
function drawTrail(opacity) {
  ctx.lineCap='round';
  for(let j=history.length-1;j>0;j--) {
    ctx.globalAlpha=opacity*(1-j/history.length)**2;
    const a=history[j],b=history[j-1];
    line(ctx,a.x,a.y,b.x,b.y,amber,2+ctx.globalAlpha*8);
    line(ctx,a.x*.955,a.y*.955,b.x*.955,b.y*.955,amber);
  }
  ctx.lineCap='butt';
  ctx.globalAlpha=1;
}
function drawPlayer(x,y,pr,phase=0,trim=1) {
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(phase);
  singularity(pr,amber);
  ctx.restore();
  ctx.globalAlpha=trim;
  for(let j=0;j<4;j++) ring(ctx,x,y,pr+8,amber,1.4,j*PI/2+.14,j*PI/2+1.43);
  ctx.globalAlpha=1;
}

function drawReveal() {
  const t=reveal.time/reveal.duration;
  const move=smooth(t), still=reducedMotion.matches;
  const startZoom=reveal.radius/playerRadius();
  const zoom=still ? 1 : startZoom**(1-move);
  const turn=still||eight ? 0 : (reveal.time-reveal.duration)*coast;
  const a=angle+turn, dx=eight?player.x:orbit*cos(a),dy=eight?player.y:orbit*sin(a);
  // Start tracking the remnant, then let the camera settle on the
  // new barycenter. At the handoff both bodies are moving at coast speed.
  const x=dx*move,y=dy*move;
  ctx.setTransform(scale*ratio,0,0,scale*ratio,cx*ratio,cy*ratio);
  ctx.save();
  ctx.translate(x-dx*zoom,y-dy*zoom);
  ctx.scale(zoom,zoom);
  if(!still) {
    // Fade in the wider radar on the same axis as the new orbital tracks.
    ctx.globalAlpha=move;
    ctx.drawImage(backdrop,-cx/scale,-cy/scale,innerWidth/scale,innerHeight/scale);
  }
  ctx.globalAlpha=move;
  drawTracks();
  ctx.rotate(turn);
  drawTrail(move);
  ctx.restore();
  ctx.save();
  if(eight) {
    ctx.translate(x+(rival.x-dx)*zoom,y+(rival.y-dy)*zoom);
    singularity(radius(rival.mass)*zoom,rivalColor,move);
    ctx.restore();
    ctx.save();
    ctx.translate(x+(centerBH.x-dx)*zoom,y+(centerBH.y-dy)*zoom);
  } else ctx.translate(x-separation*zoom*cos(a),y-separation*zoom*sin(a));
  if(still) ctx.globalAlpha=move;
  singularity(coreRadius()*zoom,mint,still?move:1);
  ctx.restore();
  const pr=still ? reveal.radius+(playerRadius()-reveal.radius)*move : playerRadius()*zoom;
  drawPlayer(x,y,pr,reveal.phase*(1-move),move);
}

function drawMerger() {
  for(const wave of supernovas) drawSupernova(wave);
  const other=defeatedByRival?rival:centerBH;
  const otherMass=defeatedByRival?rival.mass:core;
  const otherColor=defeatedByRival?rivalColor:mint;
  const color=mass>otherMass?amber:otherColor;
  const f=finish, close=smooth(Math.min(1,f/.62));
  const settle=Math.max(0,(f-.62)/.38);
  const finalRadius=radius(mass+otherMass);
  const remnant=finalRadius*(1+.055*sin(4*PI*settle)*(1-settle)**2);
  const fade=smooth(Math.min(1,f/.13));
  const phase=contactAngle+speed*2.6*f*(1-f/2)+close*1.7;
  if(f<.4) {
    const inward=smooth(f/.4);
    ctx.save();
    ctx.rotate(inward*1.5);
    ctx.scale(1-inward,1-inward);
    drawMist(1-inward);
    for(const p of matter) comet(p,1-inward);
    drawClouds(1-inward);
    ctx.restore();
  }
  ctx.save();
  const contactOrbit=defeatedByRival||eight?hypot(player.x-other.x,player.y-other.y)*otherMass/(mass+otherMass):orbit;
  if(defeatedByRival||eight) {
    ctx.translate((player.x-contactOrbit*cos(contactAngle))*(1-close),
      (player.y-contactOrbit*sin(contactAngle))*(1-close));
  }
  ctx.rotate(phase);
  if (close<1) {
    for(const [distance,r,hue] of [[-contactOrbit*mass/otherMass,radius(otherMass),otherColor],[contactOrbit,playerRadius(),amber]]) {
      ctx.save();
      ctx.translate(distance*(1-close),0);
      ctx.globalAlpha=1-close;
      singularity(r,hue,1-close);
      ctx.restore();
    }
  }
  ctx.globalAlpha=close;
  singularity(remnant,color,close);
  ctx.globalAlpha=1;
  if(close<1) {
    // Two tangent circles become the left and right halves of one horizon.
    // Both halves share endpoints, so the bridge opens without a jump.
    const seam=(contactOrbit-playerRadius())*(1-close);
    ctx.beginPath();
    for(const side of [1,-1]) {
      const r=side===1?playerRadius():radius(otherMass);
      for(let i=0;i<=96;i++) {
        const u=side*PI*(i/96-.5);
        const x=side*(r*(1+cos(2*u))*(1-close)+remnant*cos(u)*close);
        const y=r*sin(2*u)*(1-close)+remnant*sin(u)*close;
        ctx.lineTo(seam+x,y);
      }
    }
    ctx.closePath();
    ctx.fillStyle='#000706'; ctx.fill();
    const rim=ctx.createLinearGradient(seam-12,0,seam+12,0);
    rim.addColorStop(0,otherColor); rim.addColorStop(1,amber);
    ctx.lineWidth=3; ctx.strokeStyle=rim; ctx.stroke();
    ctx.globalAlpha=close;
    ctx.strokeStyle=color; ctx.stroke();
    ctx.globalAlpha=1;
    glow(ctx,seam,0,65,'#fffad0'+Math.round(210*sin(PI*fade)).toString(16).padStart(2,'0'));
  }
  ctx.restore();
  for(const delay of [.12,.32,.52]) {
    const t=(f-delay)/.48;
    if(t>0 && t<1) {
      ctx.globalAlpha=sin(PI*t)*(1-t);
      ring(ctx,0,0,remnant+310*t,color,2*(1-t));
    }
  }
  ctx.globalAlpha=1;
}
function drawScorePops() {
  if(!scorePops.length) return;
  ctx.save();
  ctx.textAlign='center';
  ctx.textBaseline='middle';
  ctx.lineJoin='round';
  ctx.strokeStyle='#04130f';
  for(const pop of scorePops) {
    const age=clock-pop.last, rise=age/popLife;
    const power=Math.min(1,Math.sqrt(pop.points/300));
    const pulse=Math.max(0,1-age/.18);
    // Keep Survival gains inside the horizon once the inner lane is active.
    const size=(pop.centered?Math.max(11/scale,16):Math.max(14/scale,17))*(1+.42*power+.12*pulse);
    const x=pop.x, y=pop.centered?0:pop.y-size*1.25-42*rise;
    ctx.globalAlpha=Math.min(1,(clock-pop.born+.02)*14,2*(1-rise));
    ctx.font=`${size}px Display, sans-serif`;
    ctx.lineWidth=size*.26;
    const text='+'+(pop.mass ? pop.mass.toFixed(2) : formatScore(pop.points));
    ctx.strokeText(text,x,y);
    const color=survival?evaporation.green:amber;
    ctx.fillStyle=pulse>.5?(survival?'#deffec':'#fff8d6'):color;
    ctx.shadowColor=color;
    ctx.shadowBlur=ratio*(3+6*power);
    ctx.fillText(text,x,y);
    ctx.shadowBlur=0;
  }
  ctx.restore();
}
const galaxy=createGalaxy();
loadArt('veil',image=>{
  art.veil=image;
  paintRadar();
});
loadArt('disk',image=>{
  art.disks[amber]=tintLight(image,'#ffa133');
  art.disks[mint]=tintLight(image,'#58facc');
  art.disks[rivalColor]=tintLight(image,rivalColor);
});
loadArt('mist',image=>{
  for(const tint of gasTints) tint.mist=tintLight(image,tint.color);
});
loadArt('grain',image=>{
  for(const tint of gasTints) tint.grain=tintLight(image,tint.core);
  art.bound=tintLight(image,'#fff2ae');
  art.spark=image;
});
loadArt('nova',image=>{art.nova=image;});
loadArt('nova-motion',image=>{art.novaMotion=image;});
loadArt('comet',image=>{
  art.comet=image;
  art.tidal=tintLight(image,'#ff953a');
});
function draw() {
  if(state==='ready') {
    galaxy.draw(galaxyTime,0);
    return;
  }
  if(zooming() && launchProgress<=.44) {
    galaxy.draw(galaxyTime,launchProgress,reducedMotion.matches);
    return;
  }
  ctx.setTransform(1,0,0,1,0,0);
  ctx.drawImage(backdrop,0,0);
  drawStars();
  if(state==='revealing') return drawReveal();
  ctx.setTransform(scale*ratio,0,0,scale*ratio,cx*ratio,cy*ratio);
  if(zooming()&&!reducedMotion.matches) {
    const zoom=.2+.8*smooth((launchProgress-.44)/.56);
    ctx.scale(zoom,zoom);
  }
  ctx.save();
  if(eight?.departing) drawDeparture(eight.departing);
  if(survival) evaporation.draw();
  else if(eight?.ejected) drawEjection();
  else if(finish===0) drawPair();
  else drawMerger();
  for(const p of sparks) {
    ctx.globalAlpha=Math.min(1,p.life*3);
    line(ctx,p.x,p.y,p.x+p.dx*.045,p.y+p.dy*.045,p.color,2);
  }
  ctx.globalAlpha=1;
  drawScorePops();
  ctx.restore();
  if(zooming()) galaxy.draw(galaxyTime,launchProgress,reducedMotion.matches);
}
reset(true); mode('ready'); resize();
if(window.AudioContext) {
  // On a fresh visit the browser may suspend Web Audio until a gesture.
  // Start in the gesture itself too, since media playback may require it.
  // Decode the launch sound even if playback is waiting for a first tap.
  enableAudio().then(startMenuMusic,()=>{ /* Wait for the first gesture. */ });
  syncAudio();
  canvas.addEventListener('pointerup',startMenuMusic);
  window.addEventListener('click',startMenuMusic);
  window.addEventListener('keydown',e=>{
    if(!e.repeat && !e.ctrlKey && !e.altKey && !e.metaKey &&
       !e.target.closest('button,select,input') && e.code!=='Tab') startMenuMusic();
  });
  document.addEventListener('visibilitychange',()=>{
    if(audio.state==='running') startMenuMusic();
  });
}
let last=performance.now(), accumulator=0, second=-1;
function frame(now) {
  accumulator+=Math.min(.1,(now-last)/1000); last=now;
  while(accumulator>=1/120) { step(1/120); accumulator-=1/120; }
  const gap=survival ? mass*24 : separation-playerRadius()-coreRadius();
  const nearest=eight && rival?Math.min(gap,hypot(player.x-rival.x,player.y-rival.y)-playerRadius()-radius(rival.mass)):gap;
  mix?.update(mass,core,nearest,held.size>0);
  if(second!==Math.floor(elapsed)) {
    second=Math.floor(elapsed);
    document.querySelector('time').textContent='T+ '+clockText(second);
  }
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
