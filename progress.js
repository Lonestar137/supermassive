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
  const prices=[40,65,95,135,185];
  const massPerFlux=750, pointsPerFlux=1200, completionFlux=6;
  const winFlux=level=>10+2*level;
  const campaign=[
    ['particles','Accretion','Mass from cloud particles',5],
    ['stars','Stellar drift','Star flyby frequency',10],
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
  const upgrades=[...campaign,...endurance];
  const shop=document.getElementById('shop');
  const message=document.getElementById('purchase');
  const catalog=document.getElementById('catalog');
  let saved, persistent=true;
  try {
    saved=JSON.parse(loadSetting('progress.v1'));
  } catch { saved=null; }
  let balance=Number.isSafeInteger(saved?.balance) && saved.balance>=0 ? saved.balance : 0;
  const ranks={};
  const records={...saved?.records};
  let survival=false;
  let earned=0, partial=0;

  function save() {
    document.getElementById('balance').textContent=balance;
    try {
      localStorage.setItem(key,JSON.stringify({balance,ranks,records}));
    } catch { persistent=false; }
  }

  function credit(amount) {
    earned+=amount;
    balance+=amount;
    save();
  }

  function refresh() {
    document.getElementById('wallet').textContent=balance;
    upgrades.forEach(([id,name,,step],i)=>{
      const row=catalog.children[i], rank=ranks[id];
      row.hidden=survival !== (i>=campaign.length);
      const price=prices[rank], button=row.querySelector('.buy');
      const bonus=`+${rank*step}%`;
      row.querySelector('.bonus').textContent=price ? `${bonus} → +${(rank+1)*step}%` : bonus;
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
      message.textContent=`${name} upgraded to +${ranks[id]*step}%.`+
        (persistent?'':' Progress is only saved for this session.');
    };
    row.querySelector('.refund').onclick=()=>{
      if(!ranks[id]) return;
      ranks[id]--;
      const amount=prices[ranks[id]];
      balance+=amount;
      save();
      refresh();
      message.textContent=`${name}: refunded ${amount} Flux. Bonus now +${ranks[id]*step}%.`+
        (persistent?'':' Progress is only saved for this session.');
    };
    catalog.append(row);
  });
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
      document.getElementById('shopTitle').textContent=survival?'Survival':'Upgrades';
      document.querySelector('#shop .rates').textContent=survival
        ? `Earn 1 Flux per ${pointsPerFlux.toLocaleString('en-US')} points and ${completionFlux} at merger. Flux is shared across modes.`
        : `Earn 1 Flux per ${massPerFlux/1000} mass gained, ${completionFlux} at merger and an extra ${winFlux(0)}–${winFlux(4)} for winning.`;
      refresh();
      message.textContent=persistent?'':'Progress is only saved for this session.';
      shop.showModal();
    },
    begin(isSurvival) {
      survival=isSurvival;
      earned=0;
      partial=0;
      const modifiers={};
      const active=survival?endurance:campaign;
      for(const upgrade of upgrades) {
        const [id,,,step]=upgrade;
        modifiers[id]=100+(active.includes(upgrade)?ranks[id]*step:0);
      }
      if(survival) {
        modifiers.particles=200-modifiers.light;
        modifiers.comets=200-modifiers.ice;
      }
      return modifiers;
    },
    accrue(amount) {
      const unit=survival?pointsPerFlux:massPerFlux;
      partial+=amount;
      if(partial>=unit) {
        credit(Math.floor(partial/unit));
        partial%=unit;
      }
    },
    best(level) {
      return records[survival?'survival':level] ?? {score:0,time:0};
    },
    finish(won,level,score,time) {
      const best=this.best(level);
      records[survival?'survival':level]={score:Math.max(best.score,score),time:Math.max(best.time,time)};
      credit(completionFlux+(!survival && won ? winFlux(level) : 0));
      return earned;
    }
  };
})();
