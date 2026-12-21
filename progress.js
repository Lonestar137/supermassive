'use strict';

// Read pre-rename saves once without overwriting a newer game or settings.
function loadSetting(name) {
  const key=`supermassive.${name}`;
  const current=localStorage.getItem(key);
  if(current!==null) return current;
  const legacy=localStorage.getItem(`orbiborous.${name}`);
  if(legacy!==null) {
    try { localStorage.setItem(key,legacy); } catch { /* Use the legacy value directly. */ }
  }
  return legacy;
}

const progress = (() => {
  const key='supermassive.progress.v1';
  const standardPrices=[40,65,95,135,185];
  const starPrices=[250,500,750];
  const pricesFor=id=>id==='stars'?starPrices:standardPrices;
  const bonusFor=(id,rank,step)=>id==='stars'?`${rank} star${rank===1?'':'s'}`:`+${rank*step}%`;
  const massPerFlux=750, pointsPerFlux=1200, completionFlux=6;
  const winFlux=level=>10+2*level;
  const campaign=[
    ['particles','Accretion','Mass from cloud particles',5],
    ['stars','Neutron escort','Orbiting stars feed you 0.03 mass/s each'],
    ['boost','Impulse','Boost acceleration',12],
    ['distance','Wide orbit','Black hole separation',3],
    ['plasma','Solar reach','Plasma siphon range',6],
    ['comets','Comet harvest','Mass from comets',10]
  ];
  const endurance=[
    ['light','Hollow dust','Less mass per cloud particle',6],
    ['ice','Ice comets','Less mass per comet',10],
    ['stability','Stabilizer','Less orbital decay from growth',6],
    ['magnet','Phase lock','Extra multiplier pickup range',12],
    ['yield','Refraction','Extra points from particles',8],
    ['time','Long watch','Extra points per second',20]
  ];
  const chaosUpgrades=[
    ['pull','Deep well','Gravitational pull on matter',6],
    ['forecast','Foresight','Trajectory preview length',8],
    ['guidance','Gyroscope','Orbit assistance duration',3],
    ['thrust','Afterburner','Boost acceleration',12],
    ['intake','Tidal intake','Mass from cloud particles',5],
    ['buffer','Shock absorber','Less comet deflection',10]
  ];
  const upgrades=[...campaign,...endurance,...chaosUpgrades];
  const shop=document.getElementById('shop');
  const message=document.getElementById('purchase');
  const catalog=document.getElementById('catalog');
  let saved, persistent=true;
  try {
    saved=JSON.parse(loadSetting('progress.v1'));
  } catch { saved=null; }
  let balance=Number.isSafeInteger(saved?.balance) && saved.balance>=0 ? saved.balance : 0;
  // Return the exact cost of the retired five-rank Stellar Drift upgrade once.
  const legacyStars=saved?.starUpgrade!==2 ? saved?.ranks?.stars : 0;
  const refundDrift=Number.isInteger(legacyStars) && legacyStars>0 && legacyStars<=standardPrices.length;
  if(refundDrift) {
    balance+=standardPrices.slice(0,legacyStars).reduce((sum,price)=>sum+price,0);
    saved.ranks.stars=0;
  }
  const ranks={};
  const records={...saved?.records};
  let active=campaign;
  const recordKey=level=>active===chaosUpgrades?'chaos':active===endurance?'survival':
    levels[level].disk?'disk':level;
  let earned=0, partial=0;

  function save() {
    document.getElementById('balance').textContent=balance;
    try {
      localStorage.setItem(key,JSON.stringify({balance,ranks,records,starUpgrade:2}));
    } catch { persistent=false; }
  }

  function credit(amount) {
    earned+=amount;
    balance+=amount;
    save();
  }

  function refresh() {
    document.getElementById('wallet').textContent=balance;
    upgrades.forEach((upgrade,i)=>{
      const [id,name,,step]=upgrade;
      const row=catalog.children[i], rank=ranks[id];
      const prices=pricesFor(id);
      row.hidden=!active.includes(upgrade);
      const price=prices[rank], button=row.querySelector('.buy');
      const bonus=bonusFor(id,rank,step);
      row.querySelector('.bonus').textContent=price ? `${bonus} → ${bonusFor(id,rank+1,step)}` : bonus;
      row.querySelector('.rank').textContent=`${rank}/${prices.length}`;
      button.textContent=price ? `◆ ${price}` : 'Max';
      button.disabled=!price || price>balance;
      button.setAttribute('aria-label',price?`Upgrade ${name} for ${price} Flux`:`${name} at maximum`);
      const refund=row.querySelector('.refund');
      refund.hidden=!rank;
      if(rank) {
        refund.textContent=`Refund ${prices[rank-1]}`;
        refund.setAttribute('aria-label',`Refund one rank of ${name} for ${prices[rank-1]} Flux`);
      }
    });
  }

  upgrades.forEach(([id,name,description,step])=>{
    const prices=pricesFor(id);
    const rank=saved?.ranks?.[id];
    ranks[id]=Number.isInteger(rank) && rank>=0 && rank<=prices.length ? rank : 0;
    const row=document.createElement('article');
    row.innerHTML=`<div>${name} <span class="rank"></span>
      <small>${description}</small><span class="bonus"></span></div>
      <div class="rankActions"><button class="buy"></button><button class="refund"></button></div>`;
    row.querySelector('.buy').onclick=()=>{
      const price=prices[ranks[id]];
      if(!price || price>balance) return;
      balance-=price;
      ranks[id]++;
      save();
      refresh();
      message.textContent=`${name} upgraded to ${bonusFor(id,ranks[id],step)}.`+
        (persistent?'':' Progress is only saved for this session.');
    };
    row.querySelector('.refund').onclick=()=>{
      if(!ranks[id]) return;
      ranks[id]--;
      const amount=prices[ranks[id]];
      balance+=amount;
      save();
      refresh();
      message.textContent=`${name}: refunded ${amount} Flux. Bonus now ${bonusFor(id,ranks[id],step)}.`+
        (persistent?'':' Progress is only saved for this session.');
    };
    catalog.append(row);
  });
  if(refundDrift) save();
  document.getElementById('balance').textContent=balance;
  document.getElementById('closeShop').onclick=()=>shop.close();
  shop.onclick=e=>{
    if(e.target!==shop) return;
    const box=shop.getBoundingClientRect();
    if(e.clientX<box.left || e.clientX>box.right || e.clientY<box.top || e.clientY>box.bottom) shop.close();
  };

  return {
    // Menu finds go straight to the wallet, outside the run payout.
    collectNova() {
      balance++;
      save();
    },
    open() {
      document.getElementById('shopTitle').textContent=active===chaosUpgrades?'Chaos':active===endurance?'Survival':'Upgrades';
      document.querySelector('#shop .rates').textContent=active===chaosUpgrades
        ? 'Earn 1 Flux per 0.75 mass gained, 6 when a system ends and 10 extra for winning. Flux is shared across modes.'
        : active===endurance
        ? `Earn 1 Flux per ${pointsPerFlux.toLocaleString('en-US')} points and ${completionFlux} at merger. Flux is shared across modes.`
        : `Earn 1 Flux per ${massPerFlux/1000} mass gained, ${completionFlux} at merger and an extra ${winFlux(0)}–${winFlux(levels.length-1)} for winning.`;
      refresh();
      message.textContent=persistent?'':'Progress is only saved for this session.';
      shop.showModal();
    },
    begin(isSurvival,isChaos) {
      active=isChaos?chaosUpgrades:isSurvival?endurance:campaign;
      earned=0;
      partial=0;
      const modifiers={escorts:active===campaign?ranks.stars:0};
      for(const upgrade of upgrades) {
        const [id,,,step]=upgrade;
        if(id==='stars') continue;
        modifiers[id]=100+(active.includes(upgrade)?ranks[id]*step:0);
      }
      if(isChaos) {
        modifiers.boost=modifiers.thrust;
        modifiers.particles=modifiers.intake;
      } else if(isSurvival) {
        modifiers.particles=200-modifiers.light;
        modifiers.comets=200-modifiers.ice;
      }
      return modifiers;
    },
    accrue(amount) {
      const unit=active===endurance?pointsPerFlux:massPerFlux;
      partial+=amount;
      if(partial>=unit) {
        credit(Math.floor(partial/unit));
        partial%=unit;
      }
    },
    best(level) {
      // Older local builds stored Crossroads under Campaign slot six.
      return records[recordKey(level)] ?? (active===chaosUpgrades?records[5]:null) ?? {score:0,time:0};
    },
    finish(won,level,score,time,round) {
      const best=this.best(level);
      const record={score:Math.max(best.score,score),time:Math.max(best.time,time)};
      if(active===chaosUpgrades) record.streak=Math.max(best.streak??0,round-(won?0:1));
      records[recordKey(level)]=record;
      credit(completionFlux+(active!==endurance && won ? winFlux(active===campaign?level:0) : 0));
      return earned;
    }
  };
})();
