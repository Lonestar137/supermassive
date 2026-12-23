'use strict';

// Bake the dense spiral once. The surrounding stars drift independently
// for depth, then streak past the camera on the way into the radar.
function createGalaxy() {
  const disc=document.createElement('canvas');
  disc.width=disc.height=1600;
  const g=disc.getContext('2d');
  g.translate(800,800);
  g.globalCompositeOperation='lighter';
  const gauss=()=>random()+random()+random()-1.5;
  const armAngle=(arm,f)=>arm*PI/2-4.1*Math.log(1+f*3);
  const systems=[
    {angle:armAngle(0,.54),r:31+.54*690,color:mint},
    {angle:armAngle(2,.47),r:31+.47*690,color:'#bcc6ff'},
    {angle:armAngle(1,.58),r:31+.58*690,color:'#ffb968'}
  ];
  // Bake the blue star cluster into the rotating arm, independent of selection.
  const region=systems[1];
  const blueX=region.r*cos(region.angle),blueY=region.r*sin(region.angle);
  const goldX=systems[2].r*cos(systems[2].angle),goldY=systems[2].r*sin(systems[2].angle);
  const accents=['#ff9675','#ffd47a','#ff92ca','#bb9aff','#83bbff'];
  const stars=Array.from({length:1350},()=>({
    x:random()-.5,y:random()-.5,size:.4+random()**4*1.65,depth:.1+random()*.9,
    phase:random()*tau,rate:1.3+random()*2.1
  }));
  const orbiters=[], flashStars=[];
  for(let i=0;i<12000;i++) {
    const f=random()**1.45, r=31+f*690;
    const arm=i%4;
    const a=armAngle(arm,f)+gauss()*(i%5===0?2.9:.31);
    const x=r*cos(a), y=r*sin(a);
    const distance=hypot(x-blueX,y-blueY);
    // Mix cooler stars into the arm gradually, keeping some teal even at its center.
    const cool=random()<.62*(1-smooth(Math.min(1,distance/310)));
    const warm=random()<.58*(1-smooth(Math.min(1,hypot(x-goldX,y-goldY)/280)));
    const dust=cool?blue:warm||f<.18?copper:arm%2?cyan:jade;
    const accent=random()<.048 ? accents[Math.floor(random()*accents.length)] : null;
    const color=accent ?? (cool?'#90c1ff':i%3?dust.core:'#ffffff');
    const fade=(1-smooth(Math.max(0,(f-.65)/.35)))*(.12+.88*smooth(Math.min(1,f/.24)));
    if(i<1700) {
      const size=16+random()*85;
      g.globalAlpha=.067*fade;
      g.drawImage(dust.mist,x-size,y-size,size*2,size*2);
    }
    // The disc already rotates the stars. Add only a little drift relative
    // to its arms, from about 19% near the nucleus to 4% at the edge.
    if(i<850) orbiters.push({a,r,drift:36/(160+r),fade,light:random(),color});
    g.globalAlpha=(.15+random()*.8)*fade;
    const size=accent ? 1.2+random()**3*2.6 : .4+random()**7*2.3;
    if(i>=850 && f>.42 && f<.7 && size>2.4) flashStars.push({x,y});
    disk(g,x,y,size,color);
    if(accent) glow(g,x,y,size*4,accent+'aa');
    else if(size>2.4) glow(g,x,y,12,dust.color+'88');
  }

  // Keep the live destination and Nova coordinates in the same plane as
  // the spiral. Retain a scattering of the original coloured star clusters.
  loadArt('galaxy',image=>{
    g.globalCompositeOperation='source-over';
    g.globalAlpha=.9;
    g.drawImage(image,-800,-800,1600,1600);
    // Additive blending reveals even near-black corners as a rotating box.
    // Feather the baked disc once, reaching zero before the texture boundary.
    const rim=g.createRadialGradient(0,0,660,0,0,792);
    rim.addColorStop(0,'#fff');
    rim.addColorStop(.25,'#ffffffd7');
    rim.addColorStop(.75,'#ffffff28');
    rim.addColorStop(1,'#ffffff00');
    g.globalCompositeOperation='destination-in';
    g.globalAlpha=1;
    g.fillStyle=rim;
    g.fillRect(-800,-800,1600,1600);
  });

  const button=$('menuNova');
  const flashLife=2.4, rise=.55;
  let wait=5+random()*5, flash=null;
  function dismiss() {
    button.hidden=true;
    flash=null;
    wait=15+random()*15;
  }
  function step(dt) {
    if(!flash) {
      wait-=dt;
      return;
    }
    flash.age+=dt;
    if(flash.age>=(flash.caught?1:flashLife)) dismiss();
  }
  button.onclick=()=>{
    if(!flash || flash.caught || state!=='ready') return;
    flash.caught=true;
    flash.age=0;
    button.disabled=true;
    progress.collectNova();
    enableAudio();
    syncAudio();
    mix?.reward();
  };
  function drawFlash(x,y) {
    const {age,caught}=flash;
    button.style.transform=`translate(${x}px,${y}px)`;
    ctx.save();
    ctx.setTransform(ratio,0,0,ratio,x*ratio,y*ratio);
    if(caught) {
      ctx.globalAlpha=1-smooth(age);
      glow(ctx,0,0,44,'#ffbb4488');
      ctx.font='bold 15px Mono, monospace';
      ctx.textAlign='center';
      ctx.lineWidth=4;
      ctx.strokeStyle='#100a03';
      ctx.fillStyle=amber;
      const lift=reducedMotion.matches?0:-26*age;
      ctx.strokeText('+1 FLUX',0,lift);
      ctx.fillText('+1 FLUX',0,lift);
    } else {
      const light=age<rise ? smooth(age/rise) : 1-smooth((age-rise)/(flashLife-rise));
      ctx.globalCompositeOperation='lighter';
      ctx.globalAlpha=light;
      glow(ctx,0,0,30+26*light,'#ff78ad99');
      if(art.spark) ctx.drawImage(art.spark,-60,-60,120,120);
      glow(ctx,0,0,10+13*light,'#ffcca5ef');
      glow(ctx,0,0,4+6*light,'#fffaffff');
      disk(ctx,0,0,1+2.5*light,'#fff');
    }
    ctx.restore();
  }

  function draw(time,progress,still) {
    const w=innerWidth,h=innerHeight;
    const wide=h<=550 && w>h, portrait=w<=580 && !wide;
    const travel=still?0:progress;
    const focus=smooth(Math.min(1,travel/.72));
    const zoom=1+travel**3*15+travel**7*64;
    const fade=1-smooth(Math.max(0,(progress-.44)/.56));
    const haze=fade*(1-smooth(Math.min(1,travel/.84)));
    const x=w*(wide ? .755 : .5), y=h*(wide ? .49 : portrait ? .395 : .408);
    const radius=wide?Math.min(w*.32,h*.74):Math.min(w*(portrait ? .61 : .5),h*(portrait ? .36 : .61));
    const size=radius/710, rotation=time*.098, tilt=-.23;
    const depth=(portrait ? .6 : .435)+.38*focus;
    // Project the same arm coordinates used to bake the disc. Pan the
    // moving destination to the radar crosshair as magnification increases.
    const target=systems[chaos?2:Number(survival)];
    const u=target.r*cos(target.angle+rotation),v=target.r*sin(target.angle+rotation)*depth;
    const dx=size*(u*cos(tilt)-v*sin(tilt)),dy=size*(u*sin(tilt)+v*cos(tilt));
    const aimX=x+dx+(cx-x-dx)*focus,aimY=y+dy+(cy-y-dy)*focus;
    ctx.save();
    ctx.setTransform(ratio,0,0,ratio,0,0);
    ctx.globalAlpha=fade;
    ctx.fillStyle='#01070c';
    ctx.fillRect(0,0,w,h);
    drawVeil(ctx,w,h,.43*fade);
    ctx.translate(aimX,aimY);
    glow(ctx,-dx*zoom,-dy*zoom,radius*1.5,'#00353366');
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    for(const star of stars) {
      // Gently shift the nearer layers farther, without rotating the sky.
      const drift=time*.16+star.depth*4;
      const sx=star.x*w*1.8-dx+16*star.depth*cos(drift);
      const sy=star.y*h*1.4-dy+10*star.depth*sin(drift);
      if(travel===0 && (sx+x < -12 || sx+x>w+12 || sy+y < -12 || sy+y>h+12)) continue;
      const phase=time*star.rate+star.phase;
      const light=.5+.35*sin(phase)+.15*sin(phase*2.37);
      ctx.globalAlpha=fade*(.25+.75*star.depth)*(.24+.76*light);
      if(travel>.03) {
        const k=1+star.depth*travel**2*5;
        const back=k-.21*(k-1);
        line(ctx,sx*back,sy*back,sx*k,sy*k,target.color,star.size);
      } else {
        disk(ctx,sx,sy,star.size*(.54+.37*light),'#c8fffa');
        if(art.spark && star.size>1.15 && light>.65) {
          const r=star.size*6;
          ctx.globalAlpha*=(light-.65)/.35;
          ctx.drawImage(art.spark,sx-r,sy-r,2*r,2*r);
        }
      }
    }
    ctx.restore();
    ctx.save();
    ctx.translate(-dx*zoom,-dy*zoom);
    ctx.scale(size*zoom,size*zoom);
    ctx.globalCompositeOperation='lighter';
    ctx.globalAlpha=haze;
    ctx.rotate(tilt);
    ctx.save();
    ctx.scale(1,depth);
    ctx.rotate(rotation);
    ctx.drawImage(disc,-800,-800);
    // Use the disc's actual transform so the light and hit area stay on
    // the same baked particle through rotation, tilt and viewport changes.
    let point;
    if(state==='ready' && (flash || (wait<=0 && !$('shop').open && $('mixer').hidden))) {
      const star=flash?.star ?? flashStars[Math.floor(random()*flashStars.length)];
      point=ctx.getTransform().transformPoint(star);
      point.x/=ratio;
      point.y/=ratio;
      if(!flash && hypot(point.x-aimX,point.y-aimY)>80 &&
          point.x>(wide?w*.57:34) && point.x<w-34 && point.y>h*.22 && point.y<h*.58) {
        flash={star,age:0,caught:false};
        button.disabled=false;
        button.hidden=false;
      }
    }
    for(const p of orbiters) {
      const a=p.a+rotation*p.drift;
      ctx.globalAlpha=haze*p.fade*(.7+.3*sin(time*2+p.r));
      disk(ctx,p.r*cos(a),p.r*sin(a),(.9+2*p.light)/Math.sqrt(zoom),p.color);
    }
    ctx.restore();
    ctx.globalAlpha=haze;
    glow(ctx,0,0,130,'#ff9a4022');
    ctx.save();
    ctx.scale(1,.05);
    glow(ctx,0,0,312,'#ffce77aa');
    ctx.restore();
    ctx.restore();

    // The selected star stays sharp even when its arm fills the screen.
    const pulse=sin(time*3), mark=Math.max(0,1-progress*3);
    const r=Math.min(25,Math.max(16,radius*.052))+pulse*1.6;
    ctx.globalAlpha=fade;
    glow(ctx,0,0,(35+pulse*3)*Math.sqrt(zoom),target.color+'99');
    ctx.globalAlpha=fade*(1-travel);
    if(art.spark) {
      ctx.save();
      ctx.globalCompositeOperation='lighter';
      ctx.globalAlpha*=.5;
      ctx.drawImage(art.spark,-42,-42,84,84);
      ctx.restore();
    }
    const starSize=3.8*Math.sqrt(zoom);
    disk(ctx,0,0,starSize,'#ffffff');
    for(let i=0;i<4;i++) {
      ctx.rotate(PI/2);
      ctx.fillStyle='#ffffff';
      ctx.beginPath();
      ctx.moveTo(-starSize*.65,0);
      ctx.lineTo(0,starSize*3.5);
      ctx.lineTo(starSize*.65,0);
      ctx.fill();
    }
    ctx.globalAlpha=mark;
    ctx.rotate(time*.42);
    ctx.shadowColor='#001316';
    ctx.shadowBlur=4*ratio;
    for(let i=0;i<4;i++) {
      ctx.rotate(PI/2);
      ring(ctx,0,0,r,'#03141ae6',5,.17,PI/2-.17);
      ring(ctx,0,0,r,target.color,1.7,.17,PI/2-.17);
      line(ctx,r-3,0,r+5,0,'#fff',1.5);
    }
    ctx.restore();
    if(flash && point) drawFlash(point.x,point.y);
  }
  return {draw,step,dismiss};
}
