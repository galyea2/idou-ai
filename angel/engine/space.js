/* ============================================================
   宇宙エンジン（space engine）
   地球の地表すれすれから、太陽系・近くの星・天の川銀河・局部銀河群・宇宙の大規模構造まで、
   一つながりで動いて見られる3D宇宙。three.js r170。

   使い方：
     import { createSpace } from './engine/space.js';
     const sp = await createSpace({ canvas: document.querySelector('canvas'), base: './' });
     sp.flyTo('saturn');            // 名前で移動（sp.targets に一覧）
     sp.time.rate = 86400;          // 1秒で1日進む
   しくみ・単位・データの出どころは HANDOFF.md に。
   ============================================================ */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import * as A from './astro.js';
import { buildStars, buildMilkyWaySky } from './stars.js';
import { buildDeepSky, buildCosmicWeb } from './deepsky.js';
import { buildSolar } from './solar.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const len = (v) => Math.hypot(v[0], v[1], v[2]);
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const lerpA = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

export { A as astro };

export async function createSpace({ canvas, base = './', mobile, fov = 55, onProgress = () => {} } = {}) {
  const MOB = mobile ?? (/Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || matchMedia('(pointer:coarse)').matches);
  const R = new THREE.WebGLRenderer({ canvas, antialias: !MOB, logarithmicDepthBuffer: true, powerPreference: 'high-performance' });
  R.setPixelRatio(Math.min(devicePixelRatio, MOB ? 1.6 : 2)); R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.0;
  const px = R.getPixelRatio();

  /* 3つの縮尺の場面を、遠いものから順に重ねて描く（それぞれ奥行きは消してから） */
  const webS = new THREE.Scene(), starS = new THREE.Scene(), solS = new THREE.Scene();
  const webC = new THREE.PerspectiveCamera(fov, 1, 0.01, 5e4);       // 1 = 1Mpc
  const starC = new THREE.PerspectiveCamera(fov, 1, 1e-6, 5e7);      // 1 = 1pc
  const solC = new THREE.PerspectiveCamera(fov, 1, 1e-4, 1e13);      // 1 = 1000km（カメラは常に原点）
  const comp = new EffectComposer(R);
  const pW = new RenderPass(webS, webC), pS = new RenderPass(starS, starC), pP = new RenderPass(solS, solC);
  pS.clear = false; pS.clearDepth = true; pP.clear = false; pP.clearDepth = true;
  const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), 0.55, 0.5, 0.35);
  [pW, pS, pP, bloom, new OutputPass()].forEach(p => comp.addPass(p));
  const CAMS = [webC, starC, solC];
  function resize() { const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight; R.setSize(w, h, false); comp.setSize(w, h); bloom.resolution.set(w / 2, h / 2); CAMS.forEach(c => { c.aspect = w / h; c.updateProjectionMatrix(); }); }
  resize(); addEventListener('resize', resize);

  onProgress('星を読みこんでいます');
  const STAR = await buildStars(starS, base, px);
  const MWS = buildMilkyWaySky(starS, base);
  const { GAL, LG } = buildDeepSky(starS, { mobile: MOB, pxRatio: px });
  const WEB = buildCosmicWeb(webS, { mobile: MOB, pxRatio: px });
  const SOL = buildSolar(solS, base, { mobile: MOB });
  SOL.markers.material.uniforms.uPx.value = px;

  /* ---------- 時間 ---------- */
  const time = { ms: Date.now(), rate: 1, paused: false, get date() { return new Date(this.ms); }, set date(d) { this.ms = +d; }, now() { this.ms = Date.now(); } };

  /* ---------- 行き先（名前で移動できる場所） ---------- */
  const PC = A.PC_AU, Bd = SOL.B;
  const starPos = (idx) => [STAR.pos[idx * 3] * PC, STAR.pos[idx * 3 + 1] * PC, STAR.pos[idx * 3 + 2] * PC];
  const gcAU = GAL.C.toArray().map(v => v * PC), m31AU = LG.M31.toArray().map(v => v * PC);
  const body = (id, name, k = 4, pitch = 0.15) => ({ id, name, group: id === 'sun' ? 'sun' : 'body', center: () => Bd[id].pos, dist: Bd[id].r * k, min: Bd[id].r * 1.02, pitch });
  const targets = [
    body('earth', '地球', 3.4), body('moon', '月', 4), body('sun', '太陽', 6),
    body('mercury', '水星'), body('venus', '金星'), body('mars', '火星'), body('jupiter', '木星', 4.5), body('saturn', '土星', 7, 0.3), body('uranus', '天王星'), body('neptune', '海王星'),
    { id: 'inner', name: '地球の公転', group: 'scale', center: () => [0, 0, 0], dist: 3.2, pitch: 0.75 },
    { id: 'solar', name: '太陽系', group: 'scale', center: () => [0, 0, 0], dist: 85, pitch: 0.6 },
    { id: 'nearby', name: '近くの星々', group: 'scale', center: () => [0, 0, 0], dist: 18 * A.LY_AU, pitch: 0.25 },
    { id: 'orion', name: 'オリオン座の星々', group: 'scale', center: () => starPos(24288), dist: 900 * A.LY_AU, pitch: 0.1, dirFrom: () => [0, 0, 0] },
    { id: 'milkyway', name: '天の川銀河', group: 'scale', center: () => gcAU, dist: 62000 * PC, dirVec: () => GAL.e3.clone().multiplyScalar(0.8).addScaledVector(GAL.e1, -0.45).addScaledVector(GAL.e2, 0.3) },
    { id: 'localgroup', name: '局部銀河群', group: 'scale', center: () => lerpA(gcAU, m31AU, 0.5), dist: 0.68e6 * PC, dirVec: () => GAL.e3.clone().multiplyScalar(0.7).add(V3(...sub(m31AU, gcAU)).normalize().cross(GAL.e3).multiplyScalar(0.7)) },
    { id: 'web', name: '宇宙の大規模構造', group: 'scale', center: () => [0, 0, 0], dist: 900 * A.MPC_AU, pitch: 0.35 },
  ];
  const T = Object.fromEntries(targets.map(t => [t.id, t]));

  /* ---------- 視点：行き先のまわりを回る（ドラッグで回転、ピンチ／ホイールで近づく・離れる） ---------- */
  const view = { target: 'earth', yaw: 0.6, pitch: 0.15, dist: T.earth.dist, fly: null, obs: [0, 0, 0], q: new THREE.Quaternion(), vy: 0, vp: 0 };
  const dirOf = (yaw, pitch) => [Math.cos(pitch) * Math.sin(yaw), Math.sin(pitch), Math.cos(pitch) * Math.cos(yaw)];
  const angOf = (v) => { const l = Math.hypot(v.x, v.y, v.z); return { yaw: Math.atan2(v.x, v.z), pitch: Math.asin(clamp(v.y / l, -1, 1)) }; };
  const minDist = (t) => (t.min || 1e-9);
  /* 縦長の画面（スマホ）では少し引いて、全体が収まるように */
  const fitK = () => { const a = (canvas.clientWidth || innerWidth) / (canvas.clientHeight || innerHeight); return a < 1 ? Math.pow(1 / a, 0.85) : 1; };
  function flyTo(id, { duration } = {}) {
    const t = T[id]; if (!t) return;
    const c0 = currentCenter(), c1 = t.center(), d0 = view.dist, d1 = t.dist * fitK();
    let yaw1 = view.yaw, pitch1 = t.pitch ?? view.pitch;
    if (t.dirVec) { const a = angOf(t.dirVec()); yaw1 = a.yaw; pitch1 = a.pitch; }
    else if (t.dirFrom) { const f = t.dirFrom(), v = sub(c1, f); const a = angOf(V3(-v[0], -v[1], -v[2])); yaw1 = a.yaw; pitch1 = a.pitch; }
    else if (t.group === 'body') { /* 天体には、太陽に照らされた側から近づく */ const s = sub([0, 0, 0], c1), a = angOf(V3(...s)); yaw1 = a.yaw + 0.55; pitch1 = 0.12; }
    let dy = yaw1 - view.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    const span = len(sub(c1, c0)), hump = Math.max(0, Math.log(Math.max(span, 1e-12) / Math.max(d0, d1)) + 0.4);
    const dur = duration ?? clamp(2.2 + Math.abs(Math.log(d1 / d0)) * 0.09 + hump * 0.12, 2.4, 7);
    view.fly = { id, t: 0, dur, c0, cid: view.target, d0, d1, y0: view.yaw, dy, p0: view.pitch, p1: pitch1, hump };
  }
  let centerCache = null;
  function currentCenter() { return centerCache || T[view.target].center(); }

  /* 操作 */
  { const pts = new Map(); let pinch0 = null;
    canvas.style.touchAction = 'none';
    canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch0 = [Math.hypot(a[0] - b[0], a[1] - b[1]), view.dist]; } });
    canvas.addEventListener('pointermove', e => { if (!pts.has(e.pointerId)) return; const p = pts.get(e.pointerId), dx = e.clientX - p[0], dy = e.clientY - p[1]; pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 1) { view.yaw -= dx * 0.005; view.pitch = clamp(view.pitch + dy * 0.005, -1.5, 1.5); view.vy = -dx * 0.005; view.vp = dy * 0.005; }
      else if (pts.size === 2 && pinch0) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); view.dist = clamp(pinch0[1] * pinch0[0] / Math.max(d, 1), minDist(T[view.target]), 1e14); } });
    const up = e => { pts.delete(e.pointerId); if (pts.size < 2) pinch0 = null; };
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('wheel', e => { e.preventDefault(); view.dist = clamp(view.dist * Math.exp(e.deltaY * 0.0015), minDist(T[view.target]), 1e14); }, { passive: false }); }

  /* ---------- 名前の表示（画面の位置を返す。表示はページ側で） ---------- */
  const tv = V3();
  function labels() {
    const out = [], obs = view.obs, dSun = len(obs), H = canvas.clientHeight || innerHeight, W = canvas.clientWidth || innerWidth;
    const put = (id, name, cam, pos, kind, fly) => { tv.copy(pos).project(cam); if (tv.z > 1 || Math.abs(tv.x) > 1.02 || Math.abs(tv.y) > 1.02) return; out.push({ id, name, kind, fly, x: (tv.x + 1) / 2 * W, y: (1 - tv.y) / 2 * H }); };
    if (dSun < 400) for (const n of SOL.ORDER) { const b = Bd[n]; if (n === 'moon' && b.dist > 0.3) continue; if (b.r / b.dist * H / 2 / Math.tan(fov * Math.PI / 360) > 18) continue; put(n, T[n].name, solC, b.grp.position.clone().multiplyScalar(SOL.S), 'body', n); }
    if (dSun > 300 && dSun < 2e8) put('sun', '太陽', starC, V3(), 'star', 'solar');
    if (dSun > 3000 && dSun < 600 * PC) for (const [i, nm] of STAR.names) put('s' + i, nm, starC, V3(STAR.pos[i * 3], STAR.pos[i * 3 + 1], STAR.pos[i * 3 + 2]), 'star');
    const dGC = len(sub(obs, gcAU)) / PC;
    if (dGC > 15000 && dSun < 30 * A.MPC_AU) put('milkyway', '天の川銀河', starC, GAL.C, 'galaxy', 'milkyway');
    if (dGC > 9000 && dGC < 4e5) { put('lmc', '大マゼラン雲', starC, LG.LMC, 'galaxy'); put('smc', '小マゼラン雲', starC, LG.SMC, 'galaxy'); }
    if (dGC > 40000 && dSun < 30 * A.MPC_AU) { put('m31', 'アンドロメダ銀河', starC, LG.M31, 'galaxy', 'localgroup'); put('m33', 'さんかく座銀河', starC, LG.M33, 'galaxy'); }
    if (dSun > 8 * A.MPC_AU) put('lg', '局部銀河群（わたしたち）', webC, V3(), 'galaxy', 'localgroup');
    return out;
  }

  /* ---------- 毎フレーム ---------- */
  let last = performance.now();
  function frame(now = performance.now()) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!time.paused) time.ms += dt * 1000 * time.rate;
    const J = A.jd(new Date(time.ms));
    /* 天体の位置を先に（行き先の中心に使う） */
    SOL.update(J, view.obs, solC, 1);
    centerCache = null;
    let center;
    if (view.fly) { const f = view.fly; f.t += dt / f.dur; const u = clamp(f.t, 0, 1), e = ss(0, 1, u), ce = ss(0.2, 0.8, u);
      const c1 = T[f.id].center(); center = lerpA(f.c0, c1, ce);
      view.dist = Math.exp(Math.log(f.d0) + (Math.log(f.d1) - Math.log(f.d0)) * e + f.hump * Math.sin(Math.PI * u));
      view.yaw = f.y0 + f.dy * e; view.pitch = f.p0 + (f.p1 - f.p0) * e;
      if (u >= 1) { view.fly = null; view.target = f.id; } }
    else { center = T[view.target].center(); view.yaw += view.vy * 0.92 * (view.vy !== 0 ? 1 : 0); view.vy *= 0.9; view.vp *= 0.9;
      if (Math.abs(view.vy) < 1e-5) view.vy = 0; view.pitch = clamp(view.pitch + view.vp * 0.5, -1.5, 1.5); }
    centerCache = center;
    const d = dirOf(view.yaw, view.pitch);
    view.obs = [center[0] + d[0] * view.dist, center[1] + d[1] * view.dist, center[2] + d[2] * view.dist];
    /* カメラの向き：中心を見る（上は天の北） */
    const look = new THREE.Matrix4().lookAt(V3(...d), V3(0, 0, 0), Math.abs(d[1]) > 0.995 ? V3(0, 0, 1) : V3(0, 1, 0));
    view.q.setFromRotationMatrix(look);
    const H = canvas.clientHeight || innerHeight, pxPerRad = H / 2 / Math.tan(fov * Math.PI / 360);
    SOL.update(J, view.obs, solC, pxPerRad);
    for (const c of CAMS) c.quaternion.copy(view.q);
    solC.position.set(0, 0, 0);
    starC.position.set(view.obs[0] / PC, view.obs[1] / PC, view.obs[2] / PC);
    webC.position.set(view.obs[0] / A.MPC_AU, view.obs[1] / A.MPC_AU, view.obs[2] / A.MPC_AU);
    /* 縮尺に合わせて、見せるもの・消すものを切りかえる */
    const dSunPc = len(view.obs) / PC, dGC = len(sub(view.obs, gcAU)) / PC, dMpc = len(view.obs) / A.MPC_AU;
    MWS.u.k.value = 0.9 * (1 - ss(25, 400, dSunPc)); MWS.mesh.visible = MWS.u.k.value > 0.002;
    STAR.u.uFade.value = 1 - ss(2500, 6000, dSunPc);
    GAL.u.uA.value = ss(300, 2500, dSunPc) * (1 - ss(6, 14, dMpc));
    LG.u.uA.value = ss(1500, 25000, dSunPc) * (1 - ss(8, 16, dMpc));
    WEB.u.uA.value = ss(3, 12, dMpc);
    pW.enabled = WEB.u.uA.value > 0.001; pS.clear = !pW.enabled; /* 一番奥の場面が画面を消す役 */ pP.enabled = len(view.obs) < 5e5;
    comp.render();
  }
  function loop(now) { frame(now); requestAnimationFrame(loop); }

  return {
    THREE, renderer: R, scenes: { web: webS, star: starS, solar: solS }, cameras: { web: webC, star: starC, solar: solC },
    stars: STAR, galaxy: GAL, localGroup: LG, solar: SOL, time, view, targets, flyTo, labels, frame,
    start() { last = performance.now(); requestAnimationFrame(loop); },
    jump(id) { const t = T[id]; view.fly = null; view.target = id; view.dist = t.dist * fitK(); if (t.dirVec) Object.assign(view, angOf(t.dirVec())); else if (t.pitch != null) view.pitch = t.pitch; },
    /** 今の位置の情報：太陽・地球からの距離（AU） */
    info() { return { target: view.fly ? null : view.target, flying: !!view.fly, fromSun: len(view.obs), fromEarth: len(sub(view.obs, Bd.earth.pos)), date: time.date }; },
    format: { dist: fmtDist },
  };
}

/** 距離を日本語で（km・天文単位・光年） */
export function fmtDist(au) {
  const km = au * A.AU_KM, ly = au / A.LY_AU;
  if (km < 1e5) return Math.round(km).toLocaleString() + ' km';
  if (km < 1e8) return Math.round(km / 1e4).toLocaleString() + '万 km';
  if (au < 1000) return (au < 10 ? au.toFixed(2) : Math.round(au).toLocaleString()) + ' 天文単位';
  if (ly < 1) return Math.round(au).toLocaleString() + ' 天文単位';
  if (ly < 1e4) return (ly < 10 ? ly.toFixed(1) : Math.round(ly).toLocaleString()) + ' 光年';
  if (ly < 1e8) return (ly / 1e4 < 10 ? (ly / 1e4).toFixed(1) : Math.round(ly / 1e4).toLocaleString()) + '万 光年';
  return (ly / 1e8 < 10 ? (ly / 1e8).toFixed(1) : Math.round(ly / 1e8).toLocaleString()) + '億 光年';
}
