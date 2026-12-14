/* 銀河と宇宙の大規模構造
   - 天の川銀河：中心（いて座A*）と銀河北極の本当の向き、太陽は中心から8.2kpc。4本腕・巻き角12.5°
   - 局部銀河群：アンドロメダ（M31）・さんかく座（M33）・大小マゼラン雲を、実際の方向・距離・傾きで
   - その先の遠い銀河、さらに外側の「銀河の網」（宇宙の大規模構造：形は観測の統計にもとづく模型）
   単位：1 = 1パーセク（大規模構造だけ 1 = 1メガパーセク） */
import * as THREE from 'three';
import { eqArr, D2R } from './astro.js';
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI;
const eq = (ra, de) => V3(...eqArr(ra, de));
const rng = (seed) => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const gaussOf = (rnd) => () => { let v = 0; for (let i = 0; i < 4; i++) v += rnd(); return (v - 2) / 0.58; };

/** 空の向き（赤経・赤緯・位置角・傾き）から、銀河の円盤の向き（e1,e2,e3＝円盤の法線）を作る */
export function skyFrame(ra, dec, pa, inc) {
  const L = eq(ra, dec).normalize(), NP = V3(0, 1, 0), N = NP.clone().addScaledVector(L, -NP.dot(L)).normalize(), r = ra * D2R, E = V3(-Math.sin(r), 0, -Math.cos(r)).normalize();
  const e1 = N.clone().multiplyScalar(Math.cos(pa * D2R)).addScaledVector(E, Math.sin(pa * D2R)).normalize(), e3 = L.clone().negate().applyAxisAngle(e1, inc * D2R).normalize();
  return { e1, e2: V3().crossVectors(e3, e1), e3, L };
}

/** 渦巻き銀河（星・にじむ光・暗い塵の帯の3層） */
export function makeGalaxy(scene, o) {
  const { C, e1, e2, e3, s = 1, u, N, arms = 4, pitch = 12.5, bar = 0.45, seed = 7, r0 = 1600, rMax = 15000, ring = 0 } = o;
  const rnd = rng(seed), gauss = gaussOf(rnd);
  const P = (x, y, z) => C.clone().addScaledVector(e1, -x * s).addScaledVector(e2, y * s).addScaledVector(e3, z * s);
  const armTh = (arm, r) => arm * 2 * PI / arms + Math.log(r / r0) / Math.tan(pitch * D2R);
  /* 遠くから見ると点が画素より小さくなる：そのぶん明るさを面積比で下げる（遠い銀河ほど暗く、本物の見え方に近い） */
  const VS = (k, mx) => `attribute float sz;attribute vec3 color;uniform float uA,uPx;varying vec3 vC;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);float raw=sz*${(900 * s).toFixed(1)}/-mv.z,ps=clamp(raw,.9,${mx});vC=color*uA*${k}*clamp(raw*raw/(ps*ps)*60.,.0,1.);gl_PointSize=ps*uPx;gl_Position=projectionMatrix*mv;if(uA<.002)gl_Position.w=0.;}`;
  const add = (k, mx) => new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, vertexShader: VS(k, mx),
    fragmentShader: 'varying vec3 vC;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vC*exp(-r*r*4.)*smoothstep(1.,.8,r),1.);}' });
  const out = [];
  function layer(n, gen, mat) {
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), sz = new Float32Array(n);
    for (let i = 0; i < n; i++) { const [r, th, z, c, size] = gen(); const p = P(Math.cos(th) * r, Math.sin(th) * r, z); pos.set([p.x, p.y, p.z], i * 3); col.set(c, i * 3); sz[i] = size; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('sz', new THREE.BufferAttribute(sz, 1));
    const p = new THREE.Points(g, mat); p.frustumCulled = false; scene.add(p); out.push(p); return p;
  }
  const bulge = () => { const r = Math.abs(gauss()) * 800 + rnd() * 250, th = rnd() * PI * 2, b = 1 + bar * Math.cos(2 * (th - 0.45)) * 1.6; return [r * b * 0.75, th, gauss() * 240 * (1 - r / 2400)]; };
  const armPt = (sp) => { if (ring && rnd() < ring) { const r = 10000 + gauss() * 900; return [r, rnd() * PI * 2, gauss() * 90]; } const arm = (rnd() * arms) | 0, r = r0 + Math.pow(rnd(), 0.9) * (rMax - r0); return [r, armTh(arm, r) + gauss() * sp * (1 + r / 16000), gauss() * (110 + r * 0.008)]; };
  layer(N, () => { const k = rnd(); if (k < 0.2) { const [r, th, z] = bulge(); return [r, th, z, [1, 0.8, 0.55].map(v => v * (0.7 + rnd() * 0.5)), 12]; }
    if (k < 0.8) { const [r, th, z] = armPt(0.2), hot = rnd() < 0.05; return [r, th, z, hot ? [1, 0.5, 0.65] : rnd() < 0.6 ? [0.66, 0.78, 1] : [1, 0.94, 0.84], hot ? 16 : 10]; }
    const r = Math.pow(rnd(), 0.6) * rMax * 1.03, th = rnd() * PI * 2; return [r, th, gauss() * 300, [0.9, 0.85, 0.78], 9]; }, add('.16', '3.'));
  layer(Math.round(N / 26), () => { if (rnd() < 0.3) { const [r, th, z] = bulge(); return [r, th, z * 0.8, [1, 0.8, 0.55], 380]; } const [r, th, z] = armPt(0.16); return [r, th, z, rnd() < 0.15 ? [1, 0.55, 0.7] : [0.7, 0.78, 1], 300]; }, add('.022', '220.'));
  const dust = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, depthTest: false, blending: THREE.NormalBlending, vertexShader: VS('1.', '220.'),
    fragmentShader: 'varying vec3 vC;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(.02,.012,.008),exp(-r*r*3.)*.22*vC.r*smoothstep(1.,.8,r));}' });
  layer(Math.round(N / 30), () => { if (ring && rnd() < ring) return [10000 + gauss() * 500, rnd() * PI * 2, gauss() * 40, [1, 1, 1], 170]; const arm = (rnd() * arms) | 0, r = Math.max(r0 * 1.3, 2200) + Math.pow(rnd(), 1.1) * (rMax * 0.75); return [r, armTh(arm, r) - 0.13 + gauss() * 0.05, gauss() * 40, [1, 1, 1], 170]; }, dust).renderOrder = 2;
  return out;
}

/** 不規則な小さな銀河（マゼラン雲） */
export function makeIrr(scene, o) {
  const { C, e1, e2, e3, s = 1, u, N, seed = 3 } = o, rnd = rng(seed), g = gaussOf(rnd);
  const cl = [...Array(9)].map(() => [g() * 1.6, g() * 1.1, 0.3 + rnd()]), pos = new Float32Array(N * 3), col = new Float32Array(N * 3), sz = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    let x, y, c; const k = rnd();
    if (k < 0.45) { x = g() * 1.7; y = g() * 0.45; c = [1, 0.88, 0.7]; }
    else if (k < 0.75) { const q = cl[(rnd() * cl.length) | 0]; x = q[0] + g() * 0.35 * q[2]; y = q[1] + g() * 0.35 * q[2]; c = rnd() < 0.3 ? [1, 0.5, 0.65] : [0.7, 0.8, 1]; }
    else { x = g() * 2.4; y = g() * 2; c = [0.9, 0.86, 0.8]; }
    const p = C.clone().addScaledVector(e1, x * 1000 * s).addScaledVector(e2, y * 1000 * s).addScaledVector(e3, g() * 300 * s); pos.set([p.x, p.y, p.z], i * 3); col.set(c, i * 3); sz[i] = 10;
  }
  const gm = new THREE.BufferGeometry(); gm.setAttribute('position', new THREE.BufferAttribute(pos, 3)); gm.setAttribute('color', new THREE.BufferAttribute(col, 3)); gm.setAttribute('sz', new THREE.BufferAttribute(sz, 1));
  const p = new THREE.Points(gm, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float sz;attribute vec3 color;uniform float uA,uPx;varying vec3 vC;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);float raw=sz*900./-mv.z,ps=clamp(raw,.9,3.);vC=color*uA*.12*clamp(raw*raw/(ps*ps)*60.,0.,1.);gl_PointSize=ps*uPx;gl_Position=projectionMatrix*mv;if(uA<.002)gl_Position.w=0.;}`,
    fragmentShader: 'varying vec3 vC;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vC*exp(-r*r*4.)*smoothstep(1.,.8,r),1.);}' }));
  p.frustumCulled = false; scene.add(p); return p;
}

/** 天の川銀河＋局部銀河群＋遠方の銀河（1 = 1pc、太陽が原点） */
export function buildDeepSky(scene, { mobile = false, pxRatio = 1 } = {}) {
  const GAL = { u: { uA: { value: 0 }, uPx: { value: pxRatio } } }, LG = { u: { uA: { value: 0 }, uPx: GAL.u.uPx } };
  const gc = eq(266.405, -28.936).normalize(), ngp = eq(192.859, 27.128).normalize();
  const e3 = ngp, e1 = gc.clone().addScaledVector(e3, -gc.dot(e3)).normalize(), e2 = V3().crossVectors(e3, e1);
  const C = e1.clone().multiplyScalar(8200); Object.assign(GAL, { C, e1, e2, e3 });
  makeGalaxy(scene, { C, e1, e2, e3, u: GAL.u, N: mobile ? 110000 : 240000 });
  const a = skyFrame(10.6847, 41.2690, 38, 77); LG.M31 = a.L.clone().multiplyScalar(765000);
  makeGalaxy(scene, { C: LG.M31, e1: a.e1, e2: a.e2, e3: a.e3, s: 1.45, u: LG.u, N: mobile ? 60000 : 120000, arms: 2, pitch: 9, bar: 0.15, seed: 31, r0: 2500, ring: 0.3 });
  const b = skyFrame(23.4621, 30.6599, 23, 55); LG.M33 = b.L.clone().multiplyScalar(840000);
  makeGalaxy(scene, { C: LG.M33, e1: b.e1, e2: b.e2, e3: b.e3, s: 0.5, u: LG.u, N: mobile ? 15000 : 30000, arms: 2, pitch: 24, bar: 0, seed: 53, r0: 900 });
  const l = skyFrame(80.894, -69.756, 150, 35); LG.LMC = l.L.clone().multiplyScalar(49970);
  makeIrr(scene, { C: LG.LMC, e1: l.e1, e2: l.e2, e3: l.e3, s: 1.6, u: GAL.u, N: mobile ? 14000 : 30000, seed: 5 });
  const m = skyFrame(13.187, -72.829, 45, 65); LG.SMC = m.L.clone().multiplyScalar(62440);
  makeIrr(scene, { C: LG.SMC, e1: m.e1, e2: m.e2, e3: m.e3, s: 0.9, u: GAL.u, N: mobile ? 7000 : 15000, seed: 17 });
  /* そのむこうの、数えきれない遠くの銀河（2.2〜3.4Mpcの殻） */
  { const rnd = rng(91), n = mobile ? 2500 : 5000, pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const z = rnd() * 2 - 1, an = rnd() * PI * 2, r = Math.sqrt(1 - z * z), d = 2.2e6 + rnd() * 1.2e6; pos.set([Math.cos(an) * r * d, z * d, Math.sin(an) * r * d], i * 3); const w = 0.35 + Math.pow(rnd(), 3) * 1.6; col.set(rnd() < 0.5 ? [w, w * 0.86, w * 0.7] : [w * 0.85, w * 0.9, w], i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const p = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: LG.u, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
      vertexShader: 'attribute vec3 color;uniform float uA,uPx;varying vec3 vC;void main(){vC=color*uA*.5;gl_PointSize=1.6*uPx;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);if(uA<.002)gl_Position.w=0.;}',
      fragmentShader: 'varying vec3 vC;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vC*exp(-r*r*3.),1.);}' }));
    p.frustumCulled = false; scene.add(p); LG.far = p; }
  return { GAL, LG };
}

/** 宇宙の大規模構造（1 = 1Mpc、局部銀河群が原点）。銀河団（結び目）と、それをつなぐフィラメント */
export function buildCosmicWeb(scene, { mobile = false, pxRatio = 1, R = 300 } = {}) {
  const u = { uA: { value: 0 }, uPx: { value: pxRatio } };
  const rnd = rng(11), g1 = gaussOf(rnd), g3 = () => V3(g1(), g1(), g1());
  const inS = () => { let p; do { p = V3(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1); } while (p.lengthSq() > 1); return p; };
  const K = mobile ? 180 : 240, nodes = [{ p: V3(), m: 0.2 }];
  for (let i = 1; i < K; i++) nodes.push({ p: inS().multiplyScalar(R * 1.02), m: 0.12 + Math.pow(rnd(), 3) });
  const edges = [], has = new Set();
  for (let i = 0; i < K; i++) { const d = nodes.map((n, j) => [n.p.distanceTo(nodes[i].p), j]).sort((a, b) => a[0] - b[0]);
    for (let q = 1; q <= 3; q++) { const [dd, j] = d[q]; const key = Math.min(i, j) + '_' + Math.max(i, j); if (dd < R * 0.5 && !has.has(key)) { has.add(key); edges.push([i, j]); } } }
  const N = mobile ? 70000 : 170000, P = new Float32Array(N * 3), Cc = new Float32Array(N * 3), B = new Float32Array(N), v = V3();
  for (let i = 0; i < N; i++) { const k = rnd(); let c, b;
    if (k < 0.3) { let n; for (let a = 0; a < 6; a++) { n = nodes[(rnd() * K) | 0]; if (rnd() < n.m) break; } const r = Math.pow(Math.abs(g1()), 1.5) * (2.5 + 10 * n.m); v.copy(n.p).addScaledVector(inS().normalize(), r); c = rnd() < 0.75 ? [1, 0.82, 0.62] : [0.85, 0.88, 1]; b = 0.55 + rnd() * 0.9; }
    else if (k < 0.9) { const [a, z] = edges[(rnd() * edges.length) | 0], t = rnd(); v.copy(nodes[a].p).lerp(nodes[z].p, t).addScaledVector(g3(), 2 + 3.5 * Math.sin(PI * t)); c = rnd() < 0.55 ? [0.72, 0.8, 1] : [1, 0.93, 0.82]; b = 0.4 + rnd() * 0.7; }
    else { v.copy(inS()).multiplyScalar(R); c = [0.8, 0.82, 0.9]; b = 0.25 + rnd() * 0.4; }
    P.set([v.x, v.y, v.z], i * 3); Cc.set(c, i * 3); B[i] = b; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(Cc, 3)); g.setAttribute('aB', new THREE.BufferAttribute(B, 1));
  /* 局部銀河群のまわり（4Mpc以内）は本物の銀河を見せるので、模型は消しておく */
  const pts = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec3 color;attribute float aB;uniform float uA,uPx;varying vec3 vC;varying float vS;
     void main(){vec4 mv=modelViewMatrix*vec4(position,1.);float d=max(-mv.z,.05);float edge=(1.-smoothstep(.84,1.02,length(position)/${R}.))*smoothstep(4.,9.,length(position));
      float I=aB*edge*clamp(26./d,.3,3.)*uA;vC=color*I*.55;vS=clamp(520./d,1.,7.);gl_PointSize=vS*uPx;gl_Position=projectionMatrix*mv;if(I<.004)gl_Position.w=0.;}`,
    fragmentShader: 'varying vec3 vC;varying float vS;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vC*exp(-r*r*(vS<2.?2.:4.5))*smoothstep(1.,.75,r),1.);}' }));
  pts.frustumCulled = false; scene.add(pts);
  const M = mobile ? 7000 : 14000, Q = new Float32Array(M * 3);
  for (let i = 0; i < M; i++) { if (rnd() < 0.35) { const n = nodes[(rnd() * K) | 0]; v.copy(n.p).addScaledVector(g3(), 4 + 9 * n.m); } else { const [a, z] = edges[(rnd() * edges.length) | 0]; v.copy(nodes[a].p).lerp(nodes[z].p, rnd()).addScaledVector(g3(), 4); } Q.set([v.x, v.y, v.z], i * 3); }
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(Q, 3));
  const gas = new THREE.Points(gg, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform float uA,uPx;varying float vI;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);float d=max(-mv.z,.05);vI=uA*(1.-smoothstep(.8,1.,length(position)/${R}.))*smoothstep(4.,9.,length(position));gl_PointSize=clamp(5200./d,2.,110.)*uPx;gl_Position=projectionMatrix*mv;if(vI<.002)gl_Position.w=0.;}`,
    fragmentShader: 'varying float vI;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(.36,.42,1.)*exp(-r*r*3.)*smoothstep(1.,.7,r)*vI*.022,1.);}' }));
  gas.frustumCulled = false; scene.add(gas);
  return { u, R };
}
