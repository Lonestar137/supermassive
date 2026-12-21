'use strict';

// Public-domain themes, arranged for the orbit. Each melody bar is a
// sequence of MIDI pitch / duration pairs. Zero pitch is a rest.
const westernChords={
  a:[33,52,57,60,64], G:[31,50,55,59,62], E:[28,52,56,59,64],
  F:[29,53,57,60,65], C:[36,52,55,60,64], d:[38,50,53,57,62],
  D:[26,50,54,57,62], e:[28,52,55,59,64], B:[35,51,54,59,63],
  A:[33,52,57,61,64], b:[35,54,59,62,66]
};
const classics=[
  {
    title:'Greensleeves', sound:'Whistle · galloping guitar', key:33,
    bpm:88, steps:12, beat:3,
    form:['theme','answer','ride','break','duet','finale'],
    changes:'aGaEaGaa',
    theme:[
      [72,4,74,2,76,3,77,1,76,2],[74,4,71,2,67,3,69,1,71,2],
      [72,4,69,2,69,3,68,1,69,2],[71,4,68,2,64,4,69,2],
      [72,4,74,2,76,3,77,1,76,2],[74,4,71,2,67,3,69,1,71,2],
      [72,3,71,1,69,2,68,3,66,1,68,2],[69,10,71,2]
    ],
    answerChords:'CGaECGaa',
    answer:[
      [79,6,79,3,78,1,76,2],[74,4,71,2,67,3,69,1,71,2],
      [72,4,69,2,69,3,68,1,69,2],[71,4,68,2,64,6],
      [79,6,79,3,78,1,76,2],[74,4,71,2,67,3,69,1,71,2],
      [72,3,71,1,69,2,68,3,66,1,68,2],[69,12]
    ]
  },
  {
    title:'Mountain King', sound:'Grieg · strings & electric guitar', key:28,
    bpm:116, steps:16, chase:true,
    form:['theme','ride','answer','duet','break','ride','answer','finale'],
    changes:'eAeBeAee',
    theme:[
      [64,2,66,2,67,2,69,2,71,2,67,2,71,4],[70,2,66,2,70,4,69,2,65,2,69,4],
      [64,2,66,2,67,2,69,2,71,2,67,2,71,2,76,2],[75,2,71,2,67,2,71,2,75,8]
    ],
    answerChords:'GDaBeCGD',
    answer:[
      [79,3,78,1,76,2,74,2,71,4,74,4],[78,2,74,2,69,4,74,2,76,2,78,4],
      [76,4,72,2,69,2,72,4,76,4],[75,2,71,2,66,4,71,4,75,4],
      [76,6,71,2,67,4,71,4],[72,4,67,2,64,2,67,4,72,4],
      [71,2,74,2,79,4,78,2,76,2,74,4],[69,4,74,4,66,6,0,2]
    ]
  },
  {
    title:'Blue Danube', sound:'Strauss · orbital waltz', key:38,
    bpm:120, steps:12, waltz:true,
    form:['theme','duet','ride','answer','break','theme','answer','ride','duet','break','answer','finale'],
    changes:'DDDDAAAA',
    theme:[
      [62,4,66,4,69,4],[81,6,81,2,0,4],[78,4,78,4,0,4],[62,4,66,4,69,4],
      [81,6,81,2,0,4],[79,4,79,4,0,4],[61,4,64,4,69,4],[76,6,74,6]
    ],
    answerChords:'GDADeAGD',
    answer:[
      [71,4,74,4,79,4],[78,8,74,4],[73,4,76,4,81,4],[78,8,74,4],
      [76,6,74,2,71,4],[69,4,73,4,76,4],[79,4,78,4,76,4],[74,12]
    ]
  },
  {
    title:'New World Largo', sound:'Dvořák · slide guitar & whistle', key:36,
    bpm:78, steps:16, slide:true,
    form:['theme','duet','answer','break','ride','finale'],
    changes:'CGFCCGFC',
    theme:[
      [76,3,79,1,79,4,76,3,74,1,72,4],[74,3,76,1,79,3,76,1,74,8],
      [76,3,79,1,79,4,76,3,74,1,72,4],[74,3,76,1,74,3,72,1,72,8]
    ],
    answerChords:'aFeaFdGC',
    answer:[
      [69,6,72,2,76,4,79,4],[77,8,76,4,72,4],[71,6,74,2,76,8],[72,8,69,8],
      [69,4,72,4,77,6,76,2],[74,6,69,2,65,8],[67,4,71,4,74,4,79,4],[76,8,72,8]
    ]
  }
];

const suites=[
  {title:'Danse Macabre', sound:'Saint-Saëns · Ghost waltz', key:31,
    bpm:128, steps:12, bars:96, score:danseMacabre},
  {title:'Moonlight Sonata', sound:'Beethoven · Lunar noir', key:37,
    bpm:62, steps:12, beat:3, bars:36, score:moonlight, level:.68},
  {title:'Mars', sound:'Holst · Brass & war drums', key:31,
    bpm:116, steps:20, bars:56, score:mars, level:1.42}
];

// Bass root, then the pad voicing, in MIDI notes. Each row lasts one bar.
const soundtrack = [
  ...suites,
  ...classics,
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
const stepSeconds = song => 60/song.bpm/(song.beat??4);
const trackSteps = song => (song.steps??16)*(song.bars??(song.form ? song.form.length*8 : 16));
const trackDuration = song => trackSteps(song)*stepSeconds(song);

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
    if(instrument==='whistle') {
      const tone=source('sine',pitch), vibrato=source('sine',5.1);
      const env=gain(out,0), bend=gain(tone.detune,0);
      bend.gain.setValueAtTime(0,t);
      bend.gain.linearRampToValueAtTime(15,t+Math.min(.24,duration));
      vibrato.connect(bend);
      tone.frequency.setValueAtTime(pitch*.962,t);
      tone.frequency.exponentialRampToValueAtTime(pitch,t+.055);
      env.gain.setValueAtTime(0,t);
      env.gain.linearRampToValueAtTime(level,t+Math.min(.09,duration*.4));
      env.gain.linearRampToValueAtTime(level*.73,t+duration*.72);
      env.gain.linearRampToValueAtTime(0,t+duration);
      tone.connect(env);
      for(const osc of [tone,vibrato]) {
        osc.start(t);
        osc.stop(t+duration+.01);
      }
      voice(out,t,'noise',0,level*.19,duration,.025,2600);
    } else if(instrument==='piano') {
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
  let player, current=-1, playing=false, beatAt=0, last=0;
  const orbit={pressure:0,angle:0,preview:true};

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
  function track(index,offset=0) {
    player?.stop();
    current=index;
    player=index<0 ? null : playTrack(ac,kit,music,index,advance,orbit,offset);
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
  function update(playerMass,coreMass,gap,angle) {
    const now=ac.currentTime,dt=now-last;
    if(!playing || dt<.027) return;
    last=now;
    orbit.angle=angle;
    orbit.pressure=Math.max(0,Math.min(1,1-gap/210));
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
    if(state!=='paused') orbit.preview=!playing;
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
    position:()=>player?.position()??0,
    feed(caught,missed) { you.density+=caught; core.density+=missed; },
    mix(masterGain,musicGain,effectsGain) {
      master.gain.setTargetAtTime(masterGain,ac.currentTime,.025);
      music.gain.setTargetAtTime(musicGain,ac.currentTime,.07);
      effects.gain.setTargetAtTime(effectsGain,ac.currentTime,.04);
    }
  };
}

// Eight-bar sections choose the melody and instrumentation. Sample the
// orbit on musical subdivisions so flybys never move a beat off the grid.
function westernScore(ac,kit,song,bus,keys,pads,orbit) {
  const {gain,filter,play,voice}=kit;
  const step=stepSeconds(song), half=song.steps/2;
  const amp=ac.createWaveShaper();
  amp.curve=Float32Array.from({length:1025},(_,i)=>Math.tanh(4*(i/512-1)));
  amp.connect(filter(gain(bus,.056),'lowpass',1650));
  const picking=[1,3,2,4], climbing=[1,2,3,4];
  return (bar,s,t)=>{
    const section=Math.floor(bar/8)%song.form.length, part=song.form[section];
    const j=bar%8, answer=part==='answer'||part==='duet'&&song.beat===3;
    const chords=answer?song.answerChords:song.changes;
    const chord=westernChords[chords[j]];
    const pressure=orbit.preview ? .15+.85*section/(song.form.length-1) : orbit.pressure;
    const drive=Math.max(pressure,part==='finale'?.65:part==='ride'?.38:.08);
    const quiet=part==='break'&&pressure<.78;
    const beat=song.waltz?4:half;
    const accent=song.waltz ? 1+.32*Math.cos(orbit.angle) : 1;
    const root=chord[0];
    if(s%beat===0) {
      if(!s || !song.waltz) {
        play(bus,t,'guitar',root+(s?7:0),.178,step*(beat+3));
      } else {
        // Waltz afterbeats swell as the amber hole crosses the right spoke.
        for(const note of chord.slice(2)) play(keys,t,'guitar',note,.044*accent,step*4);
      }
      if(!quiet && (!s || !song.waltz || drive>.6)) {
        voice(bus,t,'sine',118,.105+.156*drive,.38,.006,0,0,44);
      }
      if(!s && (drive>.21 || part==='duet' || quiet)) {
        for(const note of chord.slice(1)) play(pads,t,'strings',note,.016+.021*drive,step*song.steps*1.4);
      }
    }
    if(s%2===0) {
      const order=part==='ride'||section%2 ? climbing : picking;
      const note=chord[order[(s/2)%4]];
      play(keys,t,quiet?'harp':'guitar',note+(quiet?12:0),.062*accent,step*5,s%4?.46:-.46);
      if(!quiet && drive>.28) voice(bus,t,'noise',0,.037*drive,.13,.004,6500,-.3);
    }
    if(!quiet && s%half===Math.floor(half/2) && !song.waltz) {
      voice(bus,t,'triangle',435,.052,.11,.004,1300,.26,230);
      if(drive>.2) voice(bus,t,'noise',0,.13*drive,.24,.003,2200,.14);
    }
    if(!quiet && j%4===3 && s>=song.steps-3) {
      voice(bus,t,'sine',194,.11*drive,.31,.006,0,.24,87);
    }
    if(part==='ride'||quiet) {
      // Leave space for an instrumental solo between statements of the tune.
      if(s===0 || s===half || s===half+2) {
        const note=chord[s===0?3:s===half?4:2]+12;
        play(keys,t,quiet?'bell':'marimba',note,.076,step*(quiet?12:6),.23);
      }
      if(quiet || j<4) return;
    }
    const phrase=answer?song.answer:song.theme;
    const notes=song.chase&&!answer&&j===7 ? [76,2,71,2,67,2,71,2,76,8] : phrase[j%phrase.length];
    let onset=0;
    for(let i=0;i<notes.length;i+=2) {
      const n=notes[i], length=notes[i+1];
      if(s===onset && n) {
        const d=length*step;
        const pluck=(song.chase&&drive<.46 || song.slide&&section===0 || part==='ride');
        if(!pluck) play(keys,t,'whistle',n,.087,d*.96);
        if(pluck || part==='duet' || drive>.48) {
          const pitch=n-(pluck&&!song.chase?0:12);
          play(keys,t,'guitar',pitch,pluck?.131:.08,d*1.6,-.23);
          if(song.slide) voice(keys,t,'triangle',hz(pitch)*.94,.052,d,.035,1250,.22,hz(pitch));
        }
        if(pressure>.52) {
          voice(amp,t,'sawtooth',hz(n-12),.44*(pressure-.52),d*1.35,.009,1800);
          voice(amp,t,'triangle',hz(n-5),.28*(pressure-.52),d*1.2,.012);
        }
        break;
      }
      onset+=length;
    }
  };
}

// The waltz alternates a chromatic fiddle call with a whistled answer.
function danseMacabre({play,voice,bus,keys,pads,step}) {
  const chords=[
    [31,50,55,58],[31,50,55,58],[26,50,54,57],[26,48,54,57],
    [31,50,55,58],[27,51,55,58],[26,48,54,57],[31,50,55,58]
  ];
  const call=[
    [74,2,79,2,82,3,81,1,79,4],[78,2,79,2,81,2,82,2,79,4],
    [78,2,81,2,84,3,82,1,81,4],[75,4,69,4,74,4],
    [74,1,75,1,74,2,70,2,67,6],[74,1,75,1,74,2,69,2,66,6],
    [74,1,75,1,74,2,69,2,66,2,69,2,72,2],[70,4,67,8]
  ];
  const answer=[
    [67,4,70,4,74,4],[79,6,77,2,75,2,74,2],[72,4,69,4,66,4],[69,8,74,4],
    [70,6,69,2,67,4],[63,4,67,4,70,4],[69,2,72,2,75,4,78,4],[79,12]
  ];
  return (bar,s,t)=>{
    const part=Math.floor(bar/8), j=bar%8, chord=chords[j];
    const sparse=part===6||bar<4, full=part===4||part>=9;
    if(sparse && s%4===0) play(keys,t,'bell',62,.088,step*16,.24);
    if(!s && sparse && j>=2) {
      for(const n of [69,75]) play(pads,t,'strings',n,.041,step*15);
    }
    if(bar<2) return;
    if(!s) {
      play(bus,t,'guitar',chord[0],.21,step*11);
      if(!sparse) voice(bus,t,'sine',115,.19,.36,.007,0,0,43);
      if(full) for(const n of chord.slice(1)) play(pads,t,'strings',n,.032,step*16);
    } else if(s%4===0) {
      for(const n of chord.slice(1)) play(keys,t,'guitar',n,.061,step*5,-.24);
      voice(bus,t,'triangle',610,.068,.11,.003,1350,.36,260);
    }
    if(sparse) return;
    if(s%4===2) voice(bus,t,'noise',0,.032,.15,.007,5600,-.38);
    if(full && s===10) voice(bus,t,'sine',173,.13,.36,.006,0,.31,86);
    const phrase=([2,5,7,10].includes(part)?answer:call)[j];
    for(let i=0,start=0;i<phrase.length;i+=2) {
      const n=phrase[i], length=phrase[i+1];
      if(start===s) {
        play(keys,t,part===3||part===8?'marimba':'guitar',n-12,.115,length*step*1.7,-.27);
        if(part===0||part===3||full) play(bus,t,'strings',n,.056,length*step*1.35);
        if(part>0&&part!==3) play(keys,t,'whistle',n,.082,length*step);
      }
      start+=length;
    }
  };
}

// Four triplets per bar. Change the bass and voicing underneath the
// repeated figure, then trade the upper line between slide and whistle.
function moonlight({play,voice,bus,keys,pads,step}) {
  const opening=[
    [[37,56,61,64]],[[35,56,61,64]],[[33,57,61,64],[30,57,62,66]],
    [[32,56,60,66],[32,56,60,63]]
  ];
  const verse=[
    [[37,56,61,64]],[[35,56,61,64]],[[33,57,61,64]],[[32,56,60,63]],
    [[30,54,57,61]],[[35,54,59,63]],[[28,52,56,59]],[[32,56,60,63]]
  ];
  const bridge=[
    [[33,57,61,64]],[[28,56,59,64]],[[30,54,57,61]],[[37,56,61,64]],
    [[26,54,57,62]],[[30,54,57,61]],[[32,56,61,66]],[[32,56,60,63]]
  ];
  const melody=[[68,68,68,68],[69,68,66,64],[64,61,64,69],[68,66,63,60],
    [61,66,69,73],[71,66,63,59],[64,68,71,76],[75,72,68,63]];
  return (bar,s,t)=>{
    const part=Math.floor((bar-4)/8), j=(bar+4)%8;
    const row=bar<4?opening[bar]:(part===1||part===2?bridge:verse)[j];
    const span=12/row.length, chord=row[Math.floor(s/span)];
    const note=chord[1+s%3];
    if(s%span===0) {
      voice(bus,t,'sine',hz(chord[0]),.151,span*step*1.55,.09);
      play(bus,t,'piano',chord[0],.111,span*step*1.58);
      for(const n of chord.slice(1)) play(pads,t,'strings',n,.022,span*step*1.31);
    }
    play(keys,t,part===2?'harp':'piano',note,.093,step*7,(s%3-1)*.4);
    if(bar>=2&&part!==2) play(bus,t,'guitar',note+12,.029,step*4,.39);
    if(bar===3&&s===9) play(keys,t,'guitar',68,.125,step*7);
    if(bar<4) return;
    if(part!==2 && s%6===0) voice(bus,t,'sine',97,.109,.44,.016,0,0,45);
    if(s%3!==0) return;
    const n=part===1 ? chord[1+(s/3+j)%3]+12 : melody[j][s/3];
    if(part===2) {
      if(s===0||s===6) play(keys,t,'bell',n,.064,step*12);
    } else {
      play(keys,t,'whistle',n,.071,step*3);
      voice(keys,t,'triangle',hz(n)*.947,.086,step*4,.053,1300,-.31,hz(n));
      if(part===3) play(bus,t,'strings',n-12,.04,step*5);
    }
  };
}

function mars({play,voice,bus,keys,pads,step}) {
  const roots=[31,31,31,31,30,30,31,31,25,31,29,29,32,31,26,31];
  const brass=[43,43,50,49,42,48,43,50,49,43,48,53,51,50,45,43];
  return (bar,s,t)=>{
    const part=Math.floor(bar/8), j=bar%16, root=roots[j], n=brass[j];
    const heavy=part===2||part>=5, sparse=part===3;
    // Holst's 5/4 ostinato starts with three equally spaced strokes.
    if(s===0||s===4||s===8||s===12||s===14||s===16) {
      for(let i=0;i<(s===0?3:1);i++) {
        const at=t+i*4*step/3, v=(i||s===14) ? .096 : .142;
        play(bus,at,'guitar',root+12,v,step*2,-.34);
        if(!sparse) {
          voice(bus,at,'sawtooth',hz(root),v,step*2,.008,380);
          if(bar>=2) voice(bus,at,'sine',155,v,step*2,.008,0,.3,67);
        }
        if(heavy) play(pads,at,'strings',root+19,.052,step*1.9);
      }
    }
    if(!s&&bar) {
      for(const detune of [.994,1.006]) {
        voice(pads,t,'sawtooth',hz(n)*detune,.093,step*27,step*4,0,detune<1?-.5:.5);
      }
      play(bus,t,'strings',n+12,.047,step*24);
      if(heavy) play(bus,t,'strings',n+19,.045,step*23);
    }
    if(sparse||part===4) {
      if(s===0||s===8||s===14) play(keys,t,'bell',root+36+(s===8?7:0),.069,step*12);
    } else if(bar>=4) {
      if(s%8===0) voice(bus,t,'sine',136,.252,.48,.008,0,0,40);
      if(s===4||s===12) voice(bus,t,'noise',0,heavy?.173:.095,.32,.005,1850);
      if(s%2===0) voice(bus,t,'noise',0,.033,.15,.004,5800,-.29);
    }
    if(part===6 && s%4===0) play(bus,t,'strings',n+24,.048,step*6);
  };
}

// Schedule against the audio clock, independently of the canvas frame rate.
function playTrack(ac,kit,out,index,advance,orbit,offset=0) {
  const song=soundtrack[index], step=stepSeconds(song);
  const {gain,filter,voice,play}=kit;
  const steps=song.steps??16;
  const length=trackSteps(song);
  const bus=gain(out,0);
  bus.gain.setTargetAtTime(song.level??1,ac.currentTime,.09);
  const keys=gain(bus,1);
  const delay=ac.createDelay(2);
  delay.delayTime.value=(song.arrangement==='ambient'?4:3)*step;
  const echo=filter(bus,'lowpass',1750);
  keys.connect(delay);
  delay.connect(gain(echo,song.arrangement==='lounge'?.16:.32));
  echo.connect(gain(delay,.75));
  const synth=index-classics.length-suites.length;
  const pads=filter(bus,'lowpass',[780,1060,540][synth]??850);
  const score=song.score?.({play,voice,bus,keys,pads,step}) ??
    (song.form && westernScore(ac,kit,song,bus,keys,pads,orbit));
  let position=Math.min(length-1,Math.floor(offset/step));
  const start=ac.currentTime+.03-position*step;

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
    const bar=Math.floor(n/steps), s=n%steps;
    if(score) return score(bar,s,t);
    const chord=song.chords[bar%8];
    if(song.arrangement) return acoustic(bar,s,t,chord);
    const spacious=synth===2, driving=synth===1;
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
    const now=ac.currentTime;
    if(now>=start+length*step) {
      advance();
      return;
    }
    while(position<length && start+position*step<now+.16) {
      const next=start+position*step;
      if(next>=now-.02) tick(position,next);
      position++;
    }
  }
  schedule();
  const timer=setInterval(schedule,45);
  return {
    position:()=>Math.max(0,Math.min(length*step,ac.currentTime-start)),
    stop() {
      clearInterval(timer);
      bus.gain.setTargetAtTime(0,ac.currentTime,.055);
      setTimeout(()=>{bus.disconnect();delay.disconnect();},450);
    }
  };
}
