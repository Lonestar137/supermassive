'use strict';

// These ten colors only occur in Survival. Identity is shared by the
// simulation, the engraved faces and the two versions of the legend.
const beltColors={
  portal:{color:'#ffda38',core:'#fff6a1'},
  mirror:{color:'#b0bece',core:'#ffffff'},
  stasis:{color:'#87e9ff',core:'#ecffff'},
  echo:{color:'#ee314d',core:'#ffabb0'},
  nova:{color:'#ff540d',core:'#ffeb70'},
  catalyst:{color:'#94f32c',core:'#eaff93'},
  well:{color:'#18102f',core:'#c792ff'},
  prism:{color:'#ff87e5',core:'#eaffff'},
  antimatter:{color:'#4755dc',core:'#e4ebff'},
  quasar:{color:'#fff197',core:'#ffffff'}
};

function survivalCatalog(etchedFace) {
  const {portal,mirror,stasis,echo,nova,catalyst,well,prism,antimatter,quasar}=beltColors;
  const roles=new Map();
  function role(tint,name,tip,path) {
    const face=etchedFace(tint,new Path2D(path));
    roles.set(tint,{name,tip,face,url:face.toDataURL()});
  }
  role(violet,'Bounce','Reflect off the first hit','M-9 -7L0 5L9 -7M-7 10H7');
  role(cyan,'Pierce','Pass through the first hit','M-9 -7L-2 0L-9 7M2 -7L9 0L2 7');
  role(rose,'Split','Fire two angled shots','M0 9V0M-8 -8L0 0L8 -8');
  role(blue,'Blast','Shatter nearby particles','M0 -9A9 9 0 1 1 0 9A9 9 0 1 1 0 -9M0 -1V1');
  role(copper,'Relay','Fire at the nearest target','M-9 8V1H-1V-7H8M3 -11L8 -7L4 -2');
  role(jade,'Charge','+50% mass for the rest of the combo','M0 -9V9M-9 0H9');
  role(portal,'Portal','Exit inward at the other gate','M0 -10A6 10 0 1 1 0 10A6 10 0 1 1 0 -10M-11 0H0');
  role(mirror,'Mirror','Send two shots inward','M-3 -8L-10 0L-3 8M3 -8L10 0L3 8');
  role(stasis,'Stasis','Stop radiation for 2 seconds','M0 -10V10M-9 -5L9 5M-9 5L9 -5');
  role(echo,'Echo','Repeat the flick after 1 second','M-10 0H-9M-4 -5Q1 0 -4 5M2 -9Q12 0 2 9');
  role(nova,'Supernova','Hit twice to detonate','M0 -10L3 -3L10 0L3 3L0 10L-3 3L-10 0L-3 -3Z');
  role(catalyst,'Catalyst','Double the next 3 reactions','M-6 -8L-10 0H-1L-5 8M6 -8L2 0H10L6 8');
  role(well,'Singularity','Pull nearby targets together','M9 -4A10 10 0 1 0 7 7Q13 -1 3 -4Q-5 -5 -3 2Q0 6 2 1');
  role(prism,'Prism','Keep powers from each hit','M0 -10L10 8H-10ZM0 -10V8');
  role(antimatter,'Antimatter','Absorb neighbors instantly','M0 -10L9 0L0 10L-9 0ZM-3 0H3');
  role(quasar,'Quasar','Beam across the field','M-10 0H10M-6 -6H6M-6 6H6');

  const belts=[
    {name:'Genesis',colors:[cyan,violet,rose,blue]},
    {name:'Drift',colors:[violet,rose,blue,cyan]},
    {name:'Third ring',mass:30,colors:[copper,jade]},
    {name:'Wormhole',mass:60,colors:[portal,mirror]},
    {name:'Temporal',mass:120,colors:[stasis,echo]},
    {name:'Volatile',mass:250,colors:[nova,catalyst]},
    {name:'Singularity',mass:500,colors:[well,prism]},
    {name:'Event Horizon',mass:1000,colors:[antimatter,quasar]}
  ];
  function label(tint,details) {
    const {name,tip,url}=roles.get(tint), item=document.createElement('span');
    const img=new Image();
    img.src=url; img.alt='';
    item.style.color=tint.core;
    item.append(img,name);
    if(details) {
      const description=document.createElement('small');
      description.textContent=tip;
      item.append(description);
    }
    return item;
  }
  function show(stage) {
    const key=$('particleKey'), guide=$('particleGuide');
    const unlocked=[...roles.keys()].slice(0,2*(stage+1));
    key.classList.toggle('expanded',stage===2);
    key.classList.toggle('advanced',stage>=3);
    key.replaceChildren();
    if(stage>=3) {
      const heading=document.createElement('em');
      heading.textContent=(stage+1)+' · '+belts[stage].name;
      key.append(heading);
    }
    for(const tint of stage>=3?belts[stage].colors:unlocked) key.append(label(tint,false));
    const newest=[...unlocked.slice(-2),...unlocked.slice(0,-2)];
    guide.replaceChildren(...newest.map(tint=>label(tint,true)));
    guide.scrollTop=0;
  }
  return {belts,roles,show};
}
