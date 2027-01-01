import {FRONT as F,ACTION as A} from './data.js';
// 성의 자리와 방향. 공성은 성이 북쪽(적이 안에), 수성은 성이 남쪽(우리가 안에)이다. att = 성을 치는 쪽
export const Keep={z:F.gateZ,out:1,att:0,yard:A.yard};
export function setKeep(def){Object.assign(Keep,def.hold?{z:50,out:-1,att:1,yard:133}:{z:F.gateZ,out:1,att:0,yard:A.yard});}
const clip=(n,l,h)=>Math.max(l,Math.min(h,n));
export const width=z=>F.throat+Math.max(0,Math.abs(z)-F.lip)*2.5;
export function constrain(o,id,pad=0,m=null){
 if(id==='gorge'){
   const w=width(o.z)-pad;o.x=clip(o.x,-w,w);
 }
 if(id==='river'&&Math.abs(o.z)<F.river){
   const m=o.x<0?-F.bridge:F.bridge;
   o.x=clip(o.x,m-F.span+pad,m+F.span-pad);
 }
 if(id==='siege'){
  if(o.wall){o.z=Keep.z;return;}
  const dz=(o.z-Keep.z)*Keep.out;
  if(m?.open&&Math.abs(o.x)<=A.gateLane&&Math.abs(dz)<23){
   o.inside=dz<0;return;
  }
  if(Math.abs(dz)<16&&m?.open&&Math.abs(o.x)<35){o.x=clip(o.x,-A.gateLane,A.gateLane);o.inside=dz<0;return;}
  o.z=Keep.z+Keep.out*(o.inside?Math.min(dz,-16):Math.max(dz,16));
 }
}
export function waypoint(u,g,id,m){
 if(id==='siege'){
  const side=u.inside?-Keep.out:Keep.out;
  if((g.z-Keep.z)*side<0||Math.abs(u.z-Keep.z)<16){
   if(Math.abs(u.x)>A.gateLane)return {x:0,z:Keep.z+side*25};
   return {x:0,z:m.open?Keep.z+(g.z<Keep.z?-26:26):Keep.z+side*17};
  }
 }
 if(!['river','gorge'].includes(id))return g;
 const bank=id==='river'?F.river:F.lip;
 const s=Math.sign(u.z)||1;
 if(Math.abs(u.z)>=bank&&g.z*s<bank){
   const x=id==='river'?(u.x<0?-F.bridge:F.bridge):clip(g.x,-47,47);
   if(Math.abs(u.x-x)>17)return {x,z:s*(bank+14)};
   return {x,z:g.z*s< -bank?-s*(bank+8):g.z};
 }
 if(Math.abs(u.z)<bank)return {x:id==='river'?(u.x<0?-F.bridge:F.bridge):clip(g.x,-48,48),z:g.z};
 return g;
}
export class Mission{
 constructor(b){
  this.b=b;this.id=b.def.id;this.ford=b.def.ford||{units:2,time:F.fordTime};this.gate=F.gateHP;this.lift=0;this.occupation=0;this.timer=0;
  this.center=b.units.find(u=>u.id==='c');
  for(const u of b.units){
   u.inside=this.id==='siege'&&(u.z-Keep.z)*Keep.out<=0;
   u.wall=u.inside&&u.type.range>0;
   if(u.wall){u.place((b.def.hold?(this.walls=(this.walls||0)+1)%2?-95:95:Math.sign(u.x)*95),Keep.z);u.officer.wall=true;}
   u.officer.inside=u.inside;
   u.ship=this.id==='fleet';u.oarPhase=0;
  }
  b.hero.inside=!!b.def.hold;
 }
 get open(){return this.lift>.95;}
 get text(){
  const t=this.b.time;
  switch(this.id){
   case 'river':return '북안 '+this.ford.units+'부대 확보  '+Math.floor(this.timer)+' / '+this.ford.time+'초';
   case 'gorge':return '수레 방어  '+Math.max(0,Math.ceil(F.hold-t))+'초 남음';
   case 'siege':return this.b.def.hold?(this.open?'성문 열림':'성문 '+Math.ceil(this.gate))+(this.occupation?' · 안뜰 빼앗김 '+Math.floor(this.occupation)+'/'+A.occupy:'')+' · 원군까지 '+Math.max(0,Math.ceil(this.b.def.hold-t))+'초':(this.open?'성문 열림':'성문 '+Math.ceil(this.gate))+' · 안뜰 '+Math.floor(this.occupation)+'/'+A.occupy+'초'+'  ·  '+Math.max(0,Math.ceil(F.limit-t))+'초';
   case 'fleet':return '적 기함 '+Math.ceil(this.b.boss.n/this.b.boss.start*100)+'% → 40%  ·  중앙선단 사수  '+Math.max(0,Math.ceil(F.navalLimit-t))+'초';
  }
 }
 step(dt){
  const b=this.b,id=this.id;
  for(const u of b.units){
   if(u.gone)continue;
   if(id==='fleet')u.oarPhase+=dt*(.5+Math.min(3.5,u.speedNow*.35));
   if(id==='fleet'&&u.speedNow>0&&!u.contacts.length&&u.tactic.id!=='hold'&&u.tactic.id!=='wait')u.x=clip(u.x+dt*F.current,-290,290);
   constrain(u,id,30,this);constrain(u.officer,id,3,this);
   if(u.wall&&u.routed)u.gone=true;
  }
  const h=b.hero;
  if(h.active){
   if(id==='fleet'){
    if(!h.unit.fighting)b.bus.emit('heroBack');
    else {h.x=h.unit.x;h.z=h.unit.z;h.h=h.unit.h;}
   }else constrain(h,id,3,this);
  }
  const friends=b.units.filter(u=>!u.side.i&&u.fighting);
  if(id==='river')this.timer=friends.filter(u=>u.z<=F.fordLine).length>=this.ford.units?this.timer+dt:0;
  if(id==='siege'){
   const inDoor=b.units.some(u=>!u.wall&&u.fighting&&(Math.abs(u.z-Keep.z)<16||u.strag>0||u.officer.alive&&!!u.officer.inside!==!!u.inside)),hold=b.def.hold;
   // 수성: 우리 부대가 성 밖으로 나가라는 명령을 받고 문 앞에 오면 문을 연다
   const sally=hold&&b.units.some(u=>!u.side.i&&u.fighting&&!u.wall&&u.moving&&(u.goal.z-Keep.z)*(u.z-Keep.z)<0&&Math.hypot(u.x,u.z-Keep.z)<60);
   const lifting=this.gate<=0||(hold?sally:b.time>=A.sortie&&b.time<A.close)||(this.open&&inDoor);
   const was=this.open;
   this.lift=clip(this.lift+(lifting?1:-1)*A.gateSpeed*dt,0,1);
   if(was!==this.open)b.bus.emit('log',{side:b.sides[0],hot:1,text:hold?(this.open?(this.gate>0?'성문을 열었습니다. 적이 밀고 들어올 수 있습니다!':'성문이 부서졌습니다! 안뜰을 지키십시오!'):'성문을 닫았습니다.'):this.open?'성문 개방! 안뜰로 진입하십시오.':'성문이 닫혔습니다. 보병을 문 앞으로 보내십시오.'});
   const foes=hold?b.units.filter(u=>u.side.i&&u.fighting):friends;
   this.occupation=foes.some(u=>u.inside&&Math.hypot(u.x,u.z-Keep.yard)<35)&&(!hold||!friends.some(u=>u.inside&&!u.wall&&Math.hypot(u.x,u.z-Keep.yard)<45))?this.occupation+dt:0;
   const n=foes.filter(u=>u.foot&&!u.inside&&u.tactic.id!=='wait'&&!this.open&&this.gate>0&&Math.hypot(u.x,u.z-Keep.z)<F.reach).length;
   if(n&&!this.timer)b.bus.emit('log',{side:b.sides[0],text:hold?'적이 성문을 치기 시작합니다!':'보병이 성문을 치기 시작합니다!',hot:1});
   this.timer=n;this.gate=Math.max(0,this.gate-dt*n*(hold?.62:1)/(b.def.gate||1));
  }
 }
 result(a,e){
  const b=this.b,t=b.time;
  if(a)return [1,'아군의 전열이 무너졌다.'];
  if(this.id==='river'&&this.timer>=this.ford.time)return [0,'아군이 북쪽 교두보를 확보했다.'];
  if(this.id==='gorge'){
   if(b.units.some(u=>u.side.i&&u.fighting&&u.z>=F.exit))return [1,'적이 수레 행렬을 따라잡았다.'];
   if(t>=F.hold)return [0,'마지막 수레가 고개를 넘었다.'];
  }
  if(this.id==='siege'&&b.def.hold)return this.occupation>=A.occupy?[1,'적에게 성 안뜰을 빼앗겼다.']:e?[0,'성을 치던 적이 무너져 물러났다.']:t>=b.def.hold?[0,'원군이 올 때까지 성을 지켜 냈다.']:null;
  if(this.id==='siege')return this.occupation>=A.occupy?[0,'성 안뜰을 차지해 성을 함락했다.']:t>=F.limit?[1,'종이 멎을 때까지 안뜰을 확보하지 못했다.']:null;
  if(this.id==='fleet'){
   if(!this.center.fighting)return [1,'중앙선단이 무너져 호송을 중단했다.'];
   if(!b.boss.fighting||b.boss.n<=F.withdraw*b.boss.start)return [0,'적 기함이 이탈하고 봉쇄가 풀렸다.'];
   return t>=F.navalLimit?[1,'물때를 놓쳐 선단을 물렸다.']:null;
  }
  if(e)return [0,'적 전열이 무너져 길이 열렸다.'];
  return t>=F.limit?[1,'시간 안에 교두보를 세우지 못했다.']:null;
 }
}
