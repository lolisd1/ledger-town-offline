/* ═══════════════════════════════════════════════════════════════════
   landscape.js — Steam / PC 真横屏重排层（2026-11-18）
   ───────────────────────────────────────────────────────────────────
   G 的话：「我不想要竖屏了。」所以不再走 wide.js 那条
   「中间竖屏 + 两侧补场景」的路 —— 那条再怎么铺，中间还是一条手机。

   这一层做的事：宽屏时（width/height ≥ 1.2）把外壳舞台从 390×844
   换成 1280×720，然后用 CSS 把同一份游戏 DOM 重排成三栏：

       左「战场·立绘」 │ 中「出牌·手牌」 │ 右「账目·数值」

   🔴 三条红线（跟 wide.js 一样，但不许再退让）：
     · 只重排位置，不改任何业务状态、规则、数值、台词。
     · canvas 还是那一个 canvas —— makeStage 按 CSS 尺寸自适应
       （设计空间本来就是 160×100 横屏），不复制、不截图、不 P 图。
     · 竖屏手机完全不启用，代码路径和以前逐字节一样。

   为什么必须在 host.js 之前加载：host.js 的 boot() 会读
   __MP_STAGE_W__ / __MP_STAGE_H__ 决定外壳尺寸；晚一步就还是 390×844。
   ═══════════════════════════════════════════════════════════════════ */
(function (global) {
  'use strict';
  var doc = global.document;

  /* 🔴🔴 2026-11-25：项目铁律「禁止出现竖屏」——任何设备、任何方向都走横屏。
     ─────────────────────────────────────────────────────────────
     事故：G 用手机竖着打开游戏，看到的还是竖屏。旧判据
     `w>=640 && w/h>=1.2` 把手机竖屏（390×844，比例 0.46）判成竖屏，
     走 390×844 竖屏舞台。G 原话「禁止出现竖屏 项目铁律」。

     现在没有「竖屏」这条路了：isWide 恒为 true，所有视口都用 1280×720
     横屏舞台。手机竖着拿时，host.js 的 fitToWindow 会把整个舞台
     旋转 90° 铺满屏幕（见那边 __MP_FORCE_ROTATE__ 分支）——玩家转过手机
     就是正常横屏。竖屏手机端那条「逐字节不变」的老约定，已被这条铁律推翻。

     `?landscape=0` 已从「强制竖屏」改成「只关旋转、仍走横屏」：它现在只
     用于排查旋转本身（让竖屏手机上先看未旋转的横屏舞台），不再产生竖屏布局。 */
  function isWide() {
    var q = '';
    try { q = (global.location.search || '').toLowerCase(); } catch (e) {}
    if (/[?&]landscape=0\b/.test(q)) return true; /* 仍横屏，只是 host 不旋转 */
    return true; /* 铁律：任何视口都横屏，没有竖屏分支 */
  }

  /* 竖屏手机要不要把舞台旋转 90°：短边朝上（高 > 宽）且没带 ?landscape=0。 */
  function wantRotate() {
    var q = '';
    try { q = (global.location.search || '').toLowerCase(); } catch (e) {}
    if (/[?&]landscape=0\b/.test(q)) return false;
    return global.innerHeight > global.innerWidth;
  }

  /* 窗口从横拉竖、从竖拉横都要跟得上。host.js 已经监听了 resize 做
     fitToWindow，这里只负责加/删 body class 和重排后的装饰栏。 */
  function apply() {
    var wide = isWide();          /* 铁律：恒 true */
    var rot = wantRotate();       /* 竖屏手机 → 旋转 90° */
    /* 早退也要把旋转状态算进去：手机从竖转横（或反过来）时必须重算，
       否则 flag 不更新、画面方向卡在旧状态。 */
    if (wide === !!global.__LANDSCAPE_ON__ && rot === !!global.__MP_FORCE_ROTATE__) return;
    global.__LANDSCAPE_ON__ = wide;
    global.__MP_FORCE_ROTATE__ = rot;
    doc.body.classList.toggle('landscape', wide);
    doc.body.classList.toggle('force-rotate', rot);
    global.__MP_STAGE_W__ = 1280;
    global.__MP_STAGE_H__ = 720;
    /* host.js 的 resize 监听器先注册，所以它已经把 wrap 摆成旧尺寸；
       这里补一次同尺寸重算，只是把 left/top 居中值刷新成新的 STAGE。 */
    global.dispatchEvent(new global.Event('resize'));
    decorate(wide);
    /* 旋转后给舞台一个明确的可见标记，方便实机走查/自检探针读取 */
    doc.body.setAttribute('data-rotate', rot ? '90' : '0');
  }

  /* 三栏的标题和边框只做视觉，不套住内容、不拦点击。
     用 pointer-events:none，牌照样能点。 */
  function decorate(on) {
    var old = doc.getElementById('ls-frame');
    if (old) old.remove();
    if (!on) return;
    var f = doc.createElement('div');
    f.id = 'ls-frame';
    f.innerHTML =
      '<div class="ls-col ls-left"><b>战 场 · 立 绘</b></div>' +
      '<div class="ls-col ls-mid"><b>出 牌 · 手 牌</b></div>' +
      '<div class="ls-col ls-right"><b>账 目 · 数 值</b></div>';
    doc.querySelector('#mp-wrap').appendChild(f);
  }

  /* B53e（2026-12-01）：547 条规则按「首屏 DOM 是否命中」切成两段。
     首屏只注入命中的 50 条（6876B）；其余 497 条（82334B）
     挂在首帧之后：第一次 DOM 变化或 1.5s 兜底时补注入，页面切过去之前样式就已就位。
     切分依据是运行时 document.querySelector 实测，不是猜选择器前缀。 */
  var CSS = [
    "body.landscape{--u:1px}",
    "body.landscape #mp-page .tItem{min-width:calc(64*var(--u))!important;min-height:calc(44*var(--u))!important;line-height:calc(44*var(--u))!important;box-sizing:border-box}",
    "html,body{overscroll-behavior:none;touch-action:manipulation}",
    "body.landscape #mp-wrap{background:var(--ink)}",
    "body.landscape #mp-page{width:100%;height:100%;position:relative;background-color:#23272B!important;background-image:linear-gradient(180deg,rgba(35,39,43,.55),rgba(35,39,43,.72)),url(../mp/img/ui-paper-512.png)!important;background-repeat:repeat!important;background-size:auto,128px 128px!important}",
    "body.landscape #mp-page .pg,body.landscape #mp-page .wrap{width:100%!important;height:100%!important;display:block!important;overflow:hidden}",
    "#ls-frame{position:absolute;inset:0;z-index:1;pointer-events:none;display:none}",
    "#ls-frame .ls-col{position:absolute;top:18px;height:684px;border:1px solid rgba(216,174,85,.22);border-radius:6px;background:rgba(23,19,15,.30)}",
    "#ls-frame .ls-col b{position:absolute;left:0;right:0;top:-1px;height:34px;line-height:34px;text-align:center;font-size: 14px;letter-spacing:3px;color:var(--gold2);border-bottom:1px solid rgba(216,174,85,.14);background:rgba(23,19,15,.92);border-radius:5px 5px 0 0}",
    "#ls-frame .ls-left{display:none}",
    "#ls-frame .ls-mid{display:none}",
    "#ls-frame .ls-right{display:none}",
    "body.landscape #mp-page .wrap{background:url(../mp/img/title-wide.jpg) center center/cover no-repeat}",
    "body.landscape #mp-page .wrap>.bg{opacity:0}",
    "body.landscape #mp-page .wrap>.top{position:absolute;right:230px;left:auto;top:150px;width:520px;height:400px;text-align:right}",
    "body.landscape #mp-page .wrap .kicker{font-size: 14px;letter-spacing:6px;text-align:right}",
    "body.landscape #mp-page .wrap .title{font-size: 44px;line-height:1.08;height:auto;text-align:right}",
    "body.landscape #mp-page .wrap .tag{font-size: 20px;width:auto;display:inline-block;margin-top:20px}",
    "body.landscape #mp-page .wrap>.foot{position:absolute;left:0;right:0;top:0;bottom:0;width:100%;height:100%;padding:0}",
    "body.landscape #mp-page .wrap .monLine{position:absolute;left:40px;right:40px;top:22px;width:auto;padding:0 0 10px;font-size: 16px}",
    "body.landscape #mp-page .wrap .monAhead{position:absolute;left:40px;right:40px;top:60px;width:auto;margin:0;font-size: 14px;text-align:left;color:var(--paper)}",
    "body.landscape #mp-page .wrap .mDay{font-size: 16px}",
    "body.landscape #mp-page .wrap .mRent{font-size: 16px}",
    "body.landscape #mp-page .wrap .sub{position:absolute;left:50%;transform:translateX(-50%);top:auto;bottom:186px;width:720px;margin:0;padding:10px 0 0;font-size: 16px;background:rgba(23,19,15,.55);border-top:1px solid rgba(216,174,85,.22);border-radius:6px 6px 0 0}",
    "body.landscape #mp-page .wrap .goalOne{position:absolute;left:50%;transform:translateX(-50%);top:auto;bottom:158px;width:720px;margin:0;padding:0 0 10px;font-size: 14px;color:var(--paper);background:rgba(23,19,15,.55);border-radius:0 0 6px 6px}",
    "body.landscape #mp-page .wrap .btn.go{position:absolute;left:50%;transform:translateX(-50%);top:auto;bottom:92px;width:360px;height:64px;font-size:24px;margin:0;background:#B8892F;border:2px solid #17130F;box-shadow:0 4px 0 #17130F,inset 0 2px 0 rgba(255,255,255,.26);color:#17130F;letter-spacing:6px}",
    "body.landscape #mp-page .wrap .tail{position:absolute;left:0;right:0;top:auto;bottom:62px;width:auto;margin:0;font-size: 14px}",
    "body.landscape #mp-page .wrap .tail2{position:absolute;left:0;right:0;top:auto;bottom:28px;width:auto;margin:0}",
    "body.landscape #mp-page .wrap .tItem{font-size: 14px}",
    "body.landscape #mp-page .wrap .tSep{font-size: 14px;margin:0 12px}",
    "body.landscape #mp-page .wrap .ver{display:none}",
    "body.landscape #mp-page *{font-size:14px!important;line-height:20px!important;letter-spacing:0!important}",
    "body.landscape #mp-page .mDay,body.landscape #mp-page .mRent,body.landscape #mp-page .cn,body.landscape #mp-page .outcT,body.landscape #mp-page .daU,body.landscape #mp-page .debtV,body.landscape #mp-page .gLiT,body.landscape #mp-page .dlgTx,body.landscape #mp-page .cur,body.landscape #mp-page .pN,body.landscape #mp-page .ic,body.landscape #mp-page .rankL,body.landscape #mp-page .sub,body.landscape #mp-page .gNext{font-size:16px!important;line-height:24px!important}",
    "body.landscape #mp-page .tag,body.landscape #mp-page .gTitle,body.landscape #mp-page .cash,body.landscape #mp-page .h1,body.landscape #mp-page .rank,body.landscape #mp-page .btn.go{font-size:20px!important;line-height:28px!important}",
    "body.landscape #mp-page .kicker{letter-spacing:.5px!important}",
    "body.landscape #mp-page .wrap .title{color:var(--gold2)!important;text-shadow:0 2px 0 rgba(23,19,15,.7)!important;font-family:\"Songti SC\",\"STSong\",\"SimSun\",serif!important}",
    "body.landscape #mp-page .wrap .sub,body.landscape #mp-page .wrap .kicker{color:var(--paper)!important;text-shadow:0 1px 0 rgba(23,19,15,.7)!important}",
    "body.landscape #mp-page .btn.go{background:linear-gradient(180deg,var(--gold2),var(--gold))!important;color:var(--ink)!important;border:1px solid var(--ink)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.35),0 4px 0 rgba(23,19,15,.55)!important;font-weight:700!important;transition:transform .16s ease,box-shadow .16s ease!important}",
    "body.landscape #mp-page .wrap>.top{right:190px!important;top:120px!important;width:400px!important;height:300px!important}",
    "body.landscape #mp-page .wrap .kicker{font-size:16px!important;letter-spacing:7px!important}",
    "body.landscape #mp-page .wrap .title{font-size:56px!important;line-height:1.05!important;letter-spacing:8px!important}",
    "body.landscape #mp-page .wrap .title>div{font-size:56px!important;line-height:1.05!important;letter-spacing:8px!important}",
    "body.landscape #mp-page .wrap .tag{font-size:20px!important;margin-top:14px!important;padding:8px 20px!important}",
    "body.landscape #mp-page .wrap .sub{bottom:172px!important;width:660px!important}",
    "body.landscape #mp-page .wrap .goalOne{bottom:148px!important;width:660px!important}",
    "body.landscape #mp-page .wrap .btn.go{bottom:84px!important;width:400px!important;height:66px!important;font-size:28px!important}",
    "#ls-set{position:fixed;left:18px;bottom:14px;z-index:8000;min-width:44px;min-height:44px;display:none;align-items:center;justify-content:center;padding:0 12px;box-sizing:border-box;font:14px/1 \"PingFang SC\",\"Microsoft YaHei\",sans-serif;letter-spacing:2px;color:#D8AE55;background:rgba(23,19,15,.72);border:1px solid rgba(216,174,85,.55);cursor:pointer;-webkit-user-select:none;user-select:none}",
    "body.landscape #ls-set{display:flex}",
    "#ls-endless{position:fixed;left:18px;bottom:66px;z-index:8000;min-width:44px;min-height:44px;display:none;align-items:center;justify-content:center;padding:0 12px;box-sizing:border-box;font:14px/1 \"PingFang SC\",\"Microsoft YaHei\",sans-serif;letter-spacing:2px;color:#D8AE55;background:rgba(23,19,15,.72);border:1px solid rgba(216,174,85,.55);cursor:pointer;-webkit-user-select:none;user-select:none}",
    "body.landscape.ls-in-home #ls-endless{display:flex}",
  ].join('\n');

  var CSS_LAZY = [
    "body.landscape #mp-page .qbtn{width:calc(44*var(--u))!important;height:calc(44*var(--u))!important;line-height:calc(38*var(--u))!important;font-size:calc(14*var(--u))!important}",
    "body.landscape #mp-page .goalV,body.landscape #mp-page .fgTag{font-size:calc(14*var(--u))!important}",
    "body.landscape #mp-page .back{min-height:calc(44*var(--u))!important;line-height:calc(44*var(--u))!important;font-size:calc(14*var(--u))!important;padding-left:calc(12*var(--u))}",
    "body.landscape #mp-page .d{font-size:calc(14*var(--u))!important}",
    "body.force-rotate{background:#08060c!important}",
    "body.force-rotate #mp-root{background:#08060c;overflow:hidden}",
    "body.landscape #mp-page .pg,body.landscape #mp-page .ovl{background-color:transparent!important}",
    "body.landscape:has(#mp-page .pg[class*=\" n\"]) #ls-frame{display:block}",
    "body.landscape #mp-page .pg>.bg,body.landscape #mp-page .pg>.bgtint,body.landscape #mp-page .pg>.bglight{position:absolute;left:0;top:0;width:100%;height:100%}",
    "body.landscape #mp-page .pg>.bgtint{background:linear-gradient(180deg,rgba(23,19,15,0.66) 0%,rgba(23,19,15,0.18) 18%,rgba(23,19,15,0.22) 40%,rgba(23,19,15,0.30) 58%,rgba(23,19,15,0.78) 76%,rgba(23,19,15,0.88) 100%)!important}",
    "body.landscape #mp-page .pg>.flash{position:absolute;left:0;top:0;width:100%;height:100%}",
    "body.landscape #mp-page .pg>.stageWrap{position:absolute;z-index:2;left:0;top:0;width:100%;height:100%;margin:0;flex:none}",
    "body.landscape #mp-page .pg>.intent{position:absolute;z-index:8;left:14px;top:74px;width:290px;height:auto;max-height:186px;margin:0;background:#E0CBA4 !important;border:1px solid rgba(23,19,15,.45);border-radius:0;padding:9px 12px;color:var(--ink);box-shadow:inset 4px 0 0 var(--red),0 3px 0 rgba(23,19,15,.45)}",
    "body.landscape #mp-page .pg>.badgeRow{position:absolute;z-index:8;right:14px;top:74px;width:auto;max-width:280px;justify-content:flex-end;height:auto;flex-wrap:wrap;gap:4px;margin:0}",
    "body.landscape #mp-page .pg>.badgeRow .bg1{width:auto;min-width:74px;flex:1 1 auto;padding:0 6px}",
    "body.landscape #mp-page .pg>.hud{position:absolute;z-index:11;left:0;top:0;width:100%;height:66px;margin:0;padding:0 12px;box-sizing:border-box;display:flex;flex-direction:row;align-items:center;gap:12px;background:#E0CBA4;border:0;border-bottom:2px solid rgba(23,19,15,.50);box-shadow:none;color:var(--ink)}",
    "body.landscape #mp-page .pg>.hud .nm{color:var(--line)}",
    "body.landscape #mp-page .pg>.hud .cash{color:var(--ink)}",
    "body.landscape #mp-page .pg>.hud .enNum{color:var(--line)}",
    "body.landscape #mp-page .pg>.hud .foeNm{color:var(--ink)}",
    "body.landscape #mp-page .pg>.hud .foeNum{color:var(--ink)}",
    "body.landscape #mp-page .pg>.hud .goalK{color:var(--line)}",
    "body.landscape #mp-page .pg>.hud .goalV{color:var(--ink)}",
    "body.landscape #mp-page .pg>.hud .fgTag{color:var(--red)}",
    "body.landscape #mp-page .pg>.hud .debtK{color:var(--line)}",
    "body.landscape #mp-page .pg>.hud .debtV,body.landscape #mp-page .pg>.hud .debtU{color:var(--red)}",
    "body.landscape #mp-page .pg>.hud .debtSeal{background:var(--red);color:var(--paper)}",
    "body.landscape #mp-page .pg>.hud .hudTop{display:flex;flex-direction:row;align-items:center;gap:12px;width:auto;height:66px;flex:0 0 auto}",
    "body.landscape #mp-page .pg>.hud .me{display:flex;align-items:center;gap:8px}",
    "body.landscape #mp-page .pg>.hud .enBox{width:auto;font-size: 14px;line-height:1.4}",
    "body.landscape #mp-page .pg>.hud .enNum{font-size: 14px;letter-spacing:.02em}",
    "body.landscape #mp-page .pg>.hud .barL{flex:0 0 190px;width:190px;margin:0}",
    "body.landscape #mp-page .pg>.hud .foeRow{flex:1 1 auto;min-width:180px;display:flex;align-items:center;gap:10px;margin:0}",
    "body.landscape #mp-page .pg>.hud .foeRow .barBg{flex:1 1 auto}",
    "body.landscape #mp-page .pg>.hud .goalRow{flex:0 1 auto;min-width:0;margin:0;text-align:right;line-height:1.35;flex-wrap:wrap;justify-content:flex-end}",
    "body.landscape #mp-page .pg>.hud .goalV{max-width:300px;white-space:normal}",
    "body.landscape #mp-page .pg>.hud .debtRow{flex:0 0 auto;margin:0}",
    "body.landscape #mp-page .pg>.hud .nm{font-size:14px;letter-spacing:0}",
    "body.landscape #mp-page .pg>.hud .foeNm{font-size:14px;letter-spacing:1px}",
    "body.landscape #mp-page .pg>.hud .foeNum{font-size:14px}",
    "body.landscape #mp-page .pg>.hud .goalK{font-size:14px;letter-spacing:1px}",
    "body.landscape #mp-page .pg>.hud .debtK{font-size:14px;letter-spacing:0}",
    "body.landscape #mp-page .pg>.hud .debtU{font-size:14px}",
    "body.landscape #mp-page .pg>.intent .il1{font-size:14px;line-height:1.4}",
    "body.landscape #mp-page .pg>.intent .hurt{font-size:14px;line-height:1.4}",
    "body.landscape #mp-page .pg>.intent .ask{font-size:14px;line-height:1.4}",
    "body.landscape #mp-page .pg>.intent .il1,body.landscape #mp-page .pg>.intent .il2{color:var(--ink)}",
    "body.landscape #mp-page .pg>.intent .hurt{color:var(--red)}",
    "body.landscape #mp-page .pg>.intent .ask{color:var(--ink);border-bottom:1px dashed rgba(23,19,15,.45)}",
    "body.landscape #mp-page .pg>.intent .il2{flex-wrap:wrap;gap:2px 6px}",
    "body.landscape #mp-page .pg>.intent .askTip{flex:1 1 88px;min-width:0;margin-left:0;font-size:14px;line-height:1.35;color:var(--line)}",
    "body.landscape #mp-page .pg>.badgeRow .bg1{background:#E0CBA4;border:1px solid rgba(23,19,15,.45);border-radius:0;color:var(--ink);font-weight:700;box-sizing:border-box}",
    "body.landscape #mp-page .pg>.badgeRow .bg1.on{color:var(--red);background:transparent}",
    "body.landscape #mp-page .pg>.badgeRow .bg1{font-size:14px;line-height:1.35;height:auto;padding:3px 4px;white-space:normal}",
    "body.landscape #mp-page .pg>.logbar{position:absolute;z-index:8;right:14px;top:142px;width:250px;height:274px;justify-content:flex-start;gap:6px;padding:8px 10px;background:rgba(23,19,15,.42);border:1px solid rgba(216,174,85,.12);border-radius:6px;overflow:hidden}",
    "body.landscape #mp-page .pg>.logbar .lg{font-size: 14px;line-height:1.45;margin:0}",
    "body.landscape #mp-page .pg>.handwrap{position:absolute;z-index:9;left:50%;transform:translateX(-50%);top:548px;width:540px;height:166px;display:flex;align-items:flex-end;justify-content:center;gap:8px;padding:2px 8px 2px;background:linear-gradient(180deg,rgba(23,19,15,0) 0%,rgba(23,19,15,.14) 62%,rgba(23,19,15,.30) 100%);border:0;border-radius:0}",
    "body.landscape #mp-page .pg>.handwrap .slot{position:relative;left:auto;bottom:auto;flex:0 0 94px;width:94px;height:160px;margin:0;transform:none!important;transition:opacity .2s linear}",
    "body.landscape #mp-page .pg>.handwrap .slot .card{width:94px;height:160px;border-width:2px;box-shadow:none;padding:2px 3px 3px;display:flex;flex-direction:column;align-items:center;box-sizing:border-box}",
    "body.landscape #mp-page .pg>.handwrap .slotDown .card{transform:translateY(-10px) scale(1.04);box-shadow:none}",
    "body.landscape #mp-page .pg>.handwrap .card .typeBar{width:4px}",
    "body.landscape #mp-page .pg>.handwrap .card .artBox{width:66px;height:66px;flex:none;border-bottom:1px solid var(--line);background:var(--paper2)}",
    "body.landscape #mp-page .pg>.handwrap .card .cardArt{width:66px;height:66px;display:block}",
    "body.landscape #mp-page .pg>.handwrap .card .artSeal{width:26px;height:26px;border:2px solid var(--red);color:var(--red);font-size:16px;font-weight:700;line-height:24px;text-align:center;transform:rotate(-8deg)}",
    "body.landscape #mp-page .pg>.handwrap .card .cost{font-size:14px;width:18px;height:18px;line-height:18px;left:3px;top:3px}",
    "body.landscape #mp-page .pg>.handwrap .card .seal{width:18px;height:18px;line-height:16px;font-size:14px;right:3px;top:3px;border-width:1px}",
    "body.landscape #mp-page .pg>.handwrap .card .cn{position:static;left:auto;right:auto;top:auto;font-size:16px;font-weight:700;line-height:1.25;margin:2px 0 0;height:auto;max-height:20px;overflow:hidden;text-align:center}",
    "body.landscape #mp-page .pg>.handwrap .card .ct{position:static;left:auto;right:auto;top:auto;font-size:14px;line-height:1.25;margin:1px 0 0;height:auto;max-height:53px;overflow:hidden;text-align:left;color:var(--ink3);display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3}",
    "body.landscape #mp-page .pg>.handwrap .card .pv{position:absolute;right:4px;top:54px;bottom:auto;height:17px;padding:0 3px;font-size:14px;line-height:16px;font-weight:700;color:var(--paper);background:rgba(166,56,43,.92);border:1px solid var(--ink)}",
    "body.landscape #mp-page .pg>.handwrap .card .tagm{font-size:14px;bottom:2px;left:3px;right:auto;padding:0 2px}",
    "body.landscape #mp-page .pg>.handwrap .slot .cdt{display:none}",
    "body.landscape #mp-page .pg>.handwrap .slot:hover .cdt{display:block;position:absolute;left:50%;bottom:calc(100% + 8px);transform:translateX(-50%);width:300px;padding:10px 12px 9px;background:var(--paper);border:2px solid var(--ink);box-shadow:none;pointer-events:none;z-index:80;text-align:left}",
    "body.landscape #mp-page .pg>.handwrap .slot .cdt .cdtH{display:flex;align-items:baseline;justify-content:space-between}",
    "body.landscape #mp-page .pg>.handwrap .slot .cdt .cdtN{font-size:16px;font-weight:700;line-height:1.3;color:var(--ink)}",
    "body.landscape #mp-page .pg>.handwrap .slot .cdt .cdtC{flex:none;margin-left:8px;font-size:14px;line-height:1.3;font-weight:700;color:var(--red)}",
    "body.landscape #mp-page .pg>.handwrap .slot .cdt .cdtT{margin-top:5px;font-size:14px;line-height:1.55;color:var(--ink)}",
    "body.landscape #mp-page .pg>.handwrap .slot .cdt .cdtL{margin-top:5px;font-size:14px;line-height:1.4;color:var(--muted);letter-spacing:.02em}",
    "body.landscape #mp-page .pg>.bottom{position:absolute;z-index:10;left:auto;right:20px;top:576px;width:270px;height:112px;padding:0 10px;margin:0;display:flex;flex-direction:column;justify-content:center}",
    "body.landscape #mp-page .pg>.bottom .brow{margin-top:0;height:60px;gap:8px}",
    "body.landscape #mp-page .pg>.bottom .hint{display:none}",
    "body.landscape #mp-page .pg>.bottom .endBtn{width:150px;height:52px;line-height:52px;font-size: 14px;letter-spacing:1px}",
    "body.landscape #mp-page .ovl{width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;justify-content:safe center;overflow-y:auto;padding:12px 24px;box-sizing:border-box}",
    "body.landscape #mp-page .ovl>*{width:100%;max-width:620px;max-height:none;overflow:visible;flex:none;margin:0 auto}",
    "body.landscape #mp-page .ovl:not(:has(.betCard)):not(:has(.ledger))>*{zoom:1.45}",
    "body.landscape #mp-page .ovl:has(.betCard){flex-direction:column;justify-content:center;align-items:center}",
    "body.landscape #mp-page .ovl:has(.betCard)>*{max-width:none;width:560px;margin:0}",
    "body.landscape #mp-page .ovl:has(.betCard)>.oT{text-align:center;margin-bottom:26px}",
    "body.landscape #mp-page .ovl:has(.betCard) .oTi{font-size: 32px;margin-top:10px}",
    "body.landscape #mp-page .ovl:has(.betCard) .oTs{font-size: 16px;margin-top:10px;color:var(--muted2)}",
    "body.landscape #mp-page .ovl:has(.betCard) .kicker{font-size: 16px}",
    "body.landscape #mp-page .ovl:has(.betCard)>.betCard{width:560px;padding:26px 30px;box-shadow: none}",
    "body.landscape #mp-page .ovl:has(.betCard) .betWho{font-size: 16px}",
    "body.landscape #mp-page .ovl:has(.betCard) .betPre{font-size: 20px}",
    "body.landscape #mp-page .ovl:has(.betCard) .betQ{font-size: 24px}",
    "body.landscape #mp-page .ovl:has(.betCard) .betV{font-size: 20px}",
    "body.landscape #mp-page .ovl:has(.betCard)>.betFoot{font-size: 16px;margin-top:22px;color:var(--muted2)}",
    "body.landscape #mp-page .ovl:has(.ledger){display:grid;grid-template-columns:minmax(0,1fr) 18px minmax(0,1fr);grid-template-rows:auto auto;column-gap:0;row-gap:10px;align-items:stretch;align-content:center;justify-content:center;padding:12px 22px;height:100%;box-sizing:border-box;overflow:hidden}",
    "body.landscape #mp-page .ovl:has(.ledger)>.rs-col{min-width:0;min-height:0;overflow:hidden;display:flex;flex-direction:column;justify-content:flex-start;gap:14px;background:#17130F;border:1px solid rgba(184,137,47,.28);box-sizing:border-box;padding:7px 10px}",
    "body.landscape #mp-page .ovl:has(.ledger)>.rs-left{grid-column:1;grid-row:1;box-shadow:inset -14px 0 18px -12px rgba(0,0,0,.62)}",
    "body.landscape #mp-page .ovl:has(.ledger)>.rs-mid{grid-column:3;grid-row:1;box-shadow:inset 14px 0 18px -12px rgba(0,0,0,.62)}",
    "body.landscape #mp-page .ovl:has(.ledger)>.rs-col>*{max-width:none !important;max-height:none;width:100%;margin:0;overflow:visible;flex:none;box-sizing:border-box}",
    "body.landscape #mp-page .ovl:has(.ledger)>.rs-spine{grid-column:2;grid-row:1;display:block;width:100%;height:100%;background:linear-gradient(90deg,#17130f 0%,#3A3F44 28%,#5A6065 50%,#3A3F44 72%,#17130f 100%);border-left:1px solid #17130F;border-right:1px solid #17130F;box-shadow:0 1px 0 rgba(23,19,15,.6)}",
    "body.landscape #mp-page .ovl:has(.ledger)>.rs-left>.banner{height:96px;overflow:hidden;object-fit:contain;text-align:center;font-size:16px}",
    "body.landscape #mp-page .ovl:has(.ledger)>.rs-left>.outc{height:auto;padding:7px 10px;overflow:hidden}",
    "body.landscape #mp-page .ovl:has(.ledger)>.rs-left>.rankRow{height:auto;padding:4px 10px}",
    "body.landscape #mp-page .ovl:has(.ledger)>.rs-left>.goalBox{height:auto;padding:7px 10px 7px 12px;font-size:14px;line-height:1.45}",
    "body.landscape #mp-page .ovl:has(.ledger)>.rs-mid>.ledger{display:grid;grid-template-columns:1fr 1fr;gap:4px 20px;align-content:start;padding:8px 14px}",
    "body.landscape #mp-page .ovl:has(.ledger)>.rs-mid>.ledger>.ln{width:auto;white-space:nowrap;height:auto;line-height:1.7}",
    "body.landscape #mp-page .ovl:has(.ledger)>.rs-mid>.debtAfter{height:auto;padding:8px 14px}",
    "body.landscape #mp-page .ovl:has(.ledger)>.rs-mid>.crPaid{height:auto;padding:6px 12px}",
    "body.landscape #mp-page .ovl:has(.ledger)>.rs-mid>.needle{height:auto;padding:8px 12px;text-align:left}",
    "body.landscape #mp-page .ovl:has(.ledger)>.rs-right{grid-column:1 / -1;grid-row:2;width:100%;max-width:none;display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,.9fr) 286px;grid-template-rows:auto auto auto;column-gap:12px;row-gap:4px;align-items:start;min-height:0;padding:9px 12px;background:#17130F;border:1px solid rgba(184,137,47,.38);box-shadow:inset 0 2px 0 rgba(184,137,47,.22),0 3px 0 rgba(23,19,15,.5)}",
    "body.landscape #mp-page .ovl:has(.ledger)>.rs-right>*{max-width:none !important;max-height:none;width:100%;margin:0;overflow:visible;box-sizing:border-box}",
    "body.landscape #mp-page .ovl:has(.ledger)>.rs-right>.kcard{grid-column:1;grid-row:1 / span 3;height:100%;padding:8px 12px}",
    "body.landscape #mp-page .ovl:has(.ledger)>.rs-right>.myline{grid-column:2;grid-row:1;height:auto;text-align:left;line-height:1.5;padding:4px 9px}",
    "body.landscape #mp-page .ovl:has(.ledger)>.rs-right>.learnTip{grid-column:2;grid-row:2;height:auto;text-align:left;line-height:1.4;padding:5px 9px}",
    "body.landscape #mp-page .ovl:has(.ledger)>.rs-right>.achNew{grid-column:2;grid-row:3;height:auto;text-align:left;line-height:1.4;padding:3px 9px}",
    "body.landscape #mp-page .ovl:has(.ledger)>.rs-right>.acts{grid-column:3;grid-row:1 / span 3;height:auto;display:flex;flex-direction:column;gap:5px;padding:0}",
    "body.landscape #mp-page .ovl:has(.ledger)>.rs-right>.acts>.btn{width:100%;height:36px;line-height:36px;margin:0;font-size:16px}",
    "body.landscape #mp-page .ovl:has(.ledger)>.rs-right>.acts>.actShare{height:26px;margin:0}",
    "body.landscape #mp-page .ovl:has(.ledger)>.rs-right>.acts>.actRow{display:flex;gap:5px;margin:0}",
    "body.landscape #mp-page .ovl:has(.ledger)>.rs-right>.acts>.actRow>.act{height:30px;line-height:30px;flex:1;margin:0;font-size:14px}",
    "body.landscape #mp-page .guide .gCard,body.landscape #mp-page .guide .gCard.g1,body.landscape #mp-page .guide .gCard.g2,body.landscape #mp-page .guide .gCard.g3{position:absolute;left:50%;top:150px;transform:translateX(-50%);width:620px;max-width:calc(100% - 80px);margin:0;box-sizing:border-box;padding:20px 24px 18px;border-width:2px;box-shadow: none}",
    "body.landscape #mp-page .guide .gHead{margin-bottom:12px;align-items:center}",
    "body.landscape #mp-page .guide .gStep{margin-right:10px;padding:3px 8px;font-size:14px;line-height:1.4}",
    "body.landscape #mp-page .guide .gTitle{font-size: 20px;line-height:1.4}",
    "body.landscape #mp-page .guide .gTx{font-size: 16px;line-height:1.6}",
    "body.landscape #mp-page .guide .gBtns{margin-top:18px;gap:10px}",
    "body.landscape #mp-page .guide .gSkip{flex:0 0 110px;width:110px;height:46px;line-height:42px;font-size: 14px}",
    "body.landscape #mp-page .guide .gNext{flex:1 1 auto;height:46px;line-height:42px;font-size: 16px}",
    "body.landscape #mp-page .pg .coach{position:absolute;left:320px;right:auto;top:82px;bottom:auto;transform:none;width:640px;max-width:calc(100% - 640px);box-sizing:border-box;padding:11px 15px;background:#E0CBA4 !important;background-image:none !important;opacity:1 !important;filter:none !important;border:1px solid rgba(23,19,15,.45);border-radius:0;color:var(--ink);z-index:20;box-shadow:inset 4px 0 0 var(--blue),0 3px 0 rgba(23,19,15,.45);animation:none !important}",
    "body.landscape #mp-page .pg .coachWho{font-size:14px;letter-spacing:2px;margin-bottom:3px;color:var(--line)}",
    "body.landscape #mp-page .pg .coachTx{font-size: 14px;line-height:1.45;color:var(--ink)}",
    "body.landscape #mp-page .pg .tip{position:absolute;left:320px;right:auto;top:82px;width:640px;max-width:calc(100% - 640px);box-sizing:border-box;padding:11px 15px;border:1px solid rgba(23,19,15,.45);border-radius:0;background:#E0CBA4 !important;color:var(--ink);box-shadow:inset 4px 0 0 var(--gold2),0 3px 0 rgba(23,19,15,.40)}",
    "body.landscape #mp-page .pg .tipWho{font-size:14px;letter-spacing:2px;margin-bottom:4px;color:var(--line)}",
    "body.landscape #mp-page .pg .tipTx{font-size: 14px;line-height:1.5;color:var(--ink)}",
    "body.landscape #mp-page .pg:has(.coach)>.bottom .hint{visibility:hidden}",
    "body.landscape #mp-page .wrap::before{content:\"\";position:absolute;left:0;right:0;top:0;height:132px;z-index:1;pointer-events:none;background:linear-gradient(180deg,rgba(23,19,15,.92) 0%,rgba(23,19,15,.72) 62%,rgba(23,19,15,0) 100%)}",
    "body.landscape #mp-page .wrap::after{content:\"\";position:absolute;left:0;right:0;bottom:0;height:250px;z-index:1;pointer-events:none;background:linear-gradient(0deg,rgba(23,19,15,.94) 0%,rgba(23,19,15,.78) 58%,rgba(23,19,15,0) 100%)}",
    "body.landscape #mp-page .wrap .lendLine{position:absolute;left:40px;right:auto;top:auto;bottom:224px;width:auto;max-width:560px;margin:0;font-size: 14px}",
    "body.landscape #mp-page .pg>.hero{position:absolute;left:0;top:0;width:1280px;height:180px}",
    "body.landscape #mp-page .pg>.body{position:absolute;left:20px;top:190px;width:820px;height:430px;columns:2;column-gap:28px;overflow:auto}",
    "body.landscape #mp-page .pg>.body .p,body.landscape #mp-page .pg>.body .h1{break-inside:avoid}",
    "body.landscape #mp-page .pg>.who{position:absolute;left:20px;top:620px;width:820px;height:80px}",
    "body.landscape #mp-page .pg>.worldBox{position:absolute;left:860px;top:190px;width:400px;height:430px;overflow:auto}",
    "body.landscape #mp-page .pg>.foot{position:absolute;left:860px;top:630px;width:400px;height:70px}",
    "body.landscape #mp-page .pg>.btnRow{width:100%;margin-top:0}",
    "body.landscape #mp-page .pg>.hd{position:absolute;left:0;top:0;width:1280px;height:90px}",
    "body.landscape #mp-page .pg>.list{position:absolute;left:20px;top:100px;width:1240px;height:600px;overflow-x:hidden;overflow-y:auto;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px 14px;align-content:start;box-sizing:border-box}",
    "body.landscape #mp-page .pg>.list>.t{break-inside:avoid;display:flex;align-items:flex-start;width:100%;margin-bottom:0;padding:6px 10px;box-sizing:border-box}",
    "body.landscape #mp-page .pg>.list>.t .ic{width:30px;height:30px;flex:none;margin-right:10px}",
    "body.landscape #mp-page .pg>.list>.t .tx{flex:1;min-width:0}",
    "body.landscape #mp-page .pg>.list>.t .d{line-height:1.3}",
    "body.landscape #mp-page .pg.arch>.hd{position:absolute;left:0;top:0;width:1280px;height:210px;box-sizing:border-box}",
    "body.landscape #mp-page .pg.arch>.list{position:absolute;left:20px;top:218px;width:1240px;height:490px;overflow-x:hidden;overflow-y:auto;grid-template-columns:minmax(0,1fr);gap:12px 0}",
    "body.landscape #mp-page .pg>.scene{position:absolute;left:0;top:0;width:600px;height:720px;border-right:1px solid rgba(90,96,101,.4)}",
    "body.landscape #mp-page .pg>.sceneVeil{position:absolute;left:0;top:0;width:600px;height:720px}",
    "body.landscape #mp-page .pg>.top{position:absolute;left:620px;top:20px;width:640px;height:50px}",
    "body.landscape #mp-page .pg>.slots{position:absolute;left:620px;top:74px;width:640px;height:30px}",
    "body.landscape #mp-page .pg>.momoBar{position:absolute;left:620px;top:110px;width:640px;height:48px}",
    "body.landscape #mp-page .pg>.acts{position:absolute;left:620px;top:170px;width:640px;height:420px;display:grid;grid-template-columns:1fr 1fr;grid-auto-rows:118px;gap:12px;box-sizing:border-box}",
    "body.landscape #mp-page .pg>.acts .act{float:none;width:auto;height:118px;margin:0;box-sizing:border-box}",
    "body.landscape #mp-page .pg>.endBtn{position:absolute;left:620px;top:610px;width:640px;height:70px;line-height:70px;display:flex;align-items:center;justify-content:center;font-size:20px;letter-spacing:6px}",
    "body.landscape #mp-page .pg>.top .purseK{font-size:14px;letter-spacing:0}",
    "body.landscape #mp-page .pg>.slots .slotTx{font-size:14px}",
    "body.landscape #mp-page .pg>.momoBar .momoK{font-size:14px;letter-spacing:1px}",
    "body.landscape #mp-page .pg>.momoBar .momoAct{font-size:14px;line-height:1.4}",
    "body.landscape #mp-page .pg>.acts .act .at{font-size:14px;line-height:1.4}",
    "body.landscape #mp-page .pg>.acts .act .ai{position:absolute;right:12px;top:10px;width:48px;height:48px;opacity:.92;pointer-events:none}",
    "body.landscape #mp-page .dlgBox{border:2px solid rgba(23,19,15,.55) !important;border-image:none !important;background:#E0CBA4 !important;background-image:url(../mp/img/ui-paper-512.png) !important;background-size:128px 128px;background-repeat:repeat;box-shadow:0 3px 0 rgba(23,19,15,.30) !important;padding:10px 16px}",
    "body.landscape #mp-page .pg .coach{width:640px;padding:8px 12px;border:2px solid rgba(23,19,15,.55) !important;border-image:none !important;background:#E0CBA4 !important;background-image:url(../mp/img/ui-paper-512.png) !important;background-size:128px 128px;background-repeat:repeat;box-shadow:inset 3px 0 0 var(--blue),0 3px 0 rgba(23,19,15,.30) !important;color:var(--ink)}",
    "body.landscape #mp-page .guide .gCard,body.landscape #mp-page .dlgBox,body.landscape #mp-page .ovl:has(.betCard)>.betCard{background-color:#E0CBA4!important;background-image:linear-gradient(180deg,rgba(224,203,164,.76),rgba(224,203,164,.66)),url(../mp/img/ui-dlgbox.png)!important;background-repeat:no-repeat,no-repeat!important;background-position:center,center -48px!important;background-size:100% 100%,100% 512px!important;border:2px solid rgba(23,19,15,.55)!important;border-image:none!important;box-shadow:inset 0 0 0 3px rgba(216,174,85,.22),0 3px 0 rgba(23,19,15,.30)!important;color:var(--ink)!important}",
    "body.landscape #mp-page .pg .coach{background-color:#E0CBA4!important;background-image:linear-gradient(180deg,rgba(224,203,164,.76),rgba(224,203,164,.66)),url(../mp/img/ui-dlgbox.png)!important;background-repeat:no-repeat,no-repeat!important;background-position:center,center -48px!important;background-size:100% 100%,100% 512px!important;border:2px solid rgba(23,19,15,.55)!important;border-image:none!important;box-shadow:inset 3px 0 0 var(--blue),0 3px 0 rgba(23,19,15,.30)!important;color:var(--ink)!important}",
    "body.landscape #mp-page .pg .tip{padding:6px 10px;border:16px solid transparent;border-image:url(../mp/img/ui-frame-panel-128.png) 16 / 16px stretch;background:#E0CBA4 !important;box-shadow:0 4px 0 rgba(23,19,15,.40) !important}",
    "body.landscape #mp-page .pg>.intent{padding:4px 8px;border:16px solid transparent;border-image:url(../mp/img/ui-frame-panel-128.png) 16 / 16px stretch;background:#E0CBA4 !important;box-shadow:0 4px 0 rgba(23,19,15,.40) !important}",
    "body.landscape #mp-page .ovl:has(.ledger) .ledger{border:16px solid transparent;border-image:url(../mp/img/ui-frame-panel-128.png) 16 / 16px stretch;background:#E0CBA4 !important;background-image:url(../mp/img/ui-paper-512.png) !important;background-size:128px 128px;background-repeat:repeat;box-shadow:0 4px 0 rgba(23,19,15,.42) !important;padding:8px 16px}",
    "body.landscape #mp-page .ovl:has(.ledger) .outc{border:16px solid transparent;border-image:url(../mp/img/ui-frame-panel-128.png) 16 / 16px stretch;background:#E0CBA4 !important;background-image:url(../mp/img/ui-paper-512.png) !important;background-size:128px 128px;background-repeat:repeat;box-shadow:0 4px 0 rgba(23,19,15,.42) !important;padding:6px 12px}",
    "body.landscape #mp-page .ovl:has(.ledger) .goalBox{border:16px solid transparent;border-image:url(../mp/img/ui-frame-panel-128.png) 16 / 16px stretch;background:#E0CBA4 !important;background-image:url(../mp/img/ui-paper-512.png) !important;background-size:128px 128px;background-repeat:repeat;padding:6px 12px 6px 14px}",
    "body.landscape #mp-page .ovl:has(.ledger) .debtAfter{border:16px solid transparent;border-image:url(../mp/img/ui-frame-panel-128.png) 16 / 16px stretch;background:#E0CBA4 !important;background-image:url(../mp/img/ui-paper-512.png) !important;background-size:128px 128px;background-repeat:repeat;box-shadow:0 4px 0 rgba(23,19,15,.42) !important;padding:6px 14px}",
    "body.landscape #mp-page .ovl:has(.ledger) .kcard{border:16px solid transparent;border-image:url(../mp/img/ui-frame-panel-128.png) 16 / 16px stretch;background:#E0CBA4 !important;background-image:url(../mp/img/ui-paper-512.png) !important;background-size:128px 128px;background-repeat:repeat;box-shadow:0 4px 0 rgba(23,19,15,.42) !important;padding:8px 14px}",
    "body.landscape #mp-page .ovl:has(.betCard)>.betCard{border:16px solid transparent;border-image:url(../mp/img/ui-frame-panel-128.png) 16 / 16px stretch;background:#E0CBA4 !important;background-image:url(../mp/img/ui-paper-512.png) !important;background-size:128px 128px;background-repeat:repeat;box-shadow:0 4px 0 rgba(23,19,15,.42) !important;padding:12px 18px}",
    "body.landscape #mp-page .ovl:has(.betCard) .betOpt{border-image:none;border:2px solid var(--ink);border-radius:0;background:#F2E6CA !important;background-image:none !important;box-shadow:inset 0 2px 0 #F2E6CA,inset 0 -2px 0 rgba(23,19,15,.12),0 4px 0 var(--ink) !important;color:var(--ink)}",
    "body.landscape #mp-page .ovl:has(.betCard) .betOpt .betDot{border:2px solid var(--ink) !important;background:var(--paper2) !important}",
    "body.landscape #mp-page .ovl:has(.betCard) .betOpt.on{background:#B8892F !important;box-shadow:inset 0 2px 0 rgba(255,255,255,.35),0 4px 0 var(--ink) !important}",
    "body.landscape #mp-page .ovl:has(.betCard) .betOpt.on .betDot{background:var(--ink) !important;border-color:var(--ink) !important}",
    "body.landscape #mp-page .pg>.handwrap .deckPeek{width:34px;height:54px;margin-left:8px;border-width:2px;box-shadow:2px 2px 0 rgba(23,19,15,.45)}",
    "body.landscape #mp-page .ovl:has(.ledger){background:linear-gradient(180deg,rgba(23,19,15,.62),rgba(23,19,15,.28) 46%,rgba(23,19,15,.62)),url(../mp/img/bg-ledger-room-wide.jpg) center/cover no-repeat}",
    "body.landscape #mp-page .ovl:has(.ledger)>.rs-col{background:rgba(236,222,190,.74);background-image:url(../mp/img/ui-paper-512.png);background-size:128px 128px;background-repeat:repeat;border:1px solid rgba(184,137,47,.62);padding:9px 12px;box-shadow:inset 0 0 0 1px rgba(184,137,47,.20),0 4px 0 rgba(23,19,15,.55)}",
    "body.landscape #mp-page .ovl:has(.ledger)>.rs-col{color:#17130F}",
    "body.landscape #mp-page .ovl:has(.ledger) .rankL,body.landscape #mp-page .ovl:has(.ledger) .ndTx,body.landscape #mp-page .ovl:has(.ledger) .ndIt,body.landscape #mp-page .ovl:has(.ledger) .myline{color:#17130F}",
    "body.landscape #mp-page .ovl:has(.ledger) .ndIt.on{color:#4F7365}",
    "body.landscape #mp-page .ovl:has(.ledger) .outc:not(.bad) .outcK,body.landscape #mp-page .ovl:has(.ledger) .outc:not(.bad) .outcT{color:#17130F}",
    "body.landscape #mp-page .ovl:has(.ledger)>.rs-col{position:relative}",
    "body.landscape #mp-page .ovl:has(.ledger)>.rs-col{padding-top:10px}",
    "body.landscape #mp-page .ovl:has(.ledger)>.rs-col{background-image:repeating-linear-gradient(90deg,transparent 0,transparent 41px,rgba(120,90,50,.10) 41px,rgba(120,90,50,.10) 42px),url(../mp/img/ui-paper-512.png);background-size:42px 100%,128px 128px;background-repeat:repeat,repeat}",
    "body.landscape #mp-page .ovl:has(.ledger) .debtAfter{position:relative;background:#A6382B !important;border:2px solid #D8AE55 !important;min-height:96px;display:flex;flex-direction:column;justify-content:center;box-shadow:inset 0 0 0 1px rgba(142,42,31,.9),0 4px 0 rgba(23,19,15,.55)}",
    "body.landscape #mp-page .ovl:has(.ledger) .debtAfter .daK{font-size:14px;color:#F2E6CA;letter-spacing:3px;text-shadow:0 1px 0 rgba(0,0,0,.35)}",
    "body.landscape #mp-page .ovl:has(.ledger) .debtAfter .daN{font-size:50px;line-height:1.05;color:#F2E6CA;text-shadow:0 2px 0 rgba(90,20,14,.9);letter-spacing:1px;font-weight:700}",
    "body.landscape #mp-page .ovl:has(.ledger) .debtAfter .daN.ok{color:#F2E6CA}",
    "body.landscape #mp-page .ovl:has(.ledger) .debtAfter .daU{font-size:20px;color:#F2E6CA;margin-left:5px}",
    "body.landscape #mp-page .ovl:has(.ledger) .debtAfter .daM{font-size:14px;color:#F2E6CA;letter-spacing:1px}",
    "body.landscape #mp-page .ovl:has(.ledger) .debtAfter .daM.up{color:#8FB8A2}",
    "body.landscape #mp-page .ovl:has(.ledger) .ledger,body.landscape #mp-page .ovl:has(.ledger) .outc,body.landscape #mp-page .ovl:has(.ledger) .goalBox,body.landscape #mp-page .ovl:has(.ledger) .kcard{border:1px solid rgba(184,137,47,.55) !important;border-image:none !important;box-shadow:inset 0 0 0 1px rgba(184,137,47,.16),0 2px 0 rgba(23,19,15,.32) !important}",
    "body.landscape #mp-page .ovl:has(.ledger) .rank{border-image:none;border:0 !important;background:url(../mp/img/ui-seal-round-alt.png) center/contain no-repeat !important;color:#A6382B !important;width:56px;height:56px;line-height:54px;font-size:22px;font-weight:700;text-shadow:0 1px 0 rgba(255,255,255,.2);box-shadow:none}",
    "body.landscape #mp-page .ovl:has(.ledger)>.rs-right{position:relative;background:#17130F;background-image:linear-gradient(180deg,rgba(184,137,47,.10),rgba(0,0,0,0) 40%),url(../mp/img/ui-paper-512.png);background-size:auto,96px 96px;border-color:rgba(184,137,47,.55)}",
    "body.landscape #mp-page .ovl:has(.ledger)>.rs-right>.kcard{position:relative}",
    "body.landscape #mp-page .ovl:has(.ledger)>.rs-right>.kcard::after{content:\"\";position:absolute;right:10px;bottom:8px;width:24px;height:24px;background:url(../mp/img/ui-seal-square-alt.png) center/contain no-repeat;opacity:.40;pointer-events:none}",
    "body.landscape #mp-page .ovl:has(.ledger)>.rs-right>.acts>.btn:not(.buy){background:linear-gradient(180deg,#C25543,#A6382B) !important;border:1px solid #D8AE55 !important;color:#F2E6CA !important;box-shadow:inset 0 1px 0 rgba(255,255,255,.22),0 3px 0 rgba(23,19,15,.6) !important;letter-spacing:2px}",
    "body.landscape #mp-page .ovl:has(.ledger)>.rs-right>.acts>.actShare{background:rgba(23,19,15,.82) !important;border:1px solid rgba(216,174,85,.55) !important;height:28px}",
    "body.landscape #mp-page .ovl:has(.ledger)>.rs-right>.acts>.actShare .asTx{color:#D8AE55 !important;font-size:14px}",
    "body.landscape #mp-page .ovl:has(.ledger)>.rs-right>.acts>.actRow>.act{background:rgba(23,19,15,.86) !important;border:1px solid rgba(216,174,85,.42) !important;color:#E0CBA4 !important}",
    "body.landscape #mp-page .dlgTx{min-height:24px!important}",
    "body.landscape #mp-page .dlgScrim{background:linear-gradient(180deg,rgba(46,42,37,.06) 0%,rgba(46,42,37,.34) 62%,rgba(46,42,37,.55) 100%)!important}",
    "body.landscape #mp-page .ovl:has(.ledger)>.rs-right{background:#23272B!important}",
    "body.landscape #mp-page .chNm{font-size:28px!important;line-height:32px!important}",
    "body.landscape #mp-page .daN,body.landscape #mp-page em{font-size:40px!important;line-height:48px!important}",
    "body.landscape #mp-page .pg:has(.hero)>.hero{background:#2A221B url(../mp/img/bg-ledger-room-wide.jpg) center/cover no-repeat!important}",
    "body.landscape #mp-page .pg:has(.hero)>.hero .heroImg{display:none!important}",
    "body.landscape #mp-page .pg:has(.hero)>.heroScrim{background:linear-gradient(90deg,rgba(23,19,15,.42) 0%,rgba(23,19,15,.08) 46%,rgba(23,19,15,.22) 100%)!important}",
    "body.landscape #mp-page .pg:has(.hero)>.body{columns:auto!important;display:block!important;left:20px;top:196px;width:820px;height:410px;overflow:auto!important;padding-right:8px;box-sizing:border-box}",
    "body.landscape #mp-page .pg:has(.hero)>.body .p{font-size:16px!important;line-height:1.65!important;margin:0 0 8px!important}",
    "body.landscape #mp-page .pg:has(.hero)>.body .whoTitle{position:static!important;width:auto!important;margin:14px 0 8px!important;font-size:14px!important;letter-spacing:2px!important}",
    "body.landscape #mp-page .pg:has(.hero)>.body .who{position:static!important;width:100%!important;height:auto!important;display:flex!important;gap:10px!important;margin:0 0 12px!important;columns:auto!important}",
    "body.landscape #mp-page .pg:has(.hero)>.body .who .whoCard{flex:1 1 0!important;width:auto!important;min-width:0!important;height:auto!important;min-height:180px!important;display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:flex-start!important;padding:8px 6px!important;margin:0!important;background:#E0CBA4!important;background-image:url(../mp/img/ui-paper-512.png)!important;background-size:96px 96px!important;border:1px solid rgba(23,19,15,.45)!important;border-radius:0!important;box-shadow:inset 0 0 0 2px rgba(216,174,85,.28),0 3px 0 rgba(23,19,15,.35)!important;color:var(--ink)!important;break-inside:avoid!important}",
    "body.landscape #mp-page .pg:has(.hero)>.body .who .whoImg{width:100%!important;height:108px!important;max-width:132px!important;object-fit:contain!important;margin:0 auto 4px!important;display:block!important;position:static!important;left:auto!important;top:auto!important}",
    "body.landscape #mp-page .pg:has(.hero)>.body .who .whoNm{font-size:16px!important;font-weight:700!important;line-height:1.3!important;margin:0!important;color:var(--ink)!important;position:static!important}",
    "body.landscape #mp-page .pg:has(.hero)>.body .who .whoTx{font-size:14px!important;line-height:1.35!important;margin:2px 0 0!important;color:var(--ink3)!important;text-align:center!important;position:static!important}",
    "body.landscape #mp-page .pg:has(.hero)>.worldBox{position:absolute!important;left:860px!important;top:196px!important;width:400px!important;height:410px!important;overflow:auto!important;background:rgba(236,222,190,.90)!important;background-image:url(../mp/img/ui-paper-512.png)!important;background-size:96px 96px!important;border:1px solid rgba(184,137,47,.55)!important;border-radius:0!important;box-shadow:inset 4px 0 0 var(--gold2),0 3px 0 rgba(23,19,15,.32)!important;padding:14px 16px!important;color:var(--ink)!important}",
    "body.landscape #mp-page .pg:has(.hero)>.worldBox .wbT{font-size:16px!important;font-weight:700!important;line-height:1.4!important;margin:0 0 10px!important;color:var(--ink)!important}",
    "body.landscape #mp-page .pg:has(.hero)>.worldBox .wbP{font-size:14px!important;line-height:1.7!important;margin:0 0 10px!important;color:var(--ink2)!important}",
    "body.landscape #mp-page .pg:has(.term)>.body{columns:auto!important;display:grid!important;grid-template-columns:1fr 1fr!important;grid-auto-rows:minmax(112px,auto)!important;gap:16px 18px!important;align-content:center!important;left:20px!important;top:112px!important;width:1240px!important;height:500px!important;overflow:auto!important}",
    "body.landscape #mp-page .pg:has(.term)>.body .term{width:auto!important;height:auto!important;min-height:96px!important;margin:0!important;padding:10px 14px!important;box-sizing:border-box!important;break-inside:avoid!important;background:#E0CBA4!important;background-image:url(../mp/img/ui-paper-512.png)!important;background-size:96px 96px!important;border:1px solid rgba(23,19,15,.45)!important;border-radius:0!important;box-shadow:inset 4px 0 0 var(--gold2),0 3px 0 rgba(23,19,15,.32)!important;color:var(--ink)!important;display:flex!important;align-items:center!important;gap:10px!important}",
    "body.landscape #mp-page .pg:has(.term)>.body .term .termIc{position:static!important;left:auto!important;top:auto!important;width:40px!important;height:40px!important;flex:none!important;margin:0!important}",
    "body.landscape #mp-page .pg:has(.term)>.body .term .termTx{flex:1!important;min-width:0!important;color:var(--ink)!important}",
    "body.landscape #mp-page .pg:has(.term)>.body .term .termNm{color:var(--ink)!important;font-size:16px!important}",
    "body.landscape #mp-page .pg:has(.term)>.body .term .termVal{color:var(--red)!important;font-size:16px!important}",
    "body.landscape #mp-page .pg:has(.term)>.body .term .termD{color:var(--ink2)!important;font-size:14px!important;line-height:1.5!important}",
    "body.landscape #mp-page .pg:has(.term)>.body .note{grid-column:1 / -1!important;width:auto!important;margin:0!important;padding:8px 14px!important;background:rgba(79,115,101,.12)!important;border-left:3px solid var(--green)!important;color:var(--ink2)!important;font-size:14px!important}",
    "body.landscape #mp-page .pg:has(.order)>.body{columns:auto!important;display:flex!important;flex-direction:column!important;left:20px!important;top:120px!important;width:1240px!important;height:480px!important;overflow:auto!important;gap:12px!important}",
    "body.landscape #mp-page .pg:has(.order)>.body .order{width:100%!important;margin:0!important;background:#E0CBA4!important;background-image:url(../mp/img/ui-paper-512.png)!important;background-size:96px 96px!important;border:1px solid rgba(23,19,15,.45)!important;border-radius:0!important;box-shadow:inset 4px 0 0 var(--gold2),0 3px 0 rgba(23,19,15,.32)!important;color:var(--ink)!important;padding:10px 14px!important;box-sizing:border-box!important}",
    "body.landscape #mp-page .pg:has(.order)>.body .order.on{box-shadow:inset 4px 0 0 var(--red),0 3px 0 rgba(23,19,15,.32)!important;border-color:var(--red)!important}",
    "body.landscape #mp-page .pg:has(.order)>.body .order .odD,body.landscape #mp-page .pg:has(.order)>.body .order .odC{color:var(--ink2)!important;font-size:14px!important;line-height:1.5!important}",
    "body.landscape #mp-page .pg:has(.term)>.foot,body.landscape #mp-page .pg:has(.order)>.foot,body.landscape #mp-page .pg:has(.hero)>.foot{left:auto!important;right:24px!important;width:auto!important;top:636px!important;height:64px!important;background:none!important;border:0!important;box-shadow:none!important}",
    "body.landscape #mp-page .pg>.foot .btnRow{width:auto!important;display:flex!important;gap:10px!important;justify-content:flex-end!important;margin:0!important}",
    "body.landscape #mp-page .pg>.foot .skip{width:110px!important;height:48px!important;line-height:46px!important;font-size:16px!important}",
    "body.landscape #mp-page .pg>.foot .next{width:200px!important;height:48px!important;line-height:46px!important;font-size:16px!important;letter-spacing:1px!important}",
    "body.landscape #mp-page .pg:has(.list>.t)>.list>.t,body.landscape #mp-page .pg.arch>.list>.it{background:#E0CBA4!important;background-image:url(../mp/img/ui-paper-512.png)!important;background-size:96px 96px!important;border:1px solid rgba(184,137,47,.55)!important;border-radius:0!important;box-shadow:inset 4px 0 0 var(--gold2),0 2px 0 rgba(23,19,15,.30)!important;color:var(--ink)!important;padding:10px 12px!important}",
    "body.landscape #mp-page .pg:has(.list>.t)>.list>.t .nm,body.landscape #mp-page .pg.arch>.list>.it .nm{color:var(--ink)!important;font-size:16px!important}",
    "body.landscape #mp-page .pg:has(.list>.t)>.list>.t .d,body.landscape #mp-page .pg.arch>.list>.it .d{color:var(--ink2)!important;font-size:14px!important;line-height:1.55!important}",
    "body.landscape #mp-page .pg:has(.list>.t)>.list>.t .val,body.landscape #mp-page .pg.arch>.list>.it .cost{color:var(--red)!important;font-size:14px!important}",
    "body.landscape #mp-page .pg:has(.list>.t)>.list>.t .tag{color:var(--green)!important;border-color:rgba(79,115,101,.45)!important;background:rgba(79,115,101,.10)!important;font-size:14px!important}",
    "body.landscape #mp-page .pg.arch>.hd .opt{background:rgba(236,222,190,.88)!important;background-image:url(../mp/img/ui-paper-512.png)!important;background-size:96px 96px!important;color:var(--ink)!important;border:1px solid rgba(184,137,47,.55)!important;padding:6px 12px!important}",
    "body.landscape #mp-page .pg.arch>.hd .opt .sw{color:var(--red)!important}",
    "body.landscape #mp-page .pg.arch>.list>.sum,body.landscape #mp-page .pg.arch>.list>.note{background:rgba(236,222,190,.88)!important;color:var(--ink)!important;border-left:3px solid var(--gold2)!important;padding:6px 12px!important;font-size:14px!important}",
    "body.landscape #mp-page .pg.arch>.list>.it.card{box-shadow:inset 4px 0 0 var(--blue),0 2px 0 rgba(23,19,15,.30)!important}",
    "body.landscape #mp-page .pg.arch>.list>.it.got{box-shadow:inset 4px 0 0 var(--green),0 2px 0 rgba(23,19,15,.30)!important}",
    "body.landscape #mp-page .pg.arch>.list>.it .why,body.landscape #mp-page .pg.arch>.list>.it .vf,body.landscape #mp-page .pg.arch>.list>.it .nums{color:var(--ink2)!important;font-size:14px!important;line-height:1.5!important}",
    "body.landscape #mp-page .pg:has(.chHead)>.list .item{background:#E0CBA4!important;background-image:url(../mp/img/ui-paper-512.png)!important;background-size:96px 96px!important;border:1px solid rgba(184,137,47,.55)!important;border-radius:0!important;box-shadow:inset 4px 0 0 var(--gold2),0 2px 0 rgba(23,19,15,.30)!important;color:var(--ink)!important;padding:10px 12px!important}",
    "body.landscape #mp-page .pg:has(.chHead)>.list .item .nm{color:var(--ink)!important}",
    "body.landscape #mp-page .pg:has(.chHead)>.list .item .one,body.landscape #mp-page .pg:has(.chHead)>.list .item .bv{color:var(--ink2)!important;font-size:14px!important;line-height:1.5!important}",
    "body.landscape #mp-page .pg:has(.chHead)>.list .item .blk{background:rgba(79,115,101,.09)!important;border-left:3px solid var(--green)!important;padding:6px 10px!important;margin:6px 0!important}",
    "body.landscape #mp-page .sheet{display:flex!important;flex-direction:column!important;padding:14px 20px!important;box-sizing:border-box!important}",
    "body.landscape #mp-page .sheet .shBtns{display:flex!important;gap:12px!important;justify-content:flex-end!important;margin-left:auto!important;width:auto!important}",
    "body.landscape #mp-page .sheet .shBtn{width:180px!important;height:48px!important;line-height:46px!important;flex:none!important;margin:0!important;font-size:16px!important}",
    "body.landscape #mp-page .pg:has(.list>.t)>.list{counter-reset:knowcard!important}",
    "body.landscape #mp-page .pg:has(.list>.t)>.list>.t{position:relative!important;counter-increment:knowcard!important;min-height:88px!important;padding:12px 14px 12px 16px!important;transition:transform .16s ease,box-shadow .16s ease!important;cursor:default!important}",
    "body.landscape #mp-page .pg:has(.list>.t)>.list>.t::before{content:counter(knowcard,decimal-leading-zero);position:absolute!important;left:14px!important;bottom:8px!important;font-size:14px!important;font-weight:700!important;color:var(--gold)!important;letter-spacing:1px!important}",
    "body.landscape #mp-page .pg:has(.list>.t)>.list>.t .ic{width:40px!important;height:40px!important;margin:2px 12px 0 0!important;padding:3px!important;background:rgba(216,174,85,.10)!important;border:1px solid rgba(184,137,47,.45)!important}",
    "body.landscape #mp-page .pg:has(.list>.t)>.list>.t .d{margin-left:0!important;font-size:14px!important;line-height:1.65!important}",
    "body.landscape #mp-page .pg:has(.list>.t)>.list>.t:active{transform:translateY(2px)!important;box-shadow:inset 4px 0 0 var(--gold2),0 1px 0 rgba(23,19,15,.30)!important}",
    "body.landscape #mp-page .pg:has(.chHead)>.list{top:124px!important;height:582px!important}",
    "body.landscape #mp-page .pg:has(.chHead)>.list{scrollbar-width:thin!important;scrollbar-color:#D8AE55 rgba(23,19,15,.35)!important}",
    "body.landscape #mp-page .pg:has(.chHead)>.list::-webkit-scrollbar{width:8px!important}",
    "body.landscape #mp-page .pg:has(.chHead)>.list::-webkit-scrollbar-track{background:rgba(23,19,15,.35)!important}",
    "body.landscape #mp-page .pg:has(.chHead)>.list::-webkit-scrollbar-thumb{background:#D8AE55!important;border-radius:4px!important}",
    "body.landscape #mp-page .pg:has(.chHead)::after{content:\"↓ 下面还有章节\";position:fixed!important;right:18px!important;bottom:10px!important;z-index:30!important;padding:5px 12px!important;background:rgba(23,19,15,.88)!important;border:1px solid #D8AE55!important;color:#D8AE55!important;font-size:14px!important;letter-spacing:1px!important;pointer-events:none!important}",
    "body.landscape #mp-page .pg:has(.chHead)>.list .chHead{counter-reset:knowcard!important;margin:12px 0 8px!important;padding:5px 12px!important;background:linear-gradient(90deg,rgba(184,137,47,.22),rgba(184,137,47,0))!important;border-left:4px solid var(--gold2)!important}",
    "body.landscape #mp-page .pg:has(.chHead)>.list .chT{font-size:16px!important;font-weight:700!important;letter-spacing:2px!important;color:var(--gold2)!important}",
    "body.landscape #mp-page .pg:has(.chHead)>.list .chN{font-size:14px!important;color:var(--muted)!important}",
    "body.landscape #mp-page .pg:has(.chHead)>.list .item{position:relative!important;min-height:80px!important;padding:10px 14px 10px 56px!important;margin-bottom:9px!important;transition:transform .16s ease,box-shadow .16s ease!important;cursor:pointer!important}",
    "body.landscape #mp-page .pg:has(.chHead)>.list .item::before{content:counter(knowcard,decimal-leading-zero);counter-increment:knowcard;position:absolute!important;left:12px!important;top:14px!important;width:34px!important;height:34px!important;line-height:34px!important;text-align:center!important;font-size:14px!important;font-weight:700!important;color:var(--gold2)!important;border:1px solid rgba(184,137,47,.55)!important;background:rgba(23,19,15,.06)!important}",
    "body.landscape #mp-page .pg:has(.chHead)>.list .item .nm{font-size:16px!important;line-height:1.5!important}",
    "body.landscape #mp-page .pg:has(.chHead)>.list .item .one{font-size:14px!important;line-height:1.65!important;margin-top:8px!important}",
    "body.landscape #mp-page .pg:has(.chHead)>.list .item .body{margin-top:12px!important;padding-top:12px!important}",
    "body.landscape #mp-page .pg:has(.chHead)>.list .item .bv{font-size:16px!important;line-height:1.7!important;color:var(--ink2)!important}",
    "body.landscape #mp-page .pg:has(.chHead)>.list .item .bk{font-size:14px!important;letter-spacing:2px!important}",
    "body.landscape #mp-page .pg:has(.chHead)>.list .item .more{margin-top:12px!important;font-size:14px!important;letter-spacing:1px!important;color:var(--gold)!important;font-weight:700!important}",
    "body.landscape #mp-page .pg:has(.chHead)>.list .item.lock{background:#17130F!important;background-image:url(../mp/img/ui-cardback.png)!important;background-size:72px 72px!important;background-position:right 10px center!important;background-repeat:no-repeat!important;border-color:rgba(184,137,47,.42)!important;box-shadow:inset 0 0 0 1px rgba(216,174,85,.14),0 3px 0 rgba(23,19,15,.5)!important;padding-right:96px!important}",
    "body.landscape #mp-page .pg:has(.chHead)>.list .item.lock::before{color:var(--muted)!important;border-color:rgba(141,147,152,.45)!important;background:rgba(141,147,152,.08)!important}",
    "body.landscape #mp-page .pg:has(.chHead)>.list .item.lock .nm{color:var(--paper3)!important;letter-spacing:4px!important}",
    "body.landscape #mp-page .pg:has(.chHead)>.list .item.lock .one{color:var(--muted)!important}",
    "body.landscape #mp-page .pg:has(.chHead)>.list .item:has(.lv.met){box-shadow:inset 4px 0 0 var(--blue),0 3px 0 rgba(23,19,15,.30)!important}",
    "body.landscape #mp-page .pg:has(.chHead)>.list .item:has(.lv.done){box-shadow:inset 4px 0 0 var(--green),0 3px 0 rgba(23,19,15,.30)!important;padding-right:64px!important}",
    "body.landscape #mp-page .pg:has(.chHead)>.list .item:has(.lv.done)::after{content:\"算穿\";position:absolute!important;right:10px!important;top:8px!important;width:44px!important;height:44px!important;line-height:44px!important;text-align:center!important;font-size:14px!important;font-weight:700!important;color:#fff!important;background:url(../mp/img/item-seal-1.png) center/44px 44px no-repeat!important;transform:rotate(-11deg)!important}",
    "body.landscape #mp-page .pg:has(.chHead)>.list .item:active{transform:translateY(2px) scale(.99)!important}",
    "body.landscape #mp-page .pg:has(.chHead)>.list .item.open{box-shadow:inset 4px 0 0 var(--gold2),0 4px 0 rgba(23,19,15,.34)!important}",
    "body.landscape #mp-page .pg:has(.chHead)>.hd .hardBox{background:rgba(166,56,43,.16)!important;border-left:4px solid var(--red)!important;padding:10px 14px!important}",
    "body.landscape #mp-page .pg:has(.chHead)>.hd .hbK{font-size:14px!important;color:var(--red2)!important;letter-spacing:2px!important}",
    "body.landscape #mp-page .pg:has(.chHead)>.list .future{border:1px dashed rgba(184,137,47,.5)!important;background:rgba(216,174,85,.05)!important}",
    "body.landscape #mp-page .pg:has(.chHead)>.list .fHead{cursor:pointer!important;padding:4px 6px!important}",
    "body.landscape #mp-page .pg:has(.chHead)>.list .fHead:active{color:var(--gold2)!important}",
    "body.landscape #mp-page .pg.arch>.list{top:232px!important;height:476px!important}",
    "body.landscape #mp-page .pg.arch>.list>.it.got{position:relative!important;padding-right:64px!important}",
    "body.landscape #mp-page .pg.arch>.list>.it.got::after{content:\"\";position:absolute!important;right:12px!important;top:8px!important;width:38px!important;height:38px!important;background:url(../mp/img/item-seal-2.png) center/38px 38px no-repeat!important;transform:rotate(-10deg)!important;opacity:.9!important}",
    "body.landscape #mp-page .pg.arch>.hd .tb{transition:color .16s ease,background .16s ease!important;cursor:pointer!important;padding:12px 0!important}",
    "body.landscape #mp-page .pg.arch>.hd .tb:active{background:rgba(216,174,85,.14)!important;color:var(--gold2)!important}",
    "body.landscape #mp-page .pg.arch>.list>.it .seal{width:44px!important;height:44px!important;line-height:44px!important;font-size:16px!important;margin-right:12px!important}",
    "body.landscape #mp-page .pg.arch>.list>.it .d{font-size:14px!important;line-height:1.65!important}",
    "body.landscape #mp-page .pg:has(.list>.t)>.list>.t{background-color:var(--paper2)!important;background-image:repeating-linear-gradient(180deg,rgba(166,56,43,.68) 0 5px,transparent 5px 13px),repeating-linear-gradient(0deg,transparent 0 3px,rgba(23,19,15,.028) 3px 4px)!important;background-size:2px 100%,100% 100%!important;background-position:9px center,center!important;background-repeat:no-repeat,repeat!important;border:1px solid rgba(23,19,15,.30)!important;border-radius:2px!important;box-shadow:inset 0 1px 0 rgba(242,230,202,.7),0 2px 0 rgba(23,19,15,.26)!important;color:var(--ink)!important}",
    "body.landscape #mp-page .pg:has(.list>.t)>.list>.t::before{color:var(--red)!important;border-color:rgba(166,56,43,.5)!important;background:rgba(242,230,202,.55)!important;left:18px!important}",
    "body.landscape #mp-page .pg:has(.list>.t)>.list>.t .d{color:var(--ink)!important;font-family:\"Songti SC\",\"STSong\",\"SimSun\",serif!important}",
    "body.landscape #mp-page .pg:has(.list>.t)>.list>.t:active{box-shadow:inset 3px 0 0 var(--red),0 1px 0 rgba(23,19,15,.30)!important}",
    "body.landscape #mp-page .pg:has(.chHead)>.list .chHead{background:linear-gradient(90deg,rgba(166,56,43,.14),rgba(166,56,43,0))!important;border-left:4px solid var(--red)!important}",
    "body.landscape #mp-page .pg:has(.chHead)>.list .chT{color:var(--red)!important;font-family:\"Songti SC\",\"STSong\",\"SimSun\",serif!important;font-size:16px!important}",
    "body.landscape #mp-page .pg:has(.chHead)>.list .item{background-color:var(--paper2)!important;background-image:repeating-linear-gradient(180deg,rgba(166,56,43,.68) 0 5px,transparent 5px 13px),repeating-linear-gradient(0deg,transparent 0 3px,rgba(23,19,15,.028) 3px 4px)!important;background-size:2px 100%,100% 100%!important;background-position:9px center,center!important;background-repeat:no-repeat,repeat!important;border:1px solid rgba(23,19,15,.30)!important;border-radius:2px!important;box-shadow:inset 0 1px 0 rgba(242,230,202,.7),0 2px 0 rgba(23,19,15,.26)!important;color:var(--ink)!important}",
    "body.landscape #mp-page .pg:has(.chHead)>.list .item::before{color:var(--red)!important;border-color:rgba(166,56,43,.5)!important;background:rgba(242,230,202,.55)!important;left:12px!important}",
    "body.landscape #mp-page .pg:has(.chHead)>.list .item .nm{color:var(--ink)!important;font-family:\"Songti SC\",\"STSong\",\"SimSun\",serif!important;font-size:16px!important;font-weight:700!important}",
    "body.landscape #mp-page .pg:has(.chHead)>.list .item .one{color:var(--ink)!important;font-family:\"Songti SC\",\"STSong\",\"SimSun\",serif!important}",
    "body.landscape #mp-page .pg:has(.chHead)>.list .item .bv{color:var(--ink)!important;font-family:\"Songti SC\",\"STSong\",\"SimSun\",serif!important}",
    "body.landscape #mp-page .pg:has(.chHead)>.list .item .more{color:var(--red)!important}",
    "body.landscape #mp-page .pg:has(.chHead)>.list .item:has(.lv.met){box-shadow:inset 3px 0 0 var(--red),0 2px 0 rgba(23,19,15,.26)!important}",
    "body.landscape #mp-page .pg:has(.chHead)>.list .item:has(.lv.done){box-shadow:inset 5px 0 0 var(--red),0 2px 0 rgba(23,19,15,.26)!important}",
    "body.landscape #mp-page .pg:has(.chHead)>.list .item:has(.lv.done)::after{content:\"算穿\";color:#fff!important;background-color:var(--red)!important;background-image:none!important;border:1px solid rgba(23,19,15,.35)!important;border-radius:2px!important;transform:rotate(-9deg)!important}",
    "body.landscape #mp-page .pg:has(.chHead)>.list .item.open{box-shadow:inset 4px 0 0 var(--red),0 3px 0 rgba(23,19,15,.30)!important}",
    "body.landscape #mp-page .pg:has(.chHead)>.list .item.lock{background-color:var(--ink)!important;background-image:repeating-linear-gradient(45deg,rgba(166,56,43,.10) 0 6px,transparent 6px 12px)!important;background-size:auto!important;background-position:center!important;border-color:rgba(166,56,43,.42)!important}",
    "body.landscape #mp-page .pg:has(.chHead)>.list .item.lock::before{color:var(--red2)!important;border-color:rgba(166,56,43,.5)!important;background:rgba(23,19,15,.5)!important}",
    "body.landscape #mp-page .pg:has(.chHead)>.list .item.lock .nm{color:var(--paper3)!important}",
    "body.landscape #mp-page .pg:has(.chHead)>.hd .hardBox{border-left:4px solid var(--red)!important;background:rgba(166,56,43,.14)!important}",
    "body.landscape #mp-page .pg:has(.chHead)>.hd .hbK{color:var(--red2)!important}",
    "body.landscape #mp-page .pg:has(.chHead)>.list .future{border:1px dashed rgba(166,56,43,.5)!important;background:rgba(166,56,43,.04)!important}",
    "body.landscape #mp-page .pg.arch>.list>.it{background-color:var(--paper2)!important;background-image:repeating-linear-gradient(0deg,transparent 0 3px,rgba(23,19,15,.028) 3px 4px)!important;border:1px solid rgba(23,19,15,.30)!important;border-radius:2px!important;color:var(--ink)!important}",
    "body.landscape #mp-page .pg.arch>.list>.it.got::after{content:\"达成\";line-height:38px!important;text-align:center!important;font-size:12px!important;font-weight:700!important;color:#fff!important;background-color:var(--red)!important;background-image:none!important;border:1px solid rgba(23,19,15,.35)!important;border-radius:2px!important}",
    "body.landscape #mp-page .pg.arch>.list>.it .d{color:var(--ink)!important;font-family:\"Songti SC\",\"STSong\",\"SimSun\",serif!important}",
    "body.landscape #mp-page .pg.arch>.list>.it .seal{color:var(--red)!important;border-color:var(--red)!important}",
    "body.landscape #mp-page .pg.arch>.hd .tb:active{background:rgba(166,56,43,.14)!important;color:var(--red)!important}",
    "body.landscape #mp-page .pg{background-image:radial-gradient(ellipse 70% 55% at 50% 38%,rgba(201,162,39,.10),transparent 70%)!important}",
    "body.landscape #mp-page .btn.go:active{transform:translateY(3px)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.25),0 1px 0 rgba(23,19,15,.55)!important}",
    "body.landscape #mp-page .pg>.hud{background:linear-gradient(180deg,#241a17,#17130f)!important;border-bottom:2px solid var(--gold)!important;box-shadow:inset 0 1px 0 rgba(201,162,39,.28),0 3px 0 rgba(23,19,15,.6)!important;color:var(--paper)!important}",
    "body.landscape #mp-page .pg>.hud .cash,body.landscape #mp-page .pg>.hud .foeNum,body.landscape #mp-page .pg>.hud .goalV,body.landscape #mp-page .pg>.hud .debtV,body.landscape #mp-page .pg>.hud .debtU,body.landscape #mp-page .pg>.hud .enNum{color:var(--gold2)!important;font-weight:700!important;font-size:20px!important;text-shadow:0 1px 0 rgba(23,19,15,.55)!important}",
    "body.landscape #mp-page .pg>.hud .nm,body.landscape #mp-page .pg>.hud .foeNm,body.landscape #mp-page .pg>.hud .goalK,body.landscape #mp-page .pg>.hud .debtK,body.landscape #mp-page .pg>.hud .fgTag{color:var(--paper)!important}",
    "body.landscape #mp-page .pg>.hud .fgTag,body.landscape #mp-page .pg>.hud .debtV,body.landscape #mp-page .pg>.hud .debtU{color:var(--red2)!important}",
    "body.landscape #mp-page .pg>.intent{background:linear-gradient(160deg,rgba(166,56,43,.24),rgba(23,19,15,.94))!important;border:1px solid var(--red)!important;border-image:none!important;box-shadow:inset 3px 0 0 var(--red),0 4px 0 rgba(23,19,15,.6)!important;color:var(--paper)!important}",
    "body.landscape #mp-page .pg>.intent .il1,body.landscape #mp-page .pg>.intent .il2,body.landscape #mp-page .pg>.intent .ask,body.landscape #mp-page .pg>.intent .askTip{color:var(--paper)!important;font-size:16px!important;line-height:1.55!important}",
    "body.landscape #mp-page .pg>.intent .hurt{color:var(--red2)!important;font-size:16px!important}",
    "body.landscape #mp-page .dlgBox{background:linear-gradient(180deg,rgba(36,26,23,.96),rgba(23,19,15,.96))!important;border-top:2px solid var(--gold)!important;border-bottom:2px solid var(--gold)!important;border-image:none!important;box-shadow:inset 0 0 0 1px rgba(23,19,15,.5),0 4px 0 rgba(23,19,15,.5)!important;color:var(--paper)!important}",
    "body.landscape #mp-page .dlgBox .dlgTx{color:var(--paper)!important;font-size:16px!important;line-height:1.6!important;text-shadow:0 1px 2px rgba(23,19,15,.8)!important}",
    "body.landscape #mp-page .dlgBox .dlgNm{background:var(--gold)!important;color:var(--ink)!important;font-weight:700!important}",
    "body.landscape #mp-page .pg>.handwrap .slot .card{background:linear-gradient(180deg,#3a2b1f,#241a17)!important;border:2px solid var(--gold)!important;box-shadow:inset 0 1px 0 rgba(201,162,39,.3),0 4px 0 rgba(23,19,15,.55)!important;color:var(--paper)!important;transition:transform .16s ease,box-shadow .16s ease!important}",
    "body.landscape #mp-page .pg>.handwrap .slot:hover .card{transform:translateY(-8px)!important;box-shadow:inset 0 1px 0 rgba(201,162,39,.4),0 10px 20px rgba(0,0,0,.5)!important}",
    "body.landscape #mp-page .pg>.handwrap .card .cn{color:var(--gold2)!important;font-size:20px!important}",
    "body.landscape #mp-page .pg>.handwrap .card .ct{color:var(--paper)!important;font-size:14px!important}",
    "body.landscape #mp-page .pg>.handwrap .card .cost{background:var(--gold)!important;color:var(--ink)!important;border-color:var(--ink)!important;font-weight:700!important}",
    "body.landscape #mp-page .pg>.handwrap .card .artBox{background:rgba(23,19,15,.4)!important;border-bottom:1px solid var(--gold)!important}",
    "body.landscape #mp-page .pg>.handwrap .slot .cdt{background:linear-gradient(180deg,#241a17,#17130f)!important;border:2px solid var(--gold)!important;color:var(--paper)!important}",
    "body.landscape #mp-page .pg>.handwrap .slot .cdt .cdtN{color:var(--gold2)!important}",
    "body.landscape #mp-page .pg>.handwrap .slot .cdt .cdtT{color:var(--paper)!important}",
    "body.landscape #mp-page .pg>.handwrap .slot .cdt .cdtL{color:var(--paper3)!important}",
    "body.landscape #mp-page .pg>.bottom .endBtn,body.landscape #mp-page .endBtn{background:linear-gradient(180deg,var(--gold2),var(--gold))!important;color:var(--ink)!important;border:1px solid var(--ink)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.35),0 4px 0 rgba(23,19,15,.55)!important;font-weight:700!important;transition:transform .16s ease,box-shadow .16s ease!important}",
    "body.landscape #mp-page .pg>.bottom .endBtn:active,body.landscape #mp-page .endBtn:active{transform:translateY(3px)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.25),0 1px 0 rgba(23,19,15,.55)!important}",
    "body.landscape #mp-page .ovl:has(.betCard)>.betCard{background:linear-gradient(160deg,rgba(166,56,43,.22),rgba(23,19,15,.94))!important;border:2px solid var(--gold)!important;border-image:none!important;box-shadow:inset 3px 0 0 var(--red),0 6px 0 rgba(23,19,15,.55)!important;color:var(--paper)!important}",
    "body.landscape #mp-page .ovl:has(.betCard) .oTi,body.landscape #mp-page .ovl:has(.betCard) .betQ,body.landscape #mp-page .ovl:has(.betCard) .betPre{color:var(--gold2)!important;text-shadow:0 1px 0 rgba(23,19,15,.55)!important}",
    "body.landscape #mp-page .ovl:has(.betCard) .oTs,body.landscape #mp-page .ovl:has(.betCard) .betWho,body.landscape #mp-page .ovl:has(.betCard)>.betFoot{color:var(--paper)!important}",
    "body.landscape #mp-page .ovl:has(.betCard) .betOpt{background:rgba(23,19,15,.7)!important;border:2px solid var(--gold)!important;border-image:none!important;color:var(--paper)!important;box-shadow:inset 0 1px 0 rgba(201,162,39,.25),0 4px 0 rgba(23,19,15,.5)!important}",
    "body.landscape #mp-page .ovl:has(.betCard) .betOpt.on{background:var(--gold)!important;color:var(--ink)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.35),0 4px 0 rgba(23,19,15,.5)!important}",
    "body.landscape #mp-page .ovl:has(.betCard) .betOpt.on .betDot{background:var(--ink)!important}",
    "body.landscape #mp-page .ovl:has(.ledger) .ledger,body.landscape #mp-page .ovl:has(.ledger) .outc,body.landscape #mp-page .ovl:has(.ledger) .kcard{background:linear-gradient(180deg,rgba(36,26,23,.96),rgba(23,19,15,.96))!important;border:2px solid var(--gold)!important;border-image:none!important;box-shadow:inset 0 0 0 1px rgba(23,19,15,.55),0 6px 0 rgba(23,19,15,.55)!important;color:var(--paper)!important}",
    "body.landscape #mp-page .ovl:has(.ledger) .goalBox,body.landscape #mp-page .debtAfter{background:linear-gradient(160deg,rgba(201,162,39,.14),rgba(23,19,15,.9))!important;border:1px solid var(--gold)!important;border-image:none!important;color:var(--paper)!important}",
    "body.landscape #mp-page .ovl:has(.ledger) .gnV,body.landscape #mp-page .ovl:has(.ledger) .clV,body.landscape #mp-page .ovl:has(.ledger) .gtot{color:var(--gold2)!important;font-weight:700!important;font-size:20px!important}",
    "body.landscape #mp-page .ovl:has(.ledger) .gnV.up,body.landscape #mp-page .ovl:has(.ledger) .clV.up{color:var(--gold2)!important}",
    "body.landscape #mp-page .ovl:has(.ledger) .gnV.dn,body.landscape #mp-page .ovl:has(.ledger) .clV.dn{color:var(--red2)!important}",
    "body.landscape #mp-page .ovl:has(.ledger)>.rs-left .outc,body.landscape #mp-page .ovl:has(.ledger)>.rs-left .goalBox,body.landscape #mp-page .ovl:has(.ledger)>.rs-mid .ledger{background:none!important;border:0!important;box-shadow:none!important;color:#17130F!important}",
    "body.landscape #mp-page .ovl:has(.ledger) .outc .outcK{color:#A6382B!important;font-size:16px!important;letter-spacing:1px!important}",
    "body.landscape #mp-page .ovl:has(.ledger) .outc.ok .outcK{color:#4F7365!important}",
    "body.landscape #mp-page .ovl:has(.ledger) .outc .outcT{color:#17130F!important;font-size:16px!important;line-height:23px!important}",
    "body.landscape #mp-page .ovl:has(.ledger) .outc .outcD{color:#5A6065!important;font-size:14px!important;line-height:21px!important}",
    "body.landscape #mp-page .ovl:has(.ledger) .goalBox .gbK{color:#3A3F44!important;font-size:14px!important}",
    "body.landscape #mp-page .ovl:has(.ledger) .goalBox .gbT{color:#17130F!important;font-size:16px!important;line-height:23px!important}",
    "body.landscape #mp-page .ovl:has(.ledger) .goalBox .gbN,body.landscape #mp-page .ovl:has(.ledger) .goalBox .gbD{color:#5A6065!important}",
    "body.landscape #mp-page .ovl:has(.ledger)>.rs-mid>.ledger>.ln{color:#17130F!important;font-size:16px!important;line-height:1.9!important}",
    "body.landscape #mp-page .ovl:has(.ledger)>.rs-mid>.ledger>.ln>.v{color:#17130F!important;font-size:16px!important}",
    "body.landscape #mp-page .ovl:has(.ledger)>.rs-mid>.ledger>.ln>.v.up{color:#4F7365!important}",
    "body.landscape #mp-page .ovl:has(.ledger)>.rs-mid>.ledger>.ln>.v.dn{color:#A6382B!important}",
    "body.landscape #mp-page .ovl:has(.ledger)>.rs-mid>.needle .ndTx,body.landscape #mp-page .ovl:has(.ledger)>.rs-mid>.needle .ndIt{color:#17130F!important;font-size:14px!important}",
    "body.landscape #mp-page .ovl:has(.ledger)>.rs-right .kcard .kb,body.landscape #mp-page .ovl:has(.ledger)>.rs-right .kcard .kt2{color:#D8AE55!important}",
    "body.landscape #mp-page .ovl:has(.ledger)>.rs-right .kcard .kl{color:#F2E6CA!important;font-size:14px!important;line-height:21px!important}",
    "body.landscape #mp-page .ovl:has(.ledger)>.rs-right .kcard .kf{color:#C9C1B2!important}",
    "body.landscape #mp-page .ovl:has(.ledger)>.rs-right>.myline{background-image:none!important;color:#17130F!important;font-size:14px!important;line-height:21px!important}",
    "body.landscape #mp-page .ovl:has(.ledger)>.rs-right>.learnTip{color:#D8AE55!important}",
    "body.landscape #mp-page .ovl:has(.ledger) .rs-left>.rankRow .rank{color:#17130F!important;text-shadow:0 1px 0 rgba(242,230,202,.5)!important}",
    "body.landscape #mp-page .ovl:has(.ledger) .rs-left>.rankRow .starRow{display:flex!important;flex-direction:row!important;flex-wrap:nowrap!important;gap:2px!important;align-items:center!important;width:auto!important;height:auto!important;white-space:nowrap!important}",
    "body.landscape #mp-page .ovl:has(.ledger) .rs-left>.rankRow .starRow .star{display:inline-block!important;width:auto!important;font-size:16px!important;line-height:20px!important}",
    "body.landscape #mp-page .ovl:has(.ledger) .rs-right>.achNew>.an{color:#A6382B!important;font-size:14px!important}",
    "body.landscape #mp-page .ovl:has(.ledger) .rs-right>.achNew{color:#17130F!important}",
    "body.landscape #mp-page .pg:has(.list>.t)>.hd .h1,body.landscape #mp-page .pg:has(.chHead)>.hd .h1,body.landscape #mp-page .pg.arch>.hd .h1{color:var(--gold2)!important;text-shadow:0 1px 0 rgba(23,19,15,.55)!important;font-family:\"Songti SC\",\"STSong\",\"SimSun\",serif!important}",
    "body.landscape #mp-page .pg:has(.list>.t)>.hd,body.landscape #mp-page .pg:has(.chHead)>.hd,body.landscape #mp-page .pg.arch>.hd{background:linear-gradient(180deg,rgba(36,26,23,.96),rgba(23,19,15,.88))!important;border-bottom:1px solid var(--gold)!important;color:var(--paper)!important}",
    "body.landscape #mp-page .pg:has(.list>.t)>.hd .sub,body.landscape #mp-page .pg:has(.chHead)>.hd .sub,body.landscape #mp-page .pg.arch>.hd .sub{color:var(--paper)!important}",
    "body.landscape #mp-page .pg:has(>.acts)>.top .dayTx{color:var(--gold2)!important;font-size:20px!important;font-weight:700!important;letter-spacing:2px!important;text-shadow:0 1px 0 rgba(23,19,15,.55)!important}",
    "body.landscape #mp-page .pg:has(>.acts)>.top .purseBox{background:linear-gradient(180deg,#2b211c,#17130f)!important;border:1px solid var(--gold)!important;box-shadow:inset 0 1px 0 rgba(216,174,85,.28),0 3px 0 rgba(23,19,15,.55)!important;padding:5px 12px!important}",
    "body.landscape #mp-page .pg:has(>.acts)>.top .purseK{color:var(--paper)!important}",
    "body.landscape #mp-page .pg:has(>.acts)>.top .purseV{color:var(--gold2)!important;text-shadow:0 1px 0 rgba(23,19,15,.55)!important}",
    "body.landscape #mp-page .pg:has(>.acts)>.top .purseIc{width:30px!important;height:30px!important;margin-right:8px!important}",
    "body.landscape #mp-page .pg:has(>.acts)>.slots .dot{width:12px!important;height:12px!important;border:2px solid var(--ink)!important;box-shadow:0 0 0 1px rgba(216,174,85,.35)!important}",
    "body.landscape #mp-page .pg:has(>.acts)>.slots .dot.on{background:var(--gold2)!important;box-shadow:0 0 0 1px rgba(216,174,85,.65)!important}",
    "body.landscape #mp-page .pg:has(>.acts)>.slots .dot.off{background:var(--ink2)!important}",
    "body.landscape #mp-page .pg:has(>.acts)>.slots .slotTx{color:var(--paper)!important}",
    "body.landscape #mp-page .pg:has(>.acts)>.momoBar{background:linear-gradient(180deg,#2b211c,#17130f)!important;border-left:4px solid var(--gold)!important;border-top:1px solid rgba(216,174,85,.25)!important;box-shadow:0 3px 0 rgba(23,19,15,.55)!important}",
    "body.landscape #mp-page .pg:has(>.acts)>.momoBar .momoIc{background:var(--red)!important;color:var(--paper)!important;border:1px solid var(--gold2)!important}",
    "body.landscape #mp-page .pg:has(>.acts)>.momoBar .momoK{color:var(--gold2)!important}",
    "body.landscape #mp-page .pg:has(>.acts)>.momoBar .momoAct{color:var(--paper)!important}",
    "body.landscape #mp-page .pg:has(>.acts)>.logTx{color:var(--paper2)!important;text-shadow:0 1px 2px rgba(23,19,15,.8)!important}",
    "body.landscape #mp-page .pg:has(>.acts)>.acts{background:linear-gradient(180deg,rgba(23,19,15,.34),rgba(23,19,15,.78))!important;border-top:1px solid rgba(184,137,47,.38)!important;border-bottom:1px solid rgba(184,137,47,.38)!important;box-shadow:inset 0 0 0 1px rgba(23,19,15,.55)!important;padding:14px 12px!important;gap:14px!important}",
    "body.landscape #mp-page .pg:has(>.acts)>.acts .act{background:repeating-linear-gradient(90deg,rgba(216,174,85,.035) 0,rgba(216,174,85,.035) 1px,transparent 1px,transparent 9px),linear-gradient(160deg,#3a2b1f,#241a17)!important;border:1px solid var(--gold)!important;border-left:4px solid var(--red)!important;box-shadow:inset 0 1px 0 rgba(216,174,85,.30),inset 0 0 0 1px rgba(23,19,15,.75),0 5px 0 rgba(23,19,15,.65)!important;color:var(--paper)!important;padding:13px 16px 13px 18px!important;transition:transform .16s ease,box-shadow .16s ease,border-color .16s ease!important;box-sizing:border-box!important}",
    "body.landscape #mp-page .pg:has(>.acts)>.acts .act:not(.off):hover{transform:translateY(-3px)!important;box-shadow:inset 0 1px 0 rgba(216,174,85,.42),inset 0 0 0 1px rgba(23,19,15,.75),0 8px 18px rgba(0,0,0,.45)!important}",
    "body.landscape #mp-page .pg:has(>.acts)>.acts .act.actDown{transform:translateY(3px)!important;box-shadow:inset 0 1px 0 rgba(216,174,85,.25),0 2px 0 rgba(23,19,15,.65)!important;border-color:var(--gold2)!important}",
    "body.landscape #mp-page .pg:has(>.acts)>.acts .act.off{opacity:.38!important;border-left-color:var(--muted)!important;box-shadow:inset 0 1px 0 rgba(216,174,85,.10),0 3px 0 rgba(23,19,15,.55)!important}",
    "body.landscape #mp-page .pg:has(>.acts)>.acts .act .an{color:var(--gold2)!important;font-size:16px!important;font-weight:700!important;letter-spacing:1px!important;line-height:1.35!important;text-shadow:0 1px 0 rgba(23,19,15,.8)!important;padding-right:60px!important}",
    "body.landscape #mp-page .pg:has(>.acts)>.acts .act .at{color:var(--paper)!important;font-size:14px!important;line-height:1.45!important;padding-right:52px!important;text-shadow:0 1px 2px rgba(23,19,15,.75)!important}",
    "body.landscape #mp-page .pg:has(>.acts)>.acts .act .ai{width:52px!important;height:52px!important;right:12px!important;top:12px!important;padding:4px!important;box-sizing:border-box!important;background:radial-gradient(circle at 50% 40%,rgba(216,174,85,.18),rgba(23,19,15,.72))!important;border:1px solid rgba(216,174,85,.62)!important;box-shadow:0 2px 0 rgba(23,19,15,.55)!important;opacity:1!important;filter:drop-shadow(0 1px 2px rgba(23,19,15,.8))!important}",
    "body.landscape #mp-page .pg:has(>.acts)>.endBtn{background:linear-gradient(180deg,#2b211c,#17130f)!important;color:var(--paper2)!important;border:1px solid var(--gold)!important;box-shadow:inset 0 1px 0 rgba(216,174,85,.28),0 5px 0 rgba(23,19,15,.65)!important;text-shadow:0 1px 2px rgba(23,19,15,.8)!important;transition:transform .16s ease,box-shadow .16s ease!important}",
    "body.landscape #mp-page .pg:has(>.acts)>.endBtn.hot{background:linear-gradient(180deg,var(--gold2),var(--gold))!important;color:var(--ink)!important;border-color:var(--gold2)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.40),0 5px 0 rgba(23,19,15,.6)!important;text-shadow:none!important;font-weight:700!important}",
    "body.landscape #mp-page .pg:has(>.acts)>.endBtn:active{transform:translateY(3px)!important;box-shadow:inset 0 1px 0 rgba(216,174,85,.20),0 1px 0 rgba(23,19,15,.6)!important}",
    "body.landscape #mp-page .pg:has(>.acts)>.tip{background:linear-gradient(90deg,rgba(36,26,23,.98),rgba(23,19,15,.96))!important;border:1px solid var(--gold)!important;border-left:4px solid var(--red)!important;box-shadow:0 4px 0 rgba(23,19,15,.55)!important;color:var(--paper)!important}",
    "body.landscape #mp-page .pg:has(>.acts)>.sheet{background:linear-gradient(180deg,rgba(36,26,23,.98),rgba(23,19,15,.98))!important;border:1px solid var(--gold)!important;border-top:3px solid var(--gold2)!important;box-shadow:inset 0 1px 0 rgba(216,174,85,.30),0 -10px 32px rgba(23,19,15,.75)!important;color:var(--paper)!important}",
    "body.landscape #mp-page .pg:has(>.acts)>.sheet .shTop{border-bottom:1px solid rgba(184,137,47,.55)!important;padding-bottom:12px!important}",
    "body.landscape #mp-page .pg:has(>.acts)>.sheet .shN{color:var(--gold2)!important;font-family:\"Songti SC\",\"STSong\",\"SimSun\",serif!important;font-size:22px!important;text-shadow:0 1px 0 rgba(23,19,15,.55)!important}",
    "body.landscape #mp-page .pg:has(>.acts)>.sheet .shTag{color:var(--paper)!important;background:rgba(166,56,43,.22)!important;border:1px solid var(--red)!important;padding:3px 10px!important}",
    "body.landscape #mp-page .pg:has(>.acts)>.sheet .shD{color:var(--paper)!important;font-size:16px!important;line-height:1.6!important;text-shadow:0 1px 2px rgba(23,19,15,.8)!important}",
    "body.landscape #mp-page .pg:has(>.acts)>.sheet .shWhy{background:linear-gradient(90deg,rgba(166,56,43,.22),rgba(23,19,15,.72))!important;border-left:4px solid var(--red)!important;border-top:1px solid rgba(184,137,47,.28)!important;color:var(--paper)!important;font-size:14px!important;line-height:1.55!important}",
    "body.landscape #mp-page .pg:has(>.acts)>.sheet .shBtn{background:linear-gradient(180deg,var(--gold2),var(--gold))!important;color:var(--ink)!important;border:1px solid var(--ink)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.35),0 4px 0 rgba(23,19,15,.55)!important;font-weight:700!important;transition:transform .16s ease,box-shadow .16s ease!important}",
    "body.landscape #mp-page .pg:has(>.acts)>.sheet .shBtn.ghost{background:linear-gradient(180deg,#2b211c,#17130f)!important;color:var(--paper)!important;border:1px solid var(--gold)!important;box-shadow:inset 0 1px 0 rgba(216,174,85,.24),0 4px 0 rgba(23,19,15,.55)!important}",
    "body.landscape #mp-page .pg:has(>.acts)>.sheet .shBtn:active{transform:translateY(3px)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.22),0 1px 0 rgba(23,19,15,.55)!important}",
    "body.landscape #mp-page .pg:has(>.acts)>.sheet .hi{background:linear-gradient(180deg,#2b211c,#17130f)!important;border:1px solid rgba(184,137,47,.35)!important;box-shadow:0 3px 0 rgba(23,19,15,.55)!important;padding:12px 14px!important}",
    "body.landscape #mp-page .pg:has(>.acts)>.sheet .hi.can{border-color:var(--gold)!important;box-shadow:inset 0 1px 0 rgba(216,174,85,.25)!important}",
    "body.landscape #mp-page .pg:has(>.acts)>.sheet .hi.got{opacity:.52!important}",
    "body.landscape #mp-page .pg:has(>.acts)>.sheet .hiN{color:var(--gold2)!important;font-size:16px!important}",
    "body.landscape #mp-page .pg:has(>.acts)>.sheet .hiP{color:var(--gold2)!important}",
    "body.landscape #mp-page .pg:has(>.acts)>.sheet .hiP.got{color:var(--muted)!important}",
    "body.landscape #mp-page .pg:has(>.acts)>.sheet .hiEff{color:var(--paper3)!important;font-size:14px!important}",
    "body.landscape #mp-page .pg:has(>.acts)>.sheet .hiD{color:var(--paper2)!important;font-size:14px!important}",
    "body.landscape #mp-page .pg:has(>.acts)>.sheet .hiShort{color:var(--red2)!important;font-size:14px!important}",
    "body.landscape #mp-page .pg:has(>.acts)>.momoSheet{background:linear-gradient(180deg,rgba(36,26,23,.98),rgba(23,19,15,.98))!important;border:1px solid var(--gold)!important;border-top:3px solid var(--gold2)!important;box-shadow:inset 0 1px 0 rgba(216,174,85,.30),0 -10px 32px rgba(23,19,15,.75)!important;color:var(--paper)!important}",
    "body.landscape #mp-page .pg:has(>.acts)>.momoSheet .msK{color:var(--gold2)!important}",
    "body.landscape #mp-page .pg:has(>.acts)>.momoSheet .msN{color:var(--paper)!important;font-family:\"Songti SC\",\"STSong\",\"SimSun\",serif!important}",
    "body.landscape #mp-page .pg:has(>.acts)>.momoSheet .msTx{color:var(--paper2)!important}",
    "body.landscape #mp-page .pg:has(>.acts)>.momoSheet .msNote{border-top:1px solid rgba(184,137,47,.35)!important;color:var(--paper2)!important}",
    "body.landscape #mp-page .pg:has(>.acts)>.momoSheet .msBtn{background:linear-gradient(180deg,var(--gold2),var(--gold))!important;color:var(--ink)!important;border:1px solid var(--ink)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.35),0 4px 0 rgba(23,19,15,.55)!important;font-weight:700!important}",
    "body.landscape #mp-page .pg:has(>.acts)>.mask{background:rgba(23,19,15,.78)!important}",
    "body.landscape #mp-page .pg:has(>.acts)>.tip{position:absolute!important;left:640px!important;right:auto!important;top:572px!important;bottom:auto!important;width:600px!important;max-width:none!important;height:28px!important;min-height:0!important;padding:5px 14px!important;box-sizing:border-box!important;border-image:none!important;overflow:hidden!important;white-space:nowrap!important;text-overflow:ellipsis!important;font-size:14px!important;line-height:18px!important;z-index:6!important}",
    "body.landscape #mp-page .guide .gBtns .gSkip,body.landscape #mp-page .guide .gBtns .gNext{display:flex!important;align-items:center!important;justify-content:center!important;line-height:1!important;text-align:center!important;padding:0!important;box-sizing:border-box!important}",
    "body.landscape #mp-page .guide .gBtns .gSkip{letter-spacing:2px!important;font-size:14px!important}",
    "body.landscape #mp-page .guide .gBtns .gNext{letter-spacing:2px!important;font-size:16px!important}",
    "body.landscape #mp-page .ovl:has(.betCard) .betOpt .betV{color:var(--paper)!important}",
    "body.landscape #mp-page .ovl:has(.betCard) .betOpt.on .betV{color:var(--ink)!important}",
    "body.landscape #mp-page .pg>.hud .goalRow{display:flex!important;flex-direction:column!important;align-items:flex-end!important;justify-content:center!important;height:100%!important;max-width:340px!important;overflow:hidden!important}",
    "body.landscape #mp-page .pg>.hud .goalV{font-size:14px!important;line-height:1.25!important;max-width:320px!important;white-space:normal!important;overflow:hidden!important;text-overflow:ellipsis!important}",
    "body.landscape #mp-page .pg>.hud .fgTag{font-size:14px!important;line-height:1.2!important;margin-right:4px!important;padding:1px 4px!important}",
    "body.landscape #mp-page .pg>.hud .debtRow{display:flex!important;align-items:center!important;white-space:nowrap!important;font-size:14px!important}",
    "body.landscape #mp-page .pg>.hud .debtV,body.landscape #mp-page .pg>.hud .debtU{font-size:16px!important;line-height:1.2!important}",
    "body.landscape #mp-page .pg:has(>.acts)>.mask{background:rgba(23,19,15,.65)!important}",
    "body.landscape #mp-page .ovl>.chCard{zoom:1!important;width:100%!important;max-width:none!important;height:100%!important;left:0!important;top:0!important;margin:0!important}",
    "body.landscape #mp-page .ovl>.chCard .chImg{width:100%!important;height:100%!important;object-fit:cover}",
    "body.landscape #mp-page .ovl>.chCard .chCap{left:48px!important;bottom:39%!important}",
    "body.landscape #mp-page .ovl>.chCard .chNo{font-size:22px!important}",
    "body.landscape #mp-page .ovl>.chCard .chNm{font-size:52px!important}",
    "body.landscape #mp-page .wrap::before{height:112px!important;background:linear-gradient(180deg,rgba(23,19,15,.86) 0%,rgba(23,19,15,.52) 62%,rgba(23,19,15,0) 100%)!important}",
    "body.landscape #mp-page .wrap::after{height:204px!important;background:linear-gradient(0deg,rgba(23,19,15,.90) 0%,rgba(23,19,15,.58) 58%,rgba(23,19,15,0) 100%)!important}",
    "#ls-set:hover{background:rgba(216,174,85,.20);border-color:#D8AE55}",
    "#ls-set:active{background:rgba(216,174,85,.32)}",
    "body.landscape.ls-in-set #ls-set{display:none}",
    ".endlessRow{display:none!important}",
    "body.landscape.ls-in-duel #ls-set{display:none}",
    "#ls-endless:hover{background:rgba(216,174,85,.20);border-color:#D8AE55}",
    "#ls-endless:active{background:rgba(216,174,85,.32)}",
    "#ls-pause{position:fixed;left:0;top:0;right:0;bottom:0;z-index:9000;display:flex;align-items:center;justify-content:center;background:rgba(12,9,7,.94);-webkit-backdrop-filter:blur(2px);backdrop-filter:blur(2px)}",
    "#ls-pause .lp-card{width:420px;padding:26px 30px 22px;box-sizing:border-box;background:#23272B;border:1px solid #D8AE55;box-shadow:0 12px 48px rgba(0,0,0,.6);text-align:center;font-family:\"PingFang SC\",\"Microsoft YaHei\",sans-serif}",
    "#ls-pause .lp-k{font-size:13px;line-height:20px;letter-spacing:5px;color:#D8AE55}",
    "#ls-pause .lp-t{margin-top:6px;font-size:24px;line-height:34px;letter-spacing:3px;color:#F2E6CA}",
    "#ls-pause .lp-d{margin:10px 0 20px;font-size:13px;line-height:22px;letter-spacing:.5px;color:#C9C1B2}",
    "#ls-pause .lp-btn{display:block;width:100%;height:44px;margin-top:10px;box-sizing:border-box;font:16px/42px \"PingFang SC\",\"Microsoft YaHei\",sans-serif;letter-spacing:3px;cursor:pointer;color:#17130F;background:#D8AE55;border:1px solid #17130F;-webkit-user-select:none;user-select:none}",
    "#ls-pause .lp-btn:hover{background:#E5C072}",
    "#ls-pause .lp-btn.ghost{color:#D8AE55;background:transparent;border:1px solid rgba(216,174,85,.66)}",
    "#ls-pause .lp-btn.ghost:hover{background:rgba(216,174,85,.16)}",
    "#ls-pause .lp-foot{margin-top:12px;font-size:12px;line-height:18px;letter-spacing:.5px;color:#8D9398}",
    "body.landscape #mp-page .ovl:has(.ledger) *{font-size:16px!important;line-height:22px!important}",
    "body.landscape #mp-page .ovl:has(.ledger) .debtAfter .daN{font-size:40px!important;line-height:46px!important}",
    "body.landscape #mp-page .ovl:has(.ledger) .rank{font-size:20px!important;line-height:54px!important}",
    "body.landscape #mp-page .ovl:has(.ledger) .outc .outcD,body.landscape #mp-page .ovl:has(.ledger) .goalBox .gbK,body.landscape #mp-page .ovl:has(.ledger)>.rs-mid>.needle .ndTx,body.landscape #mp-page .ovl:has(.ledger)>.rs-mid>.needle .ndIt,body.landscape #mp-page .ovl:has(.ledger)>.rs-right .kcard .kl,body.landscape #mp-page .ovl:has(.ledger)>.rs-right>.myline,body.landscape #mp-page .ovl:has(.ledger) .rs-right>.achNew>.an{font-size:16px!important;line-height:22px!important}",
    "body.landscape #mp-page .ovl:has(.ledger)>.rs-right>.acts>.btn{height:44px!important;line-height:42px!important}",
    "body.landscape #mp-page .ovl:has(.ledger)>.rs-right>.acts>.actShare{height:44px!important;line-height:44px!important}",
    "body.landscape #mp-page .ovl:has(.ledger)>.rs-right>.acts>.actRow>.act{height:44px!important;line-height:44px!important}",
    "body.landscape #mp-page .ovl:has(.ledger)>.rs-right{grid-template-columns:minmax(0,1.2fr) minmax(0,.8fr) 340px}",
    "body.landscape #mp-page .ovl:has(.ledger)>.rs-right>.acts>.actRow>.act{white-space:nowrap}",
    "body.landscape #mp-page .ovl:has(.ledger)>.rs-right>.learnTip{min-height:44px!important;display:flex!important;align-items:center}",
    "body.landscape #mp-page .ovl:has(.betCard) .betOpt{min-height:44px!important}",
    "body.landscape #mp-page .pg>.intent .ask{min-height:44px!important;display:inline-flex!important;align-items:center}",
    "body.landscape #mp-page .dlgTools .vsw{min-height:44px!important;display:inline-flex!important;align-items:center}",
    "body.landscape #mp-page .pg:has(.chHead)>.list .fHead{min-height:44px!important}",
  ].join('\n');

  /* ══════════════ B28-2 · 设置入口 / 暂停遮罩 ══════════════
     为什么这两样长在这一层：它们是「宽屏壳」的配件 ——
     小程序没有键盘、封面页也放不下第二排链接；而桌面/Steam 才是需要
     设置入口和 Esc 暂停的地方。横屏层本来就只在宽屏启用，放这儿刚好只在
     该出现的时候出现，一行都不用改 mp 页面。

     🔴 Esc 只能有一个主人。
     web/pc.js 在 window 的**捕获阶段**占了 Esc（开它的快捷设置面板）。
     页面里再挂一个 document 监听，一次按键会同时「开面板 + 暂停」；
     捕获永远先跑，页面想抢也抢不到。所以这里把战斗中的 Esc/P 截下来
     （stopImmediatePropagation），面板不会开，暂停照常发生；
     不在战斗里就什么都不做，Esc 还是原来的「开快捷面板」。 */
  var HOST = null;
  function host() {
    if (!HOST) { try { HOST = global.__MP_HOST__ || null; } catch (e) { HOST = null; } }
    return HOST;
  }
  /* getPages() 返回的是**活栈**（同一个数组），只读不 pop —— 改了它页面就没了。 */
  function topPage() {
    var h = host();
    if (!h) return null;
    try {
      var st = h.getPages();
      return st && st.length ? st[st.length - 1] : null;
    } catch (e) { return null; }
  }
  function pathOf(p) { return p ? String(p.__path || p.route || '') : ''; }
  function isDuel(p) { return /pkgGame\/pages\/duel\/duel/.test(pathOf(p)); }
  function isSet(p) { return /pages\/settings\/settings/.test(pathOf(p)); }
  /* 封面：只有这一页该露出「无尽」入口（战斗中不需要，那会让人分心） */
  function isHome(p) { return /^\/?pages\/index\/index$/.test(pathOf(p)); }

  /* ---- 右上角「设置」入口（44×44 起，鼠标和手指都够得着） ---- */
  var entry = null;
  function mountEntry() {
    if (entry || !doc.body) return;
    entry = doc.createElement('div');
    entry.id = 'ls-set';
    entry.setAttribute('role', 'button');
    entry.setAttribute('tabindex', '0');
    entry.textContent = '设 置';
    entry.addEventListener('click', function () {
      var h = host();
      if (!h) return;
      /* 🔴 战斗中先进暂停再进设置：直接推页面的话，回合计时还在走，
         玩家一边翻设置一边被对面出牌 —— 这是坑。先 onPause() 把舞台时间冻住，
         设置页盖上去之后遮罩自己会收起来（sync 只看栈顶），回来还是暂停态。 */
      var p = topPage();
      if (p && isDuel(p) && p.data && !p.data.paused && typeof p.onPause === 'function') {
        try { p.onPause(); } catch (e) {}
      }
      try { h.Router.push('/pages/settings/settings', 'push'); } catch (e) {}
      sync();
    });
    doc.body.appendChild(entry);
  }

  /* ---- 「无尽」入口（只在封面） ----
     点它直接调封面页自己的 onEndless()，不在这里重写一遍跳转：
     种子要现抽、开场没看过要先看开场 —— 那两条规则只该有一个实现。 */
  var eEntry = null;
  function mountEndless() {
    if (eEntry || !doc.body) return;
    eEntry = doc.createElement('div');
    eEntry.id = 'ls-endless';
    eEntry.setAttribute('role', 'button');
    eEntry.setAttribute('tabindex', '0');
    eEntry.textContent = '无 尽 · 轮 转';
    eEntry.addEventListener('click', function () {
      var p = topPage();
      if (p && typeof p.onEndless === 'function') {
        try { p.onEndless(); } catch (e) {}
      }
      sync();
    });
    doc.body.appendChild(eEntry);
  }

  /* ---- 暂停遮罩 ---- */
  var mask = null;
  function hideMask() {
    if (mask && mask.parentNode) mask.parentNode.removeChild(mask);
    mask = null;
  }
  function showMask(p) {
    if (!doc.body) return;
    if (!mask) {
      mask = doc.createElement('div');
      mask.id = 'ls-pause';
      /* 自检脚本按 .pauseMask 找它 —— 类名别改 */
      mask.className = 'pauseMask';
      mask.innerHTML =
        '<div class="lp-card">' +
        '  <div class="lp-k">P A U S E D</div>' +
        '  <div class="lp-t">先歇一会儿</div>' +
        '  <div class="lp-d">手牌压住了，时间也停住。回来接着算，' +
        '这一夜不会因为你歇口气就变难。</div>' +
        '  <div class="lp-btn lp-go">继 续</div>' +
        '  <div class="lp-btn ghost lp-set">设 置</div>' +
        '  <div class="lp-btn ghost lp-home">回 标 题</div>' +
        '  <div class="lp-foot">Esc 或 P 继续 · 这一夜还没记账</div>' +
        '</div>';
      /* 点卡片外面不倒计时、不恢复：误触就把遮罩点掉了，等于没暂停 */
      mask.addEventListener('mousedown', function (e) {
        if (e.target === mask) e.stopPropagation();
      });
      mask.querySelector('.lp-go').addEventListener('click', function () {
        var pg = currentPausedPage();
        if (pg && typeof pg.onResume === 'function') pg.onResume();
        sync();
      });
      mask.querySelector('.lp-set').addEventListener('click', function () {
        var h = host();
        if (!h) return;
        try { h.Router.push('/pages/settings/settings', 'push'); } catch (e) {}
        sync();
      });
      mask.querySelector('.lp-home').addEventListener('click', function () {
        var pg = currentPausedPage();
        if (pg && typeof pg.onPauseHome === 'function') pg.onPauseHome();
        hideMask();
        sync();
      });
      doc.body.appendChild(mask);
    }
    return mask;
  }
  /* 只在栈顶还停在同一场战斗时才认它的暂停状态 */
  function currentPausedPage() {
    var p = topPage();
    return (p && isDuel(p)) ? p : null;
  }

  var lastPaused = null;
  function sync() {
    var p = topPage();
    var paused = !!(p && isDuel(p) && p.data && p.data.paused);
    if (paused) { if (!mask) showMask(p); }
    else if (mask) hideMask();
    lastPaused = paused;
    if (doc.body) {
      doc.body.classList.toggle('ls-in-set', !!isSet(p));
      doc.body.classList.toggle('ls-in-duel', !!(p && isDuel(p)));
      doc.body.classList.toggle('ls-in-home', !!isHome(p));
    }
  }

  /* ---- 键盘：战斗中 Esc / P = 暂停 / 继续 ---- */
  function onKey(e) {
    var k = e && e.key;
    if (k !== 'Escape' && k !== 'p' && k !== 'P') return;
    var p = topPage();
    if (!isDuel(p) || !p || typeof p.onPause !== 'function') return;
    e.preventDefault();
    /* 连 pc.js 的捕获监听一起挡掉：一次按键只做一件事 */
    if (e.stopImmediatePropagation) e.stopImmediatePropagation();
    else e.stopPropagation();
    p.onPause();
    sync();
  }

  function inject() {
    var s = doc.createElement('style');
    s.id = 'wxss-landscape';
    s.textContent = CSS;
    doc.head.appendChild(s);
  }

  /* B53e：首屏用不到的那 497 条规则（82KB）不在这条任务里解析/匹配。
     等首帧画完再补：第一次 DOM 变化（切页、开弹层）或 1.5s 兜底时注入，
     样式表在那一页真正布局之前就已经在 <head> 里了。 */
  var lazyOn = false;
  function injectLazy(why) {
    if (lazyOn) return;
    lazyOn = true;
    try { global.__MP_LANDSCAPE_LAZY__ = { why: why || '?', at: Math.round(global.performance.now()) }; } catch (e) {}
    var s = doc.createElement('style');
    s.id = 'wxss-landscape-lazy';
    s.textContent = CSS_LAZY;
    doc.head.appendChild(s);
  }
  function armLazy() {
    /* 只在「真的要离开首屏」时补：第一次按下/按键，或路由变了。
       不在任意 DOM 变化时补 —— pc.js 的角标也会改 DOM，那会把 82KB
       的解析又拽回首屏后 120ms 的任务里（实测 4× 下多出 80ms）。 */
    var target = doc.body || doc.documentElement;
    if (target) {
      var fire = function (e) { injectLazy(e.type); };
      ['pointerdown', 'keydown', 'touchstart'].forEach(function (t) {
        target.addEventListener(t, fire, { once: true, capture: true });
      });
    }
    if (global.MutationObserver) {
      var bootRoute = pathOf(topPage());
      var mo = new global.MutationObserver(function () {
        if (pathOf(topPage()) !== bootRoute) {
          injectLazy('route:' + bootRoute + '>' + pathOf(topPage()));
          if (mo.disconnect) mo.disconnect();
        }
      });
      mo.observe(doc.documentElement, { childList: true, subtree: true, attributes: true });
    } else {
      injectLazy();
    }
  }

  /* 在 host.js 的 boot() 之前跑：先判宽屏、先设 STAGE 尺寸。 */
  apply();
  inject();
  /* 延迟样式等首帧之后再挂，别在首屏这条任务里触发 */
  global.requestAnimationFrame(function () {
    global.setTimeout(armLazy, 120);
  });
  /* apply() 在「宽屏/旋转状态没变」时会早退，decorate 也就不会再跑；
     入口要一直挂着，所以单独挂一次。host 还没起、body 还没出来时挂不上，
     用一轮 rAF/超时补挂（最多 4 秒，之后交给 sync 的定时器）。 */
  var tries = 0;
  (function bootEntry() {
    if (!doc.body) { if (tries++ < 40) setTimeout(bootEntry, 100); return; }
    mountEntry();
    mountEndless();
    sync();
  })();
  /* 暂停状态是页面里的 data，横屏层拿不到事件，只能低频轮询；
     120ms 足够跟上手指，又不至于跟 30fps 的舞台循环抢时间。 */
  setInterval(function () { try { sync(); } catch (e) {} }, 120);
  global.addEventListener('keydown', onKey, true);
  global.addEventListener('resize', apply);
})(window);
