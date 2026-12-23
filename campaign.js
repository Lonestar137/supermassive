'use strict';

// Mass and peak transfer rate are in thousandths. Reach excludes the two radii.
const starTypes={
  giant:{name:'Red giant',radius:61,mass:3500,rate:1100,reach:122,shrink:.75,color:'#ff5028'},
  yellow:{name:'Yellow star',radius:39,mass:6000,rate:1500,reach:96,shrink:.42,color:'#ffce45'},
  blue:{name:'Blue giant',radius:42,mass:8500,rate:1650,reach:115,shrink:1/3,color:'#329aff'},
  dwarf:{name:'White dwarf',radius:18,mass:10000,rate:4600,reach:61,shrink:.25,color:'#bdeaff'},
  neutron:{name:'Neutron star',radius:10,mass:13000,rate:10500,reach:37,shrink:.14,color:'#ab87ff'}
};
// Paths: type, semi-major axis, eccentricity, period, orientation, initial mean anomaly.
// Order is persistent: level indices are also the keys in saved records.
const levels=[
  {name:'Genesis',player:15,core:24.5,sky:'#09534688',unit:1,
    lesson:'Hold to accelerate · Release to coast',track:'The Long Fall',
    streams:[142,24],gentle:true},
  {name:'The Companion',player:14,core:25,sky:'#11497499',unit:8,
    lesson:'Siphon the blue star before the core does',track:'Signal Through Ice',
    streams:[92,32],paths:[['blue',310,.65,20,.94,-1.57]]},
  {name:'The Asteroid Graveyard',player:12,core:27,sky:'#71352188',unit:64,
    lesson:'Heavy comets bend your orbit · Follow the fragments',track:'Periapsis',
    streams:[110,34],fracture:3},
  {name:'The Galactic Center',player:10,core:29,sky:'#54276888',unit:512,
    lesson:'Small stars yield more · Pass closer to siphon',track:'Light Takes Years',
    streams:[105,38],paths:[
      ['giant',330,.64,24,.75,-1.05],
      ['yellow',269,.53,18,2.64,-3.1],
      ['dwarf',307,.59,23,4.45,2.4],
      ['neutron',354,.61,29,5.7,1.7]
    ]},
  {name:'Three-Body Problem',player:8,core:32,sky:'#76253888',unit:4096,
    lesson:'Outgrow the red rival before touching it',track:'Roche Limit',
    streams:[119,32],fracture:5,rival:true,paths:[
      ['yellow',257,.49,17,-.45,-1.1],['neutron',345,.61,26,2.1,2.7]
    ]},
  {name:'The Accretion Disk',player:8,core:34,sky:'#184f5399',unit:32768,
    lesson:'Ride the golden streams · Catch the dense knots',track:'When the Stars Go Out',
    streams:[110,26],disk:true,paths:[]}
];

const formations=[
  {name:'Crossroads',height:0,span:255},
  {name:'Triangle',height:.78,span:255},
  {name:'Close binary',height:.62,span:215},
  {name:'Retrograde',height:.8,span:250,retro:true,
    lesson:'Against the binary · Chase streams counterclockwise'},
  {name:'S-star',height:1.05,span:205,eccentricity:.47,
    lesson:'Fast close passes · Coast through the turn'},
  {name:'Kozai–Lidov',height:1.06,span:210,coupled:true,
    lesson:'The orbit tilts and stretches · Watch the forecast'},
  {name:'Heartbeat',height:.84,span:223,pulse:true,
    lesson:'The binary expands and contracts · Time the squeeze'}
];
function chaosSystem(round) {
  const difficulty=Math.min(10,round-1);
  const formation=formations[round===1?0:Math.floor(random()*formations.length)];
  return {...formation,player:11,core:22+difficulty*.7,secondCore:20+difficulty*.6,
    lesson:formation.lesson??'Be the last one left · Avoid ejection',track:'Tidal Lock',
    streams:[175,36],eight:true,paths:[]};
}

// Replenish two winding streams at the outer edge. Grains slowly drift
// inward with the disk until a passing horizon or shock pulls them free.
const diskRate=74;
let diskCarry=0;
function seedDisk(age) {
  const r=210+random()*34-13*age;
  const spin=1.06+random()*.09;
  const a=(elapsed-age)*.64+spin*age+(random()<.5?0:PI)+(random()+random()-1)*.67;
  const p=polarPosition({a,r,v:13,spin,age,stream:true,size:.8+random()*1.3,
    tint:random()<.8?copper:rose,mistPhase:a*9});
  particles.push(p);
}
function supplyDisk(dt) {
  diskCarry+=dt*diskRate;
  while(diskCarry>=1) {
    seedDisk(0);
    diskCarry--;
  }
}

let system, companions, escorts, rival, defeatedByRival;
let eight;
const rivalColor='#ff667c';

function prepareSystem(initial) {
  system=survival?null:initial;
  companions=[];
  escorts=Array.from({length:modifiers.escorts},(_,i)=>({
    kind:'neutron',type:starTypes.neutron,phase:tau*i/modifiers.escorts,
    ...stellarMass(7,4000),escort:true
  }));
  rival=null;
  eight=null;
  defeatedByRival=false;
  if(!system) return;
  if(system.disk) {
    diskCarry=0;
    for(let i=0;i<12*diskRate;i++) seedDisk(i/diskRate);
  }
  // The rival typically siphons about one unit before the first crossing.
  if(system.rival) rival={mass:10.5,x:0,y:0};
  if(system.eight) {
    rival={mass:system.secondCore,x:0,y:0};
    eight=createOrbit();
  }
  companions=(system.paths??[]).map(([kind,axis,e,period,tilt,phase])=>({
    axis,e,period,tilt,phase,kind,type:starTypes[kind],
    ...stellarMass(starTypes[kind].radius,starTypes[kind].mass)
  }));
}

// Solve Kepler's equation for the eccentric anomaly. Spending less time
// near the focus makes the close passes brief and predictable.
function positionSystem() {
  for(const s of companions) {
    const mean=s.phase+elapsed*tau/s.period;
    let a=mean;
    for(let i=0;i<5;i++) a-=(a-s.e*sin(a)-mean)/(1-s.e*cos(a));
    const x=s.axis*(cos(a)-s.e), y=s.axis*Math.sqrt(1-s.e*s.e)*sin(a);
    s.x=x*cos(s.tilt)-y*sin(s.tilt);
    s.y=x*sin(s.tilt)+y*cos(s.tilt);
  }
  if(rival && !eight) {
    // On a wider track at first, then sweep across the player's lane.
    const a=.52*elapsed+2.1;
    const approach=Math.max(0,elapsed-26);
    // Center the outer lane on the radar so it stays visible on phones.
    // Keep the innermost arc clear of the core's own track.
    const clearance=hypot(centerBH.x,centerBH.y)+coreRadius()+radius(rival.mass)+8;
    const distance=Math.max(clearance,orbit+62*cos(approach*tau/22));
    rival.x=distance*cos(a);
    rival.y=distance*sin(a);
  }
}

function positionEscorts() {
  const distance=playerRadius()+34;
  for(const s of escorts) {
    if(!s.remainingMass) continue;
    const a=s.phase+elapsed*2.4;
    s.x=player.x+distance*cos(a);
    s.y=player.y+distance*sin(a);
  }
}

function checkRival() {
  if(!rival || hypot(player.x-rival.x,player.y-rival.y)>playerRadius()+radius(rival.mass)) return;
  if(mass<=rival.mass) {
    defeatedByRival=true;
    finishRun(rival);
    return;
  }
  const prey=rival;
  rival=null;
  burst(prey.x,prey.y,rivalColor);
  mix?.impact(false);
  awardCatch(Math.round(prey.mass*1000));
  announce('Rival absorbed · Now overtake the core',3);
  grow(Math.round(prey.mass*1000),0);
}

function feedRival(thousandths) {
  rival.mass=(Math.round(rival.mass*1000)+thousandths)/1000;
}

function fragment(p) {
  // Spread along the direction of travel, with a smaller transverse drift.
  const speed=hypot(p.vx,p.vy)||1, nx=p.vx/speed,ny=p.vy/speed;
  for(let i=0;i<p.value*25;i++) {
    const along=random()-.5,side=random()-.5;
    const x=p.x+nx*along*54-ny*side*20,y=p.y+ny*along*54+nx*side*20;
    particles.push({x,y,r:hypot(x,y),vx:p.vx+nx*along*145-ny*side*58,
      vy:p.vy+ny*along*145+nx*side*58,age:0,size:1+random()*1.65,
      mistPhase:i*2.4,tint:i%3?copper:rose});
  }
  burst(p.x,p.y,'#ff9463');
  mix?.impact(false);
}

function drawSystem() {
  ctx.save();
  ctx.setLineDash([3,7]);
  for(const s of companions) {
    ctx.beginPath();
    ctx.ellipse(-s.axis*s.e*cos(s.tilt),-s.axis*s.e*sin(s.tilt),
      s.axis,s.axis*Math.sqrt(1-s.e*s.e),s.tilt,0,tau);
    ctx.strokeStyle=s.type.color+'55';
    ctx.lineWidth=1.2;
    ctx.stroke();
  }
  if(rival && !eight) ring(ctx,0,0,hypot(rival.x,rival.y),'#ff667c66');
  ctx.restore();
  for(const s of companions) drawStar(s);
}

function drawRival() {
  const r=radius(rival.mass);
  ctx.save();
  ctx.translate(rival.x,rival.y);
  singularity(r,rivalColor);
  const color=mass>rival.mass?amber:rivalColor;
  ring(ctx,0,0,r+5,color,1.6);
  ctx.font=`${Math.max(12/scale,14)}px Mono, monospace`;
  ctx.textAlign='center';
  ctx.lineWidth=4;
  ctx.strokeStyle='#091013';
  ctx.fillStyle=color;
  const text=rival.mass.toFixed(2);
  ctx.strokeText(text,0,-r-12);
  ctx.fillText(text,0,-r-12);
  ctx.restore();
}
