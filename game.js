/* 聖誕市集的明太子之戀 — 遊戲引擎
 * 台詞全部來自 story.js（由 tools/parse_script.py 從 story/script.md 產生），這裡不寫死任何台詞。
 */
(() => {
  'use strict';

  const S = window.STORY;
  const params = new URLSearchParams(location.search);
  const DEBUG = params.get('debug') === '1';

  // ============================================================ 設定
  const TYPE_MS = 35;                 // 打字機速度（每字）
  const AUTO_BASE = 900;              // 自動模式：每句停留 = 基本 + 每字
  const AUTO_PER_CHAR = 45;
  const SCORE_MAX = S.scoreMax || 20;
  const TRUE_LOVE = (S.eggs.find(e => e.trueLove) || { min: 18 }).min;

  const LS = { save: 'mentaiko.save.v1', cg: 'mentaiko.cg.v1', mute: 'mentaiko.mute.v1', chapters: 'mentaiko.chapters.v1' };
  const CHAPTERS_ALL_OPEN = false;    // true：章節選擇一開始就全部開放

  // 背景：直式畫面固定的構圖焦點（object-position 的 x），畫面不移動
  const BG = {
    restaurant: { src: 'assets/bg/restaurant.webp', focus: '36%' },  // 自助餐檯（海鮮區＋熱食區）
    door:       { src: 'assets/bg/door.webp',       focus: '36%' },  // 餐廳大門與招牌
    market:     { src: 'assets/bg/market.webp',     focus: '4%' },   // 烤棉花糖攤位
    tree:       { src: 'assets/bg/tree.webp',       focus: '49%' },  // 聖誕樹
  };

  // 立繪：top / h 是佔畫面高度的比例（依臉的大小對齊三個角色）
  const SPRITE = {
    lingling: { top: .20, h: .64, exprs: ['cold', 'smile', 'shy', 'surprised', 'fierce', 'gentle'] },
    yurou:    { top: .275, h: .49, exprs: ['happy', 'sparkle', 'shy', 'scared', 'surprised', 'moved'] },
    villain:  { top: .26, h: .46, exprs: ['creepy', 'smug', 'rage'] },
  };
  const ORDER = ['lingling', 'villain', 'yurou'];    // 左 → 右
  const SLOTS = { 1: [50], 2: [29, 71], 3: [21, 50, 79] };
  const spriteSrc = (who, expr) => `assets/sprites/${who}/${expr}.png`;

  const CGS = {
    kiss: { src: 'assets/cg/kiss.png', name: '初雪之吻' },
    happyend: { src: 'assets/cg/happyend.png', name: 'HAPPY END' },
  };

  // ============================================================ 工具
  const $ = (sel, root = document) => root.querySelector(sel);
  const el = {
    game: $('#game'), bgLayer: $('#bgLayer'), cgLayer: $('#cgLayer'), cgWrap: $('.cg-wrap'), cgImg: $('.cg-img'),
    stamp: $('.stamp'), stage: $('#stage'), snow: $('#snow'), sparkles: $('#sparkles'), speed: $('#speedLines'),
    pinkGlow: $('#pinkGlow'), dim: $('#dim'), caption: $('#caption'),
    dialog: $('#dialog'), name: $('#dialog .namebox'), text: $('#dialog .text'), endScore: $('.end-score'),
    choices: $('#choices'), q: $('#choices .q'), opts: $('#choices .opts'),
    hud: $('#hud'), meter: $('.meter'), bar: $('.meter .bar i'), num: $('.meter .num'),
    card: $('#chapterCard'), flash: $('#flash'), fade: $('#fade'), floaters: $('#floaters'),
    item: $('#itemPopup'), log: $('#log'), logList: $('.log-list'),
    confirm: $('#confirm'), title: $('#title'), loading: $('#title .loading'), chapters: $('#chapters'), chapterList: $('.chapter-list'), album: $('#album'), albumGrid: $('.album-grid'), albumView: $('.album-view'),
    debug: $('#debug'),
  };
  const btn = act => $(`[data-act="${act}"]`);

  const store = {
    get(k, d = null) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 無痕模式或容量已滿 */ } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } },
  };

  const wait = ms => new Promise(r => setTimeout(r, ms));
  const nextFrame = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  const rand = (a, b) => a + Math.random() * (b - a);

  // 執行權杖：跳轉 / 回標題時遞增，讓舊的劇本流程自動停下
  let runId = 0;
  class Abort extends Error {}
  const alive = id => { if (id !== runId) throw new Abort(); };
  async function sleep(ms, id) { await wait(ms); alive(id); }

  // ============================================================ 預載
  const images = {};
  function loadImage(src) {
    if (images[src]) return images[src];
    images[src] = new Promise(res => {
      const img = new Image();
      img.onload = () => (img.decode ? img.decode().catch(() => {}) : Promise.resolve()).then(() => res(img));
      img.onerror = () => res(img);
      img.src = src;
    });
    return images[src];
  }
  const spriteSize = {};
  async function preloadAll() {
    const list = [];
    Object.values(BG).forEach(b => list.push(b.src));
    Object.entries(SPRITE).forEach(([who, c]) => c.exprs.forEach(e => list.push(spriteSrc(who, e))));
    Object.values(CGS).forEach(c => list.push(c.src));
    list.push('assets/items/albatross.png?v=2');
    let done = 0;
    await Promise.all(list.map(src => loadImage(src).then(img => {
      done++;
      el.loading.textContent = done < list.length ? `載入中 ${Math.round(done / list.length * 100)}%` : '';
      const m = src.match(/sprites\/(\w+)\//);
      if (m && !spriteSize[m[1]] && img.naturalWidth) spriteSize[m[1]] = { w: img.naturalWidth, h: img.naturalHeight };
    })));
  }

  // ============================================================ 音效（WebAudio）與 BGM
  const Sound = {
    ctx: null, master: null, muted: store.get(LS.mute, false),
    bgmEl: null, bgmKey: null, bgmBus: null, pending: null, available: null,

    init() {
      if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); return; }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try {
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.8;
        this.master.connect(this.ctx.destination);
        this.bgmBus = this.ctx.createGain();
        this.bgmBus.gain.value = 0.5;
        this.bgmBus.connect(this.master);
        if (this.pending) { const [n, v] = this.pending; this.pending = null; this.bgmKey = null; this.bgm(n, v); }
      } catch (e) { this.ctx = null; }
    },
    // assets/audio/ 有哪些 mp3：讀 index.json（tools/audio_manifest.py 產生）；
    // 在本機測試時另外讀資料夾清單，放進 mp3 就能直接聽。線上（GitHub Pages）不列資料夾，所以只看 index.json。
    async discover() {
      if (this.available) return this.available;
      const set = this.available = new Set();
      try {
        const r = await fetch('assets/audio/index.json', { cache: 'no-store' });
        if (r.ok) ((await r.json()).files || []).forEach(f => set.add(f));
      } catch (e) { /* 沒有清單就全部用合成 BGM */ }
      if (/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) {
        try {
          const r = await fetch('assets/audio/', { cache: 'no-store' });
          if (r.ok) for (const m of (await r.text()).matchAll(/href="([^"?#]+\.mp3)"/gi)) set.add(decodeURIComponent(m[1].split('/').pop()));
        } catch (e) { /* ignore */ }
      }
      return set;
    },
    setMuted(m) {
      this.muted = m;
      store.set(LS.mute, m);
      if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 0.8, this.ctx.currentTime, 0.02);
      if (this.bgmEl) this.bgmEl.muted = m;
    },
    // 有 assets/audio/<name>.mp3 就播檔案，沒有就用 WebAudio 即時合成（Music）
    async bgm(name, variant = '') {
      // 「淡入」只影響開始的方式：同一首已經在播就不重來（例：第六幕結尾淡入鋼琴 → 第七幕鋼琴）
      const key = name ? `${name}:${variant === 'fadein' ? '' : variant}` : null;
      if (key === this.bgmKey) return;
      this.stopBgm(700);
      this.bgmKey = key;
      if (!name) return;
      if (!this.ctx) { this.pending = [name, variant]; return; }   // 還沒點過畫面：等 AudioContext 建立後再播
      const set = await this.discover();
      if (this.bgmKey !== key) return;
      if (set.has(`${name}.mp3`)) {
        const a = new Audio(`assets/audio/${name}.mp3`);
        a.loop = true; a.volume = 0; a.muted = this.muted;
        if (variant === 'fast') a.playbackRate = 1.2;
        this.bgmEl = a;
        const vol = variant === 'distant' ? 0.25 : 0.55;
        a.play().then(() => this.fadeVol(a, vol, variant === 'fadein' ? 3500 : 900)).catch(() => {});
      } else {
        Music.play(this.ctx, this.bgmBus, name, variant);
      }
    },
    stopBgm(ms = 0) {
      const a = this.bgmEl;
      this.bgmEl = null; this.bgmKey = null; this.pending = null;
      Music.stop(ms);
      if (!a) return;
      if (!ms) { a.pause(); return; }
      this.fadeVol(a, 0, ms).then(() => a.pause());
    },
    fadeVol(a, to, ms) {
      return new Promise(res => {
        const from = a.volume, t0 = performance.now();
        const step = now => {
          const k = Math.min(1, (now - t0) / ms);
          try { a.volume = from + (to - from) * k; } catch (e) { /* ignore */ }
          k < 1 ? requestAnimationFrame(step) : res();
        };
        requestAnimationFrame(step);
      });
    },

    // ---- 合成音效
    tone({ type = 'sine', f = 440, f2 = 0, t = 0, dur = .15, vol = .2, attack = .005, dest = null }) {
      const c = this.ctx, now = c.currentTime + t;
      const o = c.createOscillator(), g = c.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f, now);
      if (f2) o.frequency.exponentialRampToValueAtTime(f2, now + dur);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(vol, now + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      o.connect(g).connect(dest || this.master);
      o.start(now); o.stop(now + dur + .05);
    },
    noise({ t = 0, dur = .3, vol = .5, freq = 800, q = .7 }) {
      const c = this.ctx, now = c.currentTime + t;
      const len = Math.ceil(c.sampleRate * dur);
      const buf = c.createBuffer(1, len, c.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2);
      const src = c.createBufferSource(); src.buffer = buf;
      const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq; f.Q.value = q;
      const g = c.createGain(); g.gain.value = vol;
      src.connect(f).connect(g).connect(this.master);
      src.start(now);
    },
    bell(f, t, vol = .16) {
      // 鐘聲：非整數倍泛音＋長尾音
      [[1, 1], [2.01, .5], [2.76, .35], [4.07, .2], [5.43, .1]].forEach(([m, v]) =>
        this.tone({ f: f * m, t, dur: 2.6 / Math.sqrt(m), vol: vol * v, attack: .004 }));
    },
    play(name) {
      if (!this.ctx || this.muted) return;
      switch (name) {
        case 'click':
          this.tone({ type: 'triangle', f: 1500, f2: 900, dur: .05, vol: .07 });
          break;
        case 'choice':
          this.tone({ type: 'sine', f: 660, dur: .1, vol: .14 });
          this.tone({ type: 'sine', f: 990, t: .07, dur: .16, vol: .14 });
          break;
        case 'heart':
          [880, 1109, 1319, 1760].forEach((f, i) => this.tone({ type: 'sine', f, t: i * .07, dur: .3, vol: .1 }));
          this.tone({ type: 'triangle', f: 2637, t: .3, dur: .4, vol: .05 });
          break;
        case 'boom':
          this.noise({ dur: .45, vol: .9, freq: 1100 });
          this.tone({ type: 'sine', f: 150, f2: 36, dur: .55, vol: .9, attack: .002 });
          this.tone({ type: 'square', f: 70, f2: 30, dur: .25, vol: .18, attack: .002 });
          break;
        case 'stamp':
          this.noise({ dur: .18, vol: .5, freq: 500 });
          this.tone({ type: 'sine', f: 110, f2: 50, dur: .25, vol: .5, attack: .002 });
          break;
        case 'item':
          [523, 659, 784, 1047].forEach((f, i) => this.tone({ type: 'triangle', f, t: i * .09, dur: .25, vol: .16 }));
          [1047, 1319, 1568].forEach(f => this.tone({ type: 'sine', f, t: .4, dur: .9, vol: .08 }));
          this.tone({ type: 'sine', f: 2093, t: .55, dur: .6, vol: .05 });
          break;
        case 'endbell':
          [[1319, 0], [1047, .38], [1175, .76], [784, 1.14], [784, 1.9], [1175, 2.28], [1319, 2.66], [1047, 3.04]]
            .forEach(([f, t]) => this.bell(f, t));
          break;
        case 'whoosh':
          this.noise({ dur: .35, vol: .25, freq: 2400, q: 1.5 });
          break;
      }
    },
  };

  // ============================================================ 合成 BGM（沒有 mp3 時使用）
  // 五首原創循環曲，全部用 WebAudio 即時合成；以「預排程」方式每 50ms 排下一小段音符。
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  const noiseCache = new WeakMap();
  function noiseBuf(c) {
    let b = noiseCache.get(c);
    if (!b) {
      b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
      const d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      noiseCache.set(c, b);
    }
    return b;
  }
  function osc(c, type, f, t, end, dest, detune = 0) {
    const o = c.createOscillator();
    o.type = type; o.frequency.value = f; o.detune.value = detune;
    o.connect(dest); o.start(t); o.stop(end);
    return o;
  }
  function noise(c, t, dur, dest) {
    const s = c.createBufferSource();
    s.buffer = noiseBuf(c);
    s.connect(dest);
    s.start(t, Math.random() * 1.5, dur + .05);
    return s;
  }
  function gainEnv(c, t, peak, attack, decayTo, decayT, releaseAt, releaseT, dest) {
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0001, decayTo), t + attack + decayT);
    g.gain.setTargetAtTime(0.0001, Math.max(releaseAt, t + attack + decayT), releaseT);
    g.connect(dest);
    return g;
  }

  // 樂器：(context, 輸出, 開始時間, midi, 長度秒, 力度)
  const INST = {
    piano(c, o, t, m, d, v) {
      const f = mtof(m);
      const g = gainEnv(c, t, v, .005, v * .3, .5, t + d, .3, o);
      const lp = c.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(Math.min(9000, f * 7), t);
      lp.frequency.exponentialRampToValueAtTime(Math.max(400, f * 1.6), t + 1.6);
      lp.connect(g);
      const end = t + d + 1.4;
      [[1, 'triangle', 1], [2, 'sine', .3], [3, 'sine', .1]].forEach(([k, type, a]) => {
        const gg = c.createGain(); gg.gain.value = a; gg.connect(lp);
        osc(c, type, f * k, t, end, gg, k === 2 ? 3 : 0);
      });
    },
    epiano(c, o, t, m, d, v) {           // 電鋼琴（FM）
      const f = mtof(m), end = t + d + 1.2;
      const g = gainEnv(c, t, v, .006, v * .35, .8, t + d, .25, o);
      const car = c.createOscillator(); car.frequency.value = f;
      const mod = c.createOscillator(); mod.frequency.value = f;
      const mg = c.createGain();
      mg.gain.setValueAtTime(f * 1.4, t); mg.gain.exponentialRampToValueAtTime(f * .08, t + .6);
      mod.connect(mg).connect(car.frequency); car.connect(g);
      car.start(t); mod.start(t); car.stop(end); mod.stop(end);
    },
    vibes(c, o, t, m, d, v) {            // 顫音琴
      const f = mtof(m), end = t + Math.max(d, .3) + 1.5;
      const g = gainEnv(c, t, v, .004, v * .4, .3, t + Math.max(d, .3), .45, o);
      const trem = c.createGain(); trem.gain.value = 1; trem.connect(g);
      const lfo = c.createOscillator(); lfo.frequency.value = 5.2;
      const lg = c.createGain(); lg.gain.value = .25; lfo.connect(lg).connect(trem.gain);
      lfo.start(t); lfo.stop(end);
      osc(c, 'sine', f, t, end, trem);
      const h = c.createGain(); h.gain.value = .12; h.connect(trem); osc(c, 'sine', f * 4, t, end, h);
    },
    bell(c, o, t, m, d, v) {             // 鐵琴、鈴鐺
      const f = mtof(m);
      [[1, 1, 1.4], [2.76, .35, .6], [5.4, .15, .3]].forEach(([k, a, dec]) => {
        const g = gainEnv(c, t, v * a, .002, v * a * .2, dec, t + dec, .4, o);
        osc(c, 'sine', f * k, t, t + dec + 1.4, g);
      });
    },
    bass(c, o, t, m, d, v) {
      const f = mtof(m), end = t + d + .3;
      const g = gainEnv(c, t, v, .012, v * .55, Math.max(.05, d * .9), t + d * .95, .06, o);
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 650; lp.connect(g);
      osc(c, 'triangle', f, t, end, lp);
      const s = c.createGain(); s.gain.value = .7; s.connect(lp); osc(c, 'sine', f, t, end, s);
    },
    pluck(c, o, t, m, d, v) {            // 木吉他、撥弦
      const f = mtof(m), dec = Math.min(1.6, d + .5), end = t + dec + .3;
      const g = gainEnv(c, t, v, .003, v * .05, dec, t + dec, .1, o);
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 1.5;
      lp.frequency.setValueAtTime(Math.min(7000, f * 8), t);
      lp.frequency.exponentialRampToValueAtTime(Math.max(300, f * 1.4), t + .35);
      lp.connect(g);
      osc(c, 'sawtooth', f, t, end, lp, -4);
      osc(c, 'triangle', f, t, end, lp, 5);
    },
    pad(c, o, t, m, d, v) {
      const f = mtof(m), end = t + d + 1.2;
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(v, t + Math.min(.8, d / 2));
      g.gain.setValueAtTime(v, t + d);
      g.gain.linearRampToValueAtTime(0.0001, t + d + 1);
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1100;
      lp.connect(g); g.connect(o);
      osc(c, 'sawtooth', f, t, end, lp, -8);
      osc(c, 'sawtooth', f, t, end, lp, 8);
    },
    kick(c, o, t, m, d, v) {
      const g = gainEnv(c, t, v, .002, .0001, .28, t + .28, .05, o);
      const os = c.createOscillator();
      os.frequency.setValueAtTime(120, t); os.frequency.exponentialRampToValueAtTime(42, t + .12);
      os.connect(g); os.start(t); os.stop(t + .35);
    },
    heart(c, o, t, m, d, v) {            // 心跳
      const g = gainEnv(c, t, v, .004, .0001, .22, t + .22, .05, o);
      const os = c.createOscillator();
      os.frequency.setValueAtTime(70, t); os.frequency.exponentialRampToValueAtTime(36, t + .15);
      os.connect(g); os.start(t); os.stop(t + .3);
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 140;
      const ng = gainEnv(c, t, v * .5, .003, .0001, .1, t + .1, .03, o);
      lp.connect(ng); noise(c, t, .12, lp);
    },
    brush(c, o, t, m, d, v) {
      const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2800; f.Q.value = .6;
      f.connect(gainEnv(c, t, v, .01, .0001, .2, t + .2, .04, o));
      noise(c, t, .25, f);
    },
    hat(c, o, t, m, d, v) {
      const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 7500;
      f.connect(gainEnv(c, t, v, .002, .0001, .05, t + .05, .02, o));
      noise(c, t, .08, f);
    },
    ride(c, o, t, m, d, v) {
      const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 8500; f.Q.value = 1.2;
      f.connect(gainEnv(c, t, v, .002, v * .1, .35, t + .35, .1, o));
      noise(c, t, .5, f);
    },
    shaker(c, o, t, m, d, v) {
      const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 5500;
      f.connect(gainEnv(c, t, v, .015, .0001, .07, t + .07, .02, o));
      noise(c, t, .1, f);
    },
    sleaze(c, o, t, m, d, v) {           // 猥瑣的薩克斯風：從下方滑上來、拖長的顫音、哇音
      const f = mtof(m), hold = Math.max(d, .12), end = t + hold + .4;
      const g = gainEnv(c, t, v, .035, v * .75, .25, t + hold, .07, o);
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 4;
      lp.frequency.setValueAtTime(f * 1.5, t);
      lp.frequency.linearRampToValueAtTime(f * 4.5, t + .08);
      lp.frequency.setTargetAtTime(f * 2.6, t + .1, .15);
      lp.connect(g);
      const vib = c.createGain();                      // 顫音晚一點才出現，聽起來比較「黏」
      vib.gain.setValueAtTime(0, t); vib.gain.linearRampToValueAtTime(0, t + .18); vib.gain.linearRampToValueAtTime(f * .018, t + .45);
      const lfo = c.createOscillator(); lfo.frequency.value = 5.6; lfo.connect(vib); lfo.start(t); lfo.stop(end);
      [['sawtooth', 0, 1], ['square', -7, .45]].forEach(([type, det, a]) => {
        const og = c.createGain(); og.gain.value = a; og.connect(lp);
        const os = osc(c, type, f, t, end, og, det);
        os.frequency.setValueAtTime(f * .9, t);        // 滑音：從大約一個半音下方挑上來
        os.frequency.exponentialRampToValueAtTime(f, t + .1);
        vib.connect(os.frequency);
      });
    },
    snap(c, o, t, m, d, v) {             // 彈指
      const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2100; f.Q.value = 2.5;
      f.connect(gainEnv(c, t, v, .001, .0001, .045, t + .045, .01, o));
      noise(c, t, .06, f);
    },
    sleigh(c, o, t, m, d, v) {           // 雪橇鈴
      for (let k = 0; k < 3; k++) {
        const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 9000 + k * 900; f.Q.value = 6;
        const tt = t + k * .013;
        f.connect(gainEnv(c, tt, v * (1 - k * .25), .001, .0001, .07, tt + .07, .02, o));
        noise(c, tt, .1, f);
      }
    },
  };

  // 曲目：每首 8 小節循環；事件 {b: 拍, i: 樂器, m: midi, d: 拍長, v: 力度, w: 只在第幾輪播放}
  function bars(n, fn) { const E = []; for (let b = 0; b < n; b++) fn(b, b * 4, E); return E; }
  const melody = (E, o, notes, inst, v, w) => notes.forEach(([x, m, d]) => E.push({ b: o + x, i: inst, m, d, v, w }));

  const TRACKS = {
    // 第一幕：輕快爵士（F 大調，搖擺）
    jazz: () => ({
      bpm: 138, vol: .58,
      events: bars(8, (b, o, E) => {
        const chords = [[57, 60, 64], [54, 60, 64], [58, 62, 65], [58, 64, 69], [55, 60, 64], [54, 60, 64], [58, 62, 65], [58, 64, 69]];
        const walk = [[41, 45, 48, 39], [38, 42, 45, 44], [43, 46, 50, 49], [48, 52, 50, 46], [45, 47, 48, 39], [38, 42, 45, 44], [43, 45, 46, 47], [48, 45, 43, 40]];
        const mel = [
          [[0, 72, .6], [.67, 69, .3], [1, 72, .6], [1.67, 74, .3], [2, 76, .6], [2.67, 77, 1.2]],
          [[.67, 78, .3], [1, 76, .6], [1.67, 72, .3], [2, 74, 1.5]],
          [[0, 70, .6], [.67, 74, .3], [1, 77, .6], [1.67, 74, .3], [2, 70, .6], [2.67, 67, 1]],
          [[0, 69, .6], [.67, 70, .3], [1, 72, 1], [2.67, 76, .3], [3, 79, 1]],
          [[0, 76, .6], [.67, 72, .3], [1, 69, 1], [2.67, 67, .3], [3, 69, 1]],
          [[0, 66, .6], [.67, 69, .3], [1, 72, .6], [1.67, 74, .3], [2, 78, 1.5]],
          [[0, 77, .6], [.67, 74, .3], [1, 70, .6], [1.67, 74, .3], [2, 72, .6], [2.67, 70, 1]],
          [[0, 69, .6], [.67, 67, .3], [1, 64, 1], [2.67, 67, .3], [3, 72, .9]],
        ];
        walk[b].forEach((m, k) => E.push({ b: o + k, i: 'bass', m, d: .9, v: .5 }));
        chords[b].forEach(m => { E.push({ b: o, i: 'epiano', m, d: 1.3, v: .1 }); E.push({ b: o + 1.67, i: 'epiano', m, d: .3, v: .085 }); });
        [0, 1, 1.67, 2, 3, 3.67].forEach(x => E.push({ b: o + x, i: 'ride', v: x % 1 ? .05 : .08 }));
        [1, 3].forEach(x => { E.push({ b: o + x, i: 'hat', v: .07 }); E.push({ b: o + x, i: 'brush', v: .06 }); });
        melody(E, o, mel[b], 'vibes', .2, n => n % 3 !== 2);
      }),
    }),
    // 第二幕：心跳＋柔和和弦（越來越心動）
    heartbeat: () => ({
      bpm: 72, vol: 1.35,
      events: bars(8, (b, o, E) => {
        for (let k = 0; k < 4; k++) { E.push({ b: o + k, i: 'heart', v: .55 }); E.push({ b: o + k + .3, i: 'heart', v: .35 }); }
        if (b % 2 === 0) {
          const ch = [[60, 64, 67, 71], [57, 60, 64, 67], [57, 60, 64, 65], [55, 59, 62, 64]][b / 2];
          ch.forEach(m => E.push({ b: o, i: 'pad', m, d: 7.6, v: .035 }));
          E.push({ b: o, i: 'bass', m: [36, 33, 41, 43][b / 2], d: 7.5, v: .22 });
        }
        const tw = { 0: [[2, 79]], 2: [[1, 76], [2.5, 79]], 4: [[2, 81]], 6: [[0, 79], [2, 74]], 7: [[2, 71]] }[b] || [];
        tw.forEach(([x, m]) => E.push({ b: o + x, i: 'epiano', m, d: 1.5, v: .07 }));
      }),
    }),
    // 第三幕：輕快吉他（G 大調）
    guitar: () => ({
      bpm: 108, vol: .72,
      events: bars(8, (b, o, E) => {
        const shapes = { G: [43, 47, 50, 55, 59, 67], D: [50, 57, 62, 66], Em: [40, 47, 52, 55, 59, 64], C: [48, 52, 55, 60, 64] };
        const seq = ['G', 'D', 'Em', 'C', 'G', 'D', 'C', 'D'];
        const roots = { G: [43, 50], D: [38, 45], Em: [40, 47], C: [36, 43] };
        const notes = shapes[seq[b]];
        [[0, 'd', .14], [1, 'd', .1], [1.5, 'u', .07], [2.5, 'u', .07], [3, 'd', .1], [3.5, 'u', .07]].forEach(([x, dir, v]) => {
          const ns = dir === 'd' ? notes : notes.slice(-4).reverse();
          ns.forEach((m, k) => E.push({ b: o + x + k * .025, i: 'pluck', m, d: dir === 'd' ? .9 : .45, v }));
        });
        E.push({ b: o, i: 'bass', m: roots[seq[b]][0], d: 1.8, v: .4 });
        E.push({ b: o + 2, i: 'bass', m: roots[seq[b]][1], d: 1.8, v: .35 });
        for (let k = 0; k < 8; k++) E.push({ b: o + k / 2, i: 'shaker', v: k % 2 ? .05 : .03 });
        [0, 2].forEach(x => E.push({ b: o + x, i: 'kick', v: .3 }));
        [1, 3].forEach(x => E.push({ b: o + x, i: 'brush', v: .09 }));
        const mel = [
          [[0, 74, .5], [.5, 71, .5], [1, 74, .5], [1.5, 76, .5], [2, 79, 1.5]],
          [[0, 78, .5], [.5, 76, .5], [1, 74, 1], [2.5, 69, .5], [3, 74, 1]],
          [[0, 76, .5], [.5, 74, .5], [1, 71, 1], [2, 67, .5], [2.5, 71, .5], [3, 76, 1]],
          [[0, 72, 1.5], [1.5, 74, .5], [2, 76, .5], [2.5, 74, .5], [3, 72, 1]],
          [[0, 71, .5], [.5, 74, .5], [1, 79, 1], [2, 78, .5], [2.5, 76, .5], [3, 74, 1]],
          [[0, 69, .5], [.5, 74, .5], [1, 78, 1], [2, 76, .5], [2.5, 74, .5], [3, 69, 1]],
          [[0, 76, 1], [1, 74, .5], [1.5, 72, .5], [2, 71, 1], [3, 72, 1]],
          [[0, 74, 2], [2, 78, .5], [2.5, 81, .5], [3, 78, 1]],
        ];
        melody(E, o, mel[b], 'pluck', .17, n => n % 3 !== 2);
      }),
    }),
    // 第四、五幕與結局：聖誕歌（鐵琴旋律＋雪橇鈴）
    christmas: () => ({
      bpm: 116, vol: .7,
      events: bars(8, (b, o, E) => {
        const ch = { C: [60, 64, 67], Am: [57, 60, 64], F: [57, 60, 65], G: [55, 59, 62], Dm: [57, 62, 65] };
        const rt = { C: 36, Am: 45, F: 41, G: 43, Dm: 38 };
        const seq = [['C'], ['Am'], ['F'], ['G'], ['C'], ['Am'], ['Dm', 'G'], ['C']][b];
        seq.forEach((name, h) => {
          const x0 = h * (4 / seq.length), len = 4 / seq.length;
          for (let k = 0; k < len; k++) ch[name].forEach(m => E.push({ b: o + x0 + k, i: 'pluck', m, d: .25, v: k % 2 ? .05 : .07 }));
          E.push({ b: o + x0, i: 'bass', m: rt[name], d: Math.min(2, len) - .1, v: .4 });
          if (len === 4) E.push({ b: o + 2, i: 'bass', m: rt[name] + 7, d: 1.9, v: .35 });
          ch[name].forEach(m => E.push({ b: o + x0, i: 'pad', m: m + 12, d: len - .2, v: .02 }));
        });
        for (let k = 0; k < 8; k++) E.push({ b: o + k / 2, i: 'sleigh', v: k % 2 ? .04 : .06 });
        [0, 2].forEach(x => E.push({ b: o + x, i: 'kick', v: .28 }));
        [1, 3].forEach(x => E.push({ b: o + x, i: 'brush', v: .08 }));
        const mel = [
          [[0, 76, .5], [.5, 76, .5], [1, 79, 1], [2, 77, .5], [2.5, 76, .5], [3, 74, 1]],
          [[0, 72, .5], [.5, 74, .5], [1, 76, 1], [2, 81, 1], [3, 79, 1]],
          [[0, 77, .5], [.5, 77, .5], [1, 81, 1], [2, 79, .5], [2.5, 77, .5], [3, 76, 1]],
          [[0, 74, 1.5], [1.5, 71, .5], [2, 74, .5], [2.5, 77, .5], [3, 79, 1]],
          [[0, 79, .5], [.5, 76, .5], [1, 72, 1], [2, 76, .5], [2.5, 79, .5], [3, 84, 1]],
          [[0, 81, 1], [1, 79, .5], [1.5, 76, .5], [2, 72, 1], [3, 76, 1]],
          [[0, 77, .5], [.5, 76, .5], [1, 74, 1], [2, 79, .5], [2.5, 77, .5], [3, 74, 1]],
          [[0, 72, 2], [3, 67, 1]],
        ];
        melody(E, o, mel[b], 'bell', .2, n => n % 4 !== 3);
      }),
    }),
    // 第六幕・噁女亘登場：猥瑣又滑稽（D 小調，低音半音一路往下爬，薩克斯風滑音＋彈指）
    villain: () => ({
      bpm: 100, vol: 1.05,
      events: bars(8, (b, o, E) => {
        const roots = [38, 37, 36, 35, 34, 33, 34, 33];
        const r = roots[b], next = roots[(b + 1) % 8];
        [[0, r, .45, .5], [1, r + 7, .3, .32], [2, r, .45, .45], [3, r + 7, .3, .32], [3.67, next + 1, .25, .3]]
          .forEach(([x, m, d, v]) => E.push({ b: o + x, i: 'bass', m, d, v }));
        const chord = [[50, 53, 57], [49, 53, 57], [48, 53, 57], [47, 53, 57], [46, 50, 53], [45, 49, 52], [46, 50, 53], [45, 49, 55]][b];
        [1, 3].forEach(x => chord.forEach(m => E.push({ b: o + x, i: 'pluck', m, d: .12, v: .05 })));
        [1, 3].forEach(x => E.push({ b: o + x, i: 'snap', v: .16 }));
        [0, 2].forEach(x => E.push({ b: o + x, i: 'kick', v: .22 }));
        [.67, 1.67, 2.67, 3.67].forEach(x => E.push({ b: o + x, i: 'hat', v: .035 }));
        const mel = [
          [[1.67, 65, .3], [2, 64, .3], [2.67, 65, .3], [3, 69, 1.3]],
          [[.67, 68, .3], [1, 69, .6], [1.67, 65, .3], [2, 62, 1.6]],
          [[1.67, 65, .3], [2, 64, .3], [2.67, 65, .3], [3, 69, 1]],
          [[0, 72, .3], [.67, 71, .3], [1, 70, .3], [1.67, 69, .3], [2, 68, .3], [2.67, 69, 1.2]],
          [[.67, 70, .3], [1, 74, .6], [1.67, 73, .3], [2, 74, 1.6]],
          [[.67, 73, .3], [1, 72, .3], [1.67, 71, .3], [2, 70, .3], [2.67, 69, 1.2]],
          [[.67, 70, .3], [1, 69, .3], [1.67, 67, .3], [2, 65, .6], [2.67, 64, .3], [3, 65, .6]],
          [[0, 61, .6], [1, 64, .6], [2, 67, .3], [2.67, 70, .3], [3, 69, .9]],
        ];
        melody(E, o, mel[b], 'sleaze', .13);
        if (b === 1 || b === 4) [[3.5, 86], [3.75, 86]].forEach(([x, m]) => E.push({ b: o + x, i: 'bell', m, d: .2, v: .05 }));  // 眨眼的「叮叮」
      }),
    }),
    // 第六、七幕：抒情鋼琴（C 大調）
    piano: () => ({
      bpm: 66, vol: 2.6,
      events: bars(8, (b, o, E) => {
        const arps = [[48, 55, 60, 64, 67, 64, 60, 55], [47, 55, 59, 62, 67, 62, 59, 55], [45, 52, 57, 60, 64, 60, 57, 52], [43, 52, 55, 59, 64, 59, 55, 52],
          [41, 48, 53, 57, 60, 57, 53, 48], [40, 48, 52, 55, 60, 55, 52, 48], [38, 45, 50, 53, 57, 53, 50, 45], [43, 50, 55, 59, 62, 59, 55, 50]];
        arps[b].forEach((m, k) => E.push({ b: o + k / 2, i: 'piano', m, d: k ? .9 : 3.5, v: k ? .1 : .14 }));
        const mel = [
          [[0, 76, 1.5], [1.5, 74, .5], [2, 72, 1], [3, 74, 1]],
          [[0, 74, 1.5], [1.5, 72, .5], [2, 71, 2]],
          [[0, 72, 1.5], [1.5, 71, .5], [2, 69, 1], [3, 72, 1]],
          [[0, 71, 3], [3, 67, 1]],
          [[0, 69, 1.5], [1.5, 72, .5], [2, 77, 1.5], [3.5, 76, .5]],
          [[0, 76, 1.5], [1.5, 74, .5], [2, 72, 2]],
          [[0, 74, 1], [1, 77, 1], [2, 76, 1], [3, 74, 1]],
          [[0, 74, 2], [2, 71, 1], [3, 74, 1]],
        ];
        melody(E, o, mel[b], 'piano', .2, n => n % 2 === 0);
        melody(E, o, mel[b].map(([x, m, d]) => [x, m + 12, d]), 'piano', .13, n => n % 2 === 1);
        if (b % 2 === 0) [[60, 64, 67], [57, 60, 64], [53, 57, 60], [50, 53, 57]][b / 2].forEach(m => E.push({ b: o, i: 'pad', m, d: 7.5, v: .018 }));
      }),
    }),
  };
  const trackCache = {};
  function getTrack(name) {
    if (!TRACKS[name]) return null;
    if (!trackCache[name]) {
      const t = TRACKS[name]();
      t.events.sort((a, b) => a.b - b.b);
      t.loopBeats = 32;
      trackCache[name] = t;
    }
    return trackCache[name];
  }

  function makeReverb(c) {
    const len = c.sampleRate * 2.2, buf = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    }
    const cv = c.createConvolver(); cv.buffer = buf;
    return cv;
  }

  // 一次播放：輸出鏈 = 音量 → (遠處時低通) → bus，另送一份到殘響
  function createPlayer(c, bus, name, variant, startAt) {
    const track = getTrack(name);
    if (!track) return null;
    const out = c.createGain();
    const vol = (track.vol || 1) * (variant === 'distant' ? .45 : 1);
    out.gain.setValueAtTime(0.0001, startAt);
    out.gain.linearRampToValueAtTime(vol, startAt + (variant === 'fadein' ? 4 : 1.2));
    const lp = c.createBiquadFilter(); lp.type = 'lowpass';
    lp.frequency.value = variant === 'distant' ? 900 : 16000;
    const send = c.createGain(); send.gain.value = variant === 'distant' ? .5 : .22;
    const rv = makeReverb(c);
    out.connect(lp).connect(bus);
    out.connect(send).connect(rv).connect(bus);
    const bpm = track.bpm * (variant === 'fast' ? 1.3 : 1);   // 加快：惱羞成怒時
    return { c, track, out, lp, spb: 60 / bpm, start: startAt + .05, i: 0, n: 0, alive: true, timer: 0 };
  }

  function schedulePlayer(p, until) {
    const ev = p.track.events;
    for (let guard = 0; guard < 2000; guard++) {
      const e = ev[p.i];
      const t = p.start + (p.n * p.track.loopBeats + e.b) * p.spb;
      if (t > until) break;
      if ((!e.w || e.w(p.n)) && t >= p.c.currentTime - .02) {
        try { INST[e.i](p.c, p.out, Math.max(t, p.c.currentTime), e.m, (e.d || .5) * p.spb, e.v); } catch (err) { /* 單一音符失敗不影響整首 */ }
      }
      if (++p.i >= ev.length) { p.i = 0; p.n++; }
    }
  }

  const Music = {
    cur: null,
    play(c, bus, name, variant) {
      this.stop(0);
      const p = createPlayer(c, bus, name, variant, c.currentTime);
      if (!p) return;
      this.cur = p;
      const tick = () => { if (p.alive) schedulePlayer(p, c.currentTime + .35); };
      tick();
      p.timer = setInterval(tick, 50);
    },
    stop(ms = 0) {
      const p = this.cur;
      if (!p) return;
      this.cur = null;
      p.alive = false;
      clearInterval(p.timer);
      const now = p.c.currentTime, g = p.out.gain;
      g.cancelScheduledValues(now);
      g.setValueAtTime(Math.max(0.0001, g.value), now);
      g.linearRampToValueAtTime(0.0001, now + Math.max(.03, ms / 1000));
      setTimeout(() => { try { p.out.disconnect(); } catch (e) { /* ignore */ } }, ms + 3000);
    },
    // 測試用：離線渲染一段，回傳峰值與 RMS
    async analyze(name, variant = '', seconds = 20) {
      const OC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
      const c = new OC(2, 44100 * seconds, 44100);
      const master = c.createGain(); master.gain.value = .8; master.connect(c.destination);
      const bus = c.createGain(); bus.gain.value = .5; bus.connect(master);
      const p = createPlayer(c, bus, name, variant, 0);
      schedulePlayer(p, seconds);
      const buf = await c.startRendering();
      let peak = 0, sum = 0;
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > peak) peak = a; sum += d[i] * d[i]; }
      return { name, variant, peak: +peak.toFixed(3), rms: +Math.sqrt(sum / d.length).toFixed(4), loopSeconds: +(p.track.loopBeats * p.spb).toFixed(1) };
    },
  };

  // ============================================================ 狀態
  function freshState() {
    return {
      pos: 0, score: 0, picks: {},
      expr: {}, stage: [], speaker: null, silhouette: false,
      bg: null, bgm: null, dim: false, cg: null, snow: false,
      doll: false, named: false, chapter: 0,
    };
  }
  let st = freshState();
  let debugPolicy = null;       // 'A' / 'B'：除錯用，自動選
  let scoreOverride = null;

  // 節點對狀態的影響（實際播放與「快轉模擬」共用，確保讀檔結果一致）
  function applyLogic(node, s) {
    switch (node.t) {
      case 'chapter':
        s.chapter = node.n; s.stage = []; s.speaker = null; s.bg = node.bg; s.dim = false; s.silhouette = false;
        break;
      case 'scene':
        s.bg = node.bg;
        if (node.bgm) { s.bgm = node.bgm; s.bgmVar = node.bgmVar || ''; }
        break;
      case 'say': {
        const fx = node.fx || [];
        if (fx.includes('cgEnd')) s.cg = null;
        if (fx.includes('villainExit')) s.stage = s.stage.filter(w => w !== 'villain');
        if (fx.includes('itemAlbatross')) s.doll = true;
        if (fx.includes('albatrossNamed')) s.named = true;
        if (fx.includes('snow')) s.snow = true;
        if (node.who && !node.inner) {
          const who = node.who;
          if (!s.stage.includes(who)) s.stage.push(who);
          s.expr[who] = node.expr || s.expr[who] || S.defaultExpr[who];
          s.speaker = who;
          if (who === 'villain') s.silhouette = !!node.silhouette;
        } else if (!node.inner) {
          s.speaker = null;                     // NPC：只有名牌，場上角色全部變暗
        }
        break;
      }
      case 'fx':
        if (node.name === 'bgmStop') { s.bgm = null; s.dim = true; }
        if (node.name === 'bgm') { s.bgm = node.bgm || null; s.bgmVar = node.bgmVar || ''; }
        if (node.name === 'throw') { s.stage = s.stage.filter(w => w !== 'villain'); s.dim = false; s.speaker = null; }
        if (node.name === 'kissCG') {
          s.stage = ['lingling', 'yurou'];
          s.expr.lingling = s.expr.lingling || 'gentle';
          s.expr.yurou = s.expr.yurou || 'shy';
          s.cg = 'kiss';
        }
        break;
    }
  }

  // 從頭快轉到 target（不播放演出），重建畫面狀態
  function simulateTo(target, picks = {}) {
    const s = freshState();
    let i = 0, guard = 0;
    while (i < target && guard++ < 10000) {
      const node = S.nodes[i];
      if (!node || node.t === 'end') break;
      if (node.t === 'choice') {
        const key = picks[node.n] || debugPolicy || 'A';
        const opt = node.opts.find(o => o.key === key) || node.opts[0];
        s.picks[node.n] = opt.key; s.score += opt.score;
        i = opt.to; continue;
      }
      if (node.t === 'goto') { i = node.to; continue; }
      applyLogic(node, s);
      i++;
    }
    s.pos = target;
    return s;
  }

  function save() {
    store.set(LS.save, { v: 1, pos: st.pos, score: st.score, picks: st.picks, t: Date.now() });
  }

  // ============================================================ 背景
  let bgFront = 0, bgCurrent = null;
  function setBg(name, instant = false) {
    if (!name || name === bgCurrent) return;
    bgCurrent = name;
    const cfg = BG[name];
    const imgs = el.bgLayer.querySelectorAll('.bg-img');
    const next = imgs[1 - bgFront], prev = imgs[bgFront];
    next.style.setProperty('--focus', cfg.focus);
    next.style.transition = instant ? 'none' : '';
    prev.style.transition = instant ? 'none' : '';
    next.src = cfg.src;
    next.classList.add('on');
    prev.classList.remove('on');
    bgFront = 1 - bgFront;
  }

  // ============================================================ 立繪
  const spriteEls = {};   // who → { root, anim, body, imgs, front, expr }

  function createSprite(who) {
    const root = document.createElement('div');
    root.className = 'sprite';
    root.dataset.who = who;
    const anim = document.createElement('div'); anim.className = 'sp-anim';
    const body = document.createElement('div'); body.className = 'sp-body';
    const a = new Image(), b = new Image();
    a.alt = b.alt = ''; b.style.opacity = 0;
    body.append(a, b); anim.append(body); root.append(anim);
    const cfg = SPRITE[who], sz = spriteSize[who] || { w: 480, h: 1100 };
    root.style.top = `${cfg.top * 100}%`;
    root.style.height = `${cfg.h * 100}%`;
    root.style.bottom = 'auto';
    root.style.aspectRatio = `${sz.w} / ${sz.h}`;
    el.stage.append(root);
    return spriteEls[who] = { root, anim, body, imgs: [a, b], front: 0, expr: null };
  }

  function setExpr(sp, who, expr, instant) {
    if (sp.expr === expr) return;
    const src = spriteSrc(who, expr);
    if (instant || !sp.expr) {
      sp.imgs[sp.front].src = src; sp.imgs[sp.front].style.opacity = 1;
      sp.imgs[1 - sp.front].style.opacity = 0;
    } else {
      // 交叉淡入
      const back = sp.imgs[1 - sp.front], front = sp.imgs[sp.front];
      back.src = src; back.style.opacity = 1; front.style.opacity = 0;
      sp.front = 1 - sp.front;
    }
    sp.expr = expr;
  }

  function slotsFor(list) {
    const ordered = ORDER.filter(w => list.includes(w));
    const xs = SLOTS[ordered.length] || [];
    const out = {};
    ordered.forEach((w, i) => { out[w] = xs[i]; });
    return out;
  }

  // 依 st.stage 更新立繪：進場（滑入）、退場（淡出）、位置、表情、說話者高亮
  function renderStage({ instant = false, inner = false } = {}) {
    el.stage.classList.toggle('hidden', !!st.cg);
    const pos = slotsFor(st.stage);
    for (const who of Object.keys(spriteEls)) {
      if (!st.stage.includes(who)) {
        const sp = spriteEls[who];
        delete spriteEls[who];
        if (instant) sp.root.remove();
        else sp.anim.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(16px)' }], { duration: 450, easing: 'ease-in', fill: 'forwards' })
          .finished.then(() => sp.root.remove()).catch(() => sp.root.remove());
      }
    }
    for (const who of st.stage) {
      let sp = spriteEls[who];
      const isNew = !sp;
      if (isNew) sp = createSprite(who);
      setExpr(sp, who, st.expr[who] || S.defaultExpr[who], instant || isNew);
      if (isNew) {
        sp.root.style.transition = 'none';
        sp.root.style.left = `${pos[who]}%`;
        void sp.root.offsetWidth;
        sp.root.style.transition = '';
        if (!instant) {
          const fromX = pos[who] < 50 ? -60 : pos[who] > 50 ? 60 : 0;
          sp.anim.animate([{ opacity: 0, transform: `translateX(${fromX}px)` }, { opacity: 1, transform: 'none' }],
            { duration: 520, easing: 'cubic-bezier(.2,.8,.3,1)' });
        }
      } else {
        sp.root.style.left = `${pos[who]}%`;
      }
      if (!inner) {
        sp.root.classList.toggle('speaking', st.speaker === who && !(who === 'villain' && st.silhouette));
        sp.root.classList.toggle('neutral', !st.speaker);
      }
      sp.root.classList.toggle('silhouette', who === 'villain' && st.silhouette);
    }
  }

  // ============================================================ 對話框與打字機
  let typing = null;            // { text, start, n, resolve }
  let waiter = null;            // 等待玩家點擊的 resolver
  let autoMode = false, autoTimer = 0;
  let modalOpen = false;        // 道具彈窗、記錄、相簿開啟時，點擊不推進劇情
  const logItems = [];

  function nameClass(node) {
    if (node.name === '？？？') return 'unknown';
    if (node.who) return node.who;
    return 'npc';
  }

  function showLine(node) {
    el.dialog.classList.remove('hidden', 'ready', 'show-end');
    el.dialog.classList.toggle('inner', !!node.inner);
    el.name.className = 'namebox';
    if (!node.inner && node.name) {
      el.name.textContent = node.name;
      el.name.classList.add(nameClass(node));
    } else {
      el.name.textContent = '';
    }
    return typeText(node.text);
  }

  function typeText(text) {
    return new Promise(resolve => {
      el.text.textContent = '';
      typing = { text, start: performance.now(), n: 0, resolve };
      const tick = now => {
        if (!typing || typing.text !== text) return;
        const n = Math.min(text.length, Math.floor((now - typing.start) / TYPE_MS) + 1);
        if (n !== typing.n) { typing.n = n; el.text.textContent = text.slice(0, n); }
        if (n >= text.length) finishTyping();
        else requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }

  function finishTyping() {
    if (!typing) return;
    const t = typing;
    typing = null;
    el.text.textContent = t.text;
    el.dialog.classList.add('ready');
    t.resolve();
    scheduleAuto(t.text.length);
  }

  function scheduleAuto(len) {
    clearTimeout(autoTimer);
    if (!autoMode || !waiter) return;
    autoTimer = setTimeout(() => { if (autoMode && waiter && !modalOpen) advance(); else scheduleAuto(len); },
      AUTO_BASE + AUTO_PER_CHAR * (len || 10));
  }

  function waitTap() {
    return new Promise(res => {
      waiter = res;
      if (!typing) scheduleAuto(el.text.textContent.length);
    });
  }

  function advance() {
    clearTimeout(autoTimer);
    if (typing) { finishTyping(); return; }
    if (waiter) { const w = waiter; waiter = null; w(); }
  }

  function addLog(entry) {
    logItems.push(entry);
    if (logItems.length > 120) logItems.shift();
  }

  function renderLog() {
    el.logList.innerHTML = '';
    for (const it of logItems) {
      const d = document.createElement('div');
      d.className = 'log-item' + (it.inner ? ' inner' : '') + (it.pick ? ' pick' : '');
      if (it.name) {
        const w = document.createElement('div');
        w.className = `who ${it.cls}`; w.textContent = it.name;
        d.append(w);
      }
      const t = document.createElement('div');
      t.textContent = it.pick ? `▶ ${it.text}` : it.text;
      d.append(t);
      el.logList.append(d);
    }
    el.logList.scrollTop = el.logList.scrollHeight;
  }

  // ============================================================ HUD
  function renderHud(bump = false) {
    el.bar.style.width = `${Math.min(100, st.score / SCORE_MAX * 100)}%`;
    el.num.textContent = st.score;
    el.meter.classList.toggle('has-doll', st.doll);
    $('.meter .doll').title = st.named ? '信天翁娃娃「明太子」' : '信天翁娃娃';
    if (bump) { el.meter.classList.remove('bump'); void el.meter.offsetWidth; el.meter.classList.add('bump'); }
    btn('auto').classList.toggle('on', autoMode);
    btn('mute').classList.toggle('on', Sound.muted);
    btn('mute').textContent = Sound.muted ? '已靜音' : '靜音';
  }

  // ============================================================ 演出
  function showCaption(text) {
    if (!text || text === '同上') return;
    el.caption.textContent = text;
    el.caption.classList.add('on');
    clearTimeout(showCaption.t);
    showCaption.t = setTimeout(() => el.caption.classList.remove('on'), 3200);
  }

  async function chapterCard(node, id) {
    const m = node.title.match(/^(第.+?幕)[：:](.+)$/);
    $('.no', el.card).textContent = m ? m[1] : node.title;
    $('.name', el.card).textContent = m ? m[2] : '';
    el.card.classList.add('on');
    await Promise.race([wait(1700), new Promise(r => { cardSkip = r; })]);
    cardSkip = null;
    el.card.classList.remove('on');
    await sleep(350, id);
  }
  let cardSkip = null;

  function flash() { el.flash.classList.remove('on'); void el.flash.offsetWidth; el.flash.classList.add('on'); }
  function shake() { el.game.classList.remove('shake'); void el.game.offsetWidth; el.game.classList.add('shake'); }

  async function fadeTo(kind, on, ms = 800) {
    el.fade.className = kind;
    el.fade.style.setProperty('--fade-ms', `${ms}ms`);
    void el.fade.offsetWidth;
    el.fade.classList.toggle('on', on);
    await wait(ms);
  }

  function heartFloat(x, y, n) {
    const p = document.createElement('div');
    p.className = 'float-plus'; p.textContent = `♥ +${n}`;
    p.style.left = `${x}px`; p.style.top = `${y}px`;
    el.floaters.append(p);
    setTimeout(() => p.remove(), 1400);
    for (let i = 0; i < 7 + n * 3; i++) {
      const h = document.createElement('div');
      h.className = 'float-heart'; h.textContent = '♥';
      h.style.left = `${x + rand(-60, 60)}px`; h.style.top = `${y + rand(-10, 20)}px`;
      h.style.setProperty('--dx', `${rand(-70, 70)}px`);
      h.style.setProperty('--dy', `${rand(-200, -100)}px`);
      h.style.setProperty('--r', `${rand(-40, 40)}deg`);
      h.style.setProperty('--d', `${rand(1, 1.6)}s`);
      h.style.fontSize = `${rand(12, 22)}px`;
      h.style.animationDelay = `${rand(0, .25)}s`;
      el.floaters.append(h);
      setTimeout(() => h.remove(), 2000);
    }
  }

  function localPoint(target) {
    const g = el.game.getBoundingClientRect(), r = target.getBoundingClientRect();
    return { x: r.left - g.left + r.width / 2, y: r.top - g.top + r.height / 2 };
  }

  // ---- 道具彈出
  function showItem(named) {
    return new Promise(res => {
      modalOpen = true;
      el.item.classList.toggle('named', !!named);
      $('.label', el.item).textContent = named ? '幫信天翁娃娃取名：明太子' : '獲得道具：信天翁娃娃';
      el.item.classList.remove('on'); void el.item.offsetWidth;
      el.item.classList.add('on');
      flash();
      Sound.play('item');
      const opened = performance.now();
      const close = e => {
        e.stopPropagation();
        if (performance.now() - opened < 450) return;   // 防止連點直接關掉
        el.item.removeEventListener('click', close);
        el.item.classList.remove('on');
        modalOpen = false;
        renderHud();
        res();
      };
      el.item.addEventListener('click', close);
    });
  }

  // ---- 集中線
  let speedTimer = 0;
  function startSpeedLines(cx, cy) {
    const c = el.speed, dpr = Math.min(2, devicePixelRatio || 1);
    const w = c.clientWidth, h = c.clientHeight;
    c.width = w * dpr; c.height = h * dpr;
    const ctx = c.getContext('2d');
    const draw = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const R = Math.hypot(w, h);
      const inner = Math.min(w, h) * .3;
      for (let i = 0; i < 110; i++) {
        const a = Math.random() * Math.PI * 2;
        const spread = rand(.004, .014);
        const r0 = inner + rand(0, inner * .8);
        ctx.fillStyle = `rgba(255,255,255,${rand(.35, .85)})`;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
        ctx.lineTo(cx + Math.cos(a - spread) * R, cy + Math.sin(a - spread) * R);
        ctx.lineTo(cx + Math.cos(a + spread) * R, cy + Math.sin(a + spread) * R);
        ctx.closePath(); ctx.fill();
      }
    };
    draw();
    c.classList.add('on');
    clearInterval(speedTimer);
    speedTimer = setInterval(draw, 90);
  }
  function stopSpeedLines() {
    clearInterval(speedTimer);
    el.speed.classList.remove('on');
  }

  // ---- 飄雪（canvas，大小雪花＋景深模糊）
  const Snow = {
    flakes: [], raf: 0, running: false, last: 0, tex: [],
    makeTex() {
      // 三種景深：遠（小、清楚）→ 近（大、模糊）
      this.tex = [[6, .9], [14, .55], [40, .2]].map(([size, hard]) => {
        const c = document.createElement('canvas');
        c.width = c.height = size * 2;
        const g = c.getContext('2d').createRadialGradient(size, size, 0, size, size, size);
        g.addColorStop(0, 'rgba(255,255,255,1)');
        g.addColorStop(hard, 'rgba(255,255,255,.85)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        const ctx = c.getContext('2d'); ctx.fillStyle = g; ctx.fillRect(0, 0, size * 2, size * 2);
        return c;
      });
    },
    resize() {
      const c = el.snow, dpr = Math.min(2, devicePixelRatio || 1);
      this.w = c.clientWidth; this.h = c.clientHeight; this.dpr = dpr;
      c.width = this.w * dpr; c.height = this.h * dpr;
    },
    spawn(anywhere) {
      const z = Math.random();
      const layer = z < .55 ? 0 : z < .9 ? 1 : 2;
      const size = [rand(2, 4.5), rand(5, 9), rand(14, 26)][layer];
      return {
        layer, size,
        x: rand(-20, this.w + 20), y: anywhere ? rand(-20, this.h) : rand(-60, -10),
        vy: [rand(22, 40), rand(40, 70), rand(80, 120)][layer],
        sway: rand(10, 30), phase: rand(0, 6.28), freq: rand(.4, 1.1),
        alpha: [rand(.55, .9), rand(.6, .9), rand(.25, .45)][layer],
      };
    },
    start(instant = false) {
      if (!this.tex.length) this.makeTex();
      this.resize();
      if (!this.running) {
        const n = Math.round(Math.min(160, this.w * this.h / 3200));
        this.flakes = Array.from({ length: n }, () => this.spawn(true));
        this.running = true; this.last = performance.now();
        this.raf = requestAnimationFrame(this.frame);
      }
      if (instant) { el.snow.style.transition = 'none'; void el.snow.offsetWidth; }
      el.snow.classList.add('on');
      if (instant) requestAnimationFrame(() => { el.snow.style.transition = ''; });
    },
    stop() {
      el.snow.classList.remove('on');
      this.running = false;
      cancelAnimationFrame(this.raf);
      const ctx = el.snow.getContext('2d'); ctx.clearRect(0, 0, el.snow.width, el.snow.height);
    },
    frame: now => {
      const s = Snow;
      if (!s.running) return;
      const dt = Math.min(.05, (now - s.last) / 1000); s.last = now;
      const ctx = el.snow.getContext('2d');
      ctx.setTransform(s.dpr, 0, 0, s.dpr, 0, 0);
      ctx.clearRect(0, 0, s.w, s.h);
      const t = now / 1000;
      for (let i = 0; i < s.flakes.length; i++) {
        const f = s.flakes[i];
        f.y += f.vy * dt;
        const x = f.x + Math.sin(t * f.freq + f.phase) * f.sway;
        if (f.y > s.h + 30) { s.flakes[i] = s.spawn(false); continue; }
        ctx.globalAlpha = f.alpha;
        ctx.drawImage(s.tex[f.layer], x - f.size, f.y - f.size, f.size * 2, f.size * 2);
      }
      ctx.globalAlpha = 1;
      s.raf = requestAnimationFrame(s.frame);
    },
  };

  // ---- 結局金色光點
  const Sparkles = {
    raf: 0, items: [], running: false, count: 0, rect: null,
    start(count) {
      const c = el.sparkles, dpr = Math.min(2, devicePixelRatio || 1);
      this.w = c.clientWidth; this.h = c.clientHeight; this.dpr = dpr;
      c.width = this.w * dpr; c.height = this.h * dpr;
      const g = el.game.getBoundingClientRect(), r = el.cgWrap.getBoundingClientRect();
      this.rect = { x: r.left - g.left, y: r.top - g.top, w: r.width, h: r.height };
      this.count = count;
      this.items = [];
      this.running = true;
      cancelAnimationFrame(this.raf);
      this.raf = requestAnimationFrame(this.frame);
    },
    stop() { this.running = false; cancelAnimationFrame(this.raf); el.sparkles.getContext('2d').clearRect(0, 0, el.sparkles.width, el.sparkles.height); },
    spawn(now) {
      const r = this.rect, m = 26;
      // 沿著 CG 外框附近隨機出現
      const side = Math.floor(Math.random() * 4);
      let x, y;
      if (side === 0) { x = rand(r.x - m, r.x + r.w + m); y = rand(r.y - m, r.y + m); }
      else if (side === 1) { x = rand(r.x - m, r.x + r.w + m); y = rand(r.y + r.h - m, r.y + r.h + m); }
      else if (side === 2) { x = rand(r.x - m, r.x + m); y = rand(r.y, r.y + r.h); }
      else { x = rand(r.x + r.w - m, r.x + r.w + m); y = rand(r.y, r.y + r.h); }
      return { x, y, born: now, life: rand(1400, 3200), size: rand(4, 11) };
    },
    frame: now => {
      const s = Sparkles;
      if (!s.running) return;
      while (s.items.length < s.count) { const it = s.spawn(now); it.born -= rand(0, it.life); s.items.push(it); }
      const ctx = el.sparkles.getContext('2d');
      ctx.setTransform(s.dpr, 0, 0, s.dpr, 0, 0);
      ctx.clearRect(0, 0, s.w, s.h);
      ctx.shadowColor = 'rgba(255,214,120,.95)';
      ctx.shadowBlur = 10;
      s.items = s.items.map(it => {
        const k = (now - it.born) / it.life;
        if (k >= 1) return s.spawn(now);
        const a = Math.sin(k * Math.PI);
        const sz = it.size * (.5 + .5 * a);
        ctx.globalAlpha = a;
        ctx.fillStyle = '#fff2c2';
        ctx.beginPath();          // 四角星
        ctx.moveTo(it.x, it.y - sz);
        ctx.quadraticCurveTo(it.x, it.y, it.x + sz, it.y);
        ctx.quadraticCurveTo(it.x, it.y, it.x, it.y + sz);
        ctx.quadraticCurveTo(it.x, it.y, it.x - sz, it.y);
        ctx.quadraticCurveTo(it.x, it.y, it.x, it.y - sz);
        ctx.fill();
        return it;
      });
      ctx.globalAlpha = 1;
      s.raf = requestAnimationFrame(s.frame);
    },
  };

  let heartTimer = 0;
  function endHearts(on) {
    clearInterval(heartTimer);
    if (!on) return;
    heartTimer = setInterval(() => {
      const h = document.createElement('div');
      h.className = 'end-heart';
      h.textContent = '♥';
      h.style.left = `${rand(4, 96)}%`;
      h.style.setProperty('--s', `${rand(12, 26)}px`);
      h.style.setProperty('--d', `${rand(5, 8)}s`);
      h.style.setProperty('--dx', `${rand(-40, 40)}px`);
      h.style.setProperty('--c', Math.random() < .4 ? '#ffd98a' : '#ff8fb4');
      el.floaters.append(h);
      setTimeout(() => h.remove(), 8200);
    }, 380);
  }

  function showCg(name, { reveal = false, ending = false } = {}) {
    el.cgImg.src = CGS[name].src;
    el.game.classList.toggle('ending', ending);
    el.cgImg.classList.remove('reveal');
    if (reveal) { void el.cgImg.offsetWidth; el.cgImg.classList.add('reveal'); }
    el.cgLayer.classList.add('on');
    unlockCg(name);
  }
  function hideCg() {
    el.cgLayer.classList.remove('on');
    el.cgImg.classList.remove('reveal');
    el.cgWrap.classList.remove('truelove');
    el.stamp.classList.remove('on');
  }
  function unlockCg(name) {
    const got = store.get(LS.cg, []);
    if (!got.includes(name)) { got.push(name); store.set(LS.cg, got); }
  }

  // ============================================================ 劇本流程
  async function run(id) {
    try {
      for (;;) {
        alive(id);
        const node = S.nodes[st.pos];
        updateDebug();
        if (!node) return;
        switch (node.t) {
          case 'chapter': await doChapter(node, id); st.pos++; break;
          case 'scene': doScene(node); st.pos++; break;
          case 'say': await doSay(node, id); st.pos++; break;
          case 'choice': await doChoice(node, id); break;
          case 'goto': st.pos = node.to; break;
          case 'fx': await doFx(node, id); st.pos++; break;
          case 'end': await doEnding(id); return;
          default: st.pos++;
        }
      }
    } catch (e) {
      if (!(e instanceof Abort)) throw e;
    }
  }

  async function doChapter(node, id) {
    applyLogic(node, st);
    const rec = store.get(LS.chapters, {});
    rec[node.n] = { picks: { ...st.picks }, t: Date.now() };
    store.set(LS.chapters, rec);
    el.pinkGlow.classList.remove('on');
    el.dim.classList.remove('on');
    renderStage();
    setBg(node.bg);
    el.dialog.classList.add('hidden');
    await chapterCard(node, id);
  }

  function doScene(node) {
    applyLogic(node, st);
    setBg(node.bg);
    if (node.bgm) Sound.bgm(node.bgm, node.bgmVar || '');
    showCaption(node.text);
  }

  async function doSay(node, id) {
    const fx = node.fx || [];
    const hadCg = !!st.cg;
    // 退場演出要在狀態改變前播放
    if (fx.includes('villainExit') && spriteEls.villain) {
      const sp = spriteEls.villain;
      const dir = parseFloat(sp.root.style.left) >= 50 ? 1 : -1;
      Sound.play('whoosh');
      sp.anim.animate([{ transform: 'none', opacity: 1 }, { transform: `translateX(${dir * 120}vw) rotate(${dir * 8}deg)`, opacity: 1 }],
        { duration: 420, easing: 'cubic-bezier(.5,0,.9,.4)', fill: 'forwards' });
      await sleep(380, id);
      delete spriteEls.villain; sp.root.remove();
    }
    applyLogic(node, st);
    save();
    if (hadCg && !st.cg) {             // 親吻 CG 淡出，回到聖誕樹＋立繪
      hideCg();
      renderStage({ instant: true });
      el.stage.style.opacity = 0; void el.stage.offsetWidth;
      el.stage.style.transition = 'opacity .9s ease'; el.stage.style.opacity = '';
      setTimeout(() => { el.stage.style.transition = ''; }, 950);
    } else {
      renderStage({ inner: node.inner });
    }
    if (fx.includes('snow')) Snow.start();
    if (fx.includes('pinkGlow')) { el.pinkGlow.classList.add('on'); pinkLines = 3; }
    if (fx.includes('focusLines') && spriteEls.lingling) {
      const sp = spriteEls.lingling;
      sp.root.classList.add('focus');
      flash();
      await nextFrame();
      const r = sp.root.getBoundingClientRect(), g = el.game.getBoundingClientRect();
      startSpeedLines(r.left - g.left + r.width / 2, r.top - g.top + r.height * .17);
    }
    addLog({ name: node.inner ? null : node.name, cls: nameClass(node), text: node.text, inner: node.inner });

    const typed = showLine(node);
    if (fx.includes('itemAlbatross') || fx.includes('albatrossNamed')) {
      await typed;
      alive(id);
      await sleep(200, id);
      await showItem(fx.includes('albatrossNamed'));
      alive(id);
    }
    await waitTap();
    alive(id);
    // 這句結束後收掉的演出
    if (fx.includes('focusLines')) { stopSpeedLines(); spriteEls.lingling && spriteEls.lingling.root.classList.remove('focus'); }
    if (pinkLines > 0 && --pinkLines === 0) el.pinkGlow.classList.remove('on');
  }
  let pinkLines = 0;

  function doChoice(node, id) {
    save();
    el.q.textContent = node.q;
    el.opts.innerHTML = '';
    el.dialog.classList.remove('ready');
    return new Promise((resolve, reject) => {
      const shown = performance.now();
      let picked = false;
      const pick = (opt, b) => {
        if (picked || performance.now() - shown < 300) return;   // 防止誤觸
        picked = true;
        Sound.play('choice');
        b.classList.add('picked');
        el.choices.classList.add('picked');
        [...el.opts.children].forEach(x => x !== b && x.classList.add('unpicked'));
        const p = localPoint(b);
        st.picks[node.n] = opt.key;
        st.score += opt.score;
        setTimeout(() => { heartFloat(p.x, p.y, opt.score); Sound.play('heart'); renderHud(true); }, 120);
        addLog({ text: opt.text, pick: true });
        setTimeout(() => {
          if (id !== runId) return reject(new Abort());
          el.choices.classList.remove('on', 'picked');
          st.pos = opt.to;
          resolve();
        }, 1100);
      };
      node.opts.forEach(opt => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'opt'; b.dataset.key = opt.key;
        b.textContent = opt.text;
        b.addEventListener('click', e => { e.stopPropagation(); pick(opt, b); });
        el.opts.append(b);
      });
      el.choices.classList.add('on');
      if (pinkLines) { pinkLines = 0; el.pinkGlow.classList.remove('on'); }
      if (debugPolicy) setTimeout(() => {
        if (id !== runId || picked) return;
        const i = debugPolicy === 'B' ? 1 : 0;
        pick(node.opts[i], el.opts.children[i]);
      }, 450);
    });
  }

  async function doFx(node, id) {
    switch (node.name) {
      case 'bgm':                                  // 劇本中途切換／停止 BGM
        applyLogic(node, st);
        if (node.bgm) Sound.bgm(node.bgm, node.bgmVar || '');
        else Sound.stopBgm(node.cut ? 60 : 1200);
        break;
      case 'bgmStop':
        Sound.stopBgm(0);
        applyLogic(node, st);
        await sleep(250, id);
        el.dim.classList.add('on');
        await sleep(500, id);
        break;
      case 'throw': {
        const sp = spriteEls.villain;
        Sound.play('boom');
        shake(); flash();
        if (sp) {
          delete spriteEls.villain;
          sp.anim.animate([
            { transform: 'translate(0,0) rotate(0deg)' },
            { transform: 'translate(-30px,-40px) rotate(-120deg)', offset: .25 },
            { transform: 'translate(40px,120vh) rotate(-620deg)' },
          ], { duration: 950, easing: 'cubic-bezier(.4,0,.8,.5)', fill: 'forwards' });
          setTimeout(() => sp.root.remove(), 1000);
        }
        applyLogic(node, st);
        el.dim.classList.remove('on');
        await sleep(1000, id);
        renderStage();
        break;
      }
      case 'kissCG': {
        // 1. 兩人立繪往中間靠近後淡出
        st.stage = ['lingling', 'yurou'];
        st.expr.lingling = st.expr.lingling || 'gentle';
        st.expr.yurou = st.expr.yurou || 'shy';
        st.speaker = null;
        renderStage();
        await sleep(650, id);
        const L = spriteEls.lingling, Y = spriteEls.yurou;
        if (L) L.root.style.left = '43%';
        if (Y) Y.root.style.left = '57%';
        await sleep(900, id);
        el.stage.style.transition = 'opacity .7s ease';
        el.stage.style.opacity = 0;
        el.dialog.classList.add('hidden');
        // 2. 畫面淡成柔和的白粉色
        await fadeTo('pink', true, 900);
        alive(id);
        // 3. CG 從白光中浮現（1.5 秒，1.0 → 1.04）
        applyLogic(node, st);
        el.stage.style.transition = ''; el.stage.style.opacity = '';
        renderStage({ instant: true });
        showCg('kiss', { reveal: true });
        await fadeTo('pink', false, 1500);
        alive(id);
        await sleep(200, id);
        break;
      }
    }
  }

  async function doEnding(id) {
    save();
    el.choices.classList.remove('on');
    el.dialog.classList.add('hidden');
    el.hud.classList.add('hidden');
    el.pinkGlow.classList.remove('on');
    el.dim.classList.remove('on');
    stopSpeedLines();
    const score = st.score;
    const trueLove = score >= TRUE_LOVE;
    const egg = S.eggs.find(e => score >= e.min && score <= e.max) || S.eggs[S.eggs.length - 1];

    await fadeTo('', true, 1000);
    alive(id);
    st.stage = []; st.cg = 'happyend';
    renderStage({ instant: true });
    setBg('tree', true);
    showCg('happyend', { ending: true });
    el.cgWrap.classList.toggle('truelove', trueLove);
    Snow.start(true);
    Sound.bgm('christmas');
    await nextFrame();
    await fadeTo('', false, 1400);
    alive(id);
    Sound.play('endbell');
    Sparkles.start(trueLove ? 46 : 18);
    if (trueLove) {
      await sleep(700, id);
      el.stamp.classList.add('on');
      setTimeout(() => Sound.play('stamp'), 260);
      endHearts(true);
    }
    await sleep(trueLove ? 1300 : 2000, id);

    // 彩蛋台詞
    el.dialog.classList.add('ending');
    const typed = showLine(egg);
    addLog({ name: egg.inner ? null : egg.name, cls: nameClass(egg), text: egg.text, inner: egg.inner });
    await typed;
    alive(id);
    await sleep(600, id);
    el.endScore.textContent = `好感度 ${score} / ${SCORE_MAX}${trueLove ? '　♥ 真愛結局' : ''}`;
    el.dialog.classList.add('show-end');
    updateDebug();
  }

  // ============================================================ 開始、讀檔、跳轉
  function resetView() {
    clearTimeout(autoTimer);
    typing = null; waiter = null; modalOpen = false; pinkLines = 0;
    if (cardSkip) cardSkip();
    el.card.classList.remove('on');
    el.choices.classList.remove('on');
    el.item.classList.remove('on');
    el.dialog.classList.remove('ending', 'show-end', 'ready', 'inner');
    el.dialog.classList.add('hidden');
    el.hud.classList.remove('hidden');
    el.game.classList.remove('ending');
    el.fade.className = '';
    el.caption.classList.remove('on');
    el.pinkGlow.classList.remove('on');
    el.dim.classList.remove('on');
    el.stage.style.opacity = ''; el.stage.style.transition = '';
    stopSpeedLines();
    Sparkles.stop();
    endHearts(false);
    hideCg();
    for (const who of Object.keys(spriteEls)) { spriteEls[who].root.remove(); delete spriteEls[who]; }
  }

  // 依狀態一次畫好整個畫面（讀檔、除錯跳轉用）
  function renderAll() {
    if (st.bg) setBg(st.bg, true);
    renderStage({ instant: true });
    el.dim.classList.toggle('on', st.dim);
    if (st.cg) showCg(st.cg);
    if (st.snow) Snow.start(true); else Snow.stop();
    Sound.bgm(st.bgm, st.bgmVar || '');
    renderHud();
  }

  function startAt(pos, picks = {}, forceScore = null) {
    runId++;
    resetView();
    st = simulateTo(pos, picks);
    if (forceScore != null) st.score = forceScore;
    if (scoreOverride != null) st.score = scoreOverride;
    renderAll();
    el.title.classList.remove('on');
    run(runId);
  }

  function newGame() {
    store.del(LS.save);
    logItems.length = 0;
    startAt(0);
  }

  function continueGame() {
    const s = store.get(LS.save);
    if (!s || typeof s.pos !== 'number') return newGame();
    logItems.length = 0;
    startAt(s.pos, s.picks || {}, s.score);
  }

  function showTitle() {
    runId++;
    resetView();
    Sound.stopBgm(500);
    st = freshState();
    setBg('tree', true);
    renderHud();
    el.hud.classList.add('hidden');
    Snow.start(true);
    el.title.classList.toggle('has-save', !!store.get(LS.save));
    el.title.classList.add('on');
    updateDebug();
  }

  // ---- 相簿
  // ---- 章節選擇
  function chapterUnlocks() {
    const rec = store.get(LS.chapters, {}) || {};
    const save = store.get(LS.save);
    const finished = store.get(LS.cg, []).includes('happyend');
    const saveChapter = save && typeof save.pos === 'number'
      ? (S.chapters.filter(c => c.at <= save.pos).pop() || { n: 1 }).n : 0;
    return S.chapters.map(c => {
      const r = rec[c.n];
      const open = CHAPTERS_ALL_OPEN || c.n === 1 || !!r || finished || c.n <= saveChapter;
      const picks = r ? r.picks : (save && save.picks) || {};
      return { ...c, open, picks };
    });
  }

  function previewScore(at, picks) {
    return simulateTo(at, picks).score;
  }

  function openChapters() {
    el.chapterList.innerHTML = '';
    chapterUnlocks().forEach((c, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chapter-card' + (c.open ? '' : ' locked');
      b.style.animationDelay = `${i * .04}s`;
      const m = c.title.match(/^(第.+?幕)[：:](.+)$/);
      const no = document.createElement('div'); no.className = 'no'; no.textContent = m ? m[1] : c.title;
      const name = document.createElement('div'); name.className = 'name';
      name.textContent = c.open ? (m ? m[2] : '') : '？？？ 尚未解鎖';
      b.append(no, name);
      if (c.open) {
        const bg = BG[S.nodes[c.at].bg] || BG.tree;
        b.style.setProperty('--thumb', `url("${bg.src}")`);
        b.style.setProperty('--focus', bg.focus);
        const meta = document.createElement('div'); meta.className = 'meta';
        meta.textContent = `♥ ${previewScore(c.at, c.picks)}`;
        b.append(meta);
        b.addEventListener('click', () => startChapter(c));
      } else {
        b.disabled = true;
      }
      el.chapterList.append(b);
    });
    el.chapters.classList.add('on');
  }

  function startChapter(c) {
    el.chapters.classList.remove('on');
    logItems.length = 0;
    startAt(c.at, c.picks);
  }

  function openAlbum() {
    const got = store.get(LS.cg, []);
    el.albumGrid.innerHTML = '';
    for (const [key, cg] of Object.entries(CGS)) {
      const b = document.createElement('button');
      b.type = 'button';
      const open = got.includes(key);
      b.className = 'album-card' + (open ? '' : ' locked');
      if (open) {
        const img = new Image(); img.src = cg.src; img.alt = cg.name; b.append(img);
        b.addEventListener('click', () => { $('img', el.albumView).src = cg.src; el.albumView.classList.add('on'); });
      }
      const cap = document.createElement('div'); cap.className = 'cap'; cap.textContent = open ? cg.name : '尚未解鎖';
      b.append(cap);
      el.albumGrid.append(b);
    }
    el.album.classList.add('on');
  }

  // ============================================================ 輸入
  function onTap(e) {
    if (e.target.closest('button, #log, #album, #chapters, #title, #itemPopup, #choices, #debug, #confirm')) return;
    if (cardSkip) { cardSkip(); return; }
    if (modalOpen) return;
    Sound.init();
    advance();
  }

  function bindInput() {
    el.game.addEventListener('click', onTap);
    document.addEventListener('click', e => {
      const b = e.target.closest('[data-act]');
      if (!b) return;
      e.stopPropagation();
      Sound.init();                       // 手機：使用者點擊後才建立 AudioContext
      const act = b.dataset.act;
      if (act !== 'mute') Sound.play('click');
      switch (act) {
        case 'start': newGame(); break;
        case 'continue': continueGame(); break;
        case 'album': openAlbum(); break;
        case 'chapters': openChapters(); break;
        case 'closeChapters': el.chapters.classList.remove('on'); break;
        case 'closeAlbum': el.album.classList.remove('on'); el.albumView.classList.remove('on'); break;
        case 'auto':
          autoMode = !autoMode; renderHud();
          if (autoMode && waiter && !typing) scheduleAuto(el.text.textContent.length); else clearTimeout(autoTimer);
          break;
        case 'log': renderLog(); el.log.classList.add('on'); modalOpen = true; break;
        case 'closeLog': el.log.classList.remove('on'); modalOpen = false; break;
        case 'mute': Sound.setMuted(!Sound.muted); renderHud(); break;
        case 'restart': newGame(); break;
        case 'askTitle':                    // 遊戲中：先確認，暫停自動播放
          clearTimeout(autoTimer);
          el.confirm.dataset.prevModal = modalOpen ? '1' : '';
          modalOpen = true;
          el.confirm.classList.add('on');
          break;
        case 'cancelTitle':
          el.confirm.classList.remove('on');
          modalOpen = !!el.confirm.dataset.prevModal;
          if (autoMode && waiter && !typing && !modalOpen) scheduleAuto(el.text.textContent.length);
          break;
        case 'toTitle':
          el.confirm.classList.remove('on');
          el.log.classList.remove('on');
          showTitle();
          break;
      }
    }, true);
    el.albumView.addEventListener('click', () => el.albumView.classList.remove('on'));

    // 禁止捲動、雙指縮放、雙擊縮放（記錄清單可以捲）
    document.addEventListener('touchmove', e => { if (!e.target.closest('.scrollable')) e.preventDefault(); }, { passive: false });
    ['gesturestart', 'gesturechange', 'dblclick'].forEach(t => document.addEventListener(t, e => e.preventDefault(), { passive: false }));
    document.addEventListener('contextmenu', e => e.preventDefault());
    document.addEventListener('keydown', e => {
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); onTap({ target: el.game }); }
    });
    document.addEventListener('visibilitychange', () => {
      if (Sound.ctx) { if (document.hidden) Sound.ctx.suspend().catch(() => {}); else Sound.ctx.resume().catch(() => {}); }
      if (!Sound.bgmEl) return;
      if (document.hidden) Sound.bgmEl.pause(); else Sound.bgmEl.play().catch(() => {});
    });
    window.addEventListener('resize', () => { if (Snow.running) Snow.resize(); });
    el.game.addEventListener('scroll', () => { el.game.scrollTop = 0; el.game.scrollLeft = 0; });
  }

  // ============================================================ 除錯（?debug=1）
  function buildDebug() {
    if (!DEBUG) return;
    const d = el.debug;
    d.classList.add('on', 'collapsed');
    d.innerHTML = `
      <div class="dbg-head"><span>DEBUG</span><button type="button" class="tog" style="width:auto;padding:1px 6px">＋</button></div>
      <div class="pos">—</div>
      <select class="chap"><option value="">章節跳轉…</option>${S.chapters.map(c => `<option value="${c.at}">${c.title}</option>`).join('')}</select>
      <div class="row"><button type="button" class="pa">全部選A</button><button type="button" class="pb">全部選B</button></div>
      <button type="button" class="kiss">跳到親吻 CG</button>
      <button type="button" class="end">跳到結局</button>
      <div>好感度設定</div>
      <div class="row"><button type="button" data-s="11">11</button><button type="button" data-s="15">15</button><button type="button" data-s="20">20</button></div>
      <input class="sc" type="number" min="0" max="20" placeholder="自訂分數後按 Enter">
      <button type="button" class="clr">清除分數設定</button>
      <input class="goto" type="number" min="0" placeholder="跳到節點編號">`;
    const go = pos => { Sound.init(); startAt(pos, {}); };
    $('.tog', d).onclick = e => { d.classList.toggle('collapsed'); e.target.textContent = d.classList.contains('collapsed') ? '＋' : '－'; };
    $('.chap', d).onchange = e => { if (e.target.value !== '') go(+e.target.value); e.target.value = ''; };
    const pol = k => { debugPolicy = debugPolicy === k ? null : k; $('.pa', d).classList.toggle('on', debugPolicy === 'A'); $('.pb', d).classList.toggle('on', debugPolicy === 'B'); };
    $('.pa', d).onclick = () => pol('A');
    $('.pb', d).onclick = () => pol('B');
    $('.kiss', d).onclick = () => go(S.marks.kiss - 2);
    $('.end', d).onclick = () => go(S.marks.end);
    const setScore = v => { scoreOverride = v; st.score = v; renderHud(true); updateDebug(); };
    d.querySelectorAll('[data-s]').forEach(b => { b.onclick = () => setScore(+b.dataset.s); });
    $('.sc', d).onkeydown = e => { if (e.key === 'Enter') setScore(Math.max(0, Math.min(SCORE_MAX, +e.target.value || 0))); };
    $('.clr', d).onclick = () => { scoreOverride = null; updateDebug(); };
    $('.goto', d).onkeydown = e => { if (e.key === 'Enter') go(Math.max(0, Math.min(S.nodes.length - 1, +e.target.value || 0))); };
    d.addEventListener('click', e => e.stopPropagation());
  }

  function updateDebug() {
    if (!DEBUG) return;
    const n = S.nodes[st.pos];
    const ch = S.chapters.filter(c => c.at <= st.pos).pop();
    $('.pos', el.debug).innerHTML =
      `節點 #${st.pos}${n && n.ln ? `（劇本第 ${n.ln} 行）` : ''}<br>${ch ? ch.title.split('：')[0] : '—'}　${n ? n.t : ''}<br>` +
      `好感度 ${st.score}${scoreOverride != null ? `（固定 ${scoreOverride}）` : ''}`;
  }

  // 給自動測試用
  window.__mentaiko = {
    state: () => JSON.parse(JSON.stringify(st)),
    jump: (pos, score = null) => { scoreOverride = score; startAt(pos, {}); },
    tap: () => onTap({ target: el.game }),
    pick: i => { const b = el.opts.children[i]; if (b) b.click(); },
    policy: k => { debugPolicy = k; },
    nodes: S.nodes, marks: S.marks, chapters: S.chapters,
    analyzeBgm: (name, variant, sec) => Music.analyze(name, variant, sec),
    bgmNow: () => Sound.bgmKey,
  };

  // ============================================================ 啟動
  bindInput();
  buildDebug();
  showTitle();
  preloadAll();
  Sound.discover();
})();
