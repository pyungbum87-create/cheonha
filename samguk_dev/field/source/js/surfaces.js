import * as T from 'three';
export function surfaces(){
 const img=document.getElementById('materials');
 return ['#768946','#c0a470','#98653f','#9e9b88'].map((color,i)=>{
  const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
  const ctx=canvas.getContext('2d');ctx.fillStyle=color;ctx.fillRect(0,0,512,512);
  const tex=new T.CanvasTexture(canvas);tex.wrapS=tex.wrapT=T.MirroredRepeatWrapping;tex.anisotropy=4;
  const load=()=>{const w=img.naturalWidth/2,h=img.naturalHeight/2;
    if(w&&h){ctx.drawImage(img,i%2*w+3,(i>>1)*h+3,w-6,h-6,0,0,512,512);tex.needsUpdate=true;}};
  if(img.complete)load();else img.addEventListener('load',load,{once:true});
  return tex;
 });
}
// 새로 그린 재질: 기와·바위·누각 벽·성문·돛·천·바닥돌·널빤지
export const PROPS=['roof','rock','wall','gate','sail','cloth','pave','plank'];
export function props(){
 const img=document.getElementById('props');
 return Object.fromEntries(PROPS.map((k,i)=>{
  const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');g.fillStyle='#887f6c';g.fillRect(0,0,512,512);
  const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;
  const load=()=>{if(img.naturalWidth){g.drawImage(img,i%4*512+1,(i>>2)*512+1,510,510,0,0,512,512);t.needsUpdate=true;}};
  if(img.complete)load();else img.addEventListener('load',load,{once:true});return[k,t];}));
}
export function treeTexture(){
 const img=document.getElementById('treeart'),t=new T.Texture(img);t.premultiplyAlpha=true;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=4;t.flipY=false;
 if(img.complete&&img.naturalWidth)t.needsUpdate=true;else img.addEventListener('load',()=>{t.needsUpdate=true;},{once:true});return t;
}
export function waves(edge=0){
 return new T.ShaderMaterial({transparent:edge>0,uniforms:{time:{value:0},bank:{value:edge}},vertexShader:`
 uniform float time;varying vec3 v;void main(){vec3 p=position;
 p.z+=.085*sin(p.x*.29+p.y*.48+time*1.6)+.054*sin(p.y*.74-p.x*.4-time);
 v=(modelMatrix*vec4(p,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);}`,
 fragmentShader:`uniform float time,bank;varying vec3 v;
 float hash(vec2 a){vec3 p=fract(vec3(a.xyx)*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 void main(){
 vec2 q=v.xz*vec2(.26,.63);float t=time*.56;
 float a=noise(q-vec2(t,.33*t)),b=noise(q*2.4+vec2(t*.46,-t));
 float h=noise(v.xz*.023+time*.036);
 vec3 n=normalize(vec3((a-.5)*.52,1.,(b-.5)*.61));
 vec3 eye=normalize(cameraPosition-v),ray=reflect(-eye,n);
 float edge=pow(1.-max(0.,dot(eye,n)),3.);
 vec3 base=mix(vec3(.15,.21,.20),vec3(.33,.40,.34),h*.72+a*.28);
 vec3 sky=mix(vec3(.27,.31,.28),vec3(.74,.75,.68),smoothstep(-.12,.45,ray.y));
 float spec=pow(max(0.,dot(ray,normalize(vec3(-.4,.54,-1.)))),72.);
 gl_FragColor=vec4(mix(base,sky,.22+edge*.61)+vec3(1.,.94,.75)*spec*.28+.09*smoothstep(1.49,1.84,a+b),1.);
 if(bank>0.){float k=bank-abs(v.z)-noise(v.xz*.22)*3.2-sin(time*.8+v.x*.12)*.5;float foam=smoothstep(2.6,.4,k)*smoothstep(-.6,.5,k)*(.45+.55*noise(v.xz*1.7+time*.3));gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.86,.9,.86),foam*.75);gl_FragColor.a=smoothstep(-.9,1.6,k);}}`});
}
