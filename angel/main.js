/* ============================================================
   天使のバトン ― 天地創造から創世記をめぐる旅
   宇宙：engine/（galyea2/idou-ai の space エンジン、そのまま）
   地球の上のカメラ：cam.js ／ 台本：story.js
   ============================================================ */
import * as THREE from 'three';
import { createSpace, astro as A } from './engine/space.js';
import { makeGeoCam, localDir, offsetGeo } from './cam.js';
import { CHAPTERS, P, CARD_ORDER } from './story.js';
import { makeMusic } from './music.js';

const $ = s => document.querySelector(s), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const PLACE_NAME = { eden: 'エデンの園（伝承の一説）／ いまのイラク南部', nod: 'エデンの東 ／ いまのイラン西部', shurup: 'メソポタミアの平野', ararat: 'アララテの山 ／ いまのトルコ東部', babel: 'バベル（バビロン）／ いまのイラク', ur: 'カルデヤのウル ／ いまのイラク南部', haran: 'ハラン ／ いまのトルコ南東部', shechem: 'シケム', hebron: 'ヘブロン（マムレ）', shur: 'シュルへの道の泉 ／ ネゲブの荒野', moriah: 'モリヤの山', beer: 'ベエルシバ', bethel: 'ベテル', jabbok: 'ヤボクの渡し（ペニエル）', dothan: 'ドタンの野', egypt: 'エジプト（メンフィスのあたり）', goshen: 'ゴセンの地 ／ ナイルのデルタ' };

/* ---------- 保存（できないときは、その場かぎり） ---------- */
const SAVE = (() => { let s = { done: [], cards: [] }; try { s = Object.assign(s, JSON.parse(localStorage.getItem('angel-baton.v1') || '{}')); } catch (e) {} return s; })();
const save = () => { try { localStorage.setItem('angel-baton.v1', JSON.stringify(SAVE)); } catch (e) {} };

/* ---------- 宇宙 ---------- */
const sp = await createSpace({ canvas: $('#c'), base: './', onProgress: t => { $('#ld').textContent = t; const p = $('#ldp'); if (p) p.textContent = t; } });
const geo = makeGeoCam(sp);
window.__sp = sp; window.__geo = geo;
sp.time.rate = 0;
/* 夜の街あかり（いまの地球の写真）は古代にはないので、物語のあいだは消す。終章の「いまの地球」で戻す */
const NIGHT = { real: sp.solar.B.earth.u.tNight.value, none: (() => { const t = new THREE.DataTexture(new Uint8Array([4, 6, 13, 255]), 1, 1); t.needsUpdate = true; return t; })() };
const cityLights = on => sp.solar.B.earth.u.tNight.value = on ? NIGHT.real : NIGHT.none;
cityLights(false);
/* スマホでも、物語の舞台（中東）を近くで見るので地表だけは4Kの写真に */
if (innerWidth < 900) new THREE.TextureLoader().load('./tex/earth_day.jpg', t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; sp.solar.B.earth.u.tDay.value = t; });
/* 軌道の線は、この物語では使わないので消す */
sp.scenes.solar.traverse(o => { if (o.isLine) o.visible = false; });

/* 星の見かけの明るさ（数える・夢の星をえらぶため） */
const BRIGHT = await (async () => { const bin = await fetch('./data/stars.bin').then(r => r.arrayBuffer()), dv = new DataView(bin), n = bin.byteLength / 14, out = [];
  for (let i = 0; i < n; i++) { const o = i * 14, x = dv.getFloat32(o, true), y = dv.getFloat32(o + 4, true), z = dv.getFloat32(o + 8, true), M = dv.getUint8(o + 12) / 8 - 12, d = Math.hypot(x, y, z);
    if (d < 1e-6) continue; const m = M + 5 * Math.log10(d) - 5; if (m < 4.6) out.push([i, m]); }
  return out.sort((a, b) => a[1] - b[1]); })();

/* 洪水：地球をおおう水（地球といっしょに回る殻） */
const flood = (() => { const E = sp.solar.B.earth, u = { uA: { value: 0 }, uSun: E.u.uSun, uT: { value: 0 } };
  const m = new THREE.Mesh(new THREE.SphereGeometry(E.r * 1.0016, 128, 80), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, depthTest: false,
    vertexShader: 'varying vec3 vN,vW;varying vec2 vUv;void main(){vUv=uv;vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `uniform float uA,uT;uniform vec3 uSun;varying vec3 vN,vW;varying vec2 vUv;
     float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
     void main(){vec3 N=normalize(vN),L=normalize(uSun-vW),V=normalize(cameraPosition-vW);float ndl=dot(N,L);float lit=smoothstep(-.1,.3,ndl)*max(ndl,0.)+.02;
      float w=n(vUv*vec2(900.,450.)+uT*.3)*.5+n(vUv*vec2(240.,120.)-uT*.1)*.5;vec3 c=mix(vec3(.02,.07,.12),vec3(.06,.16,.24),w);
      float sp=pow(max(dot(N,normalize(L+V)),0.),90.)*.5;float cl=smoothstep(.45,.8,n(vUv*vec2(60.,30.)+uT*.02))*.6;
      vec3 col=c*lit*1.6+sp*vec3(1.,.95,.85)*lit+vec3(.75,.78,.82)*cl*lit;gl_FragColor=vec4(col,uA*(.82+cl*.18));}` }));
  m.renderOrder = 5; m.frustumCulled = false; E.grp.add(m); m.visible = false; return { m, u }; })();

/* ---------- 画面の部品 ---------- */
const FX = $('#fx'), g2 = FX.getContext('2d');
function fit() { const k = Math.min(devicePixelRatio, 2); FX.width = innerWidth * k; FX.height = innerHeight * k; g2.setTransform(k, 0, 0, k, 0, 0); }
addEventListener('resize', fit); fit();
const fade = v => $('#fade').style.opacity = v;
const flashOn = () => { const f = $('#flash'); f.style.transition = 'none'; f.style.opacity = 1; requestAnimationFrame(() => { f.style.transition = 'opacity 2.6s ease'; f.style.opacity = 0; }); };
const guide = s => { const g = $('#guide'); if (s) { g.textContent = s; g.classList.add('on'); } else g.classList.remove('on'); };

/* ---------- 音 ---------- */
const music = makeMusic();
$('#bSnd').onclick = () => { music.setOn(!music.on); $('#sw').style.opacity = music.on ? 1 : 0; };

/* ---------- 人物の絵（Gemini / Nano Banana）。絵ができた人物は chars/ に「名前.webp」「名前_face.png」を置いて HAVE に足すだけで出てくる ---------- */
const HAVE = new Set(['adam', 'eve', 'cain', 'enoch', 'noah', 'abraham', 'sarah', 'hagar', 'isaac', 'rebekah', 'jacob', 'esau', 'joseph', 'brothers']);
const PIN_ART = { adam: 'adam', eve: 'eve', cain: 'cain', seth: 'seth', enoch: 'enoch', noah: 'noah', ark: 'noah', abram: 'abraham', sarah: 'sarah', hagar: 'hagar', isaac: 'isaac', rebekah: 'rebekah', jacob: 'jacob', jacob2: 'jacob', esau: 'esau', joseph: 'joseph', bros: 'brothers' };
const NAME_ART = { 'アダム': 'adam', 'エバ': 'eve', 'カイン': 'cain', 'エノク': 'enoch', 'ノア': 'noah', 'アブラハム': 'abraham', 'サラ': 'sarah', 'ハガル': 'hagar', 'イサク': 'isaac', 'リベカ': 'rebekah', 'ヤコブ': 'jacob', 'エサウ': 'esau', 'ヨセフ': 'joseph', '兄たち': 'brothers' };
let personNow = null;
function showPerson(k) { if (!k || !HAVE.has(k)) return; const e = $('#fPerson'); if (personNow === k && e.classList.contains('on')) return;
  const go = () => { e.src = `chars/${k}.webp`; personNow = k; e.classList.add('on'); };
  if (e.classList.contains('on')) { e.classList.remove('on'); setTimeout(go, 700); } else go(); }
function hidePerson(k) { if (k && k !== personNow) return; $('#fPerson').classList.remove('on'); personNow = null; }

/* ---------- 人々の灯（地上の位置に光と名前） ---------- */
const PINS = new Map();
function addPin(o) { const e = document.createElement('div'); e.className = 'pin'; const art = PIN_ART[o.id]; e.innerHTML = `<i></i>${art && HAVE.has(art) && o.name ? `<b style="background-image:url(chars/${art}_face.png)"></b>` : ''}<span>${o.name}</span>`; if (o.name) showPerson(art); $('#pins').appendChild(e);
  const pl = P[o.at]; PINS.set(o.id, { ...o, e, lat: pl[0], lon: pl[1], dx: o.dx || 0, dy: o.dy || 0, h: 0, a: 0, mv: null }); }
function delPin(id, up) { const p = PINS.get(id); if (!p) return; hidePerson(PIN_ART[id]); if (up) { p.rise = 0; return; } p.e.style.opacity = 0; setTimeout(() => p.e.remove(), 900); PINS.delete(id); }
function movePin(m, dur = 0) { const p = PINS.get(m.id); if (!p) return; const pl = P[m.at];
  p.mv = { a: [p.lat, p.lon, p.dx, p.dy], b: [pl[0], pl[1], m.dx || 0, m.dy || 0], t: 0, dur: Math.max(dur, 0.001) }; }
function clearPins() { for (const id of [...PINS.keys()]) { PINS.get(id).e.remove(); PINS.delete(id); } }
function updPins(dt) {
  for (const [id, p] of PINS) {
    if (p.mv) { p.mv.t += dt / p.mv.dur; const e = ss(0, 1, p.mv.t), [a, b] = [p.mv.a, p.mv.b]; p.lat = a[0] + (b[0] - a[0]) * e; p.lon = a[1] + (b[1] - a[1]) * e; p.dx = a[2] + (b[2] - a[2]) * e; p.dy = a[3] + (b[3] - a[3]) * e; if (p.mv.t >= 1) p.mv = null; }
    if (p.rise != null) { p.rise += dt; p.h = Math.pow(p.rise, 2.2) * 25; p.e.style.opacity = Math.max(0, 1 - p.rise / 3); if (p.rise > 3) { p.e.remove(); PINS.delete(id); continue; } }
    const s = geo.project(p.lat, p.lon, p.h);
    if (!s) { p.e.style.display = 'none'; continue; }
    p.e.style.display = ''; p.x = s.x + p.dx; p.y = s.y + p.dy; p.e.style.transform = `translate(${p.x}px,${p.y}px)`;
  }
}

/* ---------- 2Dの光の演出（道・はしご・虹・星のしるし） ---------- */
const FXS = { path: null, ladder: 0, ladderOn: false, rainbow: null, marks: [], sparks: [], t: 0 };
function gcPts(a, b, n = 24) { const pa = localDir(...a), pb = localDir(...b), ang = Math.acos(clamp(pa.dot(pb), -1, 1)), out = [];
  for (let i = 0; i <= n; i++) { const t = i / n, s = Math.sin(ang) || 1; const v = ang < 1e-6 ? pa.clone() : pa.clone().multiplyScalar(Math.sin((1 - t) * ang) / s).addScaledVector(pb, Math.sin(t * ang) / s); out.push([Math.asin(v.y) * 180 / Math.PI, Math.atan2(-v.z, v.x) * 180 / Math.PI]); }
  return out; }
const LADDER = offsetGeo(...P.bethel, 90, 26);
function drawFX(dt) {
  FXS.t += dt; const W = innerWidth, H = innerHeight; g2.clearRect(0, 0, W, H);
  /* 旅の道 */
  if (FXS.path) { const pa = FXS.path; pa.t += dt / pa.dur; const all = pa.pts, nShow = Math.floor(clamp(pa.t, 0, 1) * (all.length - 1));
    g2.save(); g2.setLineDash([6, 7]); g2.lineWidth = 2.2; g2.strokeStyle = 'rgba(255,224,150,.9)'; g2.shadowColor = 'rgba(255,210,120,.9)'; g2.shadowBlur = 10; g2.beginPath(); let st = false, last = null;
    for (let i = 0; i <= nShow; i++) { const s = geo.project(all[i][0], all[i][1], 0); if (!s) { st = false; continue; } if (!st) { g2.moveTo(s.x, s.y); st = true; } else g2.lineTo(s.x, s.y); last = s; }
    g2.stroke(); g2.restore();
    if (last && pa.t < 1) { g2.fillStyle = '#fff6dc'; g2.beginPath(); g2.arc(last.x, last.y, 4, 0, 7); g2.fill(); }
    for (const k of pa.stops) { const s = geo.project(...P[k], 0); if (!s) continue; g2.fillStyle = 'rgba(255,236,190,.85)'; g2.beginPath(); g2.arc(s.x, s.y, 3, 0, 7); g2.fill(); } }
  /* はしご（地上から天まで） */
  if (FXS.ladder > 0.001) { const hs = [0, 0.5, 1, 2, 4, 8, 15, 30, 60, 120, 250, 500, 1000, 2500, 6000, 15000, 40000, 100000], L = [], Rr = [];
    for (const h of hs) { const s = geo.project(LADDER[0], LADDER[1], h); if (s) { L.push(s); } }
    if (L.length > 1) { g2.save(); g2.globalCompositeOperation = 'lighter'; const a = FXS.ladder;
      for (const [w, al] of [[40, .04], [16, .08]]) { g2.lineWidth = w; g2.strokeStyle = `rgba(255,236,190,${al * a})`; g2.beginPath(); L.forEach((s, i) => i ? g2.lineTo(s.x, s.y) : g2.moveTo(s.x, s.y)); g2.stroke(); }
      /* 二本の柱と横木（下ほど太く） */
      const side = (k) => L.map((s, i) => { const n = L[Math.min(i + 1, L.length - 1)], p = L[Math.max(i - 1, 0)], dx = n.x - p.x, dy = n.y - p.y, l = Math.hypot(dx, dy) || 1, w = Math.max(2, 14 * Math.pow(1 - i / L.length, 1.5)); return [s.x - dy / l * w * k, s.y + dx / l * w * k]; });
      const A1 = side(1), A2 = side(-1); g2.lineWidth = 1.6; g2.strokeStyle = `rgba(255,240,205,${.85 * a})`;
      for (const S of [A1, A2]) { g2.beginPath(); S.forEach((s, i) => i ? g2.lineTo(s[0], s[1]) : g2.moveTo(s[0], s[1])); g2.stroke(); }
      g2.lineWidth = 1.1; g2.strokeStyle = `rgba(255,236,190,${.55 * a})`; g2.beginPath();
      for (let i = 0; i < L.length - 1; i++) for (let r = 0; r < 4; r++) { const f = r / 4, x1 = A1[i][0] + (A1[i + 1][0] - A1[i][0]) * f, y1 = A1[i][1] + (A1[i + 1][1] - A1[i][1]) * f, x2 = A2[i][0] + (A2[i + 1][0] - A2[i][0]) * f, y2 = A2[i][1] + (A2[i + 1][1] - A2[i][1]) * f; if (Math.hypot(x2 - x1, y2 - y1) > 3) { g2.moveTo(x1, y1); g2.lineTo(x2, y2); } }
      g2.stroke();
      /* 上り下りする天使たち（光の粒） */
      for (let k = 0; k < 26; k++) { const dir = k % 2 ? 1 : -1, ph = ((FXS.t * 0.08 * (0.6 + (k * 37 % 10) / 14) + k / 26) % 1 + 1) % 1, u = dir > 0 ? ph : 1 - ph, f = u * (L.length - 1), i = Math.floor(f), r = f - i;
        if (i >= L.length - 1) continue; const x = L[i].x + (L[i + 1].x - L[i].x) * r, y = L[i].y + (L[i + 1].y - L[i].y) * r, sz = 3 + (k % 3);
        const gr = g2.createRadialGradient(x, y, 0, x, y, sz * 4); gr.addColorStop(0, `rgba(255,255,240,${a})`); gr.addColorStop(.3, `rgba(255,225,160,${.5 * a})`); gr.addColorStop(1, 'rgba(255,200,120,0)'); g2.fillStyle = gr; g2.beginPath(); g2.arc(x, y, sz * 4, 0, 7); g2.fill(); }
      g2.restore(); } }
  /* 虹 */
  if (FXS.rainbow) { const rb = FXS.rainbow, cols = ['#ff5a5a', '#ff9f43', '#ffe066', '#7bd88f', '#5ab0ff', '#6c6cff', '#b07cff'];
    g2.save(); g2.globalCompositeOperation = 'lighter'; const N = rb.bins.length;
    for (let i = 0; i < N; i++) { const on = rb.full ? 1 : rb.bins[i]; if (on <= 0) continue; const a0 = Math.PI + i / N * Math.PI, a1 = Math.PI + (i + 1) / N * Math.PI + 0.01;
      cols.forEach((c, k) => { g2.strokeStyle = c; g2.globalAlpha = 0.28 * on * rb.a; g2.lineWidth = rb.r * 0.028; g2.beginPath(); g2.arc(rb.x, rb.y, rb.r - k * rb.r * 0.028, a0, a1); g2.stroke(); }); }
    g2.restore(); if (rb.full) rb.a = Math.min(1, rb.a + dt * 0.5); }
  /* 星のしるし（数えた星・夢の星） */
  for (const m of FXS.marks) { const s = m.star != null ? geo.projectStar(m.star) : m; if (!s) continue; m.t += dt; const pulse = 1 + 0.15 * Math.sin(m.t * 3);
    g2.save(); g2.strokeStyle = m.gold ? `rgba(255,220,140,${Math.min(1, m.t * 2)})` : `rgba(220,230,255,${Math.min(.9, m.t * 2)})`; g2.lineWidth = 1.4; g2.beginPath(); g2.arc(s.x, s.y + (m.bow || 0), (m.gold ? 13 : 10) * pulse, 0, 7); g2.stroke();
    if (m.gold) { const gr = g2.createRadialGradient(s.x, s.y + (m.bow || 0), 0, s.x, s.y + (m.bow || 0), 22); gr.addColorStop(0, 'rgba(255,240,200,.9)'); gr.addColorStop(1, 'rgba(255,200,120,0)'); g2.fillStyle = gr; g2.beginPath(); g2.arc(s.x, s.y + (m.bow || 0), 22, 0, 7); g2.fill(); }
    if (m.n) { g2.fillStyle = 'rgba(255,246,220,.9)'; g2.font = '11px system-ui,sans-serif'; g2.fillText(m.n, s.x + 13, s.y - 11); }
    g2.restore(); }
  /* きらめき */
  FXS.sparks = FXS.sparks.filter(s => (s.t += dt) < s.life);
  for (const s of FXS.sparks) { const k = s.t / s.life, x = s.x + s.vx * s.t, y = s.y + s.vy * s.t, r = s.r * (1 - k * 0.5);
    const gr = g2.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(255,250,230,${1 - k})`); gr.addColorStop(1, 'rgba(255,210,140,0)'); g2.fillStyle = gr; g2.beginPath(); g2.arc(x, y, r, 0, 7); g2.fill(); }
}
const burst = (x, y, n = 14, sp = 60) => { for (let i = 0; i < n; i++) { const a = Math.random() * 7, v = sp * (0.3 + Math.random()); FXS.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: 0.8 + Math.random() * 0.8, r: 6 + Math.random() * 10 }); } };

/* ---------- 触る（ことばを進める・見わたす・タップの課題） ---------- */
const input = { tapH: null, drag: null, moved: 0, swipeH: null };
{ const T = $('#touch');
  T.addEventListener('pointerdown', e => { T.setPointerCapture(e.pointerId); input.drag = [e.clientX, e.clientY]; input.moved = 0; if (input.swipeH) input.swipeH(e.clientX, e.clientY, true); });
  T.addEventListener('pointermove', e => { if (!input.drag) return; const dx = e.clientX - input.drag[0], dy = e.clientY - input.drag[1]; input.moved += Math.abs(dx) + Math.abs(dy); input.drag = [e.clientX, e.clientY];
    if (input.swipeH) { input.swipeH(e.clientX, e.clientY); return; }
    if (geo.st.on) { geo.st.look.h = clamp(geo.st.look.h - dx * 0.12, -70, 70); geo.st.look.p = clamp(geo.st.look.p + dy * 0.12, -40, 40); }
    else { sp.view.yaw -= dx * 0.004; sp.view.pitch = clamp(sp.view.pitch + dy * 0.004, -1.4, 1.4); } });
  const up = e => { if (!input.drag) return; input.drag = null; if (input.moved < 12) { if (input.tapH) input.tapH(e.clientX, e.clientY); else advance(); } };
  T.addEventListener('pointerup', up); T.addEventListener('pointercancel', () => input.drag = null); }
addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') advance(); });

/* ---------- ことばの箱 ---------- */
/* 字幕：ことばを短く区切って、読める時間だけ出して自動で進む（タップすると先へ） */
let waitTap = null, sub = null;
function advance() { if (sub) { sub.left = 0; return; } if (waitTap) { const w = waitTap; waitTap = null; $('#more').classList.remove('on'); w(); } }
$('#box').addEventListener('click', e => { if (e.target.closest('#opts')) return; advance(); });
const WHO = { angel: ['天使（あなた）', 'angel'], god: ['主', 'god'], bible: ['聖書', 'bible'] };
/** 長い文を、字幕にちょうどよい長さ（だいたい44字まで）に区切る */
function chunks(s) {
  if (s.length <= 46) return [s];
  const parts = s.match(/[^。！？」]*[。！？」]+|[^。！？」]+$/g) || [s], out = []; let cur = '';
  for (const p of parts) { if ((cur + p).length > 46 && cur) { out.push(cur); cur = p; } else cur += p; }
  if (cur) out.push(cur);
  return out.flatMap(c => c.length > 60 ? c.match(/.{1,40}(、|$)|.{1,44}/g) : [c]).map(c => c.trim()).filter(Boolean);
}
const readSecs = c => clamp(1.4 + c.length * 0.14, 3, 9.5);
const FACES = { god: 'chars/god_face.png', angel: 'chars/angel_face.png' };
function setFace(w) { const f = $('#face'), a = NAME_ART[w]; if (a && HAVE.has(a)) { showPerson(a); f.src = `chars/${a}_face.png`; f.classList.add('on'); return; } if (FACES[w]) { f.src = FACES[w]; f.classList.add('on'); } else f.classList.remove('on'); }
async function say(step) {
  const box = $('#box'), [label, cls] = WHO[step.w] || [step.w, 'person'], T = $('#txt');
  box.classList.remove('q'); setFace(step.w); $('#who').textContent = label; $('#who').className = cls; T.className = cls; $('#opts').innerHTML = ''; $('#ex').style.display = 'none'; $('#more').classList.remove('on');
  const cs = chunks(step.s);
  for (let i = 0; i < cs.length; i++) {
    $('#ref').textContent = i === cs.length - 1 ? (step.r || '') : '';
    T.style.opacity = 0; box.classList.add('on'); await sleep(i ? 260 : 120); T.textContent = cs[i]; T.style.opacity = 1;
    const dur = readSecs(cs[i]) * (step.w === 'god' || step.w === 'bible' ? 1.15 : 1);
    await new Promise(res => { sub = { left: dur, dur, res }; });
  }
}
/* 毎フレーム：字幕の残り時間を減らす（画面を離れているあいだは止まる） */
function tickSub(dt) { if (!sub) { $('#bar').style.transform = 'scaleX(0)'; return; } sub.left -= dt; $('#bar').style.transform = `scaleX(${clamp(1 - sub.left / sub.dur, 0, 1)})`; if (sub.left <= 0) { const r = sub.res; sub = null; r(); } }
function hideBox() { $('#box').classList.remove('on', 'q'); }

/* ---------- 一つひとつの出来事 ---------- */
let RUN = 0;   // 章をえらび直したら、前の流れを止めるための番号
const lamp = { n: 0 }; const setLamp = n => { lamp.n = n; $('#lampN').textContent = n; };
function flyEngine(id, jump) { if (geo.st.on) geo.release(); if (jump) { sp.jump(id); return Promise.resolve(); } sp.flyTo(id); return new Promise(r => { const c = () => sp.view.fly ? setTimeout(c, 100) : r(); setTimeout(c, 200); }); }
function hourTarget(lon, hour) { const keep = sp.time.ms; geo.setLocalHour(lon, hour); let t = sp.time.ms; sp.time.ms = keep; while (t < keep - 3600e3) t += 86164091; return t; }
let timeAnim = null;
async function goGeo(step) {
  hideBox(); hidePerson(); FXS.path = null;
  if (!geo.st.on) geo.takeOver();
  const v = step.v; const d = geo.flyTo(v, step.dur);
  if (step.hour != null) { const t1 = hourTarget(v.place[1], step.hour); timeAnim = { t0: sp.time.ms, t1, u: 0, dur: geo.st.fly ? geo.st.fly.dur : 2 }; }
  const pn = Object.entries(P).find(([k, p]) => p === v.place); if (pn) $('#place').textContent = PLACE_NAME[pn[0]] || '';
  await d;
}
async function hold(step) {
  hideBox(); const H = $('#hold'), p = H.querySelector('p'), ring = $('#hring'), btn = $('#hbtn'); H.querySelector('small').textContent = step.s; p.textContent = ''; H.classList.add('on');
  let v = 0, down = false, li = -1; const N = step.lines || [];
  btn.onpointerdown = e => { e.preventDefault(); down = true; btn.classList.add('down'); }; const up = () => { down = false; btn.classList.remove('down'); };
  btn.onpointerup = up; btn.onpointerleave = up; btn.onpointercancel = up;
  const walk = step.walk && PINS.get(step.walk), w0 = walk ? [walk.lat, walk.lon] : null;
  await new Promise(res => { let last = performance.now(); const tick = now => { const dt = Math.min(0.05, (now - last) / 1000); last = now;
      v = clamp(v + (down ? dt / step.n : -dt * 0.15), 0, 1); ring.style.strokeDashoffset = 289 * (1 - v);
      const k = Math.min(N.length - 1, Math.floor(v * N.length)); if (k !== li && v > 0.02) { li = k; p.style.opacity = 0; setTimeout(() => { p.textContent = N[k] || ''; p.style.opacity = 1; }, 250); }
      if (walk) { const [la, lo] = offsetGeo(w0[0], w0[1], 300, v * 140); walk.lat = la; walk.lon = lo; }
      if (down && Math.random() < 0.3) { const r = btn.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2, 1, 40); }
      if (v >= 1) { res(); return; } requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
  H.classList.remove('on'); flashSoft();
}
const flashSoft = () => { const f = $('#flash'); f.style.transition = 'none'; f.style.opacity = .35; requestAnimationFrame(() => { f.style.transition = 'opacity 1.6s ease'; f.style.opacity = 0; }); };
async function question(step) {
  const box = $('#box'); box.classList.add('q'); setFace('angel'); $('#who').textContent = '天使の問い'; $('#who').className = 'angel'; $('#txt').className = 'angel'; $('#txt').textContent = step.s; $('#ref').textContent = ''; $('#ex').style.display = 'none'; box.classList.add('on');
  const O = $('#opts'); O.innerHTML = '';
  await new Promise(res => step.o.forEach((o, i) => { const b = document.createElement('button'); b.textContent = o; O.appendChild(b);
    b.onclick = () => { [...O.children].forEach((c, j) => { c.disabled = true; c.classList.add(j === step.k ? 'ok' : 'ng'); });
      $('#ex').innerHTML = (i === step.k ? 'そのとおり。' : 'じつは――') + step.ex; $('#ex').style.display = 'block'; $('#more').classList.add('on'); waitTap = res; }; }));
  O.innerHTML = ''; $('#ex').style.display = 'none';
}
async function tapTask(step) {
  hideBox(); guide(step.s); const C = $('#count');
  if (step.kind === 'light') { await new Promise(r => input.tapH = () => r()); input.tapH = null; guide(''); flashOn(); $('#dark').style.opacity = 0; return; }
  if (step.kind === 'stars') {
    let n = 0; C.textContent = '0'; C.classList.add('on'); FXS.marks = [];
    await new Promise(res => input.tapH = (x, y) => { let best = null, bd = 60; for (const [i] of BRIGHT.slice(0, 1500)) { if (FXS.marks.some(m => m.star === i)) continue; const s = geo.projectStar(i); if (!s) continue; const d = Math.hypot(s.x - x, s.y - y); if (d < bd) { bd = d; best = i; } }
      n++; C.textContent = n; if (best != null) FXS.marks.push({ star: best, t: 0, n: String(n) }); else burst(x, y, 6, 30);
      if (n >= step.n) res(); });
    input.tapH = null; guide(''); C.textContent = n + ' … 110,000 …'; await sleep(1800); C.classList.remove('on'); await sleep(600); FXS.marks = []; return; }
  if (step.kind === 'dream') {
    $('#dreamv').classList.add('on'); FXS.marks = [];
    const vis = []; for (const [i] of BRIGHT) { const s = geo.projectStar(i); if (s && s.x > 30 && s.x < innerWidth - 30 && s.y > 110 && s.y < innerHeight * 0.72) vis.push(i); if (vis.length >= 11) break; }
    const stars = vis.map(i => ({ star: i, t: 0 })); FXS.marks = stars; let got = 0; C.textContent = '0 / 11'; C.classList.add('on');
    await new Promise(res => input.tapH = (x, y) => { let best = null, bd = 70; for (const m of stars) { if (m.gold) continue; const s = geo.projectStar(m.star); if (!s) continue; const d = Math.hypot(s.x - x, s.y - y); if (d < bd) { bd = d; best = m; } }
      if (!best) return; best.gold = true; best.t = 0; got++; C.textContent = got + ' / 11'; const s = geo.projectStar(best.star); if (s) burst(s.x, s.y, 10, 50);
      if (got >= stars.length) res(); });
    input.tapH = null; guide(''); for (const m of stars) m.bow = 0; for (let k = 0; k < 40; k++) { stars.forEach(m => m.bow = Math.sin(k / 40 * Math.PI) * 14); await sleep(40); }
    await sleep(500); C.classList.remove('on'); $('#dreamv').classList.remove('on'); FXS.marks = []; return; }
  if (step.kind === 'wells') {
    const names = ['エセク（争い）', 'シテナ（敵意）', 'レホボテ（広い所）'], els = []; let n = 0;
    await new Promise(res => input.tapH = (x, y) => { const e = document.createElement('div'); e.className = 'pin'; e.innerHTML = `<i></i><span>${names[n]}</span>`; e.style.transform = `translate(${x}px,${y}px)`; $('#pins').appendChild(e); els.push(e); burst(x, y, 12, 50); n++; if (n >= step.n) res(); });
    input.tapH = null; guide(''); await sleep(1400); els.forEach(e => { e.style.opacity = 0; setTimeout(() => e.remove(), 900); }); return; }
}
async function swipeTask(step) {
  hideBox(); guide(step.s); const s = geo.project(...P.ararat, 0) || { x: innerWidth / 2, y: innerHeight * 0.6 };
  const rb = FXS.rainbow = { x: innerWidth / 2, y: Math.min(innerHeight * 0.68, s.y + 40), r: Math.min(innerWidth * 0.44, innerHeight * 0.42), bins: new Array(24).fill(0), full: false, a: 1 };
  await new Promise(res => input.swipeH = (x, y) => { const dx = x - rb.x, dy = y - rb.y, d = Math.hypot(dx, dy); if (d < rb.r * 0.5 || d > rb.r * 1.5 || dy > 30) return;
    const a = Math.atan2(dy, dx) + (dy > 0 ? 0 : 0); let u = (a < 0 ? a + Math.PI * 2 : a) - Math.PI; if (u < 0) u = dx < 0 ? 0 : Math.PI * 0.999; const i = Math.floor(u / Math.PI * rb.bins.length);
    if (rb.bins[i] === 0) { rb.bins[i] = 1; burst(x, y, 2, 30); } if (rb.bins.filter(Boolean).length >= rb.bins.length * 0.8) res(); });
  input.swipeH = null; guide(''); rb.full = true; rb.a = 0.4; flashSoft(); await sleep(1500);
}
async function ladderTask(step) {
  hideBox(); guide(''); const H = $('#hold'), ring = $('#hring'), btn = $('#hbtn'), p = H.querySelector('p'); H.querySelector('small').textContent = step.s; p.textContent = ''; H.classList.add('on');
  const c0 = { ...geo.st.cur }; let v = 0, down = false; const lines = ['天使たちとすれちがう…', '雲をこえ、空をこえ…', '地球が、まるく見えてきた'];
  btn.onpointerdown = e => { e.preventDefault(); down = true; btn.classList.add('down'); }; const up = () => { down = false; btn.classList.remove('down'); }; btn.onpointerup = up; btn.onpointerleave = up; btn.onpointercancel = up;
  await new Promise(res => { let last = performance.now(), li = -1; const tick = now => { const dt = Math.min(0.05, (now - last) / 1000); last = now; v = clamp(v + (down ? dt / 7 : 0), 0, 1); ring.style.strokeDashoffset = 289 * (1 - v);
      const e = ss(0, 1, v), k = Math.min(2, Math.floor(v * 3)); if (k !== li && v > 0.03) { li = k; p.textContent = lines[k]; }
      const toL = ss(0, 0.35, v); geo.st.cur = { lat: c0.lat + (LADDER[0] - c0.lat) * toL, lon: c0.lon + (LADDER[1] - c0.lon) * toL, alt: Math.exp(Math.log(c0.alt) + (Math.log(step.top) - Math.log(c0.alt)) * e), head: c0.head, pitch: c0.pitch + (-89 - c0.pitch) * ss(0.25, 0.95, v) };
      if (v >= 1) { res(); return; } requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
  H.classList.remove('on'); $('#hills').classList.remove('on'); flashSoft();
}
async function loveCard(step) {
  if (!SAVE.cards.includes(step.k)) { SAVE.cards.push(step.k); save(); }
  hideBox(); const L = $('#love'); L.innerHTML = `<div class="lcard"><small>愛のしるし　${CARD_ORDER.indexOf(step.k) + 1} / ${CARD_ORDER.length}</small><h3>${step.title}</h3><p>${step.s}</p><em>${step.r}</em><button>記憶の書にしるす</button></div>`; L.classList.add('on');
  await new Promise(r => L.querySelector('button').onclick = r); L.classList.remove('on');
}
/* 神さま・天使の姿 */
function fig(who, on, at) {
  for (const w of who === 'all' ? ['god', 'angel'] : [who]) {
    const e = $(w === 'god' ? '#fGod' : '#fAngel');
    if (w === 'angel' && on) { e.classList.toggle('side', at === 'side'); }
    e.classList.toggle('on', !!on);
  }
}
const figOn = w => $(w === 'god' ? '#fGod' : '#fAngel').classList.contains('on');
/** 絵の中の一点（割合）が画面のどこか。天使のランプの炎は (0.664, 0.326)、神さまの胸は (0.5, 0.38) */
function figPt(w, fx, fy) { const r = $(w === 'god' ? '#fGod' : '#fAngel').getBoundingClientRect(); return [r.left + r.width * fx, r.top + r.height * fy]; }
async function baton(step) {
  hideBox();
  /* 灯は、天使（あなた）の持つランプへ。最後だけは、天使のランプから「あなた」へ */
  const shownHere = !figOn('angel'); if (shownHere) fig('angel', 1, 'side');
  let from = figOn('god') ? figPt('god', 0.5, 0.38) : [innerWidth / 2, innerHeight * 0.3], pin = null;
  if (step.from) showPerson(PIN_ART[step.from]);
  if (step.from) { pin = PINS.get(step.from); if (!pin) { const pl = P[step.from]; if (pl) { addPin({ id: '_b', name: '', at: step.from }); pin = PINS.get('_b'); } } }
  guide(step.s);
  if (step.last) { await sleep(1900); from = figPt('angel', 0.664, 0.326); const e = document.createElement('div'); e.className = 'pin big tap'; e.innerHTML = '<i></i>'; e.style.transform = `translate(${from[0]}px,${from[1]}px)`; $('#pins').appendChild(e); await new Promise(r => input.tapH = r); e.remove(); }
  else if (pin) { pin.e.classList.add('big', 'tap'); updPins(0); await new Promise(r => { pin.e.onclick = r; input.tapH = r; }); pin.e.classList.remove('tap', 'big'); pin.e.onclick = null; if (pin.x != null) from = [pin.x, pin.y]; }
  else { const e = document.createElement('div'); e.className = 'pin big tap'; e.innerHTML = '<i></i>'; e.style.transform = `translate(${from[0]}px,${from[1]}px)`; $('#pins').appendChild(e); await new Promise(r => { e.onclick = r; input.tapH = r; }); e.remove(); }
  input.tapH = null; guide('');
  const target = step.last ? [innerWidth / 2, innerHeight * 0.45] : figPt('angel', 0.664, 0.326);
  await new Promise(res => { const t0 = performance.now(); const tick = now => { const u = clamp((now - t0) / 1400, 0, 1), e = ss(0, 1, u); const x = from[0] + (target[0] - from[0]) * e, y = from[1] + (target[1] - from[1]) * e - Math.sin(u * Math.PI) * 110;
      FXS.sparks.push({ x, y, vx: 0, vy: 0, t: 0, life: 0.5, r: 16 + (step.last ? u * 40 : 0) }); if (u >= 1) { res(); return; } requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
  burst(target[0], target[1], step.last ? 50 : 18, step.last ? 160 : 60);
  if (step.last) flashOn();
  else { setLamp(lamp.n + 1); $('#lamp').classList.remove('pop'); void $('#lamp').offsetWidth; $('#lamp').classList.add('pop'); }
  if (PINS.has('_b')) delPin('_b');
  await sleep(1200);
  if (shownHere) { fig('angel', 0); await sleep(600); }
  hidePerson();
}
async function chapterCard(ch) {
  const C = $('#card'); C.querySelector('b').textContent = ch.n; C.querySelector('strong').textContent = ch.name; C.querySelector('span').textContent = ch.sub;
  hideBox(); C.classList.add('on'); await sleep(2800); C.classList.remove('on'); await sleep(900);
}

async function exec(step, ch) {
  switch (step.t) {
    case 'say': return say(step);
    case 'title': return chapterCard(ch);
    case 'space': hideBox(); return flyEngine(step.to, step.jump);
    case 'earth': hideBox(); await flyEngine('earth'); geo.takeOver(); return;
    case 'up': hideBox(); clearPins(); geo.release(); return;
    case 'go': return goGeo(step);
    case 'rate': sp.time.rate = step.v; return;
    case 'hold': return hold(step);
    case 'q': return question(step);
    case 'tap': return tapTask(step);
    case 'swipe': return swipeTask(step);
    case 'ladder': return ladderTask(step);
    case 'card': return loveCard(step);
    case 'baton': return baton(step);
    case 'mark':
      if (step.add) step.add.forEach(addPin);
      if (step.del) step.del.forEach(id => delPin(id, step.up));
      if (step.move) { movePin(step.move, step.dur || 0); if (step.dur) await sleep(step.dur * 1000); }
      return;
    case 'fx':
      if (step.k === 'flood') { flood.m.visible = true; const a0 = flood.u.uA.value, t0 = performance.now(); await new Promise(r => { const f = now => { const u = clamp((now - t0) / 1000 / step.dur, 0, 1); flood.u.uA.value = a0 + (step.v - a0) * ss(0, 1, u); if (u >= 1) { if (!step.v) flood.m.visible = false; r(); } else requestAnimationFrame(f); }; requestAnimationFrame(f); }); }
      if (step.k === 'path') { const pts = []; for (let i = 0; i < step.pts.length - 1; i++) pts.push(...gcPts(P[step.pts[i]], P[step.pts[i + 1]]).slice(i ? 1 : 0)); FXS.path = { pts, stops: step.pts, t: 0, dur: step.dur || 5 }; }
      if (step.k === 'dark') $('#dark').style.opacity = step.v;
      if (step.k === 'night') { $('#hills').classList.toggle('on', !!step.v); sp.stars.u.uExp.value = step.v ? 7.2 : 6.3; }
      if (step.k === 'ladder') { const a0 = FXS.ladder, t0 = performance.now(); await new Promise(r => { const f = now => { const u = clamp((now - t0) / 2000, 0, 1); FXS.ladder = a0 + (step.v - a0) * u; u >= 1 ? r() : requestAnimationFrame(f); }; requestAnimationFrame(f); }); }
      return;
    case 'now': hideBox(); cityLights(true); sp.time.now(); sp.time.rate = 1; return flyEngine('earth');
    case 'recap': return;
    case 'fig': fig(step.who, step.v, step.at); if (step.v) await sleep(1200); return;
    case 'fin': hideBox(); $('#end').classList.add('on'); $('#credit').classList.remove('hide'); return new Promise(() => {});
  }
}

/* ---------- 章の流れ ---------- */
async function playFrom(ci) {
  const my = ++RUN; $('#end').classList.remove('on');
  for (let i = ci; i < CHAPTERS.length; i++) {
    const ch = CHAPTERS[i]; if (my !== RUN) return;
    await setupChapter(i);
    $('#chN').textContent = ch.n; $('#chT').textContent = ch.name; music.play(ch.id);
    for (const [si, st] of ch.steps.entries()) { if (my !== RUN) return; window.__at = ch.id + ':' + si + ':' + st.t; await exec(st, ch); }
    if (!SAVE.done.includes(ch.id)) { SAVE.done.push(ch.id); save(); }
    clearPins(); FXS.path = null;
  }
}
/* 章のはじめ：その章の最初の場所にすぐいる状態にする（途中の章からはじめたとき用） */
async function setupChapter(i) {
  const ch = CHAPTERS[i]; cityLights(false); fig('all', 0); hidePerson(); clearPins(); FXS.path = null; FXS.rainbow = null; FXS.marks = []; FXS.ladder = 0; flood.m.visible = false; flood.u.uA.value = 0; $('#hills').classList.remove('on'); sp.stars.u.uExp.value = 6.3;
  setLamp(CHAPTERS.slice(0, i).reduce((n, c) => n + c.steps.filter(s => s.t === 'baton' && !s.last).length, 0)); $('#dark').style.opacity = 0; $('#place').textContent = '';
  if (ch.id === 'pro' || ch.id === 'creation') { if (geo.st.on || ch.id === 'pro') flyEngine('web', true); sp.time.rate = 0; return; }
  if (!geo.st.on) { geo.takeOver(); }
  if (playFrom.fresh) { const first = ch.steps.find(s => s.t === 'go') || { v: { place: P.egypt, alt: 650, back: 820 } }; geo.jump(first.v); if (first.hour != null) sp.time.ms = hourTarget(first.v.place[1], first.hour); playFrom.fresh = false; }
  sp.time.rate = 0;
}

/* ---------- 毎フレーム ---------- */
let last = performance.now(), paused = false;
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!paused) {
    geo.tick(dt);
    if (timeAnim) { timeAnim.u += dt / timeAnim.dur; const e = ss(0, 1, timeAnim.u); sp.time.ms = timeAnim.t0 + (timeAnim.t1 - timeAnim.t0) * e; if (timeAnim.u >= 1) timeAnim = null; }
    if (geo.st.on && !input.drag && !input.swipeH && !input.tapH) { geo.st.look.h *= 0.985; geo.st.look.p *= 0.985; }
    flood.u.uT.value += dt;
    sp.frame(now);
    updPins(dt); drawFX(dt); tickSub(dt);
  }
  requestAnimationFrame(loop);
}

/* ---------- はじめの画面 ---------- */
sp.jump('web'); sp.view.yaw = 0.3;
requestAnimationFrame(loop);
setTimeout(() => fade(0), 300);
$('#ld').textContent = ''; $('#start').disabled = false;
/* 読みこみが終わったら、パラパラ漫画を消す */
{ const L = $('#loader'); L.classList.add('off'); setTimeout(() => L.remove(), 1000); }
function chapterButtons() { const C = $('#chs'); C.innerHTML = ''; CHAPTERS.forEach((ch, i) => { const b = document.createElement('button'); b.textContent = ch.n + '　' + ch.name; const open = i === 0 || SAVE.done.includes(CHAPTERS[i - 1].id) || SAVE.done.includes(ch.id);
  b.disabled = !open; if (SAVE.done.includes(ch.id)) b.className = 'done'; b.onclick = () => begin(i); C.appendChild(b); }); }
chapterButtons();
for (const s of ['chars/god_face.png', 'chars/angel_face.png']) new Image().src = s;
async function begin(i) {
  music.unlock();
  $('#title').classList.add('off'); $('#hud').classList.add('on'); $('#credit').classList.add('hide'); keepAwake();
  fade(1); await sleep(700); playFrom.fresh = true; playFrom(i); await sleep(400); fade(0);
}
$('#start').onclick = () => begin(0);
$('#bAgain').onclick = () => { $('#end').classList.remove('on'); SAVE.cards = SAVE.cards; begin(0); };
/* 記憶の書 */
const TITLES = {}; CHAPTERS.forEach(ch => ch.steps.forEach(s => { if (s.t === 'card') TITLES[s.k] = s; }));
function openBook() { const L = $('#bookL'); L.innerHTML = ''; for (const k of CARD_ORDER) { const s = TITLES[k], has = SAVE.cards.includes(k), ch = CHAPTERS.find(c => c.steps.includes(s));
    const li = document.createElement('li'); if (!has) li.className = 'off'; li.innerHTML = has ? `<b>${ch.n}　${s.title}</b><p>${s.s}</p><em>${s.r}</em>` : `<b>${ch.n}　？？？</b><p>この章を見届けると、しるされます。</p>`; L.appendChild(li); }
  $('#book').classList.add('on'); }
$('#bBook').onclick = openBook; $('#bEndBook').onclick = openBook; $('#bBookX').onclick = () => $('#book').classList.remove('on');

/* ---------- 画面を離れたとき・スリープ防止 ---------- */
let WL = null;
async function keepAwake() { try { if ('wakeLock' in navigator && (!WL || WL.released)) WL = await navigator.wakeLock.request('screen'); } catch (e) {} }
document.addEventListener('visibilitychange', () => { if (document.hidden) { paused = true; music.pause(); if ($('#title').classList.contains('off')) $('#resume').classList.add('on'); } else if (!$('#title').classList.contains('off')) paused = false; });
$('#bResume').onclick = () => { $('#resume').classList.remove('on'); paused = false; last = performance.now(); music.resume(); keepAwake(); };
