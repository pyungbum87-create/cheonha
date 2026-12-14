const {chromium}=require('/opt/npm-tools/node_modules/playwright');
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+process.cwd()+'/web/index.html?debug=1&lang=ko');await p.waitForTimeout(500);
await p.evaluate(()=>{const d=__bepaDebug;d.set({story:1,tut:1,tips:{intr:1,lv:1,stuck:1}});d.startGame('endless');const st=d.st;st.g.fill(-1);
 [0,1,2,3,4].forEach((k,c)=>st.g[c]=k);[0,1,2,3,4].forEach((k,r)=>st.g[(r+1)*6+5]=k);st.g[13]=5;st.g[20]=2;st.g[27]=3;st.g[33]=0;st.tray=[5,1,3];st.combo=3;st.intr=null;st.nextIntr=999});
await p.waitForTimeout(400);await p.screenshot({path:'fx_0_before.png'});
await p.evaluate(()=>__bepaDebug.st&&window.__bepaDebug&&(()=>{})());
// 실제 탭으로 5번 칸에 놓기
const s=Math.min(390/750,844/1334),oy=(844-1334*s)/2;await p.mouse.click((45+5*110+55)*s,oy+(270+55)*s);
for(const ms of [60,180,330,520,800,1300]){await p.waitForTimeout(ms-(ms>60?[60,180,330,520,800,1300][[60,180,330,520,800,1300].indexOf(ms)-1]:0));await p.screenshot({path:`fx_${ms}.png`})}
console.log('score',await p.evaluate(()=>__bepaDebug.st.score),'errors',errs);await b.close()})();
