// 전략 화면 코드 모으기 (2026-12-07 정리 2단계): src/game_src.html 의 /*@@JS@@*/ 자리에 src/js/parts.json 순서대로 기능별 파일을 그대로 이어 붙인다.
// 이어 붙인 결과는 쪼개기 전 한 파일과 한 글자도 같다. 도구(sim·regress 등)는 game_src.html 대신 이것을 읽는다.
const fs = require('fs'), path = require('path');
function js(src) { const dir = path.join(src, 'js'); return JSON.parse(fs.readFileSync(path.join(dir, 'parts.json'), 'utf8')).map(f => fs.readFileSync(path.join(dir, f), 'utf8')).join(''); }
function html(src) { const s = fs.readFileSync(path.join(src, 'game_src.html'), 'utf8'); if (!s.includes('/*@@JS@@*/\n')) throw new Error('game_src.html 에 /*@@JS@@*/ 표시가 없음'); return s.replace('/*@@JS@@*/\n', () => js(src)); }
module.exports = { html, js };
