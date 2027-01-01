// 부대 이름으로 그림을 고른다(능력은 그대로, 겉모습만)
const MOUNTED={horse:'cavalry',bow:'archer'};
export const lookOf=(kind,name='')=>MOUNTED[kind]||(/중앙|예비|후군|창|3군|본대|본진/.test(name)?'spearman':'infantry');
