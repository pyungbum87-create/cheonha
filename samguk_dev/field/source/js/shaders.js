// 만화 먹선 느낌: 종이색·먹색 두 가지에 빗금을 얹고, 나라 색은 띠와 깃발에만 쓴다.
export const COMMON=`
uniform float uFogK,uSim;uniform float uTime;uniform vec3 uPaper,uInk,uSideA,uSideB;
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return ns(p)*.55+ns(p*2.1)*.28+ns(p*4.3)*.17;}`;
const XF=`
attribute vec3 aS;attribute vec4 aP;attribute vec2 aV;attribute vec4 iA,iB,iC;uniform float uSweep;
vec3 rx(vec3 p,vec2 v,float a){float c=cos(a),s=sin(a);p.y-=v.x;p.z-=v.y;return vec3(p.x,c*p.y-s*p.z+v.x,s*p.y+c*p.z+v.y);}
vec3 anim(vec3 p){
  float ph=iB.x,am=iB.y,at=iB.z,part=aP.x;
  if(aP.w>.5&&abs(aP.w-iC.w)>.4)return vec3(0.);
  float beat=sin(ph),strike=smoothstep(.12,.49,at)*(1.-smoothstep(.55,1.,at));
  float breath=sin(uTime*2.1+iA.x*2.5)*.012*(1.-am);
  if(part==1.||part==2.||part==11.||part==12.){
    float t=ph+((part==2.||part==12.)?3.14159:0.);
    if(part>10.)p=rx(p,vec2(.35,0.),1.03*max(0.,cos(t))*am);
    p=rx(p,aV,(sin(t)*.56-.13)*am);
  }
  else if(part==4.||part==5.||part==9.||part==10.){
    float t=ph+((part==5.||part==10.)?3.14:0.)+(aV.y<0.?1.1:0.);
    if(part>=9.)p=rx(p,vec2(.69,aV.y),-.66*max(0.,cos(t))*am);
    p=rx(p,aV,sin(t)*.54*am);
  }
  else if(part==8.||part==14.){
    if(part==8.)p=rx(p,aV-vec2(.26,-.07),-.18-.29*strike);
    p=rx(p,aV,iC.w==2.?-.55-strike*.42:beat*.28*am-.16*strike);
  }
  else if(part==7.)p=rx(p,aV,sin(ph*2.)*.09*am+sin(uTime*1.3+iA.x)*.03);
  else if(part==3.||part==13.){float t=strike;
    if(part==3.)p=rx(p,aV-vec2(.26,-.07),.24*t-.15*am);

    if(iC.w==2.){p=rx(p,aV,-.73);p.z-=t*.39;}else if(uSweep>.5&&at<1.){float a=mix(1.9,-1.9,smoothstep(.1,.75,at));float c=cos(a),s=sin(a);p.y=mix(p.y,aV.x-.1+(p.z*.12),t*.8);p.xz=vec2(c*p.x+s*p.z,-s*p.x+c*p.z);}
    else{p=rx(p,aV,-t*.55-beat*.29*am+.26*sin(at*6.283));}}
  else if(part==6.){float d=max(0.,aV.x-p.y);p.z-=d*(.12+am*.62)+sin(uTime*5.+d*3.+p.x*2.+iA.x)*.1*d*(.4+am);p.y+=d*am*.3;}
  if(iC.w<1.5&&uSweep<.5&&part!=4.&&part!=5.&&part!=7.&&part!=9.&&part!=10.&&p.y>.68){
    float k=smoothstep(.68,1.3,p.y);
    float a=k*(.105*beat*am+.22*strike);
    p.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xz;
    p.z+=k*(am*.085+strike*.14);p.y+=k*breath;
  }
  p.y+=sin(ph*2.)*.034*am;
  if(iB.w>0.){float k=iB.w;p=rx(p,vec2(0.),-1.5*k);p.y+=.22*k;}
  return p;}
vec3 place(vec3 p){float c=cos(iA.w),s=sin(iA.w);p*=iC.z;return vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z)+iA.xyz;}
vec3 turn(vec3 n){float c=cos(iA.w),s=sin(iA.w);if(iB.w>.5)n=vec3(n.x,n.z,-n.y);return vec3(c*n.x+s*n.z,n.y,-s*n.x+c*n.z);}`;
const FOG=`float fogAt(float d){return smoothstep(260.,1000.,d)*.8*uFogK;}`;
export const soldierV=COMMON+XF+`varying vec3 vN;varying vec2 vT;varying float vL,vD,vS;
void main(){vec3 p=place(anim(position));vN=turn(normal);vT=aP.yz;vL=iC.x;vS=iC.y;vec4 m=viewMatrix*vec4(p,1.);vD=-m.z;gl_Position=projectionMatrix*m;}`;
export const soldierF=COMMON+FOG+`varying vec3 vN;varying vec2 vT;varying float vL,vD,vS;uniform float uHatch;
void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;float l=dot(n,normalize(vec3(-.45,.8,.35)))*.5+.5;
  vec3 side=vS>.5?vec3(.85,.22,.14):vec3(.11,.38,.72);
  vec3 steel=mix(vec3(.095,.12,.17),vec3(.47,.56,.61),vT.x*.85);
  vec3 c=vT.x>1.6?vec3(.51,.28,.15):vT.x>1.4?vec3(.91,.69,.34):vT.x>1.2?vec3(.97,.72,.51):vT.x<.24?vec3(.19,.13,.105):mix(steel,side,.34);
  if(vT.x>.4&&vT.x<1.1)c+=vec3(.19,.18,.14)*pow(l,10.);
  c=mix(c,side,vT.y)*(.55+l*.62)*(.86+.16*vL);
  gl_FragColor=vec4(mix(c,vec3(.75,.85,.88),fogAt(vD)),1.);}`;
export const outlineV=COMMON+XF+`uniform float uW;varying float vD;
void main(){vec3 q=aP.x==6.?vec3(0.):anim(position);vec3 p=place(q)+turn(aS)*uW*iC.z*(dot(q,q)>0.?1.:0.);vec4 m=viewMatrix*vec4(p,1.);vD=-m.z;gl_Position=projectionMatrix*m;}`;
export const outlineF=COMMON+FOG+`varying float vD;void main(){gl_FragColor=vec4(mix(uInk,uPaper,fogAt(vD)),1.);}`;
export const clothV=COMMON+`attribute vec3 aS;attribute vec4 aP;attribute vec2 aV;attribute vec4 iA,iB,iC;varying vec2 vU;varying float vD,vS,vW;
void main(){vec3 p=position;float d=1.-uv.x;float w=sin(uTime*4.5+d*4.5+iA.x*.7)*d;p.x+=w*.55;p.y+=sin(uTime*3.+d*3.+iA.z)*.16*d-d*d*.25;vW=cos(uTime*4.5+d*4.5+iA.x*.7)*d;
 if(iB.w>0.)p=vec3(p.x,.2,p.y);p*=iC.z;float a=2.2+sin(iA.x)*.25;float c=cos(a),s=sin(a);p=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z)+iA.xyz;vU=uv;vS=iC.y;vec4 m=viewMatrix*vec4(p,1.);vD=-m.z;gl_Position=projectionMatrix*m;}`;
export const clothF=COMMON+FOG+`uniform sampler2D uTex;varying vec2 vU;varying float vD,vS,vW;
void main(){float d=1.-vU.x;if(d>.72&&abs(fract(vU.y*3.)-.5)>.5-(d-.72)*1.75)discard;
 vec2 u=vec2(gl_FrontFacing?d/.76:d/.76,vU.y);float k=u.x<1.?texture2D(uTex,vec2((clamp(u.x,0.,1.)+floor(vS+.5))*.5,u.y)).r:0.;
 vec3 b=vS>.5?uSideB:uSideA;vec3 c=mix(b,uPaper,k);float e=max(step(vU.y,.05),step(.95,vU.y));c=mix(c,uInk,e);c*=vW>.35?.78:1.;
 gl_FragColor=vec4(mix(c,uPaper,fogAt(vD)*.7),1.);}`;
export const groundV=`varying vec3 vP,vN;varying float vD;void main(){vP=position;vN=normal;vec4 m=viewMatrix*vec4(position,1.);vD=-m.z;gl_Position=projectionMatrix*m;}`;
export const groundF=COMMON+FOG+`uniform float uSnow;varying vec3 vP,vN;varying float vD;uniform vec3 uWood[4];
uniform sampler2D grass,earth,rock;
vec3 two(sampler2D t,vec2 p,float s){float d=smoothstep(30.,190.,vD);vec3 a=texture2D(t,p*s).rgb,b=texture2D(t,mat2(.8,-.6,.6,.8)*p*s*.31).rgb;return mix(a,b,.28+.5*d);}
void main(){
 vec3 n=normalize(vN);vec2 p=vP.xz;
 float lit=.70+.36*dot(n,normalize(vec3(-.45,.84,.28)));
 float g=fb(p*.026)+.25*ns(p*.16);
 float track=1.-smoothstep(1.,11.,abs(p.x+sin(p.y*.029)*7.)+ns(p*.4)*2.);
 float dry=max(smoothstep(.44,.84,g),track*.87);
 vec3 lawn=two(grass,p,.055)*vec3(1.0,1.0,.97);
 float white=uSnow*smoothstep(.30,.62,fb(p*.05+9.)+.18*ns(p*.5));lawn=mix(lawn,vec3(.84,.85,.83),white);vec3 road=two(earth,p,.07);
 dry*=1.-white*.7;vec3 c=mix(lawn,road,dry)*(.82+ns(p*.046)*.28);
 vec3 w3=pow(abs(n),vec3(4.));w3/=w3.x+w3.y+w3.z;vec3 q=vP*.032;vec3 cliff=texture2D(rock,q.zy).rgb*w3.x+texture2D(rock,q.xy).rgb*w3.z+texture2D(rock,q.xz).rgb*w3.y;vec3 q2=vP*.0085;cliff=mix(cliff,texture2D(rock,q2.xy+q2.zy).rgb,.42)*vec3(1.06,1.02,.95);
 c=mix(c,cliff,smoothstep(.13,.34,1.-n.y+(ns(p*.11)-.5)*.12));
 c=mix(c,vec3(.82,.83,.81),uSnow*.5*smoothstep(.75,.95,n.y)*step(.001,smoothstep(20.,60.,vP.y)));
 for(int i=0;i<4;i++)if(uWood[i].z>0.)c*=.64+.36*smoothstep(uWood[i].z-10.,uWood[i].z+6.,distance(p,uWood[i].xy));
 gl_FragColor=vec4(mix(c*lit,vec3(.79,.79,.73),fogAt(vD)),1.);}`;
export const skyV=`varying vec3 vP;void main(){vP=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`;
export const skyF=COMMON+`varying vec3 vP;uniform float uMood;uniform sampler2D uFar;uniform vec4 uCrop;
// 먼 풍경 그림 한 장을 좌우로 뒤집어 이어 둘러친다(이음매가 없다). 위로 갈수록 종이빛 하늘로 녹인다
void main(){vec3 d=normalize(vP);float a=atan(d.x,-d.z)/6.2832*8.;float u=abs(fract(a*.5+.25)*2.-1.);float v=(d.y+.075)/.44;
 vec3 low=texture2D(uFar,vec2(.5,.045)).rgb,c=texture2D(uFar,vec2(uCrop.x+u*uCrop.z,1.-(uCrop.y+(1.-clamp(v,0.,1.))*uCrop.w))).rgb,up=mix(texture2D(uFar,vec2(.5,.93)).rgb,vec3(.66,.70,.70),smoothstep(.35,1.,d.y)*.6);
 c=mix(low,c,smoothstep(.02,.2,v));gl_FragColor=vec4(mix(c,up,smoothstep(.74,1.,v)),1.);}`;
export const dustV=COMMON+`attribute vec4 iA,iB;varying vec2 vU;varying float vA,vR,vF,vG;
void main(){vU=uv*2.-1.;vA=iB.x;vR=iB.y;vec4 m=viewMatrix*vec4(iA.xyz,1.);vF=smoothstep(4.,16.,-m.z);float a=vR*6.28;vec2 p=position.xy;p=vec2(cos(a)*p.x-sin(a)*p.y,(sin(a)*p.x+cos(a)*p.y)*.72)*iA.w*1.7;m.xy+=p;m.z+=.6;vG=(iA.y-iB.z+.1+p.y*viewMatrix[1][1])/max(.3,iA.w*.3);gl_Position=projectionMatrix*m;}`;
export const dustF=COMMON+`uniform sampler2D uPuff;varying vec2 vU;varying float vA,vR,vF,vG;void main(){float r=length(vU);if(r>1.)discard;vec2 q=vU*1.7+vR*37.;
 float n=texture2D(uPuff,q*.19+vec2(0.,vA*.12)).r*.72+texture2D(uPuff,q*.57+vec2(vA*.1,0.)).r*.28;float body=smoothstep(1.,.15,r)*smoothstep(.18+vA*.28,.72,n+(1.-r)*.35);
 float a=body*smoothstep(0.,.08,vA)*pow(max(0.,1.-vA),1.35)*1.05*vF*smoothstep(0.,1.,vG);if(a<.01)discard;vec3 c=mix(vec3(.60,.50,.36),vec3(.88,.80,.66),clamp(n+vR*.2,0.,1.));gl_FragColor=vec4(c,a);}`;
export const sparkV=COMMON+`attribute vec4 iA,iB;varying vec2 vU;varying float vT;void main(){vT=(uSim-iA.w)/.16;vU=uv*2.-1.;vec4 m=viewMatrix*vec4(iA.xyz,1.);float a=iB.x*6.28;vec2 p=position.xy*(.5+vT*.9);m.xy+=vec2(cos(a)*p.x-sin(a)*p.y,sin(a)*p.x+cos(a)*p.y)*1.5;m.z+=1.2;gl_Position=(vT<0.||vT>1.)?vec4(2.,2.,2.,1.):projectionMatrix*m;}`;
export const sparkF=COMMON+`varying vec2 vU;varying float vT;void main(){float s=max(smoothstep(.09,0.,abs(vU.x))*smoothstep(1.,0.,abs(vU.y)),smoothstep(.07,0.,abs(vU.y))*smoothstep(.8,0.,abs(vU.x)));s+=smoothstep(.3,0.,length(vU));gl_FragColor=vec4(vec3(1.,.82,.45)*s*(1.-vT),1.);}`;
// 화살: 날아갈 때는 흐린 줄기로만 스치고, 내려앉는 순간 또렷해져 땅에 꽂혔다가 곧 사라진다
export const arrowV=COMMON+`attribute vec4 iA,iB;uniform vec2 uStay;varying float vK,vF;void main(){float T=uSim-iA.w,t=min(T/iB.w,1.),land=smoothstep(.93,1.,t);vK=uv.x;vec3 a=iA.xyz,b=iB.xyz;float H=length(b-a)*.17+3.;
 vec3 p=mix(a,b,t);p.y+=4.*H*t*(1.-t);vec3 v=b-a;v.y+=4.*H*(1.-2.*t);v=normalize(v);vec3 s=normalize(cross(v,vec3(0,1,0))),u=cross(s,v);float far=-(viewMatrix*vec4(p,1.)).z;
 float w=max(.011,far*.00036),l=mix(.95,.62,land);p+=v*(position.z*l-land*.2)+(s*position.x+u*position.y)*w;
 vF=mix(mix(.13,.34,smoothstep(50.,190.,far))*smoothstep(0.,.08,t),1.-smoothstep(uStay.x,uStay.x+uStay.y,T-iB.w),land)*smoothstep(7.,15.,far);
 gl_Position=(T<0.||vF<=.01||iA.y<-90.)?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(p,1.);}`;
export const arrowF=COMMON+`varying float vK,vF;void main(){gl_FragColor=vec4(vK>1.5?vec3(.74,.71,.64):vK>.5?vec3(.30,.32,.35):vec3(.30,.21,.13),vF);}`;
export const decalV=COMMON+`attribute float aE;varying float vE;varying vec3 vP;void main(){vE=aE;vP=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`;
export const decalF=COMMON+`varying float vE;varying vec3 vP;uniform vec3 uCol;uniform float uDash,uAlpha;void main(){if(uDash>.5&&fract(vE*.09-uTime*1.4)>.62)discard;gl_FragColor=vec4(uCol,uAlpha);}`;

// 나무·풀·소품: 그림을 카메라 쪽으로 세운다(그림은 8칸 × 2줄)
export const treeV=COMMON+`attribute vec4 iA,iB;uniform vec3 uClear;varying vec2 vU;varying float vD,vL,vH;
void main(){float k=uClear.z>0.?mix(.12,1.,smoothstep(uClear.z*.7,uClear.z,distance(iA.xz,uClear.xy))):1.;vec4 m=viewMatrix*vec4(iA.xyz,1.);float s=iA.w*mix(k,1.,iB.z);
 float up=clamp(viewMatrix[1][1],0.,1.);float sway=sin(uTime*1.1+iA.x*.3+iA.z*.2)*.012*position.y;m.xy+=vec2((position.x-.5+sway)*iB.y*s,(position.y-.02)*s*mix(.8,1.,up));m.z+=position.y*s*.12;
 vU=vec2((position.x*.984+.008+mod(iB.x,8.))*.125,(1.-position.y*.984-.008+floor(iB.x/8.))*.25);vL=iB.w;vH=position.y;vD=-m.z;gl_Position=projectionMatrix*m;}`;
export const treeF=COMMON+FOG+`uniform sampler2D uTex;uniform float uNear;varying vec2 vU;varying float vD,vL,vH;
void main(){vec4 t=texture2D(uTex,vU);float cut=mix(.5,.25,smoothstep(60.,420.,vD));float a=clamp((t.a-cut)/max(fwidth(t.a),.001)+.5,0.,1.);if(uNear>0.)a*=1.-smoothstep(uNear*.6,uNear,vD);if(a<.3)discard;
 vec3 c=t.rgb/max(t.a,.02)*vL*mix(.62,1.,smoothstep(0.,.35,vH));gl_FragColor=vec4(mix(c,vec3(.79,.79,.73),fogAt(vD)),a);}`;
