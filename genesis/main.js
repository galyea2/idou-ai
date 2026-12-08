/* ===== 天地創造 ― 宇宙にダイブする七日間 =====
   聖書：口語訳（1955年、パブリックドメイン）
   星：HYGデータベース v4.1（ヒッパルコス・イェール・グリーゼ、CC BY-SA 4.0）約11万個の本物の位置と明るさ
   地球：NASA Blue Marble ／ 天の川：NASA ／ 月・太陽：Solar System Scope（CC BY 4.0） */
import * as THREE from 'three';
import {makeClock} from './clock.js';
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
const sC=new THREE.PerspectiveCamera(62,1,1e-5,4e6),lC=new THREE.PerspectiveCamera(62,1,.005,30000);
const CAMS=[sC,lC];const comp=new EffectComposer(R),p1=new RenderPass(sS,sC),p2=new RenderPass(lS,lC);p2.clear=false;p2.clearDepth=true;
const bloom=new UnrealBloomPass(new THREE.Vector2(innerWidth/2,innerHeight/2),.6,.5,.32);
comp.addPass(p1);comp.addPass(p2);comp.addPass(bloom);comp.addPass(new OutputPass());
function resize(){const w=innerWidth,h=innerHeight;R.setSize(w,h,false);comp.setSize(w,h);bloom.resolution.set(w/2,h/2);
 for(const c of CAMS){c.aspect=w/h;c.fov=w<h?74:58;c.updateProjectionMatrix()}}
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
const GAL={u:{uA:{value:0},uPx:{value:R.getPixelRatio()}}},LG={u:{uA:{value:0},uPx:GAL.u.uPx}};
/* 銀河をつくる（渦巻き：腕の数・巻きぐあい・大きさを本物に合わせる）。1＝1パーセク */
function makeGalaxy(o){const{C,e1,e2,e3,s=1,u,N,arms=4,pitch=12.5,bar=.45,seed=7,r0=1600,rMax=15000,ring=0}=o;
 let sd=seed;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647,gauss=()=>{let v=0;for(let i=0;i<4;i++)v+=rnd();return(v-2)/.58};
 const P=(x,y,z)=>C.clone().addScaledVector(e1,-x*s).addScaledVector(e2,y*s).addScaledVector(e3,z*s);
 const armTh=(arm,r)=>arm*2*PI/arms+Math.log(r/r0)/Math.tan(pitch*PI/180);
 const VS=(k,mx)=>`attribute float sz;attribute vec3 color;uniform float uA,uPx;varying vec3 vC;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);float raw=sz*${(900*s).toFixed(1)}/-mv.z,ps=clamp(raw,.9,${mx});vC=color*uA*${k}*clamp(raw*raw/(ps*ps)*60.,.0,1.);gl_PointSize=ps*uPx;gl_Position=projectionMatrix*mv;if(uA<.002)gl_Position.w=0.;}`;
 const add=(k,mx)=>new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:VS(k,mx),
  fragmentShader:'varying vec3 vC;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vC*exp(-r*r*4.)*smoothstep(1.,.8,r),1.);}'});
 const out=[];function layer(n,gen,mat){const pos=new Float32Array(n*3),col=new Float32Array(n*3),sz=new Float32Array(n);
  for(let i=0;i<n;i++){const[r,th,z,c,size]=gen();const p=P(Math.cos(th)*r,Math.sin(th)*r,z);pos.set([p.x,p.y,p.z],i*3);col.set(c,i*3);sz[i]=size}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('color',new THREE.BufferAttribute(col,3));g.setAttribute('sz',new THREE.BufferAttribute(sz,1));
  const p=new THREE.Points(g,mat);p.frustumCulled=false;sS.add(p);out.push(p);return p}
 const bulge=()=>{const r=Math.abs(gauss())*800+rnd()*250,th=rnd()*PI*2,b=1+bar*Math.cos(2*(th-.45))*1.6;return[r*b*.75,th,gauss()*240*(1-r/2400)]};
 const armPt=(sp)=>{if(ring&&rnd()<ring){const r=10000+gauss()*900;return[r,rnd()*PI*2,gauss()*90]}const arm=(rnd()*arms)|0,r=r0+Math.pow(rnd(),.9)*(rMax-r0);return[r,armTh(arm,r)+gauss()*sp*(1+r/16000),gauss()*(110+r*.008)]};
 /* 星（細かく、たくさん） */
 layer(N,()=>{const k=rnd();if(k<.2){const[r,th,z]=bulge();return[r,th,z,[1,.8,.55].map(v=>v*(.7+rnd()*.5)),12]}
  if(k<.8){const[r,th,z]=armPt(.2),hot=rnd()<.05;return[r,th,z,hot?[1,.5,.65]:rnd()<.6?[.66,.78,1]:[1,.94,.84],hot?16:10]}
  const r=Math.pow(rnd(),.6)*rMax*1.03,th=rnd()*PI*2;return[r,th,gauss()*300,[.9,.85,.78],9]},add('.16','3.'));
 /* ほのかな光（星の集まりのにじみ） */
 layer(Math.round(N/26),()=>{if(rnd()<.3){const[r,th,z]=bulge();return[r,th,z*.8,[1,.8,.55],380]}const[r,th,z]=armPt(.16);return[r,th,z,rnd()<.15?[1,.55,.7]:[.7,.78,1],300]},add('.022','220.'));
 /* 暗い塵の帯（腕の内側） */
 const dust=new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,blending:THREE.NormalBlending,vertexShader:VS('1.','220.'),
  fragmentShader:'varying vec3 vC;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(.02,.012,.008),exp(-r*r*3.)*.22*vC.r*smoothstep(1.,.8,r));}'});
 layer(Math.round(N/30),()=>{if(ring&&rnd()<ring){return[10000+gauss()*500,rnd()*PI*2,gauss()*40,[1,1,1],170]}const arm=(rnd()*arms)|0,r=Math.max(r0*1.3,2200)+Math.pow(rnd(),1.1)*(rMax*.75);return[r,armTh(arm,r)-.13+gauss()*.05,gauss()*40,[1,1,1],170]},dust).renderOrder=2;
 return out}
/* 不規則な小さな銀河（マゼラン雲）：棒状の芯と、星の生まれる明るいかたまり */
function makeIrr(o){const{C,e1,e2,e3,s=1,u,N,seed=3}=o;let sd=seed;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647,g=()=>{let v=0;for(let i=0;i<4;i++)v+=rnd();return(v-2)/.58};
 const cl=[...Array(9)].map(()=>[g()*1.6,g()*1.1,.3+rnd()]),pos=new Float32Array(N*3),col=new Float32Array(N*3),sz=new Float32Array(N);
 for(let i=0;i<N;i++){let x,y,c;const k=rnd();if(k<.45){x=g()*1.7;y=g()*.45;c=[1,.88,.7]}else if(k<.75){const q=cl[(rnd()*cl.length)|0];x=q[0]+g()*.35*q[2];y=q[1]+g()*.35*q[2];c=rnd()<.3?[1,.5,.65]:[.7,.8,1]}else{x=g()*2.4;y=g()*2;c=[.9,.86,.8]}
  const p=C.clone().addScaledVector(e1,x*1000*s).addScaledVector(e2,y*1000*s).addScaledVector(e3,g()*300*s);pos.set([p.x,p.y,p.z],i*3);col.set(c,i*3);sz[i]=10}
 const gm=new THREE.BufferGeometry();gm.setAttribute('position',new THREE.BufferAttribute(pos,3));gm.setAttribute('color',new THREE.BufferAttribute(col,3));gm.setAttribute('sz',new THREE.BufferAttribute(sz,1));
 const p=new THREE.Points(gm,new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
  vertexShader:`attribute float sz;attribute vec3 color;uniform float uA,uPx;varying vec3 vC;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);float raw=sz*900./-mv.z,ps=clamp(raw,.7,3.);vC=color*uA*.12*clamp(raw*raw/(ps*ps)*6.,0.,1.);gl_PointSize=ps*uPx;gl_Position=projectionMatrix*mv;if(uA<.002)gl_Position.w=0.;}`,
  fragmentShader:'varying vec3 vC;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vC*exp(-r*r*4.)*smoothstep(1.,.8,r),1.);}'}));p.frustumCulled=false;sS.add(p);return p}
/* 空の向き（赤経・赤緯・位置角・傾き）から、その銀河の向きを決める */
function skyFrame(ra,dec,pa,inc){const L=eq(ra,dec).normalize(),NP=V3(0,1,0),N=NP.clone().addScaledVector(L,-NP.dot(L)).normalize(),r=ra*PI/180,E=V3(-Math.sin(r),0,-Math.cos(r)).normalize();
 const e1=N.clone().multiplyScalar(Math.cos(pa*PI/180)).addScaledVector(E,Math.sin(pa*PI/180)).normalize(),e3=L.clone().negate().applyAxisAngle(e1,inc*PI/180).normalize();return{e1,e2:V3().crossVectors(e3,e1),e3,L}}
{/* 天の川銀河：銀河の中心（いて座A*）と銀河の北極の本当の向き。太陽は中心から8.2kpc */
 const gc=eq(266.405,-28.936).normalize(),ngp=eq(192.859,27.128).normalize();const e3=ngp,e1=gc.clone().addScaledVector(e3,-gc.dot(e3)).normalize(),e2=new THREE.Vector3().crossVectors(e3,e1);
 const C=e1.clone().multiplyScalar(8200);Object.assign(GAL,{C,e1,e2,e3});GAL.p=makeGalaxy({C,e1,e2,e3,u:GAL.u,N:MOB?110000:240000})[0];
 /* 局部銀河群：アンドロメダ銀河（M31、765kpc）、さんかく座銀河（M33、840kpc）、大・小マゼラン雲 */
 const a=skyFrame(10.6847,41.2690,38,77);LG.M31=a.L.clone().multiplyScalar(765000);makeGalaxy({C:LG.M31,e1:a.e1,e2:a.e2,e3:a.e3,s:1.45,u:LG.u,N:MOB?60000:120000,arms:2,pitch:9,bar:.15,seed:31,r0:2500,ring:.3});
 const b=skyFrame(23.4621,30.6599,23,55);LG.M33=b.L.clone().multiplyScalar(840000);makeGalaxy({C:LG.M33,e1:b.e1,e2:b.e2,e3:b.e3,s:.5,u:LG.u,N:MOB?15000:30000,arms:2,pitch:24,bar:0,seed:53,r0:900});
 const l=skyFrame(80.894,-69.756,150,35);LG.LMC=l.L.clone().multiplyScalar(49970);makeIrr({C:LG.LMC,e1:l.e1,e2:l.e2,e3:l.e3,s:1.6,u:GAL.u,N:MOB?14000:30000,seed:5});
 /* そのむこうの、数えきれない遠くの銀河 */
 {let sd=91;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;const n=MOB?2500:5000,pos=new Float32Array(n*3),col=new Float32Array(n*3);for(let i=0;i<n;i++){const z=rnd()*2-1,a=rnd()*PI*2,r=Math.sqrt(1-z*z),d=2.2e6+rnd()*1.2e6;pos.set([Math.cos(a)*r*d,z*d,Math.sin(a)*r*d],i*3);const w=.35+Math.pow(rnd(),3)*1.6;col.set(rnd()<.5?[w,w*.86,w*.7]:[w*.85,w*.9,w],i*3)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('color',new THREE.BufferAttribute(col,3));
  const p=new THREE.Points(g,new THREE.ShaderMaterial({uniforms:LG.u,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:'attribute vec3 color;uniform float uA,uPx;varying vec3 vC;void main(){vC=color*uA*.5;gl_PointSize=1.6*uPx;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);if(uA<.002)gl_Position.w=0.;}',
   fragmentShader:'varying vec3 vC;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vC*exp(-r*r*3.),1.);}'}));p.frustumCulled=false;sS.add(p)}
 const m=skyFrame(13.187,-72.829,45,65);LG.SMC=m.L.clone().multiplyScalar(62440);makeIrr({C:LG.SMC,e1:m.e1,e2:m.e2,e3:m.e3,s:.9,u:GAL.u,N:MOB?7000:15000,seed:17})}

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
  float sp=pow(max(dot(reflect(-Ld,N),Vd),0.),110.)*uLI*.55/(1.+dist*.05);float fr=pow(1.-max(dot(N,Vd),0.),4.);
  vec3 c=vec3(.004,.007,.012)+sp*vec3(.85,.9,1.)+fr*vec3(.02,.025,.035)*(1.+uLight*1.2)+uLight*vec3(.9,.72,.45)*(.006+fr*.05);float fog=exp(-length(vW.xz-cameraPosition.xz)*.0035);
  gl_FragColor=vec4(mix(uLight*vec3(.9,.72,.45)*.035,c,fog),1.);}`}));
deep.add(water);
/* 水のおもてをおおう 神の霊（ゆっくり動くかすかな光） */
const spirit=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:0,color:new THREE.Color(.5,.62,1)}));spirit.scale.setScalar(7);deep.add(spirit);
const mist=(()=>{const N=1400,p=new Float32Array(N*3);for(let i=0;i<N;i++){p[i*3]=(Math.random()-.5)*600;p[i*3+1]=Math.random()*40;p[i*3+2]=-Math.random()*700+120}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));
 const m=new THREE.PointsMaterial({size:5,map:glowTex,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,color:new THREE.Color(.09,.11,.16)});const pts=new THREE.Points(g,m);deep.add(pts);return pts})();
/* 霊の光のあとに続く、かすかな光の粒と、水面にひろがる波紋（まわり360度をめぐる） */
const wisps=[...Array(14)].map((_,i)=>{const w=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:0,color:new THREE.Color(.45,.58,1)}));w.scale.setScalar(2.4-i*.12);deep.add(w);return w});
const ringTex=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d'),g=x.createRadialGradient(128,128,90,128,128,127);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.55,'rgba(200,220,255,.9)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,256,256);return new THREE.CanvasTexture(c)})();
const rings=[...Array(7)].map(()=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1).rotateX(-PI/2),new THREE.MeshBasicMaterial({map:ringTex,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,color:new THREE.Color(.35,.45,.8)}));m.position.y=.05;m.userData.t=-9;deep.add(m);return m});
let ringK=0,ringLast=0;const SPIRIT=V3();
function spiritUp(t,cam,_,on){const a=t*.18;SPIRIT.set(Math.sin(a)*46,5+Math.sin(t*.63)*1.2,cam.z-95+Math.cos(a*.7)*30);spirit.position.copy(SPIRIT);
 spirit.material.opacity=on*.5;spirit.scale.setScalar(9+Math.sin(t*1.7)*1);DEEP.u.uL.value.set(SPIRIT.x,-3000+SPIRIT.y,SPIRIT.z);DEEP.u.uLI.value=on;
 wisps.forEach(w=>w.material.opacity=0);rings.forEach(r=>r.material.opacity=0)}
/* 光あれ：はじまりの光の球、そして光とやみの分かれ */
const burst=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:0}));burst.position.set(0,12,-260);deep.add(burst);
const PRIM={u:{uK:{value:0},uSplit:{value:V3(1,0,0)},uT:{value:0},uDiv:{value:0}}};
const prim=new THREE.Mesh(new THREE.SphereGeometry(9000,64,32),new THREE.ShaderMaterial({uniforms:PRIM.u,side:THREE.BackSide,depthWrite:false,transparent:true,blending:THREE.AdditiveBlending,
 vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform float uK,uT,uDiv;uniform vec3 uSplit;varying vec3 vD;${NOISE}
 void main(){vec3 d=normalize(vD);float n=fbm(vec2(atan(d.z,d.x)*2.+uT*.01,asin(d.y)*3.))*.65+fbm(d.xz*4.-uT*.02)*.35;
  float side=mix(1.,.03+.97*smoothstep(-.12,.3,dot(d,uSplit)),uDiv);vec3 c=mix(vec3(.12,.1,.08),vec3(.95,.8,.55),n*n)*(.2+n*.9);gl_FragColor=vec4(c*uK*side,1.);}`}));
prim.renderOrder=-4;prim.frustumCulled=false;prim.onBeforeRender=(r,s,c)=>prim.position.copy(c.position);lS.add(prim);

/* ---------- 宇宙のはじまり：光に満ちた宇宙 → 晴れ上がり → 最初の星 → 銀河の網（宇宙の大規模構造） ----------
   1単位＝100万光年ほどの縮尺。銀河は「網の目」（フィラメントと銀河団）に沿って並ぶ、という観測にもとづく作り */
const cS=new THREE.Scene(),cC=new THREE.PerspectiveCamera(62,1,.05,2e4);
const COS={on:false,R:300,u:{uE:{value:0},uB:{value:0},uX:{value:1},uPx:{value:R.getPixelRatio()},uT:{value:0},uG:{value:0}},
 f:{uFog:{value:0},uTemp:{value:1},uCmb:{value:0},uT:{value:0}}};
{let sd=11;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647,g1=()=>{let u=0;for(let i=0;i<4;i++)u+=rnd();return(u-2)/.58},g3=()=>V3(g1(),g1(),g1());
 const RR=COS.R,inS=()=>{let p;do{p=V3(rnd()*2-1,rnd()*2-1,rnd()*2-1)}while(p.lengthSq()>1);return p};
 const K=MOB?180:240,nodes=[];for(let i=0;i<K;i++)nodes.push({p:inS().multiplyScalar(RR*1.02),m:.12+Math.pow(rnd(),3)});
 const edges=[],has=new Set();for(let i=0;i<K;i++){const d=nodes.map((n,j)=>[n.p.distanceTo(nodes[i].p),j]).sort((a,b)=>a[0]-b[0]);
  for(let q=1;q<=3;q++){const[dd,j]=d[q];const key=Math.min(i,j)+'_'+Math.max(i,j);if(dd<RR*.5&&!has.has(key)){has.add(key);edges.push([i,j])}}}
 const N=MOB?70000:170000,P1=new Float32Array(N*3),P0=new Float32Array(N*3),C=new Float32Array(N*3),B=new Float32Array(N),T=new Float32Array(N);
 const v=V3();for(let i=0;i<N;i++){const k=rnd();let c,b,tb;
  if(k<.3){let n;for(let a=0;a<6;a++){n=nodes[(rnd()*K)|0];if(rnd()<n.m)break}const r=Math.pow(Math.abs(g1()),1.5)*(2.5+10*n.m);v.copy(n.p).addScaledVector(inS().normalize(),r);
   c=rnd()<.75?[1,.82,.62]:[.85,.88,1];b=.55+rnd()*.9;tb=rnd()*.55}
  else if(k<.9){const[a,z]=edges[(rnd()*edges.length)|0],t=rnd();v.copy(nodes[a].p).lerp(nodes[z].p,t).addScaledVector(g3(),2+3.5*Math.sin(PI*t));
   c=rnd()<.55?[.72,.8,1]:[1,.93,.82];b=.4+rnd()*.7;tb=.15+rnd()*.85}
  else{v.copy(inS()).multiplyScalar(RR);c=[.8,.82,.9];b=.25+rnd()*.4;tb=.3+rnd()*.7}
  P1.set([v.x,v.y,v.z],i*3);const w=g3().multiplyScalar(RR*.1).add(v);P0.set([w.x,w.y,w.z],i*3);C.set(c,i*3);B[i]=b;T[i]=tb}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P1,3));g.setAttribute('p0',new THREE.BufferAttribute(P0,3));g.setAttribute('color',new THREE.BufferAttribute(C,3));g.setAttribute('aB',new THREE.BufferAttribute(B,1));g.setAttribute('aT',new THREE.BufferAttribute(T,1));
 const gal=new THREE.Points(g,new THREE.ShaderMaterial({uniforms:COS.u,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
  vertexShader:`attribute vec3 p0,color;attribute float aB,aT;uniform float uE,uB,uX,uPx,uT;varying vec3 vC;varying float vS;
   void main(){vec3 p=mix(p0,position,uE)*uX;vec4 mv=modelViewMatrix*vec4(p,1.);float d=max(-mv.z,.05);
    float born=smoothstep(aT,aT+.06,uB),edge=1.-smoothstep(.84,1.02,length(position)/${RR}.);float tw=.75+.25*sin(uT*3.+aT*90.);
    float I=aB*born*edge*clamp(26./d,.3,3.)*mix(tw,1.,uE);vC=color*I*.55;vS=clamp(520./d,1.,7.);gl_PointSize=vS*uPx;gl_Position=projectionMatrix*mv;if(I<.004)gl_Position.w=0.;}`,
  fragmentShader:'varying vec3 vC;varying float vS;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vC*exp(-r*r*(vS<2.?2.:4.5))*smoothstep(1.,.75,r),1.);}'}));
 gal.frustumCulled=false;cS.add(gal);
 /* 銀河のあいだのガス（網の目をうっすら光らせる） */
 const M=MOB?7000:14000,Q1=new Float32Array(M*3),Q0=new Float32Array(M*3);for(let i=0;i<M;i++){if(rnd()<.35){const n=nodes[(rnd()*K)|0];v.copy(n.p).addScaledVector(g3(),4+9*n.m)}else{const[a,z]=edges[(rnd()*edges.length)|0];v.copy(nodes[a].p).lerp(nodes[z].p,rnd()).addScaledVector(g3(),4)}
  Q1.set([v.x,v.y,v.z],i*3);const w=g3().multiplyScalar(RR*.1).add(v);Q0.set([w.x,w.y,w.z],i*3)}
 const gg=new THREE.BufferGeometry();gg.setAttribute('position',new THREE.BufferAttribute(Q1,3));gg.setAttribute('p0',new THREE.BufferAttribute(Q0,3));
 const gas=new THREE.Points(gg,new THREE.ShaderMaterial({uniforms:COS.u,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
  vertexShader:`attribute vec3 p0;uniform float uE,uX,uPx,uG;varying float vI;void main(){vec3 p=mix(p0,position,uE)*uX;vec4 mv=modelViewMatrix*vec4(p,1.);float d=max(-mv.z,.05);
   vI=uG*(1.-smoothstep(.8,1.,length(position)/${RR}.));gl_PointSize=clamp(5200./d,2.,110.)*uPx;gl_Position=projectionMatrix*mv;if(vI<.002)gl_Position.w=0.;}`,
  fragmentShader:'varying float vI;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(.36,.42,1.)*exp(-r*r*3.)*smoothstep(1.,.7,r)*vI*.022,1.);}'}));
 gas.frustumCulled=false;cS.add(gas);
 /* はじまりの光（まぶしい光の霧）→ 冷えて晴れ上がり、その名残り（宇宙背景放射）だけが残る */
 const fog=new THREE.Mesh(new THREE.SphereGeometry(40,64,32),new THREE.ShaderMaterial({uniforms:COS.f,side:THREE.BackSide,depthTest:false,depthWrite:false,transparent:true,
  blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,
  vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform float uFog,uTemp,uCmb,uT;varying vec3 vD;${NOISE}
   void main(){vec3 d=normalize(vD);float n=fbm(d.xy*3.1+vec2(uT*.05,0.))*.4+fbm(d.yz*3.7-vec2(0.,uT*.04))*.35+fbm(d.zx*7.3+uT*.02)*.25;
    vec3 c=mix(vec3(.5,.07,.02),vec3(1.,.5,.16),smoothstep(0.,.5,uTemp));c=mix(c,vec3(1.,.84,.58),smoothstep(.55,1.,uTemp));
    float a=uFog;float m=smoothstep(.35,.75,n);vec3 col=c*a*(.18+m*1.25)*(.2+uTemp*.42)+mix(vec3(.5,.1,.04),vec3(1.,.5,.2),m)*uCmb*pow(m,2.)*.16;gl_FragColor=vec4(col,a);}`}));
 fog.renderOrder=10;fog.frustumCulled=false;fog.onBeforeRender=(r,s,c)=>fog.position.copy(c.position);cS.add(fog);COS.nodes=nodes}
const pc=new RenderPass(cS,cC);pc.clear=false;pc.clearDepth=true;pc.enabled=false;comp.insertPass(pc,1);CAMS.push(cC);resize();

/* 原始の地球のまわり：まだ多くの岩や塵が飛びかい、流れ星がまわり中を横切る */
const ROCK={on:0,g:new THREE.Group()};lS.add(ROCK.g);ROCK.g.visible=false;
{const N=MOB?1400:2600,p=new Float32Array(N*3),c=new Float32Array(N*3);for(let i=0;i<N;i++){const z=Math.random()*2-1,a=Math.random()*PI*2,r=Math.sqrt(1-z*z),d=ER*(1.8+Math.pow(Math.random(),.7)*12);p.set([Math.cos(a)*r*d,z*d*.6,Math.sin(a)*r*d],i*3);const k=.18+Math.random()*.3;c.set([k,k*.8,k*.62],i*3)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('color',new THREE.BufferAttribute(c,3));
 ROCK.dust=new THREE.Points(g,new THREE.PointsMaterial({size:2.2,sizeAttenuation:false,vertexColors:true,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));ROCK.g.add(ROCK.dust);
 const M=26,lp=new Float32Array(M*6),lc=new Float32Array(M*6);const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.BufferAttribute(lp,3));lg.setAttribute('color',new THREE.BufferAttribute(lc,3));
 ROCK.lines=new THREE.LineSegments(lg,new THREE.LineBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));ROCK.lines.frustumCulled=false;ROCK.g.add(ROCK.lines);
 ROCK.m=[...Array(M)].map(()=>({t:-Math.random()*4,life:1,p:V3(),v:V3()}))}
function rocksUp(t,dt,on){ROCK.g.visible=on>.01;if(!ROCK.g.visible)return;ROCK.dust.material.opacity=on*.5;ROCK.dust.rotation.y+=dt*.01;
 const cam=lC.position,P=ROCK.lines.geometry.attributes.position,C=ROCK.lines.geometry.attributes.color;
 ROCK.m.forEach((m,i)=>{m.t+=dt;if(m.t>m.life){/* 見る人のまわり、あらゆる方向に */const z=Math.random()*2-1,a=Math.random()*PI*2,r=Math.sqrt(1-z*z);m.p.set(Math.cos(a)*r,z,Math.sin(a)*r).multiplyScalar(ER*(2+Math.random()*5)).add(cam);
   m.v.set(Math.random()-.5,Math.random()-.5,Math.random()-.5).normalize().multiplyScalar(ER*(1.2+Math.random()*1.6));m.t=0;m.life=1.2+Math.random()*1.8}
  const u=m.t/m.life,f=Math.sin(PI*Math.min(1,u))*on*(m.t>=0?1:0),h=m.p.clone().addScaledVector(m.v,m.t),tl=h.clone().addScaledVector(m.v,-.35);
  P.setXYZ(i*2,h.x,h.y,h.z);P.setXYZ(i*2+1,tl.x,tl.y,tl.z);C.setXYZ(i*2,1*f,.86*f,.7*f);C.setXYZ(i*2+1,0,0,0)});P.needsUpdate=true;C.needsUpdate=true}
/* ---------- ことば ---------- */
let G={};fetch('data/gen1.json').then(r=>r.json()).then(j=>G=j);
const vp=$('#vp'),bp=$('#bigp');
/* 聖句は読みやすい長さ（2行まで）に区切って、少しずつ */
const VMAX=()=>{const w=Math.min(innerWidth*.88,620),fs=clamp(innerWidth*.0375,14.5,19);return Math.max(16,Math.floor(w/(fs*1.14)))*2-1};
function chunks(t,mx){const parts=t.match(/[^、。」]*[、。」]+|[^、。」]+$/g)||[t];const out=[];let cur='';
 for(const p of parts){if(cur&&((cur+p).length>mx||(/[。」]$/.test(cur)&&cur.length>mx*.5))){out.push(cur);cur=p}else cur+=p}if(cur)out.push(cur);
 return out.flatMap(c=>{const r=[];while(c.length>mx){r.push(c.slice(0,mx));c=c.slice(mx)}r.push(c);return r})}
let VQ=[],vNow=-1,vSwap=null;
let NARR=null;fetch('data/narr.json').then(r=>r.json()).then(j=>NARR=j);
function plan(b){VQ=[];if(NARR&&NARR[bi]){const src=NARR[bi];let line=null,lineS=0,shift=0,prevEnd=-9;
  /* 一節の朗読を区切りごとに鳴らし、字幕が読みきれない区切りのあとには少し間を足す */
  src.forEach((q,k)=>{if(q.a){line=q.a;lineS=q.s;shift=Math.max(0,prevEnd+.8-q.s)}const nx=src[k+1],same=nx&&!nx.a,off=q.s-lineS,seg=same?nx.s-q.s:null,n=q.h.length;
   const s0=q.s+shift;let need=n/6.5+1.3;if(same&&seg<need)shift+=Math.min(1.8,need-seg);
   const e0=same?nx.s+shift-.05:q.e+shift;VQ.push({s:s0,e:e0,a:line,off,seg,n,h:q.h+`<small>${q.r}</small>`});prevEnd=e0});
  VQ.forEach((q,k)=>{const nx=VQ[k+1],want=Math.max(q.e+1.8,q.s+q.n/5+(bi===0?3.2:2.2));q.e=nx?Math.min(nx.s-.05,Math.max(q.e,want)):Math.min(b.dur-1.2,want)});
  vNow=-1;return}let end=-9;const mx=VMAX();for(const[t,keys]of b.lines){const ks=[].concat(keys),txt=ks.map(k=>G[k]||'').join(''),a=ks[0],z=ks[ks.length-1];
 const ref='創世記 '+(a===z?a:a+'〜'+(a.split(':')[0]===z.split(':')[0]?z.split(':')[1]:z));let s0=Math.max(t,end+.9);
 for(const c of chunks(txt,mx)){const d=1.8+c.length/6.2;VQ.push({s:s0,e:s0+d,h:c+`<small>${ref}</small>`});end=s0+d;s0=end+.9}}vNow=-1}
function updVerse(t){if(!VQ.length&&BEATS[bi].lines.length&&(NARR||G['1:1']))plan(BEATS[bi]);let k=VQ.findIndex(q=>t>=q.s&&t<q.e);if(k===vNow)return;vNow=k;clearTimeout(vSwap);if(k>=0&&VQ[k].a&&t-VQ[k].s<.6)speak(VQ[k].a,VQ[k].off,VQ[k].seg);
 const show=()=>{if(k>=0){const q=VQ[k],tale=bi===0;$('#verse').classList.toggle('tale',tale);if(tale){const tx=q.h.replace(/<small>.*$/,''),dl=Math.min(.07,Math.max(.03,(q.e-q.s)*.35/tx.length));vp.innerHTML=[...tx].map((c,j)=>`<span style="animation-delay:${(j*dl).toFixed(2)}s">${c}</span>`).join('')+q.h.slice(q.h.indexOf('<small>'))}else vp.innerHTML=q.h;void vp.offsetWidth;vp.classList.add('on')}};if(vp.classList.contains('on')){vp.classList.remove('on');vSwap=setTimeout(show,750)}else show()}
function hush(){vp.classList.remove('on');vNow=-1}
/* 章のタイトル（ドキュメンタリーの章立て） */
const CD=$('#card');let cdT=null;
function chapter(i){clearTimeout(cdT);CD.classList.remove('on');const b=BEATS[i];if(!b.day)return;cdT=setTimeout(()=>{CD.innerHTML=`<b>${b.day}</b><i></i><span>${b.name}</span>`;CD.classList.add('on');cdT=setTimeout(()=>CD.classList.remove('on'),2700)},300)}
function titleCard(on){clearTimeout(cdT);if(on){CD.innerHTML='<b class="t">天地創造</b><i></i><span>宇宙の始まりから辿る旅</span>';CD.classList.add('on')}else CD.classList.remove('on')}
/* 時間と距離の表示（宇宙の年齢・地球からの距離） */
const DT=$('#data');let dtNow='';
const fmtAge=y=>y<3e-5?Math.max(1,Math.round(y*3.156e7))+'秒':y<.003?Math.round(y*8766)+'時間':y<1?Math.round(y*365)+'日':y<1e4?Math.round(y).toLocaleString()+'年':y<1e8?Math.round(y/1e4).toLocaleString()+'万年':y<1e9?(y/1e8).toFixed(1)+'億年':Math.round(y/1e8)+'億年';
const fmtKm=k=>k<1e4?Math.round(k).toLocaleString()+'km':k<1e8?Math.round(k/1e4).toLocaleString()+'万km':(k/1e8).toFixed(1)+'億km';
const fmtLy=l=>l<1e4?Math.round(l).toLocaleString()+'光年':l<1e8?Math.round(l/1e4).toLocaleString()+'万光年':(l/1e8).toFixed(1)+'億光年';
const lgi=(a,b,u)=>Math.exp(Math.log(a)+(Math.log(b)-Math.log(a))*u);
function updData(b,t){const v=b.data?b.data(t):'';if(v===dtNow)return;dtNow=v;if(!v){DT.classList.remove('on');return}const[l,x]=v.split('|');DT.innerHTML=`<b>${l}</b>${x}`;DT.classList.add('on')}
const ONCE=new Set(),once=k=>ONCE.has(k)?false:(ONCE.add(k),true);
/* 宇宙のいま（科学の注）と、見わたす誘い */
const NT=$('#note'),HT=$('#hint'),AR=$('#arw');let ntNow=null,htNow=null;
function updNote(b,t){const n=(b.notes||[]).find(q=>t>=q[0]&&t<q[1]);const k=n?n[2]:null;if(k===ntNow)return;ntNow=k;NT.classList.remove('on');if(k)setTimeout(()=>{if(ntNow===k){const[h,x]=k.split('|');NT.innerHTML=x?`<b>${h}</b>${x}`:h;NT.classList.add('on')}},k?700:0)}
const tmpV=V3();let chimeDue=false;
function updHint(b,t){const h=(b.looks||[]).find(q=>t>=q[0]&&t<q[1]);const k=h?h[2]:null;
 if(k!==htNow){htNow=k;chimeDue=!!(h&&h[3]);HT.classList.remove('on');if(k)setTimeout(()=>{if(htNow===k){const tgt=!!h[3];$('#ht').innerHTML=k.replace(/\s*―\s*\{d\}.*$/,'').replace('{d}','')+`<small>${MOB?'スマホを動かして':'ドラッグして'}${tgt?'、矢印の方へ':'、まわりを見わたして'}</small>`;HT.classList.add('on')}},500)}
 const tg=h&&h[3]?h[3]():null;if(!tg){AR.classList.remove('on');return}
 tmpV.copy(tg.p).project(tg.c);const behind=tmpV.z>1;let x=tmpV.x,y=tmpV.y;if(behind){x=-x;y=-y}
 if(chimeDue){chimeDue=false;chime(behind?Math.sign(x||1):x)}const on=!behind&&Math.abs(x)<.82&&Math.abs(y)<.8;if(on){AR.classList.remove('on');HT.classList.remove('on');return}
 if(htNow===k&&!HT.classList.contains('on'))HT.classList.add('on');
 const m=Math.max(Math.abs(x)/.84,Math.abs(y)/.62,1e-6);x/=m;y/=m;const W=innerWidth,H=innerHeight;
 AR.style.transform=`translate(${(x+1)/2*W-40}px,${(1-y)/2*H-30}px)`;AR.style.width='80px';AR.querySelector('i').style.transform=`rotate(${Math.atan2(-y,x)}rad)`;AR.querySelector('span').textContent=tg.n||'';AR.classList.add('on')}
function big(t){if(!t){bp.classList.remove('on');return}bp.textContent=t;bp.classList.add('on')}

/* ---------- 星の名前（近くを通るとき） ---------- */
const LB=$('#labels');const lbls=[];
function labels(on,list){LB.innerHTML='';lbls.length=0;if(!on)return;for(const[i,n0]of list){const s=document.createElement('span'),n=n0.replace(/^\^/,'');if(n0[0]==='^')s.style.transform='translate(10px,-150%)';s.textContent=n;LB.appendChild(s);lbls.push([i,s])}}
function drawLabels(){const w=innerWidth,h=innerHeight,v=V3();for(const[i,s]of lbls){const vec=i&&i.isVector3;if(vec)v.copy(i);else if(i==='sun')v.set(0,0,0);else v.set(STAR.pos[i*3],STAR.pos[i*3+1],STAR.pos[i*3+2]);const d=v.distanceTo(sC.position);v.project(sC);
  const ok=v.z<1&&Math.abs(v.x)<1&&Math.abs(v.y)<1&&(i==='sun'||vec||d<lbMax);s.style.display=ok?'':'none';if(ok){s.style.left=((v.x+1)/2*w)+'px';s.style.top=((1-v.y)/2*h)+'px'}}}
let lbMax=80;

/* ---------- 七日間の流れ ---------- */
const rig={sp:V3(),sq:new THREE.Quaternion(),lp:V3(),lq:new THREE.Quaternion(),cp:V3(),cq:new THREE.Quaternion()};
const lookAtQ=(from,to,up=V3(0,1,0))=>new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(from,to,up));
function show(o){pc.enabled=!!o.cos;deep.visible=!!o.deep;earth.visible=!!o.earth;sunMesh.visible=corona.visible=!!o.sun;moon.visible=!!o.moon;prim.visible=!!o.prim}
const SD=SUN.dir;
const BEATS=[
 {day:'',name:'はじめに',dur:44,enter(){show({deep:1,prim:1});PRIM.u.uK.value=0;DEEP.u.uLight.value=0;STAR.u.uFade.value=0;MW.material.uniforms.k.value=0;GAL.u.uA.value=0;mist.material.opacity=0},
  lines:[[4,'1:1'],[16,'1:2']],
  notes:[[24,34,'|暗闇のなか、かすかな光が水のおもてをわたっていく']],
  up(t,dt){if(t>9.5&&t<14&&once('title'))titleCard(true);if(t>14.5&&once('title2'))titleCard(false);const p=V3(0,-3000+6,40-t*1.4);rig.lp.copy(p);rig.lq.copy(lookAtQ(p,p.clone().add(V3(0,-1.2,-20))));fadeTo(ss(0,6,t)*1,'in');
   spiritUp(t,V3(0,0,40-t*1.4),0,ss(13,20,t));mist.material.opacity=ss(4,14,t)*.22;amb(0,t)}},
 {day:'第一日',name:'光',dur:72,enter(){show({deep:1});lOn=1;STAR.u.uFade.value=0;Object.assign(COS,{});COS.u.uE.value=0;COS.u.uB.value=0;COS.u.uG.value=0;COS.u.uX.value=.55;COS.f.uFog.value=1;COS.f.uTemp.value=1;COS.f.uCmb.value=0;spirit.material.opacity=.3;DEEP.u.uLight.value=0;burst.material.opacity=0},
  lines:[[11,'1:3'],[20,'1:4'],[46,'1:5']],
  notes:[[11.5,19,'誕生直後の宇宙|まぶしい光と熱に満ちていた（約138億年前）'],[19.5,29,'宇宙の晴れ上がり|誕生から約38万年。光がまっすぐ進めるようになった'],[30,40,'最初の星|誕生から1〜2億年ほどで、闇の中に星がともりはじめた'],
   [41,52,'銀河の誕生|星は集まって銀河に、銀河は網の目のようにつながっていく'],[53,62,'宇宙の大規模構造|観測できる宇宙には、数千億個以上の銀河があると考えられている'],[62.5,71,'|わたしたちの天の川銀河も、この中のひとつ']],
  looks:[[12.5,19,'光に包まれています ― {d}見わたしてみて'],[31,41,'あちこちで星が生まれています ― {d}見わたして']],
  data(t){if(t<10.6)return'';const y=t<26?lgi(3.2e-8,3.8e5,ss(10.6,26,t)):t<40?lgi(3.8e5,2e8,ss(26,40,t)):lgi(2e8,1.38e10,ss(40,62,t));return '宇宙誕生から|'+fmtAge(y)},
  up(t,dt){if(t>1.2&&once('hush'))hushMusic(true,3);if(t>8.6&&once('boom')){boom();}if(t>10&&once('unhush'))hushMusic(false,4);amb(1,t);const cos=t>=10.6;show(cos?{cos:1}:{deep:1});lOn=cos?0:1;
   if(!cos){const p=V3(0,-3000+6,-22-t*.6);rig.lp.copy(p);rig.lq.copy(lookAtQ(p,p.clone().add(V3(0,.25,-20))));
    if(t>4.6&&t<9.2)big('「光あれ」');else big('');spiritUp(t+44,V3(0,0,-22-t*.6),0,1-ss(8,10.2,t));
    const b=ss(9,10.2,t);burst.material.opacity=b*.9;burst.scale.setScalar(20+Math.pow(ss(9,10.6,t),2)*900);DEEP.u.uLight.value=ss(9.6,10.6,t)}
   else big('');
   flash.style.opacity=(ss(9.6,10.6,t)*(1-ss(10.9,13.5,t))).toFixed(3);
   /* 光の霧 → 冷える → 晴れ上がり → 名残りの光も赤くうすれて闇へ */
   COS.f.uFog.value=1-ss(19,26.5,t);COS.f.uTemp.value=1-ss(11,24,t)*.85;COS.f.uCmb.value=ss(21,26,t)*(1-ss(28,35,t));
   COS.u.uB.value=ss(28,50,t);COS.u.uE.value=ss(32,57,t);COS.u.uX.value=.55+ss(11,58,t)*.45;COS.u.uG.value=ss(42,56,t);
   /* 宇宙の中をただよい → うしろへ大きく引いて、銀河の網の全体を見わたす */
   const dir=V3(.35,.28,1).normalize(),fw=dir.clone().negate();const pull=ss(44,63,t),dd=-(t-11)*.25*(1-pull)+Math.pow(pull,1.4)*COS.R*(innerHeight>innerWidth?2.7:1.95);
   const spin=ss(60,72,t)*.35;rig.cp.copy(dir).multiplyScalar(dd).applyAxisAngle(V3(0,1,0),spin);
   const qi=lookAtQ(V3(),fw.clone().applyAxisAngle(V3(0,1,0),Math.sin(t*.05)*.2)),qo=lookAtQ(rig.cp,V3());rig.cq.copy(new THREE.Quaternion().slerpQuaternions(qi,qo,ss(44,52,t)));
   fadeTo(1-ss(69,72,t),'')}},
 {day:'第二日',name:'おおぞら',dur:42,data(t){return t>2?'いまから|約46億年前':''},enter(){show({earth:1,prim:1});EU.uLit.value=0;EU.uAmb.value=.32;EU.uLand.value=0;EU.uGreen.value=0;EU.uVapor.value=1;EU.uCloud.value=0;EU.uAtmo.value=0;PRIM.u.uDiv.value=0;PRIM.u.uK.value=.05},
  lines:[[3,'1:6'],[14,'1:7'],[28,'1:8']],
    notes:[[4,13,'原始の地球|およそ46億年前。厚い水蒸気の大気に包まれていた'],[15,27,'海と大気|地表が冷えると水蒸気は雨となって海をつくり、空には大気の層が残った']],
  up(t){const ang=-.6+t*.012,dist=ER*(3.6-ss(0,40,t)*.9),p=V3(Math.sin(ang)*dist,ER*.55,Math.cos(ang)*dist);rig.lp.copy(p);rig.lq.copy(lookAtQ(p,V3(0,-ER*.1,0)));
   EU.uVapor.value=1-ss(12,26,t);EU.uCloud.value=ss(14,26,t)*.8;EU.uAtmo.value=ss(16,30,t);PRIM.u.uK.value=.05-ss(20,36,t)*.03;fadeTo(ss(0,3,t)*(1-ss(39,42,t)),'')}},
 {day:'第三日',name:'陸と海、草木',dur:55,data(t){return t<2?'':t<26?'いまから|約40億年前':'いまから|約4億7千万年前'},enter(){show({earth:1,prim:1});EU.uVapor.value=0;EU.uCloud.value=.45;EU.uAtmo.value=1;EU.uLit.value=0;PRIM.u.uK.value=.06},
  lines:[[3,'1:9'],[15,'1:10'],[27,'1:11'],[44,'1:13']],
  notes:[[6,20,'陸と海|いまの地球の表面は、約7割が海、約3割が陸'],[28,42,'緑の陸地|陸に植物が広がりはじめたのは、およそ4億7千万年前']],
  up(t){const ang=.2+t*.03,dist=ER*2.7,p=V3(Math.sin(ang)*dist,ER*.85,Math.cos(ang)*dist);rig.lp.copy(p);rig.lq.copy(lookAtQ(p,V3(0,0,0)));
   EU.uLand.value=ss(5,20,t);EU.uGreen.value=ss(27,41,t);fadeTo(ss(0,3,t)*(1-ss(52,55,t)),'')}},
 {day:'第四日',name:'太陽と月と星',dur:76,data(t){if(t<40)return'';const pc=sC.position.length();return '地球から|'+(pc<.002?fmtKm(rig.lp.length()*1000):fmtLy(pc*3.2616))},enter(){EU.uVapor.value=0;EU.uAtmo.value=1;EU.uLand.value=1;EU.uGreen.value=1;show({earth:1,prim:1,sun:1,moon:1});EU.uLand.value=1;EU.uGreen.value=1;EU.uCloud.value=.55;EU.uLit.value=0;sunU.uOn.value=0;moonU.uOn.value=0;STAR.u.uFade.value=1;STAR.u.uRev.value=-3;sC.position.set(0,0,0);labels(false);MW.material.uniforms.k.value=0},
  lines:[[3,['1:14','1:15']],[27.5,'1:16'],[41,['1:17','1:18']],[66,'1:19']],
  notes:[[8,17,'太陽|地球から約1億5千万km。直径は地球の約109倍'],[19,27,'月|地球から約38万km。直径は地球の約4分の1'],[29,40,'星|ここに見えるのは、実際に観測された約11万個の星（位置・明るさ・色）'],[52,66,'オリオン座の方へ|約1,000光年、本物の星々のあいだを進む']],
  looks:[[7,17,'太陽がともりました ― {d}','sun'],[18.5,27,'月が現れました ― {d}','moon'],[28,38,'空いっぱいの星を {d}見わたしてみて'],[54,64,'星々のあいだを進んでいます ― {d}見わたして']].map(l=>{const k=l[3];if(k==='sun')l[3]=()=>({c:lC,p:sunMesh.position,n:'太陽'});else if(k==='moon')l[3]=()=>({c:lC,p:moon.position,n:'月'});return l}),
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
 {day:'第五日',name:'海の生き物と鳥',dur:57,enter(){EU.uVapor.value=0;EU.uAtmo.value=1;EU.uLand.value=1;EU.uGreen.value=1;show({earth:1,sun:1,moon:1});labels(false);sC.position.set(0,0,0);STAR.u.uRev.value=14;MW.material.uniforms.k.value=.9;EU.uLit.value=1;sunU.uOn.value=1;moonU.uOn.value=1;corona.material.opacity=.85;lOn=1},
  lines:[[3,'1:20'],[13,'1:21'],[33.5,'1:22'],[46,'1:23']],
  up(t){const a=.4+t*.004,dist=ER*(1.35-ss(0,40,t)*.28),p=V3(Math.sin(a)*dist,ER*.25,Math.cos(a)*dist);const tg=V3(Math.sin(a+.5)*ER,0,Math.cos(a+.5)*ER);rig.lp.copy(p);rig.lq.copy(lookAtQ(p,tg));rig.sq.copy(rig.lq);fadeTo(ss(0,3,t)*(1-ss(54,57,t)),'')}},
 {day:'第六日',name:'地の獣と人',dur:71,enter(){EU.uVapor.value=0;EU.uAtmo.value=1;EU.uLand.value=1;EU.uGreen.value=1;show({earth:1,sun:1,moon:1})},
  lines:[[3,'1:24'],[21.5,'1:27'],[33.5,'1:28'],[50,'1:31']],
  up(t){const a=2.2+t*.004,dist=ER*(1.3-ss(0,50,t)*.2),p=V3(Math.sin(a)*dist,ER*.45,Math.cos(a)*dist);const tg=V3(Math.sin(a+.6)*ER,ER*.2,Math.cos(a+.6)*ER);rig.lp.copy(p);rig.lq.copy(lookAtQ(p,tg));rig.sq.copy(rig.lq);fadeTo(ss(0,3,t)*(1-ss(68,71,t)),'')}},
 {day:'第七日',name:'安息',dur:82,data(t){if(t<3)return'';const pc=sC.position.length();return '地球から|'+(pc<.002?fmtKm(rig.lp.length()*1000):fmtLy(pc*3.2616))},enter(){EU.uVapor.value=0;EU.uAtmo.value=1;EU.uLand.value=1;EU.uGreen.value=1;show({earth:1,sun:1,moon:1});sC.position.set(0,0,0);GAL.u.uA.value=0;LG.u.uA.value=0;STAR.u.uFade.value=1;STAR.u.uRev.value=14;EU.uLit.value=1;sunU.uOn.value=1;moonU.uOn.value=1;corona.material.opacity=.85;lOn=1;lbSet=''},
  lines:[[6,'2:1'],[30,'2:2'],[58,'2:3']],
  notes:[[16,27,'太陽の居場所|太陽は、天の川銀河の中心から約2万6千光年のところをまわっている'],[29,40,'天の川銀河|直径およそ10万光年。数千億個の星の集まり'],[41,51,'大マゼラン雲・小マゼラン雲|天の川銀河のそばをめぐる小さな銀河（約16万・20万光年）'],
   [52,64,'アンドロメダ銀河|約250万光年先にある、となりの大きな渦巻き銀河'],[66,78,'局部銀河群|天の川銀河とアンドロメダ銀河を中心とする、数十の銀河の集まり']],
  looks:[[42,50.5,'すぐそばの小さな銀河 ― {d}',()=>({c:sC,p:LG.LMC,n:'大マゼラン雲'})],[51,61,'となりの大きな銀河 ― {d}',()=>({c:sC,p:LG.M31,n:'アンドロメダ銀河'})]],
  up(t){/* 地球 → 太陽系 → 星々 → 天の川銀河の外 → 局部銀河群 */
   const back=ss(0,14,t),dist=ER*(1.6+back*back*500),p=V3(-1.2,.5,1).normalize().multiplyScalar(dist);rig.lp.copy(p);rig.lq.copy(lookAtQ(p,V3()));lOn=1-ss(12,18,t);
   const out=ss(14,40,t),R0=Math.pow(out,2.6)*46000,dir=GAL.e3.clone().multiplyScalar(.82).addScaledVector(GAL.e1,-.35).addScaledVector(GAL.e2,.3).normalize();
   const near=dir.clone().multiplyScalar(R0);
   /* 天の川とアンドロメダの両方が見える位置まで、大きく引く */
   const mid=GAL.C.clone().lerp(LG.M31,.5),ax=LG.M31.clone().sub(GAL.C).normalize(),side=V3().crossVectors(ax,GAL.e3).normalize(),PT=innerHeight>innerWidth?2.6:1,far=mid.clone().addScaledVector(side,4.2e5*PT).addScaledVector(GAL.e3,4e5*PT);
   const f=Math.pow(ss(55,76,t),2.2);sC.position.copy(near).lerp(far,f);
   const tgt=V3().lerp(GAL.C,ss(18,36,t)).lerp(mid,ss(56,72,t));const q=lookAtQ(sC.position,tgt,GAL.e1);
   rig.sq.copy(new THREE.Quaternion().slerpQuaternions(rig.lq,q,ss(10,20,t)));
   GAL.u.uA.value=ss(22,34,t)*(1-ss(62,76,t)*.55);LG.u.uA.value=ss(44,54,t);MW.material.uniforms.k.value=.9*(1-ss(16,26,t));STAR.u.uFade.value=(1-ss(36,48,t)*.7)*(1-ss(55,62,t));
   const want=t<20?'':t<41?'sun':t<52?'mc':'lg';if(want!==lbSet){lbSet=want;lbMax=1e9;
    labels(!!want,want==='sun'?[['sun','太陽系']]:want==='mc'?[[LG.LMC,'大マゼラン雲'],[LG.SMC,'小マゼラン雲']]:[[GAL.C,'天の川銀河'],[LG.M31,'アンドロメダ銀河'],[LG.M33,'^さんかく座銀河']])}
   fadeTo(ss(0,3,t),'');if(t>74){$('#end').classList.add('on');document.body.classList.add('fin')}}}
];
let lOn=1,lbSet='';const ldir=V3();
function fadeTo(v){fade.style.opacity=(1-clamp(v,0,1)).toFixed(3)}

/* ---------- 音楽（日ごとの曲を、場面に合わせて切りかえる）
   Ben Burnes「BB_2HTC Samples Vol 4」のパッド音（CC0）を重ねて作曲 ---------- */
let AC=null,sndOn=true,master=null,cur=null;const BUF={};
let mus=null,nar=null,duck=0;const NB={};
function audioStart(){try{AC=new (window.AudioContext||window.webkitAudioContext)();master=AC.createGain();master.gain.value=sndOn?.9:0;master.connect(AC.destination);
 mus=AC.createGain();mus.connect(master);nar=AC.createGain();nar.gain.value=.9;nar.connect(master);load(0);load(1);preN(0)}catch(e){}}
/* ナレーション（聖句の朗読）：あらかじめ読みこみ、話すあいだは音楽を下げる */
function nbuf(id){if(!AC)return null;return NB[id]||(NB[id]=fetch(`audio/n/${id}.mp3`).then(r=>r.arrayBuffer()).then(b=>new Promise((ok,ng)=>AC.decodeAudioData(b,ok,ng))).catch(()=>null))}
function preN(i){if(NARR&&NARR[i])NARR[i].forEach(q=>nbuf(q.a));if(NARR&&NARR[i+1])NARR[i+1].slice(0,2).forEach(q=>nbuf(q.a))}
let speaking=0,musBase=1;async function speak(id,off=0,seg=null){if(!AC)return;const b=await nbuf(id);if(!b)return;const s=AC.createBufferSource();s.buffer=b;const g=AC.createGain();s.connect(g).connect(nar);const t0=AC.currentTime;if(seg){s.start(t0,off,seg+.12);g.gain.setValueAtTime(1,t0+seg);g.gain.linearRampToValueAtTime(0,t0+seg+.12)}else s.start(t0,off);speaking++;
 const t=AC.currentTime;mus.gain.cancelScheduledValues(t);mus.gain.setTargetAtTime(.3,t,.25);s.onended=()=>{speaking--;if(!speaking){const u=AC.currentTime;mus.gain.setTargetAtTime(musBase,u+.6,.9)}}}
/* 音の演出：静けさ（大事な瞬間の前に音楽をしずめる）、光の一撃、見わたす合図の澄んだ音（その方向から聞こえる） */
function hushMusic(on,sec=1.5){if(!AC)return;const t=AC.currentTime;mus.gain.cancelScheduledValues(t);mus.gain.setTargetAtTime(on?.06:musBase,t,on?sec/3:sec/4)}
/* 残響（大聖堂のような長い響き） */
let REV=null;function rev(){if(REV||!AC)return REV;const n=AC.sampleRate*5.5,b=AC.createBuffer(2,n,AC.sampleRate);for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,3.2)*(i<AC.sampleRate*.02?i/(AC.sampleRate*.02):1)}
 const cv=AC.createConvolver();cv.buffer=b;const g=AC.createGain();g.gain.value=.55;cv.connect(g).connect(master);REV=cv;return REV}
/* 「光あれ」：大きな音ではなく、静けさの中から澄んだ和音がゆっくり満ちてくる */
function boom(){if(!AC||!sndOn)return;const t=AC.currentTime,out=AC.createGain();out.gain.value=1;out.connect(master);out.connect(rev());
 const notes=[65.41,98,130.81,196,261.63,329.63,392,587.33,783.99,1174.66];
 notes.forEach((f,i)=>{for(const dt of[-1.6,1.6]){const o=AC.createOscillator(),g=AC.createGain();o.type=i<3?'sine':'triangle';o.frequency.value=f;o.detune.value=dt*(i+1);
  const pk=(i<3?.07:.035)/(1+i*.12);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(pk,t+1.6+i*.18);g.gain.setTargetAtTime(pk*.55,t+3.5,2);g.gain.setTargetAtTime(0,t+7,3.2);
  o.connect(g).connect(out);o.start(t);o.stop(t+20)}});
 /* きらめき：高い音が上へひろがる */
 for(let k=0;k<14;k++){const o=AC.createOscillator(),g=AC.createGain(),p=AC.createStereoPanner?AC.createStereoPanner():null,st=t+.9+k*.16;o.type='sine';o.frequency.value=1567.98*Math.pow(2,[0,2,4,7,9,12,14,16,19,21,24,26,28,31][k]/12)/2;
  g.gain.setValueAtTime(0,st);g.gain.linearRampToValueAtTime(.012,st+.08);g.gain.exponentialRampToValueAtTime(.0003,st+4.5);if(p){p.pan.value=Math.sin(k*1.9)*.8;o.connect(g).connect(p).connect(rev())}else o.connect(g).connect(rev());o.start(st);o.stop(st+4.6)}}
/* 序の環境音：低くうなる響き・水面をわたる風・霊の光の澄んだ音（その光の方向から聞こえる） */
let AMB=null,ambLv=-1;
function ambMake(){const t=AC.currentTime,bus=AC.createGain();bus.gain.value=0;bus.connect(master);bus.connect(rev());
 const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=320;lp.connect(bus);
 for(const[f,k]of[[41.2,.09],[61.74,.06],[82.41,.045],[123.47,.02]]){const o=AC.createOscillator(),g=AC.createGain(),l=AC.createOscillator(),lg=AC.createGain();o.frequency.value=f;g.gain.value=k;l.frequency.value=.05+f*.0007;lg.gain.value=k*.6;l.connect(lg).connect(g.gain);o.connect(g).connect(lp);o.start();l.start()}
 const n=AC.sampleRate*6,nb=AC.createBuffer(2,n,AC.sampleRate);for(let c=0;c<2;c++){const d=nb.getChannelData(c);let b0=0,b1=0,b2=0;for(let i=0;i<n;i++){const w=Math.random()*2-1;b0=.997*b0+w*.03;b1=.985*b1+w*.03;b2=.95*b2+w*.03;d[i]=(b0+b1+b2)*.6}}
 const ns=AC.createBufferSource();ns.buffer=nb;ns.loop=true;const bp=AC.createBiquadFilter();bp.type='bandpass';bp.frequency.value=380;bp.Q.value=.6;const ng=AC.createGain();ng.gain.value=.22;
 const nl=AC.createOscillator(),nlg=AC.createGain();nl.frequency.value=.07;nlg.gain.value=220;nl.connect(nlg).connect(bp.frequency);ns.connect(bp).connect(ng).connect(bus);ns.start();nl.start();
 const sp=AC.createGain();sp.gain.value=0;const pn=AC.createPanner();pn.panningModel='HRTF';pn.distanceModel='inverse';pn.refDistance=12;pn.rolloffFactor=.6;sp.connect(pn).connect(bus);pn.connect(rev());
 for(const[f,k]of[[1046.5,.016],[1567.98,.011],[2093,.007],[2637,.004]]){const o=AC.createOscillator(),g=AC.createGain(),l=AC.createOscillator(),lg=AC.createGain();o.frequency.value=f;o.detune.value=(Math.random()-.5)*8;g.gain.value=k;l.frequency.value=.3+Math.random()*.5;lg.gain.value=k*.9;l.connect(lg).connect(g.gain);o.connect(g).connect(sp);o.start();l.start()}
 return{bus,sp,pn}}
function amb(i,t){if(!AC)return;if(!AMB)AMB=ambMake();const lv=sndOn?(i===0?ss(0,7,t):1-ss(8.6,12,t)):0,spv=i===0?ss(15,22,t):1-ss(8,10.2,t);
 if(Math.abs(lv-ambLv)>.01){ambLv=lv;AMB.bus.gain.setTargetAtTime(lv*.9,AC.currentTime,.4)}AMB.sp.gain.setTargetAtTime(spv,AC.currentTime,.3);
 const L=AC.listener,c=lC.position,f=V3(0,0,-1).applyQuaternion(lC.quaternion),u=V3(0,1,0).applyQuaternion(lC.quaternion),P=AMB.pn,X=SPIRIT.x-c.x,Y=SPIRIT.y-3000-c.y,Z=SPIRIT.z-c.z;
 if(L.forwardX){L.positionX.value=0;L.positionY.value=0;L.positionZ.value=0;L.forwardX.value=f.x;L.forwardY.value=f.y;L.forwardZ.value=f.z;L.upX.value=u.x;L.upY.value=u.y;L.upZ.value=u.z}else{L.setPosition(0,0,0);L.setOrientation(f.x,f.y,f.z,u.x,u.y,u.z)}
 if(P.positionX){P.positionX.value=X;P.positionY.value=Y;P.positionZ.value=Z}else P.setPosition(X,Y,Z)}
function ambOff(){if(AMB&&AC){AMB.bus.gain.setTargetAtTime(0,AC.currentTime,.8);ambLv=0}}
function chime(pan){if(!AC||!sndOn)return;const t=AC.currentTime,p=AC.createStereoPanner?AC.createStereoPanner():null;const out=p||master;if(p){p.pan.value=clamp(pan,-1,1);p.connect(master)}
 for(const[fq,k,d]of[[659.25,1,0],[987.77,.6,.12],[1318.5,.35,.24]]){const o=AC.createOscillator(),g=AC.createGain();o.frequency.value=fq;g.gain.setValueAtTime(0,t+d);g.gain.linearRampToValueAtTime(.035*k,t+d+.06);g.gain.exponentialRampToValueAtTime(.0004,t+d+3.4);o.connect(g);g.connect(out);g.connect(rev());o.start(t+d);o.stop(t+d+3.5)}}
function load(i){if(!AC||BUF[i]||i>7)return BUF[i];return BUF[i]=fetch(`audio/d${i}.mp3`).then(r=>r.arrayBuffer()).then(b=>new Promise((ok,ng)=>AC.decodeAudioData(b,ok,ng))).catch(()=>null)}
function voice(buf,off,t){const s=AC.createBufferSource(),g=AC.createGain();s.buffer=buf;s.connect(g).connect(mus);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(1,t+(off>0?1.2:3));s.start(t,off);return{s,g}}
async function cue(i){if(!AC)return;const my=i;const buf=await load(i);load(i+1);if(!buf||bi!==my)return;const t=AC.currentTime;
 if(cur){const o=cur;clearTimeout(o.tm);for(const v of o.vs){v.g.gain.cancelScheduledValues(t);v.g.gain.setValueAtTime(v.g.gain.value,t);v.g.gain.linearRampToValueAtTime(0,t+2.5);v.s.stop(t+2.6)}}
 const me={vs:[],tm:0};cur=me;let off=Math.min(bt,buf.duration-8);
 const next=(st,o)=>{if(cur!==me)return;const v=voice(buf,o,st);me.vs.push(v);if(me.vs.length>2)me.vs.shift();const rem=buf.duration-o;
  /* 終わる6秒前から、曲の8秒目を重ねて続ける */v.g.gain.setValueAtTime(1,st+rem-6);v.g.gain.linearRampToValueAtTime(0,st+rem-.2);me.tm=setTimeout(()=>next(st+rem-6,8),Math.max(0,(st+rem-8-AC.currentTime)*1000))};
 next(t,Math.max(0,off))}
$('#bSnd').onclick=()=>{sndOn=!sndOn;$('#sw').style.opacity=sndOn?1:.15;if(master)master.gain.setTargetAtTime(sndOn?.9:0,AC.currentTime,.3)};

/* ---------- すすめかた ---------- */
let bi=-1,bt=0,run=false;const TLN=['はじめに','第一日|光','第二日|おおぞら','第三日|陸と草木','第四日|日・月・星','第五日|魚と鳥','第六日|獣と人','第七日|安息'];const tl=$('#tl'),dots=tl;
BEATS.forEach((b,k)=>{const e=document.createElement('button');const[d0,n0]=TLN[k].split('|');e.innerHTML=`<em></em><b>${d0}</b>${n0?`<small>${n0}</small>`:''}`;e.setAttribute('aria-label',(b.day||'はじめに')+'へ');e.onclick=()=>{if(!run)return;fadeTo(0);setTimeout(()=>go(k),250)};tl.appendChild(e)});
function go(i){ONCE.clear();GAL.u.uA.value=0;LG.u.uA.value=0;sC.position.set(0,0,0);rig.sq.identity();ROCK.g.visible=false;if(i>1)ambOff();titleCard(false);hush();preN(i);musBase=i===0?.45:1;if(AC){mus.gain.cancelScheduledValues(AC.currentTime);mus.gain.setTargetAtTime(musBase,AC.currentTime,.5)}chapter(i);$('#end').classList.remove('on');big('');bi=i;bt=0;VQ=[];labels(false);const b=BEATS[i];b.enter();cue(i);$('#day').textContent=b.day?b.day+'　'+b.name:b.name;
 [...tl.children].forEach((d,k)=>{d.className=k<i?'done':k===i?'now':'';d.firstChild.style.width=k<i?'100%':'0'});document.body.classList.toggle('fin',false)}
$('#bNext').onclick=()=>{if(bi<BEATS.length-1){fadeTo(0);setTimeout(()=>go(bi+1),300)}};
/* 画面を離れたら一時停止し、戻ったらタップでつづきから（音声も確実に再開） */
let paused=false;const PZ=document.createElement('button');PZ.id='resume';PZ.innerHTML='<span>▶</span>つづきから';document.body.appendChild(PZ);
function unlockAudio(){if(AC&&AC.state!=='running')AC.resume().catch(()=>{})}
['pointerdown','touchend','click'].forEach(e=>addEventListener(e,unlockAudio,{passive:true}));
document.addEventListener('visibilitychange',()=>{if(!run)return;if(document.hidden){paused=true;if(AC)AC.suspend().catch(()=>{});PZ.classList.add('on')}else keepAwake()});
PZ.onclick=()=>{paused=false;PZ.classList.remove('on');unlockAudio();keepAwake();if(cur===null||!cur)cue(bi);vNow=-1};
/* スリープ対策：画面を点けたままにする（Wake Lock）、使えない端末では無音の小さな動画で代用 */
let WL=null;const KV=document.createElement('video');KV.src='audio/keep.mp4';KV.loop=true;KV.muted=true;KV.playsInline=true;KV.setAttribute('playsinline','');KV.style.cssText='position:fixed;width:1px;height:1px;opacity:0;pointer-events:none;left:0;top:0';document.body.appendChild(KV);
async function keepAwake(){try{if('wakeLock' in navigator){if(!WL||WL.released){WL=await navigator.wakeLock.request('screen');WL.addEventListener('release',()=>{WL=null})}return}}catch(e){}KV.play().catch(()=>{})}
$('#again').onclick=()=>{unlockAudio();keepAwake();$('#end').classList.remove('on');STAR.u.uFade.value=1;GAL.u.uA.value=0;go(0)};
$('#go').onclick=async()=>{try{if(typeof DeviceOrientationEvent!=='undefined'&&DeviceOrientationEvent.requestPermission)await DeviceOrientationEvent.requestPermission()}catch(e){}look.on=true;
 audioStart();keepAwake();$('#start').classList.add('off');$('#hud').classList.add('on');tl.classList.add('on');document.body.classList.add('run');run=true;go(0)};
$('#load').textContent='星を読みこんでいます…';loadStars().then(()=>{$('#load').textContent=''}).catch(()=>{$('#load').textContent='星のデータを読みこめませんでした'});

/* ---------- 毎フレーム ---------- */
const clock=new THREE.Clock();
function frame(){const dt=Math.min(clock.getDelta(),.05);const T=clock.elapsedTime;
 EU.uT.value=T;DEEP.u.uT.value=T;PRIM.u.uT.value=T;sunU.uT.value=T;
 if(!run){attract(T)}
 if(run&&bi>=0&&!paused){bt+=dt;const b=BEATS[bi];updVerse(bt);updNote(b,bt);updData(b,bt);tl.children[bi].firstChild.style.width=(clamp(bt/b.dur,0,1)*100).toFixed(2)+'%';
  b.up(bt,dt);if(bt>=b.dur&&bi<BEATS.length-1)go(bi+1)}
 else{/* はじめの画面のうしろ：闇の淵 */const p=V3(0,-3000+6,40-T*.6);rig.lp.copy(p);rig.lq.copy(lookAtQ(p,p.clone().add(V3(0,-1.2,-20))));show({deep:1});DEEP.u.uLI.value=0;fade.style.opacity=.6}
 /* 太陽の向き（地球を照らす） */EU.uSun.value.copy(SD);
 const lq=lookQ();lC.position.copy(rig.lp);lC.quaternion.copy(rig.lq).multiply(lq);
 if(pc.enabled){cC.position.copy(rig.cp);cC.quaternion.copy(rig.cq).multiply(lq);COS.u.uT.value=T;COS.f.uT.value=T}
 if(run&&!(bi>=4&&bi!==5&&bi!==6)&&!(bi===7))rig.sq.copy(rig.lq);sC.quaternion.copy(rig.sq).multiply(lq);
 p2.enabled=lOn>.001;if(lbls.length)drawLabels();if(run&&bi>=0)updHint(BEATS[bi],bt);comp.render();requestAnimationFrame(frame)}
requestAnimationFrame(frame);
/* トップページの背景：天の川銀河とアンドロメダ銀河を、外からゆっくりめぐる */
function attract(T){show({});fadeTo(Math.min(1,T/2.5));lOn=0;STAR.u.uFade.value=0;MW.material.uniforms.k.value=0;GAL.u.uA.value=Math.min(1,T/3);LG.u.uA.value=Math.min(1,T/3)*.8;
 const a=T*.012,R0=52000,p=GAL.C.clone().addScaledVector(GAL.e1,Math.cos(a)*R0).addScaledVector(GAL.e2,Math.sin(a)*R0).addScaledVector(GAL.e3,R0*.42);sC.position.copy(p);rig.sq.copy(lookAtQ(p,GAL.C,GAL.e3))}
/* トップページ：星座盤の目盛り、時計 */
{let t='';for(let i=0;i<120;i++){const a=i*3*PI/180,r0=i%10===0?88:i%5===0?91:93;t+=`<line x1="${(Math.sin(a)*r0).toFixed(2)}" y1="${(-Math.cos(a)*r0).toFixed(2)}" x2="${(Math.sin(a)*94.5).toFixed(2)}" y2="${(-Math.cos(a)*94.5).toFixed(2)}" stroke-width="${i%10===0?.3:.12}"/>`}
 $('#astTicks').innerHTML=t;const sg=['光','空','陸','星','魚','獣','安'];$('#astSigns').innerHTML=sg.map((c,i)=>`<text transform="rotate(${i*360/7}) translate(0 -86)" font-family="Shippori Mincho,serif" font-size="5">${c}</text>`).join('')}
makeClock($('#clock'));
/* 確認用 */window.__o={sunMesh,corona,bloom,lC,earth,rig};window.__dbg={jump(i,t){run=true;$('#start').classList.add('off');$('#hud').classList.add('on');tl.classList.add('on');document.body.classList.add('run');go(i);bt=t;vp.classList.remove('on')},state(){return{bi,bt,stars:!!STAR.pts}}};
