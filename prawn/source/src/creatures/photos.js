// 가재·랍스터·게·장어 사진 텍스처 설정. anchors: [모델 x ÷ 몸길이, 사진 x(px)]
import crayUrl from '../tex/crayfish.jpg';
import crayData from '../tex/crayfish.json';
import lobUrl from '../tex/lobster.jpg';
import lobData from '../tex/lobster.json';
const CRAY_ANCHORS = [[-0.95, 155], [-0.35, 640], [0.02, 923], [0.09, 1000]];
export const PHOTO_EXTRA = {
  crayfish: { url: crayUrl, data: crayData, kY: 792, anchors: CRAY_ANCHORS },
  lobster: { url: lobUrl, data: lobData, kY: 792, anchors: [[-0.95, 150], [-0.35, 630], [0.02, 923], [0.09, 1000]] },
};
import crabUrl from '../tex/crab.jpg';
import eelUrl from '../tex/eel.jpg';
PHOTO_EXTRA.crab = { url: crabUrl };
// 장어: 사진 x 850(주둥이) → 22(꼬리), 몸 중심선 y 85/170, 반높이 32px
PHOTO_EXTRA.eel = { url: eelUrl, map: { u0: 850 / 876, u1: 22 / 876, vMid: 0.5, vHalf: 32 / 170 } };
