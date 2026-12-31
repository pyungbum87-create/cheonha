// 적장의 말: 전투 중 정해진 순간에 한 번씩 말한다. 얼굴은 story.js의 faceOf가 고른다.
import {TAUNTS} from './data.js';
const $=id=>document.getElementById(id);
const WHEN={
  open:b=>b.time>3,
  duel:b=>b.hero.active&&b.hero.rival===b.boss,
  low:b=>b.boss.fighting&&b.time>15&&(b.boss.morale<48||b.boss.n<b.boss.start*.55)
};
export class Banter{
  constructor(game){this.g=game;this.done=new Set();}
  arm(b){this.b=b;this.done.clear();this.wait=0;}
  tick(dt,b){
    if(b!==this.b)this.arm(b);this.wait-=dt;const t=TAUNTS[b.def.boss];
    if(!t||!b.boss||b.result||this.wait>0||!$('talk').hidden)return;
    for(const k in WHEN)if(t[k]&&!this.done.has(k)&&WHEN[k](b)){this.done.add(k);this.wait=6;this.g.journey.speak({who:b.def.boss,text:t[k]});return;}
  }
}
