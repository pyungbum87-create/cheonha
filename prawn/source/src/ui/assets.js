// 미끼·경품 사진 (번들에 내장)
const bait = import.meta.glob('../tex/icons/bait_*.webp', { eager: true, import: 'default' });
const sp = import.meta.glob('../tex/icons/sp_*.webp', { eager: true, import: 'default' });
const prize = import.meta.glob('../tex/icons/prize_*.webp', { eager: true, import: 'default' });
const pick = (all, pre, id) => all[`../tex/icons/${pre}_${id}.webp`] || null;
export const baitImg = (id) => pick(bait, 'bait', id);
export const prizeImg = (id) => pick(prize, 'prize', id);
export const speciesImg = (id) => pick(sp, 'sp', id);
