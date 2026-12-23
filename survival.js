'use strict';

// Survival has one stationary horizon. Only the debris from a collision can
// cross it. The intact particles drift in concentric, counter-rotating lanes.
const evaporation=(()=>{
  const rim=286, blastRadius=150, shardCount=20;
  const radiationDoublingSeconds=60;
  const green='#56ff95';
  let radiationTime;
  let layout, unlockedAt, freezeLimit;
  const {portal,mirror,stasis,echo,nova,catalyst,well,prism,antimatter,quasar}=beltColors;
  let catalog,roles,belts,stage,peak,links,frozenUntil,instantMass,instantPoints;
  let motes, shots, trails, fizzles, shards, blasts, grip, hits, best, combo, comboUntil, flash, endAge, hudTime, low;
  // Bake the face once per color. Light comes from the upper left, so
  // the recess casts a shadow above and catches light on its lower lip.
  function etchedFace(tint,icon) {
    const face=document.createElement('canvas');
    face.width=face.height=120;
    const c=face.getContext('2d');
    c.setTransform(3,0,0,3,60,60);
    const body=c.createRadialGradient(-6,-9,0,0,0,18);
    body.addColorStop(0,'#ffffff');
    body.addColorStop(.24,tint===well?'#41365c':tint.core);
    if(tint===prism) {
      body.addColorStop(.38,'#89f8ff');
      body.addColorStop(.52,'#93ffa6');
      body.addColorStop(.65,'#ffda5d');
    }
    body.addColorStop(.78,tint.color);
    body.addColorStop(1,tint.core);
    disk(c,0,0,18,body);
    const shade=c.createLinearGradient(-4,-12,5,17);
    shade.addColorStop(0,'#0a153000');
    shade.addColorStop(.8,'#0a153044');
    shade.addColorStop(1,'#0a153000');
    disk(c,0,0,18,shade);
    ring(c,0,0,18,tint.core,1.4);
    c.lineJoin=c.lineCap='round';
    c.lineWidth=3.6;
    c.translate(.65,1.35);
    c.strokeStyle='#ffffffae';
    c.stroke(icon);
    c.translate(-.65,-1.35);
    c.strokeStyle=tint===well?'#ffffff':'#08143790';
    c.stroke(icon);
    c.translate(.35,.65);
    c.lineWidth=2;
    c.strokeStyle=tint.color+'91';
    c.stroke(icon);
    return face;
  }
  function reset() {
    if(!catalog) {
      loadArt('hawking',image=>{art.hawking=image;});
      catalog=survivalCatalog(etchedFace);
      ({roles,belts}=catalog);
    }
    mass=survivalStart.player*modifiers.ice/100;
    radiationTime=0;
    motes=[]; shots=[]; trails=[]; fizzles=[]; shards=[]; blasts=[]; links=[];
    grip=null;
    hits=best=combo=comboUntil=flash=endAge=hudTime=frozenUntil=freezeLimit=instantMass=instantPoints=0;
    low=false;
    stage=1;
    peak=mass;
    unlockedAt=-Infinity;
    layout={growth:growth(),open:0,fourth:0,shift:0,lanes:[0,1],wells:[]};
    catalog.show(stage);
    addLane(0,5,.21);
    addLane(1,8,-.115);
    updateMeters();
  }
  const growth=()=>Math.max(0,(mass-12)/(mass+24));
  function orbitRadius(lane,field) {
    const {growth:g,open,fourth,lanes,shift}=field;
    const u=smooth(open), index=lanes.indexOf(lane);
    let r=85+32*g;
    if(lane===0) r=124+58*g+u*(39-34*g);
    if(lane===1) r=216+40*g+u*(27-21*g);
    if(lanes.length<4) return r;
    // Only the innermost lane dives through the horizon. The others
    // slide into the space left behind without crossing each other.
    const gap=55-4*g;
    let dest=260+4*g-gap*(3-index);
    if(shift) dest-=smooth(shift)*(index?gap:dest);
    return lane===3 ? dest : r+(dest-r)*smooth(fourth);
  }
  const particleSize=field=>18-3.5*field.growth-field.open;
  function addLane(lane,count,spin,delay=0) {
    const r=orbitRadius(lane,layout), phase=random()*tau;
    const colors=belts[lane].colors;
    for(let i=0;i<count;i++) {
      const a=phase+i*tau/count;
      // The two opposite gates stay paired. Interleave new powers with
      // familiar ones so early abilities still have a place in late combos.
      const guest=lane>=3 && i%2===1;
      const tint=guest ? [cyan,violet,rose,blue][i>>1] :
        colors[(lane>=3?i>>1:i)%colors.length];
      motes.push({lane,r,a,spin,tint,x:r*cos(a),y:r*sin(a),delay,guest,cycle:lane+i,spawnedAt:elapsed});
    }
  }
  function respawn(p) {
    p.spawnedAt=elapsed;
    if(!p.guest || stage<4) return;
    const pool=[cyan,violet,rose,blue,copper,jade];
    if(stage===7) pool.push(mirror);
    p.tint=pool[++p.cycle%pool.length];
  }
  function unlock() {
    stage++;
    unlockedAt=elapsed;
    if(stage===2) {
      layout.lanes.unshift(stage);
      addLane(stage,6,.28,.6);
    } else {
      layout.lanes.push(stage);
      addLane(stage,8,stage%2 ? .105 : -.105,.55);
      if(stage===7) {
        // Bring back a linked pair after the Wormhole Belt is absorbed.
        const guests=motes.filter(p=>p.lane===stage && p.guest);
        for(const p of [guests[0],guests[2]]) { p.tint=portal; p.guest=false; }
      }
    }
    catalog.show(stage);
    mix?.reward(2);
  }
  function progression(dt) {
    peak=Math.max(peak,mass);
    if(layout.shift) {
      layout.shift=Math.min(1,layout.shift+dt);
      if(layout.shift<1) return;
      const retired=layout.lanes.shift();
      motes=motes.filter(p=>p.lane!==retired);
      layout.shift=0;
      instantMass+=belts[stage+1].mass*.05;
      unlock();
    } else if(stage+1<belts.length && peak>=belts[stage+1].mass && elapsed-unlockedAt>=2.5) {
      if(stage<3) return unlock();
      layout.shift=dt;
      for(const p of motes) if(p.lane===layout.lanes[0]) {
        if(grip?.p===p) cancel();
        p.retiring=true;
      }
    }
  }
  function hint() {
    const opening=elapsed-unlockedAt<2.4;
    const showCombo=!grip && !opening && elapsed<comboUntil;
    const next=belts[stage+1], role=grip && roles.get(grip.p.tint);
    const text=showCombo ? combo+'× combo' :
      grip?.p.armed ? 'Armed · Detonate on impact' :
      grip && stage>=3 ? role.name+' · '+role.tip :
      grip?.keyboard ? '← → Select · ↑ ↓ Aim · Space to fire' :
      grip ? role.tip :
      layout.shift ? 'Absorbing ring · +'+next.mass*.05+' mass' :
      opening ? belts[stage].name+' unlocked' :
      low ? 'Low mass · Collide particles now' :
      next && hits ? next.name+' at '+next.mass+' mass' :
      'Flick one particle into another';
    const message=$('message');
    message.classList.toggle('combo',showCombo || (opening && !grip));
    if(message.textContent===text) return;
    if(!showCombo || reducedMotion.matches) {
      message.textContent=text;
      return;
    }
    // Scaling the full-width status row expands the mobile viewport.
    // Replacing the label also removes its animation when the next aim starts.
    const label=document.createElement('span');
    label.style.display='inline-block';
    label.textContent=text;
    message.replaceChildren(label);
    label.animate({transform:['scale(1.55)','scale(1)']},{duration:250,easing:'ease-out'});
  }
  function updateMeters() {
    const loss=mass>0 ? drain() : 0;
    const frozen=elapsed<frozenUntil && mass>0;
    $('opponentLabel').textContent=frozen?'Stasis '+(frozenUntil-elapsed).toFixed(1)+'s':'Hawking loss';
    $('enemy').parentElement.classList.toggle('frozen',frozen);
    $('you').textContent=mass.toFixed(2);
    $('yp').style.width=reserve()*100+'%';
    $('enemy').textContent=(loss?'−':'')+loss.toFixed(2);
    $('cp').style.width=100*intensity(loss)+'%';
    low=mass<4;
    document.body.classList.toggle('lowMass',low);
    if(state==='playing') hint();
  }
  // The meter and the emission share a bounded scale even as loss doubles.
  const intensity=loss=>loss/(loss+2);
  // A softened inverse-square term makes the last few units burn faster.
  // Use total play time so the baseline keeps climbing through Stasis.
  function drain() {
    if(elapsed<frozenUntil) return 0;
    const baseline=.5*2**(elapsed/radiationDoublingSeconds);
    const critical=Math.max(0,5/Math.max(3,mass)**2-.05);
    return (baseline+critical)*(200-modifiers.stability)/100;
  }
  const respawnDelay=p=>p.tint===stasis?9:1.5;
  const available=p=>p.delay<=0 && !p.retiring;
  function cancel() {
    grip=null;
  }
  function grab(e) {
    if(grip && !grip.keyboard) return;
    const x=(e.clientX-cx)/scale,y=(e.clientY-cy)/scale;
    let picked, best=Math.max(28,28/scale);
    for(const p of motes) {
      if(!available(p)) continue;
      const d=hypot(x-p.x,y-p.y);
      if(d<best) { picked=p; best=d; }
    }
    if(!picked) return;
    canvas.setPointerCapture(e.pointerId);
    grip={p:picked,id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0,start:e.timeStamp};
    mix?.tick(.35);
  }
  function aim(e) {
    if(grip?.id!==e.pointerId) return;
    grip.dx=e.clientX-grip.x;
    grip.dy=e.clientY-grip.y;
  }
  function release(e) {
    if(grip?.id!==e.pointerId) return;
    if(e.type==='pointercancel'||state!=='playing') return cancel();
    aim(e);
    const length=hypot(grip.dx,grip.dy);
    if(length<7) return cancel();
    launchShot();
  }
  // Each flick carries its own first-contact effect. All its descendants
  // share the same set of spent slots, even if a particle has respawned.
  function fire(board,active) {
    const {p,dx,dy,start,keyboard}=grip;
    const source=board[motes.indexOf(p)], length=hypot(dx,dy);
    // Quick flicks get a speed boost. Holding settles the preview at a
    // predictable speed so time spent lining up a bank doesn't move it.
    const age=keyboard?200:performance.now()-start;
    const speed=age>=200 ? 900 : 900+Math.min(360,length*4)*(1-age/200);
    source.delay=respawnDelay(source);
    const origin={x:p.x,y:p.y,vx:dx*speed/length,vy:dy*speed/length,tint:p.tint};
    const chain={spent:new Set([source]),origin,source,boost:0,count:0,firedAt:elapsed};
    active.push({...origin,payload:p.tint,armed:p.armed,chain});
    source.armed=false;
  }
  function launchShot() {
    fire(motes,shots);
    cancel();
    mix?.tick(.9);
  }
  function key(e) {
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space'].includes(e.code)) return false;
    e.preventDefault();
    if(grip && !grip.keyboard) return true;
    const choices=motes.filter(available);
    if(!choices.length) return true;
    if(e.code==='Space' && !grip) return true;
    if(!grip || e.code==='ArrowLeft'||e.code==='ArrowRight') {
      const i=grip ? choices.indexOf(grip.p)+(e.code==='ArrowLeft'?-1:1) : 0;
      const p=choices[(i+choices.length)%choices.length];
      const target=choices[(choices.indexOf(p)+1)%choices.length];
      grip={p,keyboard:true,dx:target===p?-p.x:target.x-p.x,dy:target===p?-p.y:target.y-p.y};
      hint();
    }
    if(e.code==='ArrowUp'||e.code==='ArrowDown') {
      const a=Math.atan2(grip.dy,grip.dx)+(e.code==='ArrowUp'?-.065:.065);
      grip.dx=100*cos(a); grip.dy=100*sin(a);
    }
    if(e.code==='Space' && !e.repeat) launchShot();
    return true;
  }
  function shatter(shot,q,radius,instant) {
    if(grip?.p===q) cancel();
    hits++;
    const {chain}=shot, count=chain.count;
    best=Math.max(best,count);
    if(count===1) mix?.fracture();
    else {
      if(count<=6) mix?.select(Math.min(12,(count-2)*3));
      combo=count;
      comboUntil=elapsed+1.15;
    }
    const {x,y}=q;
    blasts.push({x,y,age:0,radius,color:q.tint.core});
    // Outer belts carry denser matter to offset the rising loss rate.
    const density=1+Math.max(0,q.lane-2)*.12;
    const gain=(count===1?1.6:.6)*density*(chain.charge||1);
    const points=5+Math.min(5,count-1);
    if(instant) {
      instantMass+=gain;
      instantPoints+=points*shardCount;
      links.push({x,y,toX:0,toY:0,color:antimatter.core,born:elapsed});
      return;
    }
    const pieces=count>4?10:shardCount;
    for(let i=0;i<pieces;i++) {
      const a=tau*(i+random())/pieces, v=100+random()*210;
      shards.push({x,y,originX:x,originY:y,vx:cos(a)*v,vy:sin(a)*v,
        age:0,life:.48+.33*random(),turn:.35+random()*.9,gain:gain/pieces,points:points*shardCount/pieces,
        color:chain.charge && i%2?jade.color:i%3===0?amber:i%2?shot.tint.core:q.tint.core});
    }
  }
  function strike(shot,q,radius,preview,instant=false) {
    shot.chain.spent.add(q);
    shot.chain.count++;
    q.delay=respawnDelay(q);
    q.armed=false;
    if(preview) preview.hits.push({x:q.x,y:q.y,radius,instant});
    else shatter(shot,q,radius,instant);
  }
  // All branches, including delayed echoes, use the targets visible at release.
  // A replacement in the same slot belongs to a new generation.
  const targetable=(p,at)=>available(p) && p.spawnedAt<=at;
  const eligible=(chain,q)=>targetable(q,chain.firedAt) && !chain.spent.has(q);
  function gateFor(p,board,at=elapsed) {
    return board.find(other=>other!==p && other.tint===portal && targetable(other,at));
  }
  function beam(x,y,a,chain,doubled) {
    const ux=cos(a),uy=sin(a), d=x*ux+y*uy;
    const h=Math.sqrt(Math.max(0,rim**2-(x*x+y*y-d*d)));
    return {x:x-ux*d,y:y-uy*d,ux,uy,h,chain,beam:true,life:.7,width:doubled?33:19};
  }
  function react(shot,q,board,active,field,preview) {
    const {chain,payload}=shot;
    const doubled=chain.boost>0;
    if(doubled) chain.boost--;
    const has=tint=>q.tint===tint || payload===tint || !!shot.powers?.has(tint);
    const prismatic=has(prism);
    if(prismatic) shot.powers=new Set([...(shot.powers||[]),q.tint,payload].filter(Boolean));
    const bounce=has(violet), pierce=has(cyan)||prismatic, reflect=has(mirror);
    const split=has(rose), relay=has(copper), teleport=has(portal);
    const direct=has(antimatter), center={x:q.x,y:q.y};
    // An unarmed nova survives first contact. When launched, its slot
    // returns armed so the player can deliberately set up the second hit.
    const detonate=has(nova) && (q.armed || shot.armed || doubled || shot.primed);
    const arm=q.tint===nova && !detonate;
    if(has(nova) && !detonate) {
      if(payload===nova && chain.source.tint===nova) chain.source.armed=true;
      if(prismatic) shot.primed=true;
    }
    if(has(catalyst)) chain.boost=doubled?6:3;
    if(has(jade)) chain.charge=Math.max(chain.charge||1,doubled?2:1.5);
    if(has(stasis) && !preview) {
      // Anchor the six-second cap to the first freeze. Otherwise a Prism
      // can keep pushing it forward and prevent any radiation loss.
      if(!frozenUntil || elapsed>=frozenUntil+1) freezeLimit=elapsed+6;
      frozenUntil=Math.min(freezeLimit,Math.max(frozenUntil,elapsed)+(doubled?4:2));
    }
    if(has(echo) && !chain.echoed) {
      chain.echoed=true;
      for(let i=1;i<=(doubled?2:1);i++)
        active.push({...chain.origin,chain,payload:chain.origin.tint,wait:i});
    }
    if(has(well)) {
      const range=doubled?210:160;
      field.wells.push({...center,life:doubled?3.6:1.8,range});
      if(preview) preview.wells.push({...center,range});
    }
    const a=Math.atan2(shot.vy,shot.vx), speed=hypot(shot.vx,shot.vy);
    if(has(quasar)) {
      const ray=beam(q.x,q.y,a,chain,doubled);
      active.push(ray);
      if(preview) preview.beams.push(ray);
      if(doubled) {
        const cross=beam(q.x,q.y,a+PI/2,chain,false);
        active.push(cross);
        if(preview) preview.beams.push(cross);
      }
    }
    const radius=(detonate?215:direct?160:has(blue)?blastRadius:0)*(doubled?1.35:1);
    if(arm) {
      q.armed=true;
      chain.spent.add(q);
      if(preview) preview.hits.push({...center,radius,armed:true});
      else mix?.tick(1.3);
    } else strike(shot,q,radius,preview,direct);

    // A linked gate is reserved before processing a simultaneous blast.
    // It stays in the lane and does not award a second hit.
    const exit=teleport && gateFor(q.tint===portal?q:chain.source,board,chain.firedAt);
    if(exit) {
      chain.spent.add(exit);
      const jump={...center,toX:exit.x,toY:exit.y,color:portal.core,born:elapsed};
      if(preview) preview.links.push(jump);
      else links.push(jump);
      center.x=exit.x; center.y=exit.y;
    }
    if(radius) for(const other of board) {
      if(eligible(chain,other) && hypot(q.x-other.x,q.y-other.y)<=radius)
        strike(shot,other,0,preview,direct);
    }
    shot.payload=null;
    shot.armed=false;
    const branch=(angle,tint,v=speed)=>active.push({...shot,...center,
      tint,vx:v*cos(angle),vy:v*sin(angle),path:null});
    if(relay) {
      const nearby=board.filter(p=>eligible(chain,p));
      const distance=p=>hypot(center.x-p.x,center.y-p.y);
      nearby.sort((l,r)=>distance(l)-distance(r));
      for(const target of nearby.slice(0,doubled?2:1))
        branch(Math.atan2(target.y-center.y,target.x-center.x),copper,1050);
    }
    if(bounce) {
      const nx=shot.x-q.x,ny=shot.y-q.y;
      const k=2*(shot.vx*nx+shot.vy*ny)/(nx*nx+ny*ny||1);
      shot.vx-=k*nx; shot.vy-=k*ny;
      shot.tint=violet;
    } else if(pierce) shot.tint=cyan;
    let heading=Math.atan2(shot.vy,shot.vx), forkAxis=a, forkScale=1;
    if(teleport || reflect) {
      // Use the actual exit (or mirror impact) as the origin, including
      // when a gravity well has displaced it. Keep the sideways component
      // of the aim, but limit the angle so a graze still crosses the field.
      const axis=Math.atan2(-center.y,-center.x);
      const tilt=sin(heading-axis);
      const spread=.30+.58*Math.abs(tilt);
      heading=axis+(reflect?spread:.88*tilt);
      shot.x=center.x; shot.y=center.y;
      shot.vx=speed*cos(heading); shot.vy=speed*sin(heading);
      shot.tint=reflect?mirror:portal;
      if(reflect) {
        // A straight hit must still give two distinct paths.
        branch(axis-spread,mirror);
        if(doubled) branch(axis,mirror);
      }
      // Leave room for Split and Catalyst inside the inward-facing fan.
      forkAxis=reflect?axis:axis+.24*tilt;
      forkScale=reflect?spread:1;
    }
    if(split) for(const offset of doubled?[-.85,-.5,.5,.85]:[-.5,.5])
      branch(forkAxis+offset*forkScale,rose);
    if(prismatic) shot.tint=prism;
    if(doubled && (bounce || pierce || teleport))
      branch(heading+.32,shot.tint);
    // Catalyst carries the shot onward so a non-piercing first hit
    // cannot strand all three charges.
    return bounce || pierce || teleport || reflect || chain.boost>0;
  }
  function sweep(ray,board,active,field,preview) {
    // A beam is a persistent line, not a succession of paid hits.
    for(const p of board) {
      if(!eligible(ray.chain,p)) continue;
      const x=p.x-ray.x,y=p.y-ray.y;
      if(Math.abs(x*ray.uy-y*ray.ux)>ray.width || Math.abs(x*ray.ux+y*ray.uy)>ray.h) continue;
      const bolt={x:p.x-30*ray.ux,y:p.y-30*ray.uy,vx:900*ray.ux,vy:900*ray.uy,
        tint:quasar,chain:ray.chain};
      if(react(bolt,p,board,active,field,preview)) active.push(bolt);
    }
  }
  function advance(board,active,dt,field,preview) {
    if(preview && field.shift) field.shift=Math.min(1,field.shift+dt);
    field.growth+=(growth()-field.growth)*(1-Math.exp(-dt*4));
    if(stage>=2) field.open=Math.min(1,field.open+dt/.75);
    if(stage>=3) field.fourth=Math.min(1,field.fourth+dt/.75);
    for(let i=field.wells.length-1;i>=0;i--) {
      if((field.wells[i].life-=dt)<=0) field.wells.splice(i,1);
    }
    // Ease the lanes during aim. In flight they always run at full speed,
    // including in the forecast. Radiation and the clock never slow down.
    const drift=grip && !active.length ? dt*.14 : dt;
    for(const p of board) {
      p.a+=p.retiring?dt*3:drift*p.spin;
      if(p===grip?.p) continue;
      p.r=orbitRadius(p.lane,field);
      // Forecast the moving lanes without spawning targets into empty slots.
      if(!preview && p.delay>0 && (p.delay-=dt)<=0) respawn(p);
      const x=p.r*cos(p.a),y=p.r*sin(p.a);
      if(!field.wells.length && !p.dx && !p.dy) {
        p.x=x; p.y=y;
        continue;
      }
      let dx=0,dy=0;
      if(available(p)) for(const w of field.wells) {
        const d=hypot(x-w.x,y-w.y);
        if(d>=w.range) continue;
        const pull=Math.min(.83,1-d/w.range+.28)*Math.min(1,w.life*3);
        dx+=(w.x-x)*pull; dy+=(w.y-y)*pull;
      }
      const k=Math.min(1,104/(hypot(dx,dy)||1));
      p.dx=(p.dx||0)*(1-dt*8)+dx*k*dt*8;
      p.dy=(p.dy||0)*(1-dt*8)+dy*k*dt*8;
      if(Math.abs(p.dx)+Math.abs(p.dy)<.01) p.dx=p.dy=0;
      const bound=Math.min(1,(rim-20)/(hypot(x+p.dx,y+p.dy)||1));
      p.x=(x+p.dx)*bound; p.y=(y+p.dy)*bound;
    }
    const radius=(16+particleSize(field))*modifiers.magnet/100;
    for(let i=active.length-1;i>=0;i--) {
      const s=active[i];
      if(s.wait>0 && (s.wait-=dt)>0) continue;
      if(s.beam) {
        sweep(s,board,active,field,preview);
        if((s.life-=dt)<=0) active.splice(i,1);
        continue;
      }
      const dx=dt*s.vx, dy=dt*s.vy;
      // Find the first intersection along this step for a stable reflection
      // angle, even at maximum flick speed.
      let target, t=1;
      for(const q of board) {
        if(!eligible(s.chain,q)) continue;
        const x=q.x-s.x,y=q.y-s.y;
        if(Math.abs(x)>radius+Math.abs(dx) || Math.abs(y)>radius+Math.abs(dy)) continue;
        const dot=x*dx+y*dy, len2=dx*dx+dy*dy;
        const disc=dot*dot-len2*(x*x+y*y-radius*radius);
        if(dot<=0 || disc<0) continue;
        const entry=Math.max(0,(dot-Math.sqrt(disc))/len2);
        if(entry<=t) { t=entry; target=q; }
      }
      if(preview && !s.path) {
        s.path={x:s.x,y:s.y,color:s.tint.core,redirected:s.tint===portal || s.tint===mirror};
        preview.paths.push(s.path);
      }
      if(!preview && !reducedMotion.matches)
        trails.push({x:s.x,y:s.y,dx:dx*t,dy:dy*t,color:s.tint.color,born:elapsed});
      s.x+=dx*t; s.y+=dy*t;
      if(preview) { s.path.toX=s.x; s.path.toY=s.y; }
      if(target) {
        s.path=null;
        if(!react(s,target,board,active,field,preview)) active.splice(i,1);
      } else if(hypot(s.x,s.y)>rim+12) {
        // The outgoing light has no collision, combo or payout behavior.
        active.splice(i,1);
        if(!preview) fizzles.push({x:s.x,y:s.y,vx:s.vx,vy:s.vy,tint:s.tint,born:elapsed});
      }
    }
  }
  function forecast() {
    // Aim uses the same fixed steps, moving lanes and reactions as play.
    const board=motes.map(p=>({...p})), active=[], preview={paths:[],hits:[],links:[],beams:[],wells:[]};
    const field={...layout,wells:layout.wells.map(w=>({...w}))};
    fire(board,active);
    for(let n=0;n<230 && active.length && preview.hits.length<10;n++)
      advance(board,active,1/120,field,preview);
    return preview;
  }
  function step(dt) {
    flash*=Math.exp(-dt*7);
    progression(dt);
    advance(motes,shots,dt,layout);
    while(links.length && elapsed-links[0].born>.32) links.shift();
    while(trails.length && elapsed-trails[0].born>.23) trails.shift();
    while(fizzles.length && elapsed-fizzles[0].born>.24) fizzles.shift();
    for(const b of blasts) b.age+=dt;
    while(blasts.length && blasts[0].age>.56) blasts.shift();
    let caught=0,gain=instantMass,points=instantPoints;
    instantMass=instantPoints=0;
    for(let i=shards.length-1;i>=0;i--) {
      const s=shards[i];
      s.age+=dt;
      const u=Math.min(1,s.age/s.life), k=1-u*u, a=s.turn*u*u;
      const x=s.originX+s.vx*s.age*(1-u), y=s.originY+s.vy*s.age*(1-u);
      s.lastX=s.x; s.lastY=s.y;
      s.x=k*(x*cos(a)-y*sin(a));
      s.y=k*(x*sin(a)+y*cos(a));
      if(hypot(s.x,s.y)>horizon()) continue;
      shards.splice(i,1);
      caught++; gain+=s.gain; points+=s.points;
    }
    if(gain) {
      gain*=modifiers.light/100;
      mass+=gain;
      peak=Math.max(peak,mass);
      award(points,modifiers.yield);
      mix?.feed(caught||1,0);
      if(flash<.45) mix?.impact(false);
      flash=1;
      let pop=scorePops.at(-1);
      if(!pop || clock-pop.last>clusterGap) {
        if(stage>=2) scorePops.length=0;
        pop={mass:0,points:0,born:clock,x:0};
        scorePops.push(pop);
      }
      pop.mass+=gain; pop.last=clock; pop.y=-horizon();
      pop.centered=stage>=2;
    }
    const loss=drain();
    if(loss>0) radiationTime+=dt*(.65+1.3*intensity(loss));
    mass=Math.max(0,mass-dt*loss);
    if(!mass) {
      updateMeters();
      payout=progress.finish(false,level,score,elapsed,round);
      mode('evaporating');
      burst(0,0,green);
      mix?.supernova();
    } else if(elapsed>=hudTime || gain) {
      updateMeters();
      hudTime=elapsed+.05;
    }
  }
  function finish(dt) {
    endAge+=dt;
    if(endAge>=.8) mode('lost');
  }
  // Compress the visual scale so a long streak never hides the inner lane.
  const reserve=()=>mass/(mass+8);
  const horizon=()=>6+5.8*Math.sqrt(mass/(1+mass/110));
  function radar(bg) {
    for(let i=0;i<120;i++) {
      const a=i*tau/120, r=rim-(i%5?4:10);
      line(bg,r*cos(a),r*sin(a),rim*cos(a),rim*sin(a),'#95acff88',i%5?1:2);
    }
    for(let i=0;i<4;i++) ring(bg,0,0,rim+3,'#a2baff88',2,i*PI/2-.17,i*PI/2+.17);
  }
  function drawLanes() {
    ctx.save();
    for(const lane of layout.lanes) {
      const r=orbitRadius(lane,layout);
      if(r<5) continue;
      const opening=lane===stage && stage>=2;
      const color=lane<2?'#9baaff':belts[lane].colors[0].core;
      ctx.save();
      if(opening) ctx.globalAlpha*=Math.min(1,(elapsed-unlockedAt)*1.7);
      ring(ctx,0,0,r,color+'44',1.5);
      ctx.setLineDash([2,tau*r/96-2]);
      ring(ctx,0,0,r,color+'88',3);
      ctx.restore();
    }
    const u=(elapsed-unlockedAt)/.75;
    if(mass>0 && u<1 && !reducedMotion.matches) {
      ctx.globalAlpha=1-u;
      ring(ctx,0,0,horizon()+u*200,belts[stage].colors[0].core,4);
    }
    ctx.restore();
  }
  function drawFields() {
    for(const w of layout.wells) {
      ctx.save();
      ctx.translate(w.x,w.y);
      ctx.globalAlpha*=Math.min(1,w.life*3);
      glow(ctx,0,0,96,'#a074ffbf');
      if(!reducedMotion.matches) ctx.rotate(w.life*3);
      for(let i=0;i<3;i++) {
        ctx.rotate(tau/3);
        ring(ctx,0,9,26,well.core,2,.25,PI);
        ring(ctx,0,17,42,well.core+'80',1.6,.45,PI);
      }
      disk(ctx,0,0,13,'#060317');
      ring(ctx,0,0,14,'#efe6ff',2);
      ctx.restore();
    }
    for(const jump of links) {
      ctx.save();
      const u=(elapsed-jump.born)/.32;
      ctx.globalAlpha*=1-u;
      if(jump.color===portal.core) {
        for(const [x,y] of [[jump.x,jump.y],[jump.toX,jump.toY]]) {
          ring(ctx,x,y,18+18*u,portal.core,3);
          glow(ctx,x,y,48,portal.color+'9d');
        }
        ctx.setLineDash([3,8]);
      }
      line(ctx,jump.x,jump.y,jump.toX,jump.toY,jump.color,2.5);
      ctx.restore();
    }
  }
  function drawBeam(ray,preview) {
    const {x,y,ux,uy,h,width}=ray;
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(Math.atan2(uy,ux));
    ctx.globalCompositeOperation='lighter';
    if(preview) {
      ctx.setLineDash([5,6]);
      line(ctx,-h,0,h,0,quasar.core,2);
      line(ctx,-h,0,h,0,quasar.color+'26',width*2);
    } else {
      ctx.globalAlpha*=Math.min(1,ray.life*5);
      const beamLight=ctx.createLinearGradient(0,-width,0,width);
      beamLight.addColorStop(0,'#ff774b00');
      beamLight.addColorStop(.5,'#ffca4edd');
      beamLight.addColorStop(1,'#ff774b00');
      ctx.fillStyle=beamLight;
      ctx.fillRect(-h,-width,2*h,2*width);
      line(ctx,-h,0,h,0,'#fffce4',reducedMotion.matches?3:4+sin(ray.life*24));
    }
    ctx.restore();
  }
  function drawMote(p) {
    if(p.delay>0 || p.r<5) return;
    const {x,y,tint}=p;
    const pulse=reducedMotion.matches?0:sin(elapsed*3+p.a*4);
    const r=particleSize(layout)+pulse*1.2;
    ctx.save();
    ctx.translate(x,y);
    if(p.retiring) ctx.globalAlpha*=1-smooth(layout.shift);
    if(p.armed) {
      glow(ctx,0,0,54,'#ff4510db');
      ring(ctx,0,0,r+7+pulse*3,'#ffb347',3);
      ring(ctx,0,0,r+3,'#fff5be',2);
    }
    ctx.globalCompositeOperation='lighter';
    ctx.save();
    ctx.rotate(p.a);
    if(p.spin<0) ctx.scale(1,-1);
    for(let i=1;i<=12;i++) {
      const a=-i*3.2/p.r;
      disk(ctx,p.r*(cos(a)-1),p.r*sin(a),5-i*.33,tint.color+'55');
    }
    ctx.restore();
    glow(ctx,0,0,3*r,tint.color+'ab');
    if(tint.grain) ctx.drawImage(tint.grain,-r*2,-r*2,4*r,4*r);
    ctx.globalCompositeOperation='source-over';
    if(p.lane===layout.lanes[0]) ring(ctx,0,0,r+1,'#141a3a8c',2.8);
    const w=r*20/18;
    ctx.drawImage(roles.get(tint).face,-w,-w,2*w,2*w);
    ctx.restore();
  }
  function drawFizzle(s) {
    const t=(elapsed-s.born)/.24, fade=1-t;
    ctx.save();
    ctx.translate(s.x,s.y);
    ctx.rotate(Math.atan2(s.vy,s.vx));
    ctx.globalCompositeOperation='lighter';
    ctx.globalAlpha*=fade;
    if(!reducedMotion.matches) {
      // Carry the momentum into a small fan of cooling sparks.
      const d=hypot(s.vx,s.vy)*.08*(1-fade**3);
      ctx.translate(d,0);
      for(let i=-2;i<=2;i++) {
        const x=-d*(.13*i*i+.07), y=13*i*t;
        line(ctx,x,y,x-14*fade,y*.76,s.tint.color,3*fade);
        disk(ctx,x,y,2.7*fade,s.tint.core);
      }
    }
    glow(ctx,0,0,36*fade,s.tint.color+'ff');
    disk(ctx,0,0,9*fade**2,s.tint.core);
    ctx.restore();
  }
  function drawShot(s) {
    if(s.beam) return drawBeam(s,false);
    if(s.wait>0) {
      ring(ctx,s.x,s.y,20,echo.color+'6d',2);
      ring(ctx,s.x,s.y,20,echo.core,3,-PI/2,-PI/2+tau*Math.min(1,s.wait));
      return;
    }
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    glow(ctx,s.x,s.y,36,s.tint.color+'ff');
    disk(ctx,s.x,s.y,9,s.tint.core);
    if(s.powers) ring(ctx,s.x,s.y,17,prism.color,3);
    if(s.chain.boost) ring(ctx,s.x,s.y,12,catalyst.color,3);
    if(s.chain.charge) ring(ctx,s.x,s.y,14,jade.color,2.5);
    ctx.restore();
  }
  function guide() {
    const {p,dx,dy}=grip;
    ring(ctx,p.x,p.y,25,'#ffffff',2.2);
    if(p.tint===portal) {
      const exit=gateFor(p,motes);
      if(exit) ring(ctx,exit.x,exit.y,25,portal.color,2.5);
    }
    if(hypot(dx,dy)<7) return;
    const {paths,hits,beams,wells,links}=forecast();
    ctx.save();
    ctx.lineCap='round';
    for(const ray of beams) drawBeam(ray,true);
    for(const w of wells) ring(ctx,w.x,w.y,w.range,well.core+'90',2);
    for(const jump of links) {
      ctx.setLineDash([1,11]);
      line(ctx,jump.x,jump.y,jump.toX,jump.toY,portal.color,2);
      ctx.setLineDash([]);
      ring(ctx,jump.toX,jump.toY,23,portal.core,2.5);
    }
    for(const hit of hits) {
      if(hit.radius) {
        const tint=hit.instant?antimatter:hit.radius>205?nova:blue;
        disk(ctx,hit.x,hit.y,hit.radius,tint.color+'19');
        ring(ctx,hit.x,hit.y,hit.radius,tint.core+'ad',2);
      }
      ring(ctx,hit.x,hit.y,25,hit.armed?nova.color:amber,2.5);
    }
    ctx.setLineDash([3,8]);
    for(const path of paths)
      line(ctx,path.x,path.y,path.toX,path.toY,path.color,3);
    ctx.setLineDash([]);
    for(const path of paths) {
      const first=path===paths[0];
      if(!first && !path.redirected) continue;
      const x=path.toX-path.x,y=path.toY-path.y;
      const tip=Math.min(hypot(x,y),first?90:52);
      if(!first && tip<32) continue;
      ctx.save();
      ctx.translate(path.x,path.y);ctx.rotate(Math.atan2(y,x));
      for(const side of [-1,1]) line(ctx,tip-11,side*7,tip,0,path.color,3);
      ctx.restore();
    }
    ctx.restore();
  }
  function drawRadiation(r,loss,power) {
    if(art.hawking) {
      // Sparks at 0.5/s, then the same moving filaments at three radial
      // scales (2, 8 and 32/s). Matching frames keep the edges aligned.
      const tile=art.hawking.width/16;
      const phase=Math.max(0,Math.min(3,Math.log2(2*loss)/2));
      const frame=reducedMotion.matches?0:Math.floor(radiationTime*16)%32;
      const size=r*4.8-Math.max(0,r-36)*.85;
      for(let i=Math.floor(phase);i<=Math.ceil(phase);i++) {
        const weight=1-Math.abs(phase-i);
        const index=i*32+frame;
        ctx.globalAlpha=weight*(.64+.36*power);
        ctx.drawImage(art.hawking,index%16*tile,Math.floor(index/16)*tile,tile,tile,
          -size/2,-size/2,size,size);
      }
    }
    if(reducedMotion.matches) return;
    // Outgoing photons extend past the glow. Fade in additional streams
    // as losses mount, with a fixed upper bound on mobile draw calls.
    const count=8+56*power;
    ctx.lineCap='round';
    for(let i=0;i<count;i++) {
      const cycle=i*.618+radiationTime*(.9+(i%5)*.1);
      const t=cycle%1, a=i*2.4+Math.floor(cycle)*1.73;
      const d=r+2+t*(38+40*power), tip=d+2+power*t*14;
      ctx.globalAlpha=.7*Math.min(1,count-i)*(1-t)**2;
      line(ctx,d*cos(a),d*sin(a),tip*cos(a),tip*sin(a),i%3?green:'#cdffe0',2);
    }
  }
  function drawHorizon() {
    const r=horizon(), edge=r*(1+flash*.14);
    const loss=drain(), power=intensity(loss);
    const color=power?green:stasis.color;
    ctx.save();
    glow(ctx,0,0,edge*2.5,'#000409ee');
    ctx.globalCompositeOperation='lighter';
    glow(ctx,0,0,edge+45+power*20+flash*40,color+'45');
    if(power) drawRadiation(edge,loss,power);
    ctx.restore();
    drawEventHorizon(edge,color);
    const gauge=edge-Math.min(6,edge*.24);
    ring(ctx,0,0,gauge,color+'36',2);
    ring(ctx,0,0,gauge,low&&power?'#ff604e':color,2,-PI/2,-PI/2+tau*reserve());
  }
  function draw() {
    const dying=mass===0;
    ctx.save();
    if(dying) ctx.globalAlpha=Math.max(0,1-endAge*2);
    if(!dying) drawHorizon();
    drawLanes();
    drawFields();
    if(grip) guide();
    for(const p of motes) drawMote(p);
    if(trails.length) {
      ctx.save();
      ctx.lineCap='round';
      for(const t of trails) {
        const k=1-(elapsed-t.born)/.23;
        ctx.globalAlpha=k*(dying?Math.max(0,1-endAge*2):1);
        line(ctx,t.x,t.y,t.x+t.dx,t.y+t.dy,t.color,2+9*k**3);
      }
      ctx.restore();
    }
    for(const s of shots) drawShot(s);
    for(const s of fizzles) drawFizzle(s);
    for(const b of blasts) {
      ctx.save();
      ctx.translate(b.x,b.y);
      const t=b.age/.56;
      ctx.globalAlpha*=.72*(1-t)**2;
      ctx.globalCompositeOperation='lighter';
      if(art.novaMotion && !reducedMotion.matches) drawNovaFrame(63+Math.floor(t*32),55+75*t);
      glow(ctx,0,0,78,b.color+'dd');
      ring(ctx,0,0,15+85*t,b.color,3);
      if(b.radius) {
        const radius=b.radius*Math.min(1,t*3);
        const tint=b.radius>205?nova:blue;
        disk(ctx,0,0,radius,tint.color+'55');
        ring(ctx,0,0,radius,tint.core,5);
      }
      ctx.restore();
    }
    ctx.globalCompositeOperation='lighter';
    for(const s of shards) {
      line(ctx,s.x,s.y,s.x+(s.lastX-s.x)*4,s.y+(s.lastY-s.y)*4,s.color,2.4);
      glow(ctx,s.x,s.y,10,s.color+'c0');
      disk(ctx,s.x,s.y,2.7,'#fff');
    }
    ctx.restore();
    if(dying && endAge<.65) {
      ctx.save();
      ctx.globalAlpha=(1-endAge/.65)**2;
      glow(ctx,0,0,140,'#baffd4ff');
      ring(ctx,0,0,endAge*250,green,2);
      ctx.restore();
    }
  }
  return {green,reset,step,draw,radar,grab,aim,release,cancel,key,finish,hint,
    summary:()=>hits+' collision'+(hits===1?'':'s')+(best>1?' · Best '+best+'×':'')+(stage>=3?' · Ring '+(stage+1):'')};
})();
