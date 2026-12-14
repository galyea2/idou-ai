/* ============================================================
   音楽
   ・Sunoの曲ができたら、audio/bgm/ にmp3を置いて、下の SUNO に1行足すだけで差しかわる
   ・曲がない章は、ブラウザの中でその場で鳴らす「仮の音楽」（音のファイルなし）
   ============================================================ */

/* 例：creation: 'audio/bgm/creation.mp3',  （章の名前は story.js の id） */
export const SUNO = {
};

/* 章ごとの雰囲気：主音（MIDI）、和音の進行（主音からの半音）、鈴の音階、テンポ（1つの和音の秒数）、明るさ */
const MOOD = {
  pro:      { root: 50, prog: [[0, 7, 14], [-2, 5, 12], [0, 7, 15], [-4, 3, 10]], scale: [0, 2, 3, 7, 10], beat: 10, bright: 0.5, bell: 0.35 },   // 静かな、まだ何もない闇
  creation: { root: 48, prog: [[0, 7, 16], [2, 9, 18], [5, 12, 19], [7, 14, 23]], scale: [0, 2, 4, 6, 7, 9, 11], beat: 7, bright: 1, bell: 1 },  // 光が広がっていく
  adam:     { root: 53, prog: [[0, 4, 7, 12], [-3, 4, 9, 12], [-7, 5, 9, 12], [-5, 2, 7, 11]], scale: [0, 2, 4, 7, 9], beat: 8, bright: 0.8, bell: 0.7 },  // 園のやさしさ
  enoch:    { root: 45, prog: [[0, 7, 12, 15], [-4, 3, 8, 15], [-2, 5, 10, 14], [3, 7, 10, 15]], scale: [0, 2, 3, 7, 9], beat: 9, bright: 0.6, bell: 0.6 }, // 悲しみから、共に歩む道へ
  noah:     { root: 38, prog: [[0, 7, 14, 17], [-2, 5, 12, 17], [-4, 3, 10, 15], [5, 9, 12, 16]], scale: [0, 2, 3, 5, 7, 9], beat: 9, bright: 0.45, bell: 0.4 }, // 水の深さ、そして虹
  abraham:  { root: 43, prog: [[0, 7, 11, 14], [-3, 4, 9, 12], [-7, 5, 9, 12], [2, 9, 12, 14]], scale: [0, 2, 4, 7, 9, 11], beat: 9, bright: 0.65, bell: 1 }, // 旅と星空
  isaac:    { root: 46, prog: [[0, 4, 7, 14], [5, 9, 12, 16], [-3, 4, 7, 12], [7, 11, 14, 17]], scale: [0, 2, 4, 7, 9], beat: 8, bright: 0.75, bell: 0.6 }, // 井戸のほとりのあたたかさ
  jacob:    { root: 40, prog: [[0, 7, 12, 15], [-4, 3, 8, 12], [3, 7, 10, 15], [-2, 5, 10, 14]], scale: [0, 2, 3, 7, 10], beat: 9, bright: 0.6, bell: 0.9 }, // 夜のはしご
  joseph:   { root: 48, prog: [[0, 3, 7, 14], [-4, 3, 8, 12], [-7, 5, 8, 12], [3, 7, 10, 14]], scale: [0, 2, 3, 5, 7, 8, 10], beat: 8, bright: 0.6, bell: 0.6 }, // 涙と和解
  end:      { root: 50, prog: [[0, 7, 16, 19], [5, 12, 16, 21], [-3, 9, 12, 16], [7, 14, 19, 23]], scale: [0, 2, 4, 7, 9, 11], beat: 8, bright: 1, bell: 0.9 }, // いま、あなたへ
};
const hz = m => 440 * Math.pow(2, (m - 69) / 12);

export function makeMusic() {
  let ctx = null, master, wet, dry, cur = null, on = true, file = null;

  function init() {
    if (ctx) return; const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC(); master = ctx.createGain(); master.gain.value = on ? 0.9 : 0;
    const comp = ctx.createDynamicsCompressor(); master.connect(comp); comp.connect(ctx.destination);
    /* 残響：ノイズを減衰させたものを響きとして使う */
    const len = ctx.sampleRate * 4.5, ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    const conv = ctx.createConvolver(); conv.buffer = ir; wet = ctx.createGain(); wet.gain.value = 0.55; conv.connect(wet); wet.connect(master);
    dry = ctx.createGain(); dry.gain.value = 0.5; dry.connect(master); dry.conv = conv;
  }

  /** ひとつの章の仮の音楽 */
  function player(id) {
    const M = MOOD[id] || MOOD.pro, out = ctx.createGain(); out.gain.value = 0; out.connect(dry); out.connect(dry.conv);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 600 + 1400 * M.bright; lp.Q.value = 0.3; lp.connect(out);
    let next = ctx.currentTime + 0.1, ci = 0, nextBell = ctx.currentTime + 2, alive = true;
    function pad(t, notes, dur) {
      notes.forEach((n, k) => {
        for (const [type, det, vol] of [['sine', -5, 0.05], ['triangle', 6, 0.022]]) {
          const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = hz(M.root + n); o.detune.value = det + (Math.random() - 0.5) * 4;
          const v = vol * (k === 0 ? 1.2 : 1) / Math.sqrt(notes.length);
          g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + dur * 0.35); g.gain.setValueAtTime(v, t + dur * 0.8); g.gain.linearRampToValueAtTime(0, t + dur * 1.35);
          o.connect(g); g.connect(lp); o.start(t); o.stop(t + dur * 1.4);
        }
      });
      /* 低い音 */
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = hz(M.root + notes[0] - 12);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.06, t + dur * 0.3); g.gain.linearRampToValueAtTime(0, t + dur * 1.2); o.connect(g); g.connect(out); o.start(t); o.stop(t + dur * 1.25);
    }
    function bell(t) {
      const n = M.root + 24 + M.scale[Math.floor(Math.random() * M.scale.length)] + (Math.random() < 0.3 ? 12 : 0);
      for (const [mul, v] of [[1, 0.035], [2.0, 0.008], [3.01, 0.004]]) {
        const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = hz(n) * mul;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 3.5 / mul);
        o.connect(g); g.connect(out); o.start(t); o.stop(t + 3.6);
      }
    }
    const tick = () => {
      if (!alive) return;
      while (next < ctx.currentTime + 1.5) { pad(next, M.prog[ci % M.prog.length], M.beat); next += M.beat; ci++; }
      while (nextBell < ctx.currentTime + 1.5) { if (Math.random() < M.bell) bell(nextBell); nextBell += 1.2 + Math.random() * 3.2; }
    };
    const iv = setInterval(tick, 300); tick();
    out.gain.linearRampToValueAtTime(1, ctx.currentTime + 4);
    return { stop() { alive = false; clearInterval(iv); const t = ctx.currentTime; out.gain.cancelScheduledValues(t); out.gain.setValueAtTime(out.gain.value, t); out.gain.linearRampToValueAtTime(0, t + 3.5); setTimeout(() => out.disconnect(), 4500); } };
  }

  /** Sunoの曲（ファイル）があるとき */
  function filePlayer(src) {
    const a = new Audio(src); a.loop = true; a.volume = 0; if (on) a.play().catch(() => {});
    let v = 0; const up = setInterval(() => { v = Math.min(0.5, v + 0.02); a.volume = v; if (v >= 0.5) clearInterval(up); }, 100);
    return { a, stop() { clearInterval(up); let w = a.volume; const t = setInterval(() => { w -= 0.03; if (w <= 0) { a.pause(); clearInterval(t); } else a.volume = w; }, 100); } };
  }

  return {
    /** 最初のタップのときに呼ぶ（ブラウザは、さわるまで音を出させないため） */
    unlock() { init(); if (ctx && ctx.state === 'suspended') ctx.resume(); },
    play(id) {
      if (cur && cur.id === id) return; this.unlock(); if (!ctx) return;
      if (cur) cur.p.stop();
      const p = SUNO[id] ? filePlayer(SUNO[id]) : player(id); cur = { id, p };
    },
    setOn(v) { on = v; if (master) master.gain.setTargetAtTime(v ? 0.9 : 0, ctx.currentTime, 0.3); if (cur?.p.a) v ? cur.p.a.play().catch(() => {}) : cur.p.a.pause(); },
    pause() { if (ctx) ctx.suspend(); if (cur?.p.a) cur.p.a.pause(); },
    resume() { if (ctx) ctx.resume(); if (on && cur?.p.a) cur.p.a.play().catch(() => {}); },
    get on() { return on; },
  };
}
