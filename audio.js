'use strict';

// Tidal Forces in album order. Durations let the deck work before any audio
// downloads. Trim matches the six source recordings to the extended mixes.
const soundtrack=[
  {title:'Roche Limit',file:'roche-limit',duration:298,bpm:106,key:38,trim:-3.1,sound:'Reimagined · Lead guitar'},
  {title:'Signal Through Ice',file:'signal-through-ice',duration:205,bpm:99,key:35,trim:-1.6,sound:'Glass synth · Guitar'},
  {title:'The Long Fall',file:'the-long-fall',duration:268.2,bpm:104,key:37,sound:'Extended · Analog synth'},
  {title:'Tidal Lock',file:'tidal-lock',duration:256,bpm:82,key:40,trim:-4.8,sound:'Organ · Rolling drums'},
  {title:'The Night Side',file:'the-night-side',duration:229,bpm:84,key:33,trim:-.3,sound:'Slide guitar · Piano'},
  {title:'A Sun in Reverse',file:'a-sun-in-reverse',duration:220.5,bpm:96,key:33,sound:'Extended · Electric guitar'},
  {title:'Periapsis',file:'periapsis',duration:192,bpm:132,key:31,trim:-3.5,sound:'Tapped guitar · Synth'},
  {title:'Light Takes Years',file:'light-takes-years',duration:207.8,bpm:88,key:34,sound:'Extended · Electric piano'},
  {title:'When the Stars Go Out',file:'when-the-stars-go-out',duration:344,bpm:92,key:33,trim:-3.2,sound:'Piano · Fuzz guitar'}
];

const hz = note => 440*2**((note-69)/12);

function instruments(ac) {
  const noise=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate);
  const data=noise.getChannelData(0);
  for(let i=0;i<data.length;i++) data[i]=Math.random()*2-1;

  function gain(out,value) {
    const node=ac.createGain();
    node.gain.value=value;
    node.connect(out);
    return node;
  }
  function source(type,freq) {
    if(type==='noise') {
      const src=ac.createBufferSource();
      src.buffer=noise;
      src.loop=true;
      return src;
    }
    const osc=ac.createOscillator();
    osc.type=type;
    osc.frequency.value=freq;
    return osc;
  }
  function filter(out,type,frequency) {
    const node=ac.createBiquadFilter();
    node.type=type;
    node.frequency.value=frequency;
    node.Q.value=.7;
    node.connect(out);
    return node;
  }
  function voice(out,time,type,freq,volume,length,attack=.008,cutoff=0,pan=0,end=0) {
    const src=source(type,freq);
    if(pan) {
      const stereo=ac.createStereoPanner();
      stereo.pan.value=pan;
      stereo.connect(out);
      out=stereo;
    }
    if(cutoff) out=filter(out,type==='noise'?'bandpass':'lowpass',cutoff);
    const env=gain(out,0);
    env.gain.setValueAtTime(0,time);
    env.gain.linearRampToValueAtTime(volume,time+attack);
    env.gain.exponentialRampToValueAtTime(.0001,time+length);
    env.gain.linearRampToValueAtTime(0,time+length+.01);
    if(end) {
      src.frequency.setValueAtTime(freq,time);
      src.frequency.exponentialRampToValueAtTime(end,time+length);
    }
    src.connect(env);
    if(type==='noise') src.start(time,Math.random()*2);
    else src.start(time);
    src.stop(time+length+.02);
  }

  return {gain,filter,source,voice};
}

function createGameAudio(ac,advance,unavailable) {
  const {voice,gain,source,filter}=instruments(ac);
  // Leave normal levels linear. Round off peaks when a blast, dense stream
  // and music coincide with all three sliders high.
  const ceiling=ac.createWaveShaper();
  ceiling.curve=Float32Array.from({length:2049},(_,i)=>{
    const x=i/1024-1;
    return Math.abs(x)<.48?x:Math.sign(x)*(.48+.19*Math.tanh((Math.abs(x)-.48)/.19));
  });
  ceiling.connect(ac.destination);
  const master=gain(ceiling,0);
  const music=gain(master,0), effects=gain(master,0);
  let playing=false, beatAt=0, last=0, boosting=false, boostAt=0;
  let cues=gain(effects,1);

  // Load once, off the gameplay path. The synth works immediately and
  // remains available if a device cannot fetch or decode a particular clip.
  const clips={};
  const grains={density:0,level:gain(effects,0)};
  const plasma={density:0,level:gain(effects,0)};
  async function load(name,loop) {
    try {
      const response=await fetch(`assets/sfx/${name}.wav`);
      if(!response.ok) return;
      const buffer=await ac.decodeAudioData(await response.arrayBuffer());
      if(!loop) {
        clips[name]=buffer;
        return;
      }
      const src=ac.createBufferSource();
      src.buffer=buffer;
      src.loop=true;
      src.connect(loop.level);
      src.start();
      loop.src=src;
    } catch { /* Continue with synthesized feedback. */ }
  }
  load('particles',grains);
  load('plasma',plasma);
  for(const name of ['zoom-in','zoom-out','matter','nova','nova-charge','nova-blast','supernova','boost']) load(name);

  function hit(name,volume,rate=1,time=ac.currentTime) {
    if(!clips[name]) return false;
    const src=ac.createBufferSource();
    src.buffer=clips[name];
    src.playbackRate.value=rate;
    src.connect(gain(cues,volume));
    src.start(time);
    return true;
  }

  // Reuse one streaming element across song changes so mobile browsers only
  // need one playback gesture. The music still passes through both gain controls.
  const player=new Audio();
  const trim=gain(music,1);
  ac.createMediaElementSource(player).connect(trim);
  let current=-1, request=0;
  player.onended=()=>{ if(player.ended) advance(); };
  player.onerror=()=>{ if(player.error) unavailable(); };
  function track(index,offset=0) {
    const id=++request;
    if(index<0) {
      player.pause();
      return;
    }
    const song=soundtrack[index];
    if(current!==index || player.error) {
      current=index;
      player.src=`music/${song.file}.mp3`;
      trim.gain.value=10**((song.trim??0)/20);
    }
    player.currentTime=offset;
    player.play().catch(error=>{
      // A later song change or pause can interrupt an outstanding play().
      if(request===id) unavailable(error);
    });
  }

  // Continuous voices: grains feed an envelope, never individual notes.
  function well(enemy) {
    const stream=gain(effects,0);
    const rush=filter(stream,'bandpass',enemy?205:420);
    const air=source('noise');
    air.connect(rush);
    air.start();
    const body=source(enemy?'triangle':'sine',100);
    body.connect(gain(stream,enemy?.33:.27));
    body.start();
    const resonance=source('sine',102);
    resonance.connect(gain(stream,.16));
    resonance.start();
    return {stream,rush,body,resonance,density:0};
  }
  const you=well(false), core=well(true);
  function flow(layer,dt,now,amount,rate) {
    const fullness=1-Math.exp(-layer.density/9);
    layer.density*=Math.exp(-dt/.17);
    if(!layer.src) return;
    layer.level.gain.setTargetAtTime(amount*Math.sqrt(fullness),now,fullness>.12?.018:.075);
    layer.src.playbackRate.setTargetAtTime(rate+.46*fullness,now,.065);
  }
  function quiet() {
    boosting=false;
    for(const layer of [grains,plasma]) {
      layer.density=0;
      layer.level.gain.setTargetAtTime(0,ac.currentTime,.02);
    }
    for(const w of [you,core]) {
      w.density=0;
      w.stream.gain.setTargetAtTime(0,ac.currentTime,.045);
    }
  }
  function impact(enemy,value=1) {
    const t=ac.currentTime;
    const weight=Math.min(4,value-1);
    const sampled=hit('matter',enemy?.56:1.15+weight*.1,enemy?.65:1.12-.075*weight);
    voice(cues,t,'sine',enemy?105:158,sampled?.095:.26,.62,.009,0,0,enemy?31:58);
    // A short, rising overtone distinguishes a catch from the core's thud.
    if(!enemy) {
      const note=hz(soundtrack[Math.max(0,current)].key+36);
      voice(cues,t+.023,'sine',note*.75,.12,.22,.005,0,0,note*1.5);
      if(weight) voice(cues,t+.075,'sine',note*1.5,.045+.012*weight,.32);
    }
    if(!sampled) {
      voice(cues,t,'triangle',enemy?146:221,.084,.41,.018,460,0,enemy?59:118);
      voice(cues,t,'noise',0,.22,.33,.016,enemy?230:560);
    }
  }
  function reward(multiplier=1) {
    const t=ac.currentTime;
    const root=hz(soundtrack[Math.max(0,current)].key+36);
    const lift=Math.min(1.25,1+(multiplier-1)*.16);
    hit('nova',.52,lift*.84);
    // The glass strike resolves in the key of the current track.
    voice(cues,t,'sine',root,.14,.38,.004,0,0,root*1.5);
    voice(cues,t+.068,'sine',root*1.5,.12,.51,.006);
    voice(cues,t+.15,'sine',root*2,.095,.7,.008);
  }
  function eject(pan,duration) {
    const t=ac.currentTime,launch=t+duration*.2;
    const sweep=Math.max(.81,duration*.62);
    hit('boost',.75,.64,launch);
    voice(cues,t,'sine',76,.22,.46,.012,0,0,32);
    voice(cues,launch,'noise',0,.25,sweep,.09,1050,pan*.8);
    voice(cues,launch,'triangle',580,.11,sweep*.9,.035,1400,pan*.8,65);
  }
  function supernova() {
    if(hit('nova-blast',1.18)) return;
    const t=ac.currentTime;
    voice(cues,t,'sine',146,.36,1.14,.018,0,0,31);
    voice(cues,t,'noise',0,.33,1.25,.044,740);
    voice(cues,t,'triangle',1175,.075,.95,.009,2400,-.48,587);
    voice(cues,t+.045,'sine',1760,.06,1.36,.024,0,.48,880);
  }
  function update(playerMass,coreMass,gap,held) {
    const now=ac.currentTime,dt=now-last;
    if(!playing) return;
    if(held && !boosting && now>=boostAt) {
      hit('boost',.45,1.12);
      boostAt=now+.24;
    }
    boosting=held;
    if(dt<.027) return;
    last=now;
    flow(grains,dt,now,.48,.67);
    flow(plasma,dt,now,.65,.82);
    const root=hz(soundtrack[Math.max(0,current)].key+12);
    for(const w of [you,core]) {
      const enemy=w===core;
      const m=enemy?coreMass:playerMass;
      const depth=root*2**((24-m)/48);
      const amount=1-Math.exp(-w.density/9);
      w.density*=Math.exp(-dt/.23);
      w.body.frequency.setTargetAtTime(depth,now,.16);
      w.resonance.frequency.setTargetAtTime(depth+(enemy?5:1),now,.16);
      w.rush.frequency.setTargetAtTime(enemy?275-130*amount:350+540*amount,now,.09);
      w.stream.gain.setTargetAtTime((enemy?.21:.26)*amount,now,amount>.3?.065:.15);
    }
    const urgency=Math.max(0,1-gap/95);
    if(urgency>0 && now>=beatAt) {
      beatAt=now+1.08-.78*urgency;
      voice(cues,now,'sine',99,.17*urgency,.23,.009,0,0,46);
      voice(cues,now+.115,'sine',86,.09*urgency,.17,.008,0,0,48);
    }
  }
  // Short glass taps and softer dial detents share the effects mix. Tie the
  // pitch to the slider position and cap the rate on high-refresh touchscreens.
  let tickAt=0;
  function tick(position) {
    const t=ac.currentTime;
    if(t<tickAt) return;
    tickAt=t+.052;
    const note=520*2**(position*1.4);
    voice(cues,t,'sine',note,.115,.063,.002,0,0,note*.79);
    voice(cues,t,'noise',0,.07,.032,.001,2500);
  }
  function select(semitones=0) {
    const t=ac.currentTime, note=hz(74+semitones);
    voice(cues,t,'sine',note*.68,.17,.095,.002,0,0,note*.32);
    voice(cues,t,'noise',0,.14,.041,.001,2100);
    voice(cues,t+.009,'sine',note,.096,.155,.004);
    voice(cues,t+.017,'sine',note*1.5,.043,.12,.003);
  }
  function zoom(inward,duration) {
    const t=ac.currentTime, name=inward?'zoom-in':'zoom-out';
    const clip=clips[name];
    // A compact sweep also covers a first tap before decoding finishes.
    if(clip && duration>=1) hit(name,.95,clip.duration/duration);
    else {
      voice(cues,t,'noise',0,.32,duration,duration*(inward?.55:.23),710);
      voice(cues,t,'sine',inward?90:540,.14,duration,duration*.35,0,0,inward?540:90);
    }
    select(inward?0:-7);
  }
  function mode(state,zoomDuration=1.65) {
    // Retire scheduled hits as well as audible tails on pause or restart.
    if(state==='paused' || state==='returning' || state==='playing') {
      cues.gain.setTargetAtTime(0,ac.currentTime,.01);
      cues=gain(effects,1);
    }
    playing=state==='playing';
    quiet();
    if(playing) {
      last=ac.currentTime;
      beatAt=last;
      boostAt=last;
    }
    if(state==='launching' || state==='returning') zoom(state==='launching',zoomDuration);
    if(state==='won') reward(2);
    if(state==='merge') {
      const t=ac.currentTime;
      voice(cues,t,'sine',54,.21,1.53,1.38,0,0,440);
      voice(cues,t,'sine',81,.065,1.5,1.35,0,0,660);
      hit('supernova',1.1,.8,t+1.36);
      voice(cues,t+1.36,'sine',112,.18,.68,.02,0,0,27);
      voice(cues,t+1.36,'noise',0,.25,.64,.04,370);
    }
  }
  return {
    track,mode,update,impact,eject,supernova,reward,select,tick,
    collapse(duration) {
      // The blast fires separately when the simulation reaches the flash.
      const charge=clips['nova-charge'];
      if(charge) hit('nova-charge',.92,charge.duration/duration);
      voice(cues,ac.currentTime,'sine',155,.092,duration,duration*.79,0,0,790);
    },
    fracture() { if(!hit('supernova',.51,1.85)) impact(false); },
    position:()=>player.currentTime,
    feed(caught,missed,siphoning=false) {
      you.density+=caught;
      core.density+=missed;
      const layer=siphoning?plasma:grains;
      layer.density+=caught;
    },
    mix(masterGain,musicGain,effectsGain) {
      master.gain.setTargetAtTime(masterGain,ac.currentTime,.025);
      music.gain.setTargetAtTime(musicGain,ac.currentTime,.07);
      effects.gain.setTargetAtTime(effectsGain,ac.currentTime,.04);
    }
  };
}
