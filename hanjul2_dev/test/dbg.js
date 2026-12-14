const {chromium}=require('/opt/npm-tools/node_modules/playwright');
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});const p=await b.newPage({viewport:{width:390,height:844}});
p.on('console',m=>console.log('C',m.text()));p.on('pageerror',e=>console.log('E',e.message));
await p.goto('file://'+process.cwd()+'/web/index.html?debug=1');await p.waitForTimeout(500);
console.log(await p.evaluate(()=>{__bepaDebug.finish();return __bepaDebug.scene}));await p.waitForTimeout(200);
console.log(await p.evaluate(()=>{__bepaDebug.go('home');return __bepaDebug.scene}));await p.waitForTimeout(300);
console.log(await p.evaluate(()=>__bepaDebug.scene));await p.screenshot({path:'dbg.png'});console.log(await p.evaluate(()=>{const t0=performance.now();return new Promise(r=>requestAnimationFrame(()=>r(performance.now()-t0)))}));await b.close()})();
