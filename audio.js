'use strict';

// Bass root, then the pad voicing, in MIDI notes. Each row lasts one bar.
const soundtrack = [
  {
    title:'Afterglow', bpm:84, key:38, sound:'Warm synth · electric piano', bridge:'piano',
    chords:[
      [38,53,57,60,64], [34,53,57,60,62], [29,52,57,60,65], [36,52,55,60,62],
      [38,53,57,60,64], [34,50,53,57,60], [31,53,57,58,62], [36,52,55,58,62]
    ],
    lead:[[0,69,3],[4,72,2],[7,76,4],[12,74,5],[22,72,2],[26,69,4],
      [34,67,2],[37,69,5],[44,72,3],[50,67,4],[57,64,5]],
    kicks:[0,7,10], snares:[4,12], bass:[0,6,10,14], arp:[2,5,9,12,15]
  },
  {
    title:'Violet Transit', bpm:98, key:33, sound:'Pulse bass · guitar', bridge:'guitar',
    chords:[
      [29,52,57,60,64], [31,50,55,59,62], [33,52,55,60,64], [36,52,55,59,62],
      [29,53,57,60,64], [31,53,57,59,62], [33,52,57,60,64], [28,50,55,59,64]
    ],
    lead:[[2,72,2],[6,76,3],[10,72,2],[14,69,3],[20,71,3],[26,67,4],
      [34,69,3],[40,72,2],[43,76,4],[50,74,3],[54,71,3],[60,67,2]],
    kicks:[0,4,8,12], snares:[4,12], bass:[0,2,4,6,8,10,12,14], arp:[1,3,5,7,9,11,13,15]
  },
  {
    title:'Distant Relay', bpm:72, key:35, sound:'Half-time pads · bells', bridge:'bell',
    chords:[
      [35,54,57,62,66], [35,52,57,61,66], [31,50,54,57,62], [31,52,54,59,62],
      [38,52,57,61,66], [33,52,57,59,61], [28,50,55,59,66], [30,52,57,61,66]
    ],
    lead:[[0,66,7],[10,69,5],[19,73,6],[30,71,9],[44,69,3],[49,66,4],[57,62,5]],
    kicks:[0,6,11], snares:[8], bass:[0,7,12], arp:[3,10,14]
  },
  {
    title:'Blue Hour', bpm:78, key:36, sound:'Electric piano · brushed drums',
    arrangement:'lounge',
    chords:[
      [36,51,55,58,62], [29,51,55,57,62], [34,50,53,57,60], [31,50,53,58,62],
      [32,51,55,58,60], [38,53,56,60,63], [31,53,56,59,62], [36,51,55,58,62]
    ],
    lead:[[2,67,3],[6,70,3],[11,74,5],[19,72,4],[25,69,3],[30,67,2],
      [35,65,5],[42,62,4],[49,65,3],[54,70,4],[60,67,3]],
    bass:[0,7,10], kicks:[0,6,11], snares:[4,12]
  },
  {
    title:'Solar Wind', bpm:102, key:40, sound:'Nylon guitar · marimba · congas',
    arrangement:'coast',
    chords:[
      [40,52,55,59,66], [36,52,55,59,62], [31,50,55,59,64], [38,54,57,62,64],
      [33,52,55,60,64], [40,52,55,59,62], [36,52,55,59,64], [35,51,57,59,66]
    ],
    lead:[[0,71,4],[6,67,3],[10,66,3],[15,64,4],[22,67,3],[27,71,3],
      [32,74,4],[38,71,4],[44,67,3],[51,69,4],[57,66,3],[60,64,3]],
    bass:[0,6,8,14], kicks:[0,8], snares:[3,6,10,14]
  },
  {
    title:'Ice Halo', bpm:68, key:38, sound:'Bowed strings · harp · glass bells',
    arrangement:'ambient', steps:12,
    chords:[
      [38,50,54,57,64], [33,52,57,61,64], [35,50,54,57,61], [31,50,54,59,62],
      [28,52,55,59,66], [35,50,54,57,62], [31,50,55,59,64], [33,52,57,61,64]
    ],
    lead:[[0,69,6],[8,76,4],[14,73,5],[21,69,5],[30,66,6],[36,71,5],[43,69,4]]
  }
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

  // Each partial has its own decay so the attack changes into a softer
  // sustained tone. Slightly inharmonic overtones distinguish glass and wood.
  const partials={
    guitar:[[1,1,1],[2.003,.46,.58],[3.002,.23,.32],[4.006,.115,.21]],
    harp:[[1,1,1],[2,.32,.75],[3.005,.19,.61],[5.01,.055,.28]],
    marimba:[[1,1,1],[3.98,.25,.26],[9.14,.056,.13]],
    bell:[[1,.85,1],[2.01,.25,.71],[2.73,.095,.47],[4.13,.04,.3]]
  };
  function play(out,t,instrument,note,level,duration,pan=0) {
    const pitch=hz(note);
    if(instrument==='piano') {
      // A decaying FM strike gives the keys a bright tine and a mellow tail.
      const carrier=source('sine',pitch),modulator=source('sine',pitch*2.003);
      const depth=gain(carrier.frequency,0),env=gain(out,0);
      depth.gain.setValueAtTime(pitch*.82,t);
      depth.gain.exponentialRampToValueAtTime(1,t+.36);
      env.gain.setValueAtTime(0,t);
      env.gain.linearRampToValueAtTime(level,t+.012);
      env.gain.exponentialRampToValueAtTime(.0001,t+duration);
      modulator.connect(depth);
      carrier.connect(env);
      for(const osc of [carrier,modulator]) {
        osc.start(t);
        osc.stop(t+duration+.02);
      }
      voice(out,t,'sine',pitch*1.006,level*.27,duration,.025,0,pan);
    } else if(instrument==='strings') {
      for(const side of [-1,1]) {
        voice(out,t,'sawtooth',pitch*(1+side*.004),level,duration,duration*.28,1050,side*.65);
      }
    } else {
      for(const [ratio,amplitude,decay] of partials[instrument]) {
        voice(out,t,'sine',pitch*ratio,level*amplitude,duration*decay,.006,0,pan);
      }
      if(instrument==='guitar') voice(out,t,'noise',0,level*.28,.08,.003,2100,pan);
    }
  }
  return {gain,filter,source,voice,play};
}

function createGameAudio(ac,advance) {
  const kit=instruments(ac), {voice,gain,source,filter}=kit;
  const master=gain(ac.destination,0);
  const music=gain(master,0), effects=gain(master,0);
  let stopTrack, current=-1, playing=false, beatAt=0, last=0;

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
  function track(index) {
    if(index===current) return;
    stopTrack?.();
    current=index;
    stopTrack=index<0 ? null : playTrack(ac,kit,music,index,advance);
  }
  function impact(enemy) {
    const t=ac.currentTime;
    voice(effects,t,'sine',enemy?105:158,.26,.62,.009,0,0,enemy?31:58);
    voice(effects,t,'triangle',enemy?146:221,.084,.41,.018,460,0,enemy?59:118);
    voice(effects,t,'noise',0,.22,.33,.016,enemy?230:560);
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
      track(-1);
      const t=ac.currentTime;
      voice(effects,t,'sine',54,.21,1.53,1.38,0,0,440);
      voice(effects,t,'sine',81,.065,1.5,1.35,0,0,660);
      voice(effects,t+1.36,'sine',112,.27,.68,.02,0,0,27);
      voice(effects,t+1.36,'noise',0,.25,.64,.04,370);
    }
  }
  return {
    track,mode,update,impact,
    feed(caught,missed) { you.density+=caught; core.density+=missed; },
    mix(masterGain,musicGain,effectsGain) {
      master.gain.setTargetAtTime(masterGain,ac.currentTime,.025);
      music.gain.setTargetAtTime(musicGain,ac.currentTime,.07);
      effects.gain.setTargetAtTime(effectsGain,ac.currentTime,.04);
    }
  };
}

// Schedule against the audio clock, independently of the canvas frame rate.
function playTrack(ac,kit,out,index,advance) {
  const song=soundtrack[index], step=15/song.bpm;
  const {gain,filter,voice,play}=kit;
  const steps=song.steps??16;
  const bus=gain(out,0);
  bus.gain.setTargetAtTime(1,ac.currentTime,.09);
  const keys=gain(bus,1);
  const delay=ac.createDelay(2);
  delay.delayTime.value=(song.arrangement==='ambient'?4:3)*step;
  const echo=filter(bus,'lowpass',1750);
  keys.connect(delay);
  delay.connect(gain(echo,song.arrangement==='lounge'?.16:.32));
  echo.connect(gain(delay,.75));
  const pads=filter(bus,'lowpass',[780,1060,540][index]??850);
  let position=0, next=ac.currentTime+.03;

  function acoustic(bar,s,t,chord) {
    const ambient=song.arrangement==='ambient',coast=song.arrangement==='coast';
    const bridge=bar%16>=8 && bar%16<12;
    const root=chord[0];
    if(ambient) {
      if(!s) {
        play(bus,t,'strings',root+12,.062,step*20);
        for(const note of chord.slice(1)) play(pads,t,'strings',note,.035,step*19);
        voice(bus,t,'sine',hz(root),.16,step*19,step*2);
      }
      if(s%2===0 && bar%8!==7) {
        const degree=[1,2,3,4,3,2][s/2];
        play(keys,t,'harp',chord[degree]+(bridge?12:0),.065,step*10,(s-5)/9);
      }
    } else {
      // Slightly delayed offbeats on Blue Hour, straight syncopation on Solar Wind.
      if(!coast && s%2) t+=step*.19;
      if(song.bass.includes(s)) {
        const note=root+(s===6 || s===7 ? 7 : 0);
        play(bus,t,'guitar',note,.16,step*(coast?6:9));
      }
      if(coast && s%2===0) {
        const degree=[1,3,2,4,1,2,4,3][s/2];
        play(keys,t,'guitar',chord[degree],.105,step*7,s%4?-.32:.32);
      } else if(!coast && (s===0 || s===10)) {
        chord.slice(1).forEach((note,i)=>{
          play(bus,t+i*.013,'piano',note,s===0?.065:.042,step*(s===0?14:7),i/3-.5);
        });
      }
      if(bar%16!==11) {
        if(song.kicks.includes(s)) {
          voice(bus,t,'sine',108,.235,.38,.006,0,0,39);
          voice(bus,t,'sine',55,.12,.41,.014);
        }
        if(song.snares.includes(s)) {
          if(coast) {
            const pitch=s%4===2?194:269;
            voice(bus,t,'sine',pitch,.105,.26,.004,0,.36,pitch*.78);
            voice(bus,t,'noise',0,.065,.1,.003,980,.36);
          } else {
            voice(bus,t-.045,'noise',0,.087,.43,.06,2100,-.2);
            voice(bus,t,'sine',176,.082,.18,.005,0,0,118);
          }
        }
        if(s%2 || coast) voice(bus,t,'noise',0,s%4===3?.032:.015,.145,.016,5400,-.4);
      }
    }
    if(bridge) {
      if(s===2 || s===7 || s===10) {
        play(keys,t,ambient?'piano':coast?'harp':'marimba',chord[s===7?4:2]+12,.082,step*7,.32);
      }
      return;
    }
    for(const [onset,note,length] of song.lead) {
      if((bar%4)*steps+s!==onset) continue;
      const instrument=ambient?'bell':coast?'marimba':'piano';
      play(keys,t,instrument,note+(bar%16>=12?-12:0),ambient?.07:.113,step*(length+(ambient?10:4)),.23);
    }
  }
  function tick(n,t) {
    const bar=Math.floor(n/steps), s=n%steps, chord=song.chords[bar%8];
    if(song.arrangement) return acoustic(bar,s,t,chord);
    const spacious=index===2, driving=index===1;
    const breakBar=bar%16===11;
    if(s===0) {
      for(const note of chord.slice(1)) {
        for(const side of [-1,1]) {
          voice(pads,t,'sawtooth',hz(note)*2**(side*.004),.031,step*25,step*3,0,.56*side);
        }
      }
    }
    if(song.bass.includes(s)) {
      const pitch=chord[0]+(driving && s%8===6 ? 12 : s===14 && bar%2 ? 7 : 0);
      const duration=step*(driving?3.6:9);
      voice(bus,t,'triangle',hz(pitch),.17,duration,.016,400);
      voice(bus,t,'sawtooth',hz(pitch+12),.053,duration,.018,270);
    }
    if(song.arp.includes(s) && !breakBar) {
      const order=driving?[0,2,1,3,2,1,3,1]:[1,3,2,0,2];
      const degree=order[song.arp.indexOf(s)];
      const note=chord[degree+1]+(bar%8===7?0:12);
      voice(keys,t,'triangle',hz(note),driving?.046:.035,step*4,.022,1550,s%4<2?-.36:.36);
    }
    if(bar%16<8 || bar%16>=12) {
      for(const [onset,note,length] of song.lead) {
        if(n%64!==onset) continue;
        const pitch=hz(note+(bar%16>=12?-12:0));
        voice(keys,t,'triangle',pitch,.084,step*(length+3),.065,1550,-.1);
        voice(keys,t,'sine',pitch*1.004,.045,step*(length+2),.09,0,.18);
      }
    } else if(s===2 || s===7 || s===11) {
      play(keys,t,song.bridge,chord[s===7?4:2]+12,.073,step*8,s===7?.32:-.32);
    }
    if(breakBar) return;
    if(song.kicks.includes(s)) {
      voice(bus,t,'sine',130,.27,.34,.004,0,0,33);
      voice(bus,t,'sine',55,.16,.46,.012);
    }
    if(song.snares.includes(s)) {
      voice(bus,t,'triangle',188,.073,.19,.004,0,0,119);
      voice(bus,t+.008,'noise',0,.112,.34,.008,1800);
      voice(bus,t+.032,'noise',0,.05,.51,.014,870,.25);
    }
    if(s%4===2 || (s%2===0 && !spacious) || (bar%4===3 && s===15)) {
      voice(bus,t,'noise',0,s%4===2?.033:.017,s===14?.21:.09,.005,6200,s%4===2?.3:-.3);
    }
  }
  function schedule() {
    while(next<ac.currentTime+.16) {
      if(position && position%(steps*16)===0 && advance?.()) return;
      if(next>=ac.currentTime-.02) tick(position,next);
      position++;
      next+=step;
    }
  }
  schedule();
  const timer=setInterval(schedule,45);
  return () => {
    clearInterval(timer);
    bus.gain.setTargetAtTime(0,ac.currentTime,.055);
    setTimeout(()=>{bus.disconnect();delay.disconnect();},450);
  };
}
