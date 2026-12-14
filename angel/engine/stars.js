/* 本物の恒星（HYG v4.1、109,400個）と、天の川の全天写真（NASA）
   単位：1 = 1パーセク、太陽が原点。明るさは見る位置からの距離で毎フレーム計算（見かけの等級 m = M + 5log10(d) - 5） */
import * as THREE from 'three';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const bvRGB = (bv) => { bv = clamp(bv, -0.4, 2); const T = 4600 * (1 / (0.92 * bv + 1.7) + 1 / (0.92 * bv + 0.62)) / 100;
  const r = T <= 66 ? 255 : 329.7 * Math.pow(T - 60, -0.1332), g = T <= 66 ? 99.47 * Math.log(T) - 161.12 : 288.12 * Math.pow(T - 60, -0.0755), b = T >= 66 ? 255 : T <= 19 ? 0 : 138.52 * Math.log(T - 10) - 305.04;
  const c = (v) => clamp(v, 0, 255) / 255; return [c(r), c(g), c(b)]; };

/** stars.bin（1星14バイト：x,y,z float32 ×3、(絶対等級+12)×8、(B−V+0.5)×100）を読む */
export async function buildStars(scene, base, pxRatio) {
  const [js, bin] = await Promise.all([fetch(base + 'data/stars.json').then(r => r.json()), fetch(base + 'data/stars.bin').then(r => r.arrayBuffer())]);
  const n = js.n, dv = new DataView(bin), pos = new Float32Array(n * 3), aM = new Float32Array(n), aC = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const o = i * 14; pos[i * 3] = dv.getFloat32(o, true); pos[i * 3 + 1] = dv.getFloat32(o + 4, true); pos[i * 3 + 2] = dv.getFloat32(o + 8, true);
    aM[i] = dv.getUint8(o + 12) / 8 - 12; aC.set(bvRGB(dv.getUint8(o + 13) / 100 - 0.5), i * 3); }
  const u = { uExp: { value: 6.3 }, uFade: { value: 1 }, uPx: { value: pxRatio } };
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aM', new THREE.BufferAttribute(aM, 1)); g.setAttribute('aC', new THREE.BufferAttribute(aC, 3));
  const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float aM;attribute vec3 aC;uniform float uExp,uFade,uPx;varying vec3 vC;varying float vB;
     void main(){vec4 mv=modelViewMatrix*vec4(position,1.);float d=max(length(mv.xyz),1e-6);float m=aM+5.*log(d)/2.302585-5.;
      /* 太陽（原点）は太陽系の場面で描くので、200天文単位より内側では星として描かない */
      float I=pow(10.,-.4*(m-uExp))*uFade*max(step(.001,length(position)),step(.001,length(cameraPosition)));
      vB=clamp((I-30.)/300.,0.,1.);float s=clamp(1.5*pow(I,.3),1.3,30.);gl_PointSize=s*uPx*(1.+vB*2.2);
      vC=aC*min(I,1.)+aC*clamp(log(max(I,1.))*.35,0.,3.);gl_Position=projectionMatrix*mv;if(I<.004)gl_Position.w=0.;}`,
    fragmentShader: `varying vec3 vC;varying float vB;void main(){vec2 p=gl_PointCoord-.5;float r=length(p)*2.;
     float core=exp(-r*r*(10.+vB*50.)),halo=exp(-r*3.6)*.3;float sp=vB*(exp(-abs(p.y)*90.)*(1.-smoothstep(0.,.5,abs(p.x)))+exp(-abs(p.x)*90.)*(1.-smoothstep(0.,.5,abs(p.y))))*.8;
     gl_FragColor=vec4(vC*(core+halo+sp)*smoothstep(1.,.7,r),1.);}` });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 1; scene.add(pts);
  return { pts, u, pos, names: js.names };
}

/** 天の川の全天写真（太陽の近くでだけ正しい見え方なので、離れると消える） */
export function buildMilkyWaySky(scene, base) {
  const t = new THREE.TextureLoader().load(base + 'tex/mw.jpg'); t.colorSpace = THREE.SRGBColorSpace;
  const u = { t: { value: t }, k: { value: 0.9 } };
  const MW = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 32), new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, depthWrite: false, depthTest: false,
    vertexShader: 'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.);gl_Position=p.xyww;}',
    fragmentShader: 'uniform sampler2D t;uniform float k;varying vec3 vD;void main(){vec3 d=normalize(vD);float ra=atan(-d.z,d.x);float u=fract(.5+ra/6.2831853);float v=.5+asin(clamp(d.y,-1.,1.))/3.1415927;vec3 c=texture2D(t,vec2(u,v)).rgb;c=pow(c,vec3(1.25))*1.6;gl_FragColor=vec4(c*k,1.);}' }));
  MW.renderOrder = -5; MW.frustumCulled = false; scene.add(MW);
  return { mesh: MW, u };
}
