/* [01a_kinds.js] 전투·병종 종류를 이름 붙은 묶음으로 (2026-12-07 정리 3단계). 흩어진 `kind==='siege'` 같은 비교 대신 이 묶음을 쓴다 */
const SIEGE_K = new Set(['siege']), REINF_K = new Set(['reinforce']), SOLO_K = new Set(['raise', 'hduel']); /* 성을 두고 싸움 · 원군 · 장수 혼자(거병·일기토) 판 */
const isSiege = B => !!B && SIEGE_K.has(B.kind);
const TG_RANGED = new Set(['bow']), TG_MOUNTED = new Set(['cav']); /* 전장 지휘(격자) 병종: 활·말 */
/* 한 군대를 이끄는 장수 수(총대장 포함): 전투의 일곱 부대 + 총대장 */
const LEAD_MAX = 8;
/* 전용 전투 그림이 있는 장수 */
const BODY_OWN = 'guanyu zhaoyun sunce yuanshao zhangfei lvbu liubei cao machao huangzhong zhugeliang sunquan zhouyu simayi xiahoudun zhangliao xuchu dianwei ganning taishici dongzhuo jiangwei weiyan luxun lumeng sunfuren zhanghe xuhuang xiahouyuan caoren yanliang wenchou huaxiong pangtong guojia menghuo pangde'.split(' ');
