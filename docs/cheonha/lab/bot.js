// injected into page: window.__bot(mode, scnI, tier, faction, opts) -> result
window.__bot=function(mode,si,tier,fac,o){o=o||{};
  if(fac!=null){storyF=fac;}
  newGame(mode,si,tier);document.querySelectorAll('div[style*="z-index:80"]').forEach(e=>e.remove());
  const g=G;g.paused=true;const dt=0.05;let acc=0,t=0,log=[];
  const decide=()=>{
    if(window.V42Auto&&o.v42!==false)V42Auto(g);
    if(g.choice){const c=g.choice;const u=placeUnit(c.opts[0],c.slot);g.choice=null;}
    for(let i=0;i<g.slots.length;i++){if(g.slots[i]&&hiddenOption(i)){doHidden(i);}}
    let merged=true,guard=0;while(merged&&guard++<30){merged=false;for(let i=0;i<g.slots.length;i++){const u=g.slots[i];if(!u)continue;const m=mergeOptions(i);if(m&&(m.kind!=='mix'||o.mix!==false)){doMerge(i);if(g.choice){const c=g.choice;placeUnit(c.opts[0],c.slot);g.choice=null;}merged=true;break;}}}
    if(g.round>=6&&g.fame<(o.fame||3)&&fameCost()!=null&&g.gold>=fameCost()+60)fameUp();
    while(g.gold>=30&&freeSlot()>=0)recruit();
    if(freeSlot()<0){ // full: upgrade faction
      let f=g.onlyF;if(f==null){const cnt=[0,0,0,0];g.slots.forEach(u=>u&&(cnt[u.d.f]+=(u.d.g+1)));f=cnt.indexOf(Math.max(...cnt));}
      while(g.gold>=upCost(f)+0)upgrade(f);
    }
  };
  const tr=[];while(!g.over&&t<4000&&!(o.stopR&&g.round>o.stopR)){update(dt);t+=dt;acc+=dt;if(acc>=0.5){acc=0;decide();}if(o.trace){const r=g.round;tr[r]=tr[r]||{m:0,s:0,n:0,k0:g.kills};const z=tr[r];z.m=Math.max(z.m,g.enemies.length);z.s+=g.enemies.length;z.n++;z.k=g.kills-z.k0;}}
  const top=g.slots.filter(Boolean).map(u=>u.d.g+(u.tr?'+'+u.tr:'')).sort().join(',');
  return {tr:o.trace?tr.map(z=>z&&[z.m,Math.round(z.s/z.n),z.k]):0,up:g.uprise|0,wf:g.windFire|0,round:g.round,win:!g.over?null:(g.walls>0&&g.round>=(g.last||1e9)&&!/함락/.test(document.getElementById('resTitle')?.textContent||'')),walls:g.walls,walls0:g.walls0,kills:g.kills,legends:g.legends,merges:g.merges,gold:g.gold,earned:g.earned,t:Math.round(t),top,stars:g.stars||0,mut:g.mut||[]};
};
