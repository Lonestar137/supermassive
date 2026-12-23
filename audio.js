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
  const master=gain(ac.destination,0);
  const music=gain(master,0), effects=gain(master,0);
  let playing=false, beatAt=0, last=0;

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
    player.play().catch(()=>{
      // A later song change or pause can interrupt an outstanding play().
      if(request===id) unavailable();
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
  function quiet() {
    for(const w of [you,core]) {
      w.density=0;
      w.stream.gain.setTargetAtTime(0,ac.currentTime,.045);
    }
  }
  function impact(enemy) {
    const t=ac.currentTime;
    voice(effects,t,'sine',enemy?105:158,.26,.62,.009,0,0,enemy?31:58);
    voice(effects,t,'triangle',enemy?146:221,.084,.41,.018,460,0,enemy?59:118);
    voice(effects,t,'noise',0,.22,.33,.016,enemy?230:560);
  }
  function eject(pan,duration) {
    const t=ac.currentTime,launch=t+duration*.2;
    const sweep=Math.max(.81,duration*.62);
    voice(effects,t,'sine',76,.22,.46,.012,0,0,32);
    voice(effects,launch,'noise',0,.25,sweep,.09,1050,pan*.8);
    voice(effects,launch,'triangle',580,.11,sweep*.9,.035,1400,pan*.8,65);
  }
  function supernova() {
    const t=ac.currentTime;
    voice(effects,t,'sine',146,.36,1.14,.018,0,0,31);
    voice(effects,t,'noise',0,.33,1.25,.044,740);
    voice(effects,t,'triangle',1175,.085,.95,.009,2400,-.48,587);
    voice(effects,t+.045,'sine',1760,.072,1.36,.024,0,.48,880);
  }
  function update(playerMass,coreMass,gap) {
    const now=ac.currentTime,dt=now-last;
    if(!playing || dt<.027) return;
    last=now;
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
      w.stream.gain.setTargetAtTime(.32*amount,now,amount>.3?.065:.15);
    }
    const urgency=Math.max(0,1-gap/95);
    if(urgency>0 && now>=beatAt) {
      beatAt=now+1.08-.78*urgency;
      voice(effects,now,'sine',99,.17*urgency,.23,.009,0,0,46);
      voice(effects,now+.115,'sine',86,.09*urgency,.17,.008,0,0,48);
    }
  }
  function mode(state) {
    playing=state==='playing';
    quiet();
    if(playing) {
      last=ac.currentTime;
      beatAt=last;
    }
    if(state==='merge') {
      const t=ac.currentTime;
      voice(effects,t,'sine',54,.21,1.53,1.38,0,0,440);
      voice(effects,t,'sine',81,.065,1.5,1.35,0,0,660);
      voice(effects,t+1.36,'sine',112,.27,.68,.02,0,0,27);
      voice(effects,t+1.36,'noise',0,.25,.64,.04,370);
    }
  }
  return {
    track,mode,update,impact,eject,supernova,
    position:()=>player.currentTime,
    feed(caught,missed) { you.density+=caught; core.density+=missed; },
    mix(masterGain,musicGain,effectsGain) {
      master.gain.setTargetAtTime(masterGain,ac.currentTime,.025);
      music.gain.setTargetAtTime(musicGain,ac.currentTime,.07);
      effects.gain.setTargetAtTime(effectsGain,ac.currentTime,.04);
    }
  };
}
