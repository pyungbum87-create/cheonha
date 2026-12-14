const {chromium}=require('/opt/npm-tools/node_modules/playwright');
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--autoplay-policy=no-user-gesture-required']});
const errs=[];const out=process.argv[2]||'shots';require('fs').mkdirSync(out,{recursive:true});
for(const lang of ['ko','zh','en']){
 const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true});
 p.on('pageerror',e=>errs.push(lang+' '+e.message));p.on('console',m=>{if(m.type()==='error')errs.push(lang+' '+m.text())});
 if(lang==='zh')await p.addInitScript(()=>{window.__hangul=[];const f=CanvasRenderingContext2D.prototype.fillText;CanvasRenderingContext2D.prototype.fillText=function(s,...a){if(/[가-힣]/.test(s))window.__hangul.push(String(s));return f.call(this,s,...a)}});
 await p.goto('file://'+process.cwd()+'/web/index.html?debug=1&lang='+lang);await p.waitForTimeout(700);
 const D=(js,a)=>p.evaluate(js,a);
 await p.screenshot({path:`${out}/${lang}_0a_story.png`});
 await D(()=>__bepaDebug.story(2));await p.waitForTimeout(200);await p.screenshot({path:`${out}/${lang}_0b_story3.png`});
 await D(()=>{__bepaDebug.set({story:1});__bepaDebug.startGame('endless')});await p.waitForTimeout(400);await p.screenshot({path:`${out}/${lang}_1_dialog.png`});
 await D(()=>__bepaDebug.clearDlg());await p.waitForTimeout(100);await p.screenshot({path:`${out}/${lang}_1_tutorial.png`});
 // 튜토리얼 칸 탭(17번 칸)
 await D(()=>{const d=__bepaDebug;d.st.tray;});
 await D(()=>{__bepaDebug.bot(1)});await p.waitForTimeout(450);await p.screenshot({path:`${out}/${lang}_2b_dialog.png`});await D(()=>__bepaDebug.clearDlg());await p.screenshot({path:`${out}/${lang}_2_firstclear.png`});
 await D(()=>{__bepaDebug.forceIntr();__bepaDebug.bot(1)});await p.waitForTimeout(450);await p.screenshot({path:`${out}/${lang}_3b_crow.png`});await D(()=>__bepaDebug.clearDlg());await p.screenshot({path:`${out}/${lang}_3_intruder.png`});
 await D(()=>{for(let i=0;i<60;i++){__bepaDebug.clearDlg();__bepaDebug.bot(10)}});await p.waitForTimeout(300);await p.screenshot({path:`${out}/${lang}_4_stuck.png`});
 await D(()=>{const d=__bepaDebug;if(d.st.soft){d.save().hammer=0;d.save().reroll=0}});
 await D(()=>{const d=__bepaDebug;if(!d.st.over&&d.scene==='play'){d.ov('revive');d.st.revT=performance.now()/1000}});await p.waitForTimeout(200);await p.screenshot({path:`${out}/${lang}_5_revive.png`});
 await D(()=>__bepaDebug.finish());await p.waitForTimeout(1200);await p.screenshot({path:`${out}/${lang}_6_result.png`});
 await D(()=>__bepaDebug.set({coins:1234,games:5}));for(const s of ['home','shop','reward','settings','guide','privacy']){await D(s=>__bepaDebug.go(s),s);await p.waitForTimeout(250);await p.screenshot({path:`${out}/${lang}_7_${s}.png`})}
 for(let g=1;g<4;g++){await D(()=>{__bepaDebug.go('guide')});await p.evaluate(g=>{},g)}
 await D(()=>{__bepaDebug.go('home');__bepaDebug.boost('endless')});await p.waitForTimeout(200);await p.screenshot({path:`${out}/${lang}_7z_boost.png`});await D(()=>{__bepaDebug.boost(false);__bepaDebug.set({giftAt:0});__bepaDebug.ov2('gift')});await p.waitForTimeout(200);await p.screenshot({path:`${out}/${lang}_7y_gift.png`});await D(()=>{__bepaDebug.ov2(null);__bepaDebug.startGame('daily');__bepaDebug.pause(true)});await p.waitForTimeout(200);await p.screenshot({path:`${out}/${lang}_8_pause.png`});
 // 실제 손가락 드래그 테스트
 await D(()=>{__bepaDebug.pause(false);__bepaDebug.clearDlg()});
 const r=await D(()=>{const d=__bepaDebug,st=d.st;for(let s=0;s<3;s++){const k=st.tray[s];if(k===null)continue;const v=d.Core.validCells(st.g,k);if(v.length)return{s,i:v[0],filled:st.g.filter(x=>x>=0).length}}});
 const sx=390/750, cellX=45+(r.i%6)*110+55, cellY=270+Math.floor(r.i/6)*110+55, trayX=[175,375,575][r.s];
 // 화면 비율 계산(가로 기준 맞춤 + 세로 가운데)
 const s=Math.min(390/750,844/1334), oy=(844-1334*s)/2;
 await p.mouse.move(trayX*s,oy+1032*s);await p.mouse.down();for(let k=1;k<=8;k++)await p.mouse.move((trayX+(cellX-trayX)*k/8)*s,oy+(1032+(cellY+110-1032)*k/8)*s);
 await p.screenshot({path:`${out}/${lang}_9_drag.png`});await p.mouse.up();await p.waitForTimeout(100);
 const after=await D(()=>__bepaDebug.st.g.filter(x=>x>=0).length+__bepaDebug.st.turn*0);const turn=await D(()=>__bepaDebug.st.turn);
 console.log(lang,'drag placed:',turn===1?'OK':'FAIL turn='+turn);
 if(lang==='zh')console.log('hangul drawn in zh:',[...new Set(await D(()=>window.__hangul))].filter(x=>!/한국어/.test(x)));
 await p.close()}
console.log('errors:',errs);await b.close()})();
