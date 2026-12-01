/* host.js · 浏览器宿主层
   ============================================================
   这个文件不实现任何游戏规则。它的唯一职责是：让 mp/ 下那份小程序代码
   在浏览器里以为自己在微信里 —— 一行业务代码都不改。

   分四段：
     ① wx API（本项目只用到 15 个，全实现，不足的用 no-op 兜住）
     ② wxml → DOM（支持 wx:if / wx:elif / wx:else / wx:for / bindtap / {{}}）
     ③ 页面栈（onLoad / onReady / onShow / onHide / onUnload + navigateTo/redirectTo/navigateBack）
     ④ 尺寸（逻辑 390×844 布局，整页按窗口等比放大；rpx 按 750 基准换算）

   🔴 两个坑，改之前先读：
     一、canvas#stage 必须跨重渲染复用。setData 会重建整页 DOM，而 canvas 一旦
         被移出文档，getContext 拿到的位图就废了，之后每帧都画在一块死画布上 ——
         表现为「画面全黑但代码不报错」。所以渲染时按 id 把旧 canvas 搬过来。
     二、createSelectorQuery 量尺寸必须用 offsetWidth/offsetHeight，不能用
         getBoundingClientRect —— 后者是缩放后的视觉尺寸，拿它设 canvas.width
         会让画布内部坐标缩水，整幅画面变糊。
   ============================================================ */
(function (global) {
  'use strict';

  var MP = global.__MP__;
  if (!MP) throw new Error('先跑 node tools/build-web.mjs 生成 app.bundle.js');

  /* ---------- 尺寸 ---------- */
  var LOGICAL_W = 390;      // 小程序里按 390 屏宽设计（rpx 基准 750）
  var LOGICAL_H = 844;
  /* 🔴 外壳舞台尺寸和逻辑尺寸必须分开（2026-11-18 横屏重排）。
     LOGICAL_W/H 是 rpx 与 vw/vh 的换算基准 —— 改成 1280 会让每张牌放大 3.3 倍。
     STAGE_W/H 只决定 #mp-wrap 这个外壳的像素大小，横屏时由 landscape.js 在
     host.js 加载前设成 1280×720，这样 rpx 尺寸不变、布局靠 CSS 重排。 */
  var STAGE_W = global.__MP_STAGE_W__ || LOGICAL_W;
  var STAGE_H = global.__MP_STAGE_H__ || LOGICAL_H;
  var RPX = LOGICAL_W / 750;

  /* ══════════════════ ① wx API ══════════════════ */

  /* 资源根：`/img/x.png` 要落到磁盘上的哪一个目录。

     🔴 这个前缀不能写死。web/index.html 与 mp/ 是**兄弟**目录（前缀 ../mp），
     而 TapTap 的 H5 包要求「解压后只有一个顶层文件夹，index.html 在它里面」，
     于是发布包里 index.html 与 mp/ 变成了**父子**（前缀就是 mp）。
     写死 '../mp' 的那一版上传后必然全屏白 —— 图一张都加载不到，
     而且不报错，只是 `ERR_FILE_NOT_FOUND` 在 console 里飘。

     入口页用 window.__MP_MP_BASE__ 告诉这里该用哪个；没写就是本地开发那一种。 */
  var IMG_BASE = global.__MP_MP_BASE__ || '../mp';

  function toUrl(src) {
    if (!src) return src;
    if (/^(data:|blob:|https?:|file:)/.test(src)) return src;
    if (src.charAt(0) === '/') return IMG_BASE + src;
    return src;
  }

  var STORE_PREFIX = 'mp:';

  function makeImage() {
    var im = new Image();
    /* 🔴 不要设 crossOrigin：本地双击打开时协议是 file://，origin 是 null，
       带 crossOrigin 的图片会被 CORS 直接拒掉 —— 一片图都加载不出来，
       报错还是英文的 "has been blocked by CORS policy"，看着像资源丢了。
       游戏不读画布像素，本来也不需要它。 */
    var setSrc = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src').set;
    Object.defineProperty(im, 'src', {
      configurable: true,
      set: function (v) { setSrc.call(im, toUrl(v)); },
      get: function () { return im.getAttribute('src'); }
    });
    return im;
  }

  var toastEl = null;
  var toastTimer = 0;

  function showToast(o) {
    o = o || {};
    /* B30-2：toast 的字也要翻 —— 它是最显眼的那句提示 */
    if (global.__MP_TR__ && o.title) { try { o.title = global.__MP_TR__(o.title); } catch (e) {} }
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'mp-toast';
      document.getElementById('mp-root').appendChild(toastEl);
    }
    toastEl.textContent = o.title || '';
    toastEl.style.display = 'block';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.style.display = 'none'; }, o.duration || 1500);
  }

  var wx = {
    /* 存储：小程序同步 API 在浏览器里一一对应到 localStorage */
    setStorageSync: function (k, v) {
      try { localStorage.setItem(STORE_PREFIX + k, JSON.stringify(v)); } catch (e) {}
    },
    getStorageSync: function (k) {
      try {
        var s = localStorage.getItem(STORE_PREFIX + k);
        return s === null ? '' : JSON.parse(s);
      } catch (e) { return ''; }
    },
    removeStorageSync: function (k) {
      try { localStorage.removeItem(STORE_PREFIX + k); } catch (e) {}
    },
    clearStorageSync: function () {
      try {
        Object.keys(localStorage).forEach(function (k) {
          if (k.indexOf(STORE_PREFIX) === 0) localStorage.removeItem(k);
        });
      } catch (e) {}
    },

    /* 窗口：报的是「逻辑尺寸」，不是真实窗口 —— 页面里所有布局都按逻辑宽算 */
    getWindowInfo: function () {
      return {
        windowWidth: LOGICAL_W,
        windowHeight: LOGICAL_H,
        screenWidth: LOGICAL_W,
        screenHeight: LOGICAL_H,
        pixelRatio: global.devicePixelRatio || 2,
        statusBarHeight: 0,
        safeArea: { top: 0, bottom: LOGICAL_H, left: 0, right: LOGICAL_W }
      };
    },
    getSystemInfoSync: function () { return wx.getWindowInfo(); },

    createImage: makeImage,
    showToast: showToast,
    hideToast: function () { if (toastEl) toastEl.style.display = 'none'; },
    showLoading: function () {},
    hideLoading: function () {},

    vibrateShort: function () {
      if (navigator.vibrate) { try { navigator.vibrate(12); } catch (e) {} }
    },
    vibrateLong: function () {
      if (navigator.vibrate) { try { navigator.vibrate(200); } catch (e) {} }
    },

    /* 音频：小程序 InnerAudioContext → HTMLAudioElement。
       回调方法要照 voice.js 用到的全给上（onCanplay / onTimeUpdate 缺一个就直接抛错，
       而那个错看起来像「配音坏了」）。没实现的用空函数兜住比抛错好。 */
    createInnerAudioContext: function () {
      var a = new Audio();
      a.preload = 'auto';
      var noop = function () {};
      var ctx = {
        _a: a,
        set src(v) { a.src = toUrl(v); },
        get src() { return a.src; },
        volume: 1,
        autoplay: false,
        loop: false,
        duration: 0,
        currentTime: 0,
        /* 音量走两级：ctx.volume 是这一句自己的（业务层设的），
           __MP_VOL__ 是玩家在设置页拉的总音量（pc.js 设的）。
           小程序的 InnerAudioContext 没有「总音量」这个概念，
           所以这一层只能加在宿主里 —— 加进 mp/ 就等于给小程序凭空造一个不存在的旋钮。 */
        play: function () {
          var g = (typeof global.__MP_VOL__ === 'number') ? global.__MP_VOL__ : 1;
          a.volume = Math.max(0, Math.min(1, (ctx.volume == null ? 1 : ctx.volume) * g));
          a.play().catch(function () {});
        },
        pause: function () { a.pause(); },
        stop: function () { try { a.pause(); a.currentTime = 0; } catch (e) {} },
        seek: function (t) { try { a.currentTime = t; } catch (e) {} },
        destroy: function () { try { a.pause(); a.src = ''; } catch (e) {} },
        onCanplay: function (cb) { a.addEventListener('canplaythrough', cb); a.addEventListener('canplay', cb); },
        onPlay: function (cb) { a.addEventListener('play', cb); },
        onPause: function (cb) { a.addEventListener('pause', cb); },
        onStop: noop,
        onEnded: function (cb) { a.addEventListener('ended', cb); },
        onError: function (cb) { a.addEventListener('error', cb); },
        onTimeUpdate: function (cb) { a.addEventListener('timeupdate', cb); },
        onWaiting: function (cb) { a.addEventListener('waiting', cb); },
        onSeeked: function (cb) { a.addEventListener('seeked', cb); },
        onSeeking: noop,
        offCanplay: noop, offPlay: noop, offPause: noop, offStop: noop,
        offEnded: noop, offError: noop, offTimeUpdate: noop, offWaiting: noop
      };
      return ctx;
    },

    /* 量尺寸：只用 offsetWidth/offsetHeight（见文件头坑二）。
       🔴 节点可能「现在还没有，待会儿才有」：战斗页的 onReady 里就去查 #stage，
          而这时 phase 还是 dialog，画布整个包在 wx:if 里没渲染出来。
          小程序里 exec 是一锤子买卖，查不到就永远查不到 —— 画布再也不会被初始化。
          这里挂个 MutationObserver 等它出现，元素一进 DOM 就量。
          （业务侧的正确修法是「进战斗时再初始化一次」，两边都要有。） */
    createSelectorQuery: function () {
      var sel = null;
      var q = {
        in: function () { return q; },
        select: function (s) { sel = s; return q; },
        selectAll: function (s) { sel = s; return q; },
        fields: function () { return q; },
        boundingClientRect: function (cb) { q.exec(cb); return q; },
        exec: function (cb) {
          var done = false;
          var obs = null;
          var deadline = Date.now() + 120000;

          function finish(el) {
            if (done) return;
            done = true;
            if (obs) obs.disconnect();
            var res = el ? {
              node: el,
              width: el.offsetWidth,
              height: el.offsetHeight,
              /* 两个都要给：fields({size:true}) 在真机上是扁平的 width/height，
                 而 duel.js 里读的是 it.size.width。与其猜哪份基础库是哪种形状，
                 不如两种形状都给全 —— 少一次「画布尺寸 undefined」的排查。 */
              size: { width: el.offsetWidth, height: el.offsetHeight },
              left: el.offsetLeft,
              top: el.offsetTop
            } : { node: null, width: 0, height: 0, size: { width: 0, height: 0 } };
            if (typeof cb === 'function') setTimeout(function () { cb([res]); }, 0);
          }

          function look() {
            if (done) return;
            var el = sel ? document.querySelector(sel) : null;
            if (el) { finish(el); return; }
            if (Date.now() > deadline) { finish(null); return; }
            if (!obs) {
              obs = new MutationObserver(look);
              obs.observe(document.getElementById('mp-page') || document.body, { childList: true, subtree: true });
            }
          }

          look();
          return q;
        }
      };
      return q;
    },

    /* 路由：交给下面的页面栈 */
    navigateTo: function (o) { Router.push(o.url, 'push', o); },
    redirectTo: function (o) { Router.push(o.url, 'replace', o); },
    reLaunch: function (o) { Router.push(o.url, 'reset', o); },
    switchTab: function (o) { Router.push(o.url, 'reset', o); },
    navigateBack: function (o) { Router.back((o && o.delta) || 1, o); },

    enableAlertBeforeUnload: function () {},
    disableAlertBeforeUnload: function () {},
    setNavigationBarTitle: function () {},
    setClipboardData: function (o) {
      if (navigator.clipboard) navigator.clipboard.writeText(o.data || '').catch(function () {});
    },
    getUpdateManager: function () { return { onCheckForUpdate: function () {}, onUpdateReady: function () {}, applyUpdate: function () {} }; },
    onError: function () {},
    canIUse: function () { return true; }
  };
  global.wx = wx;

  /* ══════════════════ ② wxml → DOM ══════════════════ */

  var VOID = { image: 1, input: 1, br: 1 };

  function parse(src) {
    var i = 0;
    var root = { tag: '#root', attrs: {}, children: [] };
    var stack = [root];
    while (i < src.length) {
      if (src.substr(i, 4) === '<!--') {
        var ce = src.indexOf('-->', i);
        i = ce < 0 ? src.length : ce + 3;
        continue;
      }
      /* 🔴 只有「< 后面跟字母」或者「</」才算标签开头。
         以前这里是裸的 `charAt(i) === '<'`，于是文本里的比较号
         （`{{night < 3 ? '打 烊 · 柜 上' : '打 烊 · 清 算'}}`）会被当成
         一个空名字的标签 —— 解析不报错，渲染时 createElement('') 抛
         InvalidCharacterError，整屏直接画不出来。 */
      var tagNext = src.charAt(i + 1);
      if (src.charAt(i) === '<' && (/[a-zA-Z]/.test(tagNext) || tagNext === '/')) {
        if (src.charAt(i + 1) === '/') {
          var end = src.indexOf('>', i);
          var closeName = src.slice(i + 2, end < 0 ? src.length : end).trim();
          /* 🔴 只在栈顶同名时才弹。
             wxml 里 <image> 常写成成对标签（<image ...></image>），而 image 属于
             不入栈的 void 标签 —— 无脑 pop 会把外层的 <view class="wrap"> 弹掉，
             之后所有兄弟节点全跑到外层去，表现为「首页只有背景，标题和按钮都不见了」，
             而且不报任何错。 */
          if (stack.length > 1 && stack[stack.length - 1].tag === closeName) stack.pop();
          i = end < 0 ? src.length : end + 1;
          continue;
        }
        var j = i + 1;
        var name = '';
        while (j < src.length && /[a-zA-Z0-9\-]/.test(src.charAt(j))) name += src.charAt(j++);
        var attrs = {};
        var selfClose = false;
        while (j < src.length) {
          while (j < src.length && /\s/.test(src.charAt(j))) j++;
          if (src.charAt(j) === '/' && src.charAt(j + 1) === '>') { selfClose = true; j += 2; break; }
          if (src.charAt(j) === '>') { j++; break; }
          var an = '';
          while (j < src.length && /[a-zA-Z0-9_:.\-]/.test(src.charAt(j))) an += src.charAt(j++);
          if (!an) { j++; continue; }
          while (j < src.length && /\s/.test(src.charAt(j))) j++;
          var av = '';
          if (src.charAt(j) === '=') {
            j++;
            while (j < src.length && /\s/.test(src.charAt(j))) j++;
            var q = src.charAt(j);
            if (q === '"' || q === "'") {
              j++;
              var st = j;
              while (j < src.length && src.charAt(j) !== q) j++;
              av = src.slice(st, j);
              j++;
            } else {
              var st2 = j;
              while (j < src.length && !/[\s>]/.test(src.charAt(j))) j++;
              av = src.slice(st2, j);
            }
          }
          attrs[an] = av;
        }
        var node = { tag: name, attrs: attrs, children: [] };
        stack[stack.length - 1].children.push(node);
        if (!selfClose && !VOID[name]) stack.push(node);
        i = j;
      } else {
        /* 文本：一路扫到下一个「真标签开头」，但 {{ }} 里面不算 ——
           表达式里的 `<` 是小于号，不是标签。 */
        var k = i, depth = 0;
        while (k < src.length) {
          if (src.substr(k, 2) === '{{') { depth++; k += 2; continue; }
          if (src.substr(k, 2) === '}}' && depth > 0) { depth--; k += 2; continue; }
          if (depth === 0 && src.substr(k, 4) === '<!--') break;
          if (depth === 0 && src.charAt(k) === '<' &&
              (/[a-zA-Z]/.test(src.charAt(k + 1) || '') || src.charAt(k + 1) === '/')) break;
          k++;
        }
        var txt = src.slice(i, k);
        if (/\S/.test(txt)) stack[stack.length - 1].children.push({ tag: '#text', text: txt });
        i = k > i ? k : i + 1;
      }
    }
    return root;
  }

  var EXPR = Object.create(null);
  function fnOf(code) {
    var f = EXPR[code];
    if (!f) {
      try {
        f = new Function('__s', 'with(__s){return (' + code + ');}');
      } catch (e) {
        f = function () { return ''; };
      }
      EXPR[code] = f;
    }
    return f;
  }

  function evalIn(code, scope) {
    try {
      var v = fnOf(code)(scope);
      return v === undefined || v === null ? '' : v;
    } catch (e) { return ''; }
  }

  var MUSTACHE = /\{\{([\s\S]+?)\}\}/g;

  function pureCode(str) {
    var m = /^\s*\{\{([\s\S]+)\}\}\s*$/.exec(str);
    return m ? m[1] : null;
  }

  function interp(str, scope) {
    if (typeof str !== 'string' || str.indexOf('{{') < 0) return str;
    return str.replace(MUSTACHE, function (_, code) { return String(evalIn(code, scope)); });
  }

  function truthy(attrVal, scope) {
    var code = pureCode(attrVal);
    if (code !== null) return !!evalIn(code, scope);
    if (attrVal === '' || attrVal === undefined) return true;
    return !!interp(attrVal, scope);
  }

  /* 标签映射。小程序组件 → HTML */
  var TAGMAP = {
    view: 'div',
    text: 'span',
    image: 'img',
    button: 'button',
    'scroll-view': 'div',
    canvas: 'canvas',
    i: 'i',
    navigator: 'a'
  };

  /* 小程序事件名 → DOM 事件名 */
  var EVMAP = {
    tap: 'click',
    longtap: 'contextmenu',
    longpress: 'contextmenu',
    input: 'input',
    change: 'change',
    blur: 'blur',
    focus: 'focus',
    confirm: 'keydown',
    touchstart: 'touchstart',
    touchmove: 'touchmove',
    touchend: 'touchend',
    scroll: 'scroll'
  };

  function camel(s) {
    return s.replace(/-([a-z])/g, function (_, c) { return c.toUpperCase(); });
  }

  /* wxml 文本里会写 &nbsp; 这类实体（首页那行 LEDGER TOWN 中间就是），
     不解码的话屏幕上会原样出现 "&nbsp;" 六个字符。 */
  function decodeEntities(s) {
    if (s.indexOf('&') < 0) return s;
    return s.replace(/&(nbsp|amp|lt|gt|quot|#39|#160);/g, function (_, e) {
      return e === 'nbsp' || e === '#160' ? '\u00a0' : e === 'amp' ? '&' : e === 'lt' ? '<' : e === 'gt' ? '>' : e === 'quot' ? '"' : "'";
    });
  }

  /* B30-2：文本节点是唯一出口 —— 所有 wxml 里的字最后都从这里进 DOM。
     🔴 顺序不能反：先翻**模板**（此时 {{}} 还在，英文语序才排得对），
     再 interp 代入数值。反过来就是「已还 3,000 / 8,000」这种翻不了的残句。
     翻译函数由 mp/lib/i18n.js 挂到 window.__MP_TR__；没挂（中文模式）时
     tr 是 undefined，这一行等于没有，零开销。 */
  function makeText(text, scope) {
    var tr = global.__MP_TR__;
    var src = text;
    if (tr) {
      try {
        var out = tr(src);
        if (out != null) src = out;
      } catch (e) { /* 翻译炸了不该让整页白掉 */ }
    }
    var txt = interp(src, scope);
    /* 🔴 第二道：模板翻完、数值代进去之后再看一眼。
       像 {{endlessTx}} 这种节点，模板本身没有中文，中文在**值**里
       （「最好 · 第 47 夜」是 page js 拼的）。第一道扫不到它，
       所以代入完如果是中文，再过一次 —— 字典和句式规则都还在那儿。 */
    if (tr && /[\u4e00-\u9fff]/.test(txt)) {
      try { var out2 = tr(txt); if (out2 != null) txt = out2; } catch (e) {}
    }
    return document.createTextNode(decodeEntities(txt));
  }

  /* 渲染一批兄弟节点：必须按顺序处理，因为 wx:if / wx:elif / wx:else 是一条链 */
  function renderChildren(children, scope, out, ctx) {
    var chain = null;   // null = 不在链里；true = 已命中；false = 未命中
    for (var i = 0; i < children.length; i++) {
      var ch = children[i];
      if (ch.tag === '#text') {
        out.appendChild(makeText(ch.text, scope));
        continue;
      }
      var a = ch.attrs;

      if ('wx:if' in a) {
        chain = truthy(a['wx:if'], scope);
        if (!chain) continue;
      } else if ('wx:elif' in a) {
        if (chain === null || chain) continue;
        chain = truthy(a['wx:elif'], scope);
        if (!chain) continue;
      } else if ('wx:else' in a) {
        if (chain === null || chain) { chain = null; continue; }
        chain = null;
      } else {
        chain = null;
      }

      if ('wx:for' in a) {
        var list = evalIn(pureCode(a['wx:for']) !== null ? pureCode(a['wx:for']) : a['wx:for'], scope);
        if (!list || typeof list.length !== 'number') continue;
        var itemName = a['wx:for-item'] || 'item';
        var idxName = a['wx:for-index'] || 'index';
        for (var n = 0; n < list.length; n++) {
          var sub = Object.create(scope);
          sub[itemName] = list[n];
          sub[idxName] = n;
          var one = renderNode(ch, sub, ctx);
          if (one) out.appendChild(one);
        }
        continue;
      }

      var el = renderNode(ch, scope, ctx);
      if (el) out.appendChild(el);
    }
  }

  function renderNode(node, scope, ctx) {
    if (node.tag === '#text') return makeText(node.text, scope);

    var a = node.attrs;

    /* <block> 不产生元素，只是一层作用域容器 */
    if (node.tag === 'block') {
      var frag = document.createDocumentFragment();
      renderChildren(node.children, scope, frag, ctx);
      return frag.childNodes.length ? frag : null;
    }

    var tag = TAGMAP[node.tag] || node.tag;
    var el;

    /* 护栏：解析器哪天再吐出怪标签，少画一个节点也比整屏白掉强 ——
       createElement('') 抛的是 InvalidCharacterError，一个坏节点会把
       整页渲染中断在半路，表现成「页面缺一块但没报错」。 */
    if (!tag || !/^[a-zA-Z][a-zA-Z0-9\-]*$/.test(tag)) {
      console.warn('[wxml] 跳过一个无效标签：' + JSON.stringify(node.tag));
      return null;
    }

    /* 🔴 canvas 按 id 复用旧元素（见文件头坑一） */
    if (node.tag === 'canvas' && a.id && ctx.keep && ctx.keep[a.id]) {
      el = ctx.keep[a.id];
      delete ctx.keep[a.id];
    } else {
      el = document.createElement(tag);
    }

    for (var k in a) {
      var v = a[k];
      if (k.indexOf('wx:') === 0) continue;
      if (k === 'id') { el.setAttribute('id', interp(v, scope)); continue; }
      if (k === 'class') { el.className = interp(v, scope); continue; }
      if (k === 'style') { el.setAttribute('style', interp(v, scope)); continue; }

      var ev = /^(bind|catch):?([a-z]+)$/.exec(k);
      if (ev) {
        bindEvent(el, ev[2], ev[1] === 'catch', interp(v, scope), ctx);
        continue;
      }

      if (k === 'src') { el.setAttribute('src', toUrl(interp(v, scope))); continue; }
      if (k === 'mode') {
        /* image 的 mode → object-fit */
        var m = interp(v, scope);
        if (tag === 'img') {
          el.style.objectFit = m === 'aspectFit' ? 'contain' : (m === 'widthFix' ? 'scale-down' : 'cover');
        }
        continue;
      }
      if (k.indexOf('data-') === 0) {
        var code = pureCode(v);
        el.setAttribute(k, code !== null ? String(evalIn(code, scope)) : interp(v, scope));
        continue;
      }
      if (k === 'scroll-y' || k === 'scroll-x') {
        el.style.overflowY = k === 'scroll-y' ? 'auto' : el.style.overflowY;
        el.style.overflowX = k === 'scroll-x' ? 'auto' : el.style.overflowX;
        continue;
      }
      if (k === 'hidden') {
        if (truthy(v, scope)) el.style.display = 'none';
        continue;
      }
      if (k === 'disabled') {
        if (truthy(v, scope)) el.setAttribute('disabled', 'disabled');
        continue;
      }
      if (k === 'canvas-id' || k === 'type') { continue; }

      var codeV = pureCode(v);
      el.setAttribute(k, codeV !== null ? String(evalIn(codeV, scope)) : interp(v, scope));
    }

    if (tag === 'img' && !el.style.objectFit) el.style.objectFit = 'cover';

    renderChildren(node.children, scope, el, ctx);
    return el;
  }

  function bindEvent(el, mpEvent, isCatch, handler, ctx) {
    var domEvent = EVMAP[mpEvent];
    if (!domEvent || !handler) return;
    /* 打个标记：渲染后的 DOM 已经看不出哪些元素绑了事件，
       排查和自动化点击都需要这个抓手 */
    el.setAttribute('data-mp-tap', handler);
    el.addEventListener(domEvent, function (e) {
      if (isCatch) e.stopPropagation();
      var ds = {};
      for (var i = 0; i < el.attributes.length; i++) {
        var at = el.attributes[i];
        if (at.name.indexOf('data-') === 0) ds[camel(at.name.slice(5))] = at.value;
      }
      var ev = {
        type: mpEvent,
        timeStamp: Date.now(),
        currentTarget: { id: el.id, dataset: ds },
        target: { id: el.id, dataset: ds },
        detail: { value: el.value, x: e.clientX, y: e.clientY },
        touches: e.touches || [],
        changedTouches: e.changedTouches || [],
        preventDefault: function () { e.preventDefault(); },
        stopPropagation: function () { e.stopPropagation(); }
      };
      if (mpEvent === 'confirm' && e.key !== 'Enter') return;
      var page = ctx.page;
      var fn = page && page[handler];
      if (typeof fn === 'function') {
        try { fn.call(page, ev); } catch (err) { console.error('[' + handler + ']', err); }
      }
    });
  }

  /* ══════════════════ ③ 页面栈 ══════════════════ */

  var PARSED = Object.create(null);   // wxml 只解析一次
  var pageStack = [];
  var rootEl = null;
  var appInst = null;

  function parseUrl(url) {
    var q = url.indexOf('?');
    var path = q < 0 ? url : url.slice(0, q);
    var query = {};
    if (q >= 0) {
      url.slice(q + 1).split('&').forEach(function (kv) {
        if (!kv) return;
        var p = kv.split('=');
        query[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || '');
      });
    }
    path = path.replace(/^\//, '').replace(/\.js$/, '');
    return { path: path, query: query };
  }

  /* 只保留当前页的样式，避免两页同名 class 打架。
     🔴 别用 Object.keys(NodeList).forEach(...) 去遍历 —— 回调第三参是 keys 数组，
     arr[ix] 拿到的是字符串 '0'，再取 .id 就炸。这里老老实实 for 循环。 */
  function injectWxss(pageId, css) {
    var stale = document.head.querySelectorAll('style[data-page]');
    for (var i = 0; i < stale.length; i++) {
      if (stale[i].getAttribute('data-page') !== pageId) stale[i].parentNode.removeChild(stale[i]);
    }
    var id = 'wxss-' + pageId.replace(/\//g, '_');
    var old = document.getElementById(id);
    if (old) old.parentNode.removeChild(old);
    var st = document.createElement('style');
    st.id = id;
    st.setAttribute('data-page', pageId);
    st.textContent = css;
    document.head.appendChild(st);
  }

  /* rpx / vw / vh 三种单位在浏览器里都会算错，必须逐一换掉：
     · rpx —— 小程序的 750 基准，1rpx = 屏宽/750
     · 100vw —— 小程序里等于屏宽（390），浏览器里等于窗口宽（1280）。
       不换的话首页 .wrap 会撑成 1280 宽，内容全跑到框外被裁掉，
       表现为「背景出来了、一个字都没有」。
     🔴 数字部分必须写 -?[\d.] —— 之前写成 -\d*\.?\d+，那个减号是必选字面量，
       于是 100vw / 24rpx 一个都匹配不上，三种单位全都原样漏了出去。 */
  function wxssToCss(css) {
    return css
      .replace(/(-?[\d.]+)rpx/g, function (_, n) { return (parseFloat(n) * RPX).toFixed(2) + 'px'; })
      .replace(/(-?[\d.]+)vw\b/g, function (_, n) { return (parseFloat(n) * LOGICAL_W / 100).toFixed(2) + 'px'; })
      .replace(/(-?[\d.]+)vh\b/g, function (_, n) { return (parseFloat(n) * LOGICAL_H / 100).toFixed(2) + 'px'; })
      /* 🔴 2026-11-24 素材接线：WXSS 里的 url('/img/x.png') 在小程序里相对包根，
         在浏览器里相对站点根 —— web 根下没有 img/，于是一条都加载不到，
         表现是「样式写了、背景不出现」，且**不会报错**，最难查。
         宿主层只改写 <image> 标签，管不到 CSS，所以必须在样式转换这一关
         统一拼上资源根。这是唯一入口，改一处两端都对。 */
      .replace(/url\(\s*(['"]?)\/img\//g, function (_, q) { return 'url(' + q + IMG_BASE + '/img/'; })
      .replace(/(^|[\s,{}])page(?=[\s,{.:#\[])/g, '$1#mp-page');
  }

  function createPage(path, query) {
    var meta = MP.pages[path];
    if (!meta) throw new Error('没有这个页面：' + path);
    /* B53：页面模块改为「第一次导航时执行」。启动只跑入口页，duel.js 连同
       nights/traps/stage 不再压在首屏前执行。conf 缺失时在这里同步兜底，
       所以直接 Router.push 一个还没跑过的页面也不会坏。 */
    if (!meta.conf && typeof MP.loadPage === 'function') {
      try { meta.conf = MP.loadPage(path) || null; } catch (e) { console.error('[page ' + path + ']', e); }
    }
    if (!meta.conf) throw new Error('页面没注册：' + path);
    if (!PARSED[path]) PARSED[path] = parse(meta.wxml);

    var inst = Object.create(meta.conf);
    inst.route = path;
    inst.__path = path;
    inst.__meta = meta;
    inst.__tree = PARSED[path];
    inst.data = JSON.parse(JSON.stringify(meta.conf.data || {}));

    inst.setData = function (obj, cb) {
      for (var k in obj) {
        if (k.indexOf('.') > 0) {
          var parts = k.split('.');
          var cur = inst.data;
          for (var i = 0; i < parts.length - 1; i++) {
            if (!cur[parts[i]]) cur[parts[i]] = {};
            cur = cur[parts[i]];
          }
          cur[parts[parts.length - 1]] = obj[k];
        } else {
          inst.data[k] = obj[k];
        }
      }
      scheduleRender(inst);
      if (typeof cb === 'function') setTimeout(cb, 0);
    };

    inst.selectComponent = function () { return null; };
    inst.createSelectorQuery = wx.createSelectorQuery;
    inst.__query = query || {};

    return inst;
  }

  function scheduleRender(inst) {
    if (inst.__pending) return;
    inst.__pending = true;
    Promise.resolve().then(function () {
      inst.__pending = false;
      if (pageStack[pageStack.length - 1] === inst) paint(inst);
    });
  }

  function paint(inst) {
    /* 先把 canvas 收起来（key 按 id） */
    var keep = {};
    var oldCanvas = rootEl.querySelectorAll('canvas[id]');
    for (var i = 0; i < oldCanvas.length; i++) keep[oldCanvas[i].id] = oldCanvas[i];

    var ctx = { page: inst, keep: keep };
    var frag = document.createDocumentFragment();
    renderChildren(inst.__tree.children, inst.data, frag, ctx);

    var box = document.getElementById('mp-page');
    if (!box) {
      box = document.createElement('div');
      box.id = 'mp-page';
      rootEl.appendChild(box);
    }
    box.textContent = '';
    box.appendChild(frag);
  }

  /* B30-2：切语言后要重画。wxml 解析结果里存的是**中文原文**，
     换了语言必须丢掉缓存重新解析，否则屏幕上还是旧的那一套。
     只重画栈顶那一页：设置页上点「语言」，看到的就是设置页本身变了。 */
  global.__MP_I18N_RELOAD__ = function () {
    for (var k in PARSED) delete PARSED[k];
    var top = pageStack[pageStack.length - 1];
    if (!top) return false;
    top.__tree = PARSED[top.__path] = parse(top.__meta.wxml);
    if (typeof top.onShow === 'function') { try { top.onShow(); } catch (e) {} }
    paint(top);
    return true;
  };

  var Router = {
    push: function (url, mode, opt) {
      var u = parseUrl(url);
      var top = pageStack[pageStack.length - 1];
      if (mode === 'push' && top && typeof top.onHide === 'function') top.onHide();
      if (mode !== 'push' && top) {
        if (typeof top.onUnload === 'function') top.onUnload();
        pageStack.pop();
      }
      var inst = createPage(u.path, u.query);
      injectWxss(u.path, wxssToCss(MP.pages[u.path].wxss));
      inst.__onLoad = function () {
        if (typeof inst.onLoad === 'function') inst.onLoad(u.query);
        paint(inst);
        if (typeof inst.onReady === 'function') inst.onReady();
        if (typeof inst.onShow === 'function') inst.onShow();
      };
      pageStack.push(inst);
      inst.__onLoad();
      if (typeof opt === 'object') setTimeout(function () { if (opt.success) opt.success(); }, 0);
    },
    back: function (delta, opt) {
      for (var i = 0; i < delta; i++) {
        var top = pageStack.pop();
        if (!top) break;
        if (typeof top.onUnload === 'function') top.onUnload();
      }
      var now = pageStack[pageStack.length - 1];
      if (now) {
        injectWxss(now.__path, wxssToCss(now.__meta.wxss));
        paint(now);
        if (typeof now.onShow === 'function') now.onShow();
      }
      if (opt && opt.success) setTimeout(opt.success, 0);
    }
  };

  function getApp() {
    if (!appInst) {
      appInst = MP.app || (MP.app = {});
      appInst.globalData = appInst.globalData || {};
      appInst.__listeners = appInst.__listeners || [];
    }
    return appInst;
  }

  /* ══════════════════ ④ 启动 ══════════════════ */

  /* 安全区（刘海 / 手势条）在 JS 里读不到，只能先用 CSS 变量把它转成数字。
     真机竖屏全屏时，顶部状态栏和底部手势条会盖住舞台的边缘 ——
     390×844 铺满整屏看着很美，顶上的「账簿小镇」正好压在刘海里。
     env() 取不到时（桌面浏览器、老 WebView）变量是 0，行为跟以前一模一样。 */
  function safeArea() {
    var cs = global.getComputedStyle(document.documentElement);
    var t = parseFloat(cs.getPropertyValue('--sat')) || 0;
    var b = parseFloat(cs.getPropertyValue('--sab')) || 0;
    return { top: t, bottom: b };
  }

  function fitToWindow() {
    var winW = global.innerWidth;
    var winH = global.innerHeight;
    var sa = safeArea();
    var availH = Math.max(120, winH - sa.top - sa.bottom);
    var wrap = document.getElementById('mp-wrap');
    /* 🔴 2026-11-25 铁律「禁止竖屏」：竖屏手机把 1280×720 舞台整体顺时针
       转 90° 铺满屏幕。旋转只改外壳 transform，画布仍按 1280×720 布局
       （offsetWidth 测量），点击走浏览器命中检测 —— 玩法零改动。
       rotate(90deg)·scale(s) 作用后，舞台矩形落在 x∈[-s·H,0], y∈[0,s·W]，
       所以视觉包围盒是 H·s 宽 × W·s 高，平移到可用区正中即可。 */
    var rot = !!global.__MP_FORCE_ROTATE__;
    var scale, left, top, tf;
    if (rot) {
      scale = Math.min(winW / STAGE_H, availH / STAGE_W);
      left = Math.round(winW / 2 + (STAGE_H * scale) / 2);
      top = Math.round(sa.top + availH / 2 - (STAGE_W * scale) / 2);
      tf = 'rotate(90deg) scale(' + scale + ')';
    } else {
      scale = Math.min(winW / STAGE_W, availH / STAGE_H);
      left = Math.round((winW - STAGE_W * scale) / 2);
      top = Math.round(sa.top + (availH - STAGE_H * scale) / 2);
      tf = 'scale(' + scale + ')';
    }
    wrap.style.width = STAGE_W + 'px';
    wrap.style.height = STAGE_H + 'px';
    wrap.style.transform = tf;
    /* top left 原点 + 显式 left/top 居中：算错一格也不会把舞台推出画面 */
    wrap.style.transformOrigin = 'top left';
    wrap.style.left = left + 'px';
    wrap.style.top = top + 'px';
    global.__MP_SCALE__ = scale;
  }

  function boot() {
    rootEl = document.getElementById('mp-root');

    var g = document.createElement('style');
    g.textContent = wxssToCss(MP.appWxss);
    g.id = 'wxss-app';
    document.head.appendChild(g);

    global.getApp = getApp;
    /* 小程序全局函数，不是 wx.* 上的 —— 漏了会报 "getCurrentPages is not defined"，
       而那个错出现在返回按钮里，看起来像「返回坏了」 */
    global.getCurrentPages = function () { return pageStack.slice(); };
    global.App = function (c) {
      MP.app = c;
      appInst = c;               // 两边保持同一个对象：页面在顶层 getApp() 时也拿到它
      c.globalData = c.globalData || {};
      c.globalData.appName = c.globalData.appName || '账簿小镇';
    };

    /* 先加载 app，再加载页面 —— 页面顶层就调 getApp()，顺序反了就 undefined */
    MP.app = MP.loadApp();
    appInst = MP.app;
    if (appInst && !appInst.globalData) appInst.globalData = {};
    /* B53：启动只执行入口页，其余页面在第一次导航时按需执行（见 createPage）。
       以前这里 forEach 把 9 个页面模块全跑一遍，duel.js → nights/traps/stage
       的执行成本全压在首屏前；1.42MB 包的执行时间就是首屏那个 longtask。 */
    var firstId = MP.pageOrder[0];
    try {
      var firstMod = MP.loadPage(firstId);
      if (MP.pages[firstId]) MP.pages[firstId].conf = firstMod || null;
    } catch (e) { console.error('[page ' + firstId + ']', e); }

    /* App 的 onLaunch */
    var app = getApp();
    if (typeof app.onLaunch === 'function') {
      try { app.onLaunch({ path: MP.pageOrder[0], query: {} }); } catch (e) { console.error('[onLaunch]', e); }
    }

    fitToWindow();
    global.addEventListener('resize', function () {
      fitToWindow();
      var top = pageStack[pageStack.length - 1];
      if (top) paint(top);
    });

    Router.push('/' + MP.pageOrder[0], 'reset', {});
    global.__MP_BOOTED__ = true;
  }

  global.__MP_HOST__ = { wx: wx, Router: Router, paint: paint, PARSED: PARSED, parse: parse, getPages: function () { return pageStack; } };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(this);
