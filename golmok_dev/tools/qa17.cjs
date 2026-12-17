const assert=require("assert"),fs=require("fs")
const nodes={},ctx=new Proxy({createLinearGradient(){return {addColorStop(){}}},createRadialGradient(){return {addColorStop(){}}}},{get:(a,k)=>a[k]||(()=>{})})
const node=()=>({style:{},innerHTML:'',value:'1',querySelectorAll:()=>[],getContext:()=>ctx,showModal(){this.open=true},close(){this.open=false}})
const document={addEventListener(){},querySelectorAll:()=>[],getElementById:i=>nodes[i]??=node(),querySelector:q=>nodes[q]??=node()},Image=class{naturalWidth=1254},window={addEventListener(){}},localStorage={setItem(k,v){this[k]=v},getItem(k){return this[k]}},scrollTo=()=>{},requestAnimationFrame=()=>1,cancelAnimationFrame=()=>{}
eval(fs.readFileSync('shop-v17.html','utf8').split('<script>')[1].split('</script>')[0]+`
function run(time,h,mix=0){power(h);for(let i=1;i<=time*20;i++){advanceCook(.05);if(mix&&!(i%20))primaryAction()}power(0)}
reset();assert(unlocked(0)&&unlocked(24));assert.deepStrictEqual(forecastMenu(),[24,1,1]);startToast16();assert.equal(guest().id,24)
reset();s.intro=2;featureToast(0);openDay();assert.equal(guest().id,0)
reset();s.intro=2;s.list=[1];suggest();openDay()
for(let i=0;i<3;i++){ask();begin(0);batch();baseSeason();run(9,1,1);plate();serve();assert(s.phase==='review');finishReview()}
assert(s.phase==='end');assert(available().includes(0)&&available().includes(8))
startLetter(0);batch();baseSeason();run(9,1,1);plate();serve();assert.equal(signed(),1);backFromLetter();tomorrow()
assert.equal(s.list.length,3)
for(let day=2;day<=29;day++){s.learn=65;s.level=5;s.g=s.start=50000;morning();s.list=available().sort((a,b)=>demand(b)-demand(a)).slice(0,6);suggest();openDay();assert(s.customers.length>0);assert(s.customers.every(c=>s.list.includes(c.id)));s.phase='end';s.keep=zeros();tomorrow()}
s.phase='buy';draw();view(2);view(0);selectMenu(3);hide()
console.log('PASS first service, letter, new choices, 4 seasons')
for(let i=0;i<menu.length;i++){
 if(i===JEYUK.id)continue
 s.phase='line';s.stock=zeros().map(()=>8);s.customers=[{id:i,f:1,qty:1,taste:0,pref:0,asked:true}]
 begin(methods[i][0]);let o=s.order
 if(onToast()){
  oil();assert.equal(o.oil,0);butterStart();run(1.6,1);assert.equal(o.melt,1);batch();run(3.75,1);assert(canPlate());primaryAction();run(4.05,1)
 }else if(inPot()){
  pourStock();batch();run(1,2);run(o.cookMode==='soup'?5:7.5,1,1);assert(o.boiled)
 }else{batch();for(let j=0;j<15&&flavour().least<.94;j++)run(1,1,1)}
 spices();baseSeason();assert(styles(i).length===3)
 for(let j=0;j<3;j++){
   chooseStyle(j);assert(s.order.spice.some(Boolean));assert(styleName(o.spice,i)===styles(i)[j][0])
   renderPour(performance.now()+210);renderPan(.016,performance.now());assert(Number.isFinite(taste().score))
 }
 for(let k of pantryFor(i)){
  let old=o.spice[k];spice(k,1);renderPour(performance.now()+440);spice(k,-1);assert(Math.abs(o.spice[k]-old)<.01)
 }
 for(let pref=0;pref<5;pref++){
   guest().taste=pref;applySpices(target(guest()));assert.equal(taste().score,0)
 }
 guest().taste=0;baseSeason()
 if(i===24){assert(!pantryFor(i).includes(2));assert(o.spice[14]&&o.spice[15]);spice(14,1);assert(taste().score>0);baseSeason()}
 if(i===8){assert(pantryFor(i).includes(16)&&pantryFor(i).includes(17));assert(!pantryFor(i).includes(14))}
 if(i===1){$('secretName').value='간장 비법';saveMix();useMix();assert(s.order.secret)}
 hide();assert(!canPlate());let f=flavour();assert(f.least>=.55&&Number.isFinite(f.score),menu[i][0]+' '+JSON.stringify(f));plate();serve();assert.equal(s.phase,'review',menu[i][0]);assert(s.stock.every(v=>v>=0))
}
assert.equal(menu.length,25)
console.log('PASS 24 recipes and 72 blends incl. butter, two sides, broth and secret seasoning / '+stockNames.length+' stock / '+seasonNames.length+' seasonings')
assert(new Set(Array.from({length:43},(_,i)=>food(i))).size===43)
assert(new Set(menu.map((_,i)=>dish(i))).size===25)
for(let i=0;i<25;i++){
 s.level=menu[i][3];s.learn=lessons[i];assert(styles(i).length>0)
 for(let n=0;n<5;n++){let a=target({id:i,qty:3,taste:n});a.forEach((v,k)=>assert(!v||pantryFor(i).includes(k)))}
}
console.log('PASS first toast shortcut, 125 guest tastes, ingredient graphics, unlocks and scaling')
clearTimeout(timer)
`)
