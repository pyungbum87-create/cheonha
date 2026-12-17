const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const src=fs.readFileSync('play/shop-v17.html','utf8').split('<script>')[1].split('</script>')[0]
const controls=src.slice(src.indexOf('let motionOn='),src.indexOf('function resetMotion()'))
const nodes={},listeners={},window={isSecureContext:true,DeviceMotionEvent:{requestPermission:async()=>'denied'},addEventListener(k,f){listeners[k]=f},removeEventListener(k){delete listeners[k]}}
const context={window,document:{hidden:false,createElement(){return {style:{},remove(){}}},body:{appendChild(){}}},$:id=>nodes[id]??={setPointerCapture(){}},pan:{classList:{remove(){},toggle(){}},getBoundingClientRect:()=>({left:0,top:0,width:500,height:245})},hold:null,training:null,vessel:{},s:{order:{items:[{g:10,state:0}]}},stockNames:{10:'밥'},food:()=>'',hydrate(){},put(){context.puts++},puts:0,oil(){},setTimeout,clearTimeout,performance}
vm.createContext(context)
const run=x=>vm.runInContext(x,context)
run(controls)
;(async()=>{
 await run('toggleTilt()');assert.equal(run('motionOn'),false);assert.match(nodes.tiltNote.textContent,/권한/)
 window.DeviceMotionEvent.requestPermission=async()=>'granted'
 await run('toggleTilt()');assert.equal(typeof listeners.devicemotion,'function')
 run('stopTilt()');assert(!listeners.devicemotion)
 window.isSecureContext=false;await run('toggleTilt()');assert.match(nodes.tiltNote.textContent,/HTTPS/)
 run('dragIngredients()')
 const el=nodes.item0
 for(const [x,y,cancel,count] of [[490,239,false,0],[230,137,true,0],[230,137,false,1]]){
  let e={button:0,pointerId:1,clientX:200,clientY:320}
  el.onpointerdown(e);e.clientX=x;e.clientY=y;el.onpointermove(e)
  if(cancel)el.onpointercancel(e);else el.onpointerup(e)
  assert.equal(context.puts,count);assert.equal(run('dragFood'),null)
 }
 console.log('PASS permission denied/granted, listener removal, insecure fallback, drag, cancel, drop')
})().catch(e=>{console.error(e);process.exitCode=1})
