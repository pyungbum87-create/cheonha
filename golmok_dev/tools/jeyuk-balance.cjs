// 여러 조리 습관으로 제육볶음을 만들어 점수가 갈리는지 본다. 실행: node tools/jeyuk-balance.cjs
const fs=require('fs'),path=require('path')
eval(fs.readFileSync(path.join(__dirname,'../source/jeyuk_model.js'),'utf8')+';Object.assign(globalThis,{JEYUK,MeatPrep,JeyukPan,JeyukCritic})')
const memo={gochujang:1,chili:1,soy:1,sugar:.5,garlic:1,ginger:.5,mirim:1,pepper:1}
const prep=(o={})=>new MeatPrep({slices:Array(15).fill(4),sauce:memo,...o})
function cook(p,plan,{q=1,want=0}={}){
 const pan=new JeyukPan(p,q);let t=0
 for(const [n,fn,every] of plan){
  fn(pan);const end=t+n;let k=0
  while(t<end){pan.step(.4);t+=.4;k+=.4;if(every&&k>=every){pan.toss();k=0}}
 }
 return {r:JeyukCritic.inspect(pan,JEYUK.wants[want]),pan,t}
}
const F=n=>p=>p.setFlame(n),A=(...k)=>p=>k.forEach(x=>x==='oil'?p.addOil():x==='water'?p.addWater():p.add(x))
const both=(...f)=>p=>f.forEach(x=>x(p))
const pro=[[40,both(F(3),A('oil'))],[70,A('meat'),18],[45,A('onion'),14],[8,both(F(2),A('sauce'))],[40,A('sauce'),8],[16,A('scallion'),8]]
const plans={
 '정석(달군 웍→고기→양파→양념→대파)':[prep(),pro],
 '정석 2인분':[prep(),pro,{q:2}],
 '전부 한꺼번에 약불':[prep(),[[260,both(F(1),A('oil','meat','onion','sauce','sauce','scallion')),16]]],
 '전부 한꺼번에 강불':[prep(),[[170,both(F(3),A('oil','meat','onion','sauce','sauce','scallion')),12]]],
 '찬 웍에 고기부터':[prep(),[[110,both(F(2),A('oil','meat')),16],[45,A('onion'),14],[50,A('sauce','sauce'),10],[12,A('scallion'),8]]],
 '양념 먼저 강불':[prep(),[[40,both(F(3),A('oil'))],[60,A('sauce','sauce'),16],[110,A('meat','onion'),16],[10,A('scallion'),8]]],
 '재움 30분 중불':[prep({rest:1}),[[35,both(F(2),A('oil'))],[95,A('meat'),12],[60,A('onion'),10],[14,A('scallion'),8]]],
 '재움 30분 강불 방치':[prep({rest:1}),[[35,both(F(3),A('oil'))],[110,A('meat'),40],[60,A('onion'),40],[14,A('scallion'),20]]],
 '덜 익힘':[prep(),[[40,both(F(3),A('oil'))],[25,A('meat'),12],[25,A('onion','sauce','sauce','scallion'),10]]],
 '들쭉날쭉 썰기':[prep({slices:[2,3,2,9,3,2,8,3,2,9,3,4,8,2,3]}),pro],
 '8mm 두툼':[prep({slices:Array(8).fill(8)}),pro],
 '안 젓고 강불':[prep(),pro.map(a=>[a[0],a[1]])],
 '너무 오래':[prep(),[...pro,[200,F(2),10]]],
 '소금물(간장 2)':[prep({sauce:{...memo,soy:2}}),pro],
 '무양념':[prep({sauce:{}}),pro],
}
if(require.main===module){
 for(const [n,[p,plan,o]] of Object.entries(plans)){
  const {r,pan,t}=cook(p,plan,o),k=r.taste
  console.log(String(r.score).padStart(3),n,`${(t/8).toFixed(0)}초`,r.problems.slice(0,4).map(x=>x.text+x.pen).join(' '),`| T${pan.look.T.toFixed(0)} 익${k.done.toFixed(2)} 물${k.water.toFixed(0)} 짠${k.salt.toFixed(2)} 단${k.sweet.toFixed(1)} 매${k.heat.toFixed(2)} 구${k.char.toFixed(2)} 탄${k.burn.toFixed(2)} 냄${k.gamey.toFixed(2)} 파${k.onion.toFixed(2)}`)
 }
 console.log('손님 8명에게 같은 정석:',JEYUK.wants.map((_,i)=>cook(prep(),pro,{want:i}).r.score).join(' '))
}
module.exports={cook,prep,pro,F,A,both,memo}
