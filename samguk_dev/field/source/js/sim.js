import {CLOSE as K,GAIT,STRIKE,EDGE,PLANS} from './data.js';
import {lookOf} from './look.js';
import {ACTION,RAIDS,RAIDGOAL} from './data.js';
import {Mission,waypoint,constrain,Keep} from './front.js';
import {CAMPAIGN,FRONT} from './data.js';
// 전투 계산(화면과 분리). 부대 단위로 승패를 계산하고, 병사는 대열을 따라 움직인다.
import {TYPES,COMBAT as C,MENTALITY,SHOUTS,DUTIES,FIELD,HILL,J,MEN_PER_FIGURE} from './data.js';
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
export const angDiff=(a,b)=>{let d=(a-b)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return d;};

export class EventBus{ #m={}; on(k,f){(this.#m[k]??=[]).push(f);} emit(k,d){(this.#m[k]||[]).forEach(f=>f(d));} }

/* ───── 전술: 같은 update() 명령, 종류마다 다른 움직임(다형성) ───── */
class Tactic{
  get id(){return 'idle';} get label(){return '대기';} get bracing(){return false;}
  begin(u,b){} update(u,b){u.stop();}
  // 싸우는 중에 받은 이동 명령: 적을 떨치고 빠져나온다
  breakOff(u){this.away=u.contacts.length>0;} get leaving(){return !!this.away;}
  slipping(u){if(this.away&&!u.contacts.length)this.away=false;return this.away;}
  // 가는 길에 적이 붙으면 그 적과 싸운다
  fightBack(u){const c=u.contacts[0];if(!c)return false;if(!u.contacts.includes(u.target))u.attack(c,false);else u.attack(u.target,false);return true;}
}
class Standby extends Tactic{
 get id(){return 'wait';} get label(){return '명령 대기';}
 begin(u){u.stop();u.target=null;u.want=u.h;u.speedNow=0;}
 update(u,b){u.stop();u.target=u.contacts[0]||null;const e=u.target||b.nearestEnemy(u);u.want=e&&(u.target||u.distTo(e)<230)?u.angleTo(e):u.side.face;}
}
class WallGuard extends Tactic{
 get id(){return 'wall';}get label(){return '성벽 사격';}
 update(u,b){u.stop();u.target=b.pickShot(u);if(u.target)u.want=u.angleTo(u.target);}
}
class Breach extends Tactic{
 get id(){return 'breach';}get label(){return '성내 진입';}
 update(u,b){
  if(this.fightBack(u))return;
  if(u.inside&&(u.z-Keep.yard)*Keep.out<10){u.command(new Hold());return;}
  u.goTo(0,Keep.yard,true);
 }
}
class Assault extends Tactic{
  constructor(charge=false){super();this.charge=charge;}
  get id(){return this.charge?'charge':'assault';} get label(){return this.charge?'돌격':'정면 돌파';}
  update(u,b){
    if(this.fightBack(u))return;
    if(b.def.id==='siege'&&u.side.i===Keep.att&&u.foot&&!b.secured&&!u.inside){
      u.goTo(0,Keep.yard,true);return;
    }
    if(b.def.id==='gorge'&&u.side.i&&!u.manual){u.goTo(0,FRONT.exit+10,true);return;}
    if(b.def.id==='siege'&&u.inside&&u.side.i===Keep.att&&!b.secured&&u.foot){u.goTo(0,Keep.yard,true);return;}
    if(!u.target?.fighting||u.retarget<=0){u.target=b.pickTarget(u);u.retarget=4;}
    if(!u.target){u.stop();return;}
    u.attack(u.target,this.charge||u.distTo(u.target)<95);
  }
}
class Hold extends Tactic{
  get id(){return 'hold';} get label(){return '전선 유지';} get bracing(){return true;}
  begin(u){this.x=u.x;this.z=u.z;this.h=u.h;}
  update(u,b){
    if(this.fightBack(u))return;
    const e=b.nearestEnemy(u);
    if(b.def.id==='siege'&&!b.def.hold&&u===b.boss){u.stop();return;}if(e&&u.distTo(e)<62&&Math.hypot(e.x-this.x,e.z-this.z)<90)u.attack(e,false);
    else u.goTo(this.x,this.z,false,this.h);
  }
}
class Flank extends Tactic{
  constructor(side=0){super();this.side=side;}
  get id(){return this.side<0?'flankL':this.side>0?'flankR':'flank';} get label(){return this.side<0?'왼쪽 우회':this.side>0?'오른쪽 우회':'측면 우회';}
  begin(u){this.step=0;this.s=this.side||(u.x<0?-1:1);if(this.side)this.breakOff(u);}
  update(u,b){
    if(!this.slipping(u)&&this.fightBack(u)){this.step=2;return;}
    if(!u.target?.fighting||(this.step<2&&u.retarget<=0)){u.target=b.pickFlankTarget(u);u.retarget=3;if(this.step===3)this.step=2;}
    const t=u.target;if(!t){u.stop();return;}
    const back=-u.side.dir;
    if(this.step===0){const wx=this.s*Math.min(262,Math.max(205,Math.abs(t.x)+80)),wz=t.z*.55+u.z*.45;u.goTo(wx,t.z-back*20,false);if(Math.abs(u.x-wx)<26||Math.abs(u.z-wz)<8&&Math.abs(u.x)>195)this.step=1;}
    else if(this.step===1){const wx=clamp(t.x+this.s*85,-265,265),wz=t.z-back*(-34);u.goTo(wx,wz,false);if(Math.hypot(u.x-wx,u.z-wz)<24)this.step=2;}
    else u.attack(t,true);
  }
}
class Reserve extends Hold{
  get id(){return 'reserve';} get label(){return '예비 대기';} get bracing(){return false;}
  update(u,b){
    if(this.fightBack(u))return;
    if(!u.target?.fighting){
      const weak=b.allies(u).filter(a=>a!==u&&a.contacts.length&&(a.morale<52||a.contacts.length>1)).sort((p,q)=>p.morale-q.morale)[0];
      u.target=weak?.contacts[0]||(b.time>75?b.pickTarget(u):null);
      if(u.target&&weak)b.bus.emit('log',{side:u.side,text:`${u.name}, ${J(weak.name,'을','를')} 구하러 나섭니다!`});
    }
    u.target?u.attack(u.target,u.distTo(u.target)<80):super.update(u,b);
  }
}
class Shoot extends Tactic{
  get id(){return 'shoot';} get label(){return '원거리 사격';}
  update(u,b){
    if(this.fightBack(u))return;
    const e=b.pickShot(u);u.target=e;
    if(!e){u.stop();return;}
    const near=b.nearestEnemy(u);
    if(near&&u.distTo(near)<42&&Math.abs(u.z)<195){u.goTo(u.x,u.z-u.side.dir*30,true);return;}
    const foots=b.allies(u).filter(a=>a.foot&&a.duty!=='reserve'),front=foots.filter(a=>Math.abs(a.x-u.x)<60),line=(front.length?front:foots).map(a=>a.z*u.side.dir);
    const ahead=line.length&&u.z*u.side.dir>Math.min(...line)-36;   // 보병보다 앞에 서지 않는다
    if(u.distTo(e)>u.type.range*.9&&!ahead)u.goTo(e.x,e.z,false);else{u.stop();u.want=u.angleTo(e);}
  }
}
class Advance extends Tactic{
  get id(){return 'advance';} get label(){return '전진';}
  begin(u){this.x=u.x;this.z=clamp(u.z+u.side.dir*75,FIELD.zMin,FIELD.zMax);}
  update(u,b){if(this.fightBack(u))return;if(Math.abs(u.z-this.z)<5){b.report(u,'지정한 곳에 도착했습니다.');u.command(new Standby());return;}u.goTo(this.x,this.z,false);}
}
class Move extends Tactic{
  constructor(x,z){super();this.x=clamp(x,-FIELD.x,FIELD.x);this.z=clamp(z,FIELD.zMin,FIELD.zMax);}
  get id(){return 'move';} get label(){return '이동';} begin(u){this.breakOff(u);}
  update(u,b){if(!this.slipping(u)&&this.fightBack(u))return;if(Math.hypot(u.x-this.x,u.z-this.z)<6){b.report(u,'지정한 곳에 도착했습니다.');u.command(new Standby());return;}u.goTo(this.x,this.z,false);}
}
class Sweep extends Tactic{ // 적을 피해 옆으로 크게 돌아 수레로 간다
  constructor(s){super();this.path=[[s*255,-50],[s*150,-215],[0,RAIDGOAL.z]];}
  get id(){return 'move';} get label(){return '돌아서 수레로';}
  update(u,b){if(this.fightBack(u))return;const p=this.path[0];if(Math.hypot(u.x-p[0],u.z-p[1])<14){if(this.path.length>1)this.path.shift();else{u.stop();return;}}u.goTo(this.path[0][0],this.path[0][1],true);}
}
class Hunt extends Tactic{
  constructor(t){super();this.t=t;}
  get id(){return 'hunt';} get label(){return `${this.t.name} 공격`;}
  begin(u){this.away=u.contacts.length>0&&!u.contacts.includes(this.t);}
  update(u,b){if(!this.t.fighting){b.report(u,`${J(this.t.name,'을','를')} 물리쳤습니다. 다음 명령을 기다립니다.`);u.command(new Standby());return;}u.target=this.t;if(u.contacts.includes(this.t))this.away=false;else this.slipping(u);
    if(u.type.range&&u.distTo(this.t)<u.type.range&&!u.contacts.length){u.stop();u.want=u.angleTo(this.t);return;}
    u.attack(this.t,u.distTo(this.t)<110);}
}
class Retreat extends Tactic{
  get id(){return 'retreat';} get label(){return '후퇴';} get leaving(){return true;}
  begin(u){u.target=null;this.z=clamp(u.z-u.side.dir*95,FIELD.zMin,FIELD.zMax);this.x=u.x;}
  update(u,b){if(Math.abs(u.z-this.z)<6){b.report(u,'물러나 대열을 가다듬습니다.');u.command(new Hold());return;}u.goTo(this.x,this.z,true);}
}
export const TacticFactory={wait:()=>new Standby(),breach:()=>new Breach(),
  assault:()=>new Assault(),charge:()=>new Assault(true),hold:()=>new Hold(),flank:()=>new Flank(),flankL:()=>new Flank(-1),flankR:()=>new Flank(1),
  reserve:()=>new Reserve(),shoot:()=>new Shoot(),advance:()=>new Advance(),move:(x,z)=>new Move(x,z),hunt:t=>new Hunt(t),retreat:()=>new Retreat(),
};

/* ───── 군대(한쪽 편) ───── */
export class Side{
  constructor(i,name,mental,power=1){this.i=i;this.name=name;this.mental=mental;this.power=power;this.dir=i?1:-1;this.face=i?0:Math.PI;this.buff=null;this.cool={};}
  get atk(){return MENTALITY[this.mental].atk*(this.buff?.atk||1)*this.power;}
  get def(){return MENTALITY[this.mental].def*(this.buff?.def||1);}
  get pace(){return MENTALITY[this.mental].run;}
  setMental(m){this.mental=m;}
  shout(id,b){if(id==='allin'&&!this.i)b.orderAll();const s=SHOUTS[id];if((this.cool[id]||0)>b.time)return false;this.cool[id]=b.time+s.cd;if(s.time)this.buff={...s,until:b.time+s.time};
    b.units.forEach(u=>u.side===this&&u.cheer(s.morale));b.bus.emit('shout',{side:this,shout:s});return true;}
  tick(t){if(this.buff&&t>this.buff.until)this.buff=null;}
}

/* ───── 부장(장수) ───── */
class Officer{
  #hp;constructor(g){this.g=g;this.max=60+g.might*.9;this.#hp=this.max;this.x=0;this.z=0;this.h=0;this.speed=0;this.phase=0;this.swing=1;this.cd=1;}
  get hp(){return this.#hp;} get alive(){return this.#hp>0;}
  takeDamage(n){if(!this.alive)return false;this.#hp-=n;return this.#hp<=0;}
  // 맞붙은 부대에서 장수와 가장 가까운 적(0.25초마다 다시 찾는다)
  #nearFoe(u,dt){this.look=(this.look||0)-dt;if(this.look<=0){this.look=.25;let m=18**2;this.foe=null;for(const o of u.contacts)for(let i=0;i<o.n;i++){const q=(o.px[i]-this.x)**2+(o.pz[i]-this.z)**2;if(q<m){m=q;this.foe={o,i};}}}
    const t=this.foe;return t&&!t.o.gone&&t.i<t.o.n?{x:t.o.px[t.i],z:t.o.pz[t.i]}:null;}
  update(u,dt,b){
    const f=(u.contacts.length?-2:u.depth/2+4);
    let tx=u.x+Math.sin(u.h)*f,tz=u.z+Math.cos(u.h)*f;const foe=u.contacts.length&&!u.ship?this.#nearFoe(u,dt):null;
    if(foe){const a=Math.atan2(this.x-foe.x,this.z-foe.z);tx=foe.x+Math.sin(a)*3;tz=foe.z+Math.cos(a)*3;}
    if(b.mission&&!this.duel){const w=waypoint(this,{x:tx,z:tz},b.def.id,b.mission);tx=w.x;tz=w.z;}
    const d=Math.hypot(tx-this.x,tz-this.z);let v=Math.min(d*1.6,u.type.run*1.4);
    if(this.duel){const h=this.duel,dd=Math.hypot(h.x-this.x,h.z-this.z);this.h=Math.atan2(h.x-this.x,h.z-this.z);v=dd>4.6?Math.min(12,dd*2):0;this.x+=Math.sin(this.h)*v*dt;this.z+=Math.cos(this.h)*v*dt;}
    else{if(d>.3){this.x+=(tx-this.x)/d*v*dt;this.z+=(tz-this.z)/d*v*dt;}this.h+=angDiff(foe?Math.atan2(foe.x-this.x,foe.z-this.z):v>2?Math.atan2(tx-this.x,tz-this.z):u.h,this.h)*Math.min(1,dt*5);
      if(foe&&Math.hypot(foe.x-this.x,foe.z-this.z)<4.6&&Math.abs(angDiff(Math.atan2(foe.x-this.x,foe.z-this.z),this.h))<.6&&this.swing>=1&&Math.random()<dt*2){this.swing=0;this.mv=Math.random()<STRIKE.slash?1:0;}}
    this.speed=v;this.phase+=v*dt*Math.PI*2/(GAIT.horse(v)*1.2);if(this.swing<1)this.swing=Math.min(1,this.swing+dt*2.2);this.cd-=dt;
  }
}

/* 병종 표시: 부대마다 foot·horse·bow 가운데 하나가 참이다 */
const ARMS={foot:{foot:true},horse:{horse:true},bow:{bow:true}};
/* ───── 부대 ───── */
export class Unit{
  #morale;#stamina=100;
  constructor(def,general,side,x,z,density=1){
    const base=TYPES[def.type];
    const t=def.size?{...base,size:def.size,files:Math.ceil(Math.sqrt(def.size*2))}:def.k?{...base,size:Math.round(base.size*def.k),files:Math.round(base.files*Math.sqrt(def.k))}:base;
    this.scale=def.size?1:def.heads||MEN_PER_FIGURE;this.look=lookOf(def.type,def.look||def.name);this.elite=def.atk||1;this.corp=def.corp||'';
    Object.assign(this,ARMS[def.type],{id:def.id||def.name,name:def.name,kind:def.type,type:t,general,side,x,z,h:side.face,want:side.face});
    this.ratio=1/density;this.files=Math.round(t.files*Math.sqrt(density));this.sp=t.sp/Math.sqrt(density)*(density<1?.92:1);
    this.n=this.start=Math.round(t.size*density);
    this.duty=def.duty;this.kills=0;this.contacts=[];this.target=null;this.routed=false;this.gone=false;this.rallied=0;this.retarget=0;
    this.goal={x,z,run:false,h:null};this.moving=false;this.shock=0;this.reload=Math.random()*2;this.acc=0;this.speedNow=0;this.pause=0;
    this.#morale=68+general.lead*.32;
    const n=this.n;this.px=new Float32Array(n);this.pz=new Float32Array(n);this.rot=new Float32Array(n);this.seed=new Float32Array(n);this.ph=new Float32Array(n);this.amp=new Float32Array(n);this.att=new Float32Array(n);this.mv=new Uint8Array(n);this.face=new Int8Array(n);this.ins=new Int8Array(n);this.strag=0;this.foeU=new Array(n).fill(null);this.foeI=new Int16Array(n);this.sx=new Float32Array(n);this.sz=new Float32Array(n);this.lanes=[this.px,this.pz,this.rot,this.seed,this.ph,this.amp,this.att,this.face,this.mv,this.ins];this.beat=0;
    for(let i=0;i<n;i++){this.seed[i]=Math.random();const p=this.slot(i);this.px[i]=p[0];this.pz[i]=p[1];this.rot[i]=this.h;this.att[i]=1;}
    this.officer=new Officer(general);this.officer.x=x+Math.sin(this.h)*(this.depth/2+4);this.officer.z=z+Math.cos(this.h)*(this.depth/2+4);this.officer.h=this.h;
    this.delegate();
  }
  // 기병이 창을 앞으로 겨누고 달려드는 순간
  get charging(){return this.horse&&!this.routed&&(this.contacts.length>0||!!this.target&&this.speedNow>this.type.walk*1.1&&this.gap(this.target)<STRIKE.charge);}
  get spear(){return this.look==='spearman';}
  get morale(){return this.#morale;} get stamina(){return this.#stamina;}
  get men(){return Math.round(this.n*this.ratio*this.scale);} get startMen(){return Math.round(this.start*this.ratio*this.scale);}
  get ranks(){return Math.ceil(this.n/this.files);} get depth(){return this.ranks*this.sp;} get width(){return Math.min(this.n,this.files)*this.sp;}
  get fighting(){return !this.routed&&!this.gone;}
  get status(){if(this.ship&&this.fighting&&this.contacts.length&&!this.tactic.leaving)return this.boardTime>=ACTION.boardDelay?'승선 백병전':'갈고리 연결';return this.gone?'전멸':this.routed?'패주':this.tactic.leaving?(this.contacts.length?'빠져나오는 중':this.tactic.label+' 중'):this.contacts.length?(this.flanked?'포위당함':'교전 중'):this.tactic.label;}
  slot(i){const r=i/this.files|0,f=i%this.files,lx=(f-(this.files-1)/2)*this.sp,lz=((this.ranks-1)/2-r)*this.sp,s=Math.sin(this.h),c=Math.cos(this.h);return[this.x-c*lx+s*lz,this.z+s*lx+c*lz];}
  // 명령
  command(t){if(this.wall&&t.id!=='wall')t=new WallGuard();this.plan=null;this.target=null;this.tactic=t;this.manual=true;this.retarget=0;t.begin(this);}
  delegate(){this.tactic=this.wall?new WallGuard():TacticFactory[this.duty]();this.manual=false;this.target=null;this.tactic.begin(this);}
  setDuty(d){this.duty=d;this.delegate();}
  place(x,z){const dx=x-this.x,dz=z-this.z;this.x=x;this.z=z;for(let i=0;i<this.n;i++){this.px[i]+=dx;this.pz[i]+=dz;}this.officer.x+=dx;this.officer.z+=dz;this.delegate();}
  // 이동 요청(전술이 부른다)
  stop(){this.moving=false;} angleTo(o){return Math.atan2(o.x-this.x,o.z-this.z);} distTo(o){return Math.hypot(o.x-this.x,o.z-this.z);}
  goTo(x,z,run,h=null){this.moving=true;this.goal.x=x;this.goal.z=z;this.goal.run=run;this.goal.h=h;}
  attack(t,run){this.target=t;this.goTo(t.x,t.z,run);}
  gap(o){if(this.ship&&o.ship)return this.distTo(o)-ACTION.shipGap;const d=this.distTo(o)||.01,dx=(o.x-this.x)/d,dz=(o.z-this.z)/d;const r=u=>{const s=Math.sin(u.h),c=Math.cos(u.h);return Math.abs(dx*s+dz*c)*u.depth/2+Math.abs(-dx*c+dz*s)*u.width/2;};
    // 나란한 두 직사각형이 비껴 설 때도 실제로 닿았는지 확인
    const s=Math.sin(this.h),c=Math.cos(this.h),ex=o.x-this.x,ez=o.z-this.z,al=Math.abs(angDiff(this.h,o.h)),cc=Math.abs(Math.cos(al)),ss=Math.abs(Math.sin(al));
    const gz=Math.abs(ex*s+ez*c)-this.depth/2-(o.depth*cc+o.width*ss)/2,gx=Math.abs(-ex*c+ez*s)-this.width/2-(o.width*cc+o.depth*ss)/2;
    return Math.max(d-r(this)-r(o),gz,gx);}
  cheer(n){if(this.fighting)this.#morale=clamp(this.#morale+n,0,100);}
  shake(n){this.#morale=Math.max(0,this.#morale-n);}
  tire(n){this.#stamina=clamp(this.#stamina-n,0,100);}

  update(dt,b){
    if(this.gone)return;
    this.retarget-=dt;
    if(this.routed)this.#flee(dt,b);
    else{this.tactic.update(this,b);
      if(this.ship){
        const t=this.contacts.includes(this.target)?this.target:this.contacts[0];
        if(!t||t!==this.boardTarget||this.tactic.leaving)this.boardTime=0;
        this.boardTarget=t;
        if(t&&!this.tactic.leaving){
          this.boardTime+=dt;
          if(this.boardTime>=ACTION.boardDelay&&this.boardTime-dt<ACTION.boardDelay)b.bus.emit('log',{side:this.side,text:this.name+' 승선대가 '+t.name+' 갑판으로 넘어갑니다!'});
        }
      }
      this.#move(dt,b);this.#fight(dt,b);this.#mind(dt,b);}
    this.officer.alive&&this.officer.update(this,dt,b);
  }
  #move(dt,b){
    let v=0;const g=b.mission?{...this.goal,...waypoint(this,this.goal,b.def.id,b.mission)}:this.goal,leave=this.tactic.leaving,lock=this.contacts.length&&!leave;this.pause-=dt;
    if(this.moving){
      const d=Math.hypot(g.x-this.x,g.z-this.z);
      let dir=d>1.5?Math.atan2(g.x-this.x,g.z-this.z):(g.h??this.h);
      let go=d>1.5;
      if(!leave&&this.pause>0&&!this.contacts.length)go=false;                       // 상대가 빠져나간 직후 대열 정비
      else if(!leave&&this.target&&this.contacts.includes(this.target)){go=this.gap(this.target)>-this.type.melt*(this.shock>0?1.3:.7);v=go?this.type.walk*.6:0;}
      else if(lock)go=false;
      else v=((g.run||leave)&&this.#stamina>8?this.type.run:this.type.walk)*this.side.pace*(this.#stamina<25?.8:1);
      if(this.ship){v*=1.1;if(lock){v=0;go=false;}}
      if(b.terrain.inForest(this.x,this.z)&&this.horse)v*=.62;
      let df=angDiff(dir,this.h);
      if(Math.abs(df)>2&&!lock&&!this.ship){this.#aboutFace();df=angDiff(dir,this.h);}
      const turn=this.type.turn*(lock?.45:1.6);
      this.h+=clamp(df,-turn*dt,turn*dt);
      if(go){v=Math.min(v,d/dt)*Math.max(leave?.6:.25,Math.cos(df));this.x+=Math.sin(dir)*v*dt;this.z+=Math.cos(dir)*v*dt;}else v=0;
      this.tire(v>this.type.walk*1.15?1.5*dt:.08*dt);
    }else{const df=angDiff(this.want,this.h);this.h+=clamp(df,-this.type.turn*dt,this.type.turn*dt);if(!this.contacts.length)this.tire(-1.2*dt);}
    this.speedNow=v;this.x=clamp(this.x,-FIELD.x,FIELD.x);this.z=clamp(this.z,FIELD.zMin,FIELD.zMax);
    if(!this.moving&&!this.contacts.length&&this.tactic.id!=='shoot'&&this.tactic.id!=='hunt')this.want=this.h;
  }
  #aboutFace(){this.h=angDiff(this.h+Math.PI,0);for(const a of this.lanes)a.subarray(0,this.n).reverse();}
  sideOf(o){const a=Math.abs(angDiff(this.angleTo(o),this.h));return a>C.rearAngle?2:a>C.sideAngle?1:0;}   // 0 앞 1 옆 2 뒤
  meleePower(t,b){ // 종류별 상성
    let p=this.type.atk*this.elite;
    if(this.ship&&b.hero.active&&b.hero.unit===this)p*=FRONT.lead;
    if(this.ship)return p*(this.boardTime>=ACTION.boardDelay?ACTION.boardingPower:.07);
    if(this.spear&&t.horse)p*=EDGE.spearVsHorse;
    if(this.horse){if(t.spear&&!t.sideOf(this))p*=EDGE.horseVsSpear;if(t.bow)p*=C.horseVsBow;if(t.tactic.bracing&&t.foot&&!t.sideOf(this))p*=C.braceVsHorse;if(b.terrain.inForest(t.x,t.z))p*=C.forestHorse;}
    return p;
  }
  #fight(dt,b){
    this.shock-=dt;
    this.flanked=this.contacts.some(c=>this.sideOf(c)>0);
    const t=this.contacts.includes(this.target)?this.target:this.contacts[0];
    if(t){
      const pos=t.tactic.leaving?Math.min(1,t.sideOf(this)):t.sideOf(this),mult=[1,C.side,C.rear][pos];
      const high=clamp(1+(b.terrain.height(this.x,this.z)-b.terrain.height(t.x,t.z))*C.highGround,.85,1.2);
      const pow=this.meleePower(t,b)*(this.officer.alive?.75+this.general.might/300:.75)*(.55+this.#morale/220)*(.7+this.#stamina/330)*(b.drill?.65+.35*this.n/this.start:Math.min(1,this.n/(this.files*4)))*this.side.atk*high;
      const def=t.type.def*(.75+t.general.lead/320)*t.side.def*(t.tactic.bracing?1.18:1)*(b.terrain.inForest(t.x,t.z)?C.forestDef:1);
      this.#strike(t,C.killRate*(b.drill?K.loss:this.type.size<100?.32:1)*pow*mult*(this.shock>0?this.type.charge:1)/def*dt/this.ratio,b);
      this.tire(.55*dt);t.shake((pos?C.sideDrain*pos:0)*dt);
    }else if(this.type.range&&this.target?.fighting&&!this.moving){
      this.reload-=dt;
      if(this.reload<=0&&this.distTo(this.target)<this.type.range){this.reload=C.volleyEvery*(.9+Math.random()*.2);
        const n=C.volleyKills*(this.type.size<100?.32:1)*(.7+this.general.wit/250)*Math.min(1,this.n/this.start*1.2)*this.side.atk*this.elite/this.target.side.def*(b.terrain.inForest(this.target.x,this.target.z)?.6:1)*(this.target.tactic.bracing&&this.target.foot?.7:1);
        b.shoot(this,this.target,n/this.ratio);}
    }
  }
  #strike(t,n,b){this.acc+=n;while(this.acc>=1&&t.n>0){this.acc--;t.lose(this,b);}}
  // 피해는 반드시 이 메서드로만 받는다
  lose(from,b,index=-1){
    if(this.n<=0)return;
    let k=index;
    if(k<0){let best=1e9;for(let q=0;q<7;q++){const i=Math.random()*this.n|0,d=(this.px[i]-from.x)**2+(this.pz[i]-from.z)**2;if(d<best){best=d;k=i;}}}
    if(!this.ship)b.corpse(this,k);
    const l=--this.n;for(const a of this.lanes)a[k]=a[l];
    if(from.kills!=null)from.kills++;
    this.shake(C.moralePerLoss/this.start);
    if(this.n<=this.start*.07)this.#vanish(b);
  }
  #vanish(b){if(this.gone)return;const was=this.routed;this.gone=true;this.contacts=[];b.bus.emit('gone',this);if(!was)b.panic(this);}
  #mind(dt,b){
    if(this.contacts.length)this.shake(C.fightDrain*dt);else if(b.nearHero(this))this.cheer(dt*1.5);else this.cheer(C.rest*dt*(this.n/this.start));
    if(b.nearHero(this)&&this.contacts.length)this.cheer(dt*.6);
    if(this.#morale<C.routAt)this.#rout(b);
  }
  #rout(b){this.routed=true;this.contacts=[];this.target=null;this.fleeTime=0;b.bus.emit('rout',this);b.panic(this);}
  #flee(dt,b){
    this.fleeTime+=dt;this.contacts=[];const v=this.type.run*.8;this.h+=angDiff(this.side.face+Math.PI,this.h)*Math.min(1,dt*2);
    this.z-=this.side.dir*v*dt;this.speedNow=v;
    if(Math.abs(this.z)>330){this.gone=true;b.bus.emit('gone',this);return;}
    if(this.fleeTime>7&&!this.rallied&&this.n>this.start*.4&&b.enemies(this).every(e=>this.distTo(e)>85)){
      this.rallied=1;this.routed=false;this.#morale=44;this.h=this.side.face;this.z=clamp(this.z,FIELD.zMin,FIELD.zMax);this.command(this.side.i?new Hold():new Standby());this.manual=false;b.bus.emit('rally',this);}
  }
  // 병사 한 명씩의 움직임(눈에 보이는 부분)
  // 맞붙은 부대에서 이 병사와 가장 가까운 적을 찾는다(여덟 번에 나눠 계산)
  #pickFoe(i){let best=(STRIKE.seek[this.kind]||13)**2,U=null,J=0;const x=this.px[i],z=this.pz[i];
    const gate=this.ins[i];for(const o of this.contacts)for(let j=0;j<o.n;j++){if(o.ins[j]!==gate)continue;const dx=o.px[j]-x,dz=o.pz[j]-z,q=dx*dx+dz*dz;if(q<best){best=q;U=o;J=j;}}this.foeU[i]=U;this.foeI[i]=J;
    const gap=STRIKE.gap[this.kind]||1.15;let sx=0,sz=0;for(let j=0,m=Math.min(this.n,this.files*(STRIKE.ranks+1));j<m;j++){if(j===i)continue;const dx=x-this.px[j],dz=z-this.pz[j],q=dx*dx+dz*dz;if(q<gap*gap){const d=Math.sqrt(q)||.01,f=(gap-d)/d;sx+=dx*f;sz+=dz*f;}}this.sx[i]=(this.sx[i]+clamp(sx,-2.5,2.5))*.6;this.sz[i]=(this.sz[i]+clamp(sz,-2.5,2.5))*.6;}   // 서로 겹치지 않게 벌린다
  // 성벽은 막고 성문 길로만 지나간다. 길 안에 있으면 옆벽에, 밖이면 제 쪽 성벽에 막힌다
  #gate(i,x0,z0,pass){const o=Keep.out,lane=ACTION.gateLane,was=(z0-Keep.z)*o,dz=(this.pz[i]-Keep.z)*o;
    if(Math.abs(was)<16){this.px[i]=clamp(this.px[i],-lane,lane);this.ins[i]=dz<0?1:0;return;}
    if(Math.abs(dz)<16||dz*was<0){if(!pass||Math.abs(this.px[i])>lane)this.pz[i]=Keep.z+o*(was<0?-16:16);}
  }
  updateSoldiers(dt,b){
    if(this.gone)return;
    const s=Math.sin(this.h),c=Math.cos(this.h),half=(this.files-1)/2,hr=(this.ranks-1)/2,T=b.time,melee=this.contacts.length>0,rout=this.routed;
    if(b.drill)this.exchange=clamp(this.exchange+(melee?dt:-dt)*3,0,1);
    const maxV=Math.max(this.speedNow*1.3,this.type.walk*1.15),H=b.hero,foe=H.active&&this.side.i===1&&this.distTo(H)<this.width+30;
    const brawl=melee&&!rout&&!b.drill&&!this.ship&&!this.wall,reach=this.spear?STRIKE.reach.spear:STRIKE.reach[this.kind]||1.5,leash=STRIKE.leash[this.kind]||9;let cx=0,cz=0,cn=0;this.beat=(this.beat+1)%8;const fort=b.def.id==='siege'&&!this.wall&&b.mission,home=this.inside?1:0;if(fort&&!this.sorted){this.sorted=true;this.ins.fill(home);}let strag=0;
    for(let i=0;i<this.n;i++){
      const r=i/this.files|0,sd=this.seed[i];let lx=(i%this.files-half)*this.sp+(sd-.5)*.7,lz=(hr-r)*this.sp+((sd*7)%1-.5)*.7;
      if(rout){lx*=1.5+sd*1.2;lz=lz*3+sd*50-20;}
      else if(melee&&!b.drill&&r<4){const k=Math.floor(T/2.8+sd*9),a=Math.sin(k*12.9+sd*78)*43758.5,q=a-Math.floor(a);lz+=1.2+(q-.4)*2.6;lx+=((q*7)%1-.5)*1.5;}   // 몇 초마다 한 걸음씩 자리를 바꾼다
      let tx=this.x-c*lx+s*lz,tz=this.z+s*lx+c*lz,fight=melee&&r<4;
      if(b.drill&&melee&&!rout){
        const other=this.contacts[0],a=this.angleTo(other);
        const column=(i%this.files-(Math.min(this.n,this.files)-1)/2)*this.sp,front=K.reach*.5+r*this.sp;
        const X=(this.x+other.x)/2-Math.sin(a)*front-Math.cos(a)*column;
        const Z=(this.z+other.z)/2-Math.cos(a)*front+Math.sin(a)*column;
        tx+=(X-tx)*this.exchange;tz+=(Z-tz)*this.exchange;
      }
      let mark=null;
      if(brawl&&r<STRIKE.ranks){   // 가까운 적에게 달려들어 무기가 닿는 거리에 선다
        if(i%8===this.beat)this.#pickFoe(i);const o=this.foeU[i],j=this.foeI[i];fight=false;
        if(o&&!o.gone&&j<o.n&&this.contacts.includes(o)){
          const ex=o.px[j],ez=o.pz[j],a=Math.atan2(this.px[i]-ex,this.pz[i]-ez)+(sd-.5)*.5,R=reach*(.85+sd*.35);let gx=ex+Math.sin(a)*R-tx,gz=ez+Math.cos(a)*R-tz;const l=Math.hypot(gx,gz),k=l>leash?leash/l:1;tx+=gx*k+this.sx[i];tz+=gz*k+this.sz[i];
          mark=Math.atan2(ex-this.px[i],ez-this.pz[i]);fight=Math.hypot(ex-this.px[i],ez-this.pz[i])<reach*STRIKE.near+.5&&Math.abs(angDiff(mark,this.rot[i]))<.6;if(fight){cx+=this.px[i];cz+=this.pz[i];cn++;}}
      }
      if(foe&&!rout){const dx=this.px[i]-H.x,dz=this.pz[i]-H.z,q=dx*dx+dz*dz;if(q<150){const d=Math.sqrt(q)||1,R=2.9+sd*5;tx=H.x+dx/d*R;tz=H.z+dz/d*R;fight=d<4.4;}}
      const cross=fort&&this.ins[i]!==home;if(cross){strag++;const at=(this.ins[i]?-1:1)*Keep.out,lane=(sd-.5)*ACTION.gateLane*1.5,off=(this.pz[i]-Keep.z)*at;mark=null;fight=false;if(Math.abs(this.px[i])>ACTION.gateLane-2&&off>17.5){tx=lane;tz=Keep.z+at*(19+sd*12);}else{tx=lane;tz=Keep.z-at*26;}}
      const dx=tx-this.px[i],dz=tz-this.pz[i],d=Math.hypot(dx,dz),swing=fight&&!rout&&!b.drill&&!this.type.range&&this.att[i]<1,v=d<(mark===null?.12:.35)?0:Math.min(mark!==null?STRIKE.run[this.kind]||4.2:melee&&d<5&&!cross?2.6:maxV*(.92+sd*.16)*(cross?1.8:d>3.5?1.45:1),d*(melee?2:3.5))*(swing?STRIKE.root:1);   // 휘두르는 동안은 발을 멈춘다
      const px0=this.px[i],pz0=this.pz[i];if(d>.02){this.px[i]+=dx/d*v*dt;this.pz[i]+=dz/d*v*dt;}
      let face=this.h;
      if(cross)face=Math.atan2(dx,dz);else if(melee){const c=this.contacts.length>1?this.contacts.reduce((p,o)=>(o.x-this.px[i])**2+(o.z-this.pz[i])**2<(p.x-this.px[i])**2+(p.z-this.pz[i])**2?o:p):this.contacts[0],a=this.angleTo(c);if(b.drill||Math.abs(angDiff(a,this.h))>.9)face=a;}
      else if(rout||(v>1.6&&d>3.5))face=Math.atan2(dx,dz);if(mark!==null)face=mark;if(foe&&fight&&!rout)face=Math.atan2(H.x-this.px[i],H.z-this.pz[i]);
      if(fort)this.#gate(i,px0,pz0,cross||b.mission.open);
      else if(b.mission){const pos={x:this.px[i],z:this.pz[i],inside:this.inside,wall:this.wall};constrain(pos,b.def.id,0,b.mission);this.px[i]=pos.x;this.pz[i]=pos.z;}
      this.rot[i]+=angDiff(face,this.rot[i])*Math.min(1,dt*6);
      this.amp[i]+=((v>GAIT.moving?1:0)-this.amp[i])*Math.min(1,dt*9);this.ph[i]+=v*dt*Math.PI*2/GAIT[this.horse?'horse':'foot'](v);
      if(this.type.range&&this.target&&!melee&&this.reload>0&&this.reload<.615+sd*.12)this.att[i]=Math.max(0,.755*(1-this.reload/.615));else if(this.att[i]<1)this.att[i]=Math.min(1,this.att[i]+dt*1.227);else if(fight&&v<(STRIKE.speed[this.kind]||1.6)&&Math.random()<dt*(b.drill?STRIKE.drill:r<2?STRIKE.front:STRIKE.back)){this.att[i]=0;this.mv[i]=Math.random()<STRIKE.slash?1:0;}
    }
    this.strag=strag;if(!melee)this.clash=null;else if(cn){const c=this.clash??={x:cx/cn,z:cz/cn},k=Math.min(1,dt*1.5);c.x+=(cx/cn-c.x)*k;c.z+=(cz/cn-c.z)*k;}   // 실제로 싸우는 곳(관전 카메라가 본다)
  }
}

/* ───── 총대장(직접 참전) ───── */
export class Hero{
  #hp=100;
  constructor(){Object.assign(this,{x:0,z:HILL+4,h:Math.PI,speed:0,phase:0,swing:1,active:false,kills:0,duels:0,restUntil:0,dash:0,dashCd:0,swingCd:0,hurt:0});}
  get hp(){return this.#hp;}
  enter(u){this.active=true;this.unit=u;this.mode='lead';this.h=u.side.face;this.x=u.x;this.z=Math.min(FIELD.zMax,u.z+42);this.speed=12;}
  leave(){this.active=false;this.rival=null;this.x=0;this.z=HILL+4;this.h=Math.PI;this.speed=0;this.unit=null;}
  order(m){this.mode=m;}
  get status(){if(this.ship&&this.active)return '선단 승선 지휘';return !this.active?'언덕에서 지휘':this.rival?`${J(this.rival.general.name,'과','와')} 대결`:{lead:'부대와 함께',duel:'적장 추격',smash:'적진 돌파'}[this.mode];}
  takeDamage(n,b){if(this.dash>0)n*=.35;this.#hp-=n;this.hurt=.25;if(this.#hp<=0){this.#hp=45;this.restUntil=b.time+45;b.bus.emit('heroDown');}}
  #strike(){if(this.swingCd>0)return;this.swing=0;this.mv=Math.random()<.65?1:0;this.swingCd=.95;this.hit=false;}
  // 지시(mode)에 따라 스스로 말을 몰고 싸운다
  #think(b){
    const foes=b.units.filter(u=>u.side.i===1&&!u.gone),fight=foes.filter(u=>u.fighting),by=(a,f)=>a.map(x=>[f(x),x]).sort((p,q)=>p[0]-q[0])[0]?.[1],D=o=>Math.hypot(o.x-this.x,o.z-this.z);
    if(!this.unit?.fighting)this.unit=by(b.units.filter(u=>u.side.i===0&&u.fighting),D);
    if(!this.unit)return{x:0,y:0};
    const u=this.unit,foe=u.contacts[0]||by(fight,D);let g,stop=3;
    const boss=by(fight.filter(e=>e.officer.alive&&(this.mode==='duel'||D(e.officer)<30)),e=>D(e.officer)-(u.contacts.includes(e)?40:0));
    if(this.mode!=='lead'&&boss){g=boss.officer;stop=4.5;}
    else if(this.mode==='smash'&&foe)g=foe;
    else{const f=u.depth/2+(u.contacts.length?1:7);g={x:u.x+Math.sin(u.h)*f+Math.cos(b.time*.35)*u.width*.22,z:u.z+Math.cos(u.h)*f};if(this.rival&&D(this.rival.officer)<12){g=this.rival.officer;stop=4.5;}}
    // 가장 가까운 적 한 명을 마주 보고, 닿을 때만 휘두른다
    let mark=null,best=81;for(const e of foes){if(e.wall||!!e.inside!==!!this.inside)continue;if(e.officer.alive){const q=D(e.officer)**2;if(q<best){best=q;mark=e.officer;}}if(this.near(e,12))for(let i=0;i<e.n;i++){const q=(e.px[i]-this.x)**2+(e.pz[i]-this.z)**2;if(q<best){best=q;mark={x:e.px[i],z:e.pz[i]};}}}
    if(mark&&this.dash<=0){g={x:mark.x,z:mark.z};stop=3.4;}else if(b.mission)g=waypoint(this,g,b.def.id,b.mission);
    const d=D(g),a=angDiff(Math.atan2(g.x-this.x,g.z-this.z),this.h);this.locked=!!mark;
    if(mark&&best<30&&Math.abs(a)<.6)this.#strike();
    if(this.mode!=='lead'&&d>14&&d<55&&Math.abs(a)<.3&&this.dashCd<=0){this.dash=1.4;this.dashCd=9;}
    return{x:clamp(-a*1.6,-1,1),y:d<stop?0:Math.abs(a)>1.4?.15:Math.min(1,d/14)};
  }
  update(dt,b){
    if(!this.active){this.#hp=Math.min(100,this.#hp+dt*1.5);return;}
    const inp=this.#think(b);if(!this.unit){b.bus.emit('heroBack');return;}
    this.dash-=dt;this.dashCd-=dt;this.swingCd-=dt;this.hurt-=dt;
    this.h-=inp.x*(this.locked?4.5:2.1)*dt;const want=this.dash>0?18:inp.y>0?inp.y*12:inp.y*4;this.speed+=(want-this.speed)*Math.min(1,dt*(this.dash>0?6:2.6));
    this.x=clamp(this.x+Math.sin(this.h)*this.speed*dt,-FIELD.x,FIELD.x);this.z=clamp(this.z+Math.cos(this.h)*this.speed*dt,FIELD.zMin,FIELD.zMax);this.phase+=this.speed*dt*Math.PI*2/(GAIT.horse(Math.abs(this.speed))*1.25);
    if(this.swing<1){this.swing=Math.min(1,this.swing+dt*3);if(!this.hit&&this.swing>.35){this.hit=true;this.#cleave(b,6.5,1.5,3);}}
    if(this.dash>0&&Math.random()<dt*7)this.#cleave(b,4,1.2,2);
    this.#suffer(dt,b);this.#hp=Math.min(100,this.#hp+dt*(b.enemies({side:b.sides[0]}).some(e=>this.near(e,30))?.6:4));
    if(this.active&&this.#hp<22){this.restUntil=b.time+25;b.bus.emit('heroBack');}
  }
  near(u,m){return Math.hypot(u.x-this.x,u.z-this.z)<u.width/2+m;}
  #cleave(b,R,arc,max){
    let got=0;
    for(const u of b.units){ if(!!u.inside!==!!this.inside||u.side.i===0||u.gone||!this.near(u,45))continue;
      for(let i=u.n-1;i>=0&&got<max;i--){const dx=u.px[i]-this.x,dz=u.pz[i]-this.z;if(dx*dx+dz*dz<R*R&&Math.abs(angDiff(Math.atan2(dx,dz),this.h))<arc){u.lose(this,b,i);u.shake(.25);got++;if(u.gone)break;}}
      const o=u.officer;if(max>2&&o.alive&&!u.gone&&Math.hypot(o.x-this.x,o.z-this.z)<R+1.5&&Math.abs(angDiff(Math.atan2(o.x-this.x,o.z-this.z),this.h))<arc+.3){
        got+=3;const dead=o.takeDamage(17+Math.random()*7+(this.dash>0?14:0));b.bus.emit('duelHit',o);if(dead){this.duels++;b.officerDown(u,'총대장');}}
    }
    if(got)b.bus.emit('cleave',got);
  }
  #suffer(dt,b){
    let n=0;this.rival=null;
    for(const u of b.units){if(u.side.i===0||!u.fighting)continue;const o=u.officer;
      const close=!!u.inside===!!this.inside&&o.alive&&Math.hypot(o.x-this.x,o.z-this.z)<26;o.duel=close?this:null;
      if(close){this.rival=u;if(Math.hypot(o.x-this.x,o.z-this.z)<6.5&&o.cd<=0){o.cd=1.5;o.swing=0;this.takeDamage(2+u.general.might*.045,b);b.bus.emit('duelHit',this);}}
      if(this.near(u,8))for(let i=0;i<u.n&&n<8;i++)if((u.px[i]-this.x)**2+(u.pz[i]-this.z)**2<16)n++;}
    if(n)this.takeDamage(n*.17*dt,b);
  }
}

/* ───── 참모: 상황을 보고 조언(FM의 코치 조언) ───── */
export class Advisor{
  constructor(b){this.b=b;this.next=14;this.last='';}
  update(){
    const b=this.b;if(b.time<this.next)return;this.next=b.time+7;
    const mine=b.units.filter(u=>u.side.i===0&&u.fighting),foes=b.units.filter(u=>u.side.i===1&&u.fighting);
    const idle=mine.filter(u=>!u.contacts.length&&!u.manual&&!u.type.range);
    const free=idle.find(u=>u.duty==='reserve')||idle.find(u=>u.horse);
    const tips=[];
    const weak=mine.filter(u=>u.contacts.length&&u.morale<55).sort((a,z)=>a.morale-z.morale)[0];
    if(weak&&free&&free!==weak)tips.push({k:'help'+weak.id,text:`${J(weak.name,'이','가')} 무너지려 합니다. ${J(free.name,'을','를')} 보내 돕게 하시지요.`,act:()=>free.command(TacticFactory.hunt(weak.contacts[0]||b.nearestEnemy(weak)))});
    if(weak&&!free)tips.push({k:'back'+weak.id,text:`${J(weak.name,'은','는')} 더 못 버팁니다. 뒤로 물려 숨을 돌리게 할까요?`,act:()=>weak.command(TacticFactory.retreat())});
    const bow=foes.find(u=>u.bow&&!u.contacts.length),cav=mine.find(u=>u.horse&&!u.contacts.length&&u.stamina>35);
    if(bow&&cav&&b.time>25)tips.push({k:'bow'+bow.id,text:`${J(bow.name,'을','를')} 지키는 부대가 없습니다. ${J(cav.name,'으로','로')} 덮칠 때입니다.`,act:()=>{cav.command(TacticFactory.hunt(bow));}});
    const [m,f]=[b.power(0),b.power(1)];
    if(m>f*1.25&&b.sides[0].mental!=='bold')tips.push({k:'bold',text:'기세가 우리 쪽입니다. 태세를 「공세」로 바꿔 끝을 내시지요.',act:()=>b.sides[0].setMental('bold')});
    if(f>m*1.25&&b.sides[0].mental!=='safe')tips.push({k:'safe',text:'적의 기세가 매섭습니다. 태세를 「신중」으로 낮춰 버티시지요.',act:()=>b.sides[0].setMental('safe')});
    const t=tips.find(x=>x.k!==this.last);if(t){this.last=t.k;this.next=b.time+15;b.bus.emit('advice',t);}
  }
}

/* ───── 전투 전체 ───── */
export class Battle{
  constructor(def,mine,terrain,mental,density=1){
    this.drill=def.id==='spar';if(this.drill)density=1;this.def=def;this.raidTime=0;
    if(def.detachment)mine=mine.filter(m=>def.detachment.includes(m.id));
    this.terrain=terrain;this.bus=new EventBus();this.time=0;this.result=null;this.corpses=[];this.corpseAt=0;this.shots=[];this.log=[];
    this.sides=[new Side(0,def.own?.army||'아군',mental,def.own?.power||1),new Side(1,def.enemy,def.mental,def.power)];
    this.units=[...mine.map(m=>new Unit({...m,size:def.size},m.general,this.sides[0],m.x,m.z,density)),...def.units.map((e,i)=>new Unit({...e,size:def.size,id:'e'+i},e.gen,this.sides[1],e.x,e.z,density))];
    if(this.drill)for(const u of this.units){
      u.type={...u.type,walk:K.walk,run:K.run,melt:.15};u.files=K.files;u.sp=1.65;u.exchange=0;
      u.name=u.side.i?'홍대':'청대';
      for(let i=0;i<u.n;i++)[u.px[i],u.pz[i]]=u.slot(i);
    }
    this.boss=this.units.find(u=>u.side.i&&u.general.name===def.boss);
    this.hero=new Hero();this.advisor=new Advisor(this);if(CAMPAIGN.some(d=>d.id===def.id))this.mission=new Mission(this);
    this.bus.on('log',l=>this.log.push({...l,t:this.time}));
    this.#narrate();
    for(const u of this.units){
      if(!u.side.i)u.command(new Standby());
      if(u.wall)u.command(new WallGuard());
    }
  }
  report(u,text){if(!u.side.i)this.bus.emit('log',{side:u.side,text:`${u.name}, ${text}`});}
  // 전군 작전: 부대마다 역할을 나눠 준다. 따로 명령받은 부대는 작전에서 빠진다
  begin(id){
    const mine=this.units.filter(u=>!u.side.i&&u.fighting);if(id==='wait'){this.orderAll('wait');this.plan=null;return;}
    const foes=this.enemies({side:this.sides[0]}).filter(e=>!e.wall),near=(u,l)=>l.slice().sort((p,q)=>u.distTo(p)-u.distTo(q))[0],mid=foes.filter(e=>e.foot).sort((p,q)=>Math.abs(p.x)-Math.abs(q.x)).slice(0,2),cav=foes.filter(e=>e.horse);
    for(const u of mine){let t;
      if(u.type.range)t=new Shoot();
      else if(id==='counter')t=u.horse?new Standby():new Hold();
      else if(this.def.id==='siege'&&!this.def.hold)t=u.foot?new Breach():new Assault();
      else if(this.def.id==='raid'&&u.horse)t=id==='pincer'?new Sweep(u.x<0?-1:1):new Move(0,RAIDGOAL.z);
      else if(u.horse)t=id==='pincer'?new Flank(u.x<0?-1:1):cav.length?new Hunt(near(u,cav)):new Flank(u.x<0?-1:1);
      else t=id==='center'&&mid.length&&!this.mission?new Hunt(near(u,mid)):new Assault();
      u.command(t);u.plan=id;}
    this.plan=id;this.planAt=this.time;this.bus.emit('log',{side:this.sides[0],text:`총대장의 호령: “${PLANS[id].say}”`});this.units.forEach(u=>!u.side.i&&u.cheer(this.time>(this.planCheer||0)?2:0));this.planCheer=this.time+30;
  }
  #planTick(){ // 버티고 역습: 막아 낸 뒤 때가 되면 스스로 몰아친다
    if(this.plan!=='counter')return;const mine=this.units.filter(u=>u.plan==='counter'&&u.fighting);if(!mine.length){this.plan=null;return;}
    if(mine.some(u=>u.contacts.length))this.held=(this.held||0)+.05;const foes=this.enemies({side:this.sides[0]}),tired=foes.filter(e=>e.contacts.length&&e.morale<58).length;
    if(this.time-this.planAt>75||(this.held>22&&this.power(0)>this.power(1)*.8)||tired>=2){this.held=0;this.plan=null;for(const u of mine)if(!u.type.range)u.command(u.horse?new Flank(u.x<0?-1:1):new Assault(true));this.sides[0].buff={atk:1.22,def:1,until:this.time+20};this.bus.emit('counter');this.bus.emit('log',{side:this.sides[0],text:'지금이다! 전군 역습!',hot:1});}
  }
  // 이 부대가 저 적을 치면 어떤가. 확정이 아니라 판단 근거를 말로 알려 준다
  assess(u,e){
    let s=0;const why=[],add=(v,t)=>{s+=v;why.push([Math.abs(v),v>0,t]);};
    if(e.wall&&!u.type.range)return{v:-1,good:'',bad:'성벽 위라 닿지 않음'};
    if(u.type.range){add(e.contacts.length?.3:.6,'멀리서 쏨');if(this.terrain.inForest(e.x,e.z))add(-.6,'숲이 화살을 막음');if(e.tactic.bracing&&e.foot)add(-.4,'방패를 세움');}
    else{
      if(u.horse&&e.bow)add(1.1,'궁병은 기병에 약함');if(u.horse&&e.spear&&!e.sideOf(u))add(-1,'창병이 막아섬');
      if(u.spear&&e.horse)add(.9,'창은 기병에 강함');if(u.foot&&e.bow)add(.8,'붙으면 궁병이 약함');
      if(u.horse&&this.terrain.inForest(e.x,e.z))add(-.8,'숲에서 기병이 느림');
      const pos=e.sideOf(u);if(pos)add(pos===2?1:.7,pos===2?'등 뒤를 침':'옆구리를 침');
      if(!pos&&e.contacts.length)add(.5,'이미 싸우는 중');if(e.tactic.bracing&&u.horse&&!pos)add(-.5,'방어 태세');
    }
    const r=u.n*u.ratio/(e.n*e.ratio);if(r<.6)add(-.7,'우리 수가 적음');else if(r>1.5)add(.5,'우리 수가 많음');
    if(e.morale<45)add(.6,'적 사기가 낮음');if(u.morale<40)add(-.8,'우리 사기가 낮음');if(u.stamina<25)add(-.5,'우리가 지침');
    why.sort((a,b)=>b[0]-a[0]);return{s,v:s>.45?1:s<-.35?-1:0,good:why.find(w=>w[1])?.[2]||'',bad:why.find(w=>!w[1])?.[2]||''};
  }
  suggest(u){let m=null;for(const e of this.enemies(u)){const a=this.assess(u,e),d=(a.s||-9)-u.distTo(e)/105;if(!m||d>m.d)m={e,a,d};}return m;}
  orderAll(order='attack'){
    for(const u of this.units)if(!u.side.i&&u.fighting){
      if(order==='delegate')u.delegate();
      else u.command(order==='wait'?new Standby():u.type.range?new Shoot():new Assault(true));
    }
    this.bus.emit('log',{side:this.sides[0],text:{attack:'전군 진격! 궁병은 사격 지원!',wait:'전군 정지. 현 위치에서 대기!',delegate:'부장에게 작전을 위임했습니다.'}[order]});
  }
  #narrate(){const say=(side,text,hot)=>this.bus.emit('log',{side,text,hot});
    this.bus.on('rout',u=>say(u.side,u.side.i?`${J(u.name,'이','가')} 등을 돌려 달아납니다!`:`${J(u.name,'이','가')} 무너졌습니다…`,1));
    this.bus.on('rally',u=>say(u.side,`${J(u.name,'이','가')} 다시 깃발 아래 모였습니다.`));
    this.bus.on('clash',({a,t})=>say(a.side,`${a.name}, ${t.sideOf(a)===2?t.name+'의 등 뒤를 덮쳤습니다!':t.sideOf(a)===1?t.name+'의 옆구리를 찔렀습니다!':J(t.name,'과','와')+' 맞부딪쳤습니다!'}`,t.sideOf(a)>0));
    this.bus.on('officer',({u,by})=>say(u.side,`${u.name} 장수 ${u.general.name}, ${by}의 손에 쓰러졌습니다!`,1));
    this.bus.on('shout',({side,shout})=>say(side,side.i?`적진에서 함성: 「${shout.name}」`:`총대장의 호령: “${shout.say}”`));
  }
  enemies(u){return this.units.filter(e=>e.side!==u.side&&e.fighting);} allies(u){return this.units.filter(e=>e.side===u.side&&e.fighting);}
  nearestEnemy(u){let b=null,m=1e9;for(const e of this.units)if(e.side!==u.side&&e.fighting){const d=u.distTo(e);if(d<m){m=d;b=e;}}return b;}
  pickTarget(u){let b=null,m=1e9;for(const e of this.enemies(u)){const busy=this.units.filter(a=>a.side===u.side&&a!==u&&a.target===e&&a.fighting).length;if(e.wall&&!u.type.range)continue;const d=u.distTo(e)+busy*45+Math.abs(e.x-u.x)*.6;if(d<m){m=d;b=e;}}return b;}
  pickFlankTarget(u){let b=null,m=1e9;for(const e of this.enemies(u)){const d=u.distTo(e)*.5+(e.bow?-90:0)+(e.contacts.length?-60:0)+(e.horse?60:0);if(d<m){m=d;b=e;}}return b;}
  pickShot(u){let b=null,m=1e9;for(const e of this.enemies(u)){const d=u.distTo(e)+(e.contacts.length?45:0);if(d<m){m=d;b=e;}}return b;}
  power(i){return this.units.reduce((s,u)=>s+(u.side.i===i&&u.fighting?u.men*(.4+u.morale/165):0),0);}
  men(i){return this.units.reduce((s,u)=>s+(u.side.i===i&&!u.gone?u.men:0),0);}
  startMen(i){return this.units.reduce((s,u)=>s+(u.side.i===i?u.startMen:0),0);}
  nearHero(u){return this.hero.active&&u.side.i===0&&u.distTo(this.hero)<60;}
  panic(u){this.units.forEach(a=>a.side===u.side&&a!==u&&a.fighting&&a.shake(a.distTo(u)<140?C.allyRoutHit*1.6:C.allyRoutHit*.6));}
  officerDown(u,by){u.shake(C.officerHit+(by==='총대장'?12:0));this.panic(u);if(u===this.boss)this.units.forEach(a=>a.side===u.side&&a.shake(16));this.bus.emit('officer',{u,by});}
  corpse(u,i){const c={x:u.px[i],z:u.pz[i],r:u.rot[i]+(this.drill?0:(u.seed[i]-.5)*2),ph:u.ph[i]+u.seed[i]*6,kind:u.kind,unit:u.wall?null:{look:u.look,contacts:[],files:1},side:u.side.i,t:this.time,seed:u.seed[i]};if(this.corpses.length<1800)this.corpses.push(c);else{this.corpses[this.corpseAt]=c;this.corpseAt=(this.corpseAt+1)%1800;}}
  shoot(u,t,n){this.shots.push({u,t,n,at:this.time+C.flight});this.bus.emit('volley',{u,t});}
  heroEnter(u){if(this.drill)return false;if(this.def.id==='fleet'&&u)this.hero.ship=true;if(this.time<this.hero.restUntil||!u?.fighting)return false;this.hero.enter(u);this.bus.emit('log',{side:this.sides[0],text:`총대장이 ${J(u.name,'과','와')} 함께 싸우러 나섭니다!`,hot:1});this.units.forEach(a=>a.side.i===0&&a.cheer(4));return true;}
  heroLeave(){this.hero.leave();this.units.forEach(u=>u.officer.duel=null);}
  step(dt){
    if(this.result)return;this.time+=dt;this.sides.forEach(s=>s.tick(this.time));
    // 접촉 판정
    const old=new Map(this.units.map(u=>[u,u.contacts]));this.units.forEach(u=>u.contacts=[]);
    for(const a of this.units)if(a.side.i===0&&a.fighting)for(const e of this.units)if(e.side.i===1&&e.fighting&&!e.wall&&a.inside===e.inside&&a.gap(e)<1.5){a.contacts.push(e);e.contacts.push(a);
      if(!old.get(a).includes(e)&&!(a.last?.get(e)>this.time-12)){(a.last??=new Map()).set(e,this.time);const f=(e.speedNow>a.speedNow?e:a),t=f===a?e:a;
        for(const w of[a,e])if(w.speedNow>w.type.walk*1.1){w.shock=C.chargeTime;const o=w===a?e:a;if(w.horse&&!(o.tactic.bracing&&!o.sideOf(w)))o.shake(C.chargeShock);}
        this.bus.emit('clash',{a:f,t});}}
    for(const [u,c] of old)if(u.tactic.leaving)for(const e of c)if(!u.contacts.includes(e))e.pause=e.horse?2.5:6;
    this.units.forEach(u=>u.update(dt,this));
    // 같은 편끼리 겹치지 않게 살짝 밀어낸다
    for(let i=0;i<this.units.length;i++)for(let j=i+1;j<this.units.length;j++){const a=this.units[i],e=this.units[j];if(a.side!==e.side||!a.fighting||!e.fighting)continue;const g=a.gap(e);if(g<0){const d=a.distTo(e)||1,k=Math.min(4,-g)*dt*.5,dx=(e.x-a.x)/d,dz=(e.z-a.z)/d;if(!a.contacts.length&&a.tactic.id!=='wait'&&!a.wall){a.x-=dx*k;a.z-=dz*k;}if(!e.contacts.length&&e.tactic.id!=='wait'&&!e.wall){e.x+=dx*k;e.z+=dz*k;}}}
    this.shots=this.shots.filter(s=>{if(s.at>this.time)return true;if(!s.t.gone){let n=s.n;while(n>Math.random()&&n>0){s.t.lose(s.u,this);n--;}}return false;});
    if(this.def.id!=='fleet'){this.units.forEach(u=>u.updateSoldiers(dt,this));this.hero.update(dt,this);}
    else for(const u of this.units){u.px.fill(u.x);u.pz.fill(u.z);}
    this.mission?.step(dt);
    if(this.def.id==='raid')this.raidTime=this.units.some(u=>!u.side.i&&u.fighting&&Math.hypot(u.x,u.z-RAIDGOAL.z)<RAIDGOAL.r)?this.raidTime+dt:0;
    this.#planTick();if(!this.drill)this.advisor.update();this.#enemyMind();this.#judge();
  }
  #enemyMind(){const s=this.sides[1];if((this.mindAt||20)>this.time)return;this.mindAt=this.time+6;const [m,f]=[this.power(0),this.power(1)];
    if(f<m*.8){s.shout('cheer',this)||s.shout('firm',this);}else if(f>m*1.2)s.shout('allin',this);
    if(f<m*.7||this.time>150)this.units.forEach(u=>u.side===s&&u.fighting&&u.duty==='hold'&&!u.contacts.length&&u.setDuty('assault'));}
  #judge(){const alive=i=>this.units.reduce((s,u)=>s+(u.side.i===i&&u.fighting?u.men:0),0);
    const a=alive(0)/this.startMen(0),e=alive(1)/this.startMen(1);let w=null,why='';
    if(this.secured){
      if(a&&e)return;
      this.result=this.secured;this.bus.emit('end',this.result);return;
    }
    if(this.drill){
      if(!a||!e||this.time>C.dusk){w=a>=e?0:1;why=w?'청대가 물러났다.':'홍대가 물러났다.';}
    }else if(this.def.id==='raid'){
      if(this.raidTime>=RAIDGOAL.hold){w=0;why='군량 수레를 확보했다.';}
      else if(!a||this.time>=RAIDGOAL.limit){w=1;why='군량 수레를 확보하지 못했다.';}
    }else if(this.def.id==='patrol'){
      if(!this.boss.fighting){w=0;why='척후대의 지휘를 끊었다.';}else if(!a||this.time>C.dusk){w=1;why='적 척후대가 빠져나갔다.';}
    }else if(this.mission){
      const r=this.mission.result(a<C.breakRatio,e<C.breakRatio);
      if(!r)return;
      [w,why]=r;
    }else if(e<C.breakRatio){w=0;why='적군이 무너져 달아났다.';}else if(this.boss&&!this.boss.fighting&&this.def.id==='flood'){w=0;why=`총대장 ${this.def.boss}의 본대가 무너지자 연합군이 흩어졌다.`;}
    else if(a<C.breakRatio){w=1;why='아군의 전열이 무너졌다.';}else if(this.time>C.dusk){w=this.power(0)/this.startMen(0)>=this.power(1)/this.startMen(1)?0:1;why='해가 저물어 양군이 군사를 거두었다.';}
    if(w!=null){this.result={win:w===0,why};this.bus.emit('end',this.result);}}
  pursue(){
    if(!this.result||this.secured)return false;
    if(this.def.id==='siege')for(const u of this.units)if(u.wall){
      u.wall=false;u.officer.wall=false;u.place(u.x,Keep.z-32*Keep.out);
    }
    this.secured=this.result;this.result=null;
    for(const u of this.units)if(u.side.i&&u.fighting&&!u.wall)u.command(new Assault(true));
    return true;
  }
  rating(u){const lost=1-(u.gone?0:u.n)/u.start,k=u.kills/u.start;return clamp(6+k*2.6-lost*1.5+(u.routed||u.gone?-.6:.3),3,10);}
}
