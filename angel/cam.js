/* ============================================================
   天使の目（地球のどこかの上空・地上から見るためのカメラ）
   宇宙エンジン（engine/）は書きかえずに、その上に足す部品。
   ・場所は「緯度・経度・高さ(km)・向き(北から時計回り)・見下ろす角度」で指定
   ・地球の自転に合わせて動くので、いつも同じ土地の上にいられる
   ・宇宙の大きな場面（銀河など）はエンジンの flyTo のまま、地球に来たらこちらに切りかえる
   ============================================================ */
import * as THREE from 'three';
import { astro as A } from './engine/space.js';

const RE = 6371, D = Math.PI / 180, V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const angLerp = (a, b, t) => { let d = b - a; d = Math.atan2(Math.sin(d), Math.cos(d)); return a + d * t; };

/** 緯度・経度 → 地球に固定した向き（エンジンの地球の球：経度0°が+X、東経90°が−Z、北が+Y） */
export const localDir = (lat, lon) => V3(Math.cos(lat * D) * Math.cos(lon * D), Math.sin(lat * D), -Math.cos(lat * D) * Math.sin(lon * D));

/** 地点から、ある向き(北から時計回り)へ km だけ進んだ地点 */
export function offsetGeo(lat, lon, headDeg, km) {
  const d = km / RE, h = headDeg * D, la = lat * D, lo = lon * D;
  const la2 = Math.asin(Math.sin(la) * Math.cos(d) + Math.cos(la) * Math.sin(d) * Math.cos(h));
  const lo2 = lo + Math.atan2(Math.sin(h) * Math.sin(d) * Math.cos(la), Math.cos(d) - Math.sin(la) * Math.sin(la2));
  return [la2 / D, lo2 / D];
}

export function makeGeoCam(sp) {
  const E = sp.solar.B.earth, S = sp.solar.S;
  /* エンジンの行き先の一つ（オリオン座）を、自由に動かせるカメラの置き場として借りる */
  const T = sp.targets.find(t => t.id === 'orion'); delete T.dirFrom; delete T.dirVec; T.name = '';
  const st = { on: false, cur: { lat: 31, lon: 47, alt: 800, head: 0, pitch: -40 }, fly: null, look: { h: 0, p: 0 }, posAU: [0, 0, 0], q: new THREE.Quaternion(), wq: new THREE.Quaternion(), U: V3(), N: V3(), Ea: V3() };
  const m4 = new THREE.Matrix4(), f = V3(), r = V3(), u = V3();

  /** 今の姿勢（cur）から、カメラの位置（太陽中心AU）と向きを計算する */
  function pose() {
    const c = st.cur; st.wq.copy(E.grp.quaternion);
    const U = st.U.copy(localDir(c.lat, c.lon)).applyQuaternion(st.wq);
    const Ea = st.Ea.set(-Math.sin(c.lon * D), 0, -Math.cos(c.lon * D)).applyQuaternion(st.wq);
    const N = st.N.crossVectors(U, Ea);
    const k = (RE + c.alt) / A.AU_KM;
    st.posAU = [E.pos[0] + U.x * k, E.pos[1] + U.y * k, E.pos[2] + U.z * k];
    const h = (c.head + st.look.h) * D, p = clamp(c.pitch + st.look.p, -89.5, 89.5) * D;
    f.copy(N).multiplyScalar(Math.cos(h)).addScaledVector(Ea, Math.sin(h)).multiplyScalar(Math.cos(p)).addScaledVector(U, Math.sin(p)).normalize();
    r.copy(Ea).multiplyScalar(Math.cos(h)).addScaledVector(N, -Math.sin(h)).normalize();
    u.crossVectors(r, f).normalize();
    m4.makeBasis(r, u, f.clone().negate()); st.q.setFromRotationMatrix(m4);
  }
  T.center = () => { if (!st.on) return [0, 0, 0]; pose(); return st.posAU; };
  T.dist = 1e-12; T.min = 1e-13;
  const hook = (rr, s, cam) => { if (!st.on) return; cam.quaternion.copy(st.q); cam.updateMatrixWorld(); };
  for (const k of ['solar', 'star', 'web']) sp.scenes[k].onBeforeRender = hook;

  /** 場所の指定（place: [緯度,経度]、alt: 高さkm、back: 何km手前から見るか、head: 向き、pitch: 見下ろす角度） */
  function resolve(v) {
    /* 縦長の画面（スマホ）では横がせまいので、高いところから見るときは少し引く */
    const asp = innerWidth / innerHeight, k = (v.alt ?? 700) > 20 && asp < 1 ? Math.pow(1 / asp, 0.7) : 1;
    v = { ...v, alt: (v.alt ?? 700) * k, back: v.back ? v.back * k : v.back };
    const head = v.head ?? 0, alt = v.alt;
    let lat = v.place[0], lon = v.place[1], pitch = v.pitch;
    if (v.back) { [lat, lon] = offsetGeo(lat, lon, head + 180, v.back); if (pitch == null) pitch = -Math.atan2(alt, v.back) / D; }
    return { lat, lon, alt, head, pitch: pitch ?? -89 };
  }

  /** そこへ飛ぶ（高いところを通ってなめらかに） */
  function flyTo(v, dur) {
    const b = resolve(v), a = { ...st.cur };
    const pa = localDir(a.lat, a.lon), pb = localDir(b.lat, b.lon), ang = Math.acos(clamp(pa.dot(pb), -1, 1));
    const hump = Math.max(0, Math.log(1 + ang * RE / (Math.max(a.alt, b.alt) + 150))) * 0.95;
    dur = dur ?? clamp(2.6 + hump * 1.4 + Math.abs(Math.log((b.alt + 1) / (a.alt + 1))) * 0.25, 2.2, 8);
    st.look.h = 0; st.look.p = 0;
    return new Promise(res => { st.fly = { a, b, pa, pb, ang, hump, t: 0, dur, res }; });
  }
  function jump(v) { st.fly = null; st.cur = resolve(v); st.look.h = 0; st.look.p = 0; }

  function tick(dt) {
    const F = st.fly; if (!F) return;
    F.t += dt / F.dur; const t = clamp(F.t, 0, 1), e = ss(0, 1, t), ce = ss(0.12, 0.88, t), bump = Math.sin(Math.PI * t);
    let p = F.pa.clone(); if (F.ang > 1e-6) { const s = Math.sin(F.ang); p = F.pa.clone().multiplyScalar(Math.sin((1 - ce) * F.ang) / s).addScaledVector(F.pb, Math.sin(ce * F.ang) / s); }
    const c = st.cur;
    c.lat = Math.asin(clamp(p.y, -1, 1)) / D; c.lon = Math.atan2(-p.z, p.x) / D;
    c.alt = Math.exp(Math.log(F.a.alt + 1) + (Math.log(F.b.alt + 1) - Math.log(F.a.alt + 1)) * e + F.hump * bump) - 1;
    const down = Math.min(1, F.hump * 1.2) * bump;
    c.pitch = (F.a.pitch + (F.b.pitch - F.a.pitch) * e) * (1 - down) + -89 * down;
    c.head = angLerp(F.a.head * D, F.b.head * D, e) / D;
    if (t >= 1) { st.cur = { ...F.b }; st.fly = null; F.res(); }
  }

  /** エンジンの視点（宇宙から地球を見ている）を、そのままこのカメラに引きつぐ */
  function takeOver() {
    const o = sp.view.obs, rel = V3(o[0] - E.pos[0], o[1] - E.pos[1], o[2] - E.pos[2]);
    const alt = rel.length() * A.AU_KM - RE, l = rel.normalize().applyQuaternion(E.grp.quaternion.clone().invert());
    st.cur = { lat: Math.asin(clamp(l.y, -1, 1)) / D, lon: Math.atan2(-l.z, l.x) / D, alt, head: 0, pitch: -89 };
    st.on = true; sp.view.fly = null; sp.view.target = 'orion'; sp.view.dist = 1e-12; sp.view.vy = sp.view.vp = 0;
  }
  /** このカメラから、エンジンの視点（地球のまわり）に戻す */
  function release() {
    pose(); const o = st.posAU, rel = [o[0] - E.pos[0], o[1] - E.pos[1], o[2] - E.pos[2]], L = Math.hypot(...rel);
    st.on = false; sp.view.target = 'earth'; sp.view.dist = L; sp.view.yaw = Math.atan2(rel[0], rel[2]); sp.view.pitch = Math.asin(rel[1] / L);
  }

  /** 地点（緯度・経度・高さkm）が画面のどこに見えるか。地球の裏側なら null */
  const pv = V3();
  function project(lat, lon, h = 0) {
    if (!st.on) return null;
    const U = localDir(lat, lon).applyQuaternion(E.grp.quaternion);
    const k = (RE + h) / 1000;
    pv.set(E.grp.position.x * S + U.x * k, E.grp.position.y * S + U.y * k, E.grp.position.z * S + U.z * k);
    const toCam = pv.clone().negate(); if (h < 50 && toCam.dot(U) < 0) return null;
    const cam = sp.cameras.solar; cam.updateMatrixWorld();
    const q = pv.clone().project(cam); if (q.z > 1) return null;
    const W = innerWidth, H = innerHeight;
    return { x: (q.x + 1) / 2 * W, y: (1 - q.y) / 2 * H, front: Math.abs(q.x) < 1.3 && Math.abs(q.y) < 1.3 };
  }

  /** 恒星（データの番号）が画面のどこに見えるか */
  const sv = V3();
  function projectStar(i) {
    const P = sp.stars.pos, cam = sp.cameras.star; cam.updateMatrixWorld();
    sv.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); const dir = sv.clone().sub(cam.position);
    sv.project(cam); if (sv.z > 1) return null;
    /* 地球の地平線より下なら見えない */
    const U = st.U; if (st.on && dir.normalize().dot(U) < 0.02) return null;
    return { x: (sv.x + 1) / 2 * innerWidth, y: (1 - sv.y) / 2 * innerHeight };
  }

  /** その地点で、太陽がだいたい「hour時（地方の太陽時）」になる時刻に合わせる。日付は今日のまま */
  function setLocalHour(lon, hour) {
    let t = sp.time.ms;
    for (let i = 0; i < 4; i++) {
      const J = A.jd(new Date(t)), e = A.planetPos('earth', J), ra = Math.atan2(e[2], -e[0]);
      const H = A.gmst(J) + lon * D - ra, want = (hour - 12) * 15 * D;
      let d = want - H; d = Math.atan2(Math.sin(d), Math.cos(d));
      t += d / (2 * Math.PI) * 86164091;
    }
    sp.time.ms = t;
  }

  return { st, flyTo, jump, tick, takeOver, release, project, projectStar, setLocalHour, resolve, get flying() { return !!st.fly; } };
}
