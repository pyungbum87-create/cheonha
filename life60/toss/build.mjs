// dist/ 만들기: 게임 파일 복사 + bridge.js 묶기 + index.html에 bridge 넣기
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { build } from 'esbuild';
const SRC = '..'; const OUT = 'dist';
rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT);
for (const d of ['js', 'art', 'sound']) cpSync(`${SRC}/${d}`, `${OUT}/${d}`, { recursive: true });
await build({ entryPoints: ['bridge.js'], bundle: true, format: 'esm', target: 'es2020', minify: true, outfile: `${OUT}/ait-bridge.js` });
// 글꼴도 번들에 넣는다(토스 안에서 바깥 CDN에 기대지 않게). Pretendard, SIL OFL 1.1
const FONT = 'node_modules/pretendard/dist/web/variable';
cpSync(`${FONT}/woff2-dynamic-subset`, `${OUT}/fonts/woff2-dynamic-subset`, { recursive: true });
cpSync(`${FONT}/pretendardvariable-dynamic-subset.css`, `${OUT}/fonts/pretendardvariable-dynamic-subset.css`);
let html = readFileSync(`${SRC}/index.html`, 'utf8');
html = html.replace(/<link rel="stylesheet" href="https:\/\/cdn\.jsdelivr\.net[^"]*pretendardvariable-dynamic-subset\.min\.css">/, '<link rel="stylesheet" href="fonts/pretendardvariable-dynamic-subset.css">');
html = html.replace('<script type="module" src="js/main.js', '<script type="module" src="ait-bridge.js"></script>\n<script type="module" src="js/main.js');
html = html.replace(/<!-- onestore-sdk[\s\S]*?<!-- \/onestore-sdk -->\n?/, ''); // 원스토어 SDK는 토스 번들에 넣지 않는다
writeFileSync(`${OUT}/index.html`, html);
console.log('dist ready');
