// 스토어용 스크린샷 1242x2688 (한·중·영)
const {chromium}=require('/opt/npm-tools/node_modules/playwright');
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});const errs=[];
for(const lang of ['ko','zh','en']){const p=await b.newPage({viewport:{width:440,height:956},deviceScaleFactor:3});p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+process.cwd()+'/web/index.html?debug=1&lang='+lang);await p.waitForTimeout(1500);
const D=(f,a)=>p.evaluate(f,a),S=async(n,w)=>{await p.waitForTimeout(w||350);await p.screenshot({path:`store/shot_${lang}_${n}.jpg`,type:'jpeg',quality:90})};
await S('1_splash');
const st={};for(let i=1;i<=22;i++)st[i]=[3,3,2,3,3,1,3,2,3,3][i%10];
await D(s=>{__bepaDebug.set({story:1,tut:1,stage:23,streak:3,stars:s,tips:{t2:1,t3:1,multi:1,glow:1,intr:1,stuck:1,bad:1,dead:1,mark:1,boxpop:1},coins:2480,best:3150,shopLv:2});__bepaDebug.go('home')},st);await S('2_home');
await D(()=>{__bepaDebug.startStage(25);for(let i=0;i<5;i++)__bepaDebug.bot(1)});await S('3_play',1900);
await D(()=>{for(let i=0;i<30&&!__bepaDebug.st.over;i++){const u=__bepaDebug.st.units;__bepaDebug.bot(1);if(__bepaDebug.st.units>u)break}});await S('4_pop',330);
await D(()=>{__bepaDebug.go('map')});await S('5_map',600);
await D(()=>__bepaDebug.lv(23));await S('6_level');
await D(()=>{__bepaDebug.lv(0);__bepaDebug.go('shop')});await S('7_shop');
await p.close()}
console.log('errors',errs);await b.close()})();
