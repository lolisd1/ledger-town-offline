/* ═══════════════════════════════════════════════════════════════════
   pc.js — PC 外壳层：键盘 / 全屏 / 设置 / 键位提示
   ───────────────────────────────────────────────────────────────────
   🔴 一行都不碰 mp/ 的业务代码。外壳的事归外壳：
      小程序那边没有键盘、没有全屏、没有设置页，这些东西长在 mp/ 里
      就是两边都要维护的脏分支。

   判阶段只用渲染后 DOM 上的 `data-mp-tap`（host.js 在 bindEvent 里
   给每个绑了事件的元素打上的处理函数名）。好处是**不读业务状态**——
   页面改名、加阶段、调 setData 结构，这里都不用跟着改。

   键盘的语义只有三条，够用且不会互相打架：
     ① 空格/回车 = 当前屏幕的「主操作」（继续、确认、关门…）
     ② 数字键 1-9 = 当前屏幕第 N 个可点的条目（出牌、押注、买货）
     ③ E = 结束回合，Q = 问墨墨，H = 手册，F/Alt+Enter = 全屏，Esc = 设置
        （B43-4：E/Q/H 三个键已可改，Esc 面板里点键位再按新键）
   ═══════════════════════════════════════════════════════════════════ */
(function (global) {
  'use strict';

  var doc = global.document;
  var LS_PREFIX = 'pc-';

  function lsGet(k, d) {
    try {
      var v = global.localStorage.getItem(LS_PREFIX + k);
      return v == null ? d : JSON.parse(v);
    } catch (e) { return d; }
  }
  function lsSet(k, v) {
    try { global.localStorage.setItem(LS_PREFIX + k, JSON.stringify(v)); } catch (e) {}
  }

  /* ══════════════════ ⓪ 改键（B43-4） ══════════════════
     战斗里三个动作的键位可改，存 `pc-keys`（与其余外壳键同一前缀）。
     🔴 只收单个物理键：空格/回车/Esc/数字/方向键是全局语义（主操作、编号、
        设置、焦点），不许被某个动作占用；两个动作也不许撞同一个键。
        撞了/占了保留键就原地报错，不写盘 —— 半截生效的键位比不能改更糟。
     默认 E / Q / H。入口在 Esc 面板：点右侧按钮 → 按新键；Esc 取消。 */
  var KEY_ACTIONS = [
    { id: 'endTurn', name: '结束回合', def: 'KeyE' },
    { id: 'ask', name: '问墨墨', def: 'KeyQ' },
    { id: 'glossary', name: '手册', def: 'KeyH' }
  ];
  var RESERVED = Object.create(null);
  ('Space,Enter,NumpadEnter,Escape,F11,Tab,CapsLock,' +
    'ArrowUp,ArrowDown,ArrowLeft,ArrowRight,' +
    'ShiftLeft,ShiftRight,ControlLeft,ControlRight,AltLeft,AltRight,MetaLeft,MetaRight,' +
    'Digit1,Digit2,Digit3,Digit4,Digit5,Digit6,Digit7,Digit8,Digit9,' +
    'Numpad1,Numpad2,Numpad3,Numpad4,Numpad5,Numpad6,Numpad7,Numpad8,Numpad9')
    .split(',').forEach(function (c) { RESERVED[c] = 1; });

  function keyLabel(code) {
    if (!code) return '';
    if (/^Key[A-Z]$/.test(code)) return code.slice(3);
    if (/^Digit[0-9]$/.test(code)) return code.slice(5);
    if (/^Numpad[0-9]$/.test(code)) return '小键盘' + code.slice(6);
    var map = {
      Space: '空格', Enter: '回车', NumpadEnter: '回车', Escape: 'Esc', F11: 'F11', Tab: 'Tab',
      Slash: '/', Backquote: '`', Minus: '-', Equal: '=', Comma: ',', Period: '.',
      Semicolon: ';', Quote: "'", BracketLeft: '[', BracketRight: ']', Backslash: '\\'
    };
    return map[code] || code;
  }

  /* 读：先信盘上，逐条校验；非法/重复一律回默认。默认也撞时顺延到下一个默认键
     （只有人为把 localStorage 改成两个动作同键时才会走到这一步）。 */
  function readKeys() {
    var saved = {};
    try {
      var raw = global.localStorage.getItem(LS_PREFIX + 'keys');
      saved = raw ? JSON.parse(raw) : {};
    } catch (e) { saved = {}; }
    var out = {}, used = Object.create(null);
    KEY_ACTIONS.forEach(function (a) {
      var v = saved && saved[a.id];
      if (typeof v === 'string' && v && !RESERVED[v] && !used[v]) { out[a.id] = v; used[v] = 1; }
    });
    KEY_ACTIONS.forEach(function (a) {
      if (out[a.id]) return;
      var v = a.def;
      if (used[v]) {
        for (var i = 0; i < KEY_ACTIONS.length; i++) {
          if (!used[KEY_ACTIONS[i].def]) { v = KEY_ACTIONS[i].def; break; }
        }
      }
      out[a.id] = v; used[v] = 1;
    });
    return out;
  }

  function setKey(id, code) {
    var hit = null;
    for (var i = 0; i < KEY_ACTIONS.length; i++) if (KEY_ACTIONS[i].id === id) hit = KEY_ACTIONS[i];
    if (!hit) return { ok: false, reason: 'unknown' };
    if (!code) return { ok: false, reason: 'empty' };
    if (RESERVED[code]) return { ok: false, reason: 'reserved' };
    var map = readKeys(), owner = '';
    KEY_ACTIONS.forEach(function (a) {
      if (a.id !== id && map[a.id] === code) owner = a.name;
    });
    if (owner) return { ok: false, reason: 'duplicate', owner: owner };
    map[id] = code;
    try { global.localStorage.setItem(LS_PREFIX + 'keys', JSON.stringify(map)); }
    catch (e) { return { ok: false, reason: 'storage' }; }
    return { ok: true, map: map };
  }

  function resetKeys() {
    try { global.localStorage.removeItem(LS_PREFIX + 'keys'); } catch (e) {}
    return readKeys();
  }

  var keymap = readKeys();
  var capture = '';       /* 正在等新键的动作 id；'' = 没在捕获 */
  var keyTip = '';        /* 面板里那行提示（保留键/撞键/成功） */

  /* ══════════════════ ① 可见性与查找 ══════════════════ */

  /* 只靠 offsetParent 判可见会漏：position:fixed 的元素 offsetParent 恒为 null，
     而对话层 `.ovl` 正是 fixed。用 getBoundingClientRect —— 尺寸为 0 就是没渲染。

     🔴 这里**不能**再叠一层 getComputedStyle。第一版加了（为了排除 visibility:hidden），
     结果 `stageOf()` 一跑就是 16 次 querySelectorAll × 每个元素一次 getComputedStyle，
     而它每帧都被调 —— 战斗动画期间把渲染拖慢了，机器人的点击开始落空、
     提前结束回合，第 4 夜因此从「能打过」变成「重打 8 次都不过」。
     判据够用就行，多一层检查的代价是整局变卡。 */
  function vis(el) {
    if (!el || !el.getBoundingClientRect) return false;
    var r = el.getBoundingClientRect();
    return r.width >= 2 && r.height >= 2;
  }

  /* 某个处理函数当前有没有「看得见」的落点。返回值就是该点它。 */
  function tap(name) {
    var list = doc.querySelectorAll('[data-mp-tap="' + name + '"]');
    for (var i = 0; i < list.length; i++) {
      if (vis(list[i])) return list[i];
    }
    return null;
  }

  /* 同一处理函数的全部可见落点（出牌位、押注项、货架商品） */
  function tapAll(name) {
    var out = [];
    var list = doc.querySelectorAll('[data-mp-tap="' + name + '"]');
    for (var i = 0; i < list.length; i++) {
      if (vis(list[i])) out.push(list[i]);
    }
    return out;
  }

  /* ══════════════════ ② 阶段识别 ══════════════════ */

  /* 顺序即优先级。教学引导浮在战斗之上、对话层盖住一切，所以都排在 fight 前。
     覆盖层之间是 wx:if 互斥的，谁在前无所谓。
     白天页的详情面板（onCloseDetail）要排在「入夜」前面 ——
     面板开着的时候空格点"入夜"会把弹层一起关掉，玩家会以为那一夜开始了。 */
  var STAGES = [
    ['ending', 'onEndingDone'],
    ['credit', 'onCreditDone'],
    ['shop', 'onShopDone'],
    ['recon', 'onReconNext'],
    ['result', 'onAgain'],
    ['result', 'goShop'],
    ['guide', 'nextGuide'],
    ['dialog', 'onDlgTap'],
    ['bet', 'onBetPick'],
    ['momopop', 'onMomoClose'],
    ['detail', 'onCloseDetail'],
    ['traps', 'onBack'],
    ['intro', 'onNext'],
    ['day', 'onNight'],
    ['fight', 'onCard'],
    ['index', 'onStart']
  ];

  function stageOf() {
    for (var i = 0; i < STAGES.length; i++) {
      if (tap(STAGES[i][1])) return STAGES[i][0];
    }
    return 'other';
  }

  /* ══════════════════ ③ 动作 ══════════════════ */

  function click(el) {
    if (!el) return false;
    try { el.click(); return true; } catch (e) { return false; }
  }

  /* 主操作：这个屏幕上「空格」该干的事 */
  function primary() {
    switch (stageOf()) {
      case 'ending': return click(tap('onEndingDone'));
      case 'credit': return click(tap('onCreditDone'));
      case 'shop': return click(tap('onShopDone'));
      case 'recon': return click(tap('onReconNext'));
      /* 结果屏两种：没过有「重打这一夜」，过了是「关门·算工钱」。
         空格永远点「往前走」那一个 —— 重打摆在那儿但不该是默认动作。 */
      case 'result': return click(tap('onAgain') || tap('goShop'));
      case 'guide': return click(tap('nextGuide'));
      case 'dialog': return click(tap('onDlgTap'));
      case 'index': return click(tap('onStart'));
      case 'fight': return click(tap('onEndTurn'));
      /* 手册 / 序章 / 白天页。这三个屏的主操作都是「往前一步」或「退出去」，
         没有歧义，空格直接给。白天页的「就做这个」不给键盘 ——
         花钱的操作不该有默认按键。 */
      case 'traps': return click(tap('onBack'));
      case 'intro': return click(tap('onNext'));
      case 'day': return click(tap('onNight'));
      case 'detail': return click(tap('onCloseDetail'));
      case 'momopop': return click(tap('onMomoClose'));
      /* 押注没有「确认」步：点一个就是选，选完直接开打。
         空格在这里故意什么都不做 —— 否则玩家按一下空格就替他把单接了。 */
      case 'bet': return false;
      default: return false;
    }
  }

  /* 编号落点：当前阶段里「按 1、2、3…」对应的元素，只收按得动的 */
  var NUMERIC = {
    fight: 'onCard',
    bet: 'onBetPick',
    shop: 'onBuy',
    /* 白天页的三个行动（开门 / 备货 / 打听…）也按位置编号。
       选中只是打开详情面板，真正花钱那一步是面板里的「就做这个」——
       所以数字键在这里是安全的，它不直接掏钱。 */
    day: 'onActTap'
  };

  function numbered() {
    var name = NUMERIC[stageOf()];
    if (!name) return [];
    var all = tapAll(name);
    var out = [];
    for (var i = 0; i < all.length; i++) {
      /* 三种「现在按不下去」的写法，都得跳过：
         · 牌面上的 .bad（气势不够，打不出去）
         · 货架上的 .off（买不起）
         · 白天行动上的 .dis（做不了）
         给了编号玩家就会按，按了没反应他只会觉得键盘坏了。 */
      var card = all[i].querySelector('.card');
      if (card && /(^|\s)bad(\s|$)/.test(card.className)) continue;
      if (/(^|\s)(off|dis)(\s|$)/.test(all[i].className)) continue;
      out.push(all[i]);
    }
    return out;
  }

  /* ══════════════════ ③b B42-2 焦点环（手柄 / 方向键） ══════════════════
     现有键盘操作靠数字键/Q/E，没有「焦点在哪」这件事。手柄玩家没有数字键，
     十字键要能在可点元素之间走、A 键要能激活。这里复用 numbered() 的可点集合：
       · 方向键只移动焦点高亮，不触发动作（Enter/空格仍走原有 primary，不双触发）
       · A 键（Gamepad 0）激活当前焦点
       · 焦点样式只用板内金色，2px 描边，不动字号/命中区/布局
     ⛔ 不改玩法、不改存档，纯宿主层可见性。 */
  var focusIdx = -1;
  var focusCls = 'pc-focus';

  /* 9.0 UI（B48）：焦点集合从「只有出牌/押注/买货/白天行动」扩到**所有可点元素**。
     旧集合只在 NUMERIC 四个阶段有内容，所以首页/结算/设置按方向键毫无反应——
     手柄玩家在结算屏走不到「关门·算工钱」。现在按渲染后的 data-mp-tap 取全集，
     仍然跳过「按不下去」的三种写法（bad 牌 / off 货 / dis 行动）。 */
  var FOCUS_SEL = '[data-mp-tap],button,[role=button]';
  function focusables() {
    var out = [];
    var root = doc.querySelector('#mp-page');
    if (!root) return out;
    var all = root.querySelectorAll(FOCUS_SEL);
    for (var i = 0; i < all.length; i++) {
      var e = all[i];
      var cs = getComputedStyle(e);
      if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) continue;
      var r = e.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) continue;
      if (/(^|\s)(off|dis)(\s|$)/.test(e.className || '')) continue;
      var card = e.querySelector('.card');
      if (card && /(^|\s)bad(\s|$)/.test(card.className)) continue;
      out.push(e);
    }
    return out;
  }
  function focusList() { return focusables(); }

  function paintFocus() {
    var list = focusList();
    for (var i = 0; i < list.length; i++) list[i].classList.toggle(focusCls, i === focusIdx);
    return list;
  }

  function moveFocus(dx, dy) {
    var list = paintFocus();
    if (!list.length) return;
    if (focusIdx < 0) { focusIdx = 0; paintFocus(); return; }
    var box = function (el) { var r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
    var cur = box(list[focusIdx]);
    var best = -1, score = Infinity;
    for (var i = 0; i < list.length; i++) {
      if (i === focusIdx) continue;
      var p = box(list[i]);
      var vx = p[0] - cur[0], vy = p[1] - cur[1];
      var forward = dx ? vx * dx : vy * dy;
      if (forward <= 0) continue;
      var s = (dx ? Math.abs(vx) : Math.abs(vy)) + (dx ? Math.abs(vy) : Math.abs(vx)) * 2;
      if (s < score) { score = s; best = i; }
    }
    if (best >= 0) { focusIdx = best; paintFocus(); }
  }

  function activateFocus() {
    var list = focusList();
    if (focusIdx >= 0 && list[focusIdx]) { click(list[focusIdx]); return; }
    primary();
  }

  var DIR = {
    ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]
  };
  function onFocusKey(e) {
    var d = DIR[e.code || e.key];
    if (!d) return;
    e.preventDefault();
    moveFocus(d[0], d[1]);
  }

  var padPrev = { l: false, r: false, u: false, d: false, a: false };
  function pollPad() {
    try {
      var pads = navigator.getGamepads ? navigator.getGamepads() : [];
      for (var i = 0; i < pads.length; i++) {
        var p = pads[i];
        if (!p) continue;
        var now = {
          l: (p.axes[0] || 0) < -0.5 || !!(p.buttons[14] && p.buttons[14].pressed),
          r: (p.axes[0] || 0) > 0.5 || !!(p.buttons[15] && p.buttons[15].pressed),
          u: (p.axes[1] || 0) < -0.5 || !!(p.buttons[12] && p.buttons[12].pressed),
          d: (p.axes[1] || 0) > 0.5 || !!(p.buttons[13] && p.buttons[13].pressed),
          a: !!(p.buttons[0] && p.buttons[0].pressed)
        };
        if (now.l && !padPrev.l) moveFocus(-1, 0);
        if (now.r && !padPrev.r) moveFocus(1, 0);
        if (now.u && !padPrev.u) moveFocus(0, -1);
        if (now.d && !padPrev.d) moveFocus(0, 1);
        if (now.a && !padPrev.a) activateFocus();
        padPrev = now;
        break;
      }
    } catch (err) {}
    global.requestAnimationFrame(pollPad);
  }

  /* ══════════════════ ④ 键位提示条 + 数字角标 ══════════════════ */

  var bar = null;
  var barTimer = 0;
  var lastKeyAt = 0;
  /* 开屏那一条是「常亮」的：新玩家可能第五秒才抬头，4 秒淡出他就永远不知道
     这游戏能敲键盘。一旦他按过键 / 动过鼠标，就转成按需显示 ——
     老玩家不会想要一条一直杵在屏幕底下的字。 */
  var sticky = false;

  function ensureBar() {
    if (bar) return bar;
    bar = doc.createElement('div');
    bar.id = 'pc-keys';
    bar.innerHTML = '<span class="k"></span>';
    doc.body.appendChild(bar);
    return bar;
  }

  function hintKeys() {
    var st = stageOf();
    var ek = keyLabel(keymap.endTurn), qk = keyLabel(keymap.ask);
    switch (st) {
      case 'fight': {
        var n = numbered().length;
        return n > 0
          ? '1-' + n + ' 出牌　' + ek + ' 结束回合　' + qk + ' 问墨墨　Esc 设置'
          : ek + ' 结束回合　' + qk + ' 问墨墨　Esc 设置';
      }
      case 'bet': return '1-' + Math.max(1, tapAll('onBetPick').length) + ' 选一句　Esc 设置';
      case 'shop': return '1-' + Math.max(1, tapAll('onBuy').length) + ' 买　空格 拉门　Esc 设置';
      case 'day': {
        var ne = tapAll('onActTap').length;
        return (ne ? '1-' + ne + ' 选一件事　' : '') + '空格 入夜　Esc 设置';
      }
      case 'traps': return '空格 返回　Esc 设置';
      case 'intro': return '空格 看下一页　Esc 设置';
      case 'detail': return '空格 先不做　Esc 设置';
      case 'momopop': return '空格 放回去　Esc 设置';
      case 'other': return '空格 继续　Esc 设置';
      case 'index': return '空格 开始　Esc 设置';
      default: return '空格 继续　Esc 设置';
    }
  }

  function paintBar(force) {
    var st = stageOf();
    /* 只在「有键盘操作」的屏上给提示。开屏给一句怎么开始就够了。

       🔴 首页（index）特殊处理（2026-11-17）：底部已经堆着
       「约 5 分钟一夜 / 玩法术语·手册·配音 / 版本号」三行，而这条提示是
       `position:fixed; bottom:18px` —— 正好整条压在那两行小字上，字被盖得一个都认不出。
       改成：① 只在宽屏（有两侧延展区）才挂，挪到右侧延展区底部，不压中间舞台；
               ② 竖屏手机上没键盘，不必显示。
       开屏的「空格 开始」照样能用（primary() 已支持 index）。 */
    if (st === 'other' && !tap('onStart')) return;
    var el = ensureBar();
    var wideSide = false;
    if (st === 'index') {
      wideSide = !!document.querySelector('#wide-stage.on');
      if (!wideSide) {
        el.classList.remove('on');
        el.classList.remove('wide-side');
        return;
      }
    }
    if (wideSide) el.classList.add('wide-side');
    else el.classList.remove('wide-side');
    var now = Date.now();
    if (!force && !sticky && now - lastKeyAt > 4200) {
      el.classList.remove('on');
      return;
    }
    var span = el.querySelector('.k');
    var tx = hintKeys();
    if (span.textContent !== tx) span.textContent = tx;
    el.classList.add('on');
  }

  function flashBar() {
    sticky = false;
    lastKeyAt = Date.now();
    paintBar(true);
    clearTimeout(barTimer);
    barTimer = setTimeout(function () { paintBar(false); }, 4300);
  }

  /* 数字角标。🔴 不能挂在 `.slot` 里 ——
     `.slot` 是扇形手牌的一格，带 rotate；角标作为它的子元素会**跟着转**，
     转到牌面里面去，正好压住卡名（"算账"被戳掉半个字）。
     改成 `position:fixed` + 现算屏幕坐标，挂在牌顶上方居中，
     看起来就是一枚「快捷键标签」，既不压牌面也不跟牌转。
     牌重排时 DOM 会变，MutationObserver 会再调一次 decorate 重算位置。

     🔴 加签名短路：`attributes: ['class']` 的观察器在战斗动画期间每帧都触发，
     而角标只在「可打的牌是哪些」变了的时候才有必要重建。第一版每帧删一批建一批，
     DOM 抖动把渲染拖慢，机器人的点击开始落空（真人玩也会觉得出牌有延迟）。 */
  var lastSig = '';
  /* 阶段切换也要重算角标（2026-11-19 押注屏重排踩坑）。
     签名只含 data-i：从 enter 切到 bet，还是那三个选项、签名没变，
     但横屏把它们从横排改成竖排，坐标全变了 —— 角标就留在旧位置，
     浮在选项上方而不是压在选项上边框。阶段一变就 force 一次，
     战斗期同阶段不 force（动画每帧会动，force 会抖，那是老坑）。 */
  var lastStage = '';

  function signOf(list) {
    var s = '';
    for (var i = 0; i < list.length; i++) s += (list[i].getAttribute('data-i') || i) + '|';
    return s;
  }

  function decorate(force) {
    /* 🔴 押注屏不画角标（2026-11-19 G「这个123的标识有必要吗，还在按钮中间很奇怪」）。
       三个理由：① 三个选项自带单选圈，一眼就知道能点；② 底部提示条已经写明
       「1-3 选一句」；③ 角标圆心压在选项上边框，竖排后正好卡进两按钮的缝里，
       看着像 UI 坏了。键盘功能照旧 —— numbered() 里 bet 还在，数字键 1/2/3
       照样能选，只是不再往选项上贴数字标签。
       出牌屏的角标保留：8 张扇形手牌会重排，数字键是真效率工具，不是装饰。 */
    var st = stageOf();
    var list = st === 'bet' ? [] : numbered();
    /* 阶段并进签名：从 bet 切到 fight 就算选项数碰巧一样也必须重画 */
    var sig = st + '|' + signOf(list);
    if (!force && sig === lastSig) return;
    lastSig = sig;

    var old = doc.querySelectorAll('.pc-num');
    for (var i = 0; i < old.length; i++) old[i].parentNode.removeChild(old[i]);

    for (var k = 0; k < list.length; k++) {
      var host = list[k];
      var card = host.querySelector('.card') || host;
      var r = card.getBoundingClientRect();
      var tag = doc.createElement('div');
      tag.className = 'pc-num';
      tag.textContent = String(k + 1);
      tag.style.left = Math.round(r.left + r.width / 2) + 'px';
      /* 圆心压在牌的**上边框**上（不是浮在牌外面）。浮在外面会盖住手牌上方
         那行教学提示（"你曾学了：…"），而那行是玩家唯一能回头看的东西。 */
      tag.style.top = Math.round(r.top + 1) + 'px';
      doc.body.appendChild(tag);
    }
  }

  /* ══════════════════ ⑤ 全屏 ══════════════════ */

  function isFull() {
    return !!(doc.fullscreenElement || doc.webkitFullscreenElement);
  }

  function toggleFull() {
    var el = doc.documentElement;
    if (isFull()) {
      var ex = doc.exitFullscreen || doc.webkitExitFullscreen;
      if (ex) { try { ex.call(doc); } catch (e) {} }
    } else {
      var rq = el.requestFullscreen || el.webkitRequestFullscreen;
      if (rq) { try { rq.call(el); } catch (e) {} }
    }
    setTimeout(function () {
      lsSet('full', isFull());
      paintSettingsIfOpen();
    }, 260);
  }

  /* ══════════════════ ⑥ 设置面板 ══════════════════ */

  var panel = null;

  function vol() {
    var v = lsGet('vol', 1);
    return typeof v === 'number' ? v : 1;
  }

  function applyVolume() {
    global.__MP_VOL__ = vol();
    syncPanel();
  }

  function buildPanel() {
    if (panel) return panel;
    panel = doc.createElement('div');
    panel.id = 'pc-set';
    panel.innerHTML =
      '<div class="psBox">' +
      '  <div class="psT">设 置</div>' +
      '  <div class="psRow"><span class="psK">音量</span>' +
      '    <input class="psRange" type="range" min="0" max="100" step="5" value="100">' +
      '    <span class="psV">100</span></div>' +
      '  <div class="psRow"><span class="psK">配音</span>' +
      '    <button class="psBtn vsw" type="button">开</button></div>' +
      '  <div class="psRow"><span class="psK">全屏</span>' +
      '    <button class="psBtn fs" type="button">关</button></div>' +
      '  <div class="psRow"><span class="psK">存档</span>' +
      '    <button class="psBtn wipe" type="button">清 空</button></div>' +
      '  <div class="psRow psKey"><span class="psK">结束回合</span>' +
      '    <button class="psBtn kb" type="button" data-k="endTurn">E</button></div>' +
      '  <div class="psRow psKey"><span class="psK">问墨墨</span>' +
      '    <button class="psBtn kb" type="button" data-k="ask">Q</button></div>' +
      '  <div class="psRow psKey"><span class="psK">手册</span>' +
      '    <button class="psBtn kb" type="button" data-k="glossary">H</button></div>' +
      '  <div class="psKeyTip"></div>' +
      '  <div class="psRow psKey"><span class="psK">键位</span>' +
      '    <button class="psBtn kbreset" type="button">恢复默认</button></div>' +
      '  <div class="psFoot">Esc 关掉 · 点键位再按新键 · 空格/数字为保留键</div>' +
      '</div>';
    doc.body.appendChild(panel);

    var range = panel.querySelector('.psRange');
    range.addEventListener('input', function () {
      var v = Number(range.value) / 100;
      lsSet('vol', v);
      applyVolume();
    });

    /* 配音开关：和小程序里那个 ♪ 是同一个状态（`lt-voice-v1`），
       这里不另存一份 —— 两处各存一份必然会出现「这里开那里关」。 */
    panel.querySelector('.vsw').addEventListener('click', function () {
      var b = tap('onVoice');
      if (b) { click(b); }
      setTimeout(syncPanel, 60);
    });

    panel.querySelector('.fs').addEventListener('click', function () {
      toggleFull();
    });

    panel.querySelector('.wipe').addEventListener('click', function () {
      var btn = panel.querySelector('.wipe');
      if (btn.getAttribute('data-armed') !== '1') {
        btn.setAttribute('data-armed', '1');
        btn.textContent = '再点一次确定';
        setTimeout(function () {
          btn.removeAttribute('data-armed');
          btn.textContent = '清 空';
        }, 3000);
        return;
      }
      try { global.localStorage.clear(); } catch (e) {}
      global.location.reload();
    });

    /* 改键：点按钮进入捕获态，下一次 keydown 由 onCaptureKey 收走。
       这里只负责「开始捕获」，真正落盘在 onCaptureKey —— 同一条路径，
       不信 UI 层的任何中间状态。 */
    Array.prototype.forEach.call(panel.querySelectorAll('.kb'), function (b) {
      b.addEventListener('click', function () {
        capture = b.getAttribute('data-k') || '';
        keyTip = '';
        syncPanel();
      });
    });
    panel.querySelector('.kbreset').addEventListener('click', function () {
      capture = '';
      keymap = resetKeys();
      keyTip = '已恢复默认';
      syncPanel();
    });

    /* 点面板外关掉 */
    panel.addEventListener('mousedown', function (e) {
      if (e.target === panel) closePanel();
    });
    return panel;
  }

  function voiceOn() {
    /* mp 里配音开关的状态存在 `lt-voice-v1`。读不到就当开着（默认开）。 */
    try {
      var raw = global.localStorage.getItem('lt-voice-v1');
      if (raw == null) return true;
      var v = JSON.parse(raw);
      return v === false ? false : true;
    } catch (e) { return true; }
  }

  function syncPanel() {
    if (!panel) return;
    var r = panel.querySelector('.psRange');
    var pct = Math.round(vol() * 100);
    if (r && Number(r.value) !== pct) r.value = String(pct);
    var pv = panel.querySelector('.psV');
    if (pv) pv.textContent = String(pct);
    var vsw = panel.querySelector('.vsw');
    if (vsw) vsw.textContent = voiceOn() ? '开' : '关';
    vsw.className = 'psBtn vsw' + (voiceOn() ? ' on' : '');
    var fs = panel.querySelector('.fs');
    if (fs) fs.textContent = isFull() ? '开' : '关';
    fs.className = 'psBtn fs' + (isFull() ? ' on' : '');
    Array.prototype.forEach.call(panel.querySelectorAll('.kb'), function (b) {
      var id = b.getAttribute('data-k') || '';
      b.textContent = capture === id ? '按新键…' : keyLabel(keymap[id]);
      b.classList.toggle('cap', capture === id);
    });
    var tip = panel.querySelector('.psKeyTip');
    if (tip) tip.textContent = keyTip;
  }

  function paintSettingsIfOpen() { if (panel && panel.classList.contains('on')) syncPanel(); }

  function openPanel() {
    buildPanel().classList.add('on');
    syncPanel();
    var el = ensureBar();
    el.classList.remove('on');
  }

  function closePanel() {
    if (panel) panel.classList.remove('on');
    capture = '';
    keyTip = '';
  }

  function panelOpen() {
    return !!(panel && panel.classList.contains('on'));
  }

  /* ══════════════════ ⑦ 键盘分派 ══════════════════ */

  function typingInForm() {
    var a = doc.activeElement;
    if (!a) return false;
    var t = a.tagName;
    return t === 'INPUT' || t === 'TEXTAREA' || t === 'SELECT' || a.isContentEditable;
  }

  /* 捕获态：在 onKey 之前注册、同目标 stopImmediatePropagation，
     保证这一下按键只用于改键，不会同时触发「空格继续 / Esc 开面板」。
     Esc 是取消，不写盘。 */
  function onCaptureKey(e) {
    if (!capture) return;
    e.preventDefault();
    if (e.stopImmediatePropagation) e.stopImmediatePropagation();
    var code = e.code || '';
    if (code === 'Escape') {
      capture = ''; keyTip = '已取消'; syncPanel();
      return;
    }
    var id = capture;
    var r = setKey(id, code);
    if (!r.ok) {
      keyTip = r.reason === 'reserved' ? ('「' + keyLabel(code) + '」是保留键')
        : r.reason === 'duplicate' ? ('已给「' + r.owner + '」用')
        : '没改成功';
      syncPanel();
      return;
    }
    keymap = r.map;
    capture = '';
    keyTip = '已改为 ' + keyLabel(keymap[id]);
    syncPanel();
  }

  function onKey(e) {
    /* 输入框里打字不算游戏键。设置面板里的滑块也算。 */
    if (typingInForm() && e.key !== 'Escape') return;

    /* 他按过键盘了 —— 开屏那条常亮提示可以转成按需显示 */
    if (sticky) { sticky = false; flashBar(); }

    var code = e.code || '';
    var key = e.key || '';

    /* ---- 全屏 ---- */
    if (code === 'F11' || (e.altKey && code === 'Enter') ||
        (code === 'KeyF' && e.ctrlKey)) {
      e.preventDefault();
      toggleFull();
      return;
    }

    /* ---- Esc ---- */
    if (code === 'Escape' || key === 'Escape') {
      if (panelOpen()) { e.preventDefault(); closePanel(); return; }
      e.preventDefault();
      openPanel();
      return;
    }

    if (panelOpen()) return;

    var st = stageOf();

    /* ---- 空格 / 回车：主操作 ---- */
    if (code === 'Space' || code === 'Enter' || code === 'NumpadEnter') {
      /* 键盘玩家按下空格时，浏览器可能同时把焦点移到了某个按钮上，
         于是 click() 触发一次、原生回车又触发一次 —— 两句台词一秒跳过。
         统一 preventDefault 掉原生行为，只留我们这一条路。 */
      e.preventDefault();
      flashBar();
      primary();
      return;
    }

    /* ---- 数字键：出牌 / 押注 / 买 ---- */
    var din = /^(Digit|Numpad)([1-9])$/.exec(code);
    if (din) {
      var idx = Number(din[2]) - 1;
      var list = numbered();
      if (list[idx]) {
        e.preventDefault();
        flashBar();
        click(list[idx]);
      } else if (st === 'fight') {
        /* 按了一个没编号的位置：给点反馈，别让玩家以为键盘没连上 */
        e.preventDefault();
        flashBar();
      }
      return;
    }

    /* ---- 战斗专用（键位可改，见 ⓪；只认当前表，旧键立刻失效） ---- */
    if (st === 'fight') {
      if (code === keymap.endTurn) { e.preventDefault(); flashBar(); click(tap('onEndTurn')); return; }
      if (code === keymap.ask) { e.preventDefault(); flashBar(); click(tap('onAsk')); return; }
      if (code === keymap.glossary || code === 'Slash') { e.preventDefault(); flashBar(); click(tap('onGlossary')); return; }
    }
  }

  /* ══════════════════ ⑧ 样式注入 ══════════════════ */

  var cssInjected = false;

  function injectCss() {
    if (cssInjected) return;
    cssInjected = true;
    var css = [
      /* 键位提示条：贴窗口底，不受舞台 scale 影响（它是外壳，不是游戏 UI） */
      /* B42-2 焦点环：只加描边，不改字号/命中区/布局。金色取板内 D8AE55。
         B48：2px→3px，并在外圈补一圈深墨 - 米纸按钮上金环够亮、深底按钮上
         深墨环又不会糊成一片；键盘 Tab 的原生焦点也统一成同一枚金环。 */
      '.' + focusCls + '{outline:3px solid #D8AE55!important;outline-offset:2px!important;',
      '  box-shadow:0 0 0 2px #17130F,0 0 0 5px rgba(216,174,85,.42)!important;',
      '  position:relative;z-index:9300!important}',
      '#mp-page :focus-visible,#pc-set :focus-visible{outline:3px solid #D8AE55!important;outline-offset:2px!important}',
      '#pc-keys{position:fixed;left:50%;bottom:18px;transform:translateX(-50%) translateY(8px);',
      '  padding:7px 14px;border-radius:6px;background:rgba(23,19,15,.82);',
      '  border:1px solid rgba(216,174,85,.22);color:#C9C1B2;',
      '  font:13px/1.4 -apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif;',
      '  letter-spacing:.4px;pointer-events:none;opacity:0;transition:opacity .26s,transform .26s;z-index:9000}',
      '#pc-keys.on{opacity:1;transform:translateX(-50%) translateY(0)}',
      /* 开屏：挪到右侧延展区，别压中间舞台底部那三行小字 */
      '#pc-keys.wide-side{left:auto;right:26px;bottom:24px;transform:translateY(8px)}',
      '#pc-keys.wide-side.on{transform:translateY(0)}',

      /* 数字角标：挂在牌顶上方的快捷键标签。position:fixed 是因为它必须
         脱离 `.slot` 的 rotate（跟着转就会戳进牌面里去），代价是位置要现算。 */
      '.pc-num{position:fixed;transform:translate(-50%,-50%);width:16px;height:16px;',
      '  border-radius:50%;background:#23272B;border:1px solid rgba(216,174,85,.75);',
      '  color:#D8AE55;font:11px/14px -apple-system,sans-serif;text-align:center;',
      '  pointer-events:none;z-index:9200;box-shadow:0 1px 4px rgba(23,19,15,.7)}',

      /* 设置面板 */
      '#pc-set{position:fixed;inset:0;background:rgba(23,19,15,.78);display:none;',
      '  align-items:center;justify-content:center;z-index:9500}',
      '#pc-set.on{display:flex}',
      '#pc-set .psBox{width:330px;max-width:88vw;padding:22px 24px 16px;border-radius:8px;',
      '  background:#23272B;border:1px solid rgba(216,174,85,.3);',
      '  box-shadow:0 20px 60px rgba(23,19,15,.7);color:#F2E6CA;',
      '  font:14px/1.5 -apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif;',
      '  max-height:88vh;overflow:auto}',
      '#pc-set .psKey .psK{width:72px}',
      '#pc-set .psBtn.kb{min-width:64px;font-family:inherit}',
      '#pc-set .psBtn.kb.cap{background:rgba(216,174,85,.2);border-color:#D8AE55;color:#D8AE55}',
      '#pc-set .psKeyTip{min-height:16px;font-size:12px;color:#C25543;text-align:right;letter-spacing:.2px}',
      '#pc-set .psT{font-size:17px;letter-spacing:3px;color:#D8AE55;margin-bottom:18px;text-align:center}',
      '#pc-set .psRow{display:flex;align-items:center;gap:10px;padding:9px 0;',
      '  border-bottom:1px solid rgba(242,230,202,.06)}',
      '#pc-set .psK{width:48px;color:#8D9398;font-size:13px;flex:none}',
      '#pc-set .psRange{flex:1;accent-color:#D8AE55;height:18px}',
      '#pc-set .psV{width:34px;text-align:right;color:#C9C1B2;font-size:13px;flex:none}',
      '#pc-set .psBtn{min-width:52px;min-height:44px;padding:0 12px;border-radius:4px;font-size:13px;',
      '  background:rgba(242,230,202,.06);border:1px solid rgba(242,230,202,.12);color:#C9C1B2}',
      '#pc-set .psBtn.on{background:rgba(216,174,85,.14);border-color:rgba(216,174,85,.45);color:#D8AE55}',
      '#pc-set .psBtn.wipe{color:#C25543;border-color:rgba(194,85,67,.3)}',
      '#pc-set .psBtn.wipe[data-armed="1"]{background:rgba(166,56,43,.2);color:#C25543}',
      '#pc-set .psFoot{margin-top:14px;font-size:12px;color:#5A6065;text-align:center;letter-spacing:.3px}'
    ].join('');
    var s = doc.createElement('style');
    s.id = 'pc-css';
    s.textContent = css;
    doc.head.appendChild(s);
  }

  /* ══════════════════ ⑨ 启动 ══════════════════ */

  var obs = null;
  var rafId = 0;

  function onChange(force) {
    /* 一次 setData 会连发几十条 mutation 记录。合并到下一帧做一次就够，
       否则每次出牌都要重建一遍全部角标。 */
    if (rafId) return;
    var f = (force === true);
    var stage = stageOf();
    if (stage !== lastStage) {
      lastStage = stage; f = true;
      /* 换屏时焦点归零：旧索引会指到新页面里不存在的元素上，
         表现为「按方向键没反应」。归零后第一下方向键从 0 开始。 */
      focusIdx = -1;
    }
    rafId = global.requestAnimationFrame(function () {
      rafId = 0;
      decorate(f);
      /* 提示条没亮着的时候不用每帧重算阶段 —— `stageOf()` 要挨个查十几类元素 */
      if (bar && bar.classList.contains('on')) paintBar(false);
    });
  }

  /* 手机上这一层整体不启用。
     它存在的理由是「PC 上要能敲键盘」，触摸设备上它唯一的效果是多一条
     「空格 继续　Esc 设置」的假提示 —— 手机上永远按不到空格，
     那条字却常亮着占掉最底一行，还正好压在安全区上。
     判据用「粗指针且没有细指针」：触屏笔记本有鼠标，不算，照常启用。 */
  function touchOnly() {
    try {
      return !!(global.matchMedia &&
        global.matchMedia('(pointer: coarse)').matches &&
        !global.matchMedia('(any-pointer: fine)').matches);
    } catch (e) { return false; }
  }

  function boot() {
    if (touchOnly()) { global.__MP_PC__ = { touchOnly: true }; return; }
    if (!cssInjected) injectCss();
    applyVolume();

    var page = doc.getElementById('mp-page');
    if (page && global.MutationObserver) {
      obs = new global.MutationObserver(onChange);
      obs.observe(page, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    }
    decorate();

    global.addEventListener('keydown', onCaptureKey, true);
    global.addEventListener('keydown', onFocusKey, true);
    global.addEventListener('keydown', onKey, true);
    /* 页面重画后焦点节点会失效：宿主每次 paint 都换 innerHTML，
       这里在角标重算（decorate）的同时把焦点高亮重新刷一遍。 */
    global.requestAnimationFrame(pollPad);
    /* 角标是 fixed 定位、坐标现算的，窗口一变就得重算，
       否则拉大窗口之后全部标签留在原来那圈位置。这里要 force ——
       签名没变（还是那几张牌）但它们的屏幕坐标全变了。 */
    global.addEventListener('resize', function () { onChange(true); });
    /* 键盘玩家动过鼠标之后不一定还需要提示条 —— 反过来也一样：
       第一次按键盘就亮出来，让他知道有键盘操作这回事。 */
    global.addEventListener('mousedown', function () {
      sticky = false;
      if (!panelOpen()) { var el = bar; if (el) el.classList.remove('on'); }
    });

    /* 首屏常亮，直到他按键或动鼠标 —— 这是唯一一次「主动教」的机会 */
    setTimeout(function () {
      if (tap('onStart')) { sticky = true; lastKeyAt = Date.now(); paintBar(true); }
    }, 500);

    global.__MP_PC__ = {
      stage: stageOf,
      primary: primary,
      numbered: numbered,
      toggleFull: toggleFull,
      openPanel: openPanel,
      closePanel: closePanel,
      decorate: decorate,
      /* B43-4：改键的对外口子（也供 pc-keymap-test 直接验，不必模拟 UI） */
      keys: {
        actions: KEY_ACTIONS.map(function (a) { return { id: a.id, name: a.name, def: a.def }; }),
        map: function () {
          var o = {};
          KEY_ACTIONS.forEach(function (a) { o[a.id] = keymap[a.id]; });
          return o;
        },
        label: keyLabel,
        reserved: function (code) { return !!RESERVED[code]; },
        set: function (id, code) {
          var r = setKey(id, code);
          if (r.ok) keymap = r.map;
          syncPanel();
          return r;
        },
        reset: function () { keymap = resetKeys(); capture = ''; keyTip = ''; syncPanel(); return this.map(); },
        capture: function (id) { capture = id || ''; keyTip = ''; syncPanel(); return capture; },
        cancel: function () { capture = ''; keyTip = '已取消'; syncPanel(); },
        state: function () { return { capture: capture, tip: keyTip }; }
      },
      focus: { move: moveFocus, activate: activateFocus, state: function () { return { idx: focusIdx, n: focusList().length }; } }
    };
  }

  /* B53（2026-12-01）：boot 挪到首帧之后。
     boot 里的 decorate() 要读一批 getBoundingClientRect —— 首屏刚渲染完，第一读就是
     一次全页强制布局。它原本挂在 DOMContentLoaded 上，和 host.js 的 boot、landscape/wide
     的初始化挤在同一个任务里，4× CPU 下合成一条 145~176ms 长任务（trace：host 58ms +
     pc 112ms，其中 104ms 是 Layout）。
     改成 rAF + setTimeout：DCL 任务只剩 host/landscape（~55ms），布局交给浏览器自己的
     首帧流水线；decorate 晚一帧生效，键盘/角标/提示条照旧，只是不再堵住 DOMContentLoaded。 */
  function deferBoot() {
    /* 2026-12-01 实测：样式表在 DCL 提前注入会把首次布局并进 DCL 任务，
       DCL 反而从 ~100ms 涨到 ~125ms、峰值长任务 65→85ms —— 不做，保持首帧后整段 boot。 */
    global.requestAnimationFrame(function () {
      global.setTimeout(boot, 0);
    });
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', deferBoot);
  else deferBoot();
})(this);
