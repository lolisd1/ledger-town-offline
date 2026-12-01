/* wide.js · Steam / PC 宽屏场景延展（2026-11-16）
   ------------------------------------------------------------
   为什么存在：游戏本体是 390×844 竖屏，1080p 下只占中间 499px，
   左右各 710px 全黑。商店截图要 1920×1080 且「只能是游戏内画面」，
   74% 纯黑拍不出东西。

   这一层做的事：宽屏时，在竖屏舞台两侧铺上**游戏自己的场景素材**
   ——和战斗页 bg 用的是同一批图（stage.js 的 NIGHT_BG）。它跟着当前
   夜次换图，玩家在 PC 上真实看得到，不是截图时 P 上去的装饰。
   所以截图里的两侧是「游戏画面本身的延续」，不是空边框、不是水印贴图。

   🔴 合规红线：
     · 只铺场景图，绝不放文字 / 评分 / logo / 促销语。
     · 竖屏（手机）完全不启用， behavior 跟以前一模一样。
     · 不碰 canvas、不碰游戏逻辑、不碰 host.js 的缩放 —— 纯外壳。

   引入方式：index.html 里排在 host.js 之后。
   ============================================================ */
(function (global) {
  'use strict';
  /* 2026-11-18：真横屏三栏上线后，这一层只在竖屏外壳里才可能有意义；
     landscape.js 已接管宽屏，两条路必须互斥，否则三栏会被两侧场景图压住。 */
  if (global.__LANDSCAPE_ON__) return;
  var doc = global.document;

  /* 资源根跟 host.js 同一份：本地 ../mp，TapTap 包里是 mp */
  var BASE = (global.__MP_MP_BASE__ || '../mp').replace(/\/$/, '');

  /* 三张场景按年代气分发到三夜组；键是「第几夜」，值取 stage.js NIGHT_BG 的同一逻辑。
     这里只列宽屏延展要用的场景，不重复 stage.js 的真值 —— 拿不到就用中性的账房。 */
  var SCENE = {
    shop: BASE + '/img/bg-shop-night.jpg',
    street: BASE + '/img/bg-street.jpg',
    desk: BASE + '/img/bg-desk.jpg',
    court: BASE + '/img/bg-court.jpg'
  };
  /* 对齐 stage.js 的 NIGHT_BG 真值（web 打包后这份也要跟着）：
       1 shop-night / 2 street / 3 desk /
       4-12 无专用 → 用第 3 夜的 desk（赊货簿、合同章都是室内账房）/
       13-15 street（拍卖行占位）/ 16-18 desk（码头占位）/
       19-21 court（灰账法院）/ 22-24 court（总账塔占位，暂借账审堂冷色） */
  function sceneForNight(n) {
    n = Number(n) || 1;
    if (n === 1) return SCENE.shop;
    if (n === 2) return SCENE.street;
    if (n === 3) return SCENE.desk;
    if (n <= 12) return SCENE.desk;
    if (n <= 15) return SCENE.street;
    if (n <= 18) return SCENE.desk;
    return SCENE.court; /* 19-24 */
  }

  var layer = null, left = null, right = null, curSrc = '';
  var WIDE_MIN_RATIO = 1.2;
  var enabled = false;

  function isWide() {
    return global.innerWidth / Math.max(1, global.innerHeight) >= WIDE_MIN_RATIO;
  }

  function ensureLayer() {
    if (layer) return;
    layer = doc.createElement('div');
    layer.id = 'wide-stage';
    /* 两块延展 + 各自的暗化罩。CSS 在 injectCss 里注入。 */
    left = doc.createElement('div'); left.className = 'wdSide wdLeft';
    right = doc.createElement('div'); right.className = 'wdSide wdRight';
    var veilL = doc.createElement('div'); veilL.className = 'wdVeil';
    var veilR = doc.createElement('div'); veilR.className = 'wdVeil';
    left.appendChild(veilL); right.appendChild(veilR);
    layer.appendChild(left); layer.appendChild(right);
    var root = doc.getElementById('mp-root');
    if (root && root.parentNode) root.parentNode.insertBefore(layer, root);
    else doc.body.insertBefore(layer, doc.body.firstChild);
  }

  function injectCss() {
    if (doc.getElementById('wide-css')) return;
    var s = doc.createElement('style');
    s.id = 'wide-css';
    s.textContent = [
      '#wide-stage{position:fixed;inset:0;z-index:0;pointer-events:none;',
      '  background:#17130F;display:none}',
      '#wide-stage.on{display:block}',
      '#wide-stage .wdSide{position:absolute;top:0;bottom:0;width:50%;',
      '  background-size:cover;background-position:center center;',
      '  background-repeat:no-repeat;filter:saturate(.82) brightness(.62)}',
      '#wide-stage .wdLeft{left:0}',
      '#wide-stage .wdRight{right:0}',
      /* 靠中间的边缘压暗，让竖屏舞台「浮」出来，不让两侧抢戏 */
      '#wide-stage .wdVeil{position:absolute;top:0;bottom:0;width:46%}',
      '#wide-stage .wdLeft .wdVeil{right:0;',
      '  background:linear-gradient(90deg,transparent 0%,rgba(23,19,15,.0) 45%,rgba(23,19,15,.82) 100%)}',
      '#wide-stage .wdRight .wdVeil{left:0;',
      '  background:linear-gradient(270deg,transparent 0%,rgba(23,19,15,.0) 45%,rgba(23,19,15,.82) 100%)}',
      /* 宽屏时舞台需要盖在延展层之上：#mp-root 提到 z-index 1 */
      '#mp-root{z-index:1}'
    ].join('');
    doc.head.appendChild(s);
  }

  /* 从渲染后的 DOM 猜当前夜：页面根节点 class 形如 `pg n7` */
  function currentNight() {
    var pg = doc.querySelector('#mp-page .pg');
    if (!pg) return 1;
    var m = /(?:^|\s)n(\d+)(?:\s|$)/.exec(pg.className || '');
    return m ? Number(m[1]) : 1;
  }

  function paint(force) {
    if (!enabled) { if (layer) layer.classList.remove('on'); return; }
    ensureLayer();
    layer.classList.add('on');
    var src = sceneForNight(currentNight());
    if (force || src !== curSrc) {
      curSrc = src;
      left.style.backgroundImage = 'url("' + src + '")';
      right.style.backgroundImage = 'url("' + src + '")';
    }
  }

  function refresh() {
    var nowWide = isWide();
    if (nowWide !== enabled) {
      enabled = nowWide;
      if (enabled) injectCss();
    }
    paint(true);
  }

  function boot() {
    refresh();
    global.addEventListener('resize', refresh);
    /* 页面切换会换 .pg 的 class（n1/n2…），用 MutationObserver 跟；
       和 pc.js 一样合并到下一帧，别在战斗动画期每帧刷。 */
    var page = doc.getElementById('mp-page');
    var raf = 0;
    if (page && global.MutationObserver) {
      new global.MutationObserver(function () {
        if (raf) return;
        raf = global.requestAnimationFrame(function () { raf = 0; if (enabled) paint(false); });
      }).observe(page, { attributes: true, attributeFilter: ['class'], subtree: true });
    }
    global.__MP_WIDE__ = { refresh: refresh, night: currentNight, enabled: function () { return enabled; } };
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', boot);
  else boot();
})(this);
