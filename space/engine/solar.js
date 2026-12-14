/* 太陽系：太陽・8つの惑星・月（今日の本当の位置、本当の大きさ、本当の自転軸）
   単位：1 = 1天文単位（AU）。見る人（カメラ）を原点に置き、天体の位置は毎フレーム「天体 − カメラ」を倍精度で計算して入れる
   （こうすると地球の地表すれすれから海王星の外まで、ぶれずに描ける） */
import * as THREE from 'three';
import * as A from './astro.js';
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const LDV = '#include <common>\n#include <logdepthbuf_pars_vertex>\n', LDF = '#include <logdepthbuf_pars_fragment>\n';
const VERT = LDV + 'varying vec2 vUv;varying vec3 vN,vW;void main(){vUv=uv;vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;\n#include <logdepthbuf_vertex>\n}';
const rAU = (n) => A.RADIUS_KM[n] / A.AU_KM;

export function buildSolar(scene0, base, { mobile = false } = {}) {
  /* 奥行きの精度のため、場面の中は 1 = 1000km で持つ（AUのままだと地表と雲がちらつく） */
  const S = A.AU_KM / 1000, scene = new THREE.Group(); scene.scale.setScalar(S); scene0.add(scene);
  const TL = new THREE.TextureLoader();
  const tex = (f, srgb = true) => { const t = TL.load(base + 'tex/' + f); if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const sunRel = { value: V3() };              // カメラから見た太陽の位置（全天体の光源）
  const B = {};                                  // 天体：{grp, r, pos:[x,y,z] 倍精度AU}
  const seg = mobile ? [96, 64] : [160, 100];

  /* 太陽：表面の模様と周辺減光、まわりの光（コロナ）。遠くからでも光って見えるよう、光の大きさは見かけで決める */
  { const grp = new THREE.Group(); scene.add(grp);
    const u = { t: { value: tex('sun.jpg') }, uT: { value: 0 } };
    const m = new THREE.Mesh(new THREE.SphereGeometry(rAU('sun'), 96, 64), new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT,
      fragmentShader: LDF + 'uniform sampler2D t;uniform float uT;varying vec2 vUv;varying vec3 vN,vW;void main(){\n#include <logdepthbuf_fragment>\nvec3 c=texture2D(t,vUv+vec2(uT*.002,0.)).rgb;float mu=max(dot(normalize(vN),normalize(cameraPosition-vW)),0.);float ld=.35+.65*pow(mu,.55);gl_FragColor=vec4(mix(c*vec3(1.7,1.3,.95),vec3(1.,.97,.9),.45)*ld*2.4,1.);}' }));
    grp.add(m);
    const cu = { uO: { value: 1 } };
    const corona = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: cu, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: LDV + 'varying vec2 vU;void main(){vU=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);\n#include <logdepthbuf_vertex>\n}',
      fragmentShader: LDF + 'uniform float uO;varying vec2 vU;void main(){\n#include <logdepthbuf_fragment>\nfloat r=length(vU);float a=atan(vU.y,vU.x);float g=1.2*exp(-r*r*500.)+.42*exp(-r*20.)+.1*exp(-r*5.5)*(1.+.25*sin(a*7.)*sin(a*3.+1.));g*=smoothstep(1.,.6,r);gl_FragColor=vec4(vec3(1.,.9,.76)*g*uO,1.);}' }));
    corona.onBeforeRender = (r, s, c) => corona.quaternion.copy(c.quaternion); grp.add(corona);
    B.sun = { grp, r: rAU('sun'), mesh: m, corona, cu, u, pos: [0, 0, 0], color: [1, 0.85, 0.55] }; }

  /* 惑星の共通の材質：昼側は太陽の光、夜側は真っ暗、ふちに大気のにじみ */
  const planetMat = (map, atm = [0, 0, 0], atmK = 0) => new THREE.ShaderMaterial({ uniforms: { map: { value: map }, uSun: sunRel, uAtm: { value: new THREE.Color(...atm) }, uAtmK: { value: atmK } }, vertexShader: VERT,
    fragmentShader: LDF + `uniform sampler2D map;uniform vec3 uSun,uAtm;uniform float uAtmK;varying vec2 vUv;varying vec3 vN,vW;void main(){\n#include <logdepthbuf_fragment>\n
     vec3 c=texture2D(map,vUv).rgb;vec3 N=normalize(vN),L=normalize(uSun-vW),V=normalize(cameraPosition-vW);float ndl=dot(N,L);
     float lit=max(ndl,0.)*.92+.002;float rim=pow(1.-max(dot(N,V),0.),2.6)*uAtmK*smoothstep(-.25,.45,ndl);gl_FragColor=vec4(c*lit+uAtm*rim,1.);}` });
  const SPEC = {
    mercury: { tex: 'mercury.jpg', color: [0.75, 0.72, 0.68] },
    venus: { tex: 'venus.jpg', atm: [1, 0.85, 0.55], k: 0.6, color: [1, 0.92, 0.72] },
    mars: { tex: 'mars.jpg', atm: [1, 0.6, 0.4], k: 0.35, color: [1, 0.55, 0.35] },
    jupiter: { tex: 'jupiter.jpg', atm: [1, 0.9, 0.75], k: 0.25, color: [0.95, 0.82, 0.65] },
    saturn: { tex: 'saturn.jpg', atm: [1, 0.92, 0.7], k: 0.25, color: [0.95, 0.86, 0.62] },
    uranus: { tex: 'uranus.jpg', atm: [0.6, 0.9, 1], k: 0.45, color: [0.6, 0.85, 0.92] },
    neptune: { tex: 'neptune.jpg', atm: [0.4, 0.6, 1], k: 0.5, color: [0.45, 0.6, 1] },
  };
  for (const [n, s] of Object.entries(SPEC)) {
    const grp = new THREE.Group(); scene.add(grp);
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(rAU(n), 96, 64), planetMat(tex(s.tex), s.atm || [0, 0, 0], s.k || 0)); grp.add(mesh);
    B[n] = { grp, r: rAU(n), mesh, pos: [0, 0, 0], color: s.color };
  }
  /* 土星の環（内側74,500km〜外側140,220km）。惑星の影が環に落ちる */
  { const rin = 74500 / A.AU_KM, rout = 140220 / A.AU_KM, rs = rAU('saturn');
    const g = new THREE.RingGeometry(rin, rout, 192, 1).rotateX(-Math.PI / 2);
    const m = new THREE.ShaderMaterial({ uniforms: { t: { value: tex('saturn_ring.png') }, uSun: sunRel, uP: { value: V3() }, uR: { value: rs }, rin: { value: rin }, rout: { value: rout } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: LDV + 'varying vec3 vL,vW;void main(){vL=position;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;\n#include <logdepthbuf_vertex>\n}',
      fragmentShader: LDF + `uniform sampler2D t;uniform vec3 uSun,uP;uniform float uR,rin,rout;varying vec3 vL,vW;void main(){\n#include <logdepthbuf_fragment>\n
       float x=(length(vL.xz)-rin)/(rout-rin);vec4 c=texture2D(t,vec2(x,.5));vec3 L=normalize(uSun-vW);
       /* 太陽への光線が土星本体にさえぎられるか */vec3 oc=vW-uP;float b=dot(oc,L),cc=dot(oc,oc)-uR*uR,h=b*b-cc;float sh=(h>0.&&-b-sqrt(h)>0.)?.06:1.;
       gl_FragColor=vec4(c.rgb*1.1*sh,c.a*.95);}` });
    const ring = new THREE.Mesh(g, m); B.saturn.grp.add(ring); B.saturn.ring = m; }

  /* 地球：昼の地表・夜の街あかり・海の照り返し・雲・青い大気 */
  { const grp = new THREE.Group(); scene.add(grp); const r = rAU('earth');
    const u = { tDay: { value: tex(mobile ? 'earth_day_m.jpg' : 'earth_day.jpg') }, tNight: { value: tex(mobile ? 'earth_night_m.jpg' : 'earth_night.jpg') }, tSpec: { value: tex('earth_spec.jpg', false) }, tCl: { value: (() => { const t = tex(mobile ? 'earth_clouds_m.jpg' : 'earth_clouds.jpg', false); t.wrapS = THREE.RepeatWrapping; return t; })() }, uSun: sunRel, uT: { value: 0 } };
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, ...seg), new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT,
      fragmentShader: LDF + `uniform sampler2D tDay,tNight,tSpec,tCl;uniform vec3 uSun;uniform float uT;varying vec2 vUv;varying vec3 vN,vW;void main(){\n#include <logdepthbuf_fragment>\n
       vec3 day=texture2D(tDay,vUv).rgb,night=texture2D(tNight,vUv).rgb;float water=texture2D(tSpec,vUv).r;vec3 N=normalize(vN),L=normalize(uSun-vW),V=normalize(cameraPosition-vW);float ndl=dot(N,L);
       float lit=smoothstep(-.08,.25,ndl)*max(ndl,0.)*1.25+.003;float spec=pow(max(dot(N,normalize(L+V)),0.),320.)*water*smoothstep(0.,.2,ndl)*.3;
       vec3 col=day*lit+spec*vec3(1.,.92,.78)+night*vec3(1.,.8,.55)*1.4*smoothstep(.05,-.18,ndl)*(1.-water);
       /* 雲（地表と同じ面で合成：別の球にすると奥行きの精度でちらつく） */float cl=texture2D(tCl,vUv+vec2(uT,0.)).r*.92;float cll=smoothstep(-.1,.3,ndl)*max(ndl,0.)*1.2+.002;col=mix(col,vec3(.97)*cll,cl);
       col+=vec3(1.,.45,.2)*.06*exp(-abs(ndl)*12.);gl_FragColor=vec4(col,1.);}` })); grp.add(m);

    const at = new THREE.Mesh(new THREE.SphereGeometry(r * 1.025, 96, 64), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide, vertexShader: VERT,
      fragmentShader: LDF + 'uniform vec3 uSun;varying vec2 vUv;varying vec3 vN,vW;void main(){\n#include <logdepthbuf_fragment>\nvec3 N=normalize(vN),V=normalize(cameraPosition-vW),L=normalize(uSun-vW);float f=pow(1.-abs(dot(N,V)),4.);float s=max(dot(N,L)+.3,0.);gl_FragColor=vec4(vec3(.3,.58,1.)*f*s*1.6,1.);}' })); grp.add(at);
    B.earth = { grp, r, mesh: m, u, pos: [0, 0, 0], color: [0.5, 0.7, 1] }; }

  /* 月：満月が平たく明るく見える、月面らしい光の返し方（ロンメル・ゼーリガー則） */
  { const grp = new THREE.Group(); scene.add(grp);
    const m = new THREE.Mesh(new THREE.SphereGeometry(rAU('moon'), 96, 64), new THREE.ShaderMaterial({ uniforms: { t: { value: tex('moon.jpg') }, uSun: sunRel }, vertexShader: VERT,
      fragmentShader: LDF + 'uniform sampler2D t;uniform vec3 uSun;varying vec2 vUv;varying vec3 vN,vW;void main(){\n#include <logdepthbuf_fragment>\nvec3 c=texture2D(t,vUv).rgb;vec3 N=normalize(vN),L=normalize(uSun-vW),V=normalize(cameraPosition-vW);float i=max(dot(N,L),0.),e=max(dot(N,V),0.);float ls=i/(i+e+1e-4)*2.;gl_FragColor=vec4(c*ls*.72+.001,1.);}' })); grp.add(m);
    B.moon = { grp, r: rAU('moon'), mesh: m, pos: [0, 0, 0], color: [0.85, 0.85, 0.82] }; }

  /* 軌道の線（惑星ごと、うっすら） */
  const orbits = new THREE.Group(); scene.add(orbits); const orbitMat = {};
  for (const n of A.PLANET_NAMES) { const pts = A.orbitPoints(n, 2451545 + (Date.now() / 86400000 + 2440587.5 - 2451545), 720), arr = new Float32Array(pts.length * 3); pts.forEach((p, i) => arr.set(p, i * 3));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    const col = (B[n === 'earth' ? 'earth' : n] || {}).color || [1, 1, 1];
    const mat = new THREE.LineBasicMaterial({ color: new THREE.Color(...col).multiplyScalar(0.6), transparent: true, opacity: 0.35, depthWrite: false }); orbitMat[n] = mat;
    orbits.add(new THREE.Line(g, mat)); }
  /* 月の軌道（地球のまわり、ひと月ぶん） */
  const moonOrbit = (() => { const J0 = Date.now() / 86400000 + 2440587.5, arr = new Float32Array(361 * 3); for (let i = 0; i <= 360; i++) arr.set(A.moonGeo(J0 + i / 360 * 27.32), i * 3);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(arr, 3)); const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0x8a8a90, transparent: true, opacity: 0.3, depthWrite: false })); scene.add(l); return l; })();

  /* 遠くて小さく見える天体は、光る点で位置を示す */
  const ORDER = ['sun', 'mercury', 'venus', 'earth', 'moon', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'];
  const mp = new Float32Array(ORDER.length * 3), mc = new Float32Array(ORDER.length * 3), ma = new Float32Array(ORDER.length);
  ORDER.forEach((n, i) => mc.set(B[n].color, i * 3));
  const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(mp, 3)); mg.setAttribute('color', new THREE.BufferAttribute(mc, 3)); mg.setAttribute('aA', new THREE.BufferAttribute(ma, 1));
  const markers = new THREE.Points(mg, new THREE.ShaderMaterial({ uniforms: { uPx: { value: 1 } }, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute vec3 color;attribute float aA;uniform float uPx;varying vec3 vC;varying float vA;void main(){vC=color;vA=aA;gl_PointSize=6.*uPx;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);if(aA<.01)gl_Position.w=0.;}',
    fragmentShader: 'varying vec3 vC;varying float vA;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vC*vA*(exp(-r*r*5.)+.25*exp(-r*2.))*smoothstep(1.,.6,r),1.);}' }));
  markers.frustumCulled = false; scene.add(markers);

  const tmpM = new THREE.Matrix4(), X = V3(), P = V3(), Z = V3();
  /** 自転：北極の向き p と、本初子午線の向き x から姿勢を作る（球の経度0°がx、北がp） */
  const orient = (grp, p, x) => { Z.crossVectors(x, p); tmpM.makeBasis(x, p, Z); grp.quaternion.setFromRotationMatrix(tmpM); };
  const eqV = (ra, de) => V3(...A.eqArr(ra, de));

  /** 毎フレーム：J＝ユリウス日、obs＝カメラの位置（太陽中心、倍精度AU）、cam＝カメラ、pxPerRad＝1ラジアンあたりの画素数 */
  function update(J, obs, cam, pxPerRad) {
    const d = J - 2451545;
    for (const n of ['mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune']) B[n].pos = A.planetPos(n, J);
    const emb = A.planetPos('earth', J), mg2 = A.moonGeo(J), k = 1 / 82.3;
    B.earth.pos = [emb[0] - mg2[0] * k, emb[1] - mg2[1] * k, emb[2] - mg2[2] * k];
    B.moon.pos = [B.earth.pos[0] + mg2[0], B.earth.pos[1] + mg2[1], B.earth.pos[2] + mg2[2]];
    for (const n of ORDER) { const b = B[n]; b.grp.position.set(b.pos[0] - obs[0], b.pos[1] - obs[1], b.pos[2] - obs[2]); b.dist = b.grp.position.length(); }
    sunRel.value.copy(B.sun.grp.position).multiplyScalar(S);
    /* 自転の向き */
    for (const [n, r] of Object.entries(A.ROT)) { if (!B[n]) continue; const p = eqV(r[0], r[1]).normalize(), node = eqV(r[0] + 90, 0).normalize(), W = (r[2] + r[3] * d) * A.D2R;
      X.copy(node).multiplyScalar(Math.cos(W)).add(P.crossVectors(p, node).multiplyScalar(Math.sin(W))); orient(B[n].grp, p, X); }
    { const g = A.gmst(J); orient(B.earth.grp, V3(0, 1, 0), V3(Math.cos(g), 0, -Math.sin(g))); B.earth.u.uT.value = (d * 0.004) % 1; }
    { const toE = V3(B.earth.pos[0] - B.moon.pos[0], B.earth.pos[1] - B.moon.pos[1], B.earth.pos[2] - B.moon.pos[2]).normalize(), up = V3(0, 1, 0); const x = toE, p = up.clone().addScaledVector(x, -up.dot(x)).normalize(); orient(B.moon.grp, p, x); }
    B.sun.u.uT.value = d;
    if (B.saturn.ring) { B.saturn.ring.uniforms.uP.value.copy(B.saturn.grp.position).multiplyScalar(S); B.saturn.ring.uniforms.uR.value = B.saturn.r * S; }
    /* 太陽の光の輪：見かけの大きさを一定以上に。200AUより遠くでは恒星の点に引きつぐ */
    { const s = B.sun, dist = s.dist; s.corona.scale.setScalar(Math.max(s.r * 14, dist * 0.05)); s.cu.uO.value = 1 - smoothstep(150, 260, dist); }
    orbits.position.copy(B.sun.grp.position);
    moonOrbit.position.copy(B.earth.grp.position);
    const dSun = Math.hypot(...obs);
    let near = 1e9; for (const n of ORDER) if (n !== 'sun') near = Math.min(near, B[n].dist / B[n].r);
    const nearK = smoothstep(60, 400, near);
    for (const n in orbitMat) orbitMat[n].opacity = 0.32 * nearK * (1 - smoothstep(300, 1500, dSun)) * (n === 'mercury' || n === 'venus' || n === 'earth' || n === 'mars' ? 1 - smoothstep(40, 120, dSun) : 1);
    moonOrbit.material.opacity = 0.3 * (1 - smoothstep(0.02, 0.1, B.earth.dist));
    ORDER.forEach((n, i) => { const b = B[n], px = b.r / Math.max(b.dist, 1e-12) * pxPerRad; mp.set([b.grp.position.x, b.grp.position.y, b.grp.position.z], i * 3);
      let a = (1 - smoothstep(2, 6, px)) * (1 - smoothstep(200, 400, dSun));
      if (n === 'moon') a *= 1 - smoothstep(0.03, 0.2, B.earth.dist); if (n === 'sun') a *= 0;
      ma[i] = a; });
    mg.attributes.position.needsUpdate = true; mg.attributes.aA.needsUpdate = true;
  }
  return { B, ORDER, update, markers, S };
}
function smoothstep(a, b, x) { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
