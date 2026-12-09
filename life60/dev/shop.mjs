const base=process.argv[2];
const { Shop } = await import(base + '/js/model/income.js?v=6');
const { Economy } = await import(base + '/js/model/world.js?v=6');
const { BUSINESSES, BIZ_RULES } = await import(base + '/js/data.js?v=6');
const { Rng } = await import(base + '/js/core/core.js?v=6');
for (const b of BUSINESSES) { let neg5=0, tot=0, cum=[]; const N=300;
 for (let s=0;s<N;s++){ const r=new Rng(s*31+7); const e=new Economy(); const sh=new Shop(b); sh.setLocation(r); let sum=0, dead=false;
  for(let m=0;m<60;m++){ e.step(r); const p=sh.profit(e,r,true); sum+=sh.last; if(!sh.crisis && m>3 && r.chance(BIZ_RULES.crisisChance)) sh.startCrisis(r.pick(b.crises),r); if(sh.lossRun>=6) {dead=true;} }
  if(dead||sum<0) neg5++; cum.push(sum/60);}
 cum.sort((a,c)=>a-c); console.log(b.id.padEnd(9),'5년 적자·6달연속손실', Math.round(neg5/N*100)+'%','월평균 중앙',Math.round(cum[N>>1]),'p10',Math.round(cum[Math.floor(N*.1)]),'p90',Math.round(cum[Math.floor(N*.9)]),'mu',b.mu); }
