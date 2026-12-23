'use strict';

// Crossroads uses inertial positions and velocities, not a prescribed gap.
// Work in the barycentric frame. Forecasts advance copies of the same bodies.
function createOrbit() {
  const height=system.height;
  const span=system.span+random()*10;
  const rate=reducedMotion.matches ? .04 : .12;
  const body=(x,vy,m)=>({x,y:0,vx:0,vy,m});
  const sim={span,rate,height,phase:0,speed:coast,time:0,guide:1,stress:0,
    bodies:[body(0,-span*coast*.5,mass),body(-span/2,-rate*span/2,core),
      body(span/2,rate*span/2,rival.mass)]};
  if(height) {
    const {u,v,du,dv}=orbitShape(sim,0);
    Object.assign(sim.bodies[0],{x:u*span,y:v*span,vx:du*span,vy:dv*span});
  }
  const orientation=(random()-.5)*(round===1 ? .65 : tau);
  for(const b of sim.bodies) {
    const {x,y,vx,vy}=b,c=cos(orientation),s=sin(orientation);
    b.x=c*x-s*y; b.y=s*x+c*y;
    b.vx=c*vx-s*vy; b.vy=s*vx+c*vy;
  }
  centerOrbit(sim);
  return sim;
}

function centerOrbit(sim) {
  let x=0,y=0,vx=0,vy=0,total=0;
  for(const b of sim.bodies) {
    total+=b.m;
    x+=b.m*b.x; y+=b.m*b.y;
    vx+=b.m*b.vx; vy+=b.m*b.vy;
  }
  for(const b of sim.bodies) {
    b.x-=x/total; b.y-=y/total;
    b.vx-=vx/total; b.vy-=vy/total;
  }
}

// Position and velocity in units of the binary separation. Phase always
// increases so the same intercept timing works in either direction.
function orbitShape(sim,a) {
  const w=sim.speed*.5;
  if(!sim.height) return {u:sin(a),v:-.49*sin(2*a),du:w*cos(a),dv:-.98*w*cos(2*a)};
  if(!system.coupled && !system.eccentricity) {
    const sign=system.retro?-1:1;
    return {u:sign*sin(a),v:-sim.height*cos(a),du:sign*w*cos(a),dv:sim.height*w*sin(a)};
  }
  // Project a secular inclination/eccentricity exchange onto the radar.
  // Keep sqrt(1-e²) cos(i) constant; this is not a 3D N-body solver.
  const cycle=sim.time*tau/26;
  const e=system.coupled ? .29-.2*cos(cycle) : system.eccentricity;
  const de=system.coupled ? .2*sin(cycle)*tau/26 : 0;
  const minor=Math.sqrt(1-e*e);
  const tilt=system.coupled ? .82/minor : 1;
  let E=a;
  for(let i=0;i<4;i++) E-=(E-e*sin(E)-a)/(1-e*cos(E));
  const rate=(w+de*sin(E))/(1-e*cos(E));
  const width=sim.height*minor*tilt;
  // Offset only partway toward the focus to clear both moving horizons.
  return {u:width*sin(E),v:sim.height*(.42*e-cos(E)),
    du:width*cos(E)*rate,dv:sim.height*(.42*de+sin(E)*rate)};
}

// Project a reference bend into the current binary frame. Once the guidance
// fades this is no longer a force, a collision boundary or a player position.
function bendPoint(sim,a) {
  const [,l,r]=sim.bodies;
  const dx=r.x-l.x,dy=r.y-l.y,{u,v,du,dv}=orbitShape(sim,a);
  return {x:(l.x+r.x)/2+dx*u-dy*v,y:(l.y+r.y)/2+dy*u+dx*v,u,v,du,dv};
}
function eightPoint(a) {
  // Predict the barycentric shift when the player arrives at this bend.
  const point=bendPoint(eight,a), [p,l,r]=eight.bodies;
  const weight=p.m/(p.m+l.m+r.m);
  point.x-=(point.x-p.x)*weight;
  point.y-=(point.y-p.y)*weight;
  return point;
}

function integrateOrbit(sim,dt,boosting,forecast=0) {
  const bodies=sim.bodies,[p,l,r]=bodies;
  sim.time+=dt;
  const response=boosting?boostTime():1/14;
  sim.speed+=((boosting?boost:coast)-sim.speed)*(1-Math.exp(-dt/response));
  // Strong early assistance gives time to feed. Mass growth and energy
  // loss erode it, without imposing a particular encounter time or outcome.
  const growth=p.m+l.m+(r?.m??0)-system.player-system.core-system.secondCore;
  const wear=(sim.time+.32*growth+sim.stress)*100/modifiers.guidance;
  const release=smooth(Math.max(0,Math.min(1,(wear-82)/11)));
  sim.guide=r ? (1-release)*(1-.5*smooth(Math.min(1,wear/90))) : 0;
  const g=sim.guide;
  for(const b of bodies) {
    b.ax=b.ay=0;
    for(const q of matter) {
      const x=q.x+q.vx*forecast-b.x,y=q.y+q.vy*forecast-b.y;
      const pull=gravity*q.value**2/(x*x+y*y+60**2)**1.5*(b===p?(200-modifiers.buffer)/100:1);
      b.ax+=x*pull; b.ay+=y*pull;
    }
  }
  // Close comet passes erode stabilization faster than distant ones.
  if(r) sim.stress+=dt*Math.min(1,hypot(l.ax-r.ax,l.ay-r.ay)/45);
  // Equal and opposite softened pair forces. The outer binary uses a
  // slower timescale so its rotation stays readable during a close pass.
  for(let i=0;i<bodies.length;i++) for(let j=i+1;j<bodies.length;j++) {
    const a=bodies[i],b=bodies[j],x=b.x-a.x,y=b.y-a.y;
    const strength=i===0 ? 9500+22000*(1-g) : 5400;
    const k=strength/(x*x+y*y+35**2)**1.5;
    a.ax+=x*k*b.m; a.ay+=y*k*b.m;
    b.ax-=x*k*a.m; b.ay-=y*k*a.m;
  }
  if(r) {
    const dx=r.x-l.x,dy=r.y-l.y,d=hypot(dx,dy);
    const ux=dx/d,uy=dy/d,vx=r.vx-l.vx,vy=r.vy-l.vy;
    const radial=ux*vx+uy*vy, tangent=ux*vy-uy*vx;
    sim.rate=tangent/d;
    const support=g;
    const span=sim.span+(system.pulse?42*sin(sim.time*tau/13):0);
    const spring=((span-d)*1.9-2.5*radial)*support;
    const torque=((reducedMotion.matches ? .04 : .12)*d-tangent)*1.6*support;
    const sx=ux*spring-uy*torque,sy=uy*spring+ux*torque;
    l.ax-=sx*.5; l.ay-=sy*.5;
    r.ax+=sx*.5; r.ay+=sy*.5;

    const aim=bendPoint(sim,sim.phase);
    const {u,v,du,dv}=aim;
    const tx=(l.vx+r.vx)*.5+vx*u-vy*v+dx*du-dy*dv;
    const ty=(l.vy+r.vy)*.5+vy*u+vx*v+dy*du+dx*dv;
    // Control the relative motion rather than displacing the center of mass.
    const k=64*g, damping=14*g;
    const ax=((aim.x-p.x)*k+(tx-p.vx)*damping)*(l.m+r.m)/(p.m+l.m+r.m);
    const ay=((aim.y-p.y)*k+(ty-p.vy)*damping)*(l.m+r.m)/(p.m+l.m+r.m);
    p.ax+=ax; p.ay+=ay;
    l.ax-=ax*p.m/(l.m+r.m); r.ax-=ax*p.m/(l.m+r.m);
    l.ay-=ay*p.m/(l.m+r.m); r.ay-=ay*p.m/(l.m+r.m);
    sim.phase+=dt*sim.speed*.5;
  }
  // As guidance falls away, apply thrust even at a standstill. Use the
  // orbital tangent when the velocity is too small to give a heading.
  if(boosting && g<1) {
    const v=hypot(p.vx,p.vy),d=hypot(p.x,p.y);
    const thrust=(1-g)*34;
    if(v>=1) {
      p.ax+=thrust*p.vx/v;
      p.ay+=thrust*p.vy/v;
    } else {
      const direction=sim.direction??1;
      p.ax-=direction*thrust*(d?p.y/d:0);
      p.ay+=direction*thrust*(d?p.x/d:1);
    }
  }
  // Ease outward drift for the faster player. Radial damping dissipates
  // speed but cannot pull an escaping body back like the guided spring.
  const drag=.016+.17*(1-g)**2+Math.max(0,sim.time-113)*.035;
  for(const b of bodies) {
    const d=hypot(b.x,b.y);
    const outward=d>210?Math.max(0,(b.vx*b.x+b.vy*b.y)/d):0;
    const cushion=7*g+(b===p?3.2*(1-g):0);
    const edge=d>210 ? (Math.max(0,d-245)*48*g+outward*cushion)/d : 0;
    b.vx+=dt*(b.ax-b.x*edge-drag*b.vx);
    b.vy+=dt*(b.ay-b.y*edge-drag*b.vy);
    const limit=Math.min(1,(b===p?440:200)/hypot(b.vx,b.vy));
    b.vx*=limit; b.vy*=limit;
    b.x+=dt*b.vx; b.y+=dt*b.vy;
  }
  centerOrbit(sim);
  if(!r) assistRotation(sim,dt);
}

// After a merger, opposing momenta can cancel. Supply only the missing
// angular motion in the pair's frame, keeping the natural inward fall and
// the barycenter intact. Never brake an existing slingshot or reverse it.
function assistRotation(sim,dt) {
  const [p,l]=sim.bodies;
  const x=p.x-l.x,y=p.y-l.y;
  const omega=(x*(p.vy-l.vy)-y*(p.vx-l.vx))/Math.max(1,x*x+y*y);
  // Ignore tiny sign changes from nearly radial motion.
  if(Math.abs(omega)>.03) sim.direction=Math.sign(omega);
  else sim.direction??=1;
  const minimum=(sim.speed-coast)*.6;
  const missing=minimum-sim.direction*omega;
  if(minimum<=0 || missing<=0) return;
  const turn=sim.direction*missing*dt;
  const c=cos(turn),s=sin(turn);
  for(const body of sim.bodies) {
    const {x,y,vx,vy}=body;
    body.x=x*c-y*s; body.y=x*s+y*c;
    body.vx=vx*c-vy*s; body.vy=vx*s+vy*c;
  }
}

function placeEight() {
  const [p,l,r]=eight.bodies;
  p.m=mass; l.m=core;
  if(r) r.m=rival.mass;
  centerOrbit(eight);
  player.x=p.x; player.y=p.y;
  centerBH.x=l.x; centerBH.y=l.y;
  if(r) { rival.x=r.x; rival.y=r.y; }
  separation=hypot(p.x-l.x,p.y-l.y);
  orbit=r ? hypot(r.x-l.x,r.y-l.y)*(core+r.m)/(mass+core+r.m) : hypot(p.x,p.y);
}

function orbitContact(bodies) {
  for(let i=0;i<bodies.length;i++) for(let j=i+1;j<bodies.length;j++) {
    const a=bodies[i],b=bodies[j];
    if(hypot(a.x-b.x,a.y-b.y)<=radius(a.m)+radius(b.m)) return [i,j];
  }
}

const escapeRadius=285;
const escaped=b=>b.x*b.x+b.y*b.y>=escapeRadius**2;

function ejectBody(index) {
  const bodies=eight.bodies;
  const out=bodies[index];
  const color=[amber,mint,rivalColor][index];
  const heading=Math.atan2(out.y,out.x);
  const tangent=out.vy*cos(heading)-out.vx*sin(heading);
  const angle=heading+Math.atan2(tangent,220);
  const still=reducedMotion.matches;
  eight.flight={index,color,age:0,duration:still ? .55 : 3,still,
    dx:cos(angle),dy:sin(angle)};
  mode('ejecting');
  mix?.eject(cos(angle),eight.flight.duration);
  burst(out.x,out.y,color);
  if(index===0 || bodies.length===2) {
    const won=index!==0;
    contactAngle=Math.atan2(player.y,player.x);
    payout=progress.finish(won,level,score,elapsed,round);
  }
}

function advanceEjection(dt) {
  const {flight,bodies}=eight;
  flight.age+=dt;
  if(flight.age<flight.duration) return;
  const {index}=flight;
  eight.flight=null;
  if(index===0 || bodies.length===2) {
    const won=index!==0;
    eight.ejected=won?'core':'player';
    mode(won?'won':'lost');
    return;
  }
  bodies.splice(index,1);
  rival=null;
  eight.guide=0;
  core=bodies[1].m;
  placeEight();
  updateHUD();
  history.fill({x:player.x,y:player.y});
  mode('playing');
  announce(index===1?'Core ejected · Red is now the core':'Rival ejected · One remains',4);
  checkContact();
}

// Freeze the physics at escape. Pull back for the windup, then accelerate
// along the exit heading far enough to clear even a wide landscape viewport.
function drawEjection() {
  const {flight,bodies}=eight;
  const {index,color,dx,dy,still}=flight;
  const t=Math.min(1,flight.age/flight.duration);
  const out=bodies[index],r=radius(out.m);
  const wind=smooth(Math.min(1,t/.24));
  const release=Math.max(0,(t-.2)/.8);
  const settle=smooth(Math.max(0,(t-.55)/.45));
  const zoom=still?1:1-.28*wind*(1-settle);
  const edgeX=(dx>0?innerWidth-cx:cx)/scale;
  const edgeY=(dy>0?innerHeight-cy:cy)/scale;
  const distance=Math.min((edgeX/.72-Math.sign(dx)*out.x+r*3)/Math.abs(dx),
    (edgeY/.72-Math.sign(dy)*out.y+r*3)/Math.abs(dy));
  const travel=still?t*distance:16*wind+distance*release**2;
  const x=out.x+dx*travel,y=out.y+dy*travel;
  // The caller restores this transform after drawing sparks and score pops.
  ctx.scale(zoom,zoom);
  ctx.save();
  drawMist();
  drawClouds();
  for(const p of matter) comet(p);
  const remaining=mass+core+(rival?.mass??0)-out.m;
  for(const [i,b] of bodies.entries()) {
    if(i===index) continue;
    const shift=still||!index?0:settle*out.m/remaining;
    const bx=b.x+out.x*shift,by=b.y+out.y*shift;
    if(!i) drawPlayer(bx,by,playerRadius());
    else {
      ctx.save();
      ctx.translate(bx,by);
      singularity(radius(b.m),i===1?mint:rivalColor);
      ctx.restore();
    }
  }
  if(!still) {
    ctx.globalAlpha=(1-release)**2;
    ring(ctx,out.x,out.y,r+release*240,color,4);
    glow(ctx,out.x,out.y,r*3,color+'88');
    ctx.globalCompositeOperation='lighter';
    ctx.lineCap='round';
    for(let i=0;i<22;i++) {
      const length=travel*i/22;
      ctx.globalAlpha=(1-i/22)*wind*(1-settle)*.36;
      line(ctx,x-dx*length,y-dy*length,x-dx*(length+travel/22),
        y-dy*(length+travel/22),color,r*1.6*(1-i/22));
    }
    ctx.globalCompositeOperation='source-over';
    ctx.globalAlpha=1;
  }
  ctx.translate(x,y);
  if(!index) drawPlayer(0,0,r);
  else singularity(r,color);
  ctx.restore();
}

function checkEightContact() {
  const out=eight.bodies.findIndex(escaped);
  if(out>=0) return ejectBody(out);
  const hit=orbitContact(eight.bodies);
  if(!hit) return;
  const [i,j]=hit,a=eight.bodies[i],b=eight.bodies[j];
  if(!i && (a.m<=b.m || !rival)) {
    defeatedByRival=j===2;
    finishRun(defeatedByRival?rival:centerBH);
    return;
  }
  // Keep both linear momentum and center of mass across either kind of merger.
  for(const key of ['x','y','vx','vy']) a[key]=(a[key]*a.m+b[key]*b.m)/(a.m+b.m);
  a.m+=b.m;
  eight.bodies.splice(j,1);
  burst(a.x,a.y,i?mint:amber);
  mix?.impact(!!i,5);
  rival=null;
  eight.guide=0;
  core=eight.bodies[1].m;
  announce(i?'Rivals merged · Outgrow the new core':'One absorbed · Outgrow the remaining core',4);
  if(!i) awardCatch(Math.round(b.m*1000));
  grow(i?0:Math.round(b.m*1000),0);
}

function drawEight() {
  const sim={...eight,bodies:eight.bodies.map(b=>({...b}))};
  const p=sim.bodies[0],path=[p.x,p.y];
  const dt=1/60;
  // Cap distance as well as time so boosting never draws a whole loop.
  let distance=0;
  for(let i=0;i<2.4*modifiers.forecast && distance<2*modifiers.forecast;i++) {
    const x=p.x,y=p.y;
    integrateOrbit(sim,dt,held.size>0,i*dt);
    distance+=hypot(p.x-x,p.y-y);
    if(i%3===2) path.push(p.x,p.y);
    if(orbitContact(sim.bodies) || sim.bodies.some(escaped)) break;
  }
  ctx.save();
  if(sim.bodies.some(escaped) || eight.bodies.some(b=>hypot(b.x,b.y)>240)) {
    ctx.setLineDash([5,6]);
    ring(ctx,0,0,escapeRadius,rivalColor,2);
    ctx.setLineDash([]);
    ctx.fillStyle=rivalColor;
    ctx.font='bold 13px Mono,monospace';
    ctx.textAlign='center';
    ctx.fillText('EJECTION LIMIT',0,-escapeRadius-6);
  }
  ctx.strokeStyle=amber+'aa';
  ctx.lineWidth=1.6;
  ctx.beginPath();
  for(let i=0;i<path.length;i+=2) ctx.lineTo(path[i],path[i+1]);
  ctx.stroke();
  for(let i=20;i<path.length;i+=20) disk(ctx,path[i],path[i+1],2,amber);
  ctx.restore();
}
