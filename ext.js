/* 천하등용 확장 관리자 (2026-12-14)
   v39 이후 기능 모듈은 본체 함수를 직접 덮어쓰지 않고 여기 등록한다(확장 지점 한 곳).
   EXT.around('이름', function(next, ...인자){ ... next.apply(this, 인자) ... })
   EXT.list() 로 어떤 모듈이 어느 함수에 붙었는지 볼 수 있다. */
(function(){'use strict';
class HookHost{
  constructor(){this.reg=[];}
  around(name,fn,owner){const prev=window[name];
    if(typeof prev!=='function'){console.warn('[EXT] 없는 함수',name);return false;}
    const layer=function(){const self=this,next=function(){return prev.apply(self,arguments);};
      return fn.apply(self,[next].concat(Array.prototype.slice.call(arguments)));};
    window[name]=layer;this.reg.push({name,owner:owner||(document.currentScript&&document.currentScript.src.split('/').pop())||'?'});return true;}
  list(){return this.reg.map(r=>r.owner+' → '+r.name);}
}
/* 적 행동: 적 체력은 여기서만 바꾼다(모듈이 e.hp를 직접 고치지 않게) */
class MobActions{
  heal(e,amt){MobActions.applyHeal.call(e,amt);}
  static applyHeal(amt){if(this.hp>0)this.hp=Math.min(this.max,this.hp+amt);}
}
window.EXT=new HookHost();window.MOB=new MobActions();
})();
