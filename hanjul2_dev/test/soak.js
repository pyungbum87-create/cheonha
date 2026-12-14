// 전 레벨 자동 주행: 실제 화면을 그리면서 튜토리얼(실제 터치) → 레벨 4~N 봇 플레이 → 이어하기 복구 확인
const {chromium}=require('/opt/npm-tools/node_modules/playwright');
(async()=>{const MAX=+(process.argv[2]||40);const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});const errs=[];
const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true});p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
const url='file://'+process.cwd()+'/web/index.html?debug=1&lang=ko';await p.goto(url);await p.waitForTimeout(1200);
const D=(f,a)=>p.evaluate(f,a),s=Math.min(390/750,844/1334),oy=(844-1334*s)/2,tap=(x,y)=>p.mouse.click(x*s,oy+y*s),cell=i=>[60+(i%6)*105+52,250+Math.floor(i/6)*105+52];
const ok=(name,c)=>console.log((c?'PASS ':'FAIL ')+name);
await D(()=>{__bepaDebug.set({story:1});__bepaDebug.startStage(1)});await p.waitForTimeout(300);
// L1
await D(()=>__bepaDebug.clearDlg());await tap(...cell(17));await p.waitForTimeout(200);ok('L1 손가락 칸 → 첫 줄 터짐',await D(()=>__bepaDebug.tut()===2&&__bepaDebug.st.goals[0].have===1));
const finish=async()=>{for(let k=0;k<200;k++){const r=await D(()=>{const d=__bepaDebug;d.clearDlg();if(d.overlay==='win')return'win';if(d.overlay==='out'||d.overlay==='revive'||d.overlay==='fail')return d.overlay;if(!d.st.over)d.bot(1);return''});if(r)return r;await p.waitForTimeout(k%4?15:60)}return'timeout'};
ok('L1 클리어',await finish()==='win');
// L2
await D(()=>__bepaDebug.startStage(2));await p.waitForTimeout(200);await D(()=>__bepaDebug.clearDlg());await tap(...cell(8));await p.waitForTimeout(200);
ok('L2 상자 채우기 → 터짐',await D(()=>__bepaDebug.st.goals[0].have===1&&__bepaDebug.save().tips.t2===1));ok('L2 클리어',await finish()==='win');
// L3
await D(()=>__bepaDebug.startStage(3));await p.waitForTimeout(200);await D(()=>__bepaDebug.clearDlg());ok('L3 돌리기 안내 시작',await D(()=>__bepaDebug.tut()===31));
await tap(160,1045);await p.waitForTimeout(150);ok('L3 눌러서 돌림',await D(()=>__bepaDebug.tut()===1&&__bepaDebug.st.tray[0].cells[1].r===1));
await tap(...cell(16));await p.waitForTimeout(200);ok('L3 세로로 놓아 줄 완성',await D(()=>__bepaDebug.st.goals[0].have===1));ok('L3 클리어',await finish()==='win');
// 이어하기
await D(()=>{__bepaDebug.startStage(10);__bepaDebug.clearDlg();__bepaDebug.bot(5)});await p.waitForTimeout(200);const before=await D(()=>JSON.stringify(__bepaDebug.st.g)+__bepaDebug.st.moves);
await p.goto(url);await p.waitForTimeout(1200);await p.mouse.click(195,500);await p.waitForTimeout(300);
ok('앱을 껐다 켜도 하던 판 이어짐',await D(b=>__bepaDebug.scene==='play'&&__bepaDebug.paused&&JSON.stringify(__bepaDebug.st.g)+__bepaDebug.st.moves===b,before));
await D(()=>__bepaDebug.pause(false));
// 레벨 4~MAX
const res={win:0,fail:0,other:0};let detail=[];
for(let lv=4;lv<=MAX;lv++){await D(l=>{__bepaDebug.set({hammer:0,reroll:0});__bepaDebug.startStage(l)},lv);await p.waitForTimeout(80);const r=await finish();
  if(r==='win')res.win++;else if(r==='out'||r==='revive'||r==='fail'){res.fail++;await D(()=>{if(__bepaDebug.overlay!=='fail')__bepaDebug.fail()})}else{res.other++;detail.push(lv+':'+r)}
  await p.waitForTimeout(lv%5?60:1100)}
console.log('레벨 4~'+MAX+':',JSON.stringify(res),detail.join(' '));
// 무한 모드 3판
for(let g=0;g<3;g++){await D(()=>{__bepaDebug.startGame('endless')});for(let k=0;k<400;k++){const r=await D(()=>{const d=__bepaDebug;d.clearDlg();if(d.overlay||d.scene!=='play')return 1;d.bot(1);return 0});if(r)break;if(k%6===0)await p.waitForTimeout(30)}await D(()=>{if(__bepaDebug.scene==='play')__bepaDebug.finish()});await p.waitForTimeout(300)}
ok('무한 모드 3판 끝까지',await D(()=>__bepaDebug.scene==='result'));
for(const sc of ['home','map','shop','reward','settings','guide','privacy','story']){await D(s=>__bepaDebug.go(s),sc);await p.waitForTimeout(150)}
const de=await D(()=>__bepaDebug.trackLog.filter(x=>x==='draw_error').length);console.log('그리기 오류',de,'/ 실행 오류',errs.length,errs.slice(0,5));await b.close()})();
