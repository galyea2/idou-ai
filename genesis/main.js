/* ===== 天地創造 ― 宇宙にダイブする七日間 =====
   聖書：口語訳（1955年、パブリックドメイン）
   星：HYGデータベース v4.1（ヒッパルコス・イェール・グリーゼ、CC BY-SA 4.0）約11万個の本物の位置と明るさ
   地球：NASA Blue Marble ／ 天の川：NASA ／ 月・太陽：Solar System Scope（CC BY 4.0） */
import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';

const $=s=>document.querySelector(s),V3=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),PI=Math.PI,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const MOB=/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)||matchMedia('(pointer:coarse)').matches;
const ss=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const eq=(ra,de)=>{ra*=PI/180;de*=PI/180;return V3(Math.cos(de)*Math.cos(ra),Math.sin(de),-Math.cos(de)*Math.sin(ra))};

/* ---------- 描画のしくみ ---------- */
const canvas=$('#c'),R=new THREE.WebGLRenderer({canvas,antialias:!MOB,powerPreference:'high-performance'});
R.setPixelRatio(Math.min(devicePixelRatio,MOB?1.6:2));R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1;
const sS=new THREE.Scene(),lS=new THREE.Scene();               // sS：星の宇宙（1＝1パーセク）／ lS：地球のまわり（1＝1000km）
const sC=new THREE.PerspectiveCamera(62,1,1e-5,3e5),lC=new THREE.PerspectiveCamera(62,1,.005,30000);
const comp=new EffectComposer(R),p1=new RenderPass(sS,sC),p2=new RenderPass(lS,lC);p2.clear=false;p2.clearDepth=true;
const bloom=new UnrealBloomPass(new THREE.Vector2(innerWidth/2,innerHeight/2),.6,.5,.32);
comp.addPass(p1);comp.addPass(p2);comp.addPass(bloom);comp.addPass(new OutputPass());
function resize(){const w=innerWidth,h=innerHeight;R.setSize(w,h,false);comp.setSize(w,h);bloom.resolution.set(w/2,h/2);
 for(const c of [sC,lC]){c.aspect=w/h;c.fov=w<h?74:58;c.updateProjectionMatrix()}}
addEventListener('resize',resize);resize();
const TL=new THREE.TextureLoader(),tex=(f,srgb=true)=>{const t=TL.load('tex/'+f);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t};
const fade=document.createElement('div');fade.style.cssText='position:fixed;inset:0;background:#000;pointer-events:none;z-index:3;opacity:1';document.body.appendChild(fade);
const flash=document.createElement('div');flash.style.cssText='position:fixed;inset:0;background:#fffaf0;pointer-events:none;z-index:3;opacity:0';document.body.appendChild(flash);

/* ---------- 見わたす（スマホのジャイロ／ドラッグ） ---------- */
const look={yaw:0,pitch:0,g0:null,gq:new THREE.Quaternion(),q:new THREE.Quaternion(),on:false};
{let drag=null;canvas.addEventListener('pointerdown',e=>{drag=[e.clientX,e.clientY]});addEventListener('pointerup',()=>drag=null);
 addEventListener('pointermove',e=>{if(!drag)return;look.yaw+=(e.clientX-drag[0])*.0045;look.pitch=clamp(look.pitch+(e.clientY-drag[1])*.0045,-1.3,1.3);drag=[e.clientX,e.clientY]})}
const qa=new THREE.Quaternion(-Math.sqrt(.5),0,0,Math.sqrt(.5)),eu=new THREE.Euler(),qz=new THREE.Quaternion(),zee=V3(0,0,1);
addEventListener('deviceorientation',e=>{if(e.alpha==null||!look.on)return;const D=PI/180,or=((screen.orientation&&screen.orientation.angle)||window.orientation||0)*D;
 eu.set(e.beta*D,e.alpha*D,-e.gamma*D,'YXZ');const q=new THREE.Quaternion().setFromEuler(eu).multiply(qa).multiply(qz.setFromAxisAngle(zee,-or));
 if(!look.g0)look.g0=q.clone().invert();look.gq.copy(look.g0).multiply(q)});
function lookQ(){const t=new THREE.Quaternion().setFromEuler(new THREE.Euler(look.pitch,look.yaw,0,'YXZ'));t.premultiply(look.gq);look.q.slerp(t,.18);return look.q}

/* ---------- 本物の星（HYG 約11万個）---------- */
const bvRGB=bv=>{bv=clamp(bv,-.4,2);const T=4600*(1/(.92*bv+1.7)+1/(.92*bv+.62))/100;let r=T<=66?255:329.7*Math.pow(T-60,-.1332),g=T<=66?99.47*Math.log(T)-161.12:288.12*Math.pow(T-60,-.0755),b=T>=66?255:T<=19?0:138.52*Math.log(T-10)-305.04;const c=v=>clamp(v,0,255)/255;return[c(r),c(g),c(b)]};
const STAR={u:{uExp:{value:4.6},uRev:{value:-3},uFade:{value:1},uPx:{value:R.getPixelRatio()}},names:[]};
async function loadStars(){const[js,bin]=await Promise.all([fetch('data/stars.json').then(r=>r.json()),fetch('data/stars.bin').then(r=>r.arrayBuffer())]);
 const n=js.n,dv=new DataView(bin),pos=new Float32Array(n*3),aM=new Float32Array(n),aR=new Float32Array(n),aC=new Float32Array(n*3);
 for(let i=0;i<n;i++){const o=i*14,x=dv.getFloat32(o,true),y=dv.getFloat32(o+4,true),z=dv.getFloat32(o+8,true),M=dv.getUint8(o+12)/8-12,ci=dv.getUint8(o+13)/100-.5;
  pos[i*3]=x;pos[i*3+1]=y;pos[i*3+2]=z;aM[i]=M;const d=Math.max(Math.hypot(x,y,z),1e-4);aR[i]=M+5*Math.log10(d)-5;const c=bvRGB(ci);aC.set(c,i*3)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('aM',new THREE.BufferAttribute(aM,1));g.setAttribute('aR',new THREE.BufferAttribute(aR,1));g.setAttribute('aC',new THREE.BufferAttribute(aC,3));
 const m=new THREE.ShaderMaterial({uniforms:STAR.u,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
  vertexShader:`attribute float aM,aR;attribute vec3 aC;uniform float uExp,uRev,uFade,uPx;varying vec3 vC;varying float vB;
   void main(){vec4 mv=modelViewMatrix*vec4(position,1.);float d=max(length(mv.xyz),1e-6);float m=aM+5.*log(d)/2.302585-5.;
    float I=pow(10.,-.4*(m-uExp))*smoothstep(aR-.5,aR+.3,uRev)*uFade*step(.001,length(position));
    vB=clamp((I-30.)/300.,0.,1.);float s=clamp(1.5*pow(I,.3),1.3,30.);gl_PointSize=s*uPx*(1.+vB*2.2);
    vC=aC*min(I,1.)*(I<1.?1.:1.)+aC*clamp(log(max(I,1.))*.35,0.,3.);gl_Position=projectionMatrix*mv;if(I<.004)gl_Position.w=0.;}`,
  fragmentShader:`varying vec3 vC;varying float vB;void main(){vec2 p=gl_PointCoord-.5;float r=length(p)*2.;
   float core=exp(-r*r*(10.+vB*50.)),halo=exp(-r*3.6)*.3;float sp=vB*(exp(-abs(p.y)*90.)*(1.-smoothstep(0.,.5,abs(p.x)))+exp(-abs(p.x)*90.)*(1.-smoothstep(0.,.5,abs(p.y))))*.8;
   gl_FragColor=vec4(vC*(core+halo+sp)*smoothstep(1.,.7,r),1.);}`});
 const p=new THREE.Points(g,m);p.frustumCulled=false;sS.add(p);STAR.pts=p;STAR.pos=pos;STAR.names=js.names}

/* 天の川（NASAの全天写真。太陽系の近くでだけ見える） */
const MW=new THREE.Mesh(new THREE.SphereGeometry(1e5,64,32),new THREE.ShaderMaterial({uniforms:{t:{value:tex(MOB?'mw.jpg':'mw.jpg')},k:{value:0}},side:THREE.BackSide,depthWrite:false,
 vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'uniform sampler2D t;uniform float k;varying vec3 vD;void main(){vec3 d=normalize(vD);float ra=atan(-d.z,d.x);float u=fract(.5+ra/6.2831853);float v=.5+asin(clamp(d.y,-1.,1.))/3.1415927;vec3 c=texture2D(t,vec2(u,v)).rgb;c=pow(c,vec3(1.25))*1.6;gl_FragColor=vec4(c*k,1.);}'}));
MW.renderOrder=-5;MW.frustumCulled=false;MW.onBeforeRender=(r,s,c)=>MW.position.copy(c.position);sS.add(MW);

/* 天の川銀河（外から見た姿：本物の向き・太陽系の位置に合わせた模型） */
const GAL={u:{uA:{value:0},uPx:{value:R.getPixelRatio()}}};
{const gc=eq(266.405,-28.936).normalize(),ngp=eq(192.859,27.128).normalize();const e3=ngp,e1=gc.clone().addScaledVector(e3,-gc.dot(e3)).normalize(),e2=new THREE.Vector3().crossVectors(e3,e1);
 const C=e1.clone().multiplyScalar(8200);GAL.C=C;GAL.e1=e1;GAL.e2=e2;GAL.e3=e3;
 let s=7;const rnd=()=>(s=(s*16807)%2147483647)/2147483647,gauss=()=>{let u=0;for(let i=0;i<4;i++)u+=rnd();return(u-2)/.58};
 const P=(x,y,z)=>C.clone().addScaledVector(e1,-x).addScaledVector(e2,y).addScaledVector(e3,z);
 const armTh=(arm,r)=>arm*PI/2+Math.log(r/1600)/Math.tan(12.5*PI/180);
 function layer(N,gen,mat){const pos=new Float32Array(N*3),col=new Float32Array(N*3),sz=new Float32Array(N);
  for(let i=0;i<N;i++){const[r,th,z,c,size]=gen();const p=P(Math.cos(th)*r,Math.sin(th)*r,z);pos.set([p.x,p.y,p.z],i*3);col.set(c,i*3);sz[i]=size}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('color',new THREE.BufferAttribute(col,3));g.setAttribute('sz',new THREE.BufferAttribute(sz,1));
  const p=new THREE.Points(g,mat);p.frustumCulled=false;sS.add(p);return p}
 const VS=(k,mx)=>`attribute float sz;attribute vec3 color;uniform float uA,uPx;varying vec3 vC;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);vC=color*uA*${k};gl_PointSize=clamp(sz*900./-mv.z,.7,${mx})*uPx;gl_Position=projectionMatrix*mv;if(uA<.002)gl_Position.w=0.;}`;
 const add=(k,mx)=>new THREE.ShaderMaterial({uniforms:GAL.u,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:VS(k,mx),
  fragmentShader:'varying vec3 vC;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vC*exp(-r*r*4.)*smoothstep(1.,.8,r),1.);}'});
 /* 星（細かく、たくさん） */
 const starGen=()=>{const k=rnd();
  if(k<.2){const r=Math.abs(gauss())*800+rnd()*250,th=rnd()*PI*2,bar=.5+.5*Math.cos(2*(th-.45));return[r*(.6+.8*bar),th,gauss()*240*(1-r/2400),[1,.8,.55].map(v=>v*(.7+rnd()*.5)),12]}
  if(k<.8){const arm=(rnd()*4)|0,r=1600+Math.pow(rnd(),.9)*13500,hot=rnd()<.05;return[r,armTh(arm,r)+gauss()*.2*(1+r/16000),gauss()*(110+r*.008),hot?[1,.5,.65]:rnd()<.6?[.66,.78,1]:[1,.94,.84],hot?16:10]}
  const r=Math.pow(rnd(),.6)*15500,th=rnd()*PI*2;return[r,th,gauss()*300,[.9,.85,.78],9]};
 GAL.p=layer(MOB?110000:240000,starGen,add('.16','3.'));
 /* ほのかな光（星の集まりのにじみ） */
 const glowGen=()=>{const k=rnd();
  if(k<.3){const r=Math.abs(gauss())*900,th=rnd()*PI*2,bar=.5+.5*Math.cos(2*(th-.45));return[r*(.6+.8*bar),th,gauss()*200,[1,.8,.55],380]}
  const arm=(rnd()*4)|0,r=1600+Math.pow(rnd(),.9)*13000;return[r,armTh(arm,r)+gauss()*.16,gauss()*120,rnd()<.15?[1,.55,.7]:[.7,.78,1],300]};
 layer(MOB?5000:9000,glowGen,add('.022','220.'));
 /* 暗い塵の帯（腕の内側） */
 const dust=new THREE.ShaderMaterial({uniforms:GAL.u,transparent:true,depthWrite:false,blending:THREE.NormalBlending,vertexShader:VS('1.','220.'),
  fragmentShader:'varying vec3 vC;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(.02,.012,.008),exp(-r*r*3.)*.22*vC.r*smoothstep(1.,.8,r));}'});
 layer(MOB?4000:8000,()=>{const arm=(rnd()*4)|0,r=2200+Math.pow(rnd(),1.1)*11000;return[r,armTh(arm,r)-.13+gauss()*.05,gauss()*40,[1,1,1],170]},dust).renderOrder=2;
}

/* ---------- 地球・月・太陽（1＝1000km）---------- */
const NOISE=`float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
 float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
 float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*vn(p);p*=2.03;a*=.5;}return v;}`;
const EU={uSun:{value:V3(1,0,0)},uLit:{value:0},uAmb:{value:.6},uLand:{value:0},uGreen:{value:0},uT:{value:0},
 tDay:{value:tex(MOB?'earth_day_m.jpg':'earth_day.jpg')},tSpec:{value:tex('earth_spec.jpg',false)},tBump:{value:tex('earth_bump.jpg',false)},tCl:{value:tex(MOB?'earth_clouds_m.jpg':'earth_clouds.jpg',false)},
 uCloud:{value:0},uVapor:{value:1},uAtmo:{value:0}};
const earth=new THREE.Group();lS.add(earth);earth.rotation.z=-23.4*PI/180;
const ER=6.371;
const eMesh=new THREE.Mesh(new THREE.SphereGeometry(ER,MOB?96:160,MOB?64:100),new THREE.ShaderMaterial({uniforms:EU,
 vertexShader:'varying vec2 vUv;varying vec3 vN,vW;void main(){vUv=uv;vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
 fragmentShader:`uniform sampler2D tDay,tSpec,tBump;uniform vec3 uSun;uniform float uLit,uAmb,uLand,uGreen,uT;varying vec2 vUv;varying vec3 vN,vW;${NOISE}
 void main(){vec3 day=texture2D(tDay,vUv).rgb;float water=texture2D(tSpec,vUv).r,h=texture2D(tBump,vUv).r,n=fbm(vUv*vec2(36.,18.));
  float rank=(1.-smoothstep(.35,.65,water))*(.45+h*.55)+n*.12;float land=smoothstep(1.02-uLand*1.02,1.06-uLand*1.02,rank+.04);
  vec3 ocean=mix(vec3(.004,.028,.075),vec3(.01,.06,.13),n);float lum=dot(day,vec3(.3,.59,.11));vec3 rock=mix(vec3(.30,.24,.19),vec3(lum)*vec3(1.08,.93,.78),.55);
  float gr=(1.-abs(vUv.y-.5)*1.5)*.6+n*.4;float gm=smoothstep(1.-uGreen,1.-uGreen+.12,gr);vec3 col=mix(ocean,mix(rock,day,gm),land);
  vec3 N=normalize(vN),Vd=normalize(cameraPosition-vW);float ndl=dot(N,uSun);float lit=mix(uAmb*(.75+.25*dot(N,Vd)),max(ndl,0.)*1.35+.012,uLit);
  float spec=pow(max(dot(N,normalize(uSun+Vd)),0.),70.)*(1.-land)*uLit*.9;
  float rim=pow(1.-max(dot(N,Vd),0.),3.)*.25*(1.-uLit*.5);
  gl_FragColor=vec4(col*lit+spec*vec3(1.,.93,.8)+rim*vec3(.4,.6,1.)*(uAmb+max(ndl,0.)*uLit),1.);}`}));
earth.add(eMesh);
const cMesh=new THREE.Mesh(new THREE.SphereGeometry(ER*1.009,MOB?96:140,MOB?64:90),new THREE.ShaderMaterial({uniforms:EU,transparent:true,depthWrite:false,
 vertexShader:'varying vec2 vUv;varying vec3 vN,vW;void main(){vUv=uv;vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
 fragmentShader:`uniform sampler2D tCl;uniform vec3 uSun;uniform float uLit,uAmb,uCloud,uT;varying vec2 vUv;varying vec3 vN,vW;
 void main(){float c=texture2D(tCl,vUv+vec2(uT*.0015,0.)).r;vec3 N=normalize(vN),Vd=normalize(cameraPosition-vW);float lit=mix(uAmb*(.7+.2*dot(N,Vd)),max(dot(N,uSun),0.)*1.15+.01,uLit);gl_FragColor=vec4(vec3(.95)*lit,c*uCloud*.9);}`}));
earth.add(cMesh);
/* 水蒸気のおおい（第二日のはじめ：上の水と下の水がまだ分かれていない） */
const vMesh=new THREE.Mesh(new THREE.SphereGeometry(ER*1.06,96,64),new THREE.ShaderMaterial({uniforms:EU,transparent:true,depthWrite:false,
 vertexShader:'varying vec3 vN,vW,vP;void main(){vP=position;vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
 fragmentShader:`uniform float uVapor,uT,uAmb;varying vec3 vN,vW,vP;${NOISE}
 void main(){vec3 d=normalize(vP);float n=fbm(vec2(atan(d.z,d.x)*3.+uT*.02,asin(d.y)*6.))*.6+fbm(d.xy*5.+uT*.01)*.4;vec3 Vd=normalize(cameraPosition-vW);float f=pow(1.-max(dot(normalize(vN),Vd),0.),1.2);
  gl_FragColor=vec4(mix(vec3(.42,.45,.5),vec3(.8,.8,.78),n)*(.08+uAmb*.3),uVapor*clamp(.8+n*.4+f*.3,0.,1.));}`}));
earth.add(vMesh);
/* 大気（おおぞら）の青いふち */
const aMesh=new THREE.Mesh(new THREE.SphereGeometry(ER*1.035,96,64),new THREE.ShaderMaterial({uniforms:EU,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.BackSide,
 vertexShader:'varying vec3 vN,vW;void main(){vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
 fragmentShader:`uniform vec3 uSun;uniform float uAtmo,uLit,uAmb;varying vec3 vN,vW;void main(){vec3 Vd=normalize(cameraPosition-vW);float f=pow(1.-abs(dot(normalize(vN),Vd)),5.);float s=mix(uAmb*.9,max(dot(normalize(vN),uSun)+.25,0.)*1.4,uLit);
  gl_FragColor=vec4(vec3(.28,.55,1.)*f*s*uAtmo*1.15,1.);}`}));
earth.add(aMesh);
/* 太陽（見かけの大きさは本物と同じ） */
const SUN={dir:V3(1,.08,-.35).normalize(),d:5000};
const sunU={uOn:{value:0},uT:{value:0},t:{value:tex('sun.jpg')}};
const sunMesh=new THREE.Mesh(new THREE.SphereGeometry(23.3,64,32),new THREE.ShaderMaterial({uniforms:sunU,
 vertexShader:'varying vec2 vUv;varying vec3 vN,vW;void main(){vUv=uv;vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
 fragmentShader:'uniform sampler2D t;uniform float uOn,uT;varying vec2 vUv;varying vec3 vN,vW;void main(){vec3 c=texture2D(t,vUv+vec2(uT*.002,0.)).rgb;float mu=max(dot(normalize(vN),normalize(cameraPosition-vW)),0.);float ld=.4+.6*pow(mu,.5);gl_FragColor=vec4(mix(c*vec3(1.6,1.25,.9),vec3(1.),.5)*ld*uOn*2.2,1.);}'}));
sunMesh.position.copy(SUN.dir).multiplyScalar(SUN.d);lS.add(sunMesh);
const glowTex=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d'),g=x.createRadialGradient(128,128,0,128,128,128);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.08,'rgba(255,240,215,.85)');g.addColorStop(.3,'rgba(255,210,150,.22)');g.addColorStop(1,'rgba(255,190,120,0)');x.fillStyle=g;x.fillRect(0,0,256,256);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t})();
const corona=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({uniforms:{uO:{value:0}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
 vertexShader:'varying vec2 vU;void main(){vU=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'uniform float uO;varying vec2 vU;void main(){float r=length(vU);float a=atan(vU.y,vU.x);float g=1.4*exp(-r*r*700.)+.45*exp(-r*24.)+.1*exp(-r*6.)*(1.+.25*sin(a*7.)*sin(a*3.+1.));g*=smoothstep(1.,.6,r);gl_FragColor=vec4(vec3(1.,.9,.75)*g*uO,1.);}'}));
corona.material.opacity=0;Object.defineProperty(corona.material,'opacity',{get(){return this.uniforms.uO.value},set(v){if(this.uniforms)this.uniforms.uO.value=v}});
corona.onBeforeRender=(r,s,c)=>corona.quaternion.copy(c.quaternion);corona.scale.setScalar(900);corona.position.copy(sunMesh.position);lS.add(corona);
/* 月（地球から38万km） */
const moonU={uSun:EU.uSun,uOn:{value:0},t:{value:tex('moon.jpg')}};
const moon=new THREE.Mesh(new THREE.SphereGeometry(1.737,64,32),new THREE.ShaderMaterial({uniforms:moonU,
 vertexShader:'varying vec2 vUv;varying vec3 vN;void main(){vUv=uv;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'uniform sampler2D t;uniform vec3 uSun;uniform float uOn;varying vec2 vUv;varying vec3 vN;void main(){vec3 c=texture2D(t,vUv).rgb;gl_FragColor=vec4(c*(max(dot(normalize(vN),uSun),0.)*1.5+.01)*uOn,1.);}'}));
lS.add(moon);moon.position.set(-140,40,-355);

/* ---------- はじまりの闇と淵、光 ---------- */
const DEEP={u:{uT:{value:0},uL:{value:V3(0,3,-40)},uLI:{value:0},uLight:{value:0},uDark:{value:1}}};
const deep=new THREE.Group();lS.add(deep);deep.position.set(0,-3000,0);
const water=new THREE.Mesh(new THREE.PlaneGeometry(4000,4000,1,1).rotateX(-PI/2),new THREE.ShaderMaterial({uniforms:DEEP.u,
 vertexShader:'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
 fragmentShader:`uniform float uT,uLI,uLight;uniform vec3 uL;varying vec3 vW;${NOISE}
 void main(){vec2 p=vW.xz;float e=.12;float h0=fbm(p*.06+vec2(uT*.03,uT*.02)),hx=fbm((p+vec2(e,0.))*.06+vec2(uT*.03,uT*.02)),hz=fbm((p+vec2(0.,e))*.06+vec2(uT*.03,uT*.02));
  vec3 N=normalize(vec3((h0-hx)*3.,1.,(h0-hz)*3.));vec3 Vd=normalize(cameraPosition-vW);vec3 Ld=normalize(uL-vW);float dist=length(uL-vW);
  float sp=pow(max(dot(reflect(-Ld,N),Vd),0.),60.)*uLI*1.6/(1.+dist*.03);float fr=pow(1.-max(dot(N,Vd),0.),4.);
  vec3 c=vec3(.004,.007,.012)+sp*vec3(.85,.9,1.)+fr*vec3(.02,.025,.035)*(1.+uLight*1.2)+uLight*vec3(.9,.72,.45)*(.006+fr*.05);float fog=exp(-length(vW.xz-cameraPosition.xz)*.0035);
  gl_FragColor=vec4(mix(uLight*vec3(.9,.72,.45)*.035,c,fog),1.);}`}));
deep.add(water);
/* 水のおもてをおおう 神の霊（ゆっくり動くかすかな光） */
const spirit=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:0,color:new THREE.Color(.5,.62,1)}));spirit.scale.setScalar(7);deep.add(spirit);
const mist=(()=>{const N=1400,p=new Float32Array(N*3);for(let i=0;i<N;i++){p[i*3]=(Math.random()-.5)*600;p[i*3+1]=Math.random()*40;p[i*3+2]=-Math.random()*700+120}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));
 const m=new THREE.PointsMaterial({size:5,map:glowTex,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,color:new THREE.Color(.09,.11,.16)});const pts=new THREE.Points(g,m);deep.add(pts);return pts})();
/* 光あれ：はじまりの光の球、そして光とやみの分かれ */
const burst=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:0}));burst.position.set(0,12,-260);deep.add(burst);
const PRIM={u:{uK:{value:0},uSplit:{value:V3(1,0,0)},uT:{value:0},uDiv:{value:0}}};
const prim=new THREE.Mesh(new THREE.SphereGeometry(9000,64,32),new THREE.ShaderMaterial({uniforms:PRIM.u,side:THREE.BackSide,depthWrite:false,transparent:true,blending:THREE.AdditiveBlending,
 vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform float uK,uT,uDiv;uniform vec3 uSplit;varying vec3 vD;${NOISE}
 void main(){vec3 d=normalize(vD);float n=fbm(vec2(atan(d.z,d.x)*2.+uT*.01,asin(d.y)*3.))*.65+fbm(d.xz*4.-uT*.02)*.35;
  float side=mix(1.,.03+.97*smoothstep(-.12,.3,dot(d,uSplit)),uDiv);vec3 c=mix(vec3(.12,.1,.08),vec3(.95,.8,.55),n*n)*(.2+n*.9);gl_FragColor=vec4(c*uK*side,1.);}`}));
prim.renderOrder=-4;prim.frustumCulled=false;prim.onBeforeRender=(r,s,c)=>prim.position.copy(c.position);lS.add(prim);

/* ---------- ことば ---------- */
let G={};fetch('data/gen1.json').then(r=>r.json()).then(j=>G=j);
const vp=$('#vp'),bp=$('#bigp');let vt=null;
function say(keys,txt){clearTimeout(vt);vp.classList.remove('on');vt=setTimeout(()=>{const ks=[].concat(keys);const body=txt||ks.map(k=>G[k]||'').join('');const a=ks[0],b=ks[ks.length-1];
 const ref='創世記 '+(a===b?a:a+'〜'+(a.split(':')[0]===b.split(':')[0]?b.split(':')[1]:b));vp.innerHTML=body+`<small>${ref}</small>`;vp.classList.add('on')},vp.innerHTML?900:0)}
function hush(){vp.classList.remove('on')}
function big(t){if(!t){bp.classList.remove('on');return}bp.textContent=t;bp.classList.add('on')}

/* ---------- 星の名前（近くを通るとき） ---------- */
const LB=$('#labels');const lbls=[];
function labels(on,list){LB.innerHTML='';lbls.length=0;if(!on)return;for(const[i,n]of list){const s=document.createElement('span');s.textContent=n;LB.appendChild(s);lbls.push([i,s])}}
function drawLabels(){const w=innerWidth,h=innerHeight,v=V3();for(const[i,s]of lbls){if(i==='sun')v.set(0,0,0);else v.set(STAR.pos[i*3],STAR.pos[i*3+1],STAR.pos[i*3+2]);const d=v.distanceTo(sC.position);v.project(sC);
  const ok=v.z<1&&Math.abs(v.x)<1&&Math.abs(v.y)<1&&(i==='sun'||d<lbMax);s.style.display=ok?'':'none';if(ok){s.style.left=((v.x+1)/2*w)+'px';s.style.top=((1-v.y)/2*h)+'px'}}}
let lbMax=80;

/* ---------- 七日間の流れ ---------- */
const rig={sp:V3(),sq:new THREE.Quaternion(),lp:V3(),lq:new THREE.Quaternion()};
const lookAtQ=(from,to,up=V3(0,1,0))=>new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(from,to,up));
function show(o){deep.visible=!!o.deep;earth.visible=!!o.earth;sunMesh.visible=corona.visible=!!o.sun;moon.visible=!!o.moon;prim.visible=!!o.prim}
const SD=SUN.dir;
const BEATS=[
 {day:'',name:'はじめに',dur:44,enter(){show({deep:1,prim:1});PRIM.u.uK.value=0;DEEP.u.uLight.value=0;STAR.u.uFade.value=0;MW.material.uniforms.k.value=0;GAL.u.uA.value=0;mist.material.opacity=0},
  lines:[[3,'1:1',9],[14.5,'1:2',15]],
  up(t,dt){const p=V3(0,-3000+6,40-t*1.4);rig.lp.copy(p);rig.lq.copy(lookAtQ(p,p.clone().add(V3(0,-1.2,-20))));fadeTo(ss(0,6,t)*1,'in');
   spirit.material.opacity=ss(13,20,t)*.3;const a=t*.18;DEEP.u.uL.value.set(Math.sin(a)*60,-3000+5,-120+Math.cos(a*.7)*40-t*1.4);spirit.position.set(Math.sin(a)*60,5,-120+Math.cos(a*.7)*40-t*1.4);DEEP.u.uLI.value=ss(13,20,t);mist.material.opacity=ss(4,14,t)*.22}},
 {day:'第一日',name:'光',dur:50,enter(){show({deep:1,prim:1})},
  lines:[[17,'1:4',8.5],[28,'1:5',14]],
  up(t,dt){const p=V3(0,-3000+6,-22-t*.6);rig.lp.copy(p);rig.lq.copy(lookAtQ(p,p.clone().add(V3(0,.25,-20))));
   if(t<1)big('');if(t>2&&t<9)big('「光あれ」');if(t>=9)big('');
   if(t>=9.2&&t<9.3)say('1:3');
   const b=ss(9,10.2,t)*(1-ss(10.8,15,t));burst.material.opacity=b*.9;burst.scale.setScalar(20+Math.pow(ss(9,13,t),2)*900);flash.style.opacity=(ss(9.6,10.6,t)*(1-ss(10.8,14,t))).toFixed(3);
   DEEP.u.uLight.value=ss(10,14,t);PRIM.u.uK.value=ss(10.5,15,t)*.4;DEEP.u.uLI.value=1-ss(10,14,t);PRIM.u.uDiv.value=ss(20,26,t);const r=-.45+ss(24,44,t)*.8;PRIM.u.uSplit.value.set(Math.cos(r),.15,Math.sin(r)).normalize();spirit.material.opacity=.3*(1-ss(10,13,t));
   fadeTo(1-ss(46,50,t),'')}},
 {day:'第二日',name:'おおぞら',dur:42,enter(){show({earth:1,prim:1});EU.uLit.value=0;EU.uAmb.value=.32;EU.uLand.value=0;EU.uGreen.value=0;EU.uVapor.value=1;EU.uCloud.value=0;EU.uAtmo.value=0;PRIM.u.uDiv.value=0;PRIM.u.uK.value=.05},
  lines:[[3,'1:6',9],[13.5,'1:7',11],[26,'1:8',11]],
  up(t){const ang=-.6+t*.012,dist=ER*(3.6-ss(0,40,t)*.9),p=V3(Math.sin(ang)*dist,ER*.55,Math.cos(ang)*dist);rig.lp.copy(p);rig.lq.copy(lookAtQ(p,V3(0,-ER*.1,0)));
   EU.uVapor.value=1-ss(12,26,t);EU.uCloud.value=ss(14,26,t)*.8;EU.uAtmo.value=ss(16,30,t);PRIM.u.uK.value=.05-ss(20,36,t)*.03;fadeTo(ss(0,3,t)*(1-ss(39,42,t)),'')}},
 {day:'第三日',name:'陸と海、草木',dur:52,enter(){show({earth:1,prim:1});EU.uVapor.value=0;EU.uCloud.value=.45;EU.uAtmo.value=1;EU.uLit.value=0;PRIM.u.uK.value=.06},
  lines:[[3,'1:9',9],[13.5,'1:10',9.5],[24,'1:11',13],[39,'1:13',10]],
  up(t){const ang=.2+t*.03,dist=ER*2.7,p=V3(Math.sin(ang)*dist,ER*.85,Math.cos(ang)*dist);rig.lp.copy(p);rig.lq.copy(lookAtQ(p,V3(0,0,0)));
   EU.uLand.value=ss(5,20,t);EU.uGreen.value=ss(24,38,t);fadeTo(ss(0,3,t)*(1-ss(49,52,t)),'')}},
 {day:'第四日',name:'太陽と月と星',dur:76,enter(){EU.uVapor.value=0;EU.uAtmo.value=1;EU.uLand.value=1;EU.uGreen.value=1;show({earth:1,prim:1,sun:1,moon:1});EU.uLand.value=1;EU.uGreen.value=1;EU.uCloud.value=.55;EU.uLit.value=0;sunU.uOn.value=0;moonU.uOn.value=0;STAR.u.uFade.value=1;STAR.u.uRev.value=-3;sC.position.set(0,0,0);labels(false);MW.material.uniforms.k.value=0},
  lines:[[3,['1:14','1:15'],13],[18,'1:16',13],[33,['1:17','1:18'],12],[64,'1:19',10]],
  up(t){/* 太陽がともる → 月 → 星々（明るい星から順に） → 地球をはなれ、本物の星々の中へ */
   const PT=innerHeight>innerWidth,back=ss(40,52,t),dist=ER*((PT?4.6:2.9)+back*back*300);const base=SD.clone().negate().applyAxisAngle(V3(0,1,0),-1.75).setY(.18).normalize();const p=base.multiplyScalar(dist);
   rig.lp.copy(p);rig.lq.copy(lookAtQ(p,V3(0,0,0).lerp(SD.clone().multiplyScalar(60),ss(6,14,t)*(PT?.07:.5)*(1-back))));
   sunU.uOn.value=ss(6,10,t);corona.material.opacity=ss(7,11,t)*.85;EU.uLit.value=ss(7,11,t);PRIM.u.uK.value=.06*(1-ss(6,12,t));
   moonU.uOn.value=ss(18,23,t);STAR.u.uRev.value=-2+ss(22,36,t)*16;STAR.u.uExp.value=4.6;MW.material.uniforms.k.value=ss(28,38,t)*.9;
   /* 星々の中を飛ぶ：オリオン座の方へ約300パーセク */
   const fly=ss(50,66,t);const dir=eq(84,-2);sC.position.copy(dir).multiplyScalar(Math.pow(fly,2.2)*320);
   const sq=lookAtQ(V3(),dir.clone().add(V3(0,.12,0)));rig.sq.copy(new THREE.Quaternion().slerpQuaternions(rig.lq,sq,ss(44,54,t)));
   if(t>48&&!lbls.length){lbMax=90;labels(true,STAR.names.map(([i,n])=>[i,n]))}
   lOn=1-ss(47,53,t);fadeTo(ss(0,3,t)*(1-ss(72,76,t)),'')}},
 {day:'第五日',name:'海の生き物と鳥',dur:44,enter(){EU.uVapor.value=0;EU.uAtmo.value=1;EU.uLand.value=1;EU.uGreen.value=1;show({earth:1,sun:1,moon:1});labels(false);sC.position.set(0,0,0);STAR.u.uRev.value=14;MW.material.uniforms.k.value=.9;EU.uLit.value=1;sunU.uOn.value=1;moonU.uOn.value=1;corona.material.opacity=.85;lOn=1},
  lines:[[3,'1:20',10],[14,'1:21',13],[28,'1:22',8.5],[37.5,'1:23',6]],
  up(t){const a=.4+t*.004,dist=ER*(1.35-ss(0,40,t)*.28),p=V3(Math.sin(a)*dist,ER*.25,Math.cos(a)*dist);const tg=V3(Math.sin(a+.5)*ER,0,Math.cos(a+.5)*ER);rig.lp.copy(p);rig.lq.copy(lookAtQ(p,tg));rig.sq.copy(rig.lq);fadeTo(ss(0,3,t)*(1-ss(41,44,t)),'')}},
 {day:'第六日',name:'地の獣と人',dur:56,enter(){EU.uVapor.value=0;EU.uAtmo.value=1;EU.uLand.value=1;EU.uGreen.value=1;show({earth:1,sun:1,moon:1})},
  lines:[[3,'1:24',10],[14.5,'1:27',11],[26.5,'1:28',12],[40,'1:31',13]],
  up(t){const a=2.2+t*.004,dist=ER*(1.3-ss(0,50,t)*.2),p=V3(Math.sin(a)*dist,ER*.45,Math.cos(a)*dist);const tg=V3(Math.sin(a+.6)*ER,ER*.2,Math.cos(a+.6)*ER);rig.lp.copy(p);rig.lq.copy(lookAtQ(p,tg));rig.sq.copy(rig.lq);fadeTo(ss(0,3,t)*(1-ss(53,56,t)),'')}},
 {day:'第七日',name:'安息',dur:66,enter(){EU.uVapor.value=0;EU.uAtmo.value=1;EU.uLand.value=1;EU.uGreen.value=1;show({earth:1,sun:1,moon:1});sC.position.set(0,0,0);GAL.u.uA.value=0},
  lines:[[6,'2:1',11],[20,'2:2',12],[35,'2:3',16]],
  up(t){/* 地球 → 太陽系 → 星々 → 天の川銀河の外へ */
   const back=ss(0,14,t),dist=ER*(1.6+back*back*500),p=V3(-1.2,.5,1).normalize().multiplyScalar(dist);rig.lp.copy(p);rig.lq.copy(lookAtQ(p,V3()));lOn=1-ss(12,18,t);
   const out=ss(14,52,t),R0=Math.pow(out,2.6)*46000,dir=GAL.e3.clone().multiplyScalar(.82).addScaledVector(GAL.e1,-.35).addScaledVector(GAL.e2,.3).normalize();
   sC.position.copy(dir).multiplyScalar(R0);const tgt=V3().lerp(GAL.C,ss(18,46,t));const q=lookAtQ(sC.position,tgt.clone().add(V3(0,0,0)),GAL.e1);
   rig.sq.copy(new THREE.Quaternion().slerpQuaternions(rig.lq,q,ss(10,20,t)));
   GAL.u.uA.value=ss(24,40,t);MW.material.uniforms.k.value=.9*(1-ss(16,26,t));STAR.u.uFade.value=1-ss(36,48,t)*.7;
   if(t>22&&!lbls.length){lbMax=1e9;labels(true,[['sun','太陽系']])}
   fadeTo(ss(0,3,t),'');if(t>58)$('#end').classList.add('on')}}
];
let lOn=1;const ldir=V3();
function fadeTo(v){fade.style.opacity=(1-clamp(v,0,1)).toFixed(3)}

/* ---------- 音楽（日ごとの曲を、場面に合わせて切りかえる）
   Ben Burnes「BB_2HTC Samples Vol 4」のパッド音（CC0）を重ねて作曲 ---------- */
let AC=null,sndOn=true,master=null,cur=null;const BUF={};
function audioStart(){try{AC=new (window.AudioContext||window.webkitAudioContext)();master=AC.createGain();master.gain.value=sndOn?.9:0;master.connect(AC.destination);load(0);load(1)}catch(e){}}
function load(i){if(!AC||BUF[i]||i>7)return BUF[i];return BUF[i]=fetch(`audio/d${i}.mp3`).then(r=>r.arrayBuffer()).then(b=>new Promise((ok,ng)=>AC.decodeAudioData(b,ok,ng))).catch(()=>null)}
async function cue(i){if(!AC)return;const my=i;const buf=await load(i);load(i+1);if(!buf||bi!==my)return;const s=AC.createBufferSource(),g=AC.createGain(),t=AC.currentTime;s.buffer=buf;
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(1,t+1.2);s.connect(g).connect(master);const off=Math.min(bt,buf.duration-1);s.start(t,Math.max(0,off));
 if(cur){const o=cur;o.g.gain.cancelScheduledValues(t);o.g.gain.setValueAtTime(o.g.gain.value,t);o.g.gain.linearRampToValueAtTime(0,t+2.5);o.s.stop(t+2.6)}cur={s,g}}
$('#bSnd').onclick=()=>{sndOn=!sndOn;$('#sw').style.opacity=sndOn?1:.15;if(master)master.gain.setTargetAtTime(sndOn?.9:0,AC.currentTime,.3)};

/* ---------- すすめかた ---------- */
let bi=-1,bt=0,run=false;const dots=$('#dots');const DAYS=['はじめに','第一日','第二日','第三日','第四日','第五日','第六日','第七日'];DAYS.forEach(()=>dots.appendChild(document.createElement('i')));
const fired=new Set();
function go(i){hush();big('');bi=i;bt=0;fired.clear();labels(false);const b=BEATS[i];b.enter();cue(i);$('#day').textContent=b.day?b.day+'　'+b.name:b.name;[...dots.children].forEach((d,k)=>d.className=k<i?'done':k===i?'now':'')}
$('#bNext').onclick=()=>{if(bi<BEATS.length-1){fadeTo(0);setTimeout(()=>go(bi+1),300)}};
$('#again').onclick=()=>{$('#end').classList.remove('on');STAR.u.uFade.value=1;GAL.u.uA.value=0;go(0)};
$('#go').onclick=async()=>{try{if(typeof DeviceOrientationEvent!=='undefined'&&DeviceOrientationEvent.requestPermission)await DeviceOrientationEvent.requestPermission()}catch(e){}look.on=true;
 audioStart();$('#start').classList.add('off');$('#hud').classList.add('on');dots.classList.add('on');run=true;go(0)};
$('#load').textContent='星を読みこんでいます…';loadStars().then(()=>{$('#load').textContent=''}).catch(()=>{$('#load').textContent='星のデータを読みこめませんでした'});

/* ---------- 毎フレーム ---------- */
const clock=new THREE.Clock();
function frame(){const dt=Math.min(clock.getDelta(),.05);const T=clock.elapsedTime;
 EU.uT.value=T;DEEP.u.uT.value=T;PRIM.u.uT.value=T;sunU.uT.value=T;
 if(run&&bi>=0){bt+=dt;const b=BEATS[bi];for(const[t,k,d]of b.lines){const id=bi+':'+t;if(bt>=t&&!fired.has(id)){fired.add(id);say(k)}if(bt>=t+d&&!fired.has(id+'x')){fired.add(id+'x');hush()}}
  b.up(bt,dt);if(bt>=b.dur&&bi<BEATS.length-1)go(bi+1)}
 else{/* はじめの画面のうしろ：闇の淵 */const p=V3(0,-3000+6,40-T*.6);rig.lp.copy(p);rig.lq.copy(lookAtQ(p,p.clone().add(V3(0,-1.2,-20))));show({deep:1});DEEP.u.uLI.value=0;fade.style.opacity=.6}
 /* 太陽の向き（地球を照らす） */EU.uSun.value.copy(SD);
 const lq=lookQ();lC.position.copy(rig.lp);lC.quaternion.copy(rig.lq).multiply(lq);
 if(!(bi>=4&&bi!==5&&bi!==6)&&!(bi===7))rig.sq.copy(rig.lq);sC.quaternion.copy(rig.sq).multiply(lq);
 p2.enabled=lOn>.001;if(lbls.length)drawLabels();comp.render();requestAnimationFrame(frame)}
requestAnimationFrame(frame);
/* 確認用 */window.__o={sunMesh,corona,bloom,lC,earth,rig};window.__dbg={jump(i,t){run=true;$('#start').classList.add('off');$('#hud').classList.add('on');dots.classList.add('on');go(i);bt=t;for(const[tt,k,d]of BEATS[i].lines){const id=i+':'+tt;if(t>=tt){fired.add(id);if(t<tt+d){vp.innerHTML='';say(k)}else fired.add(id+'x')}}},state(){return{bi,bt,stars:!!STAR.pts}}};
