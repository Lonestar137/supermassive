'use strict';
const $ = id => document.getElementById(id);
const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
const backdrop = document.createElement('canvas');
const bg = backdrop.getContext('2d');
const {PI, sin, cos, hypot, random} = Math;
const tau = 2 * PI;
let orbit, separation, contactAngle;
const mint = '#73ffcb', amber = '#ffbf4d';
let scale, cx, cy, ratio, state, angle, speed, elapsed, mass, core, next;
let matter, sparks, history, finish, clock = 0, sound = true, audio;
let star, nextStar, cloudIndex;
levels.forEach((l,i)=>$('level').add(new Option(`${i+1} · ${l.name}`)));
const survivalStart={player:14,core:26};
let level = 0, particles;
let modifiers, fractionalMass, payout;
// 65 thousandths per second. Allow for accumulated fixed-step rounding.
const passiveCoreMass=seconds=>Math.floor(seconds*65+1e-8);
let survival=false, score, scoreRemainder, multiplier, wave, noticeUntil, notice;
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
let launchProgress=0, galaxyTime=0;
const zooming=()=>state==='launching'||state==='returning';
let reveal;
let scorePops;
let supernovas;
const shockRange=190, shockTime=.55, novaLife=1.5;
const clusterGap=.32, popLife=1.45;
const clockText=seconds=>[Math.floor(seconds/60),Math.floor(seconds%60)].map(n=>String(n).padStart(2,'0')).join(':');
const formatScore=value=>value.toLocaleString('en-US');
const held = new Set();

// The transport owns its own clock. A first orbit starts idle music; an
// explicit pause or stop stays in effect across retries and mode changes.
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
  mix ??= createGameAudio(audio,()=>playSong(selectedTrack+(repeatSong?0:1)));
  audio.resume();
}
function syncAudio() {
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
  const song=soundtrack[selectedTrack], running=playback==='playing';
  $('tracks').selectedIndex=selectedTrack;
  $('trackNumber').textContent=`${selectedTrack+1} / ${soundtrack.length}`;
  $('instrument').textContent=song.sound;
  $('tempo').textContent=`${song.bpm} BPM`;
  $('playState').textContent=running?'Now playing':playback==='idle'?'Soundtrack':playback;
  $('seek').max=trackDuration(song);
  $('duration').textContent=clockText(Math.round(trackDuration(song)));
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
const boostTime = () => (.055 + (mass-8)*.015)*100/modifiers.boost;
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

// Start outside the actual viewport, including on wide or portrait screens.
// Ease out the extra travel distance before entering the gravity simulation.
function incoming(intercept,flight,spin) {
  const v=85+random()*50;
  const crossingTime=(300-orbit)/(v+11+(200-orbit)*.22);
  const approach=Math.max(.32,flight-crossingTime);
  const a=intercept-spin*(approach+crossingTime*300/Math.max(orbit,115));
  const edge=Math.min(cx/Math.abs(cos(a)),(sin(a)>0?innerHeight-cy:cy)/Math.abs(sin(a)))/scale;
  const nominal=300+v*approach;
  const r=Math.max(edge+50,nominal);
  return polarPosition({a,r,v,spin,intercept,approach,remaining:approach,
    extra:r-nominal,age:0});
}

// Each grain has its own crossing time and angle. Slightly later grains
// cross farther clockwise so coasting through the cloud sweeps up its tail.
function cloud(center, flight, spin, count, spread) {
  const palette=cloudColors[cloudIndex++%cloudColors.length];
  for(let i=0;i<count;i++) {
    const delay = (random()+random()+random()-1.5)*.55;
    const time = flight+delay;
    const crossing = center + delay*.48 + (random()+random()-1)*spread;
    const drift = spin + (random()-.5)*.16;
    const grain=incoming(crossing,time,drift);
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
  const intercept = angle + (first ? 3.55 : gentle ? [3.2,4.1,2.7][wave%3] : min+random()*(max-min));
  const tidal=system?.fracture && wave%system.fracture===2;
  const value = tidal ? 5 : gentle ? 1 : first ? 2 : 1+Math.floor(random()*3);
  matter.push({...incoming(intercept,flight,spin),value,tidal,trail:[]});
  const [dense,thin]=system?.streams??[100,44];
  cloud(intercept,flight,spin,dense,gentle ? .32 : .42);
  cloud(intercept+1.5+random()*3,flight+.35,-spin,thin,.7);
  wave++;
  if(tidal && wave===3) announce('Tidal breakup · Follow the orange debris',3);
  if(wave%3===2 && (!gentle || wave>=5)) {
    // Offer a reachable alternative to flying straight into the dense cloud.
    const target=intercept+(intercept-angle<(min+max)/2 ? 1 : -1)*Math.min(1.15,(max-min)/2);
    particles.push({...incoming(target,flight,spin),nova:true,size:2.5,tint:rose,mistPhase:target});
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
  if(elapsed<noticeUntil) {
    $('message').textContent=notice;
    return;
  }
  if(particles.some(p=>p.nova)) {
    $('message').innerHTML='<span class="special">✦ Nova incoming</span>';
  } else {
    $('message').textContent=survival ? 'Get the highest score you can' : 'Eat or be eaten';
  }
}
function announce(text,duration) {
  notice=text;
  $('message').textContent=text;
  noticeUntil=elapsed+duration;
}
function resolveNova(n,caught,consumed,stolen=false) {
  multiplier=caught ? multiplier+.25 : 1;
  $('multiplier').textContent=multiplier.toFixed(2)+'×';
  announce(caught ? `✦ Nova caught · ${multiplier.toFixed(2)}× score` :
    `${stolen?'Rival absorbed Nova':consumed?'Core absorbed Nova':'✦ Supernova'} · Multiplier reset to 1×`,1.45);
  if(caught || consumed || stolen) burst(n.x,n.y,stolen?rivalColor:caught?'#ff98ed':mint);
  else {
    supernovas.push({x:n.x,y:n.y,age:0,hit:new Set()});
    mix?.supernova();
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
    wave.age+=dt;
    if(!wave.hit) continue;
    const radius=shockRadius(wave.age);
    for(const p of particles) scatter(wave,p,radius);
    for(const p of matter) scatter(wave,p,radius);
    if(wave.age>=shockTime) wave.hit=null;
  }
  while(supernovas.length && supernovas[0].age>=novaLife) supernovas.shift();
}
function reset(preview = false) {
  modifiers=progress.begin(survival);
  if(preview && playback==='idle' && !pickedSong) {
    selectedTrack=survival?0:soundtrack.findIndex(song=>song.title===levels[level].track);
    showPlayer();
  }
  score=scoreRemainder=wave=noticeUntil=0;
  multiplier=1;
  $('points').textContent='0';
  $('multiplier').textContent='1.00×';
  $('record').textContent=`Best ${formatScore(progress.best(level).score)}`;
  fractionalMass=0;
  payout=0;
  const initial=survival?survivalStart:levels[level];
  mass = initial.player;
  core = initial.core;
  elapsed = 0;
  particles = [];
  $('level').selectedIndex = level;
  angle = -.66; speed = coast; finish = 0;
  star = null;
  cloudIndex = Math.floor(random()*cloudColors.length);
  nextStar = (5+random()*3)*100/modifiers.stars;
  sparks = [];
  scorePops = [];
  supernovas = [];
  for (const bh of [player,centerBH]) Object.assign(bh,{dx:0,dy:0,vx:0,vy:0,x:0,y:0});
  placePair();
  prepareSystem();
  history = Array.from({length:70}, (_,j) => ({
    x:orbit*cos(angle-j*.012),y:orbit*sin(angle-j*.012)
  }));
  matter = [];
  next = 0;
  $('systemName').textContent=system ? `${level+1} · ${system.name}` : '';
  $('systemName').hidden=!system;
  if(system) {
    const units=document.createElement('small');
    units.textContent=`1 unit = ${system.unit.toLocaleString('en-US')} M☉`;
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
  mixer(false);
  mix?.mode(value);
  syncAudio();
  document.body.dataset.state = value;
  document.body.dataset.mode=survival?'survival':'campaign';
  if(!fromLaunch) held.clear();
  const playing = value === 'playing', paused = value === 'paused';
  const transition=zooming()||value==='revealing';
  const ended=value==='won'||value==='lost';
  const final = level===levels.length-1;
  $('campaign').setAttribute('aria-pressed',String(!survival));
  $('survival').setAttribute('aria-pressed',String(survival));
  $('menuRecord').textContent=$('record').textContent;
  $('menu').hidden=!(ended||paused);
  $('modes').inert=transition;
  $('level').hidden=survival;
  $('endless').hidden=!survival;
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
  }
  if(!$('reward').hidden) $('reward').textContent=`◆ +${payout} Flux · Upgrades →`;
  $('start').hidden = playing || value === 'merge';
  $('start').inert=transition;
  $('start').querySelector('span').textContent = paused ? 'Resume' : value === 'ready'||transition ? 'Start orbit' :
    survival ? 'Try again' : value==='won' ? (final ? 'Play again' : `Level ${level+2} →`) : 'Retry level';
  $('pause').disabled = !(playing || paused);
  $('pause').setAttribute('aria-label', paused ? 'Resume' : 'Pause');
  $('symbol').setAttribute('d', paused ? 'M8 6l9 6-9 6Z' : 'M8 5v14M16 5v14');
  $('status').textContent = ({ready:'System ready',playing:'Tracking',paused:'Paused',merge:'Merging',won:'Core absorbed',lost:'Signal lost'})[value];
  $('message').textContent = ({won:final?'Chapter 1 complete':`${levels[level].name} complete`,
    lost:survival?`Survived ${clockText(elapsed)}`:defeatedByRival?'Rival absorbed you':`Level ${level+1} · Signal lost`,
    paused:survival?'Survival paused':`Level ${level+1} · Orbit paused`})[value] || '';
  if(playing && system && !elapsed) announce(system.lesson,4.5);
  else if(playing) objective();
  $('hint').textContent = ended ? `You ${mass.toFixed(3)} · ${defeatedByRival?'Rival':'Core'} ${(defeatedByRival?rival.mass:core).toFixed(3)}` :
    'Hold to accelerate · Release to coast';
}
function start(restart = false) {
  if(zooming()||state==='revealing') return;
  if (!restart && (state === 'playing' || state === 'merge')) return;
  enableAudio();
  const entering=state==='ready';
  const advancing=!restart && state==='won' && level<levels.length-1;
  if(advancing) {
    // The remnant is the new player viewed at the previous system's scale.
    reveal={radius:radius(mass+core),phase:contactAngle+speed*1.3+1.7,time:0,
      duration:reducedMotion.matches ? .35 : 2.6};
  }
  if (!restart && state==='won') level=(level+1)%levels.length;
  if(!restart && state==='won') paintRadar();
  if (restart || state !== 'paused') reset();
  if(entering) launchProgress=0;
  mode(entering?'launching':advancing?'revealing':'playing');
  if(playback==='idle') playSong(selectedTrack,cue);
}
function pause() {
  if (state === 'playing') mode('paused');
  else if (state === 'paused') start();
}
$('start').onclick = () => start();
$('menu').onclick=()=>{
  // Keep the current orbit or merger visible until the galaxy covers it.
  launchProgress=1;
  mode('returning');
};
function chooseMode(endurance) {
  if(survival===endurance || state!=='ready') return;
  survival=endurance;
  paintRadar();
  reset(true);
  mode('ready');
}
$('campaign').onclick=()=>chooseMode(false);
$('survival').onclick=()=>chooseMode(true);
$('upgrades').onclick=$('reward').onclick=()=>{
  if(state==='playing') pause();
  mixer(false);
  progress.open();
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
window.onblur = () => { if (state === 'playing') pause(); else mixer(false); };
window.onkeydown = e => {
  if($('shop').open) return;
  if(e.code==='Escape' && !$('mixer').hidden) { mixer(false); return; }
  if(e.target.closest('#mixer') && !$('mixer').hidden) return;
  if(e.target===$('level')) return;
  if(state==='ready' && (e.code==='ArrowLeft'||e.code==='ArrowRight')) {
    e.preventDefault();
    chooseMode(e.code==='ArrowRight');
    return;
  }
  if(e.target.matches('#menu,#upgrades,#reward,#menuNova') && e.code==='Space') return;
  if (e.code === 'Space') {
    e.preventDefault();
    if (!e.repeat) { start(); held.add('space'); }
  } else if (!e.repeat && (e.code === 'KeyP' || e.code === 'Escape')) pause();
  else if (!e.repeat && e.code === 'KeyM') $('sound').click();
  else if (!e.repeat && e.code === 'KeyR') start(true);
  else if (!e.repeat && e.code === 'KeyU') $('upgrades').click();
};
window.onkeyup = e => { if (e.code === 'Space') held.delete('space'); };
window.onpointerdown = e => {
  if (e.target.closest('#mixer')) return;
  if (!e.target.closest('#music') && !$('mixer').hidden) mixer(false);
  if ((state === 'playing'||state==='launching'||state==='revealing') && !e.target.closest('button,select') && e.button === 0) held.add(e.pointerId);
};
window.onpointerup = window.onpointercancel = e => held.delete(e.pointerId);

const radius = value => 6 + value * .95;
const playerRadius = () => radius(mass);
const coreRadius = () => radius(core);
function collect(j) {
  const [p] = matter.splice(j,1);
  burst(p.x,p.y,amber);
  mix?.impact(false);
  awardCatch(p.value*80);
  grow(p.value*80,0,modifiers.comets);
}
function checkContact() {
  if(state!=='playing') return;
  if(rival) {
    checkRival();
    if(state!=='playing') return;
  }
  if (separation>playerRadius()+coreRadius()) return;
  finishRun(centerBH);
}
function finishRun(other) {
  contactAngle=Math.atan2(player.y-other.y,player.x-other.x);
  payout=progress.finish(!defeatedByRival && mass>core,level,score,elapsed);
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
  // Both modes spiral inward with time. In Survival each unit gained by
  // either hole advances that same spiral by another 1.5 seconds.
  const growth=mass+core-survivalStart.player-survivalStart.core;
  const t=survival ? (elapsed+1.5*growth)*(200-modifiers.stability)/100/150
    : elapsed/(100+level*12);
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
  let ax=-12*bh.dx-4*bh.vx, ay=-12*bh.dy-4*bh.vy;
  // Most of the mutual attraction is balanced by orbital motion.
  const other=bh===player ? centerBH : player;
  const dx=other.x-bh.x,dy=other.y-bh.y;
  const mutual=.28*gravity*(other===player ? mass : core)/(dx*dx+dy*dy)**1.5;
  ax+=dx*mutual; ay+=dy*mutual;
  for(const p of matter) {
    const x=p.x-bh.x,y=p.y-bh.y;
    const d2=x*x+y*y+45**2;
    const pull=gravity*12*p.value**2/(d2*Math.sqrt(d2));
    ax+=pull*x; ay+=pull*y;
  }
  bh.vx+=ax*dt; bh.vy+=ay*dt;
  bh.dx+=bh.vx*dt; bh.dy+=bh.vy*dt;
  const distance=hypot(bh.dx,bh.dy);
  if(distance>36) {
    const k=36/distance;
    bh.dx*=k; bh.dy*=k;
    bh.vx*=.7; bh.vy*=.7;
  }
}

function fall(p,dt) {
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
  const playerPull=gravity*mass/dp2;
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
      // Detonate escaping Novas at the outer radar, not off-screen at 12s.
      const escaping=p.nova && !p.bound && p.age>0 && p.r>=259 && x*p.vx+y*p.vy>0;
      if(p.age<12 && !escaping) continue;
    }
    if(p.nova) resolveNova(p,captured,consumed,stolen);
    particles[i]=particles[particles.length-1];
    particles.pop();
  }
  if (!caught && !missedCount && !stolenCount) return;
  if(stolenCount) feedRival(stolenCount*2);
  mix?.feed(caught,missedCount+stolenCount);
  if(caught) awardCatch(caught*4,modifiers.yield);
  grow(caught*4,missedCount*2,modifiers.particles);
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
  nextStar=elapsed+(24+random()*6)*100/modifiers.stars;
}

function advanceStar(dt) {
  if(system?.gentle) return;
  if(system?.paths) {
    let strongest=null,peak=.025;
    for(let i=companions.length-1;i>=0;i--) {
      const s=companions[i];
      const exposure=system.contested ? smooth(Math.max(0,Math.min(1,(280-hypot(s.x,s.y))/45))) : 1;
      siphon(s,dt,exposure);
      if(!s.remainingMass) companions.splice(i,1);
      if(state!=='playing') return;
      if(!s.remainingMass) continue;
      const flow=Math.max(s.flow,s.coreFlow,s.rivalFlow);
      if(flow>=peak) { strongest=s; peak=flow; }
    }
    const hud=$('plasma');
    hud.hidden=!strongest;
    if(!hud.hidden) {
      const feeds=Number(strongest.flow>=.025)+Number(strongest.coreFlow>=.025)+Number(strongest.rivalFlow>=.025);
      const action=feeds===3?'All siphoning':feeds===2?'Both siphoning':
        strongest.rivalFlow>=.025?'Rival siphoning':strongest.coreFlow>=.025?'Core siphoning':'Siphoning';
      const label=`${action} · ${strongest.type.name} · ${Math.ceil(100*strongest.remainingMass/strongest.initialMass)}% left`;
      if(hud.textContent!==label) hud.textContent=label;
    }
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
  const hud=$('plasma');
  hud.hidden=!nearby;
  if(nearby) {
    const text=s.remainingMass<s.initialMass ? `Plasma +${((s.initialMass-s.remainingMass)/1000).toFixed(2)} mass` :
      'Fly near the star to siphon plasma';
    if(hud.textContent!==text) hud.textContent=text;
  }
}
function plasmaPull(s,body,r,exposure) {
  const reach=(s.radius+r+(s.type?.reach??115))*(body===player?modifiers.plasma/100:1);
  return exposure*smooth(Math.max(0,1-hypot(s.x-body.x,s.y-body.y)/reach));
}
function siphon(s,dt,exposure=1) {
  const strength=plasmaPull(s,player,playerRadius(),exposure);
  s.flow+=(strength-s.flow)*(1-Math.exp(-dt*14));
  s.fraction+=strength*dt*(s.type?s.type.rate*strength:850);
  const available=s.remainingMass;
  let stolen=0,rivalGain=0;
  if(system?.contested || system?.rival) {
    // Both opponents use the same transfer efficiency (900 for the blue giant).
    const rate=s.type.rate*6/11;
    const pull=plasmaPull(s,centerBH,coreRadius(),exposure);
    s.coreFlow+=(pull-s.coreFlow)*(1-Math.exp(-dt*14));
    s.coreFraction+=pull*pull*dt*rate;
    stolen=Math.floor(s.coreFraction);
    s.coreFraction-=stolen;
    if(rival) {
      const drain=plasmaPull(s,rival,radius(rival.mass),exposure);
      s.rivalFlow+=(drain-s.rivalFlow)*(1-Math.exp(-dt*14));
      s.rivalFraction+=drain*drain*dt*rate;
      rivalGain=Math.floor(s.rivalFraction);
      s.rivalFraction-=rivalGain;
    } else s.rivalFlow=0;
  }
  const gain=Math.min(available,Math.floor(s.fraction));
  s.fraction%=1;
  stolen=Math.min(stolen,available-gain);
  rivalGain=Math.min(rivalGain,available-gain-stolen);
  if(gain || stolen || rivalGain) {
    s.remainingMass-=gain+stolen+rivalGain;
    // A loose envelope collapses faster than a compact stellar core.
    s.radius=s.initialRadius*(s.remainingMass/s.initialMass)**(s.type?.shrink??1/3);
    mix?.feed(gain/4,(stolen+rivalGain)/4);
    if(gain) awardCatch(gain,10);
    // Update the rival before grow checks contact for all three horizons.
    if(rivalGain) feedRival(rivalGain);
    grow(gain,stolen);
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
    const delta=dt/(reducedMotion.matches ? .35 : 1.65);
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
  if (state === 'merge') {
    finish = Math.min(1, finish+dt/2.6);
    if (finish === 1) mode(!survival && !defeatedByRival && mass>core?'won':'lost');
  }
  if (state !== 'playing') return;
  const previousTime=elapsed;
  elapsed += dt;
  if(survival && Math.floor(elapsed)>Math.floor(previousTime)) {
    award(timeBonus(),modifiers.time);
  }
  const response = held.size ? boostTime() : 1/14;
  speed += ((held.size ? boost : coast)-speed)*(1-Math.exp(-dt/response));
  angle += dt*speed;
  const oldX=player.x,oldY=player.y;
  perturb(centerBH,dt);
  perturb(player,dt);
  placePair();
  if(companions.length || rival) positionSystem();
  // Count crossed thousandths so the passive gain tracks simulation time.
  const baseline=survival ? 0 : passiveCoreMass(elapsed)-passiveCoreMass(previousTime);
  if(baseline) grow(0,baseline);
  else checkContact();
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
      grow(0,p.value*45);
    } else if(rival && hypot(x-rival.x,y-rival.y)<=radius(rival.mass)+size) {
      matter.splice(j,1);
      burst(x,y,rivalColor);
      mix?.impact(true);
      feedRival(p.value*45);
      checkRival();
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
  cx=W/2; cy=H*(narrow?.488:.455);
  scale=Math.min(W/630,H/(narrow?1020: H<550?920:820));
  canvas.width=backdrop.width=W*ratio; canvas.height=backdrop.height=H*ratio;
  paintRadar();
}
function paintRadar() {
  const W=innerWidth,H=innerHeight;
  bg.setTransform(ratio,0,0,ratio,0,0);
  bg.fillStyle=survival?'#060b1b':'#020e0e'; bg.fillRect(0,0,W,H);
  bg.translate(cx,cy);
  bg.scale(scale,scale);
  const w=W/scale,h=H/scale;
  glow(bg,0,0,570,survival?'#383d9088':levels[level].sky);
  for(let i=0;i<2400;i++) {
    bg.globalAlpha=random()*.6;
    disk(bg,(random()-.5)*w,(random()-.5)*h,random()**4*1.2+.3,survival?'#bbcaff':'#95ffdd');
  }
  bg.globalAlpha=1;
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
const filaments=Array.from({length:340},()=>[random()*tau,random()**2,random(),random()]);
function singularity(r,color,opacity=1) {
  if(r<1) return;
  ctx.save();
  ctx.scale(r/59,r/59);
  ctx.globalCompositeOperation='lighter';
  glow(ctx,0,0,171,color+'42');
  glow(ctx,0,0,96,color+'99');
  for(const [phase,d,len,rate] of filaments) {
    const a=phase+clock*(.24+rate*.5);
    ctx.globalAlpha=opacity*(1-d*.86)*(.15+rate*.5);
    ctx.beginPath();
    for(let j=0;j<=12;j++) {
      const t=j/12, b=a+t*len*1.5, radius=60+d*52*(1-t*.48)+4*sin(b*3+clock);
      ctx.lineTo(cos(b)*radius,sin(b)*radius);
    }
    ctx.lineWidth=.45+len*1.2; ctx.strokeStyle=color; ctx.stroke();
  }
  ctx.restore();
  disk(ctx,0,0,r,'#000706');
  ring(ctx,0,0,r,color,3);
  ring(ctx,0,0,r+1,'#edfff9',1.2);
  ring(ctx,0,0,r-4,color+'55',.9);
}
function comet(p,opacity=1) {
  ctx.save();
  if (finish===0 && p.r>orbit+16 && !(p.age>1.3)) {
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
  ctx.rotate(PI/4);
  const side = size*Math.SQRT2;
  ctx.fillStyle=p.tidal?'#ffca83':'#f3fffb'; ctx.fillRect(-side/2,-side/2,side,side);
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
const cloudColors=[[cyan,blue],[rose,violet],[jade,cyan],[copper,rose],[blue,violet]];

// Overlapping translucent wisps build up luminous gas where particles cluster.
function drawMist(fade=1) {
  ctx.save();
  ctx.globalCompositeOperation='lighter';
  for(const p of particles) {
    if(p.bound) continue;
    const r=34+p.size*10;
    const tail=Math.min(.08,20/Math.max(1,hypot(p.vx,p.vy)));
    // Let the gas drift independently of the grain and its velocity trail.
    const t=clock*(.8+p.size*.19)+p.mistPhase;
    const stretch=.07*sin(t*1.3);
    ctx.save();
    ctx.translate(p.x-p.vx*tail+3*cos(t),p.y-p.vy*tail+3*sin(t*.83));
    ctx.rotate(.32*sin(t*.74));
    ctx.scale(1+stretch,1-stretch);
    ctx.globalAlpha=.092*fade*(p.age>11?Math.max(0,12-p.age):1);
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
    ctx.globalAlpha=opacity*.095;
    disk(ctx,x,y,p.size*2.5,p.bound?amber:p.tint.color);
    ctx.globalAlpha=opacity;
    disk(ctx,x,y,p.size,p.bound?'#fff2ae':p.tint.core);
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
function drawSupernova(wave) {
  const age=wave.age, life=age/novaLife, fade=(1-life)**2;
  const r=shockRadius(age), flash=Math.exp(-age*6);
  ctx.save();
  ctx.translate(wave.x,wave.y);
  ctx.globalCompositeOperation='lighter';
  ctx.globalAlpha=fade;
  glow(ctx,0,0,72+r*.63,'#a224ff99');
  // A thin luminous front follows the very same radius as the impulse.
  if(age<shockTime) {
    const strength=1-age/shockTime;
    ctx.globalAlpha=strength;
    ring(ctx,0,0,r,'#ff45d94d',12*strength);
    ring(ctx,0,0,r,'#ffcafa',1.8);
    ring(ctx,0,0,r*.93,'#9895ff99',1);
  }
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
  ctx.globalAlpha=flash;
  glow(ctx,0,0,112,'#ff47ceff');
  glow(ctx,0,0,52,'#fffaffff');
  ctx.scale(1,.055);
  glow(ctx,0,0,205,'#ffc5fcff');
  ctx.restore();
}
function drawNova(n) {
  const pulse=sin(clock*6);
  ctx.save();
  if(!n.bound && n.r>orbit+16 && n.age<1.3) {
    const x=orbit*cos(n.intercept),y=orbit*sin(n.intercept);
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
  glow(ctx,0,0,36+pulse*4,'#ff33cabb');
  ring(ctx,0,0,16+2*pulse,'#ff96e8',1.5);
  ctx.beginPath();
  for(let i=0;i<8;i++) {
    const r=i%2?4:13;
    ctx.lineTo(r*cos(i*PI/4),r*sin(i*PI/4));
  }
  ctx.closePath();
  ctx.fillStyle='#fff5ff';
  ctx.fill();
  ctx.restore();
}
function drawPair() {
  if(companions.length || rival) drawSystem();
  if(star) drawStar(star);
  drawMist();
  drawTracks();
  for(const wave of supernovas) drawSupernova(wave);
  for(const p of matter) comet(p);
  drawTrail(1);
  ctx.save();
  ctx.translate(centerBH.x,centerBH.y);
  singularity(coreRadius(),mint);
  ctx.restore();
  if(rival) drawRival();
  drawPlayer(player.x,player.y,playerRadius());
  drawClouds();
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
  glow(ctx,x,y,pr*2.7,amber+'ad');
  disk(ctx,x,y,pr,'#0b0903');
  ring(ctx,x,y,pr,amber,4);
  ring(ctx,x,y,pr-2,'#fff0ae',1.3);
  for(let j=0;j<4;j++) ring(ctx,x,y,pr+8,amber,1.4,j*PI/2+.14,j*PI/2+1.43);
  ctx.globalAlpha=1;
}

function drawReveal() {
  const t=reveal.time/reveal.duration;
  const move=smooth(t), still=reducedMotion.matches;
  const startZoom=reveal.radius/playerRadius();
  const zoom=still ? 1 : startZoom**(1-move);
  const turn=still ? 0 : (reveal.time-reveal.duration)*coast;
  const a=angle+turn, dx=orbit*cos(a),dy=orbit*sin(a);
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
  ctx.translate(x-separation*zoom*cos(a),y-separation*zoom*sin(a));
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
  const contactOrbit=defeatedByRival?hypot(player.x-other.x,player.y-other.y)*otherMass/(mass+otherMass):orbit;
  if(defeatedByRival) {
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
    const size=Math.max(14/scale,17)*(1+.42*power+.12*pulse);
    const x=pop.x, y=pop.y-size*1.25-42*rise;
    ctx.globalAlpha=Math.min(1,(clock-pop.born+.02)*14,2*(1-rise));
    ctx.font=`${size}px Display, sans-serif`;
    ctx.lineWidth=size*.26;
    const text='+'+formatScore(pop.points);
    ctx.strokeText(text,x,y);
    ctx.fillStyle=pulse>.5?'#fff8d6':amber;
    ctx.shadowColor=amber;
    ctx.shadowBlur=ratio*(3+6*power);
    ctx.fillText(text,x,y);
    ctx.shadowBlur=0;
  }
  ctx.restore();
}
const galaxy=createGalaxy();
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
  if(state==='revealing') return drawReveal();
  ctx.setTransform(scale*ratio,0,0,scale*ratio,cx*ratio,cy*ratio);
  if(zooming()&&!reducedMotion.matches) {
    const zoom=.2+.8*smooth((launchProgress-.44)/.56);
    ctx.scale(zoom,zoom);
  }
  if(finish===0) drawPair();
  else drawMerger();
  for(const p of sparks) {
    ctx.globalAlpha=Math.min(1,p.life*3);
    line(ctx,p.x,p.y,p.x+p.dx*.045,p.y+p.dy*.045,p.color,2);
  }
  ctx.globalAlpha=1;
  drawScorePops();
  if(zooming()) galaxy.draw(galaxyTime,launchProgress,reducedMotion.matches);
}
reset(true); mode('ready'); resize();
let last=performance.now(), accumulator=0, second=-1;
function frame(now) {
  accumulator+=Math.min(.1,(now-last)/1000); last=now;
  while(accumulator>=1/120) { step(1/120); accumulator-=1/120; }
  mix?.update(mass,core,separation-playerRadius()-coreRadius(),angle);
  if(second!==Math.floor(elapsed)) {
    second=Math.floor(elapsed);
    document.querySelector('time').textContent='T+ '+clockText(second);
  }
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
