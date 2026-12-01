/* web/bgm.js · 循环环境乐 + 章节场景床（2026-11-22 S1；2026-11-24 B9/L-03 加床）
   ───────────────────────────────────────────────────────────────────
   配音整体下线之后，「保留音乐与音效」就只剩音效是真的有声音，音乐没有对象。
   第一版把一直躺在包里的 `mp/sfx/ambience.m4a`（102KB，8 秒）接成循环 BGM。

   B9/L-03（2026-11-24）：走查指出 `mp/sfx/amb-*.wav` 一共 6.2MB 躺在包里
   全仓无人引用 —— 「要么用上、要么移出包体」。这一版用上了，做法是
   **一条流、按场换源**：

     标题 / 白天 / 结算 / 打烊（不在夜里）→ `ambience.m4a`（原来那 8 秒，暖，当主题）
     打斗中（每一夜）                     → 该夜所在场的床：夜 / 街雨 / 集市 / 炉火

   为什么是「换源」不是「叠两条」：叠起来就得判断两层混在一起好不好听，
   而这个终端里没有耳朵。换源只要求每一段自己是干净循环 —— 那是可以量的
   （`node tools/audio-bed-probe.mjs`：四条都是 22050Hz 单声道、整段 RMS 全在
   −30.5dBFS、首尾接缝 ≤0.36×RMS、首尾没有淡入淡出）。**混音的美感仍然要人听**，
   所以留了开关：`lt-bgm-v1` 关掉整层；`BED_ON` 改 false 就只剩主题。

   🔴 只长在 web 层：小程序那边没有「网页壳」，也不该为了 H5 发布凭空多一个
      mp/ 里的分支。`mp/` 一个字节都不改。

   行为约定：
     ① 循环：<audio loop>
     ② 起播：必须落在首个用户手势里 —— 浏览器自动播放策略不允许更早
     ③ 音量：主题 0.35 × 总线（`__MP_VOL__`）；床 0.50 × 总线
        （四条床整段比主题低 4dB，0.35×1.58≈0.55 才是等响，取 0.50 保守一点）
     ④ 换源：新旧两条流同一时间轴、900ms 等功率交叉（`crossfade`），旧源等新源
        真的出声后再停；新源 2.5s 还没声就把旧床淡回来，不留空档。
        （2026-12-01 B53：原先是「等新源 canplay 再 420/320ms 淡」，网慢时旧声
        满音量压着新声、最后一下切走，听感是硬断点。）
     ⑤ 开关：独立键 `lt-bgm-v1`，默认开；与「配音」互不影响（配音已下线）
   ─────────────────────────────────────────────────────────────────── */
(function (global) {
  'use strict';

  var KEY = 'lt-bgm-v1';
  /* ★★★ 改音量就改这两个数，别的地方不要动 ★★★
     实际音量 = 比例 × 设置面板总线（__MP_VOL__，默认 1）。 */
  var RATIO = 0.65;      /* 音乐层基准（ost-menu.m4a）；MUSIC 表里逐条可覆盖 */
  var BED_RATIO = 0.50;  /* 场景床（amb-*.wav） */
  /* 想关掉「按场换源」只留主题，把这一行改成 false —— 不用动下面的表 */
  var BED_ON = true;

  /* ---- 交叉淡化（2026-12-01 B53：把硬切换成分层过渡） ----
     XFADE_MS：两条流等功率交叉的总时长（场景切换/开战/结算统一用这一个数）。 */
  var XFADE_MS = 900;

  /* ---- 素材表：key → 文件（都在 mp/sfx/ 下） ---- */
  var BEDS = {
    night: 'amb-night.wav',
    rain: 'amb-rain.wav',
    market: 'amb-market.wav',
    fire: 'amb-fire.wav'
  };
  var THEME = { key: 'theme', file: 'ost-menu.m4a', ratio: RATIO };

  /* ---- 夜 → 床 ----
     分组跟着「舞台背景」走（mp/lib/stage.js 的 BG 表，那是"玩家在看什么"的真源）：
       第 1 章 铺子夜 / 街·雨 / 柜台 → 1 夜 night、2 夜 rain、3 夜 night
       第 2 章 账房（灯下算账，火盆） → fire
       第 3 章 集市                   → market
       第 4 章 价巷                   → market
       第 5 章 当铺                   → night
       第 6 章 后巷                   → rain
       第 7 章 公堂                   → night
       第 8 章 总账库（灰账）         → fire
     🔴 这张表是**氛围配器**的决定，不是数值。听着不对就改这一张表，
        改完 `node tools/b9-l03-probe.mjs` 自动跟着变（它读这张表，不另抄一份）。 */
  var NIGHT_BED = {
    1: 'night', 2: 'rain', 3: 'night',
    4: 'fire', 5: 'fire', 6: 'fire',
    7: 'market', 8: 'market', 9: 'market',
    10: 'market', 11: 'market', 12: 'market',
    13: 'night', 14: 'night', 15: 'night',
    16: 'rain', 17: 'rain', 18: 'rain',
    19: 'night', 20: 'night', 21: 'night',
    22: 'fire', 23: 'fire', 24: 'fire'
  };

  /* B53 起分两层：music = 有旋律的 OST；bed = 场景环境床。
     老实现只有一层，放的是 ambience.m4a（−25.8 LUFS）× 0.35 ≈ −35 LUFS，
     在笔记本上基本听不见 —— 这就是「没有音乐」的直接原因。 */
  var MUSIC = {
    menu: { file: 'ost-menu.m4a', ratio: 0.65 },
    day: { file: 'ost-day.m4a', ratio: 0.62 },
    duel: { file: 'ost-duel.m4a', ratio: 0.62 }
  };
  var M = { a: null, k: '' };   /* 音乐层当前 Audio / key */
  var B = { a: null, k: '' };   /* 环境层当前 Audio / key */
  var decks = [];               /* 参与淡化的流（两层各最多 2 条） */
  var started = false;
  var on = true;
  var poller = 0;
  var lastNight = 0;
  var lastMusic = '';

  function readOn() {
    try { return global.localStorage.getItem(KEY) !== '0'; } catch (e) { return true; }
  }

  function master() {
    var g = global.__MP_VOL__;
    return typeof g === 'number' ? g : 1;
  }

  function topRoute() {
    try {
      var st = global.__MP_HOST__ && global.__MP_HOST__.getPages();
      if (!st || !st.length) return '';
      return String(st[st.length - 1].route || '');
    } catch (e) { return ''; }
  }

  /* 三层判定：对局页 → duel；白日页 → day；其余（标题/存档/设置/章节过场）→ menu */
  function musicKeyFor(night) {
    var r = topRoute();
    if (r.indexOf('duel') >= 0 || night) return 'duel';
    if (r.indexOf('day') >= 0) return 'day';
    return 'menu';
  }

  function bedKeyFor(night) { return night && BED_ON ? (NIGHT_BED[night] || '') : ''; }

  function applyVolume() {
    if (M.a) fadeTo(M.a, clamp01((MUSIC[M.k] ? MUSIC[M.k].ratio : 0.62) * master()), 200);
    if (B.a && B.k) fadeTo(B.a, clamp01(BED_RATIO * master()), 200);
  }

  function clamp01(x) { return Math.max(0, Math.min(1, x)); }

  /* ---- 音量斜坡：只改 volume，不动音源，所以不会爆音 ---- */
  function fadeTo(a, target, ms) {
    if (!a) return;
    var from = a.volume;
    var t0 = Date.now();
    if (a.__fade) global.clearInterval(a.__fade);
    if (a.__xf) { global.clearInterval(a.__xf); a.__xf = 0; }
    a.__fade = global.setInterval(function () {
      var k = Math.min(1, (Date.now() - t0) / Math.max(1, ms));
      a.volume = clamp01(from + (target - from) * k);
      if (k >= 1) { global.clearInterval(a.__fade); a.__fade = 0; }
    }, 24);
  }

  /* 等功率交叉淡化：aIn 0→gIn、aOut gOut→0，同一时间轴。
     先掐掉这两条流身上还没跑完的斜坡/旧交叉 —— 否则「开战正赶上主题淡入」
     会出现一条流被两个定时器来回拉的锯齿。 */
  function crossfade(aIn, gIn, aOut, gOut, ms) {
    if (!aIn && !aOut) return;
    [aIn, aOut].forEach(function (a) {
      if (!a) return;
      if (a.__fade) { global.clearInterval(a.__fade); a.__fade = 0; }
      if (a.__xf) { global.clearInterval(a.__xf); a.__xf = 0; }
    });
    var t0 = Date.now();
    var timer = global.setInterval(function () {
      var k = Math.min(1, (Date.now() - t0) / Math.max(1, ms));
      var s = Math.sin(k * Math.PI / 2), c = Math.cos(k * Math.PI / 2);
      if (aIn) aIn.volume = clamp01(gIn * s);
      if (aOut) aOut.volume = clamp01(gOut * c);
      if (k >= 1) {
        global.clearInterval(timer);
        if (aIn) { aIn.volume = clamp01(gIn); aIn.__xf = 0; }
        if (aOut) { aOut.volume = 0; aOut.__xf = 0; }
      }
    }, 24);
    if (aIn) aIn.__xf = timer;
    if (aOut) aOut.__xf = timer;
  }

  function stopQuietly(a) {
    if (!a) return;
    try { a.pause(); } catch (e) {}
  }

  function playEl(a) {
    var p = a.play();
    if (p && p.catch) p.catch(function () {});
  }

  /* 换某一层的源：新源能出声之后，新旧两条流同一时间轴等功率交叉 900ms；
     旧源等交叉走完再停。file 为空表示「这一层该静下来」，淡出后停。 */
  function swapLayer(L, key, file, ratio) {
    if (!on || !started || key === L.k) return;
    var base = global.__MP_MP_BASE__ || '../mp';
    var old = L.a;
    if (!file) {
      L.k = '';
      L.a = null;
      if (!old) return;
      crossfade(null, 0, old, old.volume, XFADE_MS);
      global.setTimeout(function () {
        stopQuietly(old);
        decks = decks.filter(function (x) { return x !== old; });
      }, XFADE_MS + 120);
      return;
    }
    var next = new global.Audio(base + '/sfx/' + file);
    next.loop = true;
    next.preload = 'auto';
    next.volume = 0;
    var target = clamp01(ratio * master());
    var oldGain = old ? old.volume : 0;
    var done = false;

    function go(ready) {
      if (done) return;
      if (!ready && next.readyState < 2) {
        done = true;
        stopQuietly(next);
        return;
      }
      done = true;
      if (!on || !started) { stopQuietly(next); return; }
      L.a = next; L.k = key;
      decks.push(next);
      while (decks.length > 3) { stopQuietly(decks.shift()); }
      playEl(next);
      crossfade(next, target, old, oldGain, XFADE_MS);
      if (old) {
        global.setTimeout(function () {
          stopQuietly(old);
          decks = decks.filter(function (x) { return x !== old; });
        }, XFADE_MS + 120);
      }
    }

    next.addEventListener('canplay', function () { go(true); }, { once: true });
    next.addEventListener('loadeddata', function () { go(true); }, { once: true });
    global.setTimeout(function () { if (next.readyState >= 2) go(true); }, 1600); /* 慢网：继续等 canplay */
  }

  /* ---- 当前在第几夜：从页面自己的状态读（宿主不猜） ----
     🔴 只认**对局页**（route 里有 duel）。第一版是"栈里任何一个页面带 night 就算"，
     结果在标题页就换了床 —— 首页的 data 里带着存档夜号（不是"正在打第几夜"）。
     判据必须是"对局页真的在栈上"，不是"某个变量有值"。 */
  function nightNow() {
    try {
      var st = global.__MP_HOST__ && global.__MP_HOST__.getPages();
      if (!st) return 0;
      for (var i = st.length - 1; i >= 0; i--) {
        var pg = st[i];
        if (!pg || String(pg.route || '').indexOf('duel') < 0) continue;
        var n = (pg.S && pg.S.night) || (pg.data && pg.data.night) || 0;
        if (n) return Number(n) || 0;
      }
    } catch (e) {}
    return 0;
  }

  function sync() {
    if (!started || !on) return;
    var n = nightNow();
    var mk = musicKeyFor(n);
    if (mk !== lastMusic) {
      lastMusic = mk;
      var md = MUSIC[mk];
      swapLayer(M, mk, md.file, md.ratio);
    }
    lastNight = n;
    var bk = bedKeyFor(n);
    if (bk !== B.k) {
      if (bk) swapLayer(B, bk, BEDS[bk], BED_RATIO);
      else swapLayer(B, '', null, 0);
    }
  }

  function arm() {
    if (started) return;
    started = true;
    /* 首个手势：先把标题曲放起来，再按当前页面/夜号对齐 */
    var md = MUSIC.menu;
    swapLayer(M, 'menu', md.file, md.ratio);
    lastMusic = 'menu';
    if (!poller) poller = global.setInterval(sync, 700);
    sync();
  }

  function pause() {
    stopQuietly(M.a);
    stopQuietly(B.a);
    decks.forEach(stopQuietly);
    decks = [];
  }

  function resume() {
    if (!on || !started) return;
    if (!M.a) {
      M.k = '';
      var mk = musicKeyFor(lastNight);
      swapLayer(M, mk, MUSIC[mk].file, MUSIC[mk].ratio);
      lastMusic = mk;
    } else {
      fadeTo(M.a, clamp01((MUSIC[M.k] ? MUSIC[M.k].ratio : 0.62) * master()), 200);
    }
    if (B.k && !B.a) { var bk = B.k; B.k = ''; swapLayer(B, bk, BEDS[bk], BED_RATIO); }
    else if (B.a) fadeTo(B.a, clamp01(BED_RATIO * master()), 200);
  }

  function setOn(v) {
    on = !!v;
    try { global.localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) {}
    if (!on) pause(); else resume();
    return on;
  }

  on = readOn();

  /* 首个手势起播：点、按、触摸任一都算 */
  global.addEventListener('pointerdown', arm, { once: true, capture: true });
  global.addEventListener('keydown', arm, { once: true, capture: true });
  global.addEventListener('touchstart', arm, { once: true, capture: true });

  /* 切到后台就停，回来接着放 —— 省电，也避免后台还在响 */
  global.document.addEventListener('visibilitychange', function () {
    if (global.document.hidden) pause(); else resume();
  });

  global.__MP_BGM__ = {
    isOn: function () { return on; },
    setOn: setOn,
    applyVolume: applyVolume,
    /* 排查用：现在到底在不在放（听不见的时候靠它证明） */
    state: function () {
      return {
        on: on, started: started, has: !!M.a, key: M.k, bedKey: B.k,
        src: M.a ? String(M.a.src || '').split('/sfx/').pop() : '',
        paused: M.a ? M.a.paused : true,
        volume: M.a ? M.a.volume : 0,
        t: M.a ? M.a.currentTime : 0,
        loop: M.a ? M.a.loop : false,
        err: M.a ? (M.a.error && M.a.error.code) : null,
        bedSrc: B.a ? String(B.a.src || '').split('/sfx/').pop() : '',
        bedPaused: B.a ? B.a.paused : true,
        bedVolume: B.a ? B.a.volume : 0,
        bedOn: BED_ON, night: lastNight,
        xfadeMs: XFADE_MS, decks: decks.length
      };
    },
    /* 探针用：这张表就是判据真源，不要在探针里另抄一份 */
    table: { music: MUSIC, beds: BEDS, byNight: NIGHT_BED, ratio: MUSIC.menu.ratio, bedRatio: BED_RATIO, bedOn: BED_ON }
  };
})(this);
