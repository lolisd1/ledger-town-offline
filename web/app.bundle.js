/* 自动生成，别手改 —— 改的是 mp/ 下的源码，然后 node tools/build-web.mjs
   生成方式：node tools/build-web.mjs（可复现构建，不写时间戳） */
window.__MP__ = { appJson: {"pages":["pages/index/index","pages/intro/intro","pages/glossary/glossary","pages/traps/traps","pages/archive/archive","pages/saves/saves","pages/settings/settings"],"subPackages":[{"root":"pkgGame","name":"game","pages":["pages/duel/duel","pages/day/day"]}],"preloadRule":{"pages/index/index":{"network":"all","packages":["game"]}},"window":{"navigationStyle":"custom","backgroundColor":"#0b0810","backgroundTextStyle":"dark"},"style":"v2","sitemapLocation":"sitemap.json","lazyCodeLoading":"requiredComponents"}, pages: {}, pageOrder: ["pages/index/index","pages/intro/intro","pages/glossary/glossary","pages/traps/traps","pages/archive/archive","pages/saves/saves","pages/settings/settings","pkgGame/pages/duel/duel","pkgGame/pages/day/day"] };

/* 🔴 必须惰性：__def 只登记，__req 才执行。
   nights.js 引了 traps.js（字母序在后），立即执行会当场抛 module not found ——
   而那个错看起来像「文件没打进包」。顺带一个好处：循环引用和 node 行为一致。 */
var __defs = Object.create(null);
var __cache = Object.create(null);
function __def(n, fn){ __defs[n] = fn; }
function __req(k){
  if (__cache[k]) return __cache[k].exports;
  var fn = __defs[k];
  if (!fn) throw new Error('module not found: ' + k);
  var m = __cache[k] = { exports: {} };
  fn(m, m.exports, __req);
  return m.exports;
}

__def('app', function(module, exports, require){
  var __appConf = null;
  var App = function(c){ __appConf = c; };
  const VERSION = require('lib/version');
const ST = require('lib/store');
const I18N = require('lib/i18n');
const NIGHTS = require('lib/nights');
const ASC = require('lib/ascension');
const SG = require('lib/saveguard');
const SAVE_VER = 5;
const SAMPLE_FIELDS = ['runId', 'ver', 'mode', 'cycle', 'seed', 'ascension',
  'nights', 'totalMs', 'nightMs', 'endedBy', 'deaths', 'finalChapter', 'cards', 'lang'];

function sumPaid(m) {
  let s = 0;
  for (const k in (m || {})) {
    const v = Math.round(Number(m[k]) || 0);
    if (v > 0) s += v;
  }
  return s;
}

function migrateSave(f, ver) {
  const src = f || {};
  const oldVer = Math.round(Number(src.saveVer) || 0);
  const defaults = {
    introDone: false, night: 1, cash: 8000, cred: 42,
    clearedNight: 0, paidNight: 0, rentPaidTotal: 0,
    paidByNight: {}, padByNight: {},
    savedUsed: false, picked: '', chapterDone: false,
    lend: 0, lentTotal: 0,
    seed: 0,
    playtime: { mode: 'season', cycle: 1, runMs: 0, nightMs: [], totalMs: 0, endedBy: '' },
    ngSeen: 0,
    endlessBest: 0,
    runId: ''
  };
  const out = Object.assign({}, defaults, src);

  if (oldVer < 3) {
    const t = Math.max(0, Math.round(Number(src.rentPaidTotal) || 0));
    out.paidByNight = t > 0 ? { 3: Math.min(3000, t) } : {};
    delete out.padByNight;
    out.padByNight = {};
  }
  if (oldVer < 4) {
    const hadSave = src.saveVer !== undefined && src.saveVer !== null && src.saveVer !== '';
    out.curveBase = hadSave ? 3 : 4;
  } else if (!out.curveBase) {
    out.curveBase = 4;
  }
  if (!out.paidByNight || typeof out.paidByNight !== 'object') out.paidByNight = {};
  if (!out.padByNight || typeof out.padByNight !== 'object') out.padByNight = {};

  {
    const pt = (out.playtime && typeof out.playtime === 'object') ? out.playtime : {};
    out.playtime = {
      mode: typeof pt.mode === 'string' && pt.mode ? pt.mode : 'season',
      cycle: Math.max(1, Math.round(Number(pt.cycle) || Number(out.cycle) || 1)),
      runMs: Math.max(0, Math.round(Number(pt.runMs) || 0)),
      nightMs: Array.isArray(pt.nightMs) ? pt.nightMs : [],
      totalMs: Math.max(0, Math.round(Number(pt.totalMs) || 0)),
      endedBy: typeof pt.endedBy === 'string' ? pt.endedBy : ''
    };
  }
  if (typeof out.ngSeen !== 'number' || !isFinite(out.ngSeen)) out.ngSeen = 0;
  if (typeof out.endlessBest !== 'number' || !isFinite(out.endlessBest) || out.endlessBest < 0) {
    out.endlessBest = 0;
  }

  out.rentPaidTotal = sumPaid(out.paidByNight);
  out.saveVer = ver;
  return out;
}

App({
  globalData: {
    appName: '账簿小镇',
    ver: VERSION.label,
    build: VERSION.build,
    saveVer: SAVE_VER,
    saveKey: 'lt-save-v1',
    slot: 1,
    lang: 'zh',
    migrated: '',
    flags: {}
  },

  migrateSave: migrateSave,
  sumPaid: sumPaid,
  SAMPLE_FIELDS: SAMPLE_FIELDS,

  exportSample() {
    const f = this.globalData.flags || {};
    const PT = (f.playtime && typeof f.playtime === 'object') ? f.playtime : {};
    const runId = f.runId || ('r' + Date.now().toString(36) + '-' + (this.globalData.slot || 1));
    const sample = {
      runId: runId,
      ver: VERSION.label,
      mode: typeof PT.mode === 'string' && PT.mode ? PT.mode : 'season',
      cycle: Math.max(1, Math.round(Number(f.cycle) || 1)),
      seed: Math.round(Number(f.seed) || 0),
      ascension: ASC.level(),
      nights: Math.max(0, Math.round(Number(f.clearedNight) || 0)),
      totalMs: Math.max(0, Math.round(Number(PT.totalMs) || 0)),
      nightMs: Array.isArray(PT.nightMs) ? PT.nightMs.slice() : [],
      endedBy: typeof PT.endedBy === 'string' ? PT.endedBy : '',
      deaths: Math.max(0, Math.round(Number(f.deaths) || 0)),
      finalChapter: NIGHTS.chapterOf(Math.max(1, Math.round(Number(f.night) || 1))).ch,
      cards: Array.isArray(f.cards) ? f.cards.slice() : [],
      lang: this.globalData.lang || 'zh'
    };
    if (!f.runId) { try { this.save({ runId: runId }); } catch (e) {} }
    return sample;
  },

  onLaunch() {
    let sys = {};
    try {
      sys = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
    } catch (e) {
      sys = {};
    }
    this.globalData.sys = sys;
    let lang = 'zh';
    try { lang = I18N.boot(); } catch (e) {}
    this.globalData.lang = lang;
    let b = { slot: 1, migrated: false, reason: '' };
    try { b = ST.boot(); } catch (e) {}
    this.globalData.slot = b.slot;
    this.globalData.migrated = b.migrated ? 'legacy->s1' : b.reason;
    this.globalData.flags = this.readSlot();
    this.writeFlags(this.globalData.flags);
  },

  readSlot(n) {
    if (typeof n === 'number') ST.setSlot(n);
    let f = {};
    try {
      const g = SG.read(ST.keyOf(this.globalData.saveKey));
      f = g.value || {};
      if (f && f._sg !== undefined) { f = Object.assign({}, f); delete f._sg; }
      this.globalData.saveGuard = { recovered: !!g.recovered, reason: g.reason || '' };
    } catch (e) {
      f = {};
      this.globalData.saveGuard = { recovered: false, reason: 'read-exception' };
    }
    return migrateSave(f, SAVE_VER);
  },

  writeFlags(f) {
    this.globalData.flags = f;
    try { SG.write(ST.keyOf(this.globalData.saveKey), f); }
    catch (e) { /* 存储满了也不该把游戏搞崩 */ }
  },

  switchSlot(n) {
    const s = ST.setSlot(n);
    this.globalData.slot = s;
    const f = this.readSlot();
    this.writeFlags(f);
    return f;
  },

  slotList() {
    try { return ST.allSlots(); } catch (e) { return []; }
  },

  save(patch) {
    const f = Object.assign({}, this.globalData.flags, patch || {}, {
      saveVer: SAVE_VER,
      savedAt: Date.now()
    });
    f.rentPaidTotal = sumPaid(f.paidByNight);
    this.writeFlags(f);
  }
});

  module.exports = __appConf;
});

__def("lib/achieve", function(module, exports, require){
var ST = require('lib/store');

var KEY = 'lt-ach-v1';

var LIST = [
  { id: 'first-break', n: '第一笔算穿', d: '你在柜台上把一笔账算穿了。名字是后来才有的。', ch: 1 },
  { id: 'bet-3', n: '押准三回', d: '动手之前押的那句话，账本认了三次。', ch: 1 },
  { id: 'no-ask', n: '没问墨墨', d: '有一整夜，你没让任何人替你先看一眼。', ch: 1 },
  { id: 'clean-night', n: '抽屉没瘪', d: '一夜过去，铺子的钱没少。', ch: 1 },
  { id: 'keep-cred', n: '名声还在', d: '一夜打完，街上的信任还守在三十以上。', ch: 2 },
  { id: 'chapter-1', n: '撑过第一月', d: '欠条的头期交上了，铺子还在。', ch: 1 },
  { id: 'book-8', n: '八笔都认得', d: '知识手册里那些真账，你一笔不落都算穿过。', ch: 8 },
  { id: 'ng-2', n: '又开一轮', d: '账魇换了规矩，你还是把门打开了。', ch: 0 }
];

function load() {
  try {
    var a = ST.get(KEY);
    return Array.isArray(a) ? a : [];
  } catch (e) { return []; }
}

function save(ids) {
  try { ST.set(KEY, ids || []); } catch (e) {}
}

function has(id) { return load().indexOf(id) >= 0; }

function unlock(ids) {
  var cur = load();
  var got = [];
  var list = Array.isArray(ids) ? ids : [ids];
  for (var i = 0; i < list.length; i++) {
    if (!list[i] || cur.indexOf(list[i]) >= 0) continue;
    if (!byId(list[i])) continue;
    cur.push(list[i]);
    got.push(list[i]);
  }
  if (got.length) save(cur);
  return got;
}

function byId(id) {
  for (var i = 0; i < LIST.length; i++) if (LIST[i].id === id) return LIST[i];
  return null;
}

function fromResult(res, st, opt) {
  var o = opt || {};
  var out = [];
  if (!res || res.failed) return out;
  if ((res.needleCount || 0) > 0) out.push('first-break');
  if (res.recon && res.recon.ok) {
    if ((o.betOkTotal || 0) >= 3) out.push('bet-3');
  }
  if (o.noAsk) out.push('no-ask');
  if (o.cashNeverDown) out.push('clean-night');
  if ((o.credAfter || 0) >= 30) out.push('keep-cred');
  if ((o.clearedNight || 0) >= 3) out.push('chapter-1');
  if (st && st.total > 0 && st.done >= st.total) out.push('book-8');
  if ((o.cycle || 0) >= 2) out.push('ng-2');
  return out;
}

function view() {
  var got = load();
  return {
    list: LIST.map(function (a) {
      return { id: a.id, n: a.n, d: a.d, ch: a.ch, got: got.indexOf(a.id) >= 0 };
    }),
    got: got.length,
    total: LIST.length
  };
}

module.exports = {
  KEY: KEY, LIST: LIST,
  load: load, save: save, has: has, unlock: unlock, byId: byId,
  fromResult: fromResult, view: view
};

});

__def("lib/ascension", function(module, exports, require){
var KEY = 'lt-ascension';
var NAMES = ['起手', '加息', '复利', '滚利', '加押', '重注', '紧手', '薄利', '硬账', '夹账',
  '围账', '死账', '孤注', '破釜', '沉舟', '断供', '逼仓', '抽银', '锁账', '拆借',
  '空账', '倒账', '清盘', '无底', '封账'];

var LEVELS = [];
for (var i = 0; i < 25; i++) {
  LEVELS.push({
    lv: i,
    name: NAMES[i],
    mods: {
      hpPlus: i,                       // 敌血 +i（每级 1）
      goalPct: Math.floor(i / 2) * 0.05, // 门槛 +5%（每两级一档）
      rerollMinus: Math.min(2, Math.floor(i / 5)), // 少 1 次重掷（每五级一档，最多 2）
      power: i                         // 紧密排序的等级分
    }
  });
}

function level() {
  try {
    var v = (typeof wx !== 'undefined' && wx.getStorageSync) ? wx.getStorageSync(KEY) : 0;
    var n = Math.round(Number(v) || 0);
    return Math.max(0, Math.min(24, n));
  } catch (e) { return 0; }
}

function setLevel(v) {
  var n = Math.max(0, Math.min(24, Math.round(Number(v) || 0)));
  try { if (typeof wx !== 'undefined' && wx.setStorageSync) wx.setStorageSync(KEY, n); } catch (e) {}
  return n;
}

function modsOf(v) {
  var n = Math.max(0, Math.min(24, Math.round(Number(v) || 0)));
  return LEVELS[n].mods;
}

function lineOf(v) {
  var n = Math.max(0, Math.min(24, Math.round(Number(v) || 0)));
  return n === 0 ? '' : '进阶 · Lv.' + n + ' ' + LEVELS[n].name;
}

function apply(night, v) {
  var n = Math.max(0, Math.min(24, Math.round(Number(v) || 0)));
  if (!night || n === 0) return night;
  var out = {};
  for (var k in night) if (Object.prototype.hasOwnProperty.call(night, k)) out[k] = night[k];
  out.asc = modsOf(n);
  return out;
}

function scaleNeed(need, pct) {
  var p = Number(pct) || 0;
  if (p <= 0) return need;
  var v = Number(need) * (1 + p);
  return Math.ceil(Math.round(v * 1e6) / 1e6);
}

module.exports = {
  KEY: KEY, LEVELS: LEVELS, NAMES: NAMES,
  level: level, setLevel: setLevel, modsOf: modsOf, lineOf: lineOf, apply: apply,
  scaleNeed: scaleNeed
};

});

__def("lib/cardbook", function(module, exports, require){
var R = require('lib/rules');

var WHY = {
  chaikai: {
    why: '1 费起手就能出：拆一杯的价是本课第一步，不该被气势卡住。16 伤害约等于第 1 夜 70 血的四分之一——三张刚好拆完一单，玩家一回合 3 张的上限正好用满。',
    verify: '真人首夜：不看提示能不能在 2 回合内出这张；若人人第 1 回合就出，说明 1 费太便宜，改 2 费重测。'
  },
  suanzeng: {
    why: '不造成伤害、只抽 1 张并回 2 气势：赠品成本是「多算一步」，不是「多打一下」。回气势保证它不会让自己更缺气势，抽 1 张保证它总有用。\n    （B8/M-01：气势 1 → 2。原来它和 0 费的「再看一眼」逐项相同还贵 1 点，两张同时在手永远该出免费那张 —— 等于这张牌白造。）',
    verify: '统计该牌在手里被打出的比例；若与「再看一眼」差异不足，说明多出的 1 气势没人感知到。'
  },
  zengliang: {
    why: '2 费、14 伤害、抽 1 张：比 1 费的拆开算伤害低，刻意不做上位替代；2 费意味着「这一回合只能出它和一张」。\n    （B8/M-01：+抽 1。同费里「看三张表」伤害更高且穿透，纯数值上它没理由存在 —— 它的轴改成「算完增量，顺手多看一张」。）',
    verify: '对比 chaikai 与 zengliang 的每局出场率，理想 6:4；若一边倒超过 8:2，把 zengliang 伤害调到 16 或 12 重测。'
  },
  shouzhu: {
    why: '1 费减伤 60%：守一次能扛住大单的一击，但守两次会耗尽气势（起手只有 2）。60% 不是「几乎免疫」，留 40% 让疼仍然存在——教学要玩家记住疼，不是躲掉疼。',
    verify: '记录守后仍掉的钱；若为 0，减伤压到 50%。'
  },
  zaikan: {
    why: '0 费、抽 1、气势 +1：信息不该收费。0 费保证任何人都能用，这是「再看一眼」这个动作本身的价值；回 1 气势是为了不惩罚谨慎的人。',
    verify: '看它是否被当成「免费的填充牌」每回合无脑出；若是，把抽牌改成只抽不回气势。'
  },
  suanqing: {
    why: '2 费、13 伤害、无视防备、减伤 15%：变量成本这一课的价值在「穿透」，不在「打得多」；13 比 2 费的看三张表低 5，因为后者还兼着通关钥匙。\n    （B8/M-01：+减伤 15%。同费同穿透的看三张表伤害更高，纯数值上它没理由存在 —— 现在它的差别是「算清了，这一下也躲得开一点」。）',
    verify: '在有 guard 的夜次统计它的收益；若与不穿透的牌无差别，说明 guard 太低，调 guard 而不是调这张牌。'
  },
  pingju: {
    why: '1 费减伤 35% + 清 1 标记 + 抽 1 张：书面确认只挡一点，但它能把「模糊条款」划掉——真正的收益是把账变清楚，不是免打。\n    （B8/M-01：+抽 1。第七章解锁的「只留一本」同效果、减伤更高，把它按死；留凭据的收益本来就该是「手里多一份材料」。）',
    verify: '问玩家「这张牌你拿它挡伤害还是划标记」；若八成说是挡伤害，文案要改。'
  },
  buzhe: {
    why: '2 费、直接结束这一夜、收入 0：走开是有代价的。它不该是「打不过就按」的逃生键，而是「算完发现不该接」的确认键。',
    verify: '记录使用时的收入与结局；若玩家用它规避失败，说明代价还不够，考虑记一次信用损失（先 playtest 再定）。'
  },
  dingxian: {
    why: '1 费、无视防备、伤害 12：盯现金比盯利润更直接。\n    （B8/M-01：15 伤 → 12 伤 + 穿透。原来它被第一章的拆开算（伤害更高、同费）逐项压过，玩家打到第二章发现自己最该用的那张是废牌 —— 现在它的轴是「绕开防备」，和拆开算的「纯伤害」分开算。）',
    verify: '第二章三夜的出场率应高于第一章；若没差别，说明夜次文案没让玩家意识到换了个要盯的数。'
  },
  dingshou: {
    why: '1 费减伤 50% + 气势 +1：先收定金既挡风险又回气，是本章最划算的一手——代价是它不造成伤害，不能靠它赢，只能靠它活。',
    verify: '统计打出后两回合内的胜率；若高于直接进攻，减伤压到 40%。'
  },
  buzhaijie: {
    why: '2 费减伤 45% + 清标记：断掉借新还旧比收定金难，所以要 2 费；减伤低于 dingshou（先收定金，1 费 50%），因为它的核心收益是清标记而不是硬挡。\n    （B8/M-01：40% → 45%。它 2 费，「只留一本」1 费同效果且减伤更高，把两费的按死了 —— 多付一点气势，就得挡得更多。）',
    verify: '看 players 是否在借新还旧那一夜用它；若不用，说明 trap 的 sign 没让人看出「又借了一次」。'
  },
  xieqing: {
    why: '1 费减伤 50% + 抽 1 张：写清楚验收标准挡的是「做多少、几号交、谁签字」的纠纷，所以挡得住一半；另一半留给现实里的扯皮。\n    （B8/M-01：+抽 1。50% 被 60% 的守住底价、以及「50%+气势」的先收定金两头夹死，加一条抽牌轴它才有出场理由。）',
    verify: '第三~八章每章至少出现一次；若整章没用，条款拼装小样（B1）要先跑通。'
  },
  buqian: {
    why: '2 费减伤 55% + 气势 +1：拒签个人担保是重决定，收益也大。不给伤害是因为拒签本身不赚钱，它只是不让你赔上房子。',
    verify: '记录它在第四夜（个人担保）的出场；若与第三章无差别，说明夜次语义没搭上。'
  },
  suankehu: {
    why: '1 费、12 伤害、抽 1：人的成本要先数清楚才有后面的判断，所以便宜、带抽牌；12 是全场最低伤害，因为它不直接解决账。',
    verify: '看抽到的牌是否被用掉；若常常留在手里，说明「先算客户」没带来后续决策。'
  },
  zhiliuyi: {
    why: '1 费减伤 40% + 清标记：只留一本账，好处是线索不再互相打架，所以清标记；40% 低于写清楚，因为合规不直接挡经营损失。',
    verify: '第七章之后统计标记残留数；若始终为 0，说明这张牌过强或标记生成太少。'
  },
  sanzhang: {
    why: '2 费、18 伤害、无视穿透：看三张表是全季收官的数，应该最重。18 是全场最高，但 2 费且只能一回合出一张，不会变成无脑解。',
    verify: '第八夜胜率若在会打的人里低于七成，先查三表那条雷的 sign 是否可读，不要直接加伤害。'
  },
  beiyong: {
    why: '1 费、伤害 12、减伤 20%：另找一家是「找到第二条路」，不是逃。低费是因为它该在发现没退路的第一时间就能出；真正的收益在叙事上。\n    （B8/M-01：+减伤 20%。纯 12 伤在同费位被三张牌按着打，一个「路」不该只会打人。）',
    verify: '第四夜「没有退路」出现时，玩家是否先想到这张；若要靠提示，说明夜次文案没铺。'
  }
};

function view() {
  var out = [];
  var ids = Object.keys(R.CARDS);
  for (var i = 0; i < ids.length; i++) {
    var id = ids[i], c = R.CARDS[id];
    var w = WHY[id] || { why: '暂无 rationale——这张牌是后加的，补上之前不要调它的数值。', verify: '先记录 20 局出场率再谈改动。' };
    out.push({
      id: id, n: c.n, tag: c.lesson, tx: c.tx,
      cost: c.cost, dmg: c.dmg || 0, block: c.block || 0, draw: c.draw || 0, en: c.en || 0,
      pierce: !!c.pierce, cleanse: !!c.cleanse, flee: !!c.flee,
      why: w.why, verify: w.verify, placeholder: true
    });
  }
  return { list: out, total: out.length, constants: {
    en0: R.EN0, enMax: R.EN_MAX, plays: R.PLAYS_PER_TURN,
    chargeAt: R.CHARGE_AT, cred0: R.CRED0
  } };
}

module.exports = { WHY: WHY, view: view };

});

__def("lib/coach", function(module, exports, require){

var COACH = {
  T1: {
    see: '别急着甩牌。先看它压的是哪一头——价，还是本。',
    broke: '破了。这笔叫薄利多销。它自己真信这句话——这才是最要命的地方。',
    hurt: '疼吧。它一根手指都没碰你，价是你自己按下去的。'
  },
  T1b: {
    see: '白送出去的那杯，也得从库里搬一坛。',
    broke: '破了。这笔叫买二送一。送出去的那份，从来不是白来的。',
    hurt: '送出去那杯，豆子照样吃你的。'
  },
  T1c: {
    see: '客人的腿金贵。你的腿，就不算钱？',
    broke: '破了。这笔叫免配送费。免掉的那样东西，总得有人替它出。',
    hurt: '你跑一趟，柜台就空一趟。这账在腿脚里，不在银柜里。'
  },

  T2: {
    see: '券上写的那个数，未必是你最后收到的数。',
    broke: '破了。这笔叫满减券。减的那几文从谁的抽屉里出，它心里有数。',
    hurt: '门口人越多，抽屉越空。这街上每月都有一出。'
  },
  T2b: {
    see: '半价的那杯，半的是价，不是本。',
    broke: '破了。这笔叫第二杯半价。半的是价，不是本——记住这一句就够。',
    hurt: '第二杯你没收够，豆子一颗都没少。'
  },

  T3: {
    see: '十箱是好事。先问一句：多出来那几箱的本钱，谁先垫。',
    broke: '破了。这笔叫大单八折。它砍的不是价签，是你的利。',
    hurt: '单子越大，垫出去的越多。你叫它生意，我叫它押。'
  },
  T3b: {
    see: '起批量一抬，库里就压着钱。',
    broke: '破了。这笔叫十箱起批。省下来的是单价，押进去的是现钱。',
    hurt: '货压在库里，账面再好看，也换不来今晚的灯油。'
  },

  T4: {
    see: '先看日子：货哪天出门，钱哪天进门。',
    broke: '破了。这叫账期错配：账上赚，抽屉空。',
    hurt: '它没抢你，是你自己垫的钱回不来。'
  },
  T5: {
    see: '单子越大，他让你先掏的那笔越大。',
    broke: '破了。这叫垫资——掏出去的钱不算你的。',
    hurt: '货在仓里，钱在路上，你的抽屉先空了。'
  },
  T6: {
    see: '它借新钱时，先问一句：旧的那笔还了吗？',
    broke: '破了。这叫借新还旧：洞没小，日子挪后了。',
    hurt: '疼在两笔利：一笔没还完，一笔又开始算。'
  },

  T7: {
    see: '翻到收货那页：几号交、几项过、谁签？',
    broke: '破了。这叫验收没写死：「满意」不算数。',
    hurt: '疼在你干得越多，它越有资格说不满意。'
  },
  T8: {
    see: '数一数：这是第几版？工钱涨了吗？',
    broke: '破了。这叫范围蔓延：改一次得算一次钱。',
    hurt: '疼在时薪：版数上去了，钱没上去。'
  },
  T9: {
    see: '它答应得很痛快，可手上一个字没落。',
    broke: '破了。这叫口头承诺：没落纸的等于没说。',
    hurt: '疼在你记得它答应过，却拿不出证据。'
  },

  T10: {
    see: '先问自己：你不接这单，还有谁要你的货？',
    broke: '破了。这叫退路——能走开，才谈得上价钱。',
    hurt: '疼在你没得选，价就是他定的。'
  },
  T11: {
    see: '它说隔壁给八折。问一句：哪家？',
    broke: '破了。这叫假退路：没出处的价不算价。',
    hurt: '疼在你照着它编的价，把自己的价压了。'
  },
  T12: {
    see: '让一次不要紧。数一数这是第几次了。',
    broke: '破了。这叫蚕食——一次让一点，五次见底。',
    hurt: '疼在底线上：你没觉得疼，已经让到底。'
  },

  T13: {
    see: '看这一条：做不到的时候，谁掏钱？',
    broke: '破了。这叫对赌——赔的是你自己的钱。',
    hurt: '疼在签的字：铺子赔完，还轮到你个人。'
  },
  T14: {
    see: '它说值一个亿。问它：哪来的数，谁认？',
    broke: '破了。这叫估值——喊出来的数，不是钱。',
    hurt: '疼在你手上那股，换不成米。'
  },
  T15: {
    see: '它说先拿纸，等起来就发了。房租等得起？',
    broke: '破了。这叫拿纸当工钱——纸交不了房租。',
    hurt: '疼在你干了一年，抽屉里还是空的。'
  },

  T16: {
    see: '名单只写省多少。问一句：谁的单跟着走？',
    broke: '破了。这叫一刀切：省工钱，丢客人。',
    hurt: '疼在客户跟着人走，单子也跟着。'
  },
  T17: {
    see: '省下的那笔，会在返工里再出现一次。',
    broke: '破了。这叫砍培训——省一次，赔每一单。',
    hurt: '疼在返工：同一处错，每单都要付一次。'
  },
  T18: {
    see: '底薪一改，先看谁还愿意留到晚上。',
    broke: '破了。这叫改砝码——秤没变，人心变了。',
    hurt: '疼在人走了，客户和账也带走了。'
  },

  T19: {
    see: '两本账差的那四十串，哪本都不肯认。',
    broke: '破了。这叫两本账——查的那本才是真的。',
    hurt: '疼在它没露破绽，你却先不敢念。'
  },
  T20: {
    see: '一张票填上本钱，三处数字对得上吗？',
    broke: '破了。这叫买票冲账——对不上就是证据。',
    hurt: '疼在钱、票、货三处拧成一个死结。'
  },
  T21: {
    see: '省下的那部分是账上的数，欠的是往后的钱。',
    broke: '破了。这叫按最低交——省账上，欠往后。',
    hurt: '疼在补到最后，账上翻出那张旧纸。'
  },

  T22: {
    see: '一张表赚了。问一句：抽屉里多了多少？',
    broke: '破了。这叫利润≠现金——三张表一起看。',
    hurt: '疼在账上赚着，手里没钱发工钱。'
  },
  T23: {
    see: '买贵的那截它叫资产。问：几年挣回来？',
    broke: '破了。这叫商誉——买贵的那截，迟早认亏。',
    hurt: '疼在减值那天，一年利润一次赔光。'
  },
  T24: {
    see: '这单是谁跟谁买的？钱真出门了吗？',
    broke: '破了。这叫关联交易——自己人买卖不算赚。',
    hurt: '疼在表上赚着，街上没人来买。'
  },

  T25: {
    see: '他要的股，是按答应的钱算，还是按到账的钱算？',
    broke: '破了。这叫认缴≠实缴——到多少，算多少股。',
    hurt: '疼在股分出去了，进货的钱还是没来。'
  },
  T26: {
    see: '第一笔钱先给谁？补货的钱够不够？',
    broke: '破了。这叫分红顺序——先补货，再分红。',
    hurt: '疼在红分完了，货架空了三天。'
  },
  T27: {
    see: '他要退的，是账上那个数，还是抽屉里的现钱？',
    broke: '破了。这叫退出流动性——退股拿的是现金。',
    hurt: '疼在货款付了，工钱拖了，铺子还在赚。'
  },
  T25b: {
    see: '分了三期，钱到了几期？',
    broke: '破了。这叫分期入股——到一期算一期。',
    hurt: '疼在最后两期一直「下周到」。'
  },
  T25c: {
    see: '「待补」那两个字，能拿去进货吗？',
    broke: '破了。这叫挂账出资——钱没进抽屉就不算缴。',
    hurt: '疼在账上他是股东，抽屉里一文没有。'
  },
  T26b: {
    see: '这一笔分完，明天开门拿什么进货？',
    broke: '破了。这叫先分红后补货——分的是进货钱。',
    hurt: '疼在货架空着，老客去了对街。'
  },
  T26c: {
    see: '改的是名字，还是出门的钱？',
    broke: '破了。这叫成本与分配混记——工钱不是红利。',
    hurt: '疼在利润好看了，周转却没动。'
  },
  T27b: {
    see: '账上写着三成，抽屉里真有那三成的现钱吗？',
    broke: '破了。这叫账面价值≠变现价值。',
    hurt: '疼在货贱卖了，才凑出他要的数。'
  },
  T27c: {
    see: '纸上没写的那一条，出事那天谁说了算？',
    broke: '破了。这叫退出条款——合伙那天就得写。',
    hurt: '疼在翻脸那天，只能听他定规矩。'
  }
};

var TAUNT = {
  2: '你上回押错的那笔，我抄下来了。今晚它换了个说法，头一个来找你。',
  3: '你押错的那几笔，我都抄着。今晚它们排在最前面。'
};

var RECON_NEXT = {
  1: '这笔记下了。下一夜它换个说法，再问你一次。',
  2: '这笔记下了。下一夜它换个说法，再问你一次。',
  3: '这笔记下了。往后它还会来，换个说法来。'
};

var ALTOF = null;
function altOfMap() {
  if (ALTOF) return ALTOF;
  ALTOF = {};
  try {
    var TRAPS = require('lib/traps').TRAPS;
    for (var i = 0; i < TRAPS.length; i++) {
      if (TRAPS[i].altOf) ALTOF[TRAPS[i].id] = TRAPS[i].altOf;
    }
  } catch (e) { ALTOF = {}; }
  return ALTOF;
}

function lineOf(trapId, when) {
  if (!trapId) return '';
  var c = COACH[trapId];
  if (c && c[when]) return c[when];
  var base = altOfMap()[trapId];
  if (base) {
    var b = COACH[base];
    if (b && b[when]) return b[when];
  }
  return '';
}

module.exports = { COACH: COACH, TAUNT: TAUNT, RECON_NEXT: RECON_NEXT, lineOf: lineOf };

});

__def("lib/credit", function(module, exports, require){

var NUM = {
  limit0: 2400,   /* 起始额度。见上：约等于第一章最富一档的两倍 */
  minPay: 500,    /* 每晚最低还款。三夜 1,500 —— 赊 2,400 还 1,500，
                     还不起全部，这就是赊货的真相 */
  cut: 600,       /* 薛渡的逾期代价：额度砍掉四分之一 */
  hitCash: 600,   /* 瓷窑上门的代价：正好一夜挑费的一半 */
  dayRate: {      /* 每夜利率。豆行和瓷窑是街价，薛渡贵一倍 */
    bean: 0.08,
    kiln: 0.08,
    xue: 0.15
  }
};

var LENDERS = {
  bean: {
    id: 'bean', n: '豆行 · 老韩', who: '老韩', shop: '赊豆子的', rate: NUM.dayRate.bean, hitKind: 'draw',
    door: [
      '他没进屋。一担豆子卸在门槛外，人蹲在担子边上等。',
      '他掏出本子，翻到你舅舅那一页。最后一行画了一道杠，没划掉。',
      '他把本子往你面前推了推，一句话没说。'
    ],
    line: '你舅舅的账我留着，不是要你还。是让你知道，这行赊出去的，最后都得有人认。',
    hit: '第二天清早他没来。门口空着，连车辙都没有。',
    hitRule: '下一夜起手少 1 张牌（没有豆子，就没有明天）',
    glad: '他把那道杠划掉了，又添了一行新的。'
  },
  kiln: {
    id: 'kiln', n: '瓷窑 · 老周', who: '老周', shop: '赊碗的', rate: NUM.dayRate.kiln, hitKind: 'cash',
    door: [
      '他挑着担子来的，两头各挂一摞碗，碗口朝上，一只都没磕。',
      '他把碗一只一只摆到柜台上，摆完，手还在抖。',
      '他把最上面那只碗翻过来，碗底有个小小的「周」字。'
    ],
    line: '碗你先拿去。八月我要用钱，你别忘了。',
    hit: '他把碗一只一只收回去，收得很慢，一只一只数过。',
    hitRule: '他带人上门，当场扣走 600 文现金',
    glad: '他又推回来两只：「凑个整。」'
  },
  xue: {
    id: 'xue', n: '薛渡', who: '薛渡', shop: '买债的', rate: NUM.dayRate.xue, hitKind: 'limit',
    door: [
      '他没敲门。他是跟着老周进来的，站在门框那儿，一直没出声。',
      '老周走了，他还在。手里那根银头手杖点在青砖上，一下，一下。',
      '他把手杖尖点在地上，抬头看你：「老周那笔，还到八月。我这儿有更快的法子。」'
    ],
    line: '你欠老韩的、欠老周的，我一起买下来。他们今天拿现钱，你以后只欠我一个人。',
    hit: '他不催。他只是把簿子翻到最后一页，把额度那一行重描了一遍，描小了。',
    hitRule: '额度 −600（他不来要钱，他只让你能欠的更少）',
    glad: '他收了钱，合上簿子，笑了一下。这一下比骂人难受。'
  }
};

var GOODS = [
  {
    id: 'beans', n: '一担豆子', price: 600, lender: 'bean',
    eff: '下一夜起手多 1 张牌',
    why: '没有豆子就没有明天。这笔是活命的，不是变强的。'
  },
  {
    id: 'bowls', n: '一套粗瓷碗', price: 900, lender: 'kiln',
    eff: '下一夜气势 +2',
    why: '碗碎了客人就走。气势是「今天能做几笔」的额度。'
  },
  {
    id: 'flag', n: '一张新幌子', price: 300, lender: 'xue',
    eff: '信用 +8',
    why: '这条街上，认招牌不认人。幌子旧了，价钱就还不上价。'
  },
  {
    id: 'sauce', n: '一坛老卤', price: 1200, lender: 'xue',
    eff: '每次算穿多打 6 点',
    why: '老卤是越用越值钱的少数东西，但它先得花一大笔买进来。'
  },
  {
    id: 'counter', n: '一副旧柜台', price: 1500, lender: 'bean',
    eff: '每夜白问一次墨墨',
    why: '柜台是门面，也是你唯一能靠着想事的地方。'
  }
];

var ST = require('lib/store');

var KEY = 'lt-credit-v2';
var VER = 2;

var NIGHT_BORROW = 600;
var NIGHT_REPAY = 500;
var OVERDUE_FEE = 100;     /* 没还上，欠款再加一百 */
var OVERDUE_CRED = 6;      /* 没还上，信用掉六点（这条街上的名声） */

function borrowPlan(p) {
  p = p || load();
  return (p.borrow && typeof p.borrow === 'object') ? p.borrow : {};
}
function borrowedOn(night) {
  var b = borrowPlan()[night];
  return b || '';
}
function markNight(night, lender) {
  var p = load();
  p.borrow = borrowPlan(p);
  p.borrow[night] = lender || 'skip';
  return save(p);
}

function borrowNight(lender, night) {
  var p = load();
  var L = LENDERS[lender];
  if (!L) return { ok: false, why: '没有这个债主。' };
  var av = available(p);
  if (av < NIGHT_BORROW) return { ok: false, why: '额度只剩 ' + av + ' 文了。', short: NIGHT_BORROW - av };
  p.owed[lender] = num(p.owed[lender]) + NIGHT_BORROW;
  p.borrow = borrowPlan(p);
  p.borrow[night] = lender;
  save(p);
  return {
    ok: true, added: NIGHT_BORROW, lender: lender, who: L.who,
    owed: p.owed[lender], owedTotal: owedTotal(p), left: available(p)
  };
}

function payNight(lender, cash) {
  var p = load();
  var L = LENDERS[lender];
  if (!L) return { ok: false, why: '没有这个债主。' };
  var principal = num(p.owed[lender]);
  var have = Math.max(0, Math.round(Number(cash) || 0));
  if (principal <= 0) return { ok: true, nothing: true, paid: 0, cash: have, short: 0, owedLeft: 0 };
  var interest = Math.round(principal * L.rate);
  var want = NIGHT_REPAY + interest;
  var paid = Math.min(have, want);
  var short = want - paid;
  var toInterest = Math.min(paid, interest);
  var toPrincipal = paid - toInterest;
  p.owed[lender] = Math.max(0, principal - toPrincipal);
  var credHit = 0;
  if (short > 0) {
    p.owed[lender] += OVERDUE_FEE;
    p.overdue[lender] = 1;
    credHit = OVERDUE_CRED;
  }
  save(p);
  return {
    ok: true, lender: lender, who: L.who,
    want: want, paid: paid, interest: toInterest, principal: toPrincipal,
    short: short, fee: short > 0 ? OVERDUE_FEE : 0, credHit: credHit,
    cash: have - paid, owedLeft: p.owed[lender], owedTotal: owedTotal(p)
  };
}

function blank() {
  return { ver: VER, limit: NUM.limit0, owed: { bean: 0, kiln: 0, xue: 0 }, day: 1, goods: [], overdue: {}, opened: false, borrow: {} };
}

function load() {
  var v = null;
  try { v = ST.get(KEY); } catch (e) { v = null; }
  if (!v || typeof v !== 'object') return blank();
  var owed = v.owed && typeof v.owed === 'object' ? v.owed : {};
  return {
    ver: VER,
    limit: typeof v.limit === 'number' && v.limit >= 0 ? Math.floor(v.limit) : NUM.limit0,
    owed: {
      bean: num(owed.bean), kiln: num(owed.kiln), xue: num(owed.xue)
    },
    day: typeof v.day === 'number' && v.day >= 1 ? Math.floor(v.day) : 1,
    goods: Object.prototype.toString.call(v.goods) === '[object Array]' ? v.goods : [],
    overdue: v.overdue && typeof v.overdue === 'object' ? v.overdue : {},
    borrow: v.borrow && typeof v.borrow === 'object' ? v.borrow : {},
    opened: !!v.opened
  };
}

function begin() {
  var p = load();
  if (p.opened) return p;
  p = blank();
  p.opened = true;
  return save(p);
}

function num(x) { return typeof x === 'number' && x > 0 ? Math.floor(x) : 0; }

function save(p) {
  try { ST.set(KEY, p); } catch (e) { /* 存满了也别把游戏搞崩 */ }
  return p;
}

function owedTotal(p) { p = p || load(); return p.owed.bean + p.owed.kiln + p.owed.xue; }

function available(p) { p = p || load(); return Math.max(0, p.limit - owedTotal(p)); }

function goodsList() {
  var p = load();
  var av = available(p);
  return GOODS.map(function (g) {
    var got = p.goods.indexOf(g.id) >= 0;
    return {
      id: g.id, n: g.n, price: g.price, eff: g.eff, why: g.why,
      lender: g.lender, lenderName: LENDERS[g.lender].n,
      got: got,
      can: !got && av >= g.price,
      short: Math.max(0, g.price - av)
    };
  });
}

function borrow(id) {
  var p = load();
  var g = null;
  for (var i = 0; i < GOODS.length; i++) if (GOODS[i].id === id) g = GOODS[i];
  if (!g) return { ok: false, why: '账上没有这件。' };
  if (p.goods.indexOf(id) >= 0) return { ok: false, why: '这件已经赊过了。' };
  var av = available(p);
  if (av < g.price) return { ok: false, why: '额度还差 ' + (g.price - av) + ' 文。' };
  p.owed[g.lender] += g.price;
  p.goods.push(id);
  save(p);
  return { ok: true, left: available(p), good: g };
}

function due(p) {
  p = p || load();
  var total = owedTotal(p);
  var rows = [];
  var ids = ['bean', 'kiln', 'xue'];
  for (var i = 0; i < ids.length; i++) {
    var id = ids[i];
    var L = LENDERS[id];
    var principal = p.owed[id];
    if (principal <= 0) continue;
    var interest = Math.round(principal * L.rate);
    var share = total > 0 ? Math.max(1, Math.round(NUM.minPay * principal / total)) : 0;
    rows.push({
      id: id, n: L.n, hit: L.hit, hitKind: L.hitKind,
      principal: principal, interest: interest, share: share,
      want: interest + share
    });
  }
  var wantSum = rows.reduce(function (s, r) { return s + r.want; }, 0);
  return { rows: rows, total: total, want: wantSum, wantTotal: wantSum };
}

function repay(who, amount) {
  var p = load();
  if (!LENDERS[who]) return { ok: false, why: '没有这个债主。' };
  var want = Math.round(amount || 0);
  if (want <= 0) return { ok: false, why: '没还钱。' };
  if (p.owed[who] <= 0) return { ok: false, why: '这一家没有欠账。' };
  var d = null;
  var dd = due(p).rows;
  for (var i = 0; i < dd.length; i++) if (dd[i].id === who) d = dd[i];
  var interest = d ? d.interest : Math.round(p.owed[who] * LENDERS[who].rate);
  var toInterest = Math.min(want, interest);
  var toPrincipal = want - toInterest;
  p.owed[who] = Math.max(0, p.owed[who] - toPrincipal);
  delete p.overdue[who];
  save(p);
  return { ok: true, paid: want, interest: toInterest, principal: toPrincipal, left: p.owed[who] };
}

function nextDay(paidMap) {
  var p = load();
  var paid = paidMap || {};
  var out = [];
  var d = due(p);
  for (var i = 0; i < d.rows.length; i++) {
    var r = d.rows[i];
    var got = num(paid[r.id]);
    if (got + r.interest >= r.want) continue;   /* 利息 + 分摊都还上了 */
    p.overdue[r.id] = 1;
    out.push({ id: r.id, n: r.n, hit: r.hit, hitKind: r.hitKind, short: r.want - got });
    if (r.hitKind === 'limit') p.limit = Math.max(0, p.limit - NUM.cut);
  }
  p.day = p.day + 1;
  save(p);
  return { day: p.day, limit: p.limit, hits: out };
}

function snapshot() {
  var p = load();
  var d = due(p);
  var ids = ['bean', 'kiln', 'xue'];
  return {
    limit: p.limit,
    owed: p.owed,
    owedTotal: owedTotal(p),
    available: available(p),
    day: p.day,
    due: d.rows,
    wantTotal: d.want,
    minPay: NUM.minPay,
    nightBorrow: NIGHT_BORROW,
    nightRepay: NIGHT_REPAY,
    lenders: ids.map(function (id) {
      var L = LENDERS[id];
      return {
        id: id, n: L.n, who: L.who, shop: L.shop, rate: Math.round(L.rate * 100) + '%',
        door: L.door, line: L.line,
        hit: L.hit, hitRule: L.hitRule, glad: L.glad
      };
    })
  };
}

function closed() { return owedTotal(load()) <= 0; }

function reset() { return save(blank()); }

module.exports = {
  NUM: NUM, LENDERS: LENDERS, GOODS: GOODS, KEY: KEY,
  NIGHT_BORROW: NIGHT_BORROW, NIGHT_REPAY: NIGHT_REPAY,
  OVERDUE_FEE: OVERDUE_FEE, OVERDUE_CRED: OVERDUE_CRED,
  blank: blank, load: load, save: save,
  owedTotal: owedTotal, available: available,
  goodsList: goodsList, borrow: borrow,
  borrowNight: borrowNight, payNight: payNight,
  borrowedOn: borrowedOn, markNight: markNight,
  due: due, repay: repay, nextDay: nextDay,
  snapshot: snapshot, closed: closed, reset: reset, begin: begin, VER: VER
};

});

__def("lib/cycle", function(module, exports, require){
var BASE = 1.25;      /* 二周目：意图伤害 ×1.25 */
var STEP = 0.08;      /* 之后每周目再加 8% */
var CAP = 3;          /* 最多叠到第四周目，防止无限膨胀 */

function scaleOf(cycle) {
  var c = Math.max(1, Math.round(Number(cycle) || 1));
  if (c <= 1) return 1;
  return Math.round((BASE + Math.min(c - 2, CAP - 1) * STEP) * 100) / 100;
}

function openingMark(cycle) {
  var c = Math.max(1, Math.round(Number(cycle) || 1));
  if (c <= 1) return null;
  return { id: 'ng-old-debt', name: '上一轮的旧账', turns: 99, pct: 2, ng: true };
}

function patchForNewCycle(f) {
  var old = (f || {});
  return {
    cycle: Math.max(2, Math.round(Number(old.cycle) || 1) + 1),
    night: 1,
    cash: 8000,
    cred: 42,
    clearedNight: 0,
    paidNight: 0,
    rentPaidTotal: 0,
    paidByNight: {},
    padByNight: {},
    savedUsed: false,
    chapterDone: false,
    lend: 0,
    seed: 0
  };
}

var verify = [
  '20 局模型对打：二周目胜率比一周目低 10~20 个百分点',
  '真人 3 人：能否说出「规矩变了」具体变在哪',
  '二周目首夜：知识与成就数量与一周目末一致'
];

module.exports = {
  BASE: BASE, STEP: STEP, CAP: CAP,
  scaleOf: scaleOf, openingMark: openingMark, patchForNewCycle: patchForNewCycle,
  verify: verify
};

});

__def("lib/day", function(module, exports, require){

var ST = require('lib/store');

var KEY = 'lt-home-v1';

var SLOTS = 3;

var SLOT_NAME = ['清晨', '午后', '黄昏'];

var ACTS = [
  {
    id: 'open',
    n: '开门做生意',
    ic: 'door',
    brief: '把门板摘下来，做一天买卖。',
    cash: 400,
    d: '进多少出多少，一整天下来抽屉里会厚一点。来的客人里，偶尔有一个话多的。',
    why: '这钱进的是抽屉（铺子的），不是柜子（你的）。'
  },
  {
    id: 'stock',
    n: '去豆行挑豆子',
    ic: 'bean',
    brief: '亲手挑一遍，才知道哪一袋掺了陈的。',
    cost: 200,
    draw: 1,
    d: '挑得细，明天手上的牌就多一张。货款从你自己柜子里出 —— 铺子的钱不能动。',
    why: '200 文换一张牌。挑贵了挑便宜了，你自己算。'
  },
  {
    id: 'fix',
    n: '修整铺子',
    ic: 'hammer',
    brief: '补一块板，换一盏灯。铺子会记住。',
    d: '买下的家当会一直留在铺子里，不随这一章结束消失。',
    why: '这是唯一能在画面上看见的东西。'
  },
  {
    id: 'ask',
    n: '去街口打听',
    ic: 'ear',
    brief: '蹲在茶摊边上听半天，总有一句有用。',
    reveal: 1,
    d: '下一夜它一摆招，你不用花气势就能看清它在算哪一笔。',
    why: '省下的气势能攒成蓄势 —— 那是牌不够时唯一的翻盘手段。'
  },
  {
    id: 'sit',
    n: '陪谁坐一会儿',
    ic: 'cup',
    brief: '烧一壶水，坐下。什么都不干。',
    rel: 1,
    d: '不赚钱，不长本事。只是有个人会跟你说一段话，这段话别人不会说。',
    why: '它给不了你任何数值。'
  }
];

var HOME = [
  {
    id: 'catbed',
    n: '一个猫窝',
    price: 100,
    eff: '它晚上有地方睡了（不加任何数值）',
    d: '挑剩下的藤条编的，里面垫了一件你穿旧的短褂。',
    line: '你给猫买窝，猫不会谢你。它就那么睡进去了。',
    who: '阿吉',
    art: 'catbed'
  },
  {
    id: 'stove',
    n: '一只小泥炉',
    price: 160,
    eff: '每夜开局气势 +1',
    d: '烧炭的，火不旺，但一整天都温着。',
    line: '夜里凉。手边有口热的，人就不慌。',
    who: '云掌柜',
    art: 'stove'
  },
  {
    id: 'lantern',
    n: '两盏新灯笼',
    price: 140,
    eff: '每夜一开场就看得到它在算哪一笔',
    d: '纸是新糊的，亮得晃眼。掌柜说太费油。',
    line: '灯亮一点，账就藏不住。',
    who: '云掌柜',
    art: 'lantern'
  },
  {
    id: 'chairs',
    n: '两张新凳',
    price: 200,
    eff: '开门做生意的收入 +50%',
    d: '原来那两张，有一条腿短了一寸。',
    line: '坐得稳，人才肯多坐一会儿。多坐一会儿就多喝一杯。',
    who: '阿吉',
    art: 'chairs'
  }
];

function blank() {
  return { items: [], built: 0, days: 0 };
}

function load() {
  var v = null;
  try { v = ST.get(KEY); } catch (e) { v = null; }
  if (!v || typeof v !== 'object') return blank();
  return {
    items: Object.prototype.toString.call(v.items) === '[object Array]' ? v.items : [],
    built: typeof v.built === 'number' ? v.built : 0,
    days: typeof v.days === 'number' ? v.days : 0
  };
}

function save(h) {
  try { ST.set(KEY, h); } catch (e) { /* 存满了也别把游戏搞崩 */ }
  return h;
}

function has(id) { return load().items.indexOf(id) >= 0; }

function owned() {
  var h = load();
  return HOME.map(function (x) {
    return { id: x.id, n: x.n, eff: x.eff, art: x.art, got: h.items.indexOf(x.id) >= 0 };
  });
}

function build(id) {
  var h = load();
  var it = null;
  for (var i = 0; i < HOME.length; i++) if (HOME[i].id === id) it = HOME[i];
  if (!it) return { ok: false, why: '没有这件东西。' };
  if (h.items.indexOf(id) >= 0) return { ok: false, why: '这件已经在铺子里了。' };
  h.items.push(id);
  h.built += 1;
  save(h);
  return { ok: true, item: it };
}

function begin(night) {
  var h = load();
  var hh = Math.max(1, Math.round(Number(night)) || 1);
  return {
    night: night,
    dayNo: hh,
    slots: SLOTS,
    used: 0,
    log: [],
    done: false,
    cashGain: 0,
    drawGain: 0,
    revealGain: 0,
    note: null
  };
}

function doAct(st, actId, opt) {
  opt = opt || {};
  var a = null;
  for (var i = 0; i < ACTS.length; i++) if (ACTS[i].id === actId) a = ACTS[i];
  if (!a) return { ok: false, why: '没有这件事。' };
  if (st.done) return { ok: false, why: '今天过完了。' };
  if (st.slots <= 0) return { ok: false, why: '天黑了，做不了了。' };
  if ((actId === 'ask' || actId === 'sit') && st.log.indexOf(actId) >= 0) {
    return { ok: false, why: '这件事今天已经做过了。' };
  }
  if (actId === 'fix') return { ok: false, why: '修整铺子要先挑一件。' };

  var out = { ok: true, act: a, cash: 0, draw: 0, reveal: 0, cost: 0 };

  if (actId === 'open') {
    var bonus = has('chairs') ? 0.5 : 0;
    out.cash = Math.round(a.cash * (1 + bonus));
    st.cashGain += out.cash;
  } else if (actId === 'stock') {
    out.cost = a.cost;
    out.draw = a.draw;
    st.drawGain += out.draw;
  } else if (actId === 'ask') {
    out.reveal = a.reveal;
    st.revealGain += out.reveal;
  } else if (actId === 'sit') {
    out.rel = 1;
  }

  st.slots -= 1;
  st.used += 1;
  st.log.push(actId);
  if (st.slots <= 0) st.done = true;
  return out;
}

function doFix(st, id) {
  if (st.done) return { ok: false, why: '今天过完了。' };
  if (st.slots <= 0) return { ok: false, why: '天黑了，钉不了。' };
  var r = build(id);
  if (!r.ok) return r;
  st.slots -= 1;
  st.used += 1;
  st.log.push('fix:' + id);
  if (st.slots <= 0) st.done = true;
  return { ok: true, item: r.item };
}

function perkFor() {
  var h = load();
  return {
    en0: h.items.indexOf('stove') >= 0 ? 1 : 0,
    draw0: 0,                 /* 起手牌已在白天用「挑豆子」按夜算，不在这里 */
    firstHitHalf: true,
    revealFirst: h.items.indexOf('lantern') >= 0
  };
}

function dayLabel(n) {
  var d = Math.max(1, Math.round(Number(n)) || 1);
  return '第 ' + d + ' 天';
}

function newDay() {
  var h = load();
  h.days += 1;
  save(h);
  return h.days;
}

function newChapter() {
  var h = load();
  save({ items: h.items, built: h.built, days: h.days });
  return h.items.length;
}

module.exports = {
  KEY: KEY, SLOTS: SLOTS, SLOT_NAME: SLOT_NAME, ACTS: ACTS, HOME: HOME,
  load: load, save: save, blank: blank, has: has, owned: owned, build: build,
  begin: begin, doAct: doAct, doFix: doFix, perkFor: perkFor,
  dayLabel: dayLabel,
  newDay: newDay, newChapter: newChapter
};

});

__def("lib/dayart", function(module, exports, require){

var DW = 160;
var DH = 159.3;          /* = 160 × 896/900，跟 bg-shop.jpg 同比例 */
var K = 160 / 900;       /* 像素 → 设计单位的唯一换算系数 */

function px(x, y) { return { x: x * K, y: y * K }; }

var SPOT = {
  lantern: px(445, 118),        /* 屋顶那盏大灯笼 */
  window: { x: 0, y: 200 * K, w: 152 * K, h: 305 * K },
  wall: { x: 240 * K, y: 200 * K, w: 510 * K, h: 320 * K },/* 中间那面墙：挂新灯笼 */
  bigTable: { x: 25 * K, y: 565 * K, w: 260 * K, h: 135 * K },/* 左长桌：猫和新凳 */
  counter: { x: 555 * K, y: 495 * K, w: 345 * K, h: 295 * K },/* 右侧柜台 */
  teapot: px(760, 500),         /* 柜台上的茶壶：茶汽从这儿起 */
  floor: { x: 0, y: 620 * K, w: 160, h: 276 * K }
};

var WDW = 160;
var WDH = 90;
var SPOTW = {
  window: { x: 0, y: 3, w: 39, h: 54 },
  wall: { x: 52, y: 2, w: 70, h: 44 },
  bigTable: { x: 21, y: 50, w: 35, h: 24 },
  counter: { x: 101, y: 50, w: 59, h: 38 },
  teapot: { x: 134, y: 47 },
  floor: { x: 0, y: 66, w: 160, h: 24 }
};

function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

function fx(v) { return v * DW; }
var RDH = DH;
function fy(v) { return v * RDH; }

function h1(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

function ns(t, i) {
  return h1(Math.floor(t / 1400) * 0.37 + i * 3.11);
}

function drawMorning(g, t, w, hh, S) {
  S = S || SPOT;
  var win = S.window;
  var lan = S.lantern;   /* 横屏那张图没有屋顶大灯笼，S.lantern 为 undefined */


  g.save();
  g.globalCompositeOperation = 'lighten';
  g.globalAlpha = 0.40;
  g.fillStyle = 'rgb(86,63,44)';
  g.fillRect(0, 0, w, hh);
  g.globalAlpha = 1;
  g.restore();

  g.save();
  g.globalCompositeOperation = 'multiply';
  g.globalAlpha = 0.24;
  g.fillStyle = 'rgb(255,212,162)';
  g.fillRect(0, 0, w, hh);
  g.globalAlpha = 1;
  g.restore();

  g.save();
  g.globalCompositeOperation = 'screen';
  g.fillStyle = 'rgba(255,206,146,.26)';
  g.fillRect(0, 0, w, hh);
  g.globalAlpha = 0.10;
  g.fillStyle = 'rgba(255,238,196,1)';
  g.fillRect(0, 0, w, hh * 0.6);
  g.globalAlpha = 1;
  g.restore();

  g.save();
  var wg = g.createLinearGradient(win.x, win.y, win.x, win.y + win.h);
  wg.addColorStop(0, 'rgba(255,254,246,.97)');
  wg.addColorStop(0.42, 'rgba(255,248,224,.93)');
  wg.addColorStop(1, 'rgba(255,238,198,.72)');
  g.fillStyle = wg;
  g.fillRect(win.x, win.y, win.w, win.h);

  g.globalCompositeOperation = 'screen';
  var og = g.createRadialGradient(
    win.x + win.w / 2, win.y + win.h / 2, win.w * 0.30,
    win.x + win.w / 2, win.y + win.h / 2, win.w * 1.35);
  og.addColorStop(0, 'rgba(255,246,214,.20)');
  og.addColorStop(1, 'rgba(255,246,214,0)');
  g.fillStyle = og;
  g.fillRect(0, 0, w, hh);

  g.globalCompositeOperation = 'multiply';
  g.fillStyle = 'rgba(88,56,32,.62)';
  for (var i = 1; i < 4; i++) g.fillRect(win.x, win.y + (win.h / 4) * i - 0.5, win.w, 1.0);
  for (var j = 1; j < 3; j++) g.fillRect(win.x + (win.w / 3) * j - 0.5, win.y, 1.0, win.h);
  g.restore();

  g.save();
  g.globalCompositeOperation = 'screen';
  var y0 = win.y + win.h * 0.55;
  var x0 = win.x + win.w * 0.42;
  var y1 = fy(0.96);
  var x1 = x0 + fy(0.24);
  for (var s2 = 0; s2 < 14; s2++) {
    var q = s2 / 13;
    var cxp = x0 + (x1 - x0) * q;
    var cyp = y0 + (y1 - y0) * q;
    var rr = 4.5 + q * 13;
    var ag = g.createRadialGradient(cxp, cyp, 0, cxp, cyp, rr);
    ag.addColorStop(0, 'rgba(255,246,212,' + (0.10 - q * 0.075).toFixed(3) + ')');
    ag.addColorStop(0.55, 'rgba(255,238,196,' + (0.045 - q * 0.034).toFixed(3) + ')');
    ag.addColorStop(1, 'rgba(255,232,184,0)');
    g.fillStyle = ag;
    g.beginPath();
    g.arc(cxp, cyp, rr, 0, 6.284);
    g.fill();
  }
  g.restore();

  g.save();
  g.globalCompositeOperation = 'screen';
  var fcy = fy(0.86);
  for (var f2 = 0; f2 < 8; f2++) {
    var fq = f2 / 7;
    var fcx = win.x + fy(0.03) + fq * fy(0.22);
    var fcyy = fcy + fq * fy(0.045);
    var frx = fy(0.075);
    var fry = fy(0.075) * 0.55;
    var fg = g.createRadialGradient(fcx, fcyy, 0, fcx, fcyy, frx);
    fg.addColorStop(0, 'rgba(255,244,208,.18)');
    fg.addColorStop(0.5, 'rgba(255,238,196,.08)');
    fg.addColorStop(1, 'rgba(255,232,184,0)');
    g.save();
    g.translate(fcx, fcyy);
    g.scale(1, fry / frx);
    g.fillStyle = fg;
    g.beginPath();
    g.arc(0, 0, frx, 0, 6.284);
    g.fill();
    g.restore();
  }
  g.restore();

  g.save();
  for (var k = 0; k < 20; k++) {
    var ph = ((t / 11000) + k * 0.137) % 1;
    var pxx = win.x + fy(0.01) + ns(t, k) * (win.w + fy(0.19));
    var pyy = win.y + win.h * 0.18 + ph * (fy(0.95) - (win.y + win.h * 0.18));
    var near = 1 - Math.abs(pxx - (win.x + fy(0.05) + ph * fy(0.15))) / fy(0.26);
    if (near <= 0.08) continue;
    g.globalAlpha = 0.10 + 0.30 * near;
    g.fillStyle = k % 3 ? '#fff8e2' : '#ffe2ac';
    var r = 0.16 + ns(t, k + 40) * 0.20;
    g.beginPath();
    g.arc(pxx, pyy, r, 0, 6.284);
    g.fill();
  }
  g.restore();

  g.save();
  for (var m = 0; m < 5; m++) {
    var tp = ((t / 3400) + m * 0.21) % 1;
    var tx = S.teapot.x + 2.0 + Math.sin(tp * 6.4 + m) * 1.7;
    var ty = S.teapot.y - 1.2 - tp * fy(0.11);
    g.globalAlpha = (1 - tp) * 0.22;
    g.fillStyle = '#fffaf0';
    g.beginPath();
    g.arc(tx, ty, 0.6 + tp * 1.5, 0, 6.284);
    g.fill();
  }
  g.restore();

  if (lan) {
    g.save();
    g.globalCompositeOperation = 'multiply';
    var lr = fy(0.135);
    var lg = g.createRadialGradient(lan.x, lan.y, 0, lan.x, lan.y, lr);
    lg.addColorStop(0, 'rgba(150,118,88,1)');
    lg.addColorStop(0.55, 'rgba(178,146,112,1)');
    lg.addColorStop(1, 'rgba(255,255,255,1)');
    g.fillStyle = lg;
    g.fillRect(lan.x - lr, lan.y - lr, lr * 2, lr * 2);
    g.restore();
  }

  g.save();
  var vg = g.createRadialGradient(w / 2, hh * 0.54, hh * 0.30, w / 2, hh * 0.54, w * 0.78);
  vg.addColorStop(0, 'rgba(48,28,12,0)');
  vg.addColorStop(1, 'rgba(48,28,12,.20)');
  g.fillStyle = vg;
  g.fillRect(0, 0, w, hh);
  g.restore();
}


function drawCat(g, x, y, s, t) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  var breath = 1 + 0.045 * Math.sin(t / 900);
  var sway = Math.sin(t / 1100) * 0.6;

  var INK = '#241c28';
  var FUR = '#332a3c';
  var FUR2 = '#40354a';
  var MOON = '#6a5a7a';     /* 贴窗那一侧的冷边光 */
  var WARM = '#8a6a5a';     /* 贴灯那一侧的暖边光 */

  g.fillStyle = 'rgba(48,26,10,.26)';
  g.beginPath();
  g.ellipse(0.2, 2.5, 5.4, 1.1, 0, 0, 6.284);
  g.fill();

  g.strokeStyle = INK;
  g.lineWidth = 1.6;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(-4.0, 0.5);
  g.quadraticCurveTo(-6.6, 0.9, -6.9 - sway * 0.35, -1.4 + sway);
  g.stroke();
  g.strokeStyle = FUR;
  g.lineWidth = 0.9;
  g.beginPath();
  g.moveTo(-4.0, 0.5);
  g.quadraticCurveTo(-6.6, 0.9, -6.9 - sway * 0.35, -1.4 + sway);
  g.stroke();
  var flame = 0.72 + 0.28 * Math.sin(t / 380);
  g.fillStyle = 'rgba(240,150,60,' + (0.85 * flame).toFixed(3) + ')';
  g.beginPath(); g.arc(-6.9 - sway * 0.35, -1.7 + sway, 0.85, 0, 6.284); g.fill();
  g.fillStyle = 'rgba(255,220,150,' + flame.toFixed(3) + ')';
  g.beginPath(); g.arc(-6.9 - sway * 0.35, -1.9 + sway, 0.42, 0, 6.284); g.fill();

  g.fillStyle = INK;
  g.beginPath(); g.ellipse(0, 0, 5.3, 2.9 * breath, 0, 0, 6.284); g.fill();
  g.fillStyle = FUR;
  g.beginPath(); g.ellipse(0, -0.15, 4.55, 2.25 * breath, 0, 0, 6.284); g.fill();
  g.fillStyle = FUR2;
  g.beginPath(); g.ellipse(-0.8, -1.15, 2.6, 0.85 * breath, 0, 0, 6.284); g.fill();
  g.fillStyle = 'rgba(106,90,122,.55)';
  g.beginPath(); g.ellipse(-4.0, -0.3, 0.75, 1.7 * breath, 0, 0, 6.284); g.fill();
  g.fillStyle = 'rgba(138,106,90,.45)';
  g.beginPath(); g.ellipse(3.9, -0.5, 0.7, 1.5 * breath, 0, 0, 6.284); g.fill();

  g.fillStyle = INK;
  g.beginPath(); g.arc(4.0, -1.5, 2.75, 0, 6.284); g.fill();
  g.fillStyle = FUR;
  g.beginPath(); g.arc(4.0, -1.55, 2.2, 0, 6.284); g.fill();
  g.fillStyle = FUR2;
  g.beginPath(); g.arc(4.4, -2.1, 1.5, 0, 6.284); g.fill();
  g.fillStyle = 'rgba(106,90,122,.5)';
  g.beginPath(); g.ellipse(1.8, -1.6, 0.65, 1.35, 0, 0, 6.284); g.fill();

  [[2.6, -3.0], [5.2, -3.15]].forEach(function (e, i) {
    var bx = e[0], by = e[1];
    g.fillStyle = INK;
    g.beginPath();
    g.moveTo(bx - 0.5, by + 1.5);
    g.lineTo(bx + (i ? 0.55 : 0.5), by - 1.75);
    g.lineTo(bx + 1.75, by + 1.15);
    g.closePath(); g.fill();
    g.fillStyle = FUR;
    g.beginPath();
    g.moveTo(bx + 0.1, by + 1.1);
    g.lineTo(bx + (i ? 0.55 : 0.5), by - 1.0);
    g.lineTo(bx + 1.3, by + 0.85);
    g.closePath(); g.fill();
    g.fillStyle = 'rgba(201,138,149,.85)';
    g.beginPath();
    g.moveTo(bx + 0.45, by + 0.5);
    g.lineTo(bx + (i ? 0.55 : 0.5), by - 0.45);
    g.lineTo(bx + 0.95, by + 0.35);
    g.closePath(); g.fill();
  });

  g.strokeStyle = '#a495b8';
  g.lineWidth = 0.3;
  g.lineCap = 'round';
  g.beginPath(); g.arc(3.32, -2.12, 0.56, 0.42, Math.PI - 0.42); g.stroke();
  g.beginPath(); g.arc(4.88, -2.12, 0.56, 0.42, Math.PI - 0.42); g.stroke();
  g.fillStyle = '#c98a95';
  g.beginPath(); g.arc(4.1, -1.18, 0.22, 0, 6.284); g.fill();
  g.strokeStyle = 'rgba(214,198,228,.30)';
  g.lineWidth = 0.17;
  for (var k = -1; k <= 1; k++) {
    g.beginPath();
    g.moveTo(4.9, -1.22 + k * 0.16);
    g.lineTo(6.6, -1.55 + k * 0.6);
    g.stroke();
  }

  g.fillStyle = INK;
  g.beginPath(); g.ellipse(2.3, 1.55, 1.15, 0.62, 0, 0, 6.284); g.fill();
  g.beginPath(); g.ellipse(4.4, 1.55, 1.15, 0.62, 0, 0, 6.284); g.fill();
  g.fillStyle = FUR2;
  g.beginPath(); g.ellipse(2.3, 1.45, 0.85, 0.42, 0, 0, 6.284); g.fill();
  g.beginPath(); g.ellipse(4.4, 1.45, 0.85, 0.42, 0, 0, 6.284); g.fill();

  g.restore();
}

function drawCatBed(g, x, y, s, t, only) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);

  if (only === 'front') {
    g.fillStyle = '#8f6a35';
    g.beginPath();
    g.ellipse(0, -0.55, 4.7, 1.15, 0, 0, Math.PI);
    g.fill();
    g.strokeStyle = '#b08a4e';
    g.lineWidth = 0.55;
    g.beginPath();
    g.ellipse(0, -0.55, 4.7, 1.15, 0, 0, Math.PI);
    g.stroke();
    g.strokeStyle = 'rgba(96,64,26,.50)';
    g.lineWidth = 0.4;
    for (var j = 0; j < 2; j++) {
      var yy2 = -0.35 + j * 0.55;
      g.beginPath();
      g.moveTo(-4.3, yy2);
      g.quadraticCurveTo(0, yy2 + 0.55, 4.3, yy2);
      g.stroke();
    }
    g.restore();
    return;
  }

  g.fillStyle = 'rgba(90,52,20,.18)';
  g.beginPath();
  g.ellipse(0, 1.1, 5.2, 1.5, 0, 0, 6.284);
  g.fill();

  g.fillStyle = '#8f6a35';
  g.beginPath();
  g.moveTo(-4.6, -1.1);
  g.quadraticCurveTo(-5.0, 1.0, -3.2, 1.5);
  g.lineTo(3.2, 1.5);
  g.quadraticCurveTo(5.0, 1.0, 4.6, -1.1);
  g.closePath();
  g.fill();
  g.fillStyle = '#6f4d24';
  g.beginPath();
  g.ellipse(0, 0.75, 4.0, 1.0, 0, 0, 6.284);
  g.fill();

  g.strokeStyle = '#b08a4e';
  g.lineWidth = 0.55;
  g.beginPath();
  g.ellipse(0, -1.1, 4.7, 1.35, 0, 0, 6.284);
  g.stroke();
  g.fillStyle = '#66431d';
  g.beginPath();
  g.ellipse(0, -1.0, 4.2, 1.05, 0, 0, 6.284);
  g.fill();

  g.fillStyle = '#a08a6a';
  g.beginPath();
  g.ellipse(-0.4, -1.05, 3.5, 0.95, 0, 0, 6.284);
  g.fill();
  g.fillStyle = '#b8a184';
  g.beginPath();
  g.ellipse(-1.2, -1.25, 2.2, 0.6, -0.2, 0, 6.284);
  g.fill();
  g.fillStyle = '#8a7458';
  g.beginPath();
  g.moveTo(2.6, -1.5);
  g.quadraticCurveTo(4.0, -2.3, 4.3, -0.9);
  g.quadraticCurveTo(3.4, -0.8, 2.8, -1.0);
  g.closePath();
  g.fill();

  g.strokeStyle = 'rgba(96,64,26,.50)';
  g.lineWidth = 0.4;
  for (var i = 0; i < 3; i++) {
    var yy = -0.35 + i * 0.62;
    g.beginPath();
    g.moveTo(-4.5 + i * 0.25, yy);
    g.quadraticCurveTo(0, yy + 0.32, 4.5 - i * 0.25, yy);
    g.stroke();
  }
  g.restore();
}

function drawStove(g, x, y, s, t) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  var hgr = g.createRadialGradient(0, 0.8, 0, 0, 0.8, 7);
  hgr.addColorStop(0, 'rgba(255,168,80,.34)');
  hgr.addColorStop(1, 'rgba(255,168,80,0)');
  g.fillStyle = hgr;
  g.beginPath();
  g.arc(0, 0.8, 7, 0, 6.284);
  g.fill();

  var glow = 0.55 + 0.45 * Math.sin(t / 420);

  g.fillStyle = '#4a2a16';
  g.beginPath();
  g.ellipse(0, 1.45, 2.15, 0.72, 0, 0, 6.284);
  g.fill();
  g.fillStyle = '#8d5a3c';
  g.fillRect(-2.15, -1.35, 4.3, 2.8);
  g.fillStyle = 'rgba(60,34,18,.42)';
  g.fillRect(-2.15, -1.35, 0.7, 2.8);
  g.fillStyle = 'rgba(226,168,120,.34)';
  g.fillRect(1.35, -1.35, 0.8, 2.8);
  g.fillStyle = '#b07048';
  g.beginPath();
  g.ellipse(0, -1.35, 2.15, 0.72, 0, 0, 6.284);
  g.fill();
  g.fillStyle = '#5a3620';
  g.beginPath();
  g.ellipse(0, -1.35, 1.25, 0.38, 0, 0, 6.284);
  g.fill();
  g.fillStyle = 'rgba(150,52,22,.85)';
  g.beginPath();
  g.ellipse(0, -1.30, 0.92, 0.26, 0, 0, 6.284);
  g.fill();
  g.globalAlpha = 0.9 * glow;
  g.fillStyle = '#ff9a3c';
  g.beginPath();
  g.ellipse(0, 0.58, 0.88, 0.40, 0, 0, 6.284);
  g.fill();
  g.globalAlpha = 0.85 * glow;
  g.fillStyle = '#ffd27a';
  g.beginPath();
  g.ellipse(0, 0.56, 0.50, 0.20, 0, 0, 6.284);
  g.fill();
  g.globalAlpha = 1;

  for (var sm = 0; sm < 4; sm++) {
    var sp = ((t / 2600) + sm * 0.26) % 1;
    var sx = Math.sin(sp * 5.2 + sm * 1.3) * (1.1 + sp * 2.2);
    var sy = -1.9 - sp * 6.0;
    g.globalAlpha = (1 - sp) * 0.20;
    g.fillStyle = '#ffeccf';
    g.beginPath();
    g.arc(sx, sy, 0.42 + sp * 1.15, 0, 6.284);
    g.fill();
  }
  g.globalAlpha = 1;
  g.restore();
}

function drawLanterns(g, x, y, t) {
  g.save();
  var span = 13;
  g.fillStyle = 'rgba(58,38,22,.70)';
  g.fillRect(x - 4.6, y - 8.5, span + 9.2, 0.95);
  g.fillStyle = 'rgba(132,96,60,.50)';
  g.fillRect(x - 4.6, y - 8.5, span + 9.2, 0.28);
  for (var hk = 0; hk < 2; hk++) {
    g.fillStyle = 'rgba(38,24,12,.78)';
    g.fillRect(x + hk * span - 0.24, y - 7.6, 0.48, 1.0);
  }
  for (var i = 0; i < 2; i++) {
    var lx = x + i * 13;
    var sway = Math.sin(t / 1600 + i * 1.7) * 0.34;
    g.strokeStyle = 'rgba(48,32,20,.55)';
    g.lineWidth = 0.3;
    g.beginPath();
    g.moveTo(lx, y - 7.4);
    g.lineTo(lx + sway, y - 4.2);
    g.stroke();
    var hg = g.createRadialGradient(lx + sway, y, 0, lx + sway, y, 11);
    hg.addColorStop(0, 'rgba(255,206,130,.36)');
    hg.addColorStop(1, 'rgba(255,206,130,0)');
    g.fillStyle = hg;
    g.beginPath();
    g.arc(lx + sway, y, 11, 0, 6.284);
    g.fill();
    g.fillStyle = '#fff2cc';
    g.beginPath();
    g.ellipse(lx + sway, y, 2.5, 3.4, 0, 0, 6.284);
    g.fill();
    g.strokeStyle = 'rgba(214,150,86,.62)';
    g.lineWidth = 0.26;
    for (var k = -1; k <= 1; k++) {
      g.beginPath();
      g.moveTo(lx + sway + k * 1.15, y - 3.2);
      g.lineTo(lx + sway + k * 1.15, y + 3.2);
      g.stroke();
    }
    g.fillStyle = '#c98a4a';
    g.fillRect(lx + sway - 1.4, y - 3.75, 2.8, 0.62);
    g.fillRect(lx + sway - 1.4, y + 3.16, 2.8, 0.52);
  }
  g.restore();
}

function drawChairs(g, x, y, s) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  for (var i = 0; i < 2; i++) {
    var cxp = i * 13;
    g.fillStyle = 'rgba(38,20,8,.34)';
    g.beginPath();
    g.ellipse(cxp, 3.85, 3.6, 0.75, 0, 0, 6.284);
    g.fill();
    g.fillStyle = '#7a4a26';
    g.fillRect(cxp - 3.2, -0.65, 6.4, 1.3);      /* 面 */
    g.fillRect(cxp - 2.9, 0.55, 0.85, 3.0);      /* 腿 */
    g.fillRect(cxp + 2.05, 0.55, 0.85, 3.0);
    g.fillStyle = 'rgba(255,214,150,.14)';
    g.fillRect(cxp - 3.2, -0.65, 6.4, 0.42);     /* 面上的一点光 */
  }
  g.restore();
}

function drawDay(g, w, hh, opt) {
  opt = opt || {};
  var t = opt.t || 0;
  var home = opt.home || [];
  var wide = !!opt.wide;
  var prevH = RDH;
  RDH = wide ? WDH : DH;
  var S = wide ? SPOTW : SPOT;

  drawMorning(g, t, w, hh, S);

  if (home.indexOf('lantern') >= 0) {
    drawLanterns(g, S.wall.x + 34, S.wall.y + (wide ? 20 : 55), t);
  }
  if (home.indexOf('stove') >= 0) {
    drawStove(g, S.counter.x + 7.3, S.counter.y + 4.3, 2.6, t);
  }
  if (home.indexOf('catbed') >= 0) {
    var bx = S.bigTable.x + S.bigTable.w + 6.5;
    var by = fy(0.855);
    drawCatBed(g, bx, by, 1.85, t);
    drawCat(g, bx + 0.2, by - 4.0, 1.35, t);
    drawCatBed(g, bx, by, 1.85, t, 'front');
  } else {
    drawCat(g, S.bigTable.x + 17, S.bigTable.y + 1.2, 1.75, t);
  }
  if (home.indexOf('chairs') >= 0) {
    drawChairs(g, 84, fy(0.845), 1.75);
  }
  RDH = prevH;
}

module.exports = {
  DW: DW, DH: DH, WDW: WDW, WDH: WDH, SPOT: SPOT, SPOTW: SPOTW, K: K,
  drawDay: drawDay, drawMorning: drawMorning,
  drawCat: drawCat, drawCatBed: drawCatBed, drawStove: drawStove,
  drawLanterns: drawLanterns, drawChairs: drawChairs
};

});

__def("lib/dlgopt", function(module, exports, require){
var KEY = 'lt-text-speed-v1';
var SPEEDS = [1, 2, 4];
var LABELS = ['文字 1×', '文字 2×', '文字 4×'];

function idx() {
  var v = 1;
  try { v = wx.getStorageSync(KEY); } catch (e) { v = null; }
  v = Number(v);
  return isFinite(v) && v >= 0 && v < SPEEDS.length ? v : 0;
}

function mul() { return SPEEDS[idx()]; }
function label() { return LABELS[idx()]; }

function next() {
  var i = (idx() + 1) % SPEEDS.length;
  try { wx.setStorageSync(KEY, i); } catch (e) {}
  return { idx: i, mul: SPEEDS[i], label: LABELS[i] };
}

function period(per) {
  return Math.max(24, Math.round(per / mul()));
}

var lines = [];

function reset() { lines = []; }

function add(who, tx) {
  if (!tx) return;
  lines.push({ who: who || '', tx: String(tx) });
  if (lines.length > 200) lines.shift();
}

function all() { return lines.slice(); }

module.exports = {
  idx: idx, mul: mul, label: label, next: next, period: period,
  reset: reset, add: add, all: all,
  SPEEDS: SPEEDS, LABELS: LABELS
};

});

__def("lib/endless", function(module, exports, require){
var N = require('lib/nights');

var TPL = 27;                       /* 27：无尽一轮有几夜 */

var CFG = {
  step: 0.005,
  hitStep: 0.030,
};
var STEP = CFG.step;
var OPEN_CASH = 8000;               /* 每一夜开门的抽屉：标准的一夜本钱。

   为什么每夜重置而不是把钱攒下去：
   赛季里现金是「这一章还剩多少」，靠章末结算和挑费往下压；
   无尽没有章末，钱一路攒下去就等于没有血条 —— 攒够两万之后永远死不了，
   那不是无尽，是挂机。这里把「撑到第几夜」定义成**每一夜的生存**，
   抽屉每晚归位到 8,000，唯一带下去的是信用（名声）和学到的东西。 */

var CALLS = 0;
var FALLBACK = 0;

function kOf(k) {
  var n = Math.round(Number(k) || 0);
  return n >= 1 ? n : 1;
}

function roundOf(k) { return Math.floor((kOf(k) - 1) / TPL) + 1; }
function tplOf(k) { return ((kOf(k) - 1) % TPL) + 1; }

function scaleOf(k) {
  var n = kOf(k);
  return Math.round((1 + (n - 1) * CFG.step) * 1000) / 1000;
}

function hitScaleOf(k) {
  var n = kOf(k);
  return Math.round((1 + (n - 1) * CFG.hitStep) * 1000) / 1000;
}

function seedOf(k, seed) {
  var s = (Number(seed) || 0) >>> 0;
  var r = roundOf(k);
  var h = (Math.imul(s ^ 0x9E3779B9, 1664525) + Math.imul(r, 1013904223) + 12345) >>> 0;
  h ^= h >>> 15;
  h = Math.imul(h, 2246822519) >>> 0;
  h ^= h >>> 13;
  return h >>> 0;
}

function nightOfEndless(k, seed) {
  CALLS++;
  var n = kOf(k);
  var idx = tplOf(n) - 1;
  var base = N.NIGHTS[idx];
  if (!base) {
    FALLBACK++;
    base = N.NIGHTS[0];
  }
  var out = N.resolveNight(base, seedOf(n, seed));
  out.n = n;                 /* 🔴 显式写回：只改显示不改数据 = 假无尽 */
  out.tpl = base.n;          /* 用的哪个模板夜（回执和调试要看） */
  out.ch = base.ch;
  out.endless = roundOf(n);  /* 第几轮 */
  out.scale = scaleOf(n);    /* 这一夜的难度系数，页面可显示 */
  out.hp = Math.round(base.hp * scaleOf(n));
  out.rent = 0;
  out.share = 0;
  return out;
}

function stats() { return { calls: CALLS, fallback: FALLBACK }; }

module.exports = {
  TPL: TPL, CFG: CFG, OPEN_CASH: OPEN_CASH,
  roundOf: roundOf, tplOf: tplOf, scaleOf: scaleOf, hitScaleOf: hitScaleOf, seedOf: seedOf,
  nightOfEndless: nightOfEndless, stats: stats
};

});

__def("lib/events", function(module, exports, require){

var EVENTS = [
  { id: 'beans-down', tag: '行情', tx: '豆行跌价，今晚挑费少 200 文。', mods: { cost: -200 } },
  { id: 'beans-up', tag: '行情', tx: '豆行涨价，今晚挑费多 200 文。', mods: { cost: 200 } },
  { id: 'old-debt', tag: '旧账', tx: '一个老客提前还了 300 文欠账。', mods: { cash: 300 } },
  { id: 'roof-leak', tag: '漏雨', tx: '屋顶漏雨，修瓦先花 300 文。', mods: { cash: -300 } },
  { id: 'crowd', tag: '人气', tx: '街上人多，今晚开场气势 +1。', mods: { en: 1 } },
  { id: 'tired', tag: '熬夜', tx: '昨夜没睡好，开场气势 −1。', mods: { en: -1 } },
  { id: 'creditor', tag: '债主', tx: '债主在门口站了一会儿，信用 −4。', mods: { cred: -4 } },
  { id: 'neighbors', tag: '街坊', tx: '街坊替你说了一句话，信用 +4。', mods: { cred: 4 } },
  { id: 'apprentice', tag: '帮手', tx: '学徒来帮忙，开场多抽 1 张。', mods: { draw: 1 } },
  { id: 'helper-away', tag: '缺人', tx: '一个伙计请假，开场少抽 1 张。', mods: { draw: -1 } },
  { id: 'rival-cut', tag: '对门', tx: '对门压价，今晚这仗多扛 8 点。', mods: { foe: 8 } },
  { id: 'rival-slip', tag: '对门', tx: '对手走神，今晚这仗少扛 8 点。', mods: { foe: -8 } },
  { id: 'found-ledger', tag: '旧账', tx: '柜台底下翻出一张旧账，收回 200 文，信用 −2。', mods: { cash: 200, cred: -2 } },
  { id: 'treat-street', tag: '人情', tx: '请街坊吃了一顿，花 200 文，信用 +4。', mods: { cash: -200, cred: 4 } },
  { id: 'cat-paper', tag: '墨墨', tx: '墨墨叼来一张旧单据，多抽 1 张，花 100 文。', mods: { cash: -100, draw: 1 } },
  { id: 'guild-check', tag: '商会', tx: '商会来查账，信用 −3，挑费多 100 文。', mods: { cred: -3, cost: 100 } }
];

function hashOf(night, seed) {
  var h = ((seed >>> 0) ^ Math.imul((night >>> 0) + 1, 0x9E3779B1)) >>> 0;
  h ^= h >>> 16;
  h = Math.imul(h, 0x85EBCA6B) >>> 0;
  h ^= h >>> 13;
  h = Math.imul(h, 0xC2B2AE35) >>> 0;
  h ^= h >>> 16;
  return h >>> 0;
}

function eventOf(night, seed) {
  var n = Number(night) || 0;
  var s = (typeof seed === 'number' && isFinite(seed)) ? (seed >>> 0) : 0;
  var e = EVENTS[hashOf(n, s) % EVENTS.length];
  var mods = {};
  for (var k in e.mods) mods[k] = e.mods[k];
  return { id: e.id, tag: e.tag, tx: e.tx, mods: mods };
}

module.exports = { EVENTS: EVENTS, eventOf: eventOf, hashOf: hashOf };

});

__def("lib/expansions", function(module, exports, require){
var NIGHTS = require('lib/nights');

var PACKS = {
  'pack-01': {
    packId: 'pack-01',
    name: '雨夜赊账',
    note: '第一包 · 九夜 · 复用第一章到第四章的账',
    nights: [
      { nightIndex: 1, baseNight: 1, title: '雨里那十四杯', boss: '毛利兽 · 雨影', sub: '雨天多卖的，未必是多赚的。', events: ['EV-01-01-A', 'EV-01-01-B', 'EV-01-01-C'] },
      { nightIndex: 2, baseNight: 2, title: '满二十减五', boss: '赠品魇 · 雨檐', sub: '送出去的那杯，也是钱。', events: ['EV-01-02-A', 'EV-01-02-B', 'EV-01-02-C'] },
      { nightIndex: 3, baseNight: 3, title: '交租日', boss: '租契魇 · 湿印', sub: '多出来的量，本钱谁垫。', events: ['EV-01-03-A', 'EV-01-03-B', 'EV-01-03-C'] },
      { nightIndex: 4, baseNight: 4, title: '三个月的账期', boss: '账期兽 · 积水', sub: '钱在别人抽屉里，不算你的。', events: ['EV-01-04-A', 'EV-01-04-B', 'EV-01-04-C'] },
      { nightIndex: 5, baseNight: 5, title: '垫不起的大单', boss: '垫资魇 · 伞下', sub: '接得住单，接不住那笔先付。', events: ['EV-01-05-A', 'EV-01-05-B', 'EV-01-05-C'] },
      { nightIndex: 6, baseNight: 6, title: '借新还旧', boss: '旧债魇 · 回檐', sub: '还上的那笔，只是换了个名字。', events: ['EV-01-06-A', 'EV-01-06-B', 'EV-01-06-C'] },
      { nightIndex: 7, baseNight: 7, title: '雨后的条款', boss: '条款蛇 · 青苔', sub: '小字里藏的，是大钱。', events: ['EV-01-07-A', 'EV-01-07-B', 'EV-01-07-C'] },
      { nightIndex: 8, baseNight: 8, title: '口头的价', boss: '口头魇 · 檐滴', sub: '没写下来的，最后都算你的。', events: ['EV-01-08-A', 'EV-01-08-B', 'EV-01-08-C'] },
      { nightIndex: 9, baseNight: 9, title: '雨停之前', boss: '压价蛇 · 水痕', sub: '价钱是别人给的，路是自己留的。', events: ['EV-01-09-A', 'EV-01-09-B', 'EV-01-09-C'] }
    ]
  },
  'pack-02': {
    packId: 'pack-02',
    name: '夜路分红',
    note: '第二包 · 九夜 · 复用第五章到第八章的账',
    nights: [
      { nightIndex: 1, baseNight: 13, title: '押上的凭据', boss: '凭据魇 · 夜灯', sub: '留一张纸，比记一句话有用。', events: ['EV-02-01-A', 'EV-02-01-B', 'EV-02-01-C'] },
      { nightIndex: 2, baseNight: 14, title: '账上的利', boss: '复利兽 · 灯下', sub: '利滚利，滚的是时间。', events: ['EV-02-02-A', 'EV-02-02-B', 'EV-02-02-C'] },
      { nightIndex: 3, baseNight: 15, title: '担保的人', boss: '担保魇 · 长影', sub: '签字之前，先问他还得起吗。', events: ['EV-02-03-A', 'EV-02-03-B', 'EV-02-03-C'] },
      { nightIndex: 4, baseNight: 16, title: '抵押的货', boss: '抵押蛇 · 暗仓', sub: '货还在，权已经不在你手上。', events: ['EV-02-04-A', 'EV-02-04-B', 'EV-02-04-C'] },
      { nightIndex: 5, baseNight: 17, title: '迟了的账', boss: '滞纳魇 · 更漏', sub: '晚一天，价就不一样。', events: ['EV-02-05-A', 'EV-02-05-B', 'EV-02-05-C'] },
      { nightIndex: 6, baseNight: 18, title: '谁先拿到钱', boss: '顺位蛇 · 走廊', sub: '同样一张欠条，有人先拿。', events: ['EV-02-06-A', 'EV-02-06-B', 'EV-02-06-C'] },
      { nightIndex: 7, baseNight: 19, title: '合同里的空', boss: '空条魇 · 纸背', sub: '空着的那格，将来由别人填。', events: ['EV-02-07-A', 'EV-02-07-B', 'EV-02-07-C'] },
      { nightIndex: 8, baseNight: 20, title: '谈出来的价', boss: '谈判兽 · 桌角', sub: '能走开的人，才谈得动。', events: ['EV-02-08-A', 'EV-02-08-B', 'EV-02-08-C'] },
      { nightIndex: 9, baseNight: 21, title: '账清之后', boss: '清账影 · 归途', sub: '账清了，人还在不在。', events: ['EV-02-09-A', 'EV-02-09-B', 'EV-02-09-C'] }
    ]
  }
};
var PACK_ORDER = ['pack-01', 'pack-02'];

function validate(p) {
  var errs = [];
  if (!p || typeof p !== 'object') return { ok: false, errors: ['pack is not an object'] };
  if (!/^pack-\d\d$/.test(p.packId || '')) errs.push('packId missing');
  if (!p.name) errs.push('name missing');
  if (!Array.isArray(p.nights)) return { ok: false, errors: ['nights missing'] };
  if (p.nights.length !== 9) errs.push('nights!=9 (' + p.nights.length + ')');
  var seen = {};
  var idx = {};
  for (var i = 0; i < p.nights.length; i++) {
    var e = p.nights[i];
    var tag = p.packId + '#night' + (i + 1);
    if (!e || typeof e !== 'object') { errs.push(tag + ' bad night'); continue; }
    if (Number(e.nightIndex) !== i + 1) errs.push(tag + ' nightIndex mismatch');
    if (idx[e.nightIndex]) errs.push(tag + ' duplicate nightIndex');
    idx[e.nightIndex] = 1;
    if (!Number.isFinite(Number(e.baseNight)) || Number(e.baseNight) < 1 || Number(e.baseNight) > NIGHTS.NIGHTS.length) {
      errs.push(tag + ' bad baseNight');
    }
    if (!e.title || !e.boss || !e.sub) errs.push(tag + ' missing title/boss/sub');
    if (!Array.isArray(e.events) || e.events.length < 1) errs.push(tag + ' events missing');
    for (var j = 0; j < (e.events || []).length; j++) {
      var id = e.events[j];
      if (!id || seen[id]) errs.push(tag + ' duplicate/empty event id ' + id);
      seen[id] = 1;
    }
  }
  return { ok: errs.length === 0, errors: errs, eventCount: Object.keys(seen).length };
}

function nightOf(packId, nightIndex) {
  var p = PACKS[packId];
  if (!p) return null;
  var e = null;
  for (var i = 0; i < p.nights.length; i++) if (Number(p.nights[i].nightIndex) === Number(nightIndex)) e = p.nights[i];
  if (!e) return null;
  var base = NIGHTS.nightOf(Number(e.baseNight));
  if (!base) return null;
  var out = {};
  for (var k in base) if (Object.prototype.hasOwnProperty.call(base, k)) out[k] = base[k];
  out.n = (packId === 'pack-02' ? 120 : 100) + Number(e.nightIndex);
  out.ch = base.ch;
  out.packId = packId;
  out.nightIndex = Number(e.nightIndex);
  out.baseNight = Number(e.baseNight);
  out.title = e.title;
  out.boss = e.boss;
  out.sub = e.sub;
  out.events = e.events.slice();
  out.kicker = packId === 'pack-01' ? '雨 夜 · 第 ' + e.nightIndex + ' 夜' : '夜 路 · 第 ' + e.nightIndex + ' 夜';
  return out;
}

function allNights(packId) {
  var p = PACKS[packId];
  if (!p) return [];
  return p.nights.map(function (e) { return nightOf(packId, e.nightIndex); });
}

function enabled(packId) {
  try {
    var v = (typeof wx !== 'undefined' && wx.getStorageSync) ? wx.getStorageSync('lt-expansion') : null;
    return v === packId || (v && v[packId] === true);
  } catch (e) { return false; }
}

function setEnabled(packId) {
  try { if (typeof wx !== 'undefined' && wx.setStorageSync) wx.setStorageSync('lt-expansion', packId); } catch (e) {}
}

module.exports = {
  PACKS: PACKS, PACK_ORDER: PACK_ORDER,
  validate: validate, nightOf: nightOf, allNights: allNights,
  enabled: enabled, setEnabled: setEnabled
};

});

__def("lib/i18n-dict-es", function(module, exports, require){
module.exports = {
  '重摸手牌': 'Robar mano',
  '默认关。打开后每夜第一手前能换一手牌，进阶越高次数越少': 'Desactivado por defecto. Al activarlo, puedes cambiar tu mano inicial una vez por noche; a mayor ascensión, menos intentos.',
  '重 摸 {{rerollLeft}}': 'ROBAR {{rerollLeft}}',
  '重摸手牌：开': 'Robar mano: activado',
  '重摸手牌：关': 'Robar mano: desactivado',
  '文': 'mon',
  '‹ 返 回': '‹ Volver',
  '退出': 'Salir',
  '设置': 'Ajustes',
  '语言': 'Idioma',
  '全屏': 'Pantalla completa',
  '音效': 'Efectos de sonido',
  '主音量': 'Volumen principal',
  '色盲模式': 'Modo daltónico',
  '结算账目正负改用蓝/橙，不用红/绿': 'Usa azul/naranja en vez de rojo/verde para ganancias y pérdidas',
  '云存档': 'Guardado en la nube',
  'Steam 版接通后自动同步；当前只存本地': 'Se sincroniza al conectar la versión de Steam; por ahora solo en local',
  '未连接（本地存档）': 'Sin conexión (solo local)',
  '已连接': 'Conectado',
  '进阶难度': 'Ascensión',
  '每级敌账多一口气；0 为标准': 'Cada nivel da al enemigo un aliento extra; 0 es el estándar',
  '存档': 'Partidas',
  '档案': 'Archivo',
  '账 本': 'LIBROS',
  '有 档': 'CON DATOS',
  '空 白': 'VACÍO',
  '正 在 用': 'EN USO',
  '缺': 'Falta',
  '欠': 'Debe',
  '墨': 'Tinta',
  '毛利': 'Margen',
  '气势': 'Aplomo',
  '信用': 'Crédito',
  '现金': 'Efectivo',
  '头期': 'Primer plazo',
  '版本 {{ver}}': 'Versión {{ver}}',
  '算 了': 'CANCELAR',
  '不买了': 'No lo compro',
  '放回去': 'Devolverlo',
  '再想想': 'Aún no',
  '就做这个': 'Hazlo',
  '跳 过': 'SALTAR',
  '开 打': 'LUCHAR',
  '开 打 前': 'ANTES DE LA LUCHA',
  '入 夜': 'CAE LA NOCHE',
  '天 亮 之 后 再 说': 'DESPUÉS DEL AMANECER',
  '保 住 了': 'CONSERVADO',
  '失 去 了': 'PERDIDO',
  '收起 ✕': 'Cerrar ✕',
  '回看 ↑': 'Repasar ↑',
  '回头看一眼': 'Repasar',
  '回 开 头': 'AL INICIO',
  '回 到 最 开 头': 'VOLVER AL INICIO',
  '收 工 · 回 开 头': 'CIERRE · AL INICIO',
  '这 一 夜 重 打': 'REPETIR ESTA NOCHE',
  '重 打 这 一 夜': 'REPETIR ESTA NOCHE',
  '不 看 了': 'NADA MÁS',
  '做 一 张 账 卡 · 发 给 朋 友': 'CREAR UNA TARJETA · ENVIARLA',
  '截图发给朋友 · 看你能不能也算清这笔账': 'Envía una captura a un amigo · ¿también puede cerrar este libro?',
  '点一下关闭 · 截图即可分享': 'Toca para cerrar · captura para compartir',
  '无 尽 · 轮 转': 'INFINITO · CICLO',
  '翻 知 识 手 册': 'ABRIR EL MANUAL',
  '知 识 手 册': 'MANUAL',
  '显示': 'Mostrar',
  '只给现象': 'Solo el síntoma',
  '继 续 经 营': 'SEGUIR',
  '开 始': 'EMPEZAR',
  '开 始 第 一 夜': 'EMPEZAR LA PRIMERA NOCHE',
  '下 一 步': 'SIGUIENTE',
  '♪ 配音开': '♪ Voz activada',
  '♪ 配音关': '♪ Voz desactivada',
  '♪ 配音': '♪ Voz',
  '♪ 静音': '♪ Silencio',
  '开': 'Activado',
  '关': 'Desactivado',
  '下一夜换皮：': 'La próxima noche cambia de piel:',
  '它还会拿这个再来一次': 'Volverá con esto otra vez',
  '已算穿': 'Descifrado',
  '碰过': 'Tocaste',
  '没碰到': 'Sin tocar',
  '它还没来过你柜台前': 'Todavía no ha llegado a tu mostrador',
  '收起 ⌃': 'Contraer ⌃',
  '展开看这笔账 ⌄': 'Abrir este libro ⌄',
  '收起': 'Contraer',
  '展开': 'Abrir',
  '墨墨说过了': 'Momo ya lo dijo',
  '问墨墨（−1 气势）': 'Preguntar a Momo (−1 aplomo)',
  '蓄势 +50%': 'Reserva +50%',
  '蓄势 留3点': 'Reserva: guarda 3',
  '再 点 一 次': 'TOCA OTRA VEZ',
  '结 束 回 合': 'TERMINAR TURNO',
  '轻点继续 ▼': 'Toca para continuar ▼',
  '轻点跳过打字': 'Toca para saltar el texto',
  '本夜无下注': 'Sin apuesta esta noche',
  '你动手之前押的那一句，账本认不认。': '¿El libro honra la apuesta que hiciste antes de actuar?',
  '写 进 账 本': 'REGISTRARLO',
  '就 这 样 写 下 去': 'ESCRIBIRLO ASÍ',
  '这一夜 · 没过': 'Esta noche · fallida',
  '这一夜 · 过了': 'Esta noche · superada',
  '押对了': 'Acierto',
  '押偏了': 'Fallo',
  '这一夜的工钱已经结过了': 'El jornal de esta noche ya está pagado',
  '今夜的分账': 'El reparto de esta noche',
  '够开门了，还剩': 'Alcanza para abrir; sobra',
  '已在柜里': 'En el armario',
  '已 备 下': 'PREPARADO',
  '已 在 柜 里': 'EN EL ARMARIO',
  '买 下': 'COMPRAR',
  '合 上 账 本': 'CERRAR EL LIBRO',
  '第一笔算穿': 'Primera cuenta descifrada',
  '你在柜台上把一笔账算穿了。名字是后来才有的。': 'Descifraste una cuenta en el mostrador. El nombre llegó después.',
  '押准三回': 'Tres aciertos',
  '动手之前押的那句话，账本认了三次。': 'El libro honró tres veces la apuesta que hiciste antes de actuar.',
  '没问墨墨': 'Nunca preguntaste a Momo',
  '有一整夜，你没让任何人替你先看一眼。': 'Hubo una noche entera en que no dejaste que nadie mirara primero.',
  '抽屉没瘪': 'El cajón no se vació',
  '一夜过去，铺子的钱没少。': 'Pasó una noche y el dinero de la tienda no mermó.',
  '名声还在': 'Nombre intacto',
  '一夜打完，街上的信任还守在三十以上。': 'Tras una noche de lucha, la calle aún confía en ti por encima de treinta.',
  '撑过第一月': 'Superaste el primer mes',
  '欠条的头期交上了，铺子还在。': 'Pagaste el primer plazo del pagaré y la tienda sigue en pie.',
  '八笔都认得': 'Conoces las ocho cuentas',
  '知识手册里那些真账，你一笔不落都算穿过。': 'Todas las cuentas reales del manual: las descifraste sin dejar ninguna.',
  '又开一轮': 'Otro ciclo',
  '账魇换了规矩，你还是把门打开了。': 'El Espectro cambió las reglas; aun así abriste la puerta.',
  '清晨': 'Amanecer',
  '午后': 'Tarde',
  '黄昏': 'Anochecer',
  '天黑了': 'Anochece',
  '开门做生意': 'Abrir al público',
  '把门板摘下来，做一天买卖。': 'Quita las tablas y negocia un día.',
  '去豆行挑豆子': 'Elegir granos en la casa de granos',
  '亲手挑一遍，才知道哪一袋掺了陈的。': 'Escógelos tú mismo y sabrás qué saco lleva grano viejo.',
  '修整铺子': 'Arreglar la tienda',
  '补一块板，换一盏灯。铺子会记住。': 'Una tabla reparada, una lámpara cambiada. La tienda lo recuerda.',
  '去街口打听': 'Preguntar en la esquina',
  '蹲在茶摊边上听半天，总有一句有用。': 'Medio día junto al puesto de té: alguna frase servirá.',
  '陪谁坐一会儿': 'Sentarte un rato con alguien',
  '烧一壶水，坐下。什么都不干。': 'Hierve agua y siéntate. Sin hacer nada.',
  '一个猫窝': 'Una cama de gato',
  '它晚上有地方睡了（不加任何数值）': 'Ya tiene dónde dormir de noche (sin cambios numéricos)',
  '一只小泥炉': 'Un hornillo de barro',
  '每夜开局气势 +1': '+1 de aplomo al empezar cada noche',
  '两盏新灯笼': 'Dos farolillos nuevos',
  '每夜一开场就看得到它在算哪一笔': 'Ves qué cuenta calcula desde el inicio de cada noche',
  '两张新凳': 'Dos taburetes nuevos',
  '开门做生意的收入 +50%': '+50% de ingresos al abrir al público',
  '账簿': 'LIBRO',
  '小镇': 'PUEBLO',
  '今晚 · {{goal}}': 'Esta noche · {{goal}}',
  '今晚这一单，先学：': 'La orden de esta noche; aprende primero:',
  '你借给铺子': 'Prestaste a la tienda',
  '文 · 这一笔它还不上': 'mon · esto no lo puede pagar',
  '债主都在同一本簿子上，只是利息不一样。': 'Todos los acreedores están en el mismo libro. Solo cambia el interés.',
  '月账 · {{mon.dayTx}}': 'Libro del mes · {{mon.dayTx}}',
  '已还 {{mon.paidTx}} / {{mon.totalTx}}': 'Pagado {{mon.paidTx}} / {{mon.totalTx}}',
  '赊货簿 · 还欠 {{cred.owedTx}}': 'Libro de fiados · debe {{cred.owedTx}}',
  '还能赊 {{cred.canTx}}': 'Crédito disponible {{cred.canTx}}',
  '约 5 分钟一夜 · 可随时退出': '≈5 min por noche · salir cuando quieras',
  '玩法术语': 'Glosario',
  '知识手册': 'Manual',
  '不还 ·': 'sin pagar ·',
  '它不会告诉你出哪张': 'No te dirá qué carta jugar',
  '档案记下：': 'El registro dice:',
  '第 {{chNo}} 章': 'Capítulo {{chNo}}',
  '这局打完，账本会告诉你押得对不对。': 'Al terminar, el libro te dirá si acertaste.',
  '改了立刻生效，存在本地，不上传': 'Se aplica al instante, se guarda en local, nunca se sube',
  '铺子里的环境声与主题曲': 'Ambiente y tema de la tienda',
  '出牌、破招、翻账的短音': 'Sonidos cortos de cartas, quiebres y páginas',
  '桌面端把窗口铺满屏幕': 'Llenar la pantalla en escritorio',
  '场边提示': 'Consejos del entrenador',
  '云掌柜在你出牌前点一句「该看哪个数」': 'El intendente Yun te dice qué número mirar antes de jugar.',
  '这一夜错在：{{replay.tx}}': 'El error de esta noche: {{replay.tx}}',
  '切界面语言（剧情暂时仍是中文）': 'Cambiar idioma de la interfaz (la historia sigue en chino)',
  '返回标题': 'Volver al título',
  '这一夜不算，进度照旧': 'Esta noche no cuenta; el progreso sigue igual',
  '回标题。存档已经落盘，不会丢': 'Al título. La partida ya está guardada.',
  '一号': 'Libro 1',
  '二号': 'Libro 2',
  '三号': 'Libro 3',
  '三格账，各归各的。换格不删东西。': 'Tres libros, cada uno aparte. Cambiar no borra nada.',
  '清空这一格': 'Vaciar este libro',
  '换格之后回到封面，接着打的就是这一格的账。知识卡、工钱、赊货簿都跟着格子走。': 'Al cambiar y volver a la portada, sigues con el libro de ese espacio. Cartas, jornal y libro de fiados siguen al espacio.',
  '空着': 'Vacío',
  '点它就在这一格从头开一局': 'Toca para empezar de cero en este libro',
  '正在用这一格': 'Ya usas este libro',
  '换到这一格？别的那格不会丢。': '¿Cambiar a este libro? El otro no se toca.',
  '清空这一格？里面的进度就没了。': '¿Vaciar este libro? Su progreso se pierde.',
  '换 过 去': 'CAMBIAR',
  '清 空': 'VACIAR',
  '这十三个词看懂了，这一章就通了': 'Entiende estas trece palabras y el capítulo se abre',
  '数字和规则是同一份：战场里怎么算，这里就怎么写。': 'Números y reglas son una sola copia: lo que se calcula en el combate, aquí se escribe.',
  '铺子档案': 'Archivo de la tienda',
  '你做过什么、每张牌为什么是这个数': 'Qué has hecho y por qué cada carta cuesta lo que cuesta',
  '数字和规则都从代码里现取，不在这页另存一份。': 'Números y reglas se leen del código en vivo; esta página no guarda otra copia.',
  '牌库说明': 'La baraja, explicada',
  '{{cards.length}} 张牌 · 起手气势 {{consts.en0}}/{{consts.enMax}} · 每回合最多 {{consts.plays}} 张': '{{cards.length}} cartas · aplomo inicial {{consts.en0}}/{{consts.enMax}} · hasta {{consts.plays}} por turno',
  '伤害 {{item.dmg}} · 减伤 {{item.block}} · 抽 {{item.draw}} · 回气 {{item.en}}': 'Daño {{item.dmg}} · Bloqueo {{item.block}} · Robo {{item.draw}} · Aplomo +{{item.en}}',
  '{{item.cost}} 气': '{{item.cost}} de aplomo',
  '费 {{item.cost}}': 'Coste {{item.cost}}',
  '代价 · {{item.cost}}': 'Coste · {{item.cost}}',
  '算的是 · {{item.tag}}': 'Cuenta · {{item.tag}}',
  '每夜 {{item.rate}}': '{{item.rate}} por noche',
  '成就簿': 'Logros',
  '成就不发钱、不发信用。它只是账本记得你做过什么。': 'Los logros no dan dinero ni crédito. Solo el libro recuerda lo que hiciste.',
  '留下 {{ach.got}} / {{ach.total}} 件事': '{{ach.got}} / {{ach.total}} conservados',
  '留下什么 · 清掉什么': 'Qué se queda · qué se borra',
  '留下：知识手册、成就、周目数。清掉：现金、信用、夜数、柜上的工钱和货、账魇的记性。不清记性的话，第二周目第一夜就摆着上轮押错的账，惩罚和行为对不上。': 'Se queda: el manual, los logros, el número de ciclos. Se borra: efectivo, crédito, noches, jornal y mercancía del mostrador, y la memoria del Espectro. Si conservas la memoria, el ciclo dos abre con las apuestas fallidas del anterior sobre la mesa: el castigo no cuadraría con el acto.',
  '账魇的记性（押错的那笔下一夜换皮再来）只管这一轮。二周目是整季重新开门：学到的东西留下，规矩变紧。': 'La memoria del Espectro (una apuesta fallida vuelve la noche siguiente con otra piel) dura solo este ciclo. Un nuevo ciclo reabre la temporada entera: lo aprendido se queda, las reglas se aprietan.',
  '第二周目起，每回合抽屉再少 2%。它不是今晚这张单子上的条款，划不掉——只能靠多算一遍熬过去。': 'Desde el segundo ciclo, el cajón pierde otro 2% cada turno. No es una cláusula del pedido de esta noche y no se puede tachar: solo queda calcularlo de nuevo y aguantar.',
  '轮次规则': 'Reglas del ciclo',
  '这一轮 · 第 {{cycle.now}} 周目': 'Este ciclo · ciclo {{cycle.now}}',
  '当前难度系数 ×{{cycle.scale}}': 'Dificultad actual ×{{cycle.scale}}',
  '下一轮 ×{{cycle.next}}。敌人的招按这个系数掏钱，敌血也按它加厚。第一周目系数恒为 1，一个字节都没改。': 'Siguiente ciclo ×{{cycle.next}}. Las jugadas enemigas drenan efectivo con este factor y su vida engorda igual. En el primer ciclo el factor es siempre 1: ni un byte ha cambiado.',
  '上一轮的旧账': 'Deudas del ciclo anterior',
  '这套难度还没验过': 'Esta dificultad aún no se ha verificado',
  '所有数值都还没有真人试玩记录。这里写的是「为什么先定成这个数」和「靠什么验证」，不是保证它已经平衡。': 'Ningún valor tiene aún registro de pruebas reales. Lo que se escribe aquí es por qué se fijó cada número y cómo se comprueba, no una promesa de que ya esté equilibrado.',
  '为什么是这个数': 'Por qué este número',
  '怎么验证': 'Cómo se comprueba',
  '现实里': 'En la vida real',
  '· 清标记': '· limpiar la marca',
  '· 穿透': '· perforar',
  '/ {{total}} 笔算穿': '/ {{total}} cuentas descifradas',
  '碰过 {{met}} 笔': 'Tocaste {{met}} cuentas',
  '账魇还记着你 {{hardN}} 笔': 'El Espectro aún recuerda {{hardN}} apuestas',
  '还没走到的地方 · {{futureCount}} 笔账': 'Donde aún no llegas · {{futureCount}} cuentas',
  '这一夜你在算的，其实就是这几笔账': 'Lo que calculas esta noche son, en realidad, estas pocas cuentas',
  '这笔账怎么算': 'Cómo funciona esta cuenta',
  '错在哪': 'Dónde falló',
  '它当时说': 'Lo que dijo entonces',
  '下一夜它会换个说法，先把这几笔摆到柜台上。': 'La próxima noche lo dirá de otro modo. Por ahora, estas cuentas están sobre el mostrador.',
  '后面几章才有。这里只留名字，不给解法——到了那一夜，你自己算。': 'Está en capítulos posteriores. Aquí solo queda el nombre, sin solución: esa noche, calcula tú.',
  '这里不会告诉你出哪张牌。牌在手上，账在你脑子里。': 'Aquí no te dirán qué carta jugar. Las cartas están en tu mano; las cuentas, en tu cabeza.',
  '序 · 三 天': 'PRÓLOGO · TRES DÍAS',
  '开 场 之 前': 'ANTES DEL COMIENZO',
  '一 · 先 认 四 个 数': '1 · APRENDE LOS CUATRO NÚMEROS',
  '二 · 今 晚 这 一 单': '2 · EL PEDIDO DE ESTA NOCHE',
  '今 天 在 场 的 人': 'QUIÉNES ESTÁN HOY',
  '门 口 站 着 三 个 人': 'TRES PERSONAS EN LA PUERTA',
  '这四个数，决定你今晚关不关门': 'Estos cuatro números deciden si cierras esta noche',
  '账簿小镇靠一本总账立着，谁欠谁多少，全记在上面。账算错了没人改，欠的、赖的、抹平的，一笔一笔沉下去。沉久了，从账页里爬出来的东西，就叫': 'Ledger Town se sostiene sobre un gran libro donde se anota cuánto debe cada quien. Nadie corrige una suma mal hecha: lo debido, lo esquivado o lo borrado se hunde entrada a entrada. Tras hundirse mucho tiempo, algo repta fuera de las páginas. Se llama',
  '账魇': 'el Espectro',
  '。你要做的不是杀它，是把它算清楚——账清了，它就不疼了，也就散了。': '. No debes matarlo, sino cuadrar sus números: cuando la cuenta cierra, deja de doler y se deshace.',
  '账魇身上写着一个算错的概念。把这一笔算穿，它就散了。打它，就是算清这笔账。': 'El Espectro lleva escrito un concepto mal calculado. Descifra esa cuenta y se deshace. Luchar contra él es cerrar esa cuenta.',
  '。刚从城里回来，接下舅舅留下的这间铺子——半间记账，半间卖茶。柜台底下压着的就是这张纸。': '. Recién llegado de la ciudad, tomas la tienda que dejó tu tío: mitad contabilidad, mitad té. Este papel estaba bajo el mostrador.',
  '欠条：八,〇〇〇文。': 'Pagaré: 8,000 mon.',
  '三天内先交头期': 'Primer plazo en tres días',
  '。交不上，铺子收走。': '. Si fallas, se llevan la tienda.',
  '你叫': 'Te llamas',
  '接手铺子的新人': 'el novato que tomó la tienda',
  '算了一辈子账': 'pasó la vida entre cuentas',
  '他在这间铺子里待了四十年。他不替你还钱，只肯教你一件事：': 'Lleva cuarenta años en esta tienda. No pagará tus deudas; te enseñará una cosa:',
  '卖一杯，到底赚不赚。': 'Una taza vendida: ¿de verdad ganas?',
  '十二杯': 'doce tazas',
  '四文一杯': 'cuatro mon por taza',
  '它今天叼回来的': 'lo que trajo hoy',
  '它身上的账': 'la cuenta que lleva encima',
  '它不邪恶。它只是一笔': 'No es malvado. Es solo una cuenta',
  '没算清的账': 'sin saldar',
  '算穿它，它就散了': 'descífrala y se deshace',
  '你的命': 'Tu vida',
  '抽屉里还能动的钱。归零，铺子就关门。打架的时候，它就是你的血条。': 'El dinero que el cajón aún puede mover. A cero, la tienda cierra. En combate, es tu barra de vida.',
  '你的脸面': 'Tu nombre',
  '这条街上还有多少人肯信你。挨打时它先替你挡，挡完了才轮到现金。': 'Cuánta gente de esta calle aún confía en ti. En combate recibe el golpe primero; el efectivo solo después.',
  '今天的底气': 'Tu aplomo de hoy',
  '一天里你还能张几次口。每张牌左上角就是要花的气势。留着不打能攒成蓄势。': 'Cuántas veces puedes hablar aún en un día. La esquina de cada carta es el aplomo que cuesta. Si la guardas, se acumula en reserva.',
  '你只能做一件事：怎么接': 'Solo puedes hacer una cosa: cómo recibirlo',
  '三个都合法，但每个都有代价。选哪个，今晚就打什么样的仗。': 'Las tres son legales, y cada una cuesta algo. Elige una y decide qué clase de lucha será esta noche.',
  '三句话，决定你怎么打': 'Tres frases deciden cómo luchas',
  '敌人的血条': 'La barra de vida del enemigo',
  '商会的人把一张纸拍在柜台上': 'Un hombre del gremio golpea un papel en el mostrador',
  '，出价': ', ofreciendo',
  '阿吉跑进来说，街口有人一口气要': 'Aji entra corriendo: alguien en la esquina quiere todo de golpe',
  '今晚这一夜的挑费 1,200 文。柜底那点钱不够，先赊六百。': 'El gasto de esta noche es 1,200 mon. Lo que hay bajo el mostrador no alcanza: fía 600 primero.',
  '旧欠的利，薛渡先扣下；柜底给你留六百。': 'Xue Du se queda primero con el interés viejo; bajo el mostrador te deja 600.',
  '薛渡把一本簿子推过来': 'Xue Du empuja un libro hacia ti',
  '赊货簿上写的是数目。数目背后，是三户人家这个月的日子。': 'El libro de fiados anota cifras. Detrás de cada cifra está el mes de tres familias.',
  '两千四百文，三夜还清。': '2,400 mon, saldados en tres noches.',
  '刚才，柜台后面那本账自己翻了一页。': 'Hace un momento, el libro tras el mostrador pasó una página solo.',
  '今晚，第一头已经进门了。': 'Esta noche, el primero ya cruzó la puerta.',
  '要不要让铺子里的人出声？': '¿Quieres que la gente de la tienda hable?',
  '开声音（推荐）': 'Con sonido (recomendado)',
  '先静音': 'Silenciar por ahora',
  '这一屋子人很爱说话。你可以现在选，也可以以后在右上角改。不跟随手机静音键。': 'Esta gente habla mucho. Elige ahora o cámbialo luego arriba a la derecha. No sigue el modo silencio del móvil.',
  '顺带一句，这镇子是怎么回事': 'De paso, ¿qué es este pueblo?',
  '记不住没关系。战斗左下角有个「?」，随时点开查。': 'No hace falta memorizarlo. Hay un «?» abajo a la izquierda en combate: ábrelo cuando quieras.',
  '选完就进第一夜。想改随时能改，进战斗之前都算数。': 'Al elegir, empieza la primera noche. Puedes cambiarlo cuando quieras antes del combate.',
  '云掌柜': 'Yun el intendente',
  '云掌柜没吭声。柜台后面现在站着的是你。': 'Yun el intendente calla. Ahora eres tú quien está tras el mostrador.',
  '云掌柜：': 'Yun el intendente:',
  '小满': 'Xiaoman',
  '阿吉': 'Aji',
  '跑腿伙计': 'el recadero',
  '「别拍它。它今天脾气不好。」': '«No lo acaricies. Hoy está de mal humor.»',
  '三,〇〇〇': '3,000',
  '十 二 杯': 'DOCE TAZAS',
  '天 黑 了 · 入 夜': 'ANOCHECE · CAE LA NOCHE',
  '{{item.price}} 文': '{{item.price}} mon',
  '还差 {{item.short}} 文': 'Faltan {{item.short}} mon',
  '已在铺子里': 'Ya está en la tienda',
  '柜子里': 'En el armario',
  '墨墨': 'Momo',
  '买下的东西会一直留在铺子里，这一章结束也不搬走。': 'Lo comprado se queda en la tienda; no se muda al acabar el capítulo.',
  '{{nightKicker}} · 接单之前': '{{nightKicker}} · antes del pedido',
  '{{nightKicker}} · 账散了': '{{nightKicker}} · la cuenta se disipó',
  '{{nightKicker}} · 它散了': '{{nightKicker}} · se deshizo',
  '先押一句': 'Haz tu apuesta primero',
  '押完就开打。押错了不扣你东西，但它会记住。': 'Apuesta y lucha. Fallar no te cuesta nada ahora, pero lo recordará.',
  '押的那一句': 'Tu apuesta',
  '你押的': 'Lo que apostaste',
  '你刚才讲': 'Acabas de decir',
  '自己讲一遍': 'Dilo tú mismo',
  '讲错不扣钱': 'Un error no cuesta dinero',
  '账上认：{{teachInline.truth}}': 'El libro dice: {{teachInline.truth}}',
  '账上实际': 'En realidad en el libro:',
  '这一笔错在': 'El error está en',
  '账本还没摊开。你先说说，今晚这笔错在哪。': 'El libro aún no está abierto. Dime primero: ¿dónde falló la cuenta de esta noche?',
  '本夜说过的话': 'Lo dicho esta noche',
  '还没有人开口。': 'Nadie ha hablado aún.',
  '气势 {{en}}/{{enMax}} · 信用 {{credPct}} · 第 {{turnN}}/{{turnMax}} 手': 'Aplomo {{en}}/{{enMax}} · Crédito {{credPct}} · Turno {{turnN}}/{{turnMax}}',
  '气势不够 · 打不出去': 'Sin aplomo · no puedes jugarla',
  '连环 ×{{combo}}': 'Cadena ×{{combo}}',
  '这一手掏走：{{hurtTx}}': 'Esta jugada se lleva: {{hurtTx}}',
  '敌方这一手掉多少': 'Qué te quita esta jugada',
  '抽 屉 里（铺子的钱）': 'CAJÓN (EL DINERO DE LA TIENDA)',
  '抽屉里（铺子的钱）': 'Cajón (el dinero de la tienda)',
  '抽屉里还剩': 'Queda en el cajón:',
  '欠条还剩 {{owedOpen}} 文 · 柜底一文不剩': 'Queda {{owedOpen}} mon del pagaré · nada bajo el mostrador',
  '这张欠条 · 还差多少': 'Este pagaré · cuánto falta',
  '这张欠条还剩': 'A este pagaré le queda',
  '离还清还差': 'Falta para saldar:',
  '交头期前，抽屉里': 'Antes del plazo, el cajón tiene',
  '交完剩': 'tras pagar,',
  '明天进货要留': 'Guarda para el surtido de mañana:',
  '文 · 还差': 'mon · faltan',
  '这一夜要算': 'La suma de esta noche:',
  '离这个数，{{res.goalGapTx}}': 'Hasta el objetivo, {{res.goalGapTx}}',
  '进 第 {{res.night + 1}} 夜': 'A LA NOCHE {{res.night + 1}}',
  '撑到第 {{res.night}} 夜': 'Llegaste a la noche {{res.night}}',
  '最好 {{endlessBest}} 夜': 'Mejor: noche {{endlessBest}}',
  '这 {{res.needleTotal}} 笔账已收进知识手册 · 算穿 {{learnTx}} ›': '{{res.needleTotal}} cuentas archivadas en el manual · descifradas {{learnTx}} ›',
  '避雷针 {{needleN}}': 'Pararrayos {{needleN}}',
  '避雷针 {{res.needleCount}}/{{res.needleTotal}}': 'Pararrayos {{res.needleCount}}/{{res.needleTotal}}',
  '算穿 {{learnTx}}': 'descifradas {{learnTx}}',
  '{{shareCard.cashTx}} 文': '{{shareCard.cashTx}} mon',
  '{{shareCard.debtTx}} 文': '{{shareCard.debtTx}} mon',
  '公 开 假 账 · 真 相': 'LA CUENTA FALSA · LA VERDAD',
  '接 手 商 会 · 秩 序': 'TOMAR EL GREMIO · ORDEN',
  '带 阿 吉 走 · 走 人': 'LLEVAR A AJI · MARCHARSE',
  '账 簿 小 镇': 'LEDGER TOWN',
  '今 晚 不 赊': 'SIN FIADO ESTA NOCHE',
  '后 巷 · 货 架': 'CALLEJÓN · EL ESTANTE',
  '第 二 章 · 赊 货 簿': 'CAPÍTULO DOS · EL LIBRO DE FIADOS',
  '月 账 · {{shop.mon.dayTx}}': 'LIBRO DEL MES · {{shop.mon.dayTx}}',
  '已还 {{shop.mon.paidTx}} / {{shop.mon.totalTx}}': 'Pagado {{shop.mon.paidTx}} / {{shop.mon.totalTx}}',
  '{{shop.mon.cashTx}} 文': '{{shop.mon.cashTx}} mon',
  '{{shop.mon.owedTx}} 文': '{{shop.mon.owedTx}} mon',
  '薪 水': 'JORNAL',
  '今夜进柜': 'Al armario esta noche',
  '柜子里 · 你自己的钱': 'Armario · tu propio dinero',
  '{{shop.purse}} 文': '{{shop.purse}} mon',
  '已还': 'Pagado',
  '还能赊 {{shop.cred.canTx}}': 'Crédito disponible {{shop.cred.canTx}}',
  '赊 货 簿 · 还 欠 {{shop.cred.owedTx}}': 'LIBRO DE FIADOS · DEBE {{shop.cred.owedTx}}',
  '你还能欠': 'Aún puedes deber',
  '上限 {{credit.limit}} 文。这不是你的钱，是别人愿意让你先拿货的那个数。': 'Límite {{credit.limit}} mon. No es tu dinero: es lo que otros te dejan tomar en mercancía.',
  '第二章里，每晚打烊先还 {{credit.minPay}} 文，连着三夜是 {{credit.minPay * 3}} 文。要是赊满 {{credit.limit}} 文，这三天还掉的连一半都不到 —— 赊来的账，本来就不是靠三天还清的。': 'En el capítulo dos, cada noche al cerrar pagas primero {{credit.minPay}} mon; en tres noches, {{credit.minPay * 3}} mon. Si fías hasta {{credit.limit}} mon, en tres días no se cubre ni la mitad: una cuenta al fiado no se salda en tres días.',
  '赊 {{credit.nightBorrow}} 文 · {{item.who}}': 'Fiar {{credit.nightBorrow}} mon · {{item.who}}',
  '这一夜没还上：短 {{res.creditPay.short}} 文，欠款再添 {{res.creditPay.fee}} 文，信用 −{{res.creditPay.credHit}}。': 'Esta noche no se pagó: faltan {{res.creditPay.short}} mon, se añaden {{res.creditPay.fee}} mon a la deuda, crédito −{{res.creditPay.credHit}}.',
  '这一期还了 {{res.creditPay.paid}} 文给{{res.creditPay.who}}，簿上还欠 {{res.creditPay.owedTotal}} 文。': 'Este plazo pagaste {{res.creditPay.paid}} mon a {{res.creditPay.who}}; el libro aún debe {{res.creditPay.owedTotal}} mon.',
  '手上的钱只够挑一两件。看下一夜要怎么打，再决定买什么。': 'El dinero solo alcanza para una o dos cosas. Mira cómo será la próxima noche y decide qué comprar.',
  '把 这 笔 钱 留 给 铺 子': 'DEJARLO PARA LA TIENDA',
  '把 柜 子 里 的 钱 垫 进 去': 'PONER EL ARMARIO',
  '你柜子里攒了 {{shop.purse}} 文。垫进去能补 {{shop.closing.cover}} 文 —— 然后你的柜子就空了。': 'Has ahorrado {{shop.purse}} mon en el armario. Si lo pones, cubres {{shop.closing.cover}} mon... y el armario queda vacío.',
  '这 {{shop.purse}} 文借出去，这一章就看不见它了。铺子不会赖，但也还不上。': 'Presta estos {{shop.purse}} mon y no los verás en este capítulo. La tienda no lo negará, pero no puede pagarlo.',
  '你留下了 {{shop.closing.lent}} 文。柜子空了，账上记你一笔。': 'Dejaste {{shop.closing.lent}} mon. El armario queda vacío y queda anotado a tu nombre.',
  '垫进去 {{shop.closing.padded}} 文，柜子空了。': 'Pusiste {{shop.closing.padded}} mon; el armario quedó vacío.',
  '柜子里一文也没有。这个洞只能记在掌柜账上。': 'No hay ni un mon en el armario. Este agujero va a la cuenta del tendero.',
  '柜子里那点工钱清了。往后开铺子的本钱，不是攒的，是欠的。': 'El poco jornal del armario se gastó. De ahora en adelante, el capital para abrir no se ahorra: se debe.',
  '头期交上了，明天的本钱也留住了。柜子里这 {{shop.purse}} 文，是你自己的，跟铺子没关系。': 'Pagaste el plazo y guardaste el capital de mañana. Estos {{shop.purse}} mon del armario son tuyos, nada que ver con la tienda.',
  '{{shop.closing.beforeRent}} 文': '{{shop.closing.beforeRent}} mon',
  '{{shop.closing.cash}} 文': '{{shop.closing.cash}} mon',
  '{{shop.closing.done ? shop.closing.cash - shop.closing.keep : shop.closing.need}} 文': '{{shop.closing.done ? shop.closing.cash - shop.closing.keep : shop.closing.need}} mon',
  '− {{shop.closing.keep}} 文': '− {{shop.closing.keep}} mon',
  '− {{shop.closing.rent}} 文': '− {{shop.closing.rent}} mon',
  '{{shop.gain.total}} 文': '{{shop.gain.total}} mon'
};

});

__def("lib/i18n-dict-ja", function(module, exports, require){
module.exports = {
  '重摸手牌': '手札の引き直し',
  '默认关。打开后每夜第一手前能换一手牌，进阶越高次数越少': '初期状態はオフ。オンにすると各夜の最初の一手前に手札を一度だけ引き直せる。昇華が高いほど回数が減る。',
  '重 摸 {{rerollLeft}}': '引 き 直 し {{rerollLeft}}',
  '重摸手牌：开': '手札の引き直し：オン',
  '重摸手牌：关': '手札の引き直し：オフ',
  '文': 'モン',
  '‹ 返 回': '‹ 戻る',
  '退出': '終了',
  '设置': '設定',
  '语言': '言語',
  '全屏': '全画面',
  '音效': '効果音',
  '主音量': '主音量',
  '色盲模式': '色覚サポート',
  '结算账目正负改用蓝/橙，不用红/绿': '損益の表示色を赤/緑ではなく青/橙にします',
  '云存档': 'クラウドセーブ',
  'Steam 版接通后自动同步；当前只存本地': 'Steam版に接続すると自動同期。現在はローカルのみ',
  '未连接（本地存档）': '未接続（ローカル保存）',
  '已连接': '接続済み',
  '进阶难度': '昇華難易度',
  '每级敌账多一口气；0 为标准': '1レベルごとに敵の帳簿が一息増える。0が標準',
  '存档': 'セーブ',
  '档案': '記録',
  '账 本': '帳 簿',
  '有 档': 'セーブあり',
  '空 白': '空',
  '正 在 用': '使用中',
  '缺': '不足',
  '欠': '借り',
  '墨': 'インク',
  '毛利': '粗利',
  '气势': '気勢',
  '信用': '信用',
  '现金': '現金',
  '头期': '頭金',
  '版本 {{ver}}': 'バージョン {{ver}}',
  '算 了': 'やめる',
  '不买了': '買わない',
  '放回去': '戻す',
  '再想想': 'まだいい',
  '就做这个': 'これにする',
  '跳 过': 'スキップ',
  '开 打': '戦う',
  '开 打 前': '戦う前に',
  '入 夜': '夜に入る',
  '天 亮 之 后 再 说': '夜明け後に',
  '保 住 了': '守った',
  '失 去 了': '失った',
  '收起 ✕': '閉じる ✕',
  '回看 ↑': '振り返る ↑',
  '回头看一眼': '振り返る',
  '回 开 头': '最初へ',
  '回 到 最 开 头': '最初に戻る',
  '收 工 · 回 开 头': '閉店 · 最初へ',
  '这 一 夜 重 打': 'この夜をやり直す',
  '重 打 这 一 夜': 'この夜をやり直す',
  '不 看 了': 'もう見ない',
  '做 一 张 账 卡 · 发 给 朋 友': '帳カードを作る · 友達に送る',
  '截图发给朋友 · 看你能不能也算清这笔账': 'スクショして友達に送ろう。この帳、あなたも解ける？',
  '点一下关闭 · 截图即可分享': 'タップで閉じる · スクショで共有',
  '无 尽 · 轮 转': '無限 · 輪廻',
  '翻 知 识 手 册': '知識手帳を開く',
  '知 识 手 册': '知識手帳',
  '显示': '表示',
  '只给现象': '現象だけ',
  '继 续 经 营': '営業を続ける',
  '开 始': '開始',
  '开 始 第 一 夜': '第一夜を始める',
  '下 一 步': '次へ',
  '♪ 配音开': '♪ 音声オン',
  '♪ 配音关': '♪ 音声オフ',
  '♪ 配音': '♪ 音声',
  '♪ 静音': '♪ ミュート',
  '开': 'オン',
  '关': 'オフ',
  '下一夜换皮：': '次の夜は姿を変えて：',
  '它还会拿这个再来一次': 'こいつでもう一度来る',
  '已算穿': '看破済み',
  '碰过': '触れた',
  '没碰到': '触れていない',
  '它还没来过你柜台前': 'まだカウンターに来ていない',
  '收起 ⌃': '閉じる ⌃',
  '展开看这笔账 ⌄': 'この帳を開く ⌄',
  '收起': '閉じる',
  '展开': '開く',
  '墨墨说过了': 'Momoが言った',
  '问墨墨（−1 气势）': 'Momoに聞く（気勢 −1）',
  '蓄势 +50%': '蓄勢 +50%',
  '蓄势 留3点': '蓄勢 3点残す',
  '再 点 一 次': 'もう一度タップ',
  '结 束 回 合': 'ターン終了',
  '轻点继续 ▼': 'タップで続く ▼',
  '轻点跳过打字': 'タップで表示を省略',
  '本夜无下注': '今夜は賭けなし',
  '你动手之前押的那一句，账本认不认。': '動く前に賭けた一言を、帳簿は認めるか。',
  '写 进 账 本': '帳簿に書く',
  '就 这 样 写 下 去': 'これで書き進める',
  '这一夜 · 没过': '今夜 · 失敗',
  '这一夜 · 过了': '今夜 · 突破',
  '押对了': '的中',
  '押偏了': '外れ',
  '这一夜的工钱已经结过了': '今夜の賃金はもう払った',
  '今夜的分账': '今夜の分け前',
  '够开门了，还剩': '開店分は足りた。残り',
  '已在柜里': '櫃に入れ済み',
  '已 备 下': '用 意 済 み',
  '已 在 柜 里': '櫃 に 入 れ 済 み',
  '买 下': '買 う',
  '合 上 账 本': '帳 簿 を 閉 じ る',
  '第一笔算穿': '初めての看破',
  '你在柜台上把一笔账算穿了。名字是后来才有的。': 'カウンターで一つの帳を看破した。名前は後からついた。',
  '押准三回': '三度の的中',
  '动手之前押的那句话，账本认了三次。': '動く前の賭け言葉を、帳簿が三度認めた。',
  '没问墨墨': 'Momoに聞かなかった',
  '有一整夜，你没让任何人替你先看一眼。': 'ある一晩、誰にも先に見せなかった。',
  '抽屉没瘪': '引き出しは減らなかった',
  '一夜过去，铺子的钱没少。': '一晩経っても、店の金は減らなかった。',
  '名声还在': '名は残った',
  '一夜打完，街上的信任还守在三十以上。': '一晩戦い終えても、通りの信頼は三十を超えていた。',
  '撑过第一月': '最初の月を乗り切った',
  '欠条的头期交上了，铺子还在。': '借用書の頭金を払い、店は残った。',
  '八笔都认得': '八つの帳をすべて知る',
  '知识手册里那些真账，你一笔不落都算穿过。': '知識手帳の本物の帳を、一つ残らず看破した。',
  '又开一轮': 'また一周',
  '账魇换了规矩，你还是把门打开了。': '帳簿の亡霊が規則を変えても、あなたは扉を開けた。',
  '清晨': '夜明け',
  '午后': '午後',
  '黄昏': '夕暮れ',
  '天黑了': '日が暮れた',
  '开门做生意': '店を開けて商う',
  '把门板摘下来，做一天买卖。': '戸板を外して、一日商おう。',
  '去豆行挑豆子': '豆屋で豆を選ぶ',
  '亲手挑一遍，才知道哪一袋掺了陈的。': '自分の手で選べば、どの袋に古いのが混ざっているか分かる。',
  '修整铺子': '店を整える',
  '补一块板，换一盏灯。铺子会记住。': '板を一枚継ぎ、灯を一つ替える。店は覚えている。',
  '去街口打听': '街角で聞き込み',
  '蹲在茶摊边上听半天，总有一句有用。': '茶屋の端で半日聞いていれば、一つは役に立つ。',
  '陪谁坐一会儿': '誰かと少し座る',
  '烧一壶水，坐下。什么都不干。': '湯を沸かして、座る。何もしない。',
  '一个猫窝': '猫の寝床',
  '它晚上有地方睡了（不加任何数值）': '夜に寝る場所ができた（数値は変わりません）',
  '一只小泥炉': '小さな土コンロ',
  '每夜开局气势 +1': '毎夜の開始時、気勢 +1',
  '两盏新灯笼': '新しい灯籠二つ',
  '每夜一开场就看得到它在算哪一笔': '毎夜の開幕から、どれを計算しているか見える',
  '两张新凳': '新しい腰掛け二つ',
  '开门做生意的收入 +50%': '店を開けて商う収入 +50%',
  '账簿': '帳簿',
  '小镇': '町',
  '今晚 · {{goal}}': '今夜 · {{goal}}',
  '今晚这一单，先学：': '今夜の一件、まず学ぶ：',
  '你借给铺子': '店に貸した',
  '文 · 这一笔它还不上': 'モン · これは返せない',
  '债主都在同一本簿子上，只是利息不一样。': '債主はみな同じ簿面にいる。利子が違うだけだ。',
  '月账 · {{mon.dayTx}}': '月の帳 · {{mon.dayTx}}',
  '已还 {{mon.paidTx}} / {{mon.totalTx}}': '返済済み {{mon.paidTx}} / {{mon.totalTx}}',
  '赊货簿 · 还欠 {{cred.owedTx}}': '掛け売り帳 · 残り {{cred.owedTx}}',
  '还能赊 {{cred.canTx}}': 'あと掛けられる {{cred.canTx}}',
  '约 5 分钟一夜 · 可随时退出': '1夜 約5分 · いつでも終了可',
  '玩法术语': '用語集',
  '知识手册': '知識手帳',
  '不还 ·': '返さない ·',
  '它不会告诉你出哪张': 'どの札を出すかは教えない',
  '档案记下：': '記録に残る：',
  '第 {{chNo}} 章': '第{{chNo}}章',
  '这局打完，账本会告诉你押得对不对。': 'この周が終われば、帳簿が賭けの正否を教える。',
  '改了立刻生效，存在本地，不上传': '変更はすぐ反映、ローカル保存、アップロードなし',
  '铺子里的环境声与主题曲': '店内の環境音とテーマ曲',
  '出牌、破招、翻账的短音': '札を出す音、受け流し、頁をめくる短い音',
  '桌面端把窗口铺满屏幕': 'デスクトップでウィンドウを全画面に',
  '场边提示': 'コーチのヒント',
  '云掌柜在你出牌前点一句「该看哪个数」': 'ユン番頭が札を出す前に「どの数字を見るか」を一言。',
  '这一夜错在：{{replay.tx}}': '今夜の誤りは：{{replay.tx}}',
  '切界面语言（剧情暂时仍是中文）': '表示言語を切り替える（物語はまだ中国語）',
  '返回标题': 'タイトルへ戻る',
  '这一夜不算，进度照旧': 'この夜はノーカウント、進行はそのまま',
  '回标题。存档已经落盘，不会丢': 'タイトルへ。セーブは保存済みで消えない',
  '一号': '一冊目',
  '二号': '二冊目',
  '三号': '三冊目',
  '三格账，各归各的。换格不删东西。': '三冊の帳、それぞれ別。切り替えても消えない。',
  '清空这一格': 'この枠を空にする',
  '换格之后回到封面，接着打的就是这一格的账。知识卡、工钱、赊货簿都跟着格子走。': '切り替えて表紙に戻れば、続きはこの枠の帳になる。知識カード、賃金、掛け売り帳も枠に付いてくる。',
  '空着': '空き',
  '点它就在这一格从头开一局': 'タップでこの枠で最初から',
  '正在用这一格': 'この枠を使用中',
  '换到这一格？别的那格不会丢。': 'この枠に切り替える？別の枠は消えない。',
  '清空这一格？里面的进度就没了。': 'この枠を空にする？中の進行は消える。',
  '换 过 去': '切 り 替 え',
  '清 空': '空 に す る',
  '这十三个词看懂了，这一章就通了': 'この十三の言葉が分かれば、この章は通る',
  '数字和规则是同一份：战场里怎么算，这里就怎么写。': '数字と規則は同じ一冊。戦場での計算が、そのままここに書かれる。',
  '铺子档案': '店の記録',
  '你做过什么、每张牌为什么是这个数': '何をしたか、なぜ各札がこの数なのか',
  '数字和规则都从代码里现取，不在这页另存一份。': '数字と規則はコードから直接取る。この頁に別の写しは置かない。',
  '牌库说明': '札の説明',
  '{{cards.length}} 张牌 · 起手气势 {{consts.en0}}/{{consts.enMax}} · 每回合最多 {{consts.plays}} 张': '{{cards.length}}枚 · 開始気勢 {{consts.en0}}/{{consts.enMax}} · 1ターン最大{{consts.plays}}枚',
  '伤害 {{item.dmg}} · 减伤 {{item.block}} · 抽 {{item.draw}} · 回气 {{item.en}}': 'ダメージ {{item.dmg}} · 軽減 {{item.block}} · ドロー {{item.draw}} · 気勢回復 +{{item.en}}',
  '{{item.cost}} 气': '気勢 {{item.cost}}',
  '费 {{item.cost}}': 'コスト {{item.cost}}',
  '代价 · {{item.cost}}': '代償 · {{item.cost}}',
  '算的是 · {{item.tag}}': '計算対象 · {{item.tag}}',
  '每夜 {{item.rate}}': '毎夜 {{item.rate}}',
  '成就簿': '実績帳',
  '成就不发钱、不发信用。它只是账本记得你做过什么。': '実績は金も信用もくれない。ただ帳簿があなたのしたことを覚えているだけ。',
  '留下 {{ach.got}} / {{ach.total}} 件事': '{{ach.got}} / {{ach.total}} 件を記録',
  '留下什么 · 清掉什么': '何が残り、何が消えるか',
  '留下：知识手册、成就、周目数。清掉：现金、信用、夜数、柜上的工钱和货、账魇的记性。不清记性的话，第二周目第一夜就摆着上轮押错的账，惩罚和行为对不上。': '残る：知識手帳、実績、周回数。消える：現金、信用、夜数、カウンターの賃金と品、帳簿の亡霊の記憶。記憶を残すと、二周目の初夜に前回賭け外した帳が並び、罰と行いが噛み合わなくなる。',
  '账魇的记性（押错的那笔下一夜换皮再来）只管这一轮。二周目是整季重新开门：学到的东西留下，规矩变紧。': '帳簿の亡霊の記憶（外した賭けは翌夜に姿を変えて再来する）はこの周だけ。二周目は季節の開店し直し：学んだことは残り、規則は厳しくなる。',
  '第二周目起，每回合抽屉再少 2%。它不是今晚这张单子上的条款，划不掉——只能靠多算一遍熬过去。': '二周目からは、毎ターン引き出しがさらに2%減る。今夜の注文の条項ではなく、取り消せない——計算し直して耐えるしかない。',
  '轮次规则': '周回ルール',
  '这一轮 · 第 {{cycle.now}} 周目': 'この周 · 第{{cycle.now}}周目',
  '当前难度系数 ×{{cycle.scale}}': '現在の難易度係数 ×{{cycle.scale}}',
  '下一轮 ×{{cycle.next}}。敌人的招按这个系数掏钱，敌血也按它加厚。第一周目系数恒为 1，一个字节都没改。': '次の周 ×{{cycle.next}}。敵の手はこの係数で金を抜き、敵の体力もこれで増える。一周目の係数は常に1で、1バイトも変えていない。',
  '上一轮的旧账': '前の周の旧帳',
  '这套难度还没验过': 'この難易度はまだ検証されていない',
  '所有数值都还没有真人试玩记录。这里写的是「为什么先定成这个数」和「靠什么验证」，不是保证它已经平衡。': 'すべての数値にまだ実際のプレイテスト記録はない。ここに書くのは「なぜ先にこの数にしたか」と「何で検証するか」であり、すでにバランスが取れている保証ではない。',
  '为什么是这个数': 'なぜこの数か',
  '怎么验证': 'どう検証するか',
  '现实里': '現実では',
  '· 清标记': '· 印を消す',
  '· 穿透': '· 貫通',
  '/ {{total}} 笔算穿': '/ {{total}}件を看破',
  '碰过 {{met}} 笔': '{{met}}件に触れた',
  '账魇还记着你 {{hardN}} 笔': '帳簿の亡霊はまだ{{hardN}}件を覚えている',
  '还没走到的地方 · {{futureCount}} 笔账': 'まだ行けない場所 · {{futureCount}}件の帳',
  '这一夜你在算的，其实就是这几笔账': '今夜あなたが計算しているのは、つまりこのいくつかの帳だ',
  '这笔账怎么算': 'この帳の解き方',
  '错在哪': 'どこが誤りか',
  '它当时说': 'その時の言葉',
  '下一夜它会换个说法，先把这几笔摆到柜台上。': '次の夜は言い方を変える。まずこの幾筆をカウンターに並べよう。',
  '后面几章才有。这里只留名字，不给解法——到了那一夜，你自己算。': '後の章にある。ここでは名前だけ、解法はない——その夜になったら自分で計算する。',
  '这里不会告诉你出哪张牌。牌在手上，账在你脑子里。': 'ここはどの札を出すか教えない。札は手に、帳は頭にある。',
  '序 · 三 天': '序 · 三 日',
  '开 场 之 前': '開 幕 前',
  '一 · 先 认 四 个 数': '一 · ま ず 四 つ の 数',
  '二 · 今 晚 这 一 单': '二 · 今 夜 の 一 件',
  '今 天 在 场 的 人': '今 日 の 人 々',
  '门 口 站 着 三 个 人': '入 り 口 に 三 人',
  '这四个数，决定你今晚关不关门': 'この四つの数が、今夜店を閉めるかを決める',
  '账簿小镇靠一本总账立着，谁欠谁多少，全记在上面。账算错了没人改，欠的、赖的、抹平的，一笔一笔沉下去。沉久了，从账页里爬出来的东西，就叫': '帳簿の町は一冊の総帳に支えられ、誰が誰にいくら借りているか、すべてそこに記される。計算違いを直す者はいない。借りたもの、踏み倒したもの、帳消しにしたものが、一筆ずつ沈んでいく。長く沈めば、帳の頁から這い出てくるもの——それが',
  '账魇': '帳簿の亡霊',
  '。你要做的不是杀它，是把它算清楚——账清了，它就不疼了，也就散了。': '。やるべきは殺すことではなく、計算を澄ますこと——帳が済めば痛みは消え、ほどけて散る。',
  '账魇身上写着一个算错的概念。把这一笔算穿，它就散了。打它，就是算清这笔账。': '帳簿の亡霊には計算違いの観念が一つ書かれている。この一筆を看破すれば、ほどけて散る。戦うことは、この帳を澄ますことだ。',
  '。刚从城里回来，接下舅舅留下的这间铺子——半间记账，半间卖茶。柜台底下压着的就是这张纸。': '。街から戻ったばかりで、叔父が遺したこの店を継いだ——半分は帳付け、半分は茶売り。カウンターの下に押してあったのがこの紙だ。',
  '欠条：八,〇〇〇文。': '借用書：8,000モン。',
  '三天内先交头期': '三日以内に頭金を払う',
  '。交不上，铺子收走。': '。払えなければ、店は取り上げられる。',
  '你叫': 'あなたの名は',
  '接手铺子的新人': '店を継いだ新人',
  '算了一辈子账': '一生帳を計算してきた',
  '他在这间铺子里待了四十年。他不替你还钱，只肯教你一件事：': '彼はこの店に四十年いた。金は返してくれないが、一つだけ教えてくれる：',
  '卖一杯，到底赚不赚。': '一杯売って、果たして儲かるのか。',
  '十二杯': '十二杯',
  '四文一杯': '一杯四モン',
  '它今天叼回来的': '今日くわえてきたもの',
  '它身上的账': 'その身に負う帳',
  '它不邪恶。它只是一笔': '悪ではない。ただの一筆の',
  '没算清的账': '澄まない帳',
  '算穿它，它就散了': '看破すれば、ほどけて散る',
  '你的命': 'あなたの命',
  '抽屉里还能动的钱。归零，铺子就关门。打架的时候，它就是你的血条。': '引き出しで動かせる金。ゼロになれば店は閉まる。戦うときはこれが体力バーだ。',
  '你的脸面': 'あなたの面目',
  '这条街上还有多少人肯信你。挨打时它先替你挡，挡完了才轮到现金。': 'この通りでまだ何人信じてくれるか。殴られたときはまずこれが受け止め、その後に現金の番だ。',
  '今天的底气': '今日の意地',
  '一天里你还能张几次口。每张牌左上角就是要花的气势。留着不打能攒成蓄势。': '一日に何度まだ口を開けるか。各札の左上が使う気勢。打たずに残すと蓄勢になる。',
  '你只能做一件事：怎么接': 'できることは一つ：どう受けるか',
  '三个都合法，但每个都有代价。选哪个，今晚就打什么样的仗。': '三つとも合法だが、どれにも代償がある。選んだものが今夜の戦いの形になる。',
  '三句话，决定你怎么打': '三つの言葉が、戦い方を決める',
  '敌人的血条': '敵の体力バー',
  '商会的人把一张纸拍在柜台上': '商会の者が紙を一枚カウンターに叩きつける',
  '，出价': '、値を付けて',
  '阿吉跑进来说，街口有人一口气要': 'Ajiが駆け込んでくる。街角の誰かが一度に全部欲しがっている、と',
  '今晚这一夜的挑费 1,200 文。柜底那点钱不够，先赊六百。': '今夜の経費は1,200モン。カウンター下の金では足りない。まず600を掛けで。',
  '旧欠的利，薛渡先扣下；柜底给你留六百。': '古い借りの利子はXue Duが先に差し引く。カウンター下には600を残してくれる。',
  '薛渡把一本簿子推过来': 'Xue Duが簿子を一冊押し出す',
  '赊货簿上写的是数目。数目背后，是三户人家这个月的日子。': '掛け売り帳に書かれたのは数字。その裏には、三軒の家の今月の暮らしがある。',
  '两千四百文，三夜还清。': '2,400モン、三夜で完済。',
  '刚才，柜台后面那本账自己翻了一页。': 'さっき、カウンターの後ろの帳簿がひとりでに頁をめくった。',
  '今晚，第一头已经进门了。': '今夜、最初の一頭がもう戸口をくぐった。',
  '要不要让铺子里的人出声？': '店の人に声を出させるか？',
  '开声音（推荐）': '音を出す（おすすめ）',
  '先静音': 'まずミュート',
  '这一屋子人很爱说话。你可以现在选，也可以以后在右上角改。不跟随手机静音键。': 'この部屋の連中はよく喋る。今選んでも、後で右上で変えてもいい。スマホのマナーモードには従わない。',
  '顺带一句，这镇子是怎么回事': 'ついでに、この町は何なのか',
  '记不住没关系。战斗左下角有个「?」，随时点开查。': '覚えなくていい。戦闘の左下に「?」があり、いつでも開いて調べられる。',
  '选完就进第一夜。想改随时能改，进战斗之前都算数。': '選べば第一夜へ。いつでも変えられ、戦闘前までなら効く。',
  '云掌柜': 'ユン番頭',
  '云掌柜没吭声。柜台后面现在站着的是你。': 'ユン番頭は何も言わない。カウンターの後ろに立っているのは、今はあなた。',
  '云掌柜：': 'ユン番頭：',
  '小满': 'シャオマン',
  '阿吉': 'アジ',
  '跑腿伙计': '使い走りの小僧',
  '「别拍它。它今天脾气不好。」': '「触るな。今日は機嫌が悪い。」',
  '三,〇〇〇': '3,000',
  '十 二 杯': '十 二 杯',
  '天 黑 了 · 入 夜': '日 が 暮 れ た · 夜 に 入 る',
  '{{item.price}} 文': '{{item.price}}モン',
  '还差 {{item.short}} 文': 'あと{{item.short}}モン',
  '已在铺子里': '店にあり',
  '柜子里': '櫃の中',
  '墨墨': 'Momo',
  '买下的东西会一直留在铺子里，这一章结束也不搬走。': '買ったものは店に残り、この章が終わっても動かない。',
  '{{nightKicker}} · 接单之前': '{{nightKicker}} · 注文を受ける前に',
  '{{nightKicker}} · 账散了': '{{nightKicker}} · 帳がほどけた',
  '{{nightKicker}} · 它散了': '{{nightKicker}} · それはほどけた',
  '先押一句': 'まず一言賭ける',
  '押完就开打。押错了不扣你东西，但它会记住。': '賭けたら戦う。外しても何も取られないが、それは覚えている。',
  '押的那一句': '賭けた一言',
  '你押的': 'あなたの賭け',
  '你刚才讲': 'さっき言った',
  '自己讲一遍': '自分で言ってみる',
  '讲错不扣钱': '間違えても金は取られない',
  '账上认：{{teachInline.truth}}': '帳が認める：{{teachInline.truth}}',
  '账上实际': '帳の実際',
  '这一笔错在': 'この一筆の誤りは',
  '账本还没摊开。你先说说，今晚这笔错在哪。': '帳簿はまだ開いていない。まず言ってみろ、今夜のこの帳の誤りはどこだ。',
  '本夜说过的话': '今夜交わした言葉',
  '还没有人开口。': 'まだ誰も口を開いていない。',
  '气势 {{en}}/{{enMax}} · 信用 {{credPct}} · 第 {{turnN}}/{{turnMax}} 手': '気勢 {{en}}/{{enMax}} · 信用 {{credPct}} · 第{{turnN}}/{{turnMax}}手',
  '气势不够 · 打不出去': '気勢不足 · 出せない',
  '连环 ×{{combo}}': '連鎖 ×{{combo}}',
  '这一手掏走：{{hurtTx}}': 'この一手で奪う：{{hurtTx}}',
  '敌方这一手掉多少': '敵のこの一手でいくら減るか',
  '抽 屉 里（铺子的钱）': '引 き 出 し（店の金）',
  '抽屉里（铺子的钱）': '引き出し（店の金）',
  '抽屉里还剩': '引き出しに残る',
  '欠条还剩 {{owedOpen}} 文 · 柜底一文不剩': '借用書は残り{{owedOpen}}モン · カウンター下は一モンもない',
  '这张欠条 · 还差多少': 'この借用書 · あといくら',
  '这张欠条还剩': 'この借用書の残りは',
  '离还清还差': '完済まであと',
  '交头期前，抽屉里': '頭金を払う前、引き出しには',
  '交完剩': '払った後の残り',
  '明天进货要留': '明日の仕入れに残す',
  '文 · 还差': 'モン · あと',
  '这一夜要算': '今夜計算するもの',
  '离这个数，{{res.goalGapTx}}': 'この数まで、{{res.goalGapTx}}',
  '进 第 {{res.night + 1}} 夜': '第 {{res.night + 1}} 夜 へ',
  '撑到第 {{res.night}} 夜': '第 {{res.night}} 夜 まで',
  '最好 {{endlessBest}} 夜': '最高 {{endlessBest}} 夜',
  '这 {{res.needleTotal}} 笔账已收进知识手册 · 算穿 {{learnTx}} ›': 'この{{res.needleTotal}}件の帳を知識手帳に収めた · 看破 {{learnTx}} ›',
  '避雷针 {{needleN}}': '避雷針 {{needleN}}',
  '避雷针 {{res.needleCount}}/{{res.needleTotal}}': '避雷針 {{res.needleCount}}/{{res.needleTotal}}',
  '算穿 {{learnTx}}': '看破 {{learnTx}}',
  '{{shareCard.cashTx}} 文': '{{shareCard.cashTx}}モン',
  '{{shareCard.debtTx}} 文': '{{shareCard.debtTx}}モン',
  '公 开 假 账 · 真 相': '公 開 偽 帳 · 真 相',
  '接 手 商 会 · 秩 序': '商 会 を 継 ぐ · 秩 序',
  '带 阿 吉 走 · 走 人': 'Ajiを連れて行く · 退 場',
  '账 簿 小 镇': '帳 簿 の 町',
  '今 晚 不 赊': '今 夜 は 掛 け な し',
  '后 巷 · 货 架': '裏 路 地 · 棚',
  '第 二 章 · 赊 货 簿': '第 二 章 · 掛 け 売 り 帳',
  '月 账 · {{shop.mon.dayTx}}': '月 の 帳 · {{shop.mon.dayTx}}',
  '已还 {{shop.mon.paidTx}} / {{shop.mon.totalTx}}': '返済済み {{shop.mon.paidTx}} / {{shop.mon.totalTx}}',
  '{{shop.mon.cashTx}} 文': '{{shop.mon.cashTx}}モン',
  '{{shop.mon.owedTx}} 文': '{{shop.mon.owedTx}}モン',
  '薪 水': '賃 金',
  '今夜进柜': '今夜の櫃入れ',
  '柜子里 · 你自己的钱': '櫃の中 · あなた自身の金',
  '{{shop.purse}} 文': '{{shop.purse}}モン',
  '已还': '返済済み',
  '还能赊 {{shop.cred.canTx}}': 'あと掛けられる {{shop.cred.canTx}}',
  '赊 货 簿 · 还 欠 {{shop.cred.owedTx}}': '掛 け 売 り 帳 · 残 り {{shop.cred.owedTx}}',
  '你还能欠': 'あと借りられる',
  '上限 {{credit.limit}} 文。这不是你的钱，是别人愿意让你先拿货的那个数。': '上限{{credit.limit}}モン。これはあなたの金ではなく、他人が先に品を渡してくれる額だ。',
  '第二章里，每晚打烊先还 {{credit.minPay}} 文，连着三夜是 {{credit.minPay * 3}} 文。要是赊满 {{credit.limit}} 文，这三天还掉的连一半都不到 —— 赊来的账，本来就不是靠三天还清的。': '第二章では、毎晩閉店時にまず{{credit.minPay}}モンを返し、三夜続けて{{credit.minPay * 3}}モンになる。{{credit.limit}}モンまで掛けたら、この三日で返せるのは半分にも満たない——掛けで得た帳は、もともと三日では済まない。',
  '赊 {{credit.nightBorrow}} 文 · {{item.who}}': '掛け {{credit.nightBorrow}}モン · {{item.who}}',
  '这一夜没还上：短 {{res.creditPay.short}} 文，欠款再添 {{res.creditPay.fee}} 文，信用 −{{res.creditPay.credHit}}。': '今夜返せなかった：{{res.creditPay.short}}モン不足、借金にさらに{{res.creditPay.fee}}モン、信用 −{{res.creditPay.credHit}}。',
  '这一期还了 {{res.creditPay.paid}} 文给{{res.creditPay.who}}，簿上还欠 {{res.creditPay.owedTotal}} 文。': '今回{{res.creditPay.who}}に{{res.creditPay.paid}}モンを返し、簿にまだ{{res.creditPay.owedTotal}}モンの借りがある。',
  '手上的钱只够挑一两件。看下一夜要怎么打，再决定买什么。': '手元の金では一、二点がやっと。次の夜の戦い方を見てから、何を買うか決めよう。',
  '把 这 笔 钱 留 给 铺 子': 'こ の 金 を 店 に 残 す',
  '把 柜 子 里 的 钱 垫 进 去': '櫃 の 金 を 埋 め る',
  '你柜子里攒了 {{shop.purse}} 文。垫进去能补 {{shop.closing.cover}} 文 —— 然后你的柜子就空了。': '櫃に{{shop.purse}}モンを貯めた。埋めれば{{shop.closing.cover}}モンを補える——そして櫃は空になる。',
  '这 {{shop.purse}} 文借出去，这一章就看不见它了。铺子不会赖，但也还不上。': 'この{{shop.purse}}モンを貸すと、この章では戻ってこない。店は踏み倒さないが、返せもしない。',
  '你留下了 {{shop.closing.lent}} 文。柜子空了，账上记你一笔。': '{{shop.closing.lent}}モンを残した。櫃は空になり、帳にはあなたの一筆が記される。',
  '垫进去 {{shop.closing.padded}} 文，柜子空了。': '{{shop.closing.padded}}モンを埋めた。櫃は空になった。',
  '柜子里一文也没有。这个洞只能记在掌柜账上。': '櫃には一モンもない。この穴は店主の帳に付けるしかない。',
  '柜子里那点工钱清了。往后开铺子的本钱，不是攒的，是欠的。': '櫃のわずかな賃金は消えた。これから店を開ける元手は、貯めるものではなく借りるものだ。',
  '头期交上了，明天的本钱也留住了。柜子里这 {{shop.purse}} 文，是你自己的，跟铺子没关系。': '頭金を払い、明日の元手も残った。櫃のこの{{shop.purse}}モンはあなた自身のもので、店とは関係ない。',
  '{{shop.closing.beforeRent}} 文': '{{shop.closing.beforeRent}}モン',
  '{{shop.closing.cash}} 文': '{{shop.closing.cash}}モン',
  '{{shop.closing.done ? shop.closing.cash - shop.closing.keep : shop.closing.need}} 文': '{{shop.closing.done ? shop.closing.cash - shop.closing.keep : shop.closing.need}}モン',
  '− {{shop.closing.keep}} 文': '− {{shop.closing.keep}}モン',
  '− {{shop.closing.rent}} 文': '− {{shop.closing.rent}}モン',
  '{{shop.gain.total}} 文': '{{shop.gain.total}}モン'
};

});

__def("lib/i18n-dict-ko", function(module, exports, require){
module.exports = {
  '重摸手牌': '패 다시 뽑기',
  '默认关。打开后每夜第一手前能换一手牌，进阶越高次数越少': '기본은 꺼짐. 켜면 매 밤 첫 수 전에 패를 한 번 다시 뽑을 수 있고, 승화 단계가 높을수록 횟수가 줄어든다.',
  '重 摸 {{rerollLeft}}': '다 시 뽑 기 {{rerollLeft}}',
  '重摸手牌：开': '패 다시 뽑기: 켬',
  '重摸手牌：关': '패 다시 뽑기: 끔',
  '文': '몬',
  '‹ 返 回': '‹ 뒤로',
  '退出': '종료',
  '设置': '설정',
  '语言': '언어',
  '全屏': '전체 화면',
  '音效': '효과음',
  '主音量': '기본 음량',
  '色盲模式': '색약 모드',
  '结算账目正负改用蓝/橙，不用红/绿': '손익 표시 색을 빨강/초록 대신 파랑/주황으로 바꿉니다',
  '云存档': '클라우드 저장',
  'Steam 版接通后自动同步；当前只存本地': 'Steam 버전에 연결되면 자동 동기화됩니다. 지금은 로컬 저장만 됩니다',
  '未连接（本地存档）': '연결 안 됨(로컬 저장)',
  '已连接': '연결됨',
  '进阶难度': '승천 난이도',
  '每级敌账多一口气；0 为标准': '레벨마다 적 장부가 한 숨 더 버팁니다. 0이 표준',
  '存档': '저장',
  '档案': '기록',
  '账 本': '장 부',
  '有 档': '저장 있음',
  '空 白': '비어 있음',
  '正 在 用': '사용 중',
  '缺': '부족',
  '欠': '빚',
  '墨': '잉크',
  '毛利': '마진',
  '气势': '기세',
  '信用': '신용',
  '现金': '현금',
  '头期': '첫 할부금',
  '版本 {{ver}}': '버전 {{ver}}',
  '算 了': '취소',
  '不买了': '안 살게요',
  '放回去': '돌려놓기',
  '再想想': '아직 안 함',
  '就做这个': '이걸로',
  '跳 过': '건너뛰기',
  '开 打': '싸우기',
  '开 打 前': '싸우기 전',
  '入 夜': '밤으로',
  '天 亮 之 后 再 说': '날 새면 생각',
  '保 住 了': '지켰다',
  '失 去 了': '잃었다',
  '收起 ✕': '닫기 ✕',
  '回看 ↑': '돌아보기 ↑',
  '回头看一眼': '돌아보기',
  '回 开 头': '처음으로',
  '回 到 最 开 头': '처음으로 돌아가기',
  '收 工 · 回 开 头': '영업 종료 · 처음으로',
  '这 一 夜 重 打': '이 밤 다시 하기',
  '重 打 这 一 夜': '이 밤 다시 하기',
  '不 看 了': '그만 보기',
  '做 一 张 账 卡 · 发 给 朋 友': '장부 카드 만들기 · 친구에게 보내기',
  '截图发给朋友 · 看你能不能也算清这笔账': '스크린샷을 친구에게 보내세요. 이 장부를 풀 수 있나요?',
  '点一下关闭 · 截图即可分享': '탭하면 닫힘 · 스크린샷으로 공유',
  '无 尽 · 轮 转': '무한 · 윤회',
  '翻 知 识 手 册': '지식 수첩 펼치기',
  '知 识 手 册': '지식 수첩',
  '显示': '표시',
  '只给现象': '증상만',
  '继 续 经 营': '영업 계속',
  '开 始': '시작',
  '开 始 第 一 夜': '첫째 밤 시작',
  '下 一 步': '다음',
  '♪ 配音开': '♪ 음성 켬',
  '♪ 配音关': '♪ 음성 끔',
  '♪ 配音': '♪ 음성',
  '♪ 静音': '♪ 음소거',
  '开': '켜짐',
  '关': '꺼짐',
  '下一夜换皮：': '다음 밤에는 모습을 바꿔서:',
  '它还会拿这个再来一次': '이걸로 또 한 번 옵니다',
  '已算穿': '꿰뚫음',
  '碰过': '접촉함',
  '没碰到': '접촉 안 함',
  '它还没来过你柜台前': '아직 카운터에 오지 않았습니다',
  '收起 ⌃': '접기 ⌃',
  '展开看这笔账 ⌄': '이 장부 펼쳐 보기 ⌄',
  '收起': '접기',
  '展开': '펼치기',
  '墨墨说过了': 'Momo가 말했어요',
  '问墨墨（−1 气势）': 'Momo에게 묻기(기세 −1)',
  '蓄势 +50%': '비축 +50%',
  '蓄势 留3点': '비축 3점 남기기',
  '再 点 一 次': '다시 탭',
  '结 束 回 合': '턴 종료',
  '轻点继续 ▼': '탭하여 계속 ▼',
  '轻点跳过打字': '탭하면 타이핑 생략',
  '本夜无下注': '오늘 밤 베팅 없음',
  '你动手之前押的那一句，账本认不认。': '행동 전에 건 한마디를 장부가 인정할까요.',
  '写 进 账 本': '장부에 기록',
  '就 这 样 写 下 去': '이대로 기록',
  '这一夜 · 没过': '오늘 밤 · 실패',
  '这一夜 · 过了': '오늘 밤 · 통과',
  '押对了': '적중',
  '押偏了': '빗나감',
  '这一夜的工钱已经结过了': '오늘 밤 임금은 이미 정산됐습니다',
  '今夜的分账': '오늘 밤의 몫',
  '够开门了，还剩': '가게 열 만큼은 됐고, 남은 것',
  '已在柜里': '이미 금고에 있음',
  '已 备 下': '준 비 됨',
  '已 在 柜 里': '금 고 에 있 음',
  '买 下': '구 매',
  '合 上 账 本': '장 부 덮 기',
  '第一笔算穿': '첫 장부 꿰뚫기',
  '你在柜台上把一笔账算穿了。名字是后来才有的。': '카운터에서 장부 하나를 꿰뚫었습니다. 이름은 나중에 붙었습니다.',
  '押准三回': '세 번의 적중',
  '动手之前押的那句话，账本认了三次。': '행동 전 건 말을 장부가 세 번 인정했습니다.',
  '没问墨墨': 'Momo에게 묻지 않음',
  '有一整夜，你没让任何人替你先看一眼。': '어느 밤엔가 당신은 누구에게도 먼저 보여 달라 하지 않았습니다.',
  '抽屉没瘪': '서랍이 줄지 않음',
  '一夜过去，铺子的钱没少。': '밤이 지나도 가게 돈은 줄지 않았습니다.',
  '名声还在': '명성 유지',
  '一夜打完，街上的信任还守在三十以上。': '밤을 다 싸우고도 거리의 신뢰는 서른 위에 있었습니다.',
  '撑过第一月': '첫 달을 버팀',
  '欠条的头期交上了，铺子还在。': '차용증의 첫 할부금을 냈고 가게는 남았습니다.',
  '八笔都认得': '여덟 장부를 모두 앎',
  '知识手册里那些真账，你一笔不落都算穿过。': '지식 수첩의 진짜 장부를 하나도 빠짐없이 꿰뚫었습니다.',
  '又开一轮': '또 한 바퀴',
  '账魇换了规矩，你还是把门打开了。': '장부의 망령이 규칙을 바꿔도 당신은 문을 열었습니다.',
  '清晨': '새벽',
  '午后': '오후',
  '黄昏': '황혼',
  '天黑了': '날이 어두워짐',
  '开门做生意': '문 열고 장사하기',
  '把门板摘下来，做一天买卖。': '문짝을 떼고 하루 장사합니다.',
  '去豆行挑豆子': '콩집에서 콩 고르기',
  '亲手挑一遍，才知道哪一袋掺了陈的。': '직접 골라야 어느 자루에 묵은 게 섞였는지 압니다.',
  '修整铺子': '가게 손보기',
  '补一块板，换一盏灯。铺子会记住。': '판자 하나 메우고 등불 하나 바꿉니다. 가게는 기억합니다.',
  '去街口打听': '길모퉁이에서 물어보기',
  '蹲在茶摊边上听半天，总有一句有用。': '찻집 옆에 앉아 반나절 들으면 한마디는 쓸모 있습니다.',
  '陪谁坐一会儿': '누군가와 잠시 앉기',
  '烧一壶水，坐下。什么都不干。': '물 한 주전자 끓이고 앉습니다. 아무것도 하지 않습니다.',
  '一个猫窝': '고양이 침대',
  '它晚上有地方睡了（不加任何数值）': '밤에 잘 곳이 생겼습니다(수치 변화 없음)',
  '一只小泥炉': '작은 흙 화로',
  '每夜开局气势 +1': '매 밤 시작 기세 +1',
  '两盏新灯笼': '새 등불 두 개',
  '每夜一开场就看得到它在算哪一笔': '매 밤 시작부터 무엇을 계산하는지 보입니다',
  '两张新凳': '새 의자 두 개',
  '开门做生意的收入 +50%': '문 열고 장사한 수입 +50%',
  '账簿': '장부',
  '小镇': '마을',
  '今晚 · {{goal}}': '오늘 밤 · {{goal}}',
  '今晚这一单，先学：': '오늘 밤 이 건, 먼저 배울 것:',
  '你借给铺子': '가게에 빌려준',
  '文 · 这一笔它还不上': '몬 · 이건 갚을 수 없습니다',
  '债主都在同一本簿子上，只是利息不一样。': '채주는 모두 같은 장부에 있습니다. 이자만 다를 뿐입니다.',
  '月账 · {{mon.dayTx}}': '월 장부 · {{mon.dayTx}}',
  '已还 {{mon.paidTx}} / {{mon.totalTx}}': '상환 {{mon.paidTx}} / {{mon.totalTx}}',
  '赊货簿 · 还欠 {{cred.owedTx}}': '외상 장부 · 남은 빚 {{cred.owedTx}}',
  '还能赊 {{cred.canTx}}': '더 외상 가능 {{cred.canTx}}',
  '约 5 分钟一夜 · 可随时退出': '한 밤 약 5분 · 언제든 나가기 가능',
  '玩法术语': '용어',
  '知识手册': '지식 수첩',
  '不还 ·': '안 갚음 ·',
  '它不会告诉你出哪张': '어느 패를 낼지 알려주지 않습니다',
  '档案记下：': '기록에 남음:',
  '第 {{chNo}} 章': '{{chNo}}장',
  '这局打完，账本会告诉你押得对不对。': '이 판이 끝나면 장부가 베팅이 맞았는지 알려줍니다.',
  '改了立刻生效，存在本地，不上传': '변경 즉시 적용, 로컬 저장, 업로드 없음',
  '铺子里的环境声与主题曲': '가게의 환경음과 테마곡',
  '出牌、破招、翻账的短音': '카드 내기, 받아치기, 장부 넘김의 짧은 소리',
  '桌面端把窗口铺满屏幕': '데스크톱에서 창을 화면 가득',
  '场边提示': '코치 힌트',
  '云掌柜在你出牌前点一句「该看哪个数」': '윤 주인이 카드를 내기 전에 "어느 숫자를 볼지" 한마디 합니다.',
  '这一夜错在：{{replay.tx}}': '오늘 밤의 실수: {{replay.tx}}',
  '切界面语言（剧情暂时仍是中文）': '인터페이스 언어 변경(스토리는 아직 중국어)',
  '返回标题': '타이틀로',
  '这一夜不算，进度照旧': '이 밤은 제외, 진행은 그대로',
  '回标题。存档已经落盘，不会丢': '타이틀로. 저장은 이미 기록되어 사라지지 않습니다',
  '一号': '1번',
  '二号': '2번',
  '三号': '3번',
  '三格账，各归各的。换格不删东西。': '세 칸의 장부, 각각 따로. 바꿔도 지우지 않습니다.',
  '清空这一格': '이 칸 비우기',
  '换格之后回到封面，接着打的就是这一格的账。知识卡、工钱、赊货簿都跟着格子走。': '칸을 바꾸고 표지로 돌아가면 이어지는 건 이 칸의 장부입니다. 지식 카드, 임금, 외상 장부도 칸을 따라갑니다.',
  '空着': '비어 있음',
  '点它就在这一格从头开一局': '탭하면 이 칸에서 새로 시작',
  '正在用这一格': '이 칸 사용 중',
  '换到这一格？别的那格不会丢。': '이 칸으로 바꿀까요? 다른 칸은 사라지지 않습니다.',
  '清空这一格？里面的进度就没了。': '이 칸을 비울까요? 안의 진행이 사라집니다.',
  '换 过 去': '전 환',
  '清 空': '비 우 기',
  '这十三个词看懂了，这一章就通了': '이 열세 단어를 이해하면 이 장이 열립니다',
  '数字和规则是同一份：战场里怎么算，这里就怎么写。': '숫자와 규칙은 한 부입니다. 전장에서 계산하는 대로 여기 적힙니다.',
  '铺子档案': '가게 기록',
  '你做过什么、每张牌为什么是这个数': '무엇을 했고, 각 카드가 왜 이 수인지',
  '数字和规则都从代码里现取，不在这页另存一份。': '숫자와 규칙은 코드에서 바로 가져옵니다. 이 페이지에 사본을 두지 않습니다.',
  '牌库说明': '카드 설명',
  '{{cards.length}} 张牌 · 起手气势 {{consts.en0}}/{{consts.enMax}} · 每回合最多 {{consts.plays}} 张': '카드 {{cards.length}}장 · 시작 기세 {{consts.en0}}/{{consts.enMax}} · 턴당 최대 {{consts.plays}}장',
  '伤害 {{item.dmg}} · 减伤 {{item.block}} · 抽 {{item.draw}} · 回气 {{item.en}}': '피해 {{item.dmg}} · 감소 {{item.block}} · 드로우 {{item.draw}} · 기세 회복 +{{item.en}}',
  '{{item.cost}} 气': '기세 {{item.cost}}',
  '费 {{item.cost}}': '비용 {{item.cost}}',
  '代价 · {{item.cost}}': '대가 · {{item.cost}}',
  '算的是 · {{item.tag}}': '계산 대상 · {{item.tag}}',
  '每夜 {{item.rate}}': '매 밤 {{item.rate}}',
  '成就簿': '업적',
  '成就不发钱、不发信用。它只是账本记得你做过什么。': '업적은 돈도 신용도 주지 않습니다. 그저 장부가 당신이 한 일을 기억할 뿐입니다.',
  '留下 {{ach.got}} / {{ach.total}} 件事': '{{ach.got}} / {{ach.total}} 가지 기록',
  '留下什么 · 清掉什么': '무엇이 남고 무엇이 지워지는지',
  '留下：知识手册、成就、周目数。清掉：现金、信用、夜数、柜上的工钱和货、账魇的记性。不清记性的话，第二周目第一夜就摆着上轮押错的账，惩罚和行为对不上。': '남는 것: 지식 수첩, 업적, 회차 수. 지워지는 것: 현금, 신용, 밤 수, 카운터의 임금과 물건, 장부의 망령 기억. 기억을 남기면 2회차 첫 밤에 지난 판의 빗나간 베팅이 놓여서 벌과 행동이 맞지 않습니다.',
  '账魇的记性（押错的那笔下一夜换皮再来）只管这一轮。二周目是整季重新开门：学到的东西留下，规矩变紧。': '장부의 망령 기억(빗나간 베팅은 다음 밤 모습을 바꿔 다시 옵니다)은 이번 판에만 적용됩니다. 2회차는 시즌을 다시 여는 것: 배운 것은 남고 규칙은 빡빡해집니다.',
  '第二周目起，每回合抽屉再少 2%。它不是今晚这张单子上的条款，划不掉——只能靠多算一遍熬过去。': '2회차부터는 턴마다 서랍이 2% 더 줄어듭니다. 오늘 밤 주문서의 조항이 아니라 지울 수 없습니다——다시 계산해 버티는 수밖에 없습니다.',
  '轮次规则': '회차 규칙',
  '这一轮 · 第 {{cycle.now}} 周目': '이번 판 · {{cycle.now}}회차',
  '当前难度系数 ×{{cycle.scale}}': '현재 난이도 계수 ×{{cycle.scale}}',
  '下一轮 ×{{cycle.next}}。敌人的招按这个系数掏钱，敌血也按它加厚。第一周目系数恒为 1，一个字节都没改。': '다음 판 ×{{cycle.next}}. 적의 수는 이 계수로 돈을 빼고, 적 체력도 이만큼 두꺼워집니다. 1회차 계수는 항상 1이며 1바이트도 바뀌지 않았습니다.',
  '上一轮的旧账': '지난 판의 옛 장부',
  '这套难度还没验过': '이 난이도는 아직 검증되지 않았습니다',
  '所有数值都还没有真人试玩记录。这里写的是「为什么先定成这个数」和「靠什么验证」，不是保证它已经平衡。': '모든 수치에 아직 실제 플레이 테스트 기록이 없습니다. 여기 적힌 것은 "왜 먼저 이 수로 정했는지"와 "무엇으로 검증하는지"이며, 이미 균형이 잡혔다는 보장이 아닙니다.',
  '为什么是这个数': '왜 이 수인가',
  '怎么验证': '어떻게 검증하는가',
  '现实里': '현실에서는',
  '· 清标记': '· 표시 지우기',
  '· 穿透': '· 꿰뚫기',
  '/ {{total}} 笔算穿': '/ {{total}}건 꿰뚫음',
  '碰过 {{met}} 笔': '{{met}}건 접촉',
  '账魇还记着你 {{hardN}} 笔': '장부의 망령이 아직 {{hardN}}건을 기억합니다',
  '还没走到的地方 · {{futureCount}} 笔账': '아직 닿지 못한 곳 · {{futureCount}}건의 장부',
  '这一夜你在算的，其实就是这几笔账': '오늘 밤 당신이 계산하는 것은 결국 이 몇 건의 장부입니다',
  '这笔账怎么算': '이 장부 계산법',
  '错在哪': '어디가 틀렸나',
  '它当时说': '그때 한 말',
  '下一夜它会换个说法，先把这几笔摆到柜台上。': '다음 밤에는 말을 바꿉니다. 우선 이 몇 건을 카운터에 올려둡니다.',
  '后面几章才有。这里只留名字，不给解法——到了那一夜，你自己算。': '뒷장에 있습니다. 여기엔 이름만 남기고 풀이는 없습니다——그 밤이 오면 직접 계산하세요.',
  '这里不会告诉你出哪张牌。牌在手上，账在你脑子里。': '여기서는 어느 카드를 낼지 알려주지 않습니다. 카드는 손에, 장부는 머리에 있습니다.',
  '序 · 三 天': '서 장 · 사 흘',
  '开 场 之 前': '개 막 전',
  '一 · 先 认 四 个 数': '1 · 네 숫자부터',
  '二 · 今 晚 这 一 单': '2 · 오 늘 밤 의 주 문',
  '今 天 在 场 的 人': '오 늘 자 리 에 있 는 사 람',
  '门 口 站 着 三 个 人': '문 앞 에 세 사 람',
  '这四个数，决定你今晚关不关门': '이 네 숫자가 오늘 밤 문을 닫을지 정합니다',
  '账簿小镇靠一本总账立着，谁欠谁多少，全记在上面。账算错了没人改，欠的、赖的、抹平的，一笔一笔沉下去。沉久了，从账页里爬出来的东西，就叫': '장부의 마을은 총장부 한 권 위에 서 있고, 누가 누구에게 얼마를 빚졌는지 모두 그 위에 적힙니다. 계산이 틀려도 고치는 사람은 없습니다. 빚진 것, 떼먹은 것, 덮은 것이 한 줄씩 가라앉습니다. 오래 가라앉으면 장부 페이지에서 기어 나오는 것, 그것을',
  '账魇': '장부의 망령',
  '。你要做的不是杀它，是把它算清楚——账清了，它就不疼了，也就散了。': '. 해야 할 일은 죽이는 게 아니라 계산을 끝내는 것——장부가 정리되면 아프지 않고 흩어집니다.',
  '账魇身上写着一个算错的概念。把这一笔算穿，它就散了。打它，就是算清这笔账。': '장부의 망령 몸에는 잘못 계산된 관념이 하나 적혀 있습니다. 이 한 건을 꿰뚫으면 흩어집니다. 싸우는 것은 이 장부를 정리하는 것입니다.',
  '。刚从城里回来，接下舅舅留下的这间铺子——半间记账，半间卖茶。柜台底下压着的就是这张纸。': '. 도시에서 막 돌아와 삼촌이 남긴 이 가게를 이어받았습니다——절반은 장부, 절반은 차 판매. 카운터 밑에 눌러 두었던 것이 이 종이입니다.',
  '欠条：八,〇〇〇文。': '차용증: 8,000몬.',
  '三天内先交头期': '사흘 안에 첫 할부금',
  '。交不上，铺子收走。': '. 못 내면 가게는 거둬들여집니다.',
  '你叫': '당신의 이름은',
  '接手铺子的新人': '가게를 이어받은 신입',
  '算了一辈子账': '평생 장부를 계산한',
  '他在这间铺子里待了四十年。他不替你还钱，只肯教你一件事：': '그는 이 가게에 사십 년 있었습니다. 돈은 대신 갚지 않지만 한 가지만 가르쳐줍니다:',
  '卖一杯，到底赚不赚。': '한 잔 팔아 정말 남는가.',
  '十二杯': '열두 잔',
  '四文一杯': '한 잔에 사 몬',
  '它今天叼回来的': '오늘 물어 온 것',
  '它身上的账': '그 몸에 적힌 장부',
  '它不邪恶。它只是一笔': '악하지 않습니다. 그저 한 건의',
  '没算清的账': '정리되지 않은 장부',
  '算穿它，它就散了': '꿰뚫으면 흩어집니다',
  '你的命': '당신의 목숨',
  '抽屉里还能动的钱。归零，铺子就关门。打架的时候，它就是你的血条。': '서랍에서 움직일 수 있는 돈. 0이 되면 가게는 문을 닫습니다. 싸울 때는 이게 체력바입니다.',
  '你的脸面': '당신의 체면',
  '这条街上还有多少人肯信你。挨打时它先替你挡，挡完了才轮到现金。': '이 거리에서 아직 몇 명이 믿어 주는지. 맞을 때 먼저 이것이 막고, 그다음에 현금 차례입니다.',
  '今天的底气': '오늘의 배짱',
  '一天里你还能张几次口。每张牌左上角就是要花的气势。留着不打能攒成蓄势。': '하루에 몇 번 더 입을 열 수 있는지. 각 카드 왼쪽 위가 쓰는 기세입니다. 내지 않고 남기면 비축이 됩니다.',
  '你只能做一件事：怎么接': '할 수 있는 것은 하나: 어떻게 받아낼까',
  '三个都合法，但每个都有代价。选哪个，今晚就打什么样的仗。': '셋 다 합법이지만 각각 대가가 있습니다. 무엇을 고르느냐가 오늘 밤 싸움의 모습입니다.',
  '三句话，决定你怎么打': '세 문장이 싸우는 방식을 정합니다',
  '敌人的血条': '적의 체력바',
  '商会的人把一张纸拍在柜台上': '상회 사람이 종이 한 장을 카운터에 내려놓습니다',
  '，出价': ', 값을 부르며',
  '阿吉跑进来说，街口有人一口气要': 'Aji가 뛰어 들어와 말합니다. 길모퉁이의 누군가가 한 번에 전부 원한다고',
  '今晚这一夜的挑费 1,200 文。柜底那点钱不够，先赊六百。': '오늘 밤 경비는 1,200몬. 카운터 밑 돈으로는 부족합니다. 먼저 600을 외상으로.',
  '旧欠的利，薛渡先扣下；柜底给你留六百。': '오래된 빚의 이자는 Xue Du가 먼저 떼고, 카운터 밑에는 600을 남겨 줍니다.',
  '薛渡把一本簿子推过来': 'Xue Du가 장부 한 권을 밀어냅니다',
  '赊货簿上写的是数目。数目背后，是三户人家这个月的日子。': '외상 장부에 적힌 것은 숫자입니다. 그 숫자 뒤에는 세 집의 이번 달 삶이 있습니다.',
  '两千四百文，三夜还清。': '2,400몬, 사흘 밤에 청산.',
  '刚才，柜台后面那本账自己翻了一页。': '방금 카운터 뒤 장부가 스스로 한 장 넘겼습니다.',
  '今晚，第一头已经进门了。': '오늘 밤, 첫째가 이미 문을 들어왔습니다.',
  '要不要让铺子里的人出声？': '가게 사람이 소리 내게 할까요?',
  '开声音（推荐）': '소리 켜기(권장)',
  '先静音': '일단 음소거',
  '这一屋子人很爱说话。你可以现在选，也可以以后在右上角改。不跟随手机静音键。': '이 방 사람들은 말이 많습니다. 지금 골라도 되고 나중에 오른쪽 위에서 바꿔도 됩니다. 휴대폰 무음 스위치를 따르지 않습니다.',
  '顺带一句，这镇子是怎么回事': '참고로 이 마을은 무엇인가',
  '记不住没关系。战斗左下角有个「?」，随时点开查。': '외우지 않아도 됩니다. 전투 왼쪽 아래에 "?"가 있어 언제든 열어 볼 수 있습니다.',
  '选完就进第一夜。想改随时能改，进战斗之前都算数。': '고르면 첫째 밤으로. 언제든 바꿀 수 있고 전투 전까지 유효합니다.',
  '云掌柜': '윤 주인',
  '云掌柜没吭声。柜台后面现在站着的是你。': '윤 주인은 아무 말 없습니다. 카운터 뒤에 서 있는 건 이제 당신입니다.',
  '云掌柜：': '윤 주인:',
  '小满': '샤오만',
  '阿吉': '아지',
  '跑腿伙计': '심부름꾼',
  '「别拍它。它今天脾气不好。」': '「만지지 마. 오늘 기분이 나빠.」',
  '三,〇〇〇': '3,000',
  '十 二 杯': '열 두 잔',
  '天 黑 了 · 入 夜': '날 이 어 두 워 짐 · 밤 으 로',
  '{{item.price}} 文': '{{item.price}}몬',
  '还差 {{item.short}} 文': '{{item.short}}몬 부족',
  '已在铺子里': '가게에 있음',
  '柜子里': '금고 안',
  '墨墨': 'Momo',
  '买下的东西会一直留在铺子里，这一章结束也不搬走。': '산 물건은 가게에 남고 이 장이 끝나도 옮기지 않습니다.',
  '{{nightKicker}} · 接单之前': '{{nightKicker}} · 주문 받기 전',
  '{{nightKicker}} · 账散了': '{{nightKicker}} · 장부가 흩어짐',
  '{{nightKicker}} · 它散了': '{{nightKicker}} · 그것이 흩어짐',
  '先押一句': '먼저 한마디 걸기',
  '押完就开打。押错了不扣你东西，但它会记住。': '베팅하면 싸웁니다. 틀려도 아무것도 잃지 않지만, 그것은 기억합니다.',
  '押的那一句': '건 한마디',
  '你押的': '당신이 건 것',
  '你刚才讲': '방금 말한',
  '自己讲一遍': '직접 말해 보기',
  '讲错不扣钱': '틀려도 돈은 안 나갑니다',
  '账上认：{{teachInline.truth}}': '장부 인정: {{teachInline.truth}}',
  '账上实际': '장부 실제',
  '这一笔错在': '이 한 건의 오류는',
  '账本还没摊开。你先说说，今晚这笔错在哪。': '장부는 아직 펼쳐지지 않았습니다. 먼저 말해 보세요. 오늘 밤 이 장부의 오류가 어디인지.',
  '本夜说过的话': '오늘 밤 나눈 말',
  '还没有人开口。': '아직 아무도 말하지 않았습니다.',
  '气势 {{en}}/{{enMax}} · 信用 {{credPct}} · 第 {{turnN}}/{{turnMax}} 手': '기세 {{en}}/{{enMax}} · 신용 {{credPct}} · {{turnN}}/{{turnMax}}턴',
  '气势不够 · 打不出去': '기세 부족 · 낼 수 없음',
  '连环 ×{{combo}}': '연쇄 ×{{combo}}',
  '这一手掏走：{{hurtTx}}': '이번 수로 빼앗는 것: {{hurtTx}}',
  '敌方这一手掉多少': '적의 이번 수로 얼마나 줄까',
  '抽 屉 里（铺子的钱）': '서 랍 안 (가 게 돈)',
  '抽屉里（铺子的钱）': '서랍 안(가게 돈)',
  '抽屉里还剩': '서랍에 남은 것',
  '欠条还剩 {{owedOpen}} 文 · 柜底一文不剩': '차용증 남은 {{owedOpen}}몬 · 카운터 밑엔 한 몬도 없음',
  '这张欠条 · 还差多少': '이 차용증 · 얼마나 남았나',
  '这张欠条还剩': '이 차용증 남은 것',
  '离还清还差': '청산까지 남은',
  '交头期前，抽屉里': '첫 할부금 내기 전 서랍에는',
  '交完剩': '내고 남은 것',
  '明天进货要留': '내일 물건 들일 몫',
  '文 · 还差': '몬 · 부족',
  '这一夜要算': '오늘 밤 계산할 것',
  '离这个数，{{res.goalGapTx}}': '이 수까지, {{res.goalGapTx}}',
  '进 第 {{res.night + 1}} 夜': '{{res.night + 1}}번째 밤으로',
  '撑到第 {{res.night}} 夜': '{{res.night}}번째 밤까지',
  '最好 {{endlessBest}} 夜': '최고 {{endlessBest}}번째 밤',
  '这 {{res.needleTotal}} 笔账已收进知识手册 · 算穿 {{learnTx}} ›': '이 {{res.needleTotal}}건의 장부를 지식 수첩에 넣었습니다 · 꿰뚫음 {{learnTx}} ›',
  '避雷针 {{needleN}}': '피뢰침 {{needleN}}',
  '避雷针 {{res.needleCount}}/{{res.needleTotal}}': '피뢰침 {{res.needleCount}}/{{res.needleTotal}}',
  '算穿 {{learnTx}}': '꿰뚫음 {{learnTx}}',
  '{{shareCard.cashTx}} 文': '{{shareCard.cashTx}}몬',
  '{{shareCard.debtTx}} 文': '{{shareCard.debtTx}}몬',
  '公 开 假 账 · 真 相': '공 개 가 짜 장 부 · 진 실',
  '接 手 商 会 · 秩 序': '상 회 인 수 · 질 서',
  '带 阿 吉 走 · 走 人': 'Aji 데리고 떠나기 · 퇴 장',
  '账 簿 小 镇': '장 부 마 을',
  '今 晚 不 赊': '오 늘 밤 은 외 상 없 음',
  '后 巷 · 货 架': '뒷 골 목 · 진 열 대',
  '第 二 章 · 赊 货 簿': '2 장 · 외 상 장 부',
  '月 账 · {{shop.mon.dayTx}}': '월 장 부 · {{shop.mon.dayTx}}',
  '已还 {{shop.mon.paidTx}} / {{shop.mon.totalTx}}': '상환 {{shop.mon.paidTx}} / {{shop.mon.totalTx}}',
  '{{shop.mon.cashTx}} 文': '{{shop.mon.cashTx}}몬',
  '{{shop.mon.owedTx}} 文': '{{shop.mon.owedTx}}몬',
  '薪 水': '임 금',
  '今夜进柜': '오늘 밤 금고 입금',
  '柜子里 · 你自己的钱': '금고 안 · 당신 돈',
  '{{shop.purse}} 文': '{{shop.purse}}몬',
  '已还': '상환',
  '还能赊 {{shop.cred.canTx}}': '더 외상 가능 {{shop.cred.canTx}}',
  '赊 货 簿 · 还 欠 {{shop.cred.owedTx}}': '외 상 장 부 · 남 은 {{shop.cred.owedTx}}',
  '你还能欠': '더 빚질 수 있는',
  '上限 {{credit.limit}} 文。这不是你的钱，是别人愿意让你先拿货的那个数。': '상한 {{credit.limit}}몬. 당신 돈이 아니라 남이 먼저 물건을 내줄 수 있는 액수입니다.',
  '第二章里，每晚打烊先还 {{credit.minPay}} 文，连着三夜是 {{credit.minPay * 3}} 文。要是赊满 {{credit.limit}} 文，这三天还掉的连一半都不到 —— 赊来的账，本来就不是靠三天还清的。': '2장에서는 매일 밤 문 닫기 전에 {{credit.minPay}}몬을 먼저 갚고, 사흘 밤이면 {{credit.minPay * 3}}몬입니다. {{credit.limit}}몬까지 외상하면 이 사흘 동안 갚는 것은 절반도 안 됩니다——외상 장부는 원래 사흘로 끝나지 않습니다.',
  '赊 {{credit.nightBorrow}} 文 · {{item.who}}': '외상 {{credit.nightBorrow}}몬 · {{item.who}}',
  '这一夜没还上：短 {{res.creditPay.short}} 文，欠款再添 {{res.creditPay.fee}} 文，信用 −{{res.creditPay.credHit}}。': '오늘 밤 갚지 못했습니다: {{res.creditPay.short}}몬 부족, 빚에 {{res.creditPay.fee}}몬 추가, 신용 −{{res.creditPay.credHit}}.',
  '这一期还了 {{res.creditPay.paid}} 文给{{res.creditPay.who}}，簿上还欠 {{res.creditPay.owedTotal}} 文。': '이번에 {{res.creditPay.who}}에게 {{res.creditPay.paid}}몬을 갚았고, 장부에 아직 {{res.creditPay.owedTotal}}몬 빚이 있습니다.',
  '手上的钱只够挑一两件。看下一夜要怎么打，再决定买什么。': '손에 있는 돈으로는 한두 개가 고작입니다. 다음 밤 어떻게 싸울지 보고 무엇을 살지 정하세요.',
  '把 这 笔 钱 留 给 铺 子': '이 돈 을 가 게 에 남 기 기',
  '把 柜 子 里 的 钱 垫 进 去': '금 고 돈 을 채 워 넣 기',
  '你柜子里攒了 {{shop.purse}} 文。垫进去能补 {{shop.closing.cover}} 文 —— 然后你的柜子就空了。': '금고에 {{shop.purse}}몬을 모았습니다. 채우면 {{shop.closing.cover}}몬을 메울 수 있습니다——그리고 금고는 비게 됩니다.',
  '这 {{shop.purse}} 文借出去，这一章就看不见它了。铺子不会赖，但也还不上。': '이 {{shop.purse}}몬을 빌려주면 이 장에서는 볼 수 없습니다. 가게는 떼먹지 않지만 갚지도 못합니다.',
  '你留下了 {{shop.closing.lent}} 文。柜子空了，账上记你一笔。': '{{shop.closing.lent}}몬을 남겼습니다. 금고는 비었고 장부에 당신 몫이 기록됩니다.',
  '垫进去 {{shop.closing.padded}} 文，柜子空了。': '{{shop.closing.padded}}몬을 채웠습니다. 금고는 비었습니다.',
  '柜子里一文也没有。这个洞只能记在掌柜账上。': '금고에 한 몬도 없습니다. 이 구멍은 주인의 장부에 달 수밖에 없습니다.',
  '柜子里那点工钱清了。往后开铺子的本钱，不是攒的，是欠的。': '금고의 적은 임금은 정리됐습니다. 이제 가게를 여는 밑천은 모은 것이 아니라 빌린 것입니다.',
  '头期交上了，明天的本钱也留住了。柜子里这 {{shop.purse}} 文，是你自己的，跟铺子没关系。': '첫 할부금을 냈고 내일 밑천도 지켰습니다. 금고의 이 {{shop.purse}}몬은 당신 것이며 가게와 무관합니다.',
  '{{shop.closing.beforeRent}} 文': '{{shop.closing.beforeRent}}몬',
  '{{shop.closing.cash}} 文': '{{shop.closing.cash}}몬',
  '{{shop.closing.done ? shop.closing.cash - shop.closing.keep : shop.closing.need}} 文': '{{shop.closing.done ? shop.closing.cash - shop.closing.keep : shop.closing.need}}몬',
  '− {{shop.closing.keep}} 文': '− {{shop.closing.keep}}몬',
  '− {{shop.closing.rent}} 文': '− {{shop.closing.rent}}몬',
  '{{shop.gain.total}} 文': '{{shop.gain.total}}몬'
};

});

__def("lib/i18n-dict-ru", function(module, exports, require){
module.exports = {
  '重摸手牌': 'Пересдать руку',
  '默认关。打开后每夜第一手前能换一手牌，进阶越高次数越少': 'По умолчанию выключено. Если включить, перед первым ходом каждой ночи можно один раз пересдать руку; чем выше вознесение, тем меньше попыток.',
  '重 摸 {{rerollLeft}}': 'ПЕРЕСДАТЬ {{rerollLeft}}',
  '重摸手牌：开': 'Пересдать руку: вкл',
  '重摸手牌：关': 'Пересдать руку: выкл',
  '文': 'мон',
  '‹ 返 回': '‹ Назад',
  '退出': 'Выход',
  '设置': 'Настройки',
  '语言': 'Язык',
  '全屏': 'Полный экран',
  '音效': 'Звуковые эффекты',
  '主音量': 'Общая громкость',
  '色盲模式': 'Режим для дальтоников',
  '结算账目正负改用蓝/橙，不用红/绿': 'Прибыль и убыток показываются синим/оранжевым вместо красного/зелёного',
  '云存档': 'Облачные сохранения',
  'Steam 版接通后自动同步；当前只存本地': 'Синхронизируется после подключения версии Steam; пока только локально',
  '未连接（本地存档）': 'Не подключено (локальное сохранение)',
  '已连接': 'Подключено',
  '进阶难度': 'Возвышение',
  '每级敌账多一口气；0 为标准': 'Каждый уровень даёт врагу лишний вздох; 0 — стандарт',
  '存档': 'Сохранения',
  '档案': 'Архив',
  '账 本': 'КНИГИ',
  '有 档': 'ЕСТЬ',
  '空 白': 'ПУСТО',
  '正 在 用': 'В ИСПОЛЬЗОВАНИИ',
  '缺': 'Нехватка',
  '欠': 'Долг',
  '墨': 'Чернила',
  '毛利': 'Маржа',
  '气势': 'Кураж',
  '信用': 'Кредит',
  '现金': 'Наличные',
  '头期': 'Первый взнос',
  '版本 {{ver}}': 'Версия {{ver}}',
  '算 了': 'ОТМЕНА',
  '不买了': 'Не покупаю',
  '放回去': 'Вернуть',
  '再想想': 'Ещё подумаю',
  '就做这个': 'Сделать это',
  '跳 过': 'ПРОПУСТИТЬ',
  '开 打': 'БОЙ',
  '开 打 前': 'ПЕРЕД БОЕМ',
  '入 夜': 'НАСТУПАЕТ НОЧЬ',
  '天 亮 之 后 再 说': 'ПОСЛЕ РАССВЕТА',
  '保 住 了': 'СОХРАНЕНО',
  '失 去 了': 'ПОТЕРЯНО',
  '收起 ✕': 'Закрыть ✕',
  '回看 ↑': 'Оглянуться ↑',
  '回头看一眼': 'Оглянуться',
  '回 开 头': 'В НАЧАЛО',
  '回 到 最 开 头': 'ВЕРНУТЬСЯ В НАЧАЛО',
  '收 工 · 回 开 头': 'ЗАКРЫТИЕ · В НАЧАЛО',
  '这 一 夜 重 打': 'ПОВТОРИТЬ ЭТУ НОЧЬ',
  '重 打 这 一 夜': 'ПОВТОРИТЬ ЭТУ НОЧЬ',
  '不 看 了': 'БОЛЬШЕ НЕ СМОТРЕТЬ',
  '做 一 张 账 卡 · 发 给 朋 友': 'СОЗДАТЬ КАРТОЧКУ · ОТПРАВИТЬ ДРУГУ',
  '截图发给朋友 · 看你能不能也算清这笔账': 'Отправь скриншот другу · сможет ли он тоже свести счёт',
  '点一下关闭 · 截图即可分享': 'Нажми, чтобы закрыть · скриншот для отправки',
  '无 尽 · 轮 转': 'БЕСКОНЕЧНОСТЬ · КРУГОВОРОТ',
  '翻 知 识 手 册': 'ОТКРЫТЬ СПРАВОЧНИК',
  '知 识 手 册': 'СПРАВОЧНИК',
  '显示': 'Показать',
  '只给现象': 'Только симптом',
  '继 续 经 营': 'ПРОДОЛЖИТЬ',
  '开 始': 'НАЧАТЬ',
  '开 始 第 一 夜': 'НАЧАТЬ ПЕРВУЮ НОЧЬ',
  '下 一 步': 'ДАЛЕЕ',
  '♪ 配音开': '♪ Озвучка вкл.',
  '♪ 配音关': '♪ Озвучка выкл.',
  '♪ 配音': '♪ Озвучка',
  '♪ 静音': '♪ Без звука',
  '开': 'Вкл.',
  '关': 'Выкл.',
  '下一夜换皮：': 'Следующей ночью сменит облик:',
  '它还会拿这个再来一次': 'Оно вернётся с этим снова',
  '已算穿': 'Раскрыто',
  '碰过': 'Затронуто',
  '没碰到': 'Не затронуто',
  '它还没来过你柜台前': 'Оно ещё не приходило к твоей стойке',
  '收起 ⌃': 'Свернуть ⌃',
  '展开看这笔账 ⌄': 'Открыть этот счёт ⌄',
  '收起': 'Свернуть',
  '展开': 'Развернуть',
  '墨墨说过了': 'Momo уже говорил',
  '问墨墨（−1 气势）': 'Спросить Momo (−1 кураж)',
  '蓄势 +50%': 'Запас +50%',
  '蓄势 留3点': 'Запас: оставить 3',
  '再 点 一 次': 'НАЖМИ ЕЩЁ РАЗ',
  '结 束 回 合': 'ЗАВЕРШИТЬ ХОД',
  '轻点继续 ▼': 'Нажми, чтобы продолжить ▼',
  '轻点跳过打字': 'Нажми, чтобы пропустить набор',
  '本夜无下注': 'Сегодня без ставки',
  '你动手之前押的那一句，账本认不认。': 'Признает ли книга твою ставку перед действием?',
  '写 进 账 本': 'ЗАПИСАТЬ В КНИГУ',
  '就 这 样 写 下 去': 'ЗАПИСАТЬ ТАК',
  '这一夜 · 没过': 'Эта ночь · провал',
  '这一夜 · 过了': 'Эта ночь · пройдена',
  '押对了': 'Верно',
  '押偏了': 'Мимо',
  '这一夜的工钱已经结过了': 'Жалованье за эту ночь уже выплачено',
  '今夜的分账': 'Ночной расчёт',
  '够开门了，还剩': 'Хватает на открытие; остаток',
  '已在柜里': 'Уже в шкафу',
  '已 备 下': 'ГОТОВО',
  '已 在 柜 里': 'В ШКАФУ',
  '买 下': 'КУПИТЬ',
  '合 上 账 本': 'ЗАКРЫТЬ КНИГУ',
  '第一笔算穿': 'Первый раскрытый счёт',
  '你在柜台上把一笔账算穿了。名字是后来才有的。': 'Ты раскрыл счёт у стойки. Имя появилось позже.',
  '押准三回': 'Три верных ставки',
  '动手之前押的那句话，账本认了三次。': 'Книга трижды признала ставку, сделанную перед действием.',
  '没问墨墨': 'Ни разу не спросил Momo',
  '有一整夜，你没让任何人替你先看一眼。': 'Одну целую ночь ты никому не дал взглянуть первым.',
  '抽屉没瘪': 'Ящик не оскудел',
  '一夜过去，铺子的钱没少。': 'Прошла ночь, а деньги лавки не убыли.',
  '名声还在': 'Доброе имя цело',
  '一夜打完，街上的信任还守在三十以上。': 'После ночи боя улица всё ещё доверяет тебе выше тридцати.',
  '撑过第一月': 'Пережил первый месяц',
  '欠条的头期交上了，铺子还在。': 'Первый взнос по расписке уплачен, лавка на месте.',
  '八笔都认得': 'Знаешь все восемь счетов',
  '知识手册里那些真账，你一笔不落都算穿过。': 'Все настоящие счета из справочника — ни один не пропущен.',
  '又开一轮': 'Ещё круг',
  '账魇换了规矩，你还是把门打开了。': 'Призрак сменил правила — ты всё равно открыл дверь.',
  '清晨': 'Рассвет',
  '午后': 'День',
  '黄昏': 'Закат',
  '天黑了': 'Стемнело',
  '开门做生意': 'Открыть лавку',
  '把门板摘下来，做一天买卖。': 'Сними доски и торгуй весь день.',
  '去豆行挑豆子': 'Выбрать бобы на бобовом складе',
  '亲手挑一遍，才知道哪一袋掺了陈的。': 'Перебери сам — узнаешь, в каком мешке старьё.',
  '修整铺子': 'Починить лавку',
  '补一块板，换一盏灯。铺子会记住。': 'Одна доска, одна лампа. Лавка запомнит.',
  '去街口打听': 'Расспросить на углу',
  '蹲在茶摊边上听半天，总有一句有用。': 'Полдня у чайной стойки — одна фраза пригодится.',
  '陪谁坐一会儿': 'Посидеть с кем-нибудь',
  '烧一壶水，坐下。什么都不干。': 'Вскипяти чайник и сядь. Ничего не делай.',
  '一个猫窝': 'Кошачья лежанка',
  '它晚上有地方睡了（不加任何数值）': 'Ей есть где спать ночью (без прибавок к числам)',
  '一只小泥炉': 'Маленькая глиняная печка',
  '每夜开局气势 +1': '+1 куража в начале каждой ночи',
  '两盏新灯笼': 'Два новых фонаря',
  '每夜一开场就看得到它在算哪一笔': 'С начала каждой ночи видно, какой счёт оно считает',
  '两张新凳': 'Два новых табурета',
  '开门做生意的收入 +50%': '+50% дохода от торговли',
  '账簿': 'КНИГА',
  '小镇': 'ГОРОД',
  '今晚 · {{goal}}': 'Сегодня · {{goal}}',
  '今晚这一单，先学：': 'Заказ на эту ночь; сначала изучи:',
  '你借给铺子': 'Ты одолжил лавке',
  '文 · 这一笔它还不上': 'мон · это она не вернёт',
  '债主都在同一本簿子上，只是利息不一样。': 'Все кредиторы в одной книге. Разный только процент.',
  '月账 · {{mon.dayTx}}': 'Книга месяца · {{mon.dayTx}}',
  '已还 {{mon.paidTx}} / {{mon.totalTx}}': 'Выплачено {{mon.paidTx}} / {{mon.totalTx}}',
  '赊货簿 · 还欠 {{cred.owedTx}}': 'Книга долгов · осталось {{cred.owedTx}}',
  '还能赊 {{cred.canTx}}': 'Можно взять в долг {{cred.canTx}}',
  '约 5 分钟一夜 · 可随时退出': '≈5 минут за ночь · можно выйти в любой момент',
  '玩法术语': 'Глоссарий',
  '知识手册': 'Справочник',
  '不还 ·': 'не вернуть ·',
  '它不会告诉你出哪张': 'Оно не скажет, какую карту разыграть',
  '档案记下：': 'В записи сказано:',
  '第 {{chNo}} 章': 'Глава {{chNo}}',
  '这局打完，账本会告诉你押得对不对。': 'Когда забег кончится, книга скажет, верна ли ставка.',
  '改了立刻生效，存在本地，不上传': 'Действует сразу, хранится локально, не загружается',
  '铺子里的环境声与主题曲': 'Эмбиент и главная тема лавки',
  '出牌、破招、翻账的短音': 'Короткие звуки карт, парирований и страниц',
  '桌面端把窗口铺满屏幕': 'Развернуть окно на весь экран',
  '场边提示': 'Подсказки тренера',
  '云掌柜在你出牌前点一句「该看哪个数」': 'Приказчик Юн подскажет, за каким числом следить, перед ходом.',
  '这一夜错在：{{replay.tx}}': 'Ошибка этой ночи: {{replay.tx}}',
  '切界面语言（剧情暂时仍是中文）': 'Сменить язык интерфейса (сюжет пока на китайском)',
  '返回标题': 'Вернуться в меню',
  '这一夜不算，进度照旧': 'Эта ночь не в счёт; прогресс прежний',
  '回标题。存档已经落盘，不会丢': 'В меню. Сохранение уже записано, не пропадёт.',
  '一号': 'Книга 1',
  '二号': 'Книга 2',
  '三号': 'Книга 3',
  '三格账，各归各的。换格不删东西。': 'Три книги, каждая отдельно. Переключение ничего не удаляет.',
  '清空这一格': 'Очистить эту книгу',
  '换格之后回到封面，接着打的就是这一格的账。知识卡、工钱、赊货簿都跟着格子走。': 'После смены и возврата к обложке продолжаешь книгу этого слота. Карты, жалованье и книга долгов следуют за слотом.',
  '空着': 'Пусто',
  '点它就在这一格从头开一局': 'Нажми, чтобы начать заново в этой книге',
  '正在用这一格': 'Эта книга уже используется',
  '换到这一格？别的那格不会丢。': 'Переключиться на эту книгу? Другая не пострадает.',
  '清空这一格？里面的进度就没了。': 'Очистить эту книгу? Прогресс пропадёт.',
  '换 过 去': 'ПЕРЕКЛЮЧИТЬ',
  '清 空': 'ОЧИСТИТЬ',
  '这十三个词看懂了，这一章就通了': 'Пойми эти тринадцать слов — и глава откроется',
  '数字和规则是同一份：战场里怎么算，这里就怎么写。': 'Числа и правила — один экземпляр: как считается в бою, так и написано здесь.',
  '铺子档案': 'Архив лавки',
  '你做过什么、每张牌为什么是这个数': 'Что ты сделал и почему каждая карта стоит столько',
  '数字和规则都从代码里现取，不在这页另存一份。': 'Числа и правила берутся из кода; здесь нет второй копии.',
  '牌库说明': 'Колода: объяснение',
  '{{cards.length}} 张牌 · 起手气势 {{consts.en0}}/{{consts.enMax}} · 每回合最多 {{consts.plays}} 张': '{{cards.length}} карт · стартовый кураж {{consts.en0}}/{{consts.enMax}} · до {{consts.plays}} за ход',
  '伤害 {{item.dmg}} · 减伤 {{item.block}} · 抽 {{item.draw}} · 回气 {{item.en}}': 'Урон {{item.dmg}} · Блок {{item.block}} · Взять {{item.draw}} · Кураж +{{item.en}}',
  '{{item.cost}} 气': '{{item.cost}} куража',
  '费 {{item.cost}}': 'Цена {{item.cost}}',
  '代价 · {{item.cost}}': 'Цена · {{item.cost}}',
  '算的是 · {{item.tag}}': 'Считает · {{item.tag}}',
  '每夜 {{item.rate}}': '{{item.rate}} за ночь',
  '成就簿': 'Достижения',
  '成就不发钱、不发信用。它只是账本记得你做过什么。': 'Достижения не дают денег и кредита. Книга просто помнит, что ты сделал.',
  '留下 {{ach.got}} / {{ach.total}} 件事': '{{ach.got}} / {{ach.total}} сохранено',
  '留下什么 · 清掉什么': 'Что остаётся · что стирается',
  '留下：知识手册、成就、周目数。清掉：现金、信用、夜数、柜上的工钱和货、账魇的记性。不清记性的话，第二周目第一夜就摆着上轮押错的账，惩罚和行为对不上。': 'Остаётся: справочник, достижения, число циклов. Стирается: наличные, кредит, число ночей, жалованье и товар на прилавке, память Призрака. Если память сохранить, второй цикл откроется с проигранными ставками прошлого забега на столе — наказание не совпадёт с поступком.',
  '账魇的记性（押错的那笔下一夜换皮再来）只管这一轮。二周目是整季重新开门：学到的东西留下，规矩变紧。': 'Память Призрака (проигранная ставка возвращается следующей ночью в новом облике) действует только один забег. Новый цикл открывает сезон заново: выученное остаётся, правила строже.',
  '第二周目起，每回合抽屉再少 2%。它不是今晚这张单子上的条款，划不掉——只能靠多算一遍熬过去。': 'Со второго цикла ящик теряет ещё 2% за ход. Это не пункт сегодняшнего заказа, его не вычеркнуть — остаётся пересчитать и вытерпеть.',
  '轮次规则': 'Правила цикла',
  '这一轮 · 第 {{cycle.now}} 周目': 'Этот забег · цикл {{cycle.now}}',
  '当前难度系数 ×{{cycle.scale}}': 'Текущий коэффициент сложности ×{{cycle.scale}}',
  '下一轮 ×{{cycle.next}}。敌人的招按这个系数掏钱，敌血也按它加厚。第一周目系数恒为 1，一个字节都没改。': 'Следующий цикл ×{{cycle.next}}. Ходы врага тянут деньги с этим коэффициентом, и его здоровье толще во столько же. В первом цикле коэффициент всегда 1 — ни байта не изменено.',
  '上一轮的旧账': 'Старые счета прошлого цикла',
  '这套难度还没验过': 'Эта сложность ещё не проверена',
  '所有数值都还没有真人试玩记录。这里写的是「为什么先定成这个数」和「靠什么验证」，不是保证它已经平衡。': 'У всех чисел пока нет живых плейтестов. Здесь написано, почему выбрано именно это число и чем оно проверяется, а не гарантия, что баланс уже есть.',
  '为什么是这个数': 'Почему это число',
  '怎么验证': 'Как проверяется',
  '现实里': 'В жизни',
  '· 清标记': '· снять метку',
  '· 穿透': '· пробить',
  '/ {{total}} 笔算穿': '/ {{total}} счетов раскрыто',
  '碰过 {{met}} 笔': 'Затронуто счетов: {{met}}',
  '账魇还记着你 {{hardN}} 笔': 'Призрак ещё помнит ставок: {{hardN}}',
  '还没走到的地方 · {{futureCount}} 笔账': 'Куда ещё не дошёл · {{futureCount}} счетов',
  '这一夜你在算的，其实就是这几笔账': 'То, что ты считаешь этой ночью, — как раз эти счета',
  '这笔账怎么算': 'Как считается этот счёт',
  '错在哪': 'Где ошибка',
  '它当时说': 'Что оно тогда сказало',
  '下一夜它会换个说法，先把这几笔摆到柜台上。': 'Следующей ночью оно скажет иначе. Пока эти счета на прилавке.',
  '后面几章才有。这里只留名字，不给解法——到了那一夜，你自己算。': 'Это в следующих главах. Здесь только имя, без решения — в ту ночь посчитаешь сам.',
  '这里不会告诉你出哪张牌。牌在手上，账在你脑子里。': 'Здесь не скажут, какую карту играть. Карты в руке, счета в голове.',
  '序 · 三 天': 'ПРОЛОГ · ТРИ ДНЯ',
  '开 场 之 前': 'ПЕРЕД НАЧАЛОМ',
  '一 · 先 认 四 个 数': '1 · СНАЧАЛА ЧЕТЫРЕ ЧИСЛА',
  '二 · 今 晚 这 一 单': '2 · СЕГОДНЯШНИЙ ЗАКАЗ',
  '今 天 在 场 的 人': 'КТО ЗДЕСЬ СЕГОДНЯ',
  '门 口 站 着 三 个 人': 'ТРОЕ У ДВЕРИ',
  '这四个数，决定你今晚关不关门': 'Эти четыре числа решают, закроешь ли ты лавку сегодня',
  '账簿小镇靠一本总账立着，谁欠谁多少，全记在上面。账算错了没人改，欠的、赖的、抹平的，一笔一笔沉下去。沉久了，从账页里爬出来的东西，就叫': 'Ledger Town стоит на одной великой книге, где записано, кто кому сколько должен. Неверную сумму никто не правит: долги, уклонения и замазанные строки тонут одна за другой. Когда тонут долго, из страниц выползает нечто. Его зовут',
  '账魇': 'Призрак',
  '。你要做的不是杀它，是把它算清楚——账清了，它就不疼了，也就散了。': '. Его не надо убивать — надо свести его счёт. Когда счёт закрыт, оно перестаёт болеть и рассыпается.',
  '账魇身上写着一个算错的概念。把这一笔算穿，它就散了。打它，就是算清这笔账。': 'На Призраке записана одна неверно сосчитанная идея. Раскрой этот счёт — и он рассыплется. Бой с ним и есть сведение счёта.',
  '。刚从城里回来，接下舅舅留下的这间铺子——半间记账，半间卖茶。柜台底下压着的就是这张纸。': '. Только что из города, ты принял лавку дяди: половина — счета, половина — чай. Эта бумага лежала под прилавком.',
  '欠条：八,〇〇〇文。': 'Расписка: 8,000 мон.',
  '三天内先交头期': 'Первый взнос в течение трёх дней',
  '。交不上，铺子收走。': '. Не внесёшь — лавку заберут.',
  '你叫': 'Тебя зовут',
  '接手铺子的新人': 'новичок, принявший лавку',
  '算了一辈子账': 'всю жизнь считал счета',
  '他在这间铺子里待了四十年。他不替你还钱，只肯教你一件事：': 'Он сорок лет в этой лавке. Долги не оплатит, но научит одному:',
  '卖一杯，到底赚不赚。': 'Одна проданная чашка — есть ли выгода.',
  '十二杯': 'двенадцать чашек',
  '四文一杯': 'четыре мона за чашку',
  '它今天叼回来的': 'что оно принесло сегодня',
  '它身上的账': 'счёт на его спине',
  '它不邪恶。它只是一笔': 'Оно не злое. Это просто',
  '没算清的账': 'несведённый счёт',
  '算穿它，它就散了': 'раскрой его — и оно рассыплется',
  '你的命': 'Твоя жизнь',
  '抽屉里还能动的钱。归零，铺子就关门。打架的时候，它就是你的血条。': 'Деньги, что ещё ходят в ящике. На нуле лавка закрывается. В бою это твоя полоса здоровья.',
  '你的脸面': 'Твоё имя',
  '这条街上还有多少人肯信你。挨打时它先替你挡，挡完了才轮到现金。': 'Сколько на этой улице ещё верят тебе. В бою оно принимает удар первым; наличные — потом.',
  '今天的底气': 'Сегодняшний настрой',
  '一天里你还能张几次口。每张牌左上角就是要花的气势。留着不打能攒成蓄势。': 'Сколько раз за день ты ещё можешь говорить. В углу карты — её цена в кураже. Не играй — накопится в запас.',
  '你只能做一件事：怎么接': 'У тебя один выбор: как это принять',
  '三个都合法，但每个都有代价。选哪个，今晚就打什么样的仗。': 'Все три законны, но каждая имеет цену. Что выберешь — такой и будет бой.',
  '三句话，决定你怎么打': 'Три фразы решают, как ты будешь драться',
  '敌人的血条': 'Полоса здоровья врага',
  '商会的人把一张纸拍在柜台上': 'Человек из гильдии бьёт бумагой по прилавку',
  '，出价': ', предлагая',
  '阿吉跑进来说，街口有人一口气要': 'Aji вбегает: кто-то на углу хочет всё сразу',
  '今晚这一夜的挑费 1,200 文。柜底那点钱不够，先赊六百。': 'Расходы этой ночи — 1,200 мон. Под прилавком не хватает: возьми 600 в долг.',
  '旧欠的利，薛渡先扣下；柜底给你留六百。': 'Старый процент Сюэ Ду удерживает сразу; под прилавком для тебя остаётся 600.',
  '薛渡把一本簿子推过来': 'Сюэ Ду пододвигает книгу',
  '赊货簿上写的是数目。数目背后，是三户人家这个月的日子。': 'В книге долгов записаны суммы. За каждой суммой — месяц трёх семей.',
  '两千四百文，三夜还清。': '2,400 мон, погасить за три ночи.',
  '刚才，柜台后面那本账自己翻了一页。': 'Только что книга за прилавком сама перевернула страницу.',
  '今晚，第一头已经进门了。': 'Сегодня первый уже вошёл в дверь.',
  '要不要让铺子里的人出声？': 'Пусть люди в лавке говорят?',
  '开声音（推荐）': 'Со звуком (рекомендуется)',
  '先静音': 'Пока без звука',
  '这一屋子人很爱说话。你可以现在选，也可以以后在右上角改。不跟随手机静音键。': 'Эти люди много говорят. Выбери сейчас или поменяй позже справа вверху. Не зависит от беззвучного режима телефона.',
  '顺带一句，这镇子是怎么回事': 'Кстати, что это за город?',
  '记不住没关系。战斗左下角有个「?」，随时点开查。': 'Запоминать не нужно. В бою слева внизу есть «?» — открывай в любой момент.',
  '选完就进第一夜。想改随时能改，进战斗之前都算数。': 'Выберешь — начнётся первая ночь. Можно менять в любой момент до боя.',
  '云掌柜': 'Приказчик Юн',
  '云掌柜没吭声。柜台后面现在站着的是你。': 'Приказчик Юн молчит. Теперь за прилавком стоишь ты.',
  '云掌柜：': 'Приказчик Юн:',
  '小满': 'Сяомань',
  '阿吉': 'Аджи',
  '跑腿伙计': 'мальчик на побегушках',
  '「别拍它。它今天脾气不好。」': '«Не гладь его. Сегодня оно не в духе.»',
  '三,〇〇〇': '3,000',
  '十 二 杯': 'ДВЕНАДЦАТЬ ЧАШЕК',
  '天 黑 了 · 入 夜': 'СТЕМНЕЛО · НАСТУПАЕТ НОЧЬ',
  '{{item.price}} 文': '{{item.price}} мон',
  '还差 {{item.short}} 文': 'Не хватает {{item.short}} мон',
  '已在铺子里': 'Уже в лавке',
  '柜子里': 'В шкафу',
  '墨墨': 'Momo',
  '买下的东西会一直留在铺子里，这一章结束也不搬走。': 'Купленное остаётся в лавке и не уходит с концом главы.',
  '{{nightKicker}} · 接单之前': '{{nightKicker}} · до заказа',
  '{{nightKicker}} · 账散了': '{{nightKicker}} · счёт рассеялся',
  '{{nightKicker}} · 它散了': '{{nightKicker}} · оно рассыпалось',
  '先押一句': 'Сначала сделай ставку',
  '押完就开打。押错了不扣你东西，但它会记住。': 'Поставишь — и бой. Ошибка ничего не отнимает, но оно запомнит.',
  '押的那一句': 'Твоя ставка',
  '你押的': 'Твоя ставка',
  '你刚才讲': 'Ты только что сказал',
  '自己讲一遍': 'Скажи сам',
  '讲错不扣钱': 'Ошибка не стоит денег',
  '账上认：{{teachInline.truth}}': 'Книга признаёт: {{teachInline.truth}}',
  '账上实际': 'Фактически по книге:',
  '这一笔错在': 'Ошибка здесь:',
  '账本还没摊开。你先说说，今晚这笔错在哪。': 'Книга ещё не раскрыта. Скажи сначала: где ошибка в сегодняшнем счёте?',
  '本夜说过的话': 'Сказанное этой ночью',
  '还没有人开口。': 'Пока никто не сказал.',
  '气势 {{en}}/{{enMax}} · 信用 {{credPct}} · 第 {{turnN}}/{{turnMax}} 手': 'Кураж {{en}}/{{enMax}} · Кредит {{credPct}} · Ход {{turnN}}/{{turnMax}}',
  '气势不够 · 打不出去': 'Не хватает куража · нельзя сыграть',
  '连环 ×{{combo}}': 'Цепь ×{{combo}}',
  '这一手掏走：{{hurtTx}}': 'Этот ход забирает: {{hurtTx}}',
  '敌方这一手掉多少': 'Сколько забирает этот ход',
  '抽 屉 里（铺子的钱）': 'ЯЩИК (ДЕНЬГИ ЛАВКИ)',
  '抽屉里（铺子的钱）': 'Ящик (деньги лавки)',
  '抽屉里还剩': 'В ящике осталось:',
  '欠条还剩 {{owedOpen}} 文 · 柜底一文不剩': 'По расписке осталось {{owedOpen}} мон · под прилавком ни мона',
  '这张欠条 · 还差多少': 'Эта расписка · сколько не хватает',
  '这张欠条还剩': 'По этой расписке осталось',
  '离还清还差': 'До погашения:',
  '交头期前，抽屉里': 'До взноса в ящике',
  '交完剩': 'после оплаты,',
  '明天进货要留': 'На завтрашний товар:',
  '文 · 还差': 'мон · не хватает',
  '这一夜要算': 'Сумма этой ночи:',
  '离这个数，{{res.goalGapTx}}': 'До цели, {{res.goalGapTx}}',
  '进 第 {{res.night + 1}} 夜': 'В НОЧЬ {{res.night + 1}}',
  '撑到第 {{res.night}} 夜': 'Дошёл до ночи {{res.night}}',
  '最好 {{endlessBest}} 夜': 'Лучшая: ночь {{endlessBest}}',
  '这 {{res.needleTotal}} 笔账已收进知识手册 · 算穿 {{learnTx}} ›': '{{res.needleTotal}} счетов в справочнике · раскрыто {{learnTx}} ›',
  '避雷针 {{needleN}}': 'Громоотвод {{needleN}}',
  '避雷针 {{res.needleCount}}/{{res.needleTotal}}': 'Громоотводы {{res.needleCount}}/{{res.needleTotal}}',
  '算穿 {{learnTx}}': 'раскрыто {{learnTx}}',
  '{{shareCard.cashTx}} 文': '{{shareCard.cashTx}} мон',
  '{{shareCard.debtTx}} 文': '{{shareCard.debtTx}} мон',
  '公 开 假 账 · 真 相': 'ЛОЖНАЯ КНИГА · ПРАВДА',
  '接 手 商 会 · 秩 序': 'ПРИНЯТЬ ГИЛЬДИЮ · ПОРЯДОК',
  '带 阿 吉 走 · 走 人': 'ЗАБРАТЬ AJI · УЙТИ',
  '账 簿 小 镇': 'LEDGER TOWN',
  '今 晚 不 赊': 'СЕГОДНЯ БЕЗ ДОЛГА',
  '后 巷 · 货 架': 'ЗАДНИЙ ПЕРЕУЛОК · ПОЛКА',
  '第 二 章 · 赊 货 簿': 'ГЛАВА ВТОРАЯ · КНИГА ДОЛГОВ',
  '月 账 · {{shop.mon.dayTx}}': 'КНИГА МЕСЯЦА · {{shop.mon.dayTx}}',
  '已还 {{shop.mon.paidTx}} / {{shop.mon.totalTx}}': 'Выплачено {{shop.mon.paidTx}} / {{shop.mon.totalTx}}',
  '{{shop.mon.cashTx}} 文': '{{shop.mon.cashTx}} мон',
  '{{shop.mon.owedTx}} 文': '{{shop.mon.owedTx}} мон',
  '薪 水': 'ЖАЛОВАНЬЕ',
  '今夜进柜': 'В шкаф этой ночью',
  '柜子里 · 你自己的钱': 'Шкаф · твои деньги',
  '{{shop.purse}} 文': '{{shop.purse}} мон',
  '已还': 'Выплачено',
  '还能赊 {{shop.cred.canTx}}': 'Можно в долг {{shop.cred.canTx}}',
  '赊 货 簿 · 还 欠 {{shop.cred.owedTx}}': 'КНИГА ДОЛГОВ · ОСТАЛОСЬ {{shop.cred.owedTx}}',
  '你还能欠': 'Ещё можешь задолжать',
  '上限 {{credit.limit}} 文。这不是你的钱，是别人愿意让你先拿货的那个数。': 'Лимит {{credit.limit}} мон. Это не твои деньги, а сумма, на которую другие дадут товар вперёд.',
  '第二章里，每晚打烊先还 {{credit.minPay}} 文，连着三夜是 {{credit.minPay * 3}} 文。要是赊满 {{credit.limit}} 文，这三天还掉的连一半都不到 —— 赊来的账，本来就不是靠三天还清的。': 'Во второй главе каждый вечер при закрытии сначала платишь {{credit.minPay}} мон; за три ночи — {{credit.minPay * 3}} мон. Если набрать {{credit.limit}} мон в долг, за три дня не покроется и половина — долг по книге не гасится за три дня.',
  '赊 {{credit.nightBorrow}} 文 · {{item.who}}': 'В долг {{credit.nightBorrow}} мон · {{item.who}}',
  '这一夜没还上：短 {{res.creditPay.short}} 文，欠款再添 {{res.creditPay.fee}} 文，信用 −{{res.creditPay.credHit}}。': 'Этой ночью не выплачено: не хватает {{res.creditPay.short}} мон, долг плюс {{res.creditPay.fee}} мон, кредит −{{res.creditPay.credHit}}.',
  '这一期还了 {{res.creditPay.paid}} 文给{{res.creditPay.who}}，簿上还欠 {{res.creditPay.owedTotal}} 文。': 'В этот взнос выплачено {{res.creditPay.paid}} мон {{res.creditPay.who}}; в книге ещё {{res.creditPay.owedTotal}} мон.',
  '手上的钱只够挑一两件。看下一夜要怎么打，再决定买什么。': 'Денег хватит на одну-две вещи. Посмотри, каким будет следующий бой, и решай.',
  '把 这 笔 钱 留 给 铺 子': 'ОСТАВИТЬ ЭТИ ДЕНЬГИ ЛАВКЕ',
  '把 柜 子 里 的 钱 垫 进 去': 'ВЛОЖИТЬ ИЗ ШКАФА',
  '你柜子里攒了 {{shop.purse}} 文。垫进去能补 {{shop.closing.cover}} 文 —— 然后你的柜子就空了。': 'В шкафу накоплено {{shop.purse}} мон. Вложишь — покроешь {{shop.closing.cover}} мон, и шкаф опустеет.',
  '这 {{shop.purse}} 文借出去，这一章就看不见它了。铺子不会赖，但也还不上。': 'Одолжишь {{shop.purse}} мон — до конца главы их не увидишь. Лавка не откажется, но и вернуть не сможет.',
  '你留下了 {{shop.closing.lent}} 文。柜子空了，账上记你一笔。': 'Ты оставил {{shop.closing.lent}} мон. Шкаф пуст, а в книге записано на тебя.',
  '垫进去 {{shop.closing.padded}} 文，柜子空了。': 'Вложено {{shop.closing.padded}} мон; шкаф пуст.',
  '柜子里一文也没有。这个洞只能记在掌柜账上。': 'В шкафу ни мона. Эту дыру запишут на счёт хозяина.',
  '柜子里那点工钱清了。往后开铺子的本钱，不是攒的，是欠的。': 'Жалованье из шкафа ушло. Теперь капитал для лавки не копится, а берётся в долг.',
  '头期交上了，明天的本钱也留住了。柜子里这 {{shop.purse}} 文，是你自己的，跟铺子没关系。': 'Взнос уплачен, капитал на завтра сохранён. Эти {{shop.purse}} мон в шкафу — твои, к лавке не относятся.',
  '{{shop.closing.beforeRent}} 文': '{{shop.closing.beforeRent}} мон',
  '{{shop.closing.cash}} 文': '{{shop.closing.cash}} мон',
  '{{shop.closing.done ? shop.closing.cash - shop.closing.keep : shop.closing.need}} 文': '{{shop.closing.done ? shop.closing.cash - shop.closing.keep : shop.closing.need}} мон',
  '− {{shop.closing.keep}} 文': '− {{shop.closing.keep}} мон',
  '− {{shop.closing.rent}} 文': '− {{shop.closing.rent}} мон',
  '{{shop.gain.total}} 文': '{{shop.gain.total}} мон'
};

});

__def("lib/i18n-dict", function(module, exports, require){
const en = {
  '文': 'wen',
  '‹ 返 回': '‹ Back',
  '退出': 'Quit',
  '设置': 'Settings',
  '语言': 'Language',
  '全屏': 'Full screen',
  '音效': 'Sound effects',
  '主音量': 'Master volume',
  '色盲模式': 'Colorblind mode',
  '结算账目正负改用蓝/橙，不用红/绿': 'Use blue/orange instead of red/green for profit and loss',
  '云存档': 'Cloud saves',
  'Steam 版接通后自动同步；当前只存本地': 'Syncs automatically once the Steam build is connected; currently local only',
  '未连接（本地存档）': 'Not connected (local only)',
  '已连接': 'Connected',
  '进阶难度': 'Ascension',
  '重摸手牌': 'Reroll hand',
  '默认关。打开后每夜第一手前能换一手牌，进阶越高次数越少': 'Off by default. When on, you can swap your opening hand once per night; higher ascension gives fewer rerolls.',
  '重 摸 {{rerollLeft}}': 'REROLL {{rerollLeft}}',
  '重摸手牌：开': 'Reroll: on',
  '重摸手牌：关': 'Reroll: off',
  '每级敌账多一口气；0 为标准': 'Each level gives the foe one extra breath; 0 is standard',
  '存档': 'Ledgers',
  '档案': 'Archive',
  '账 本': 'LEDGERS',
  '有 档': 'SAVED',
  '空 白': 'EMPTY',
  '正 在 用': 'IN USE',
  '缺': 'Short',
  '欠': 'Owes',
  '墨': 'Ink',
  '毛利': 'Margin',
  '气势': 'Poise',
  '信用': 'Credit',
  '现金': 'Cash',
  '头期': 'Instalment',
  '版本 {{ver}}': 'Version {{ver}}',
  '算 了': 'CANCEL',
  '不买了': 'Not buying',
  '放回去': 'Put it back',
  '再想想': 'Not yet',
  '就做这个': 'Do this one',
  '跳 过': 'SKIP',
  '开 打': 'FIGHT',
  '开 打 前': 'BEFORE THE FIGHT',
  '入 夜': 'FALL OF NIGHT',
  '天 亮 之 后 再 说': 'SETTLE IT AFTER DAWN',
  '保 住 了': 'KEPT IT',
  '失 去 了': 'LOST',
  '收起 ✕': 'Close ✕',
  '回看 ↑': 'Back ↑',
  '回头看一眼': 'Look back',
  '回 开 头': 'BACK TO START',
  '回 到 最 开 头': 'BACK TO THE START',
  '收 工 · 回 开 头': 'CLOCK OFF · BACK TO START',
  '这 一 夜 重 打': 'REPLAY THIS NIGHT',
  '重 打 这 一 夜': 'REPLAY THIS NIGHT',
  '不 看 了': 'NO MORE',
  '做 一 张 账 卡 · 发 给 朋 友': 'MAKE AN ACCOUNT CARD · SHARE IT',
  '截图发给朋友 · 看你能不能也算清这笔账': 'Send it to a friend · see if they can close the books too',
  '点一下关闭 · 截图即可分享': 'Tap to close · screenshot to share',
  '无 尽 · 轮 转': 'ENDLESS · ROTATION',
  '翻 知 识 手 册': 'OPEN THE HANDBOOK',
  '知 识 手 册': 'HANDBOOK',

  '显示': 'Show',
  '只给现象': 'Only the symptom',
  '继 续 经 营': 'CONTINUE',
  '开 始': 'START',
  '开 始 第 一 夜': 'START THE FIRST NIGHT',
  '下 一 步': 'NEXT',
  '♪ 配音开': '♪ Voice on',
  '♪ 配音关': '♪ Voice off',
  '♪ 配音': '♪ Voice',
  '♪ 静音': '♪ Muted',
  '开': 'On',
  '关': 'Off',
  '下一夜换皮：': 'Next night, new skin: ',
  '它还会拿这个再来一次': 'it will bring this back',
  '已算穿': 'pierced',
  '碰过': 'Touched',
  '没碰到': 'Not touched',
  '它还没来过你柜台前': "It hasn't been at your counter yet",
  '收起 ⌃': 'Collapse ⌃',
  '展开看这笔账 ⌄': 'Open this account ⌄',
  '收起': 'Collapse',
  '展开': 'Open',
  '墨墨说过了': 'Momo already said it',
  '问墨墨（−1 气势）': 'Ask Momo (−1 poise)',
  '蓄势 +50%': 'Reserve +50%',
  '蓄势 留3点': 'Reserve: keep 3',
  '再 点 一 次': 'TAP AGAIN',
  '结 束 回 合': 'END TURN',
  '轻点继续 ▼': 'Tap to continue ▼',
  '轻点跳过打字': 'Tap to skip typing',
  '本夜无下注': 'No bet tonight',
  '你动手之前押的那一句，账本认不认。': 'The call you made before acting — does the book honour it?',
  '写 进 账 本': 'WRITE IT IN',
  '就 这 样 写 下 去': 'WRITE IT LIKE THIS',
  '这一夜 · 没过': 'Tonight · failed',
  '这一夜 · 过了': 'Tonight · cleared',
  '押对了': 'Right call',
  '押偏了': 'Missed call',
  '这一夜的工钱已经结过了': "Tonight's wages are already settled",
  '今夜的分账': "Tonight's split",
  '够开门了，还剩': 'Enough to open; left ',
  '已在柜里': 'In the cabinet',
  '已 备 下': 'READY',
  '已 在 柜 里': 'IN THE CABINET',
  '买 下': 'BUY',
  '合 上 账 本': 'CLOSE THE BOOK',

  '第一笔算穿': 'First account pierced',
  '你在柜台上把一笔账算穿了。名字是后来才有的。': 'You worked an account through at the counter. The name came later.',
  '押准三回': 'Three calls right',
  '动手之前押的那句话，账本认了三次。': 'Three times the book honoured the call you made before acting.',
  '没问墨墨': 'Never asked Momo',
  '有一整夜，你没让任何人替你先看一眼。': 'For one whole night you let nobody look first.',
  '抽屉没瘪': 'Drawer untouched',
  '一夜过去，铺子的钱没少。': "A night passed and the shop's money didn't shrink.",
  '名声还在': 'Name intact',
  '一夜打完，街上的信任还守在三十以上。': 'A night fought through, and the street still trusts you above thirty.',
  '撑过第一月': 'Survived the first month',
  '欠条的头期交上了，铺子还在。': 'The first instalment is paid and the shop is still here.',
  '八笔都认得': 'All the books known',
  '知识手册里那些真账，你一笔不落都算穿过。': 'Every real account in the handbook — you worked through all of them.',
  '又开一轮': 'Another cycle',
  '账魇换了规矩，你还是把门打开了。': 'The wraith changed the rules; you opened the door anyway.',

  '清晨': 'Dawn',
  '午后': 'Afternoon',
  '黄昏': 'Dusk',
  '天黑了': 'Nightfall',
  '开门做生意': 'Open for business',
  '把门板摘下来，做一天买卖。': 'Take the boards down and trade for a day.',
  '去豆行挑豆子': 'Pick beans at the bean house',
  '亲手挑一遍，才知道哪一袋掺了陈的。': 'Pick them yourself and you learn which sack is cut with old stock.',
  '修整铺子': 'Mend the shop',
  '补一块板，换一盏灯。铺子会记住。': 'One board patched, one lamp changed. The shop remembers.',
  '去街口打听': 'Ask around at the corner',
  '蹲在茶摊边上听半天，总有一句有用。': 'Half a day squatting by the tea stall — one line of it will be useful.',
  '陪谁坐一会儿': 'Sit with someone a while',
  '烧一壶水，坐下。什么都不干。': 'Boil a pot of water, sit down, do nothing.',
  '一个猫窝': 'A cat bed',
  '它晚上有地方睡了（不加任何数值）': 'It has somewhere to sleep at night (no numbers involved)',
  '一只小泥炉': 'A little clay stove',
  '每夜开局气势 +1': 'Start every night with +1 poise',
  '两盏新灯笼': 'Two new lanterns',
  '每夜一开场就看得到它在算哪一笔': 'See which account it is counting from the first moment each night',
  '两张新凳': 'Two new stools',
  '开门做生意的收入 +50%': '+50% from opening for business',

  '账簿': 'LEDGER',
  '小镇': 'TOWN',
  '今晚 · {{goal}}': 'Tonight · {{goal}}',
  '今晚这一单，先学：': "Tonight's order, learn first: ",
  '你借给铺子': 'You lent the shop',
  '文 · 这一笔它还不上': "wen · it can't pay this one back",
  '债主都在同一本簿子上，只是利息不一样。': 'Every creditor is in the same book. Only the interest differs.',
  '月账 · {{mon.dayTx}}': 'Month book · {{mon.dayTx}}',
  '已还 {{mon.paidTx}} / {{mon.totalTx}}': 'Paid {{mon.paidTx}} / {{mon.totalTx}}',
  '赊货簿 · 还欠 {{cred.owedTx}}': 'Credit book · owes {{cred.owedTx}}',
  '还能赊 {{cred.canTx}}': 'Credit left {{cred.canTx}}',
  '约 5 分钟一夜 · 可随时退出': '≈5 min a night · leave any time',
  '玩法术语': 'Glossary',
  '知识手册': 'Handbook',

  '不还 ·': 'skip ·',
  '它不会告诉你出哪张': "It won't tell you which card to play",
  '档案记下：': 'The record says: ',
  '第 {{chNo}} 章': 'Chapter {{chNo}}',
  '这局打完，账本会告诉你押得对不对。': 'When the run ends, the book tells you whether your call was right.',

  '改了立刻生效，存在本地，不上传': 'Takes effect at once, stored locally, never uploaded',
  '铺子里的环境声与主题曲': 'Ambience and theme',
  '出牌、破招、翻账的短音': 'Short sounds for cards, breaks and page-turns',
  '桌面端把窗口铺满屏幕': 'Fill the screen on desktop',
  '场边提示': 'Coach tips',
  '云掌柜在你出牌前点一句「该看哪个数」': 'The shopkeeper hints which number to watch',
  '这一夜错在：{{replay.tx}}': 'This night went wrong at: {{replay.tx}}',
  '切界面语言（剧情暂时仍是中文）': 'Interface language (story text is still Chinese)',
  '返回标题': 'Back to title',
  '这一夜不算，进度照旧': "This night doesn't count; progress unchanged",
  '回标题。存档已经落盘，不会丢': 'Back to the title. Progress is already on disk.',

  '一号': 'Ledger 1',
  '二号': 'Ledger 2',
  '三号': 'Ledger 3',
  '三格账，各归各的。换格不删东西。': 'Three ledgers, each its own. Switching never deletes.',
  '清空这一格': 'Wipe this ledger',
  '换格之后回到封面，接着打的就是这一格的账。知识卡、工钱、赊货簿都跟着格子走。': 'After switching, the title screen continues from that ledger. Cards, wages and the credit book all follow the slot.',
  '空着': 'Empty',
  '点它就在这一格从头开一局': 'Tap to start a fresh run in this ledger',
  '正在用这一格': 'Already using this one',
  '换到这一格？别的那格不会丢。': "Switch to this ledger? The other one isn't touched.",
  '清空这一格？里面的进度就没了。': 'Wipe this ledger? Its progress is gone.',
  '换 过 去': 'SWITCH',
  '清 空': 'WIPE',

  '这十三个词看懂了，这一章就通了': 'Understand these thirteen words and the chapter opens up',
  '数字和规则是同一份：战场里怎么算，这里就怎么写。': "The numbers and the rules are one copy: whatever the fight computes is what's written here.",
  '铺子档案': 'Shop archive',
  '你做过什么、每张牌为什么是这个数': 'What you have done, and why each card costs what it costs',
  '数字和规则都从代码里现取，不在这页另存一份。': 'Numbers and rules are read from the code live — this page keeps no second copy.',
  '牌库说明': 'The deck, explained',
  '{{cards.length}} 张牌 · 起手气势 {{consts.en0}}/{{consts.enMax}} · 每回合最多 {{consts.plays}} 张': '{{cards.length}} cards · opening poise {{consts.en0}}/{{consts.enMax}} · up to {{consts.plays}} a turn',
  '伤害 {{item.dmg}} · 减伤 {{item.block}} · 抽 {{item.draw}} · 回气 {{item.en}}': 'Damage {{item.dmg}} · Block {{item.block}} · Draw {{item.draw}} · Poise +{{item.en}}',
  '{{item.cost}} 气': '{{item.cost}} poise',
  '费 {{item.cost}}': 'Cost {{item.cost}}',
  '代价 · {{item.cost}}': 'Cost · {{item.cost}}',
  '算的是 · {{item.tag}}': 'Counting · {{item.tag}}',
  '每夜 {{item.rate}}': '{{item.rate}} per night',
  '成就簿': 'Achievements',
  '成就不发钱、不发信用。它只是账本记得你做过什么。': 'Achievements pay nothing and earn no credit. The book just remembers what you did.',
  '留下 {{ach.got}} / {{ach.total}} 件事': '{{ach.got}} / {{ach.total}} kept',
  '留下什么 · 清掉什么': "What stays · what's wiped",
  '留下：知识手册、成就、周目数。清掉：现金、信用、夜数、柜上的工钱和货、账魇的记性。不清记性的话，第二周目第一夜就摆着上轮押错的账，惩罚和行为对不上。': "Stays: the handbook, achievements, cycle count. Wiped: cash, credit, night count, wages and goods on the shelf, and the wraith's memory. Keep the memory and cycle two opens with last run's missed bets on the table — the punishment wouldn't match the deed.",
  '账魇的记性（押错的那笔下一夜换皮再来）只管这一轮。二周目是整季重新开门：学到的东西留下，规矩变紧。': "The wraith's memory (a missed bet returns in a new skin the next night) lasts one run only. A new cycle reopens the whole season: what you learned stays, the rules tighten.",
  '第二周目起，每回合抽屉再少 2%。它不是今晚这张单子上的条款，划不掉——只能靠多算一遍熬过去。': "From cycle two on the drawer loses another 2% each turn. It isn't a clause on tonight's order and you can't cross it out — you just have to out-calculate it.",
  '轮次规则': 'Cycle rules',
  '这一轮 · 第 {{cycle.now}} 周目': 'This run · cycle {{cycle.now}}',
  '当前难度系数 ×{{cycle.scale}}': 'Current difficulty ×{{cycle.scale}}',
  '下一轮 ×{{cycle.next}}。敌人的招按这个系数掏钱，敌血也按它加厚。第一周目系数恒为 1，一个字节都没改。': 'Next cycle ×{{cycle.next}}. Enemy moves drain cash at this factor and their health thickens by it. In the first cycle the factor stays 1 — not a byte changed.',
  '上一轮的旧账': "Last cycle's old debts",
  '这套难度还没验过': "This difficulty hasn't been verified yet",
  '所有数值都还没有真人试玩记录。这里写的是「为什么先定成这个数」和「靠什么验证」，不是保证它已经平衡。': "These numbers have no live playtest record yet. What's written here is why each value was set and how it gets checked — not a promise that it's balanced.",
  '为什么是这个数': 'Why this number',
  '怎么验证': "How it's checked",
  '现实里': 'In real life',
  '· 清标记': '· clear the mark',
  '· 穿透': '· pierce',
  '/ {{total}} 笔算穿': '/ {{total}} accounts pierced',
  '碰过 {{met}} 笔': 'Touched {{met}} accounts',
  '账魇还记着你 {{hardN}} 笔': 'The wraith still remembers {{hardN}} bets',
  '还没走到的地方 · {{futureCount}} 笔账': 'Not reached yet · {{futureCount}} accounts',
  '这一夜你在算的，其实就是这几笔账': "What you're working out tonight is really these few accounts",
  '这笔账怎么算': 'How this account works',
  '错在哪': 'Where it went wrong',
  '它当时说': 'It said then',
  '下一夜它会换个说法，先把这几笔摆到柜台上。': 'It will put it differently tomorrow night. For now, these few owe-lines are on the counter.',
  '后面几章才有。这里只留名字，不给解法——到了那一夜，你自己算。': 'Later chapters have it. Here only the name is left — no solution. When that night comes, you do the sums.',
  '这里不会告诉你出哪张牌。牌在手上，账在你脑子里。': "This won't tell you which card to play. The cards are in your hand; the accounts are in your head.",

  '序 · 三 天': 'PROLOGUE · THREE DAYS',
  '开 场 之 前': 'BEFORE IT STARTS',
  '一 · 先 认 四 个 数': '1 · LEARN THE FOUR NUMBERS',
  '二 · 今 晚 这 一 单': "2 · TONIGHT'S ORDER",
  '今 天 在 场 的 人': "WHO'S HERE TODAY",
  '门 口 站 着 三 个 人': 'THREE PEOPLE AT THE DOOR',
  '这四个数，决定你今晚关不关门': 'These four numbers decide whether you close tonight',
  '账簿小镇靠一本总账立着，谁欠谁多少，全记在上面。账算错了没人改，欠的、赖的、抹平的，一笔一笔沉下去。沉久了，从账页里爬出来的东西，就叫': 'Ledger Town stands on one great book, and every debt owed is written in it. Nobody corrects a wrong sum; what is owed, dodged or smeared over just sinks, entry by entry. Sink long enough and something crawls up out of the pages. It is called ',
  '账魇': 'the Ledger Wraith',
  '。你要做的不是杀它，是把它算清楚——账清了，它就不疼了，也就散了。': ". You don't kill it — you work the numbers until they close. Once the account is settled it stops hurting, and it comes apart.",
  '账魇身上写着一个算错的概念。把这一笔算穿，它就散了。打它，就是算清这笔账。': 'A wraith carries one miscalculated idea. Work that account through and it comes apart. Fighting it is settling it.',
  '小镇': 'TOWN',
  '。刚从城里回来，接下舅舅留下的这间铺子——半间记账，半间卖茶。柜台底下压着的就是这张纸。': '. Just back from the city, you take over the shop your uncle left — half bookkeeping, half tea. This paper was pressed under the counter.',
  '欠条：八,〇〇〇文。': 'IOU: 8,000 wen.',
  '三天内先交头期': 'First instalment in three days',
  '。交不上，铺子收走。': '. Miss it and the shop is taken.',
  '你叫': 'Your name: ',
  '接手铺子的新人': 'the newcomer who took the shop',
  '算了一辈子账': 'spent a lifetime on the books',
  '他在这间铺子里待了四十年。他不替你还钱，只肯教你一件事：': "He's been in this shop forty years. He won't pay your debts; he'll teach you one thing: ",
  '卖一杯，到底赚不赚。': 'One cup sold — do you actually make anything.',
  '十二杯': 'twelve cups',
  '四文一杯': 'four wen a cup',
  '它今天叼回来的': 'what it dragged back today',
  '它身上的账': 'the account on its back',
  '它不邪恶。它只是一笔': "It isn't evil. It's just an account",
  '没算清的账': 'unsettled account',
  '算穿它，它就散了': 'work it through and it comes apart',
  '你的命': 'Your life',
  '抽屉里还能动的钱。归零，铺子就关门。打架的时候，它就是你的血条。': 'The money the drawer can still move. At zero the shop closes. In a fight, this is your health bar.',
  '你的脸面': 'Your name',
  '这条街上还有多少人肯信你。挨打时它先替你挡，挡完了才轮到现金。': 'How many on this street still trust you. In a fight it takes the blow first; cash only after that.',
  '今天的底气': "Today's standing",
  '一天里你还能张几次口。每张牌左上角就是要花的气势。留着不打能攒成蓄势。': 'How many times you can still speak today. The number in each card\'s corner is the poise it costs. Hold a card back and it builds into reserve.',
  '气势': 'Poise',
  '信用': 'Credit',
  '现金': 'Cash',
  '你只能做一件事：怎么接': 'You get one choice: how to take it',
  '三个都合法，但每个都有代价。选哪个，今晚就打什么样的仗。': 'All three are legal, and each costs you something. Pick one, and that decides what kind of fight tonight is.',
  '三句话，决定你怎么打': 'Three sentences decide how you fight',
  '敌人的血条': "The enemy's health bar",
  '商会的人把一张纸拍在柜台上': 'A guild man slaps a paper on the counter',
  '，出价': ', offering ',
  '阿吉跑进来说，街口有人一口气要': 'Aji runs in: someone at the corner wants all at once',
  '今晚这一夜的挑费 1,200 文。柜底那点钱不够，先赊六百。': "Tonight's overhead is 1,200 wen. What's under the counter won't cover it — take 600 on credit first.",
  '旧欠的利，薛渡先扣下；柜底给你留六百。': 'Xue Du takes the old interest off the top; six hundred stays under the counter for you.',
  '薛渡把一本簿子推过来': 'Xue Du slides a ledger across',
  '赊货簿上写的是数目。数目背后，是三户人家这个月的日子。': "The credit book lists amounts. Behind each amount is a household's month.",
  '两千四百文，三夜还清。': '2,400 wen, cleared in three nights.',
  '刚才，柜台后面那本账自己翻了一页。': 'Just now, the ledger behind the counter turned a page by itself.',
  '今晚，第一头已经进门了。': 'Tonight, the first one is already through the door.',
  '要不要让铺子里的人出声？': 'Should the people in the shop speak?',
  '开声音（推荐）': 'Sound on (recommended)',
  '先静音': 'Mute for now',
  '这一屋子人很爱说话。你可以现在选，也可以以后在右上角改。不跟随手机静音键。': "This lot talk a great deal. Choose now, or change it later in the top right. It ignores the phone's mute switch.",
  '顺带一句，这镇子是怎么回事': 'One more thing — what is this town?',
  '记不住没关系。战斗左下角有个「?」，随时点开查。': 'No need to memorise it. There\'s a "?" at the bottom left of a fight — open it any time.',
  '选完就进第一夜。想改随时能改，进战斗之前都算数。': 'Pick one and the first night begins. You can change it any time before the fight.',
  '云掌柜': 'Steward Yun',
  '云掌柜没吭声。柜台后面现在站着的是你。': "Steward Yun says nothing. You're the one behind the counter now.",
  '云掌柜：': 'Steward Yun: ',
  '小满': 'Xiaoman',
  '阿吉': 'Aji',
  '跑腿伙计': 'the errand boy',
  '「别拍它。它今天脾气不好。」': '"Don\'t pat it. It\'s in a mood today."',
  '三,〇〇〇': '3,000',
  '十 二 杯': 'TWELVE CUPS',

  '天 黑 了 · 入 夜': 'NIGHTFALL · INTO THE NIGHT',
  '{{item.price}} 文': '{{item.price}} wen',
  '还差 {{item.short}} 文': '{{item.short}} wen short',
  '已在铺子里': 'Already in the shop',
  '柜子里': 'Cabinet',
  '墨墨': 'Momo',
  '买下的东西会一直留在铺子里，这一章结束也不搬走。': "What you buy stays in the shop — it doesn't leave when the chapter ends.",

  '{{nightKicker}} · 接单之前': '{{nightKicker}} · before the order',
  '{{nightKicker}} · 账散了': '{{nightKicker}} · the account scattered',
  '{{nightKicker}} · 它散了': '{{nightKicker}} · it came apart',
  '先押一句': 'Make your call first',
  '押完就开打。押错了不扣你东西，但它会记住。': 'Bet, then fight. A wrong call costs you nothing now — but it remembers.',
  '押的那一句': 'Your call',
  '你押的': 'You bet',
  '你刚才讲': 'You said',
  '自己讲一遍': 'Say it yourself',
  '讲错不扣钱': 'A wrong answer costs nothing',
  '账上认：{{teachInline.truth}}': 'The book says: {{teachInline.truth}}',
  '账上实际': 'Actually on the books:',
  '这笔账怎么算': 'How this account works',
  '这一笔错在': 'The error is in',
  '账本还没摊开。你先说说，今晚这笔错在哪。': "The book isn't open yet. Tell me first: where did tonight's numbers go wrong?",
  '本夜说过的话': 'What was said tonight',
  '还没有人开口。': 'Nobody has spoken yet.',
  '气势 {{en}}/{{enMax}} · 信用 {{credPct}} · 第 {{turnN}}/{{turnMax}} 手': 'Poise {{en}}/{{enMax}} · Credit {{credPct}} · Turn {{turnN}}/{{turnMax}}',
  '气势不够 · 打不出去': "Not enough poise · can't play it",
  '连环 ×{{combo}}': 'Chain ×{{combo}}',
  '这一手掏走：{{hurtTx}}': 'This move takes: {{hurtTx}}',
  '敌方这一手掉多少': 'What this move takes',
  '抽 屉 里（铺子的钱）': 'DRAWER (THE SHOP\'S MONEY)',
  '抽屉里（铺子的钱）': "Drawer (the shop's money)",
  '抽屉里还剩': 'Drawer left:',
  '欠条还剩 {{owedOpen}} 文 · 柜底一文不剩': 'IOU left {{owedOpen}} wen · nothing under the counter',
  '这张欠条 · 还差多少': 'This IOU · how far short',
  '这张欠条还剩': 'This IOU has left',
  '离还清还差': 'Still short of clearing:',
  '交头期前，抽屉里': 'Before the instalment, the drawer holds',
  '交完剩': 'after paying,',
  '明天进货要留': "Keep for tomorrow's stock:",
  '文 · 还差': 'wen · short',
  '这一夜要算': "Tonight's sum:",
  '离这个数，{{res.goalGapTx}}': 'Gap to the target, {{res.goalGapTx}}',
  '进 第 {{res.night + 1}} 夜': 'INTO NIGHT {{res.night + 1}}',
  '撑到第 {{res.night}} 夜': 'Reached night {{res.night}}',
  '最好 {{endlessBest}} 夜': 'Best: night {{endlessBest}}',
  '这 {{res.needleTotal}} 笔账已收进知识手册 · 算穿 {{learnTx}} ›': '{{res.needleTotal}} accounts filed into the handbook · pierced {{learnTx}} ›',
  '避雷针 {{needleN}}': 'Lightning rods {{needleN}}',
  '避雷针 {{res.needleCount}}/{{res.needleTotal}}': 'Rods {{res.needleCount}}/{{res.needleTotal}}',
  '算穿 {{learnTx}}': 'pierced {{learnTx}}',
  '{{shareCard.cashTx}} 文': '{{shareCard.cashTx}} wen',
  '{{shareCard.debtTx}} 文': '{{shareCard.debtTx}} wen',
  '公 开 假 账 · 真 相': 'THE FALSE BOOK · THE TRUTH',
  '接 手 商 会 · 秩 序': 'TAKE THE GUILD · ORDER',
  '带 阿 吉 走 · 走 人': 'TAKE AJI · WALK AWAY',
  '账 簿 小 镇': 'LEDGER TOWN',
  '门 口 站 着 三 个 人': 'THREE PEOPLE AT THE DOOR',
  '今 晚 不 赊': 'NO CREDIT TONIGHT',
  '后 巷 · 货 架': 'BACK LANE · THE SHELF',
  '第 二 章 · 赊 货 簿': 'CHAPTER TWO · THE CREDIT BOOK',
  '月 账 · {{shop.mon.dayTx}}': 'MONTH BOOK · {{shop.mon.dayTx}}',
  '已还 {{shop.mon.paidTx}} / {{shop.mon.totalTx}}': 'Paid {{shop.mon.paidTx}} / {{shop.mon.totalTx}}',
  '{{shop.mon.cashTx}} 文': '{{shop.mon.cashTx}} wen',
  '{{shop.mon.owedTx}} 文': '{{shop.mon.owedTx}} wen',
  '薪 水': 'WAGES',
  '头期': 'Instalment',
  '今夜进柜': 'Into the cabinet tonight',
  '柜子里 · 你自己的钱': 'Cabinet · your own money',
  '{{shop.purse}} 文': '{{shop.purse}} wen',
  '已还': 'Paid',
  '还能赊 {{shop.cred.canTx}}': 'Credit left {{shop.cred.canTx}}',
  '赊 货 簿 · 还 欠 {{shop.cred.owedTx}}': 'CREDIT BOOK · OWES {{shop.cred.owedTx}}',
  '你还能欠': 'You can still owe',
  '上限 {{credit.limit}} 文。这不是你的钱，是别人愿意让你先拿货的那个数。': 'Limit {{credit.limit}} wen. Not your money — the amount others will let you take goods against.',
  '第二章里，每晚打烊先还 {{credit.minPay}} 文，连着三夜是 {{credit.minPay * 3}} 文。要是赊满 {{credit.limit}} 文，这三天还掉的连一半都不到 —— 赊来的账，本来就不是靠三天还清的。': 'In chapter two you repay {{credit.minPay}} wen at closing each night — {{credit.minPay * 3}} wen over three nights. Borrow the full {{credit.limit}} and three nights do not clear half of it: credit was never meant to be settled in three days.',
  '赊 {{credit.nightBorrow}} 文 · {{item.who}}': 'Borrow {{credit.nightBorrow}} wen · {{item.who}}',
  '这一夜没还上：短 {{res.creditPay.short}} 文，欠款再添 {{res.creditPay.fee}} 文，信用 −{{res.creditPay.credHit}}。': 'Short tonight: {{res.creditPay.short}} wen, another {{res.creditPay.fee}} wen added to the debt, credit −{{res.creditPay.credHit}}.',
  '这一期还了 {{res.creditPay.paid}} 文给{{res.creditPay.who}}，簿上还欠 {{res.creditPay.owedTotal}} 文。': 'Paid {{res.creditPay.paid}} wen to {{res.creditPay.who}} this instalment; {{res.creditPay.owedTotal}} wen still owed in the book.',
  '手上的钱只够挑一两件。看下一夜要怎么打，再决定买什么。': 'You can only afford one or two. See what tomorrow night asks for before you buy.',
  '把 这 笔 钱 留 给 铺 子': 'LEAVE IT FOR THE SHOP',
  '把 柜 子 里 的 钱 垫 进 去': 'PITCH THE CABINET IN',
  '你柜子里攒了 {{shop.purse}} 文。垫进去能补 {{shop.closing.cover}} 文 —— 然后你的柜子就空了。': "You've saved {{shop.purse}} wen in the cabinet. Pitching it in covers {{shop.closing.cover}} wen — and leaves the cabinet empty.",
  '这 {{shop.purse}} 文借出去，这一章就看不见它了。铺子不会赖，但也还不上。': "Lend this {{shop.purse}} wen and it's gone for the chapter. The shop won't deny it — it just can't pay it.",
  '你留下了 {{shop.closing.lent}} 文。柜子空了，账上记你一笔。': 'You left {{shop.closing.lent}} wen. The cabinet is empty; it is booked to your name.',
  '垫进去 {{shop.closing.padded}} 文，柜子空了。': 'Pitched in {{shop.closing.padded}} wen; the cabinet is empty.',
  '柜子里一文也没有。这个洞只能记在掌柜账上。': "Not a wen in the cabinet. This hole goes on the shopkeeper's account.",
  '柜子里那点工钱清了。往后开铺子的本钱，不是攒的，是欠的。': "The wages in the cabinet are gone. From here on, capital isn't saved — it's borrowed.",
  '头期交上了，明天的本钱也留住了。柜子里这 {{shop.purse}} 文，是你自己的，跟铺子没关系。': "Instalment paid, and tomorrow's capital is safe. The {{shop.purse}} wen in the cabinet is yours, nothing to do with the shop.",
  '{{shop.closing.beforeRent}} 文': '{{shop.closing.beforeRent}} wen',
  '{{shop.closing.cash}} 文': '{{shop.closing.cash}} wen',
  '{{shop.closing.done ? shop.closing.cash - shop.closing.keep : shop.closing.need}} 文': '{{shop.closing.done ? shop.closing.cash - shop.closing.keep : shop.closing.need}} wen',
  '− {{shop.closing.keep}} 文': '− {{shop.closing.keep}} wen',
  '− {{shop.closing.rent}} 文': '− {{shop.closing.rent}} wen',
  '{{shop.gain.total}} 文': '{{shop.gain.total}} wen'
};

const CHAPTER_EN = {
  '第一单': 'The First Order',
  '赊货簿': 'The Credit Book',
  '条款迷宫': 'Labyrinth of Terms',
  '谁的退路': "Whose Way Out",
  '卖未来': 'Selling the Future',
  '人不是成本': "People Aren't Costs",
  '灰账': 'Grey Ledger',
  '总账': 'The Great Book',
  '合伙': 'Partnership'
};

module.exports = { en: en, chapter: CHAPTER_EN };

});

__def("lib/i18n", function(module, exports, require){
const DICT = require('lib/i18n-dict');
const KEY = 'lt-settings-v1';

const LANGS = ['zh', 'en', 'ja', 'ko', 'es', 'ru'];
const DICTS = {
  ja: require('lib/i18n-dict-ja'),
  ko: require('lib/i18n-dict-ko'),
  es: require('lib/i18n-dict-es'),
  ru: require('lib/i18n-dict-ru')
};

let lang = 'zh';
let misses = Object.create(null);
let missN = 0;

function norm(s) {
  return String(s == null ? '' : s).replace(/[\s\u00a0]+/g, ' ').trim();
}

function readLang() {
  if (typeof wx === 'undefined') return 'zh';
  try {
    const v = wx.getStorageSync(KEY) || {};
    return v && LANGS.indexOf(v.lang) >= 0 ? v.lang : 'zh';
  } catch (e) { return 'zh'; }
}
function writeLang(l) {
  if (typeof wx === 'undefined') return;
  try {
    const v = Object.assign({}, wx.getStorageSync(KEY) || {}, { lang: l });
    wx.setStorageSync(KEY, v);
  } catch (e) {}
}

const CN_NUM = { '一': '1', '二': '2', '两': '2', '三': '3', '四': '4', '五': '5', '六': '6', '七': '7', '八': '8', '九': '9' };
function cnNum(c) { return CN_NUM[c] || c; }

const RULES = [
  [/^第 (.) 夜$/, function (m, c) { return 'Night ' + cnNum(c); }],
  [/^第 (\d+) 夜$/, 'Night $1'],
  [/^第 (\d+) 周目 · 难度 ×([\d.]+)$/, 'Cycle $1 · difficulty ×$2'],
  [/^第 (\d+) 天$/, 'Day $1'],
  [/^文字 (\d+)×$/, 'Text $1×'],
  [/^(清晨|午后|黄昏) · 还有(.)个时辰$/, function (m, a, b) {
    const nm = { '清晨': 'Dawn', '午后': 'Afternoon', '黄昏': 'Dusk' }[a] || a;
    return nm + ' · ' + (CN_NUM[b] || b) + ' turns left';
  }],
  [/^旧账换了规矩：敌人出手 ×([\d.]+)，每回合抽屉再少 2%。学到的东西都还在。$/, 'The old books play by new rules: enemy moves ×$1, and the drawer loses another 2% each turn. What you learned stays.'],
  [/^最好 · 第 (\d+) 夜$/, 'Best: night $1'],
  [/^撑到第 (\d+) 夜$/, 'Reached night $1'],
  [/^最好 (\d+) 夜$/, 'Best: night $1'],
  [/^一局到底 · 死了就重来$/, 'One run to the end · death resets'],
  [/^还没打过$/, 'Not yet'],
  [/^第 (\d+) 夜 · 第 (\d+) 周目$/, 'Night $1 · Cycle $2'],
  [/^无尽 · 最好第 (\d+) 夜$/, 'Endless · best night $1'],
  [/^柜子 (\d+) 文$/, 'Cabinet $1 wen'],
  [/^(.)号账$/, function (m, c) { return 'Ledger ' + cnNum(c); }],
  [/^换到(.)号账$/, function (m, c) { return 'Switched to ledger ' + cnNum(c); }],
  [/^(.)号账已清空$/, function (m, c) { return 'Ledger ' + cnNum(c) + ' wiped'; }],
  [/^第 (\d+) 夜带上$/, 'Carried into night $1'],
  [/^拉 门 · 进 第 (\d+) 夜$/, 'OPEN UP · INTO NIGHT $1'],
  [/^还差 (\d+) 文$/, 'Short by $1 wen'],
  [/^(\d+) 文$/, '$1 wen']
];

const CJK = /[\u4e00-\u9fff]/;

const INLINE = [
  [/第\s*([一二三四五六七八九十]+|\d+)\s*夜/g, (m, c) => 'Night ' + (CN_NUM[c] || c)],
  [/第\s*([一二三四五六七八九十]+|\d+)\s*章/g, (m, c) => 'Chapter ' + (CN_NUM[c] || c)],
  [/第\s*([一二三四五六七八九十]+|\d+)\s*周目/g, (m, c) => 'Cycle ' + (CN_NUM[c] || c)],
  [/第\s*([一二三四五六七八九十]+|\d+)\s*手/g, (m, c) => 'Turn ' + (CN_NUM[c] || c)]
];
function inlineNums(s) {
  let out = s;
  for (let i = 0; i < INLINE.length; i++) out = out.replace(INLINE[i][0], INLINE[i][1]);
  return out;
}
function recordMiss(k) {
  if (misses[k]) return;
  for (const old of Object.keys(misses)) {
    if (k.indexOf(old) === 0) return;         /* 新串更短 → 是同一句的中间态 */
    if (old.indexOf(k) === 0) { delete misses[old]; missN--; }
  }
  misses[k] = 1;
  missN++;
}

function applyRules(s) {
  for (let i = 0; i < RULES.length; i++) {
    if (RULES[i][0].test(s)) return s.replace(RULES[i][0], RULES[i][1]);
  }
  return null;
}

function chapterLine(ch, name, left) {
  if (lang !== 'zh') {
    const nm = (DICT.chapter && DICT.chapter[name]) || name;
    return 'Chapter ' + (cnNum(ch) || ch) + ' · ' + nm + ' · ' + left + ' nights left';
  }
  const CN = ['', '一', '二', '三', '四', '五', '六', '七', '八'];
  return '第' + (CN[ch] || ch) + '章 · ' + (name || '') + ' · 还剩 ' + left + ' 夜';
}

const MON_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function dateTx(ms) {
  if (!ms) return lang !== 'zh' ? 'never' : '还没动过';
  const d = new Date(ms);
  const p2 = (n) => (n < 10 ? '0' + n : '' + n);
  if (lang !== 'zh') return MON_EN[d.getMonth()] + ' ' + d.getDate() + ' ' + p2(d.getHours()) + ':' + p2(d.getMinutes());
  return (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + p2(d.getHours()) + ':' + p2(d.getMinutes());
}

function tr(s) {
  if (lang === 'zh') return s;
  const raw = String(s == null ? '' : s);
  const k = norm(raw);
  if (!k) return raw;
  if (!CJK.test(k)) return raw;
  const dict = lang === 'en' ? DICT.en : DICTS[lang];
  if (dict && Object.prototype.hasOwnProperty.call(dict, k)) return dict[k];
  const pad = /^\s/.test(raw) ? ' ' : '';
  const hit = applyRules(k);
  if (hit !== null) return pad + hit;
  if (/\{\{/.test(k)) return raw;
  const patched = inlineNums(k);
  if (patched !== k) {
    if (CJK.test(patched)) recordMiss(k);
    return pad + patched;
  }
  recordMiss(k);
  return raw;
}

function t(s) { return tr(s); }

function getLang() { return lang; }

function setLang(l) {
  lang = LANGS.indexOf(l) >= 0 ? l : 'zh';
  writeLang(lang);
  publish();
  return lang;
}

function publish() {
  try {
    if (typeof window !== 'undefined') {
      window.__MP_TR__ = tr;
      window.__MP_LANG__ = lang;
      window.__MP_I18N_REPORT__ = report;
      window.__MP_I18N_RESET__ = resetReport;
    }
  } catch (e) {}
}

function boot() {
  lang = readLang();
  publish();
  return lang;
}

function report() {
  const arr = Object.keys(misses);
  return { lang: lang, missN: arr.length, misses: arr };
}
function resetReport() { misses = Object.create(null); missN = 0; }

module.exports = {
  KEY: KEY,
  boot: boot,
  getLang: getLang,
  setLang: setLang,
  tr: tr,
  t: t,
  dateTx: dateTx,
  chapterLine: chapterLine,
  norm: norm,
  report: report,
  resetReport: resetReport
};

});

__def("lib/knowledge", function(module, exports, require){

var PLAYABLE = [
  {
    id: 'T1', night: 1, rank: '中', main: true,
    name: '薄利多销',
    one: '卖得越多，亏得越快',
    say: '再便宜点，多卖点，就不亏了。',
    wrong: '它以为「卖得多」能补「卖得亏」。可一杯卖四文、豆子和杯子六文，卖一杯自己贴两文——卖得越多，赔得越多。',
    how: '毛利 = 售价 − 单件成本。毛利是负的，卖一件就多亏一件，跟卖多少无关。',
    real: '外卖满减、九块九包邮、清仓甩卖，都是这一条。便宜不是问题，便宜到低于成本才是。'
  },
  {
    id: 'T1b', night: 1, rank: '中', main: false, altOf: 'T1',
    name: '买二送一',
    one: '送出去那份，料钱照付',
    say: '买二送一，客人不就排队了。',
    wrong: '送的第三杯不收钱，可豆子、杯子、柴火一样要出。三杯的成本摊在两次收款上——每杯实际只收到三分之二的钱。',
    how: '三杯的总收入 ÷ 三杯的总成本。别拿两杯的钱去比三杯的本。',
    real: '奶茶店的买二送一、电商的「第三件 0 元」，本质是把这个折扣摊到了每一件上。'
  },
  {
    id: 'T1c', night: 1, rank: '中', main: false, altOf: 'T1',
    name: '免配送费',
    one: '跑腿的工钱，也是成本',
    say: '配送免费，单子就多起来了。',
    wrong: '免的是客人的钱，出的还是你的腿和你的时间。一单多跑两刻钟，一天能跑的单就少了一半。',
    how: '把跑腿的工时折成钱，加进单笔成本。一单赚不赚，看的是扣掉这趟人工之后还剩多少。',
    real: '外卖商家自掏配送费，单量涨了，每单的利润被骑手费吃掉——账面上热闹，抽屉里没钱。'
  },
  {
    id: 'T2', night: 2, rank: '小', main: true,
    name: '满减券',
    one: '送出去的那杯，豆子也是钱',
    say: '满二十减五，客人就来了。',
    wrong: '券上写「减五」，可这五文不是天上掉的，是你从抽屉里掏的。客人凑够二十，你收十五，货却出满二十的货。',
    how: '先算「券后实收」，再减「足额成本」。实收 15、成本 24，这一单是亏 9，不是赚 15。',
    real: '满 20 减 5 的券，商家出大头、平台出小头甚至不出。券做得越狠，商家扛得越多。'
  },
  {
    id: 'T2b', night: 2, rank: '小', main: false, altOf: 'T2',
    name: '第二杯半价',
    one: '半价那杯，料一点没少',
    say: '第二杯半价，客人都带朋友来。',
    wrong: '第二杯收一半的钱，可它用掉的豆子和杯子一点没少。两杯收一份半的钱，成本是两份。',
    how: '半价的是「价」，不是「本」。两杯一共收多少，减掉两杯的本，剩下的才是这一天赚的。',
    real: '奶茶店的第二杯半价、电影票的学生票，都是拿正价那单的利润去补折扣那单。'
  },
  {
    id: 'T3', night: 3, rank: '小', main: true,
    name: '大单八折',
    one: '量翻三倍，利润可能只剩一半',
    say: '量大八折，薄利多销嘛。',
    wrong: '十箱八折，看着单子大了三倍。可多出来的每箱，本钱一分没少，只是卖价少了两成——增量那部分的利润，才是你真赚的。',
    how: '只算多出来那部分：多收的钱 − 多花的本钱。原来的量本来就要卖，不参与这轮比较。',
    real: '批发价看着量大，压货的钱、仓储的钱、卖不掉的风险，常常没人算进这一单里。'
  },
  {
    id: 'T3b', night: 3, rank: '小', main: false, altOf: 'T3',
    name: '十箱起批',
    one: '多出来的那些，本钱照付',
    say: '十箱起批，我给你算八折。',
    wrong: '八折是真的，可十箱的钱要你先垫。货压在库里卖不掉的时候，那笔本钱就动不了——利润是账面的，垫出去的是现金。',
    how: '八折省下的钱，跟压货占用的现金比一比：省下的几文，够不够抵这笔钱被压住的那几十天。',
    real: '起批量、最低起订量（MOQ），本质是让下游替上游垫库存。省的是单价，垫的是现金。'
  },
  {
    id: 'T4', night: 4, rank: '中', main: true,
    name: '账期错配',
    one: '账面赚了钱，抽屉里没钱',
    say: '月底一起结，跑不了的。',
    wrong: '它把「赚到了」和「收到了」当成一回事。账面赚的钱要到月底才存在，而这半个月里要付的钱一分都不等 —— 赚的那部分补不了这个窟窿。',
    how: '把每一笔钱按「哪天进」和「哪天出」排开，看哪一天手上是负的。那天就是窟窿，跟你这一单赚多少无关。',
    real: '工程款按节点付、货款压三个月、平台按月结算，都是这一条。不是不赚钱倒闭的，是钱没在需要的那天到。'
  },
  {
    id: 'T5', night: 5, rank: '中', main: true,
    name: '垫资大单',
    one: '单子越大，先掏的钱越多',
    say: '这单大，你先垫一下。',
    wrong: '它把「单子大」当成好事。单子越大，你要先掏的钱越多；垫出去的那段时间，这笔钱既不能进货也不能还债 —— 它还在替你付利息。',
    how: '垫资的实际收益 = 毛利 −（垫出去那笔钱 × 月息 × 月数）。垫得越久、越大，减掉的越多。',
    real: '政府项目、大厂供应商、装修包工，全是先垫后付。接得住大单的不是胆子大的，是垫得起的人。'
  },
  {
    id: 'T6', night: 6, rank: '中', main: true,
    name: '借新还旧',
    one: '用下一单补上一单，窟窿只会更大',
    say: '先借来周转，下个月就还上。',
    wrong: '它以为「换个债主」等于「债务还在原地」。可每一次周转都加了利息，本金一分没少，到期日只是往后挪了挪 —— 挪一次，数就大一圈。',
    how: '借新还旧之后的新欠款 = 新借的 ×（1 + 利率 × 期数），再跟旧欠款比。差出来的那部分，就是你为「今天不死」付的钱。',
    real: '信用卡套现还信用卡、企业发新债还旧债、以贷养贷，都是这一条。它不会立刻爆，它只是让爆的时候更大。'
  },
  {
    id: 'T4b', night: 4, rank: '小', main: false, altOf: 'T4',
    name: '货到付款',
    one: '货送到了才谈钱',
    say: '货到了就给，你还怕什么。',
    wrong: '货卸在你这儿了，钱在你手上没了。料钱是你先垫的，它连价都还没谈。',
    how: '把每一笔钱按「哪天进」和「哪天出」排开，看哪一天手上是负的。那天就是窟窿。',
    real: '货到付款、到店结账、平台确认收货后才打款，都是这一条。'
  },
  {
    id: 'T4c', night: 4, rank: '小', main: false, altOf: 'T4',
    name: '月底对账',
    one: '一个月结一次，中间全靠自己扛',
    say: '月底统一对账，咱们老规矩。',
    wrong: '单据压着不等于账不存在。这一个月里你要付的钱一分不少，收的钱一分没到。',
    how: '把每一笔钱按「哪天进」和「哪天出」排开。账期不改金额，改的是你有没有钱付。',
    real: '月度对账、月结 30 天、季度结算，都是这一条。'
  },
  {
    id: 'T5b', night: 5, rank: '小', main: false, altOf: 'T5',
    name: '押金压三个月',
    one: '押金退回来之前，那不是你的钱',
    say: '押金而已，做完就退。',
    wrong: '押金不是费用，可它躺在别人手里的时候，你要用钱就得另找一笔。三个月后还你，那三个月你已经付过代价。',
    how: '垫资的实际收益 = 毛利 −（垫出去那笔钱 × 月息 × 月数）。押金也一样算。',
    real: '押金、保证金、履约金，本质都是让对方免费用你的钱一段时间。'
  },
  {
    id: 'T5c', night: 5, rank: '小', main: false, altOf: 'T5',
    name: '先做后验收',
    one: '验收不过，重做的料钱还是你的',
    say: '先做，验收过了就结。',
    wrong: '重做的料钱没人报销。第一次是你垫的，第二次还是你垫的 —— 它只出「不满意」这三个字。',
    how: '把「重做一次」的成本也算进这一单：实际收益 = 第一次毛利 − 重做的料钱与工钱。',
    real: '外包改稿、工程返工、样机打样，都是这一条。改的次数没人写进合同，钱就一直是你出。'
  },
  {
    id: 'T6b', night: 6, rank: '小', main: false, altOf: 'T6',
    name: '拆东墙',
    one: '从这家借的，还那家',
    say: '先从那家挪一点，马上就补上。',
    wrong: '挪来挪去，砖还是那几块。它没说出口的是：每挪一次，中间那个人就要抽一道手，而抽的那道手，最后还是从你身上出。',
    how: '把两笔债并回一个数看：旧债 + 新债 + 中间费用。挪完之后总数只增不减。',
    real: '多头借贷、互相拆借、平台间倒账，都是这一条。'
  },
  {
    id: 'T6c', night: 6, rank: '小', main: false, altOf: 'T6',
    name: '分期展期',
    one: '还不上就展期，手续费另算',
    say: '这个月紧，展一期，手续我帮你免一半。',
    wrong: '展期不是免掉，是把今天挪到明天，还多收一笔手续费。每展一次，要还的那天更远，数更大。',
    how: '展期后的欠款 = 原欠款 + 手续费 + 多出来的利息。跟原欠款比一比，差的就是「宽限」的价钱。',
    real: '贷款展期、账单分期、最低还款，都是这一条。'
  },
  {
    id: 'T7', night: 7, rank: '大', main: true,
    name: '以满意为准',
    one: '写「满意」等于没写',
    say: '验收嘛，我们满意就行。',
    wrong: '「满意」不是标准，是一种态度。他没说不满意之前，你的活儿永远没交完 —— 而他说不说，你决定不了。',
    how: '验收标准要能被第三个人核对：几号交、交几项、每项什么数、谁签字。做不到这四样，等于让对方事后定标准。',
    real: '广告、设计、装修最常踩的一条：「改到甲方满意为止」。写这句话的东西，工期是没有底的。'
  },
  {
    id: 'T7b', night: 7, rank: '中', main: false, altOf: 'T7',
    name: '你觉得行就行',
    one: '「还行」是个人人都能解释的词',
    say: '做到你觉得行就行，我很好说话。',
    wrong: '听着像放权，其实把标准从纸上挪到了他嘴上。他哪天觉得不行，你没法说他错 —— 标准本来就没写下来。',
    how: '要问的不是「你觉得怎样算行」，是「你觉得行的那一刻，我会看到什么东西」。答不出具体东西的，就不是标准。',
    real: '「你看着办」「差不多就行」，最后都变成返工。凡是能被解释成两种意思的话，都不能当验收条件。'
  },
  {
    id: 'T7c', night: 7, rank: '中', main: false, altOf: 'T7',
    name: '按行规来',
    one: '行规是谁写的，写在哪一页',
    say: '这行的规矩你还不懂？按行规来就行。',
    wrong: '行规真的有，但每一家念的都不一样。不写清是哪一条，等于把验收权交给他一个人。',
    how: '把他口中的那条行规抄下来，写成你的验收条款，让他签字。他要是说「不用这么麻烦」，那这条行规就不存在。',
    real: '装修、设计、软件外包都爱说「按行业惯例」。惯例是习惯，不是合同。'
  },
  {
    id: 'T8', night: 8, rank: '中', main: true,
    name: '再改一点点',
    one: '每次只改一点，改到最后不赚钱',
    say: '就改一点点，很快的。',
    wrong: '「一点」是按他的眼力算的，不是按你的工时算的。一件不难的小事做十遍就是十件；十件都不要钱，合起来就是一个人的工资。',
    how: '算的是「多出来的版数 × 一版的人工」，不是「这一版收不收钱」。纸上要写「改几版以内」和「超出怎么算」。',
    real: '设计、文案、装修都是这一条的重灾区。真正拖垮项目的不是一次大改，是二十次小改。'
  },
  {
    id: 'T8b', night: 8, rank: '中', main: false, altOf: 'T8',
    name: '顺手加一个',
    one: '「顺手」的那一下，也是工钱',
    say: '顺手帮我加一个嘛，又不难。',
    wrong: '「不难」和「不要钱」是两件事。顺手加的那一下，是有人真的多做了一遍。',
    how: '每加一项就记一笔工作量，月底看总数。真正吃掉利润的往往不是大单，是那些「顺便」。',
    real: '客户说「顺便帮我改个标志」，员工加班两小时。这种事不会出现在任何账上，但它出现在工资里。'
  },
  {
    id: 'T8c', night: 8, rank: '中', main: false, altOf: 'T8',
    name: '再出一版',
    one: '第三版比第一版，多出来的都是白干',
    say: '再出一版，这版肯定就是最后一版。',
    wrong: '「最后一版」说了三遍，它就只是个语气词。改稿本身不是问题，没写「几版以内」才是问题。',
    how: '数版数。第一版在纸上包了，第五版是多出来的。多出来的每一版都要有一个价钱，或者一个理由。',
    real: '「最后一版」是这行最贵的四个字。它不需要兑现，只需要让你再做一天。'
  },
  {
    id: 'T9', night: 9, rank: '中', main: true,
    name: '口头承诺',
    one: '没写在纸上的，等于没说',
    say: '放心，我说了算。',
    wrong: '电话里说的话，事后他可以不承认 —— 不是坏，是忘了。人记不住自己答应过什么，尤其是答应的是麻烦事。',
    how: '留一条能翻出来的记录：谁、什么时候、答应了什么。不用很正式，一条消息也行，但必须是能截图的那种。',
    real: '口头约定在法律上多数时候算数，可你证明不了它。留证的用处不是打官司，是让对方想起自己说过。'
  },
  {
    id: 'T9b', night: 9, rank: '中', main: false, altOf: 'T9',
    name: '我打个电话就行',
    one: '电话里答应的，事后可以没打过',
    say: '这事我打个电话就定了，你不用跑一趟。',
    wrong: '他打算把一件要紧事放在一个留不下痕迹的地方。电话可以打，但打完得有人把它变成一段能翻出来的字。',
    how: '他说完就发一条消息过去：「刚才电话里说的，是不是这样。」他回一个字，这条就成立了。',
    real: '「我回去跟领导说一下」和「我打个电话就定了」是同一句。区别只在于说完之后有没有人写下来。'
  },
  {
    id: 'T9c', night: 9, rank: '中', main: false, altOf: 'T9',
    name: '都是老交情',
    one: '交情越老，越不好意思去要那张纸',
    say: '咱们这么多年的交情，还用写？',
    wrong: '正因为是老交情，才更要写。写下来是为了让交情不用替一笔钱作保。',
    how: '把「写下来」和「不信我」分开。你要的不是他不爽，是一年后两个人不用翻旧账。',
    real: '熟人之间的生意坏账率往往比陌生人高 —— 不是因为人坏，是因为不好意思开口要。'
  },

  {
    id: 'T10', night: 10, rank: '大', main: true,
    name: '没有退路',
    one: '你能不能走开，决定你能卖多少钱',
    say: '你不接，有的是人接。',
    wrong: '它敢把价砍到六成，不是因为它的成本低，是因为它知道你走不开。你手上没有第二个买家，那这个价就是唯一的价。',
    how: '先问一句：这笔生意不做，我下个月还活不活得下去？活不下去，你就没有价；活得下去，你手上那张「不做」就是一张牌。',
    real: '供应商被单一客户绑死、打工人被单一 offer 绑死，是同一个结构 —— 议价能力不在嘴硬，在你有没有第二条路。'
  },
  {
    id: 'T10b', night: 10, rank: '中', main: false, altOf: 'T10',
    name: '别家都排着队',
    one: '他说「有的是人接」，你得先问「人在哪」',
    say: '我这门口天天有人等着，你排第几位？',
    wrong: '门口那两个人是它自己的伙计。它们的活儿不是接货，是让你看见有人排队 —— 看见之后，你自己就把价压下去了。',
    how: '「有人排队」是一个可以被造出来的场面。核法只有一个：问那几个人的名字，以及它们上一批货卖给谁。',
    real: '招标会上陪标的公司、招聘时排队面试的候选人、楼盘开盘时的人潮，都是同一个手法：让你以为你在竞争。'
  },
  {
    id: 'T10c', night: 10, rank: '中', main: false, altOf: 'T10',
    name: '全城只有我收',
    one: '垄断不是他厉害，是别家你不知道在哪',
    wrong: '它没撒谎：这条街的收货牌确实都写着它。可这条街只有半里长，过桥还有一条街。它赌的就是你不肯过桥。',
    say: '这条街上除了我，没人收你的货。',
    how: '把「这条街上」换成「这个城里」再问一遍。半径扩大一圈，垄断常常就没了 —— 你的路是走出来的，不是它给的。',
    real: '「本地只有我们做这个」是销售最常挂在嘴上的话。它不是假话，它是把范围切小了才成立的真话。'
  },
  {
    id: 'T11', night: 11, rank: '中', main: false,
    name: '假 BATNA',
    one: '他说「别人给八折」，你得先问「哪家」',
    say: '隔壁给八折，你给我多少？',
    wrong: '「隔壁给八折」这句话里没有一个字是能核的：哪家、多少量、什么时候给钱。可它一说完，八折就变成了桌上那个「市价」。',
    how: '一个报价要能核，必须带三个数：哪一家、多少量、什么账期。缺一个就是空的。问这三句不会得罪人 —— 真有那个价的人，答得比谁都快。',
    real: '谈薪时的「别人给我更高」、采购时的「隔壁供应商更便宜」，同一个套路。真报价经得起追问，假报价只会绕开。'
  },
  {
    id: 'T11b', night: 11, rank: '小', main: false, altOf: 'T11',
    name: '我朋友说',
    one: '「我朋友」是最便宜的一个价',
    say: '我朋友说他那边给七折，你这儿呢？',
    wrong: '「我朋友」不用出钱、不用签、不用交货，说什么都行。它的作用只有一个：让你觉得市场价是它说的那个数。',
    how: '听到「我朋友」「有人说」「听说」，就把这句话当成零信息处理。要么它给出能核的三件事，要么它没说过。',
    real: '二手交易、装修报价、二手车收购，「我朋友那边」出价永远比你低一截 —— 因为那个朋友不需要真的存在。'
  },
  {
    id: 'T11c', night: 11, rank: '小', main: false, altOf: 'T11',
    name: '行情就是这样',
    one: '「行情」是一句谁都不用负责的话',
    say: '你打听打听，行情就是这样。',
    wrong: '行情是真的，可行情是一堆人的成交价，不是一个数。它拿「行情」这三个字，替掉了你本来要问的那三个数。',
    how: '把「行情」拆回成具体的：谁的成交、多少量、什么时候。拆不开的行情，就是它自己的报价换了个说法。',
    real: '房产中介的「小区均价」、二手车商的「市场收车价」，都是拿一个宽泛的数替掉具体一笔的价。'
  },
  {
    id: 'T12', night: 12, rank: '中', main: false,
    name: '蚕食式让步',
    one: '一次让一点，五次就让到底了',
    say: '就这一次，下不为例。',
    wrong: '一次让一点，每一笔单看都不疼 —— 这就是它为什么要分五次。三笔小让加起来，抵得上三十壶的毛利，而你一次也没觉得「我让了价」。',
    how: '每让一步，都要换一样东西回来：让账期就换量、让量就换价、让价就换预付。换不回来的那一步，不叫让，叫送。',
    real: '装修加项、外包改需求、房租一年一涨，全走这条路。疼的不是总额，是每一次都小到不值得吵。'
  },
  {
    id: 'T12b', night: 12, rank: '小', main: false, altOf: 'T12',
    name: '抹个零头',
    one: '零头是小的，次数不是',
    say: '零头抹了，我一次性付清。',
    wrong: '抹零头单看永远划算 —— 几十文而已。可它每来一次都抹一下，一年来十二次；而且抹完之后，那份账单上的价钱就成了新的「老价钱」。',
    how: '抹零可以，但要换「一次性付清」写进那一行。换不到就别抹 —— 这一次抹的是零头，下一次抹的就是正经价。',
    real: '批发市场的「抹个零」，做久了就变成行业惯例，最后变成「本来就不该收那么多」。'
  },
  {
    id: 'T12c', night: 12, rank: '小', main: false, altOf: 'T12',
    name: '顺便多送两壶',
    one: '送出去的是货，收不回来的是先例',
    say: '这两壶就算添头，下批一块儿算。',
    wrong: '两壶的料钱是几文，可它要的不是那两壶。它要的是「添头」这个词从今天起立在桌上 —— 以后每一批，桌上都多两壶没有价钱。',
    how: '添头可以给，但要写清「这一批」三个字，而且要在涨价那一栏里留一笔。免费的东西一旦变成惯例，就是成本。',
    real: '外卖的免费餐具、理发店的免费洗头、供应商的免费样品 —— 送着送着，就成了报价里默认扣掉的一块。'
  },

    {
      id: 'T13', night: 13, rank: '大', main: true,
      name: '对赌回购',
      one: '签的时候叫估值，赔的时候叫个人欠条',
      say: '签个业绩承诺，走个形式。',
      wrong: '「走个形式」四个字最贵。回购条款写在那张纸里：业绩没达标，你要按约定把股份加倍给出去，或者按约定的价把出钱那人的股份买回来。签的时候那是一个亿的故事，赔的时候那是你按过手印的个人欠条——公司的事，变成了你一个人的债。',
      how: '签字之前，先把「没达标会怎样」那一行读出来，再问一句：最坏的情况下，赔的是公司的钱，还是我自己的钱？答不上来就别签。',
      real: '创业者签的对赌协议、打工人拿期权折价换底薪，本质都是拿未来的不确定换今天的确定——区别在于，签的人有没有算过自己赔得起的那条底线。'
    },
    {
      id: 'T13b', night: 13, rank: '中', main: false, altOf: 'T13',
      name: '翻到最后一页',
      one: '他让你签在末行，没让你读那一行上面写了什么',
      say: '合同厚，你翻到末页签字就行。',
      wrong: '回购条款几乎从不写在末页——它藏在中间某几页，而那几页正好是对方用手压着的。等你签完，整份合同都作数，包括你没读过的部分。「我只签了最后一页」不是抗辩理由。',
      how: '不读条款就签字，等于把笔借给别人。至少把「违约责任」和「回购」两节翻出来，逐字读一遍再落笔。',
      real: '长合同里的默认勾选、App 更新时那句「我已阅读并同意」，都是同一个手法：把要命的那一行，放在你懒得看的地方。'
    },
    {
      id: 'T13c', night: 13, rank: '中', main: false, altOf: 'T13',
      name: '回头补日期',
      one: '先签字，后补内容——补的那一条才是真的',
      say: '日期先空着，回头我填。',
      wrong: '空白日期是对赌里最常见的一种埋伏：先让你签，回头再填内容。填进去的往往就是回购条款和业绩承诺。你按手印的时候纸上什么都没有，可手印认的是那张纸，不是你当时看到的那几行字。',
      how: '任何空白栏——日期、金额、比例——落笔前都要填满。填不满就不要签；实在要签，每一处空白都划掉，旁边写「无」。',
      real: '空白合同、留白的借条、先签字后补的协议，坑都不在签字那一刻，在你没看见的那一分钟。'
    },
    {
      id: 'T14', night: 14, rank: '中', main: false,
      name: '估值幻觉',
      one: '估值一个亿，你手上那股可能一文不值',
      say: '我们估值一个亿。',
      wrong: '估值不是钱，是别人愿意为一个故事出的价。它一亿变两亿，只是那个故事被讲了两遍。你让出去的一成股份，纸面从一千万涨到两千万，可这两千万既不能发工钱也不能交房租——除非有人真拿两千万现金来买你那一成。',
      how: '把估值换算回两个数：这家公司一年真进账多少现金、真剩下多少净资产。故事可以翻倍，这两个数不会跟着翻。',
      real: '泡沫时期的「独角兽」估值、房产中介口中的「这套能挂到多少」，都是估值的幻觉：挂价不等于成交价，更不等于你口袋里的钱。'
    },
    {
      id: 'T14b', night: 14, rank: '小', main: false, altOf: 'T14',
      name: '隔壁也这个值',
      one: '一个数是它说的，可它说这是同行给的',
      say: '隔壁那家，一样的铺子，也报这个数。',
      wrong: '估值幻觉最爱借「同行」的嘴。同行那个数也是估出来的，不是成交出来的；两个估出来的数互相印证，就变成了谁都不再去核的「市价」。可它们加起来也不代表一分现金。',
      how: '听到「同行都这个价」，就追问一家具体的、他们真卖成的：哪家、多少钱、什么时候结。问不出成交，那个「市价」就是编的。',
      real: '房产的「小区均价」、招聘的「市场行情」、二手车商的「收车价」，都是拿一群人的估算互相垫高，垫到最后没人记得有没有人真按这个价成交过。'
    },
    {
      id: 'T14c', night: 14, rank: '小', main: false, altOf: 'T14',
      name: '又往上抬一格',
      one: '它每回来，那个数就自己长一格',
      say: '上个月一个亿，这个月两个亿，很合理。',
      wrong: '这是估值幻觉的「重复即真理」：它不解释为什么值两个亿，只强调「上个月还……这个月就……」。每重复一次，那个数在你心里就坐实一分，最后你开始拿它当真钱去借钱、去铺摊子。可从头到尾，它只是别人嘴里的一个预期。',
      how: '每次那个数往上抬，就问同一句：「这次真多卖了多少钱？」答不出，抬的就不是业绩，是预期——预期会掉下来。',
      real: '股市里「这次不一样」的叙事、融资新闻里一轮比一轮高的估值，靠的都是重复。数被念得越多，越像真的，可它终究不是现金。'
    },
    {
      id: 'T15', night: 15, rank: '小', main: false,
      name: '股权当工资',
      one: '期权不能交房租',
      say: '先拿期权，公司起来就发了。',
      wrong: '股权当工资，是用一个「以后可能值钱」的承诺，抵掉一笔「今天必须付」的现金。工钱是工钱，股权是赌注——把两样混在一栏里，账上看着发过了，可你抽屉里一分没多。药铺、房东、米缸，没有一个收期权。',
      how: '发工资就发现钱。真要给股份，另立一页写清楚，和工钱簿分开记：这一栏是欠的现金，那一栏是赌的未来。',
      real: '创业公司拿期权抵薪资、把「上市后就发了」当奖金画饼，都是同一件事：把今天的工资，换成一张不知哪天能兑现的纸。'
    },
    {
      id: 'T15b', night: 15, rank: '小', main: false, altOf: 'T15',
      name: '先记在工钱簿上',
      one: '纸不叫纸，记进「已发」那一栏就成了发过了',
      say: '先记上，钱回头补。',
      wrong: '股权当工资最隐蔽的一步，是把那张纸记进「已发」栏。账上它确实发了——发的是期权不是现钱。工资和股份混进同一栏，你的现金流缺口就被一行工整的字盖住了。账面干净，抽屉空空。',
      how: '每月对一次工钱簿和银行流水：簿上写了「已发」，抽屉里就得有对应的钱。对不上，那一行就是纸。',
      real: '公司账上「应付职工薪酬」永远挂着、「已发」栏却全是股权对账单——很多创业公司的现金流危机，都是从这一栏开始被自己人忽略的。'
    },
    {
      id: 'T15c', night: 15, rank: '小', main: false, altOf: 'T15',
      name: '一起入伙吧',
      one: '不发工钱了，改发「以后是一家人」',
      say: '别叫工钱了，算你入伙。',
      wrong: '这是股权当工资最软的一层皮：它不欠你钱了，它说你是合伙人。债主变成「一家人」，工钱变成股份——可房租、药钱、米缸都不认「一家人」。期权在兑现之前，就是一张画着饼的纸。',
      how: '当有人说「别算工资了，算你一份」，先问两句：这份股份什么时候能换成钱？换不成之前，我这个月的饭钱谁出？',
      real: '「我们是一起创业的，谈钱伤感情」——这句话常常是发不出工资时最好用的一块遮羞布。感情不能付房租，股份也不能。'
    }
  ,

    {
      id: 'T16', night: 16, rank: '大', main: true,
      name: '一刀切裁员',
      one: '省下一个人的工钱，可能丢掉三个客户的单',
      say: '一刀砍掉，成本马上降。',
      wrong: '名单上的人，有几个手里攥着客户。客户认的是人，不是铺子。人一走，单子跟着走——你省的是工钱，丢的是进项。',
      how: '砍人之前，先拿客户册子对一遍名单：谁在对客户、客户认谁。对不上的那几笔，先留人再谈省钱。',
      real: '工资是每个月都要出的钱，不管有没有活——这叫固定成本；客户的单子是干一单才有一单的钱。砍掉一层固定成本，看着省了，可你砍掉的正是把单子换成钱的人。'
    },
    {
      id: 'T16b', night: 16, rank: '中', main: false, altOf: 'T16',
      name: '先砍没活儿的那个',
      one: '表上没出货的那几个，看着最该砍',
      say: '先砍手上没活的，不影响出货。',
      wrong: '表上没出货，不代表人没干活——客户点名要他们接别的单，账记在别人名下。你砍掉的是账上的空格，带走的是账外的客户。',
      how: '名单要跟客户册子对着看。一个人「没出货」，先问一句：他的活去哪了。',
      real: '公司里最容易被裁的，是看起来「不饱和」的人。可他们的不饱和，常常是因为活被算到了别人头上。'
    },
    {
      id: 'T16c', night: 16, rank: '中', main: false, altOf: 'T16',
      name: '砍最贵的那个',
      one: '工钱最高的那个，看着最划算砍',
      say: '那个拿三串的，砍掉最省。',
      wrong: '他一个人拿三串，是因为三条客户的线都压在他身上。三串不是他贵，是那三条线值三串。',
      how: '把一个人的工钱，换成他带回来的单子数。算不过来之前，别动他。',
      real: '高薪的人常被当成「成本大户」。先看他带进来多少，再决定他贵不贵。'
    },
    {
      id: 'T17', night: 17, rank: '中', main: false,
      name: '砍培训',
      one: '省下的培训费，会变成返工和离职',
      say: '培训先停一停，能省不少。',
      wrong: '培训省的是一笔固定的钱；返工赔的是每一单都多一次的钱。停一个月，省六串，多四次返工赔八串——净赔两串。',
      how: '算这笔账要分两层：省下那一笔是一次性的，多出来的返工是跟着单子走的。多干一单多赔一份，那才是真成本。',
      real: '培训不是白花钱，是在养人效。把培训当成能砍的开销，省下的小钱会以返工的形式，一单一单地还回来。'
    },
    {
      id: 'T17b', night: 17, rank: '小', main: false, altOf: 'T17',
      name: '以老带新',
      one: '「带着干」不要钱，可它占着老手的活',
      say: '让老手带着干，不用专门培训。',
      wrong: '老手本来就忙，带人就得停自己的活。那笔账没写在培训那一栏，可每天都有一份产出替它付钱。',
      how: '「以老带新」不是免费。把老手少干的那部分记下来，再跟正经培训比一次。',
      real: '很多公司用「师徒制」替掉培训预算。师傅的时间不进账，可它是真的成本。'
    },
    {
      id: 'T17c', night: 17, rank: '小', main: false, altOf: 'T17',
      name: '等淡季再说',
      one: '「等忙完再说」，就是永远不说',
      say: '现在忙，等淡季再培训。',
      wrong: '旺季等淡季，淡季等开春，开春又是新旺季。教人的事永远排在下一页，返工就永远在眼前这一页。',
      how: '给培训一个具体日子，写进这一页。没有日子的「以后再说」，等于不说。',
      real: '培训、体检、对账，都容易被「等这阵忙完」推掉。推掉的不是事，是以后少返工的那次机会。'
    },
    {
      id: 'T18', night: 18, rank: '中', main: false,
      name: '固定改提成',
      one: '把死工钱改成按单算，人心就跟着单子走了',
      say: '底薪改提成，多干多得。',
      wrong: '原来一份工钱三串，改成一单一串，这个人做了两单，拿两串。你省了一串；可他转头去了薛渡，把客户册子也带走了。',
      how: '一份保底的工钱买的是「人在」，按单算的钱买的是「多干」。两个都要。只留后一个，人就会挑单子干，没单子就走。',
      real: '只给提成不给底薪，是把激励当成了全部。留住人的从来不是那句「多干多得」，是没单子的那个月，抽屉里还有他那份钱。'
    },
    {
      id: 'T18b', night: 18, rank: '小', main: false, altOf: 'T18',
      name: '做好了再补',
      one: '「另议」那一格，永远是空的',
      say: '先按单算，做好了月底再补你。',
      wrong: '那张纸上留了一格空的，写着「另议」。它用这一格换你先把死工钱签出去——下个月翻开，那格还是空的。',
      how: '任何写在「以后再说」里的补给，都当它不存在。白纸黑字没有的数，不算数。',
      real: '「先按新办法试，好了再调回来」是最常见的换薪话术。试半年，调回来的那一天从来没到过。'
    },
    {
      id: 'T18c', night: 18, rank: '小', main: false, altOf: 'T18',
      name: '街上都这么干',
      one: '整条街都改了，不等于这个坑变浅了',
      say: '这条街现在都按单算，就你还发死工钱。',
      wrong: '整条街都改了是真的。可大家一起掉进去的坑，不会因为有二十个人就变浅——别人也在走，不是你该走的理由。',
      how: '听到「大家都这样」，先问一句：那些人里，有几个还在原来那家。',
      real: '行业惯例不是安全证明。整个行业都按单算的时候，不是这个法子对了，是没人算过走掉那些人。'
    }
  ,

    {
      id: 'T19', night: 19, rank: '大', main: true,
      name: '两本账',
      one: '一本给查的，一本真的——查的，偏偏是给的那本',
      say: '这点钱，走小账就行。',
      wrong: '做两本账，赚的钱一分没少，可「少报」这件事已经落下了。给查的那本上少写的四十串，不是你没赚，是你没说——查出来，得补税，还得挨罚。',
      how: '问自己一句：这本账，敢不敢两手空空让人从头翻到尾？不敢，说明它只是给人看的那本。真要想少交点，只能在花法上省，不能在记法上藏。',
      real: '两套账是不少小生意的「老办法」，也是查账时最容易被一眼看穿的：真账有抹零、有赊欠、有对不上的角，假账太干净。而且举证责任在你——你得说清哪本是真的，说不清，就按查到的算。'
    },
    {
      id: 'T19b', night: 19, rank: '中', main: false, altOf: 'T19',
      name: '给你看的那本',
      one: '账越工整，越像专门写给别人看的',
      say: '这本您放心，一笔不差。',
      wrong: '真账不会那么好看——做买卖总有抹零、赊账、对不上的角。它把角都磨平了，磨平的那本，是给人看的；真那本，藏在身后。',
      how: '拿到一本「太干净」的账，别先夸工整，先找那几个本该对不上的地方：有没有零头、有没有晚付几天、有没有一笔说不清的赊欠。找不到，就说明有人替你抹过了。',
      real: '越是精心做出来的账，越经不起细问。查账的人看一个「太整齐」的栏，往往比看一个乱栏更起疑。'
    },
    {
      id: 'T19c', night: 19, rank: '中', main: false, altOf: 'T19',
      name: '真账在里屋',
      one: '有两本账的人，总有一本不敢往外拿',
      say: '外头这本您随便翻，里头那本才是流水。',
      wrong: '桌上那本给它看，柜里那本才是真的。两本一旦被翻出来，就不是「记错」那么轻——是明明记了，却装没记，性质完全不一样。',
      how: '别只翻递到你面前那本。留意它身体挡住的地方、它不肯离开的那只抽屉。一本账如果「不能看」，它本身就成了最大的破绽。',
      real: '「内外账」被查实，补税和罚款是轻的，重的会留下案底——因为这不是疏忽，是故意。'
    },
    {
      id: 'T20', night: 20, rank: '大', main: true,
      name: '买票冲账',
      one: '一张纸填上本钱，也把三条线拧成死结',
      say: '找点票冲一下，大家都这样。',
      wrong: '买一百串的纸，人家说能省十三串。可纸是别家的，钱是真的，合同是你家的——合同、票据、钱三条线对不到一处。查实了，十三串吐回去，再加滞纳金，账上还落下案底。',
      how: '一条铁律：合同、票据、钱，得是同一笔生意。三样里但凡一样是「借来的」，这笔账就带着一根线，查起来顺着线就摸到你。',
      real: '买发票冲成本、虚开发票，看着是「省税」，本质是把该交的税往后挪，还附赠一笔滞纳金和一份案底——省的是小钱，押上的是信用。'
    },
    {
      id: 'T20b', night: 20, rank: '中', main: false, altOf: 'T20',
      name: '三样都齐了',
      one: '合同、票据、钱三样全对上，反而最不对',
      say: '您看，合同、票据、钱，三样一笔不差。',
      wrong: '真的生意，钱总比合同晚几天，票据总比钱早一步。三样同一天、同一个数，是有人照着一份样子填出来的——填得太齐，反而露馅。',
      how: '看到「一笔不差」别急着放心，去看日期：钱的进出、合同的落款、票据开具的日子，真生意里本就错开几天。全挤在同一天，是做出来的。',
      real: '查账时对「三流一致」（合同流、票流、资金流）看得最紧，正因为做假的人最容易在这三样上露马脚。'
    },
    {
      id: 'T20c', night: 20, rank: '中', main: false, altOf: 'T20',
      name: '借一张纸',
      one: '别人家的票据，填你家的本钱',
      say: '就借这张纸冲一下，下月还你。',
      wrong: '票据是真的，可它是别家的。拿别家的票填你家的本钱，账上就多了一条不属于你的线。查起来，顺着这条线，一步就摸到你。',
      how: '凡是要「借」一样东西来把账做平，先停一下：账真的话，本钱本就在那儿，不需要借。要借，就说明那本账本来就不真。',
      real: '「借票」「过桥票」是虚开里最常见的花样，出票方和受票方往往并不真的做过那笔买卖，一查一个准。'
    },
    {
      id: 'T21', night: 21, rank: '大', main: true,
      name: '按最低交',
      one: '省下的是账上的数，欠下的是往后的钱',
      say: '都按最低的交，谁不是这样。',
      wrong: '工钱五串，按最低三串记，每人每月省两串，十个人半年省一百二十串。可查实了按五串补缴——一百二十串全吐回去，一分没省，还得加滞纳金。',
      how: '省钱看的是年底抽屉里剩多少，不是账上少写几笔。「按最低」省下的，是欠着的；欠着的，早晚连本带滞纳金一起还。',
      real: '社保按最低基数缴，是很多公司默认的「节流」，也是劳动纠纷里最常见的一笔旧账——省的是现在的现金，欠的是以后的补缴和滞纳金。'
    },
    {
      id: 'T21b', night: 21, rank: '小', main: false, altOf: 'T21',
      name: '大家都这么写',
      one: '十行一样的数，比十行不同的数更扎眼',
      say: '这条街都按最低的写，我们又不是头一个。',
      wrong: '真发出去的工钱有零有整。十个人写成一个数，不是省出来的，是按同一条线压出来的——按最低记，省下的是账上的数，欠下的是往后的钱。',
      how: '「别人都这样」从来不是理由：查起来是一个一个查的，轮到你，没人替你分摊。真想知道自己在不在理，看的是实数，不是别人怎么写。',
      real: '工资表上整齐划一的最低基数，是稽查系统里最容易筛出来的异常——太规整，反倒成了一排醒目的记号。'
    },
    {
      id: 'T21c', night: 21, rank: '小', main: false, altOf: 'T21',
      name: '签个字而已',
      one: '替人签一次，名字就再也拿不回来',
      say: '就替她签一笔，她回头补上。',
      wrong: '签下去那一刻，这笔账就从别人身上挪到了签字人身上。名字一落纸，谁欠的都不重要了——旧账名册，只认签名。',
      how: '签字之前先问一句：这笔钱真是我的吗？替人担保、替人签字，担的不是情分，是白纸黑字的责任——名字落上去容易，划下来要用一辈子。',
      real: '担保签字的举证责任很现实：债权人认的是签名，不是「真正欠钱的人」。替人背锅、征信受损，往往就始于当初那一句「签个字而已」。'
    }
  ,

    {
      id: 'T22', night: 22, rank: '大', main: true,
      name: '利润不等于现金',
      one: '一张表能骗人，三张表对不上就骗不了了',
      say: '看利润表，我们今年赚的。',
      wrong: '利润表上赚一百串，可能一分钱没进抽屉——因为赚的是「先记账、后收钱」的应收。账上的数和兜里的钱，从来不是一回事。',
      how: '把三张表摆一起对：利润表说赚了多少，资产负债表说钱和欠在哪儿，现金流量表说钱有没有真的动。赚的钱没出现在现金流那一页，就是白条。',
      real: '公司账面盈利却破产，是常事——利润是算出来的，现金是收进来的。看一家公司，先看它的现金流量表。'
    },
    {
      id: 'T22b', night: 22, rank: '中', main: false, altOf: 'T22',
      name: '只看那个总数',
      one: '一个总数，比十笔明细更好看，也更会骗人',
      say: '光看这个数就够了。',
      wrong: '总数漂亮，是因为它把还没到账的那部分也加了进去。压在下面的明细一翻开，你就分不出哪些是钱、哪些是白条。',
      how: '看到一个漂亮的总数，先问一句：这个数是收进来的，还是记上去的？让它把明细翻出来，一笔一笔对。',
      real: '财报的「营业收入」是个总数，转成「经营活动现金流」才看得见真金白银。两者差得越远，越要小心。'
    },
    {
      id: 'T22c', night: 22, rank: '中', main: false, altOf: 'T22',
      name: '去年的好账',
      one: '去年的好账，填不了今年的抽屉',
      say: '你看去年，我们赚得更多。',
      wrong: '旧账上的数再漂亮，也是去年的。抽屉是今年的——拿去年的账撑今天的门面，跟拿旧地图找新路一样。',
      how: '看账先看日期。同一个人拿不同年份的账给你看，你要的是最新那一本，而且要连着看三年，看趋势不看单点。',
      real: '推销材料最爱放「历史最好业绩」。历史业绩不代表未来，更不代表这家公司现在还有钱。'
    },
    {
      id: 'T23', night: 23, rank: '大', main: false,
      name: '商誉暴雷',
      one: '买贵了的那部分，迟早要认亏',
      say: '溢价买下来，以后都是资产。',
      wrong: '花两百串买只值八十串的，多付的一百二十串挂成「商誉」。它不产生一分现金，只是账上的一个名目——名目填不满抽屉。',
      how: '买一家公司，先算它自己能生多少钱，再算你付的价。付的比它值的高，多出来的那截就是商誉。商誉不生钱，早晚要减值，减的就是当初多付的那一笔。',
      real: 'A 股商誉减值潮就是这么来的：高溢价并购时账上风光，几年后一次性减值，业绩变脸。'
    },
    {
      id: 'T23b', night: 23, rank: '中', main: false, altOf: 'T23',
      name: '买个名头',
      one: '招牌是买来的，钱是付出去的',
      say: '这块牌子，千金难换。',
      wrong: '花大价钱买一块招牌，说「以后值钱」。牌子亮不亮，跟它能不能生出现钱，是两回事——招牌不能当饭吃。',
      how: '为「名头」付钱之前，先算它每年能带来多少真金白银。算不出来，那笔钱就是花出去了，不是生钱的买卖。',
      real: '品牌溢价、天价收购「老字号」，常常买的是故事。故事能不能变现，要看后续现金流，不看招牌多亮。'
    },
    {
      id: 'T23c', night: 23, rank: '中', main: false, altOf: 'T23',
      name: '先占个坑',
      one: '占住位置，不等于收到钱',
      say: '这块地，以后整条街都得从这儿过。',
      wrong: '多付的钱买的是「以后」，可「以后」还没来。占住位置不等于收到钱——得真有人从这儿过、真掏了钱，那笔钱才算回来。',
      how: '为「卡位」付溢价时，问一句：这个位子今年能生多少钱？如果答案是「以后」，那你现在付的，就是一笔没有期限的预付。',
      real: '圈地、抢跑道的并购，赌的都是未来。未来没来之前，多付的溢价一直是账上的风险。'
    },
    {
      id: 'T24', night: 24, rank: '中', main: false,
      name: '关联交易',
      one: '左手卖给右手，看着赚钱，其实一分没进',
      say: '自己人之间的单子，放心。',
      wrong: '甲号铺卖给乙号铺一百串，两家东家是同一个人。钱从左兜进右兜，全城的钱一串没多——账上却多了一笔收入。',
      how: '看一笔收入，先问：买方是谁，跟卖方什么关系。如果买家是「自己人」，这笔钱就没真正进门。只有外部的人愿意付的钱，才算收入。',
      real: '上市公司用关联交易虚增收入是常见造假手法——表面上营收增长，其实是自己跟自己做生意。'
    },
    {
      id: 'T24b', night: 24, rank: '小', main: false, altOf: 'T24',
      name: '内部消化',
      one: '货没出这条街，钱没进这个门',
      say: '这批货，我们内部消化了。',
      wrong: '把货从这间铺子搬到隔壁，账上记一笔「卖出」。货没出街，钱没进门，搬十次也只是同一批货挪了十回。',
      how: '看到「内部消化」「兄弟公司采购」，先问货最后卖给谁。如果绕一圈还是自己人，这笔收入就是空的。',
      real: '集团内部互相采购，做大了营收数字，却没创造真实利润。合并报表时这些交易要抵掉。'
    },
    {
      id: 'T24c', night: 24, rank: '小', main: false, altOf: 'T24',
      name: '左右手抬价',
      one: '两个自己人喊的价，喊不出真的收入',
      say: '你看，又有人出更高的价了。',
      wrong: '甲喊一个价，乙立刻跟一个更高的，来回几轮价就翻了番。可两个价都是自己人喊的，没有一个外面的钱进来——喊上去的是数字，不是收入。',
      how: '看到价格一轮轮往上走，先看买家是不是同一伙人。真正的涨价，得有外部买家真金白银地接。',
      real: '拍卖场上的「托」、直播间里的「托单」，都是自己人抬价，制造热销假象。'
    },
    {
      id: 'T25', night: 25, rank: '大', main: true,
      name: '认缴 ≠ 实缴',
      one: '他答应的钱，还没进你的抽屉',
      say: '我先认三成，钱分三期到。',
      wrong: '入股书写三百串，抽屉里到了一百串。按三百串给他算三成股，等于用一百串的钱买走三成的铺子——剩下那两百串，只是一句话。',
      how: '看股比只看一件事：钱到账了没有。到了多少，算多少股。合同上可以写「认缴三百串」，但股比和分红要按实缴走，没到的部分不占股、不分红。',
      real: '公司法里认缴和实缴是两个概念：认缴是你承诺出多少，实缴是你真打进来多少。出事了法院看的是实缴。'
    },
    {
      id: 'T25b', night: 25, rank: '中', main: false, altOf: 'T25',
      name: '分期入股',
      one: '股给足了，钱没到齐',
      say: '钱分三期打，股先按全额算。',
      wrong: '三期只到了第一期，股却按全额给了。等于他拿三分之一的钱，拿走三成的铺子，后两期什么时候到全看他心情。',
      how: '分期出资要跟股比分段走：到一期、算一期。或者干脆约定「未缴部分不享有分红权」，把他的利益和到账绑在一起。',
      real: '投资协议里常见的「分期交割」，每一期都对应股权和权利的释放，不是一次性全给。'
    },
    {
      id: 'T25c', night: 25, rank: '中', main: false, altOf: 'T25',
      name: '先挂账后补钱',
      one: '「待补」两个字进不了货',
      say: '先记我账上，月底一起补。',
      wrong: '账上写一行「待补」，股就分出去了，抽屉里一文没多。到月底他说生意不好、再宽限几天——股已经在他手里，钱还在他嘴里。',
      how: '只要钱没进抽屉，就别在账上记「已缴」。真要挂，也得写成「应收出资」，并且明确：没缴清之前，不分红、不表决。',
      real: '「股东借款」「其他应收款——股东」科目长期挂账，是很多小公司现金流断裂的起点。'
    },
    {
      id: 'T26', night: 26, rank: '大', main: true,
      name: '分红顺序',
      one: '第一笔钱给谁，决定它是分红还是抽血',
      say: '我的本钱先退，剩下的咱们再分。',
      wrong: '「先回本」写进合同，他的钱就排在你所有股东前面，也排在补货款前面。铺子刚赚一点，先把他本钱抽走，剩下的才轮到进货和工钱。',
      how: '看一份分红方案，先看顺序：补货款 → 留周转 → 还债 → 分红。顺序错了，账面越赚，抽屉越空。所谓「优先回报权」，本质是一笔排在所有人前面的无息借款。',
      real: 'VC 投资条款里的「优先清算权」，就是让投资人在分红和清算时排在前面的机制——创业者常忽略它。'
    },
    {
      id: 'T26b', night: 26, rank: '中', main: false, altOf: 'T26',
      name: '先分红后补货',
      one: '钱分完了，货架空了',
      say: '赚了就分，别攒着。',
      wrong: '钱先分掉，货就没钱进。货架空三天，客人就走了，走了不回来。分红的钱是「赚完还能剩的钱」，不是「进货的钱」。',
      how: '分红之前先扣掉下一轮的进货本钱和三个月工钱，剩下的才叫「可分配利润」。算不出来就先别分。',
      real: '很多小店年底把利润分光，第二年上半年进货靠赊账，一赊就是账期的开始。'
    },
    {
      id: 'T26c', night: 26, rank: '中', main: false, altOf: 'T26',
      name: '工钱记成红利',
      one: '换个名目，钱一样出门',
      say: '我的工钱不发了，记成分红。',
      wrong: '工钱是开门就得付的成本，红利是赚完才有的分配。把工钱记成红利，利润凭空变高，可进货的钱还是被这一笔拿走了。',
      how: '成本归成本，分配归分配。凡是「每天都要付」的，一律进成本；凡是「赚完才分」的，才叫红利。把前者改名叫后者，只是把亏损藏进利润里。',
      real: '家族企业常见「股东不领工资只分红」，结果账面利润虚高、个税和社保又是另一套账，查起来两头挨罚。'
    },
    {
      id: 'T27', night: 27, rank: '大', main: true,
      name: '退出流动性',
      one: '股东要走，拿走的是现钱',
      say: '我不干了，按现在的价把我的退给我。',
      wrong: '退股不是把账上的数划掉，是从抽屉里拿现钱走。铺子正靠这批货周转，一下抽走三成现金，货进不来、工钱发不出。',
      how: '合伙那天就要写清退出：怎么估值、分几期付、什么情况下可以拒绝一次付清。退股要的是现金，而现金正是铺子最脆的那一环。',
      real: '初创公司股东突然要求回购，公司账上没钱只能借高利贷或贱卖资产——这叫「流动性风险」，跟赚不赚钱是两件事。'
    },
    {
      id: 'T27b', night: 27, rank: '中', main: false, altOf: 'T27',
      name: '按账面退',
      one: '账上写三成，抽屉里没有三成现钱',
      say: '账上写我占三成，那就按三成退现钱。',
      wrong: '账上三成是「值多少」，抽屉里的钱是「有多少」。按账面退现钱，等于让铺子把值钱的东西当场换成钱给他——货要贱卖，账要断。',
      how: '估值和现金是两回事。真要退，可以按约定折价、分期、或者以货抵一部分，别答应「按账面一次付现」。',
      real: '公司清算时资产按账面值钱，真卖出去往往打对折——「账面价值」和「变现价值」之间的差，就是这间铺子的命。'
    },
    {
      id: 'T27c', night: 27, rank: '小', main: false, altOf: 'T27',
      name: '没有退出条款',
      one: '纸上没写的那条，出事那天最贵',
      say: '合同上没写这条，那就是我现在说了算。',
      wrong: '合同里没写退出机制，出事那天就只能由出钱多、嗓门大的人定规矩。关系好的时候不写，翻脸的时候写不了。',
      how: '合伙协议至少写三条：怎么估值、怎么退、退的钱分几期。写不出这三条，就先别同股。',
      real: '大量合伙纠纷打的不是「谁对谁错」，而是「合同没写」——法院只能按法定默认规则判，往往对经营者最不利。'
    }

];

var LOCKED = [
];

var CH_NAME = {
  2: '第二章 · 三十天（码头区）',
  3: '第三章 · 一单生意',
  4: '第四章 · 谁的退路',
  5: '第五章 · 融资',
  6: '第六章 · 裁员',
  7: '第七章 · 合规',
  8: '第八章 · 总账（总账塔）',
  9: '第九章 · 合伙（满记）',
  10: '第十章 · 二号铺',
  11: '第十一章 · 账期又来了',
  12: '第十二章 · 条款第二版',
  13: '第十三章 · 退路的价钱',
  14: '第十四章 · 卖未来的人',
  15: '第十五章 · 人不是成本',
  16: '第十六章 · 灰账回潮',
  17: '第十七章 · 总账第二本',
  18: '第十八章 · 回到第一本'
};

var nightsMod = require('lib/nights');
var CN_NUM = {
  1: '一', 2: '二', 3: '三', 4: '四', 5: '五', 6: '六', 7: '七', 8: '八',
  9: '九', 10: '十', 11: '十一', 12: '十二', 13: '十三', 14: '十四',
  15: '十五', 16: '十六', 17: '十七', 18: '十八', 19: '十九', 20: '二十',
  21: '二十一', 22: '二十二', 23: '二十三', 24: '二十四',
  25: '二十五', 26: '二十六', 27: '二十七',
  28: '二十八', 29: '二十九', 30: '三十', 31: '三十一', 32: '三十二',
  33: '三十三', 34: '三十四', 35: '三十五', 36: '三十六', 37: '三十七',
  38: '三十八', 39: '三十九', 40: '四十', 41: '四十一', 42: '四十二',
  43: '四十三', 44: '四十四', 45: '四十五', 46: '四十六', 47: '四十七',
  48: '四十八', 49: '四十九', 50: '五十', 51: '五十一', 52: '五十二',
  53: '五十三', 54: '五十四'
};

function nightName(n) {
  var title = '';
  try {
    var x = nightsMod.nightOf(n);
    title = (x && x.title) ? x.title : '';
  } catch (e) { title = ''; }
  return '第' + (CN_NUM[n] || n) + '夜' + (title ? ' · ' + title : '');
}

var ST = require('lib/store');

var KEY = 'lt-learn-v1';
var HARD_KEY = 'lt-hard-v1';

function getLearn() {
  try {
    var v = ST.get(KEY);
    return (v && typeof v === 'object') ? v : {};
  } catch (e) {
    return {};
  }
}

function getHard() {
  try {
    var v = ST.get(HARD_KEY);
    return Object.prototype.toString.call(v) === '[object Array]' ? v : [];
  } catch (e) {
    return [];
  }
}

function addHard(baseId) {
  if (!baseId) return;
  var all = getHard();
  if (all.indexOf(baseId) >= 0) return;
  all.push(baseId);
  try { ST.set(HARD_KEY, all); } catch (e) {}
}

function clearHard(baseId) {
  if (!baseId) return;
  var all = getHard();
  var i = all.indexOf(baseId);
  if (i < 0) return;
  all.splice(i, 1);
  try { ST.set(HARD_KEY, all); } catch (e) {}
}

function hardIds() {
  return getHard();
}

function mark(id, lv) {
  if (!id) return;
  var all = getLearn();
  var old = all[id] || 0;
  if (old >= lv) return;
  all[id] = lv;
  try { ST.set(KEY, all); } catch (e) {}
}

function levelOf(id) {
  return getLearn()[id] || 0;
}

function byNight() {
  var learn = getLearn();
  var allNights = (nightsMod.NIGHTS || []).map(function (x) { return x.n; });
  var groups = allNights.map(function (n) {
    var items = PLAYABLE.filter(function (k) { return k.night === n; }).map(function (k) {
      var lv = learn[k.id] || 0;
      return {
        id: k.id, name: k.name, one: k.one, rank: k.rank, main: !!k.main,
        lv: lv, locked: lv === 0,
        say: lv >= 1 ? k.say : '',
        wrong: lv >= 2 ? k.wrong : '',
        how: lv >= 2 ? k.how : '',
        real: lv >= 2 ? k.real : '',
        hint: (lv === 1) ? '你知道它长什么样了，但还没把它算穿。再去打一次。' : ''
      };
    });
    var got = items.filter(function (x) { return x.lv === 2; }).length;
    return {
      n: n, title: nightName(n),
      items: items, got: got, total: items.length
    };
  });
  return groups;
}

function stats() {
  var learn = getLearn();
  var groups = {};
  PLAYABLE.forEach(function (k) {
    var key = k.altOf || k.id;
    var lv = learn[k.id] || 0;
    if (groups[key] === undefined || lv > groups[key]) groups[key] = lv;
  });
  var keys = Object.keys(groups);
  var met = 0, done = 0;
  keys.forEach(function (key) {
    if (groups[key] >= 1) met += 1;
    if (groups[key] >= 2) done += 1;
  });
  var hard = getHard();
  return { met: met, done: done, total: keys.length, distinct: keys.length, hard: hard.length };
}

function hardList() {
  var all = getHard();
  return all.map(function (id) {
    var k = null;
    for (var i = 0; i < PLAYABLE.length; i++) if (PLAYABLE[i].id === id) k = PLAYABLE[i];
    if (!k) return null;
    var alt = null;
    for (var j = 0; j < PLAYABLE.length; j++) {
      if (PLAYABLE[j].altOf === id) { alt = PLAYABLE[j]; break; }
    }
    return { id: id, name: k.name, one: k.one, next: alt ? alt.name : '' };
  }).filter(function (x) { return !!x; });
}

function lockedGroups() {
  var map = {}, order = [];
  LOCKED.forEach(function (k) {
    if (!map[k.ch]) { map[k.ch] = { ch: k.ch, title: CH_NAME[k.ch] || ('第 ' + k.ch + ' 章'), items: [] }; order.push(k.ch); }
    map[k.ch].items.push({ id: k.id, name: k.name, one: k.one });
  });
  return order.map(function (c) { return map[c]; });
}

function clearAllHard() {
  try { ST.set(HARD_KEY, []); } catch (e) {}
}

module.exports = {
  PLAYABLE: PLAYABLE, LOCKED: LOCKED,
  byNight: byNight, stats: stats, lockedGroups: lockedGroups,
  getLearn: getLearn, mark: mark, levelOf: levelOf,
  getHard: getHard, addHard: addHard, clearHard: clearHard, clearAllHard: clearAllHard,
  hardIds: hardIds, hardList: hardList, nightName: nightName
};

});

__def("lib/momo", function(module, exports, require){

var ST = require('lib/store');

var KEY = 'lt-momo-v1';

var ORIGIN = [
  { at: 'first', tx: '它先看见的你。' },
  { at: 'first', tx: '你推门进来那天，它就蹲在柜台上，尾巴上烧着一小簇火，看你把行李放下，看你摸到那张欠条，看你坐在地上很久。' },
  { at: 'first', tx: '然后它从柜台上跳下来，走到你脚边，坐下。' },
  { at: 'night1', tx: '你后来才从阿吉嘴里知道：这猫是舅舅的。' },
  { at: 'night1', tx: '舅舅走的那夜它蹲在柜台上没动。铺子空了三天，它靠舔柜台上剩下的一点糖霜活着。' },
  { at: 'night1', tx: '它没走。它好像在等一个不会回来的人，等到了你。' }
];

var IDLE = [
  { id: 'ear', act: '抖了抖耳朵', note: '耳朵尖上有一小撮白毛，抖起来像灯芯' },
  { id: 'paw', act: '低头舔爪，舔到一半停住', note: '它在听什么。你没听见。' },
  { id: 'tail', act: '尾巴慢慢摆了一下', note: '尾巴上那簇火跟着晃，晃得你不那么冷了' },
  { id: 'window', act: '抬头看窗', note: '窗外下雨。它看了很久。' },
  { id: 'shift', act: '换了个姿势，把下巴搁在前爪上', note: '它准备睡了。你这边还得熬。' },
  { id: 'blink', act: '慢慢眨了一下眼', note: '猫眨眼是「我不觉得你有威胁」。它把你当自己人。' }
];

var GIFTS = {
  1: [
    { id: 'rat', n: '半只老鼠', kind: 'junk',
      tx: '它把半只老鼠放在你鞋边，抬头看你，等你说点什么。',
    note: '你说了句「好本事」。它尾巴翘起来了。你后来把它埋在了后院。' },
    { id: 'pepper', n: '一片晒干的花椒', kind: 'clue',
      tx: '它从账本夹层里叼出一片干花椒，放在柜台上。',
    note: '舅舅拿花椒防虫。他连账本里都要塞一片 —— 他是真打算把这里传下去的人。' },
    { id: 'string', n: '一截红绳', kind: 'junk',
      tx: '它叼回来一截红绳，绕在你手腕上，绕了两圈才松口。',
    note: '红绳的另一头什么都没有。它可能是从一个已经没人记得的地方捡的。' }
  ],
  2: [
    { id: 'coin', n: '一枚磨圆的铜钱', kind: 'clue',
      tx: '它把一枚铜钱推到你手边。铜钱的边被磨得很圆。',
    note: '常年被人捏在指头里，铜才会磨成这样。这枚钱舅舅捏了多久？' },
    { id: 'wing', n: '一只飞蛾的翅膀', kind: 'junk',
      tx: '它叼着一片飞蛾翅膀，一松口就被穿堂风吹走了。它追了两步，没追上。',
    note: '它坐在门口看了一会儿，然后回来继续趴着。像什么都没发生过。' },
    { id: 'tile', n: '一块带字的瓦', kind: 'clue',
      tx: '它从隔壁空铺子的屋檐上叼下来一块瓦。瓦背面有墨。',
    note: '一个「欠」字。笔迹跟那张欠条上的是一个人 —— 但不是舅舅的。' }
  ],
  3: [
    { id: 'key', n: '一把小铜钥匙', kind: 'clue',
      tx: '它从柜台底下的缝里扒出一样东西，推到你面前。是一把很小的铜钥匙。',
    note: '柜台底下那道缝，你蹲下来看过三次。你从来没看见过这把钥匙。' }
  ]
};

function blank() {
  return { met: false, night: 0, broke: {}, wrong: [], gifts: [], origin: [] };
}

function load() {
  var v = null;
  try { v = ST.get(KEY); } catch (e) { v = null; }
  if (!v || typeof v !== 'object') return blank();
  var b = blank();
  for (var k in b) if (v[k] !== undefined) b[k] = v[k];
  return b;
}

function save(m) {
  try { ST.set(KEY, m); } catch (e) { /* 存满了也别把游戏搞崩 */ }
  return m;
}

function markBroke(needleId) {
  var m = load();
  m.broke[needleId] = (m.broke[needleId] || 0) + 1;
  return save(m);
}

function markWrong(baseId) {
  var m = load();
  if (baseId && m.wrong.indexOf(baseId) < 0) m.wrong.push(baseId);
  return save(m);
}

function enterNight(n) {
  var m = load();
  m.met = true;
  if (n > m.night) m.night = n;
  return save(m);
}

function remembers(baseId) {
  var m = load();
  return !!baseId && m.wrong.indexOf(baseId) >= 0;
}

function openBeat(n) {
  var m = load();
  var broke = 0;
  for (var k in m.broke) broke += m.broke[k];
  if (n === 1 && !m.met) {
    return { act: 'jump', tx: '墨墨从柜台上跳下来，走到你脚边坐下。' };
  }
  if (n === 2 && m.wrong.length) {
    return { act: 'look', tx: '墨墨抬头看了你一眼。它记得上回你算错的那一笔 —— 它没叫，只是看着你。' };
  }
  if (n >= 2 && broke >= 3) {
    return { act: 'rub', tx: '你一坐下，墨墨就过来蹭了蹭你的手。它好像知道你昨天干得不错。' };
  }
  if (n >= 2) {
    return { act: 'wait', tx: '墨墨已经在柜台上了。它每天这个时候都在那儿。' };
  }
  return null;
}

function closeBeat(n, brokeThisNight) {
  if (brokeThisNight >= 2) {
    return { act: 'sleep', tx: '墨墨睡在你脚边。它睡得很沉 —— 它觉得这里安全了。' };
  }
  if (brokeThisNight === 0) {
    return { act: 'away', tx: '墨墨蹲在窗台上，背对着你。你不知道它是在生气，还是只是困了。' };
  }
  return null;
}

function giftOf(night, rnd) {
  var m = load();
  var pool = GIFTS[night] || GIFTS[3];
  var left = [];
  for (var i = 0; i < pool.length; i++) {
    if (m.gifts.indexOf(pool[i].id) < 0) left.push(pool[i]);
  }
  if (!left.length) {
    var last = pool[pool.length - 1];
    return { id: last.id, n: last.n, kind: last.kind, tx: last.tx, note: last.note, got: false };
  }
  var pick = left[Math.floor((rnd ? rnd() : Math.random()) * left.length) % left.length];
  m.gifts.push(pick.id);
  save(m);
  return { id: pick.id, n: pick.n, kind: pick.kind, tx: pick.tx, note: pick.note, got: true };
}

function idleAt(slot) {
  if (slot === 0) return { id: 'ear', act: '耳朵转了一下，朝街上，又转回来', note: '' };
  if (slot === 1) return { id: 'tail', act: '尾巴尖那簇火一明一暗，跟着天色', note: '' };
  if (slot === 2) return { id: 'window', act: '眯着眼看你翻账本，慢慢就困了', note: '' };
  return { id: 'shift', act: '把头搁在前爪上，看你收拾东西', note: '' };
}

function newChapter() {
  var m = load();
  m.met = true;
  save(m);
  return m.night;
}

function reset() {
  try { ST.del(KEY); } catch (e) {}
  return blank();
}

function originOf(at) {
  var out = [];
  for (var i = 0; i < ORIGIN.length; i++) if (ORIGIN[i].at === at) out.push(ORIGIN[i].tx);
  return out;
}

module.exports = {
  KEY: KEY, ORIGIN: ORIGIN, IDLE: IDLE, GIFTS: GIFTS,
  load: load, save: save,
  markBroke: markBroke, markWrong: markWrong, remembers: remembers,
  enterNight: enterNight, openBeat: openBeat, closeBeat: closeBeat,
  giftOf: giftOf, idleAt: idleAt, newChapter: newChapter, reset: reset,
  originOf: originOf
};

});

__def("lib/month", function(module, exports, require){

var MONTH = {
  days: 30,
  debt: 8000,
  dueDays: [3, 13, 23],
  dueEach: [3000, 2500, 2500],
  openCash: 8000,
  dueName: ['头期', '二期', '三期']
};
MONTH.total = MONTH.dueEach.reduce(function (a, b) { return a + b; }, 0);
MONTH.perDay = Math.round(MONTH.total / MONTH.days);

function fmt(n) {
  var v = Math.round(Number(n) || 0);
  var s = String(Math.abs(v));
  var out = '';
  while (s.length > 3) {
    out = ',' + s.slice(-3) + out;
    s = s.slice(0, -3);
  }
  return (v < 0 ? '−' : '') + s + out;
}

function board(flags) {
  var f = flags || {};
  var cleared = Math.max(0, Math.min(MONTH.days - 1, Math.round(Number(f.clearedNight)) || 0));
  var cash = typeof f.cash === 'number' && isFinite(f.cash) ? f.cash : MONTH.openCash;
  var paid = Math.max(0, Math.min(MONTH.total, Math.round(Number(f.paidTotal)) || 0));

  var day = Math.min(MONTH.days, cleared + 1);

  var cum = 0, paidIdx = 0;
  for (var i = 0; i < MONTH.dueEach.length; i++) {
    cum += MONTH.dueEach[i];
    if (paid >= cum) paidIdx = i + 1;
  }
  var owed = MONTH.total - paid;

  var nextDay = paidIdx < MONTH.dueDays.length ? MONTH.dueDays[paidIdx] : MONTH.days;
  var nextEach = paidIdx < MONTH.dueEach.length ? MONTH.dueEach[paidIdx] : 0;
  var nextName = MONTH.dueName[paidIdx] || '';
  var daysLeft = Math.max(0, nextDay - day);
  var overdue = 0;
  for (var k = 0; k < MONTH.dueDays.length; k++) {
    if (day > MONTH.dueDays[k] && k >= paidIdx) overdue++;
  }

  var gap = cash - owed;

  var line;
  if (owed <= 0) {
    line = '欠条还清了。这间铺子是你的了。';
  } else if (gap < 0) {
    line = '抽屉里的钱，还不清这张欠条。还差 ' + fmt(-gap) + ' 文。';
  } else if (gap === 0) {
    line = '抽屉里的钱，刚好够还这张欠条。一文不多。';
  } else {
    line = '抽屉里的钱，够还这张欠条。还多出 ' + fmt(gap) + ' 文。';
  }
  if (overdue > 0) line = nextName + ' ' + fmt(nextEach) + ' 文到期未交。' + line;

  var ahead = '';
  if (owed > 0) {
    if (day > nextDay) {
      ahead = nextName + ' ' + fmt(nextEach) + ' 文已到期未交';
    } else {
      ahead = daysLeft === 0
        ? nextName + ' ' + fmt(nextEach) + ' 文今天就到期'
        : nextName + ' ' + fmt(nextEach) + ' 文第 ' + nextDay + ' 天到期，还有 ' + daysLeft + ' 天';
    }
    if (paidIdx === 0) ahead += ' · 交不上，铺子收走';
  }

  return {
    day: day,
    days: MONTH.days,
    dayTx: '第 ' + day + ' 天 / ' + MONTH.days,
    total: MONTH.total,
    paid: paid,
    owed: owed,
    paidTx: fmt(paid),
    owedTx: fmt(owed),
    totalTx: fmt(MONTH.total),
    cash: cash,
    cashTx: fmt(cash),
    gap: gap,
    gapTx: fmt(Math.abs(gap)),
    pct: Math.round(paid / MONTH.total * 1000) / 10,
    line: line,
    ahead: ahead,
    overdue: overdue,
    perDayTx: fmt(MONTH.perDay),
    cleared: cleared
  };
}

module.exports = { MONTH: MONTH, board: board, fmt: fmt };

});

__def("lib/nights", function(module, exports, require){

var trapsMod = require('lib/traps');
var TRAPS = trapsMod.TRAPS;

function rngOf(seed) {
  var a = (seed >>> 0) || 1;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    var t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function rndInt(rnd, min, max) { return min + Math.floor(rnd() * (max - min + 1)); }
function shuffleIn(rnd, a) {
  for (var i = a.length - 1; i > 0; i--) {
    var j = Math.floor(rnd() * (i + 1));
    var t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}

function familyOf(baseId) {
  var out = [];
  for (var i = 0; i < TRAPS.length; i++) {
    var t = TRAPS[i];
    if (t.id === baseId || t.altOf === baseId) out.push(t.id);
  }
  return out;
}

var NIGHTS = [
  {
    n: 1,
    ch: 1,
    kicker: '第 一 夜',
    title: '十几杯的单',
    boss: '毛利兽',
    bossSub: '上一任租客留下的账',
    sub: '卖一杯，到底赚不赚。',
    hp: 76, guard: 0.15, maxTurn: 4,
    goal: '扛完这一夜，抽屉里还剩 7,000 以上',
    goalTest: function (cash) { return cash >= 7000; },
    goalFail: '抽屉比开门时薄了一大截。今晚这一单，你是拿房租在试手气。',
    mix: { must: ['T1'], alt: 2, echo: 0 },
    reward: 500,
    cost: 1200,
    costNote: '豆子、杯子、柴火。门还没开，钱先出去了。',
    rent: 0,
    open: [
      { who: '阿吉', tx: '小满哥！街口有人一口气要十几杯！四文一杯。' },
      { who: '云掌柜', tx: '……四文。他倒是会挑日子。' },
      { who: '阿吉', tx: '接不接呀？人家等着回话呢。' },
      { who: '云掌柜', tx: '别问我。柜台后面站着的，不是我。' },
      { who: '小满', tx: '这价我知道赔。' },
      { who: '云掌柜', tx: '知道还接？' },
      { who: '小满', tx: '我回来那天，柜台底下压着这张纸。他死那天，账还在往外写。我要看看，是谁在写。' }
    ],
    betSpec: { base: 'T1', who: '云掌柜', q: '这一单全卖完，你手上会比现在多，还是少？', make: b1 },
    calm: [
      { who: '阿吉', tx: '打烊了！我今天数了一百多枚钱，一枚都没错。原来这活儿不无聊。' },
      { who: '云掌柜', tx: '（坐下。这是他今晚头一回坐下）……你别学我。' },
      { who: '阿吉', tx: '学你什么？' },
      { who: '云掌柜', tx: '在柜台后面站太久，人就不太会算自己的账了。' },
      { who: '旁白', tx: '墨墨跳上柜台，尾巴上那簇火凑到灯芯边上，屋里亮了一点。它挑了个位置，刚好在你手边。' },
      { who: '阿吉', tx: '小满哥，你舅舅为什么不把铺子卖了？卖了就没人来要账了。' },
      { who: '云掌柜', tx: '他跑过一次。第三天自己回来的。' },
      { who: '云掌柜', tx: '他说，人跑了，名字还在。' },
      { who: '旁白', tx: '柜台上有一只缺了口的杯子。这铺子里所有杯子都是成套的，只有这一只不是。', art: 'cup' },
      { who: '云掌柜', tx: '那个别收。' },
      { who: '云掌柜', tx: '（停了一下）……那是他用的。用了很多年。缺口是他自己摔的，那天下雪。' }
    ],
    close: [
      { who: '云掌柜', tx: '账清了。它散的时候，我看见了里面一张旧租契。' },
      { who: '云掌柜', tx: '……这字，不是你舅舅的。' },
      { who: '小满', tx: '那是谁的？' },
      { who: '云掌柜', tx: '不知道。这笔字，我在你舅舅那张欠条上见过。' },
      { who: '旁白', tx: '门外有人敲了三下。一个穿酒红马甲的男人站在雨里，手里提着一根银头手杖。' },
      { who: '薛渡', tx: '我不是来要钱的。我是买债的。这城里的债，最后都到我手上。' },
      { who: '薛渡', tx: '账算清了，人也就散了。这城里活得好的，都是算不清的人。' }
    ]
  },

  {
    n: 2,
    ch: 1,
    kicker: '第 二 夜',
    title: '满二十减五',
    boss: '券魇',
    bossSub: '一叠不知道谁发的券',
    sub: '送出去的那杯，豆子也是钱。',
    hp: 85, guard: 0.18, maxTurn: 4,
    goal: '信用守在 44 以上',
    goalTest: function (cash, cred) { return cred >= 44; },
    goalFail: '信用散了。这条街上，没人再赊你一文钱。',
    mix: { must: ['T2'], alt: 1, echo: 1 },
    reward: 600,
    cost: 1400,
    costNote: '豆行涨了价。不买，明天没得卖；买了，抽屉就薄一层。',
    rent: 0,
    open: [
      { who: '阿吉', tx: '门口排了十几个人……人人手里攥着一张券！' },
      { who: '阿吉', tx: '有个老太太说她那张是从晾衣绳上揭下来的。' },
      { who: '云掌柜', tx: '券？谁发的。' },
      { who: '阿吉', tx: '不知道……不过昨天咱们四文一杯的事，全街都知道了。有人问我是不是一直都四文。' },
      { who: '阿吉', tx: '我跟他说……大概吧。' },
      { who: '阿吉', tx: '（掏兜，声音小了）……我这儿也有一张。' },
      { who: '云掌柜', tx: '（看了他很久）天底下没有捡来的减五。去，站到柜台后面。' }
    ],
    betSpec: { base: 'T2', who: '云掌柜', q: '这一单坐下来，你是赚，还是亏？', make: b2 },
    calm: [
      { who: '阿吉', tx: '（喘）那屋里有股味道……纸放久了会有的那种味道。' },
      { who: '云掌柜', tx: '（把账本翻到中间）这前面，是你舅舅的字。' },
      { who: '云掌柜', tx: '（往后翻）从这儿开始就不是了。最后这几页是照着前面抄的，连他写错的字都抄了。' },
      { who: '阿吉', tx: '谁……谁要抄一本假账啊？' },
      { who: '阿吉', tx: '（很久）……那些券，是我照着账本最后几页抄的。' },
      { who: '云掌柜', tx: '我知道。你把「减五」抄成了「减五十」。' },
      { who: '阿吉', tx: '我是想让人来……' },
      { who: '云掌柜', tx: '抄账的人不图钱。他只是想有人走进来。' },
      { who: '旁白', tx: '墨墨突然从你怀里跳下去，蹲在门槛上，一动不动盯着街对面。' },
      { who: '旁白', tx: '街对面什么也没有。它盯了很长时间才回头。' }
    ],
    close: [
      { who: '云掌柜', tx: '你抄的那些券，印子还没干，街上就已经有人在发了。' },
      { who: '阿吉', tx: '……我压在柜台底下的。' },
      { who: '云掌柜', tx: '那间空铺子，门没锁。' },
      { who: '旁白', tx: '空铺子的柜台上放着一本账。最后一页，写着你的名字。' },
      { who: '小满', tx: '（很久）……那是我的字。' },
      { who: '云掌柜', tx: '有人拿着你的字，在写别人的账。' }
    ]
  },

  {
    n: 3,
    ch: 1,
    kicker: '第 三 夜',
    title: '交租日 · 十箱起批',
    boss: '价签魇',
    bossSub: '一块被咬掉一角的价签',
    sub: '单子变大了，利润不一定变大。',
    hp: 91, guard: 0.2, maxTurn: 5,
    goal: '交齐头期 3,000，抽屉里还留得下 2,200 开门',
    goalTest: function (cash) { return cash >= 2200; },
    goalFail: '头期是交上了，可抽屉里剩的那些，明天进不了货。这一夜等于白熬。',
    mix: { must: ['T3'], alt: 1, echo: 1 },
    reward: 800,
    rent: 3000,
    keep: 2200,
    keepNote: '交完头期，明天还得有钱进货。',
    open: [
      { who: '阿吉', tx: '那个人来了！就是那天晚上站在雨里的那个，带了三个人，堵在门口！' },
      { who: '云掌柜', tx: '别慌。慌也不生钱。' },
      { who: '云掌柜', tx: '（把一块布摊在柜上）钱数好，用这块布包起来。四角对折，压上印。' },
      { who: '阿吉', tx: '还要包起来？' },
      { who: '云掌柜', tx: '交租不是付账。付账是给钱。交租是给别人看：这间铺子还立着。' },
      { who: '薛渡', tx: '三天到了。你舅舅那张欠条，我买下来了。' },
      { who: '薛渡', tx: '我来收的不是钱，是这间铺子。' },
      { who: '薛渡', tx: '（从袖里抽出一张纸，压在柜上）这一单的契，在这儿。' },
      { who: '小满', tx: '（把布包推过去）头期在这儿。铺子不交。' },
      { who: '薛渡', tx: '（不看布包，指着契上的一行）钱我收了。可这一行还在：货，十箱起批。' },
      { who: '薛渡', tx: '画了押的账，不认你手上有没有钱。' },
      { who: '云掌柜', tx: '（很轻）站直了。这一单，是他们送上门的。' }
    ],
    betSpec: { base: 'T3', who: '云掌柜', q: '折后卖这一整批，比原价卖，你少赚多少？', make: b3 },
    calm: [
      { who: '阿吉', tx: '……交上了。' },
      { who: '阿吉', tx: '（忽然哭出来）我刚才一直不敢喘气。' },
      { who: '云掌柜', tx: '喘吧。现在可以了。' },
      { who: '旁白', tx: '街上的灯一盏一盏灭下去。你坐在门槛上，墨墨跳上来，趴在你腿上。' },
      { who: '旁白', tx: '它身上有一点温度。不多，刚好够你把手放在那儿。' },
      { who: '云掌柜', tx: '（很轻）你舅舅有一年也这么坐过。那会儿铺子里还没有猫。' },
      { who: '云掌柜', tx: '猫是他抱回来的。第二天他就说，这猫认柜台，不认人。' },
      { who: '旁白', tx: '柜台上那只缺口的杯子还在原来的位置。这些天你一次都没动过它。' },
      { who: '小满', tx: '你的名字，上过那本账吗？' },
      { who: '云掌柜', tx: '今天不答。' },
      { who: '阿吉', tx: '小满哥。下一笔账，让我先算一遍，你再核。' }
    ],
    close: [
      { who: '薛渡', tx: '……头期，你交上了。' },
      { who: '薛渡', tx: '（目光落在柜台上）那只杯子。', art: 'cup' },
      { who: '小满', tx: '别动。' },
      { who: '薛渡', tx: '他欠我的不是钱。' },
      { who: '旁白', tx: '他把杯子揣进马甲，扣好。你的手停在半空。' },
      { who: '云掌柜', tx: '（很久）那只杯子不是他的。三年前有人搁在这儿，一直没拿走。他用了三年，没敢说那是他的。' },
      { who: '薛渡', tx: '我在等你来。' },
      { who: '薛渡', tx: '那本账上，你的名字已经写好了。日子写的是三年前。有人让我捎句话：你来晚了三年。' },
      { who: '薛渡', tx: '（看了一眼柜上那张旧租契）这笔字，我认得。' },
      { who: '薛渡', tx: '三天前我说，来买你的债。现在我不买了。剩下的，我不催，我借给你。' },
      { who: '旁白', tx: '他走到门口停了一下。墨墨蹲在门槛上，没让开。他绕过去，走了。' },
      { who: '云掌柜', tx: '它不是认柜台。' },
      { who: '小满', tx: '我知道。' }
    ]
  },

  {
    n: 4,
    ch: 2,
    kicker: '第 四 夜 · 码 头',
    title: '月底结账',
    boss: '账期幽灵',
    bossSub: '收来的钱还在路上，付出去的钱已经站在门口',
    sub: '收钱在后头，还钱在前头。',
    hp: 76, guard: 0.15, maxTurn: 5,
    goal: '账拖住了，名字还立着（信用 34 以上）',
    goalTest: function (cash, cred) { return cred >= 34; },
    goalFail: '钱还在路上，人先不信你了。',
    mix: { must: ['T4'], alt: 2, echo: 0 },
    reward: 500,
    cost: 1200,
    costNote: '豆子、炭、渡船钱。码头的东西都贵一点。',
    rent: 0,
    open: [
      { who: '老韩', tx: '小满，码头鱼行要人送茶，一天几十壶。这是笔长生意。' },
      { who: '小满', tx: '什么时候结账。' },
      { who: '老韩', tx: '月底。他们月底才盘账。' },
      { who: '小满', tx: '豆子是我赊的，半个月就到日子。' },
      { who: '老韩', tx: '那是你的事。' },
      { who: '老韩', tx: '我只管把生意递到你手上，接不接你自己掂量。' },
      { who: '云掌柜', tx: '（等老韩走远）他递的是生意，不是钱。' },
      { who: '小满', tx: '我知道。' },
      { who: '云掌柜', tx: '你不知道。' },
      { who: '云掌柜', tx: '收钱的日子在后面，还钱的日子在前面。中间那段路，得你自己拿钱铺。' },
      { who: '旁白', tx: '码头上的风把茶担上的布吹起来，又落下去。你数了一遍抽屉，数完停了一下。' },
      { who: '小满', tx: '铺子以前接过这种单吗。' },
      { who: '云掌柜', tx: '接过。' },
      { who: '小满', tx: '后来呢。' },
      { who: '云掌柜', tx: '后来他学会了先问一句：你什么时候给钱。' }
    ],
    betSpec: { base: 'T4', who: '云掌柜', q: '这中间的窟窿，你手上得有东西填。填的是多少？', make: b4 },
    calm: [
      { who: '阿吉', tx: '码头风大，茶凉得快。我今天倒掉了一整壶。' },
      { who: '云掌柜', tx: '倒掉的也是钱。' },
      { who: '阿吉', tx: '……那我们今天赚的，是不是也得少算一壶。' },
      { who: '云掌柜', tx: '你自己算出来了。' },
      { who: '旁白', tx: '墨墨跳上鱼筐，闻了一下，被腥味呛得打了个喷嚏，跳下来走了。' },
      { who: '小满', tx: '他也赊过。' },
      { who: '云掌柜', tx: '赊得比你狠。' },
      { who: '云掌柜', tx: '他说，欠着的人才有资格谈。' },
      { who: '小满', tx: '这是他说的？' },
      { who: '云掌柜', tx: '（顿了很久）不记得是谁说的了。这话在这条街上流传太久了。' }
    ],
    close: [
      { who: '老韩', tx: '对了。你这笔赊账，我转到别家去了。' },
      { who: '小满', tx: '转给谁。' },
      { who: '老韩', tx: '一个姓薛的。他说他出得起这个价。' },
      { who: '小满', tx: '（看着他）你把我欠的，卖给他了。' },
      { who: '老韩', tx: '我不是卖，我是收回来了。' },
      { who: '老韩', tx: '账在我手上叫「应收」，在你手上叫「欠」。我把它变成钱了，这有什么不对。' },
      { who: '云掌柜', tx: '……这一条街上，没有人真的在等你。' },
      { who: '云掌柜', tx: '他们只是等你的账变成他们手上的东西。' }
    ]
  },

  {
    n: 5,
    ch: 2,
    kicker: '第 五 夜 · 商 会',
    title: '先垫后付',
    boss: '垫资巨口',
    bossSub: '它先要你喂饱它，才肯给你钱',
    sub: '替人垫出去的本钱，谁替你还。',
    hp: 91, guard: 0.15, maxTurn: 5,
    goal: '替人垫了这一夜，名声还没赔进去（信用 28 以上）',
    goalTest: function (cash, cred) { return cred >= 28; },
    goalFail: '你替别人出了本钱，别人不着急。',
    mix: { must: ['T5'], alt: 2, echo: 0 },
    reward: 600,
    cost: 1400,
    costNote: '料钱、工钱、押船的钱。这一夜的成本比往常厚。',
    rent: 0,
    open: [
      { who: '阿吉', tx: '小满哥！商会的人来了，要一大批茶具，说是给外商接风。' },
      { who: '小满', tx: '什么时候付钱。' },
      { who: '阿吉', tx: '他说……货到付。' },
      { who: '云掌柜', tx: '货到付。那料钱谁出。' },
      { who: '阿吉', tx: '他说，先垫一下。' },
      { who: '云掌柜', tx: '（把小满面前那本账推回来）你听见了吗。' },
      { who: '小满', tx: '听见了。' },
      { who: '云掌柜', tx: '他说的「垫一下」，垫的是谁的钱。' },
      { who: '阿吉', tx: '可是这单大啊。做成了，这个月就不愁了。' },
      { who: '小满', tx: '这个月不愁，下个月呢。' },
      { who: '旁白', tx: '商会的单子摊在柜台上，纸很白，字很正。你伸手按了一下，纸底下的柜台是凉的。' },
      { who: '云掌柜', tx: '大单不是钱多。' },
      { who: '云掌柜', tx: '大单是你要先拿出更多，才能拿到你本来就该拿的那份。' }
    ],
    betSpec: { base: 'T5', who: '云掌柜', q: '这一单你账面赚的那些，有多少其实不是赚的？', make: b5 },
    calm: [
      { who: '阿吉', tx: '我算过了。做完这一单，我们能赚不少。' },
      { who: '云掌柜', tx: '你算的是纸上那笔。' },
      { who: '阿吉', tx: '纸上那笔不也是钱吗。' },
      { who: '云掌柜', tx: '纸上的钱在你账上，本钱在别人口袋里。' },
      { who: '云掌柜', tx: '两者中间隔着他什么时候高兴。' },
      { who: '旁白', tx: '墨墨把一只空碗推到柜台中间，蹲在碗后面看你。' },
      { who: '阿吉', tx: '它这是要饭吗。' },
      { who: '云掌柜', tx: '它这是笑你。' }
    ],
    close: [
      { who: '阿吉', tx: '可是……不接这单，这个月就没别的活了。' },
      { who: '小满', tx: '（看着那张单子）接。' },
      { who: '云掌柜', tx: '接就得认。' },
      { who: '云掌柜', tx: '认了别喊疼。' },
      { who: '旁白', tx: '你把料钱数出去的时候，商会那个人的船刚靠岸。他没有下船，隔着水看了你一眼。' }
    ]
  },

  {
    n: 6,
    ch: 2,
    kicker: '第 六 夜 · 赊 货 簿',
    title: '周转',
    boss: '周转魇',
    bossSub: '它一转，你就以为事情解决了',
    sub: '借新还旧，账没少，只是换了个名字。',
    hp: 98, guard: 0.15, maxTurn: 6,
    goal: '借新还旧，这条街上还有人肯借你（信用 20 以上）',
    goalTest: function (cash, cred) { return cred >= 20; },
    goalFail: '账翻了个面，看着轻了。数的还是同一笔。',
    mix: { must: ['T6'], alt: 2, echo: 0 },
    reward: 800,
    cost: 0,
    costNote: '',
    rent: 0,
    open: [
      { who: '薛渡', tx: '（把一个木匣放在柜台上，没打开）你还不上了。' },
      { who: '小满', tx: '还差多少。' },
      { who: '薛渡', tx: '不多。' },
      { who: '薛渡', tx: '我可以帮你。' },
      { who: '云掌柜', tx: '怎么帮。' },
      { who: '薛渡', tx: '我认识一个人。他借你钱，你还我。' },
      { who: '小满', tx: '那我一样是欠着。' },
      { who: '薛渡', tx: '不一样。' },
      { who: '薛渡', tx: '你今天不会死。' },
      { who: '旁白', tx: '他把木匣推过来。匣子里不是钱，是一本簿子，纸是新的，墨也是新的。' },
      { who: '薛渡', tx: '钱不是攒出来的。' },
      { who: '薛渡', tx: '钱是欠出来的。你借得动，账就转得动。' },
      { who: '小满', tx: '转到什么时候。' },
      { who: '薛渡', tx: '（笑了一下）转到转不动为止。' },
      { who: '云掌柜', tx: '（低声）他说的是实话。这才是最坏的地方。' }
    ],
    betSpec: { base: 'T6', who: '薛渡', q: '这一转之后，你欠的比现在多了多少？', make: b6 },
    calm: [
      { who: '阿吉', tx: '这样……算是解决了吧。' },
      { who: '云掌柜', tx: '你看那笔账还在不在。' },
      { who: '阿吉', tx: '（翻账本）还在。' },
      { who: '云掌柜', tx: '在就是没解决。' },
      { who: '旁白', tx: '账本上这一页的墨是新的。旧的那一行没划掉，只是被压在下面。' },
      { who: '旁白', tx: '墨墨盯着那本簿子看了很久，尾巴上那簇火暗了一下，又亮起来。' }
    ],
    close: [
      { who: '薛渡', tx: '（收起木匣，没急着走）还有一件事。' },
      { who: '小满', tx: '说。' },
      { who: '薛渡', tx: '你舅舅那笔账，也是这么转的。' },
      { who: '小满', tx: '转到哪去了。' },
      { who: '薛渡', tx: '转到他自己名下。' },
      { who: '小满', tx: '（抬头）什么意思。' },
      { who: '薛渡', tx: '他没跑。他把债从别人手里接过来，写在自己名下。' },
      { who: '薛渡', tx: '然后他还不上，债主就只能找他一个人。' },
      { who: '云掌柜', tx: '（很轻）他是替人扛的。' },
      { who: '薛渡', tx: '扛了三年。' },
      { who: '小满', tx: '替谁扛的。' },
      { who: '薛渡', tx: '（把簿子放回匣子，扣好）这你得自己去问那个人。' },
      { who: '薛渡', tx: '我只管收。' },
      { who: '旁白', tx: '他走了。门口的灯把他的影子拉得很长，一直拖到柜台底下。' },
      { who: '云掌柜', tx: '你舅舅那本账，最后一页是空的。' },
      { who: '小满', tx: '我知道。' },
      { who: '云掌柜', tx: '空的那一页，本来该写谁的名字。' },
      { who: '小满', tx: '……我正在想。' }
    ]
  },


  {
    n: 7,
    ch: 3,
    kicker: '第 七 夜 · 市 集',
    title: '十四页',
    boss: '违约巨像',
    bossSub: '它的关节处全是「（略）」',
    sub: '纸上写的字，落地要人去做。',
    hp: 102, guard: 0.18, maxTurn: 4,
    goal: '改稿只认写下来的那几版；这一夜做完，抽屉至少厚 160 文',
    goalTest: function (cash, cred, s) { return cash - s.startCash >= 160; },
    goalFail: '一单做完了，抽屉没变厚。你的手和时间，这一夜没算钱。',
    mix: { must: ['T7'], alt: 2, echo: 0 },
    reward: 1200,
    cost: 1200,
    costNote: '市集的摊位费、来回的车钱。市集的规矩，进门先交。',
    rent: 0,
    open: [
      { who: '旁白', tx: '薛渡把簿子合上，推过来。柜底空了。' },
      { who: '云掌柜', tx: '欠条还压着。这一单得接。' },
      { who: '阿吉', tx: '市集的崔管事来了！说有笔大生意，一签三年。' },
      { who: '小满', tx: '三年。' },
      { who: '阿吉', tx: '一年十二个月，每个月六十壶，价钱比市价高一成。' },
      { who: '云掌柜', tx: '（把算盘推开）他人在哪儿。' },
      { who: '阿吉', tx: '就在外头。' },
      { who: '崔管事', tx: '（进来，先看了一圈铺子）地方小了点。不过没关系，我们看的是这间铺子的名字。' },
      { who: '小满', tx: '东西呢。' },
      { who: '崔管事', tx: '（从袖子里抽出一叠纸，很厚）都在这儿。十四页。' },
      { who: '云掌柜', tx: '阿吉，念。' },
      { who: '阿吉', tx: '（念）……第一页，货品规格；第二页，交货日子……' },
      { who: '阿吉', tx: '（翻得很快）第三页是……中间有点长，跳过吧？' },
      { who: '云掌柜', tx: '念完。一个字都别跳。' },
      { who: '崔管事', tx: '都是些例行的条款。（笑）哪有合同不写这些的。' },
      { who: '小满', tx: '（把纸接过去，翻到第九页）这一条，「以甲方满意为准」，是什么意思。' },
      { who: '崔管事', tx: '就是字面意思。我们满意，就结账。' },
      { who: '旁白', tx: '你把十四页翻到底，然后伸手去拿笔。' },
      { who: '崔管事', tx: '（收好那份，起身）痛快。下个月初就开始。' },
      { who: '旁白', tx: '他走了。那份十四页的纸留在柜台上，最后一页的右下角，是你的名字。' },
      { who: '云掌柜', tx: '（等门关上）合同签了。' },
      { who: '小满', tx: '嗯。' },
      { who: '云掌柜', tx: '可你签字的时候，手上有没有那十四页。' }
    ],
    betSpec: { base: 'T7', who: '云掌柜', q: '照第九页那条写法，这一单做完，你手上剩多少？', make: b7 },
    calm: [
      { who: '阿吉', tx: '我念漏了两页。' },
      { who: '云掌柜', tx: '哪两页。' },
      { who: '阿吉', tx: '（很小声）第七页，和第十一页。' },
      { who: '云掌柜', tx: '（翻过去）第七页是交货日子。第十一页，是交不上要赔多少。' },
      { who: '阿吉', tx: '……要紧吗。' },
      { who: '云掌柜', tx: '不知道。要等它要紧的那一天才知道。' },
      { who: '旁白', tx: '墨墨跳上那叠纸，蹲在中间，把第七页压得看不见了。' },
      { who: '旁白', tx: '你把它抱下去，翻回第七页，用镇纸压住。' },
      { who: '云掌柜', tx: '（看着你压镇纸）你舅舅也这么干过。' },
      { who: '小满', tx: '压纸？' },
      { who: '云掌柜', tx: '压纸。压了三年。' }
    ],
    close: [
      { who: '云掌柜', tx: '明天开工。' },
      { who: '小满', tx: '嗯。' },
      { who: '云掌柜', tx: '记住你今天签的字。' },
      { who: '小满', tx: '记着。' },
      { who: '云掌柜', tx: '（摇头）不是「你记着」。' },
      { who: '云掌柜', tx: '是它记着你。' },
      { who: '旁白', tx: '那份纸没有收进抽屉。它就摆在灯下面，十四页，一直摊开着。' }
    ]
  },

  {
    n: 8,
    ch: 3,
    kicker: '第 八 夜 · 市 集',
    title: '改一下就好',
    boss: '改稿魇',
    bossSub: '一张永远画不完的图，四周叠满新贴的便签',
    sub: '「就改一点点」说到第五遍，就不止一点点了。',
    hp: 104, guard: 0.18, maxTurn: 4,
    goal: '第五遍改稿要算钱；这一夜做完，抽屉至少厚 160 文',
    goalTest: function (cash, cred, s) { return cash - s.startCash >= 160; },
    goalFail: '改到第五版，钱没多，人先没了。',
    mix: { must: ['T8'], alt: 2, echo: 1 },
    reward: 1100,
    cost: 1300,
    costNote: '料钱、工钱。改版不要钱，可改版要人，人要吃饭。',
    rent: 0,
    open: [
      { who: '崔管事', tx: '（进门就看货架）第一版我看过了。' },
      { who: '阿吉', tx: '哪几处要调？我记下来。' },
      { who: '崔管事', tx: '都不错。（顿了顿）就是有几处，得再顺一下。' },
      { who: '阿吉', tx: '哪几处？' },
      { who: '崔管事', tx: '（用手在半空比了一下）也不多。就是……整体感觉。' },
      { who: '云掌柜', tx: '整体感觉，是第几页第几条。' },
      { who: '崔管事', tx: '（笑）掌柜的，纸上写的是死的，生意是活的。' },
      { who: '小满', tx: '（把那份纸翻到第九页，推过去）这里写着，验收以甲方满意为准。' },
      { who: '崔管事', tx: '对。所以我现在不满意。' },
      { who: '阿吉', tx: '（很轻）那我们改到您满意。' },
      { who: '崔管事', tx: '哎。（点头）这话说得对。' },
      { who: '旁白', tx: '他把茶喝完了才走。杯底压着一张新写的便签，上面只有一个词：再顺一下。' },
      { who: '云掌柜', tx: '（等门关上，很平静）你知道刚才发生了什么。' },
      { who: '小满', tx: '知道。' },
      { who: '云掌柜', tx: '不是他逼你。是你自己把「改到满意」这句话说出来的。' }
    ],
    betSpec: { base: 'T8', who: '云掌柜', q: '照这样改下去，这一单你白干多少？', make: b8 },
    calm: [
      { who: '阿吉', tx: '这是第五版了。' },
      { who: '云掌柜', tx: '你在数？' },
      { who: '阿吉', tx: '（指了指柜台角上）我画正字。' },
      { who: '旁白', tx: '柜台角上有一排正字，最后一个还差两笔。' },
      { who: '阿吉', tx: '小满哥，那天我们是不是该问清楚。' },
      { who: '小满', tx: '（很久）该。' },
      { who: '云掌柜', tx: '问了他也会说「到时候你就知道了」。' },
      { who: '云掌柜', tx: '这种人不怕你问。他怕你写。' },
      { who: '小满', tx: '（抬头）写什么。' },
      { who: '云掌柜', tx: '（看着他）写「几次」。' },
      { who: '旁白', tx: '墨墨从柜台角上走过去，尾巴扫过那排正字，一个字都没扫掉。' }
    ],
    close: [
      { who: '阿吉', tx: '（追到门口）崔管事！那下一批，也按这个价给我们？' },
      { who: '崔管事', tx: '放心。（拍了拍他的肩）我打个电话就定了。' },
      { who: '阿吉', tx: '（回头，眼睛亮）听见没有！' },
      { who: '旁白', tx: '你看着那个人走远，一句话都没说。' },
      { who: '云掌柜', tx: '（很轻）他说的是「打电话」。' },
      { who: '小满', tx: '我知道。' },
      { who: '云掌柜', tx: '你听见的是哪一句。' },
      { who: '小满', tx: '（停）我听见的是「定了」。' },
      { who: '云掌柜', tx: '……记住这一句。明天它会变成你没说过的。' }
    ]
  },

  {
    n: 9,
    ch: 3,
    kicker: '第 九 夜 · 市 集',
    title: '换了个签字的',
    boss: '褪字魇',
    bossSub: '一张会自己褪色的纸，字迹在往下走',
    sub: '纸上一个字没改，念它的人换了。',
    hp: 108, guard: 0.10, maxTurn: 5,
    goal: '换了人签的字也算数；这一夜做完，抽屉至少厚 80 文',
    goalTest: function (cash, cred, s) { return cash - s.startCash >= 80; },
    goalFail: '货交了，钱没结。这一夜你出的是工，赔的是本。',
    mix: { must: ['T9'], alt: 2, echo: 1 },
    reward: 1300,
    cost: 1100,
    costNote: '这一批的料钱全垫进去了。押在前面的钱，比往常厚得多。',
    rent: 0,
    open: [
      { who: '阿吉', tx: '（跑进来，声音发抖）崔管事不见了。' },
      { who: '小满', tx: '什么叫不见了。' },
      { who: '阿吉', tx: '柜台后面坐的是个生人。' },
      { who: '沈砚', tx: '（在门口，敲了两下门框）不用进来找我。我过来了。' },
      { who: '沈砚', tx: '姓沈，沈砚。这一片现在归我。' },
      { who: '阿吉', tx: '那……崔管事答应我们的事呢。' },
      { who: '沈砚', tx: '他答应过你们什么。' },
      { who: '旁白', tx: '阿吉张了张嘴，一个字也没出来。' },
      { who: '沈砚', tx: '（把那份纸推过来，翻到第九页）这份我看过了。' },
      { who: '沈砚', tx: '（很客气）字没有一个是我改的。我只是照第九页验收。' },
      { who: '阿吉', tx: '（极轻）他说过，打个电话就定了。' },
      { who: '沈砚', tx: '（想了一下）我没接到那个电话。' },
      { who: '云掌柜', tx: '（低声）纸上一个字都没改。' },
      { who: '云掌柜', tx: '换的是念它的人。' },
      { who: '旁白', tx: '货堆在门口，一壶都没退回来。沈砚把验收单叠好，放进袖子，走了。' }
    ],
    betSpec: { base: 'T9', who: '云掌柜', q: '照第九页那条念，这一批货里有多少是白交的？', make: b9 },
    calm: [
      { who: '阿吉', tx: '那个人……看着不像坏人。' },
      { who: '云掌柜', tx: '他不是坏人。' },
      { who: '云掌柜', tx: '他是照着纸上写的做。' },
      { who: '阿吉', tx: '那我们怪谁。' },
      { who: '旁白', tx: '云掌柜没有回答。' },
      { who: '小满', tx: '怪签字的人。' },
      { who: '云掌柜', tx: '往下说。' },
      { who: '小满', tx: '那张纸上，签的是我的名字。' },
      { who: '旁白', tx: '墨墨蹲在那叠纸旁边，尾巴上的火苗一动不动，像在等一个答案。' }
    ],
    close: [
      { who: '云掌柜', tx: '这单还做不做。' },
      { who: '小满', tx: '做。' },
      { who: '云掌柜', tx: '怎么做法。' },
      { who: '小满', tx: '（翻到第九页，指着那一行）这一行得改。' },
      { who: '云掌柜', tx: '他不会改。' },
      { who: '小满', tx: '那就换一个签字的。' },
      { who: '沈砚', tx: '（站在门口，没有进来）换人之前，先想清楚你手上还有什么。' },
      { who: '沈砚', tx: '没有第二个买家的时候，你连桌子都上不去。' },
      { who: '小满', tx: '那要看你们出什么价。' },
      { who: '沈砚', tx: '（把门带上）下一批的价，明天谈。' },
      { who: '旁白', tx: '门关上了。柜台上的灯晃了一下，那份纸的第九页还摊在灯下面。' },
      { who: '云掌柜', tx: '（很久）……他刚才那句话，是在教你。' },
      { who: '小满', tx: '我知道。' },
      { who: '云掌柜', tx: '（把灯芯挑亮）教你的人，不一定是帮你的人。' }
    ]
  },


  {
    n: 10,
    ch: 4,
    kicker: '第 十 夜 · 息 桥',
    title: '六折',
    boss: '压价蛇 · 红头',
    bossSub: '一个头压价，一个头替你数你还有几条路',
    sub: '同一个价签，被两个头一起咬。',
    hp: 82, guard: 0.18, maxTurn: 4,
    goal: '一个价签不能自己咬自己；这一夜做完，抽屉至少厚 160 文',
    goalTest: function (cash, cred, s) { return cash - s.startCash >= 160; },
    goalFail: '价让人一压，这一单做完抽屉没厚起来。你白熬了一夜。',
    mix: { must: ['T10'], alt: 2, echo: 0 },
    reward: 1200,
    cost: 1200,
    costNote: '过桥的货船钱、摊位的份子钱。息桥两头都收，进也收出也收。',
    rent: 0,
    open: [
      { who: '阿吉', tx: '（跑得喘）苗管事来了，说咱们那批货他全要。' },
      { who: '小满', tx: '全要？' },
      { who: '阿吉', tx: '两百壶，一个月一批。（顿了顿）就是一壶只给六文。' },
      { who: '云掌柜', tx: '六文。' },
      { who: '小满', tx: '料钱也是六文。' },
      { who: '云掌柜', tx: '（把算盘推到一边）他人在哪。' },
      { who: '苗管事', tx: '（自己进来了，手里掂着一张价签）不用请，我认得路。' },
      { who: '苗管事', tx: '六文一壶，全收。这条街就我一个这么大批量地收。' },
      { who: '小满', tx: '七文。' },
      { who: '苗管事', tx: '（笑了一下，把价签搁在柜台上）你不接，有的是人接。' },
      { who: '旁白', tx: '他把价签按在桌上。那不是一张纸，是两条压扁的蛇，中间咬着一角价钱。' },
      { who: '苗管事', tx: '这条街上的收货牌，你挨个去看。翻过来，背面都是我的名字。' },
      { who: '阿吉', tx: '（很小声）真的都是他吗。' },
      { who: '云掌柜', tx: '（没抬头）小满。' },
      { who: '云掌柜', tx: '他给六文。你接不接。' },
      { who: '旁白', tx: '你看着那张价签。它没在问你价钱，它在问你走不走得开。' }
    ],
    betSpec: { base: 'T10', who: '云掌柜', q: '从十文压到六文，这一批两百壶，你比原价少收多少？', make: b10 },
    calm: [
      { who: '阿吉', tx: '六文一壶，我们一分不赚。' },
      { who: '小满', tx: '嗯。' },
      { who: '阿吉', tx: '那还做不做。' },
      { who: '云掌柜', tx: '你算算，不做的话，这个月还差多少。' },
      { who: '旁白', tx: '阿吉低头算了很久，算盘珠子碰到最后，他没敢说出来。' },
      { who: '小满', tx: '（替他说）差得比赔的还多。' },
      { who: '云掌柜', tx: '所以他才敢给六文。' },
      { who: '云掌柜', tx: '他不是在跟你砍价。他是在数你有几条路。' },
      { who: '旁白', tx: '墨墨跳上柜台，绕到那张价签后面，用头顶了顶它咬住的那一角。' },
      { who: '小满', tx: '（把它抱开）别咬，这是人家的价。' },
      { who: '云掌柜', tx: '咬下来看看。' },
      { who: '小满', tx: '看什么。' },
      { who: '云掌柜', tx: '看它咬得动这么硬的价钱，是不是因为没人跟它抢。' }
    ],
    close: [
      { who: '苗管事', tx: '（起身）三天。三天后我来听你的回话。' },
      { who: '小满', tx: '等等。' },
      { who: '苗管事', tx: '（回头）你还有别的买家？' },
      { who: '旁白', tx: '你没有回答。' },
      { who: '苗管事', tx: '（把门帘掀开）息桥对面是杜家。你去问问，看他们给几文。' },
      { who: '阿吉', tx: '他……他为什么告诉我们。' },
      { who: '云掌柜', tx: '因为他知道杜家不会收。' },
      { who: '小满', tx: '那他还说。' },
      { who: '云掌柜', tx: '他要你自己去问一趟。问完回来，你才会觉得六文是条活路。' },
      { who: '沈砚', tx: '（在门外，声音很平）杜家我可以替你问。' },
      { who: '旁白', tx: '门帘落下去。巷子口的灯把一个人的影子拉得很长，一直铺到柜台上。' }
    ]
  },

  {
    n: 11,
    ch: 4,
    kicker: '第 十 一 夜 · 息 桥',
    title: '隔壁给八折',
    boss: '压价蛇 · 白头',
    bossSub: '它每句话都从别人嘴里借一个价',
    sub: '一个没有出处的价钱，也能把桌上的价钱定下来。',
    hp: 93, guard: 0.18, maxTurn: 4,
    goal: '别照没出处的价签定价；这一夜做完，抽屉至少厚 80 文',
    goalTest: function (cash, cred, s) { return cash - s.startCash >= 80; },
    goalFail: '你照一个没出处的价卖了一单，抽屉没厚起来。',
    mix: { must: ['T11'], alt: 2, echo: 1 },
    reward: 1100,
    cost: 1300,
    costNote: '杜家那条线的船钱、打点、来回两趟人的饭钱。问价也要花钱。',
    rent: 0,
    open: [
      { who: '沈砚', tx: '（进门，把一张纸放在柜台上）杜家愿意见你。' },
      { who: '小满', tx: '什么时候。' },
      { who: '沈砚', tx: '现在。船在桥下等着，过桥一炷香就到。' },
      { who: '云掌柜', tx: '（看了他一眼）你为什么要帮我们。' },
      { who: '沈砚', tx: '这条街只剩你们一家还在做整批的货。你们都倒了，我也没得收。' },
      { who: '旁白', tx: '他说得很直，直得让人没法怀疑。' },
      { who: '杜伙计', tx: '（在船上，一边撑篙一边说）我们东家说了，八折可以谈。' },
      { who: '小满', tx: '八折是多少。' },
      { who: '杜伙计', tx: '（笑）隔壁给八折，我们照这个走。' },
      { who: '小满', tx: '隔壁是哪一家。' },
      { who: '杜伙计', tx: '（愣了一下）就……桥那头那家呗，做大批量的那家。' },
      { who: '小满', tx: '多少量。什么时候给钱。' },
      { who: '杜伙计', tx: '（把篙往水里一插）这些细节，得东家跟你谈。' },
      { who: '旁白', tx: '船到岸了。他就站在跳板边上，一直在笑，一句话都没有再往下说。' },
      { who: '云掌柜', tx: '（在回程的船上，很轻）他刚才说了三个数。' },
      { who: '小满', tx: '八折、隔壁、大批量。' },
      { who: '云掌柜', tx: '八折是价。隔壁是出处。大批量是量。' },
      { who: '云掌柜', tx: '三个里头，有两个是空的。' }
    ],
    betSpec: { base: 'T11', who: '云掌柜', q: '你原本开价十文，为了留住他让到八文。这一批两百壶，少收多少？', make: b11 },
    calm: [
      { who: '阿吉', tx: '他后来一路都在笑。' },
      { who: '小满', tx: '笑不花钱。' },
      { who: '阿吉', tx: '那八折是真的吗。' },
      { who: '云掌柜', tx: '你问他哪一家的时候，他停了一下。' },
      { who: '阿吉', tx: '停了一下就是假的？' },
      { who: '云掌柜', tx: '停一下不算。停一下说明他得现想。' },
      { who: '小满', tx: '那真的会怎么答。' },
      { who: '云掌柜', tx: '真的会说：桥东王家，三十壶，月底结。三个数，一口气。' },
      { who: '旁白', tx: '你把这三样记在账本背面：哪家、多少、什么时候给。' },
      { who: '旁白', tx: '墨墨趴在那张被咬了一角的价签上，尾巴一甩，把它推到你手边。' },
      { who: '阿吉', tx: '（把它抱下来）别碰，这是人家的价。' },
    ],
    close: [
      { who: '沈砚', tx: '（在巷口等着）谈成了？' },
      { who: '小满', tx: '他说八折。' },
      { who: '沈砚', tx: '苗管事给六文。你让他八折，他未必真接。' },
      { who: '小满', tx: '那我该让到多少。' },
      { who: '沈砚', tx: '（很自然地问）你算过没有，最低能让到几文。' },
      { who: '旁白', tx: '你在心里算了一遍，然后报了一个数。' },
      { who: '沈砚', tx: '（点头，重复了一遍那个数）记住了。' },
      { who: '小满', tx: '记住干什么。' },
      { who: '沈砚', tx: '（把袖口整了整）明天谈的时候，我替你把着。' },
      { who: '旁白', tx: '他走了。你回头看了一眼息桥，桥上有两条影子，一前一后，都朝着苗管事那间铺子去。' }
    ]
  },

  {
    n: 12,
    ch: 4,
    kicker: '第 十 二 夜 · 息 桥',
    title: '就这一次',
    boss: '压价蛇 · 两头',
    bossSub: '两个头一起吃同一张价签，咬到只剩一角',
    sub: '一次让一点，让到底的时候你没有觉得疼。',
    hp: 124, guard: 0.18, maxTurn: 6,
    goal: '一次让一点，让到底要留利；这一夜做完，抽屉至少厚 100 文',
    goalTest: function (cash, cred, s) { return cash - s.startCash >= 100; },
    goalFail: '让到最后一版，钱没多，人先垮了。',
    mix: { must: ['T12'], alt: 2, echo: 1 },
    reward: 1300,
    cost: 1400,
    costNote: '这一批的料全垫进去了，船钱还得自己出。让出去的价没人替你付。',
    rent: 0,
    open: [
      { who: '苗管事', tx: '（进门，把一张纸摊开）我照你说的数来谈。' },
      { who: '小满', tx: '我说的数？' },
      { who: '苗管事', tx: '八文一壶，两百壶。这个价我们能谈。' },
      { who: '旁白', tx: '他报的这个数，比你昨天在心里算的底价还高两文。' },
      { who: '小满', tx: '（停了一下）你从哪儿听来的。' },
      { who: '苗管事', tx: '（笑）这条街上，肯替你说话的人不多。' },
      { who: '云掌柜', tx: '（把笔放下）他说的那个数，是谁告诉他的。' },
      { who: '苗管事', tx: '（不接这句，伸手指了指纸上最后一位）咱们先把零头抹了吧，图个整数。' },
      { who: '阿吉', tx: '（小声）就几十文。' },
      { who: '苗管事', tx: '（点头）对，就几十文。' },
      { who: '旁白', tx: '笔尖在纸上停了一下，然后划过去了。' },
      { who: '苗管事', tx: '还有，这一筐我想带回去尝尝。' },
      { who: '苗管事', tx: '（把筐往门口挪）下批一块儿算。' },
      { who: '旁白', tx: '筐被拎走了。柜台上的秤，忽然比昨天轻了一点。' },
      { who: '云掌柜', tx: '（等人走远，声音很平）他今天提了几件事。' },
      { who: '小满', tx: '三件。' },
      { who: '云掌柜', tx: '你拒了几件。' },
      { who: '旁白', tx: '你一件都想不起来自己拒过。' }
    ],
    betSpec: { base: 'T12', who: '云掌柜', q: '抹零、送壶、晚给钱，三笔加起来，这一批你少了多少？', make: b12 },
    calm: [
      { who: '阿吉', tx: '抹零、送一筐、晚半个月，加起来能有多少。' },
      { who: '云掌柜', tx: '算给他听。' },
      { who: '小满', tx: '（一个一个数）抹零四十，送壶六十，晚给半个月，二十。' },
      { who: '阿吉', tx: '一百二。' },
      { who: '小满', tx: '一百二。' },
      { who: '阿吉', tx: '（很轻）一壶赚四文，一百二是三十壶。' },
      { who: '旁白', tx: '三笔小让，抵掉三十壶。' },
      { who: '云掌柜', tx: '你刚才拒了几件。' },
      { who: '小满', tx: '一件也没有。' },
      { who: '云掌柜', tx: '（把秤擦干净）他没让你降过价。他只是每次都多要一件小东西。' },
      { who: '云掌柜', tx: '一件一件要，你就不觉得是在让价。' },
      { who: '旁白', tx: '墨墨跳上秤盘，坐下了。秤杆往它那一头沉了一点，一直没回平。' }
    ],
    close: [
      { who: '沈砚', tx: '（在门口，没有进来）这一单谈完了。' },
      { who: '小满', tx: '（回头）你说的底价，是他给你的。' },
      { who: '沈砚', tx: '（停了两息）是我给的。' },
      { who: '阿吉', tx: '（冲上去）为什么！' },
      { who: '沈砚', tx: '（很平静）他要的是这个数，我给他这个数，这条街就少吵一个月。' },
      { who: '小满', tx: '那我呢。' },
      { who: '沈砚', tx: '（看着他）你还有铺子。' },
      { who: '沈砚', tx: '我只有这个位子。' },
      { who: '旁白', tx: '他把一份新单子放在柜台上，转身走了。门帘落下来的时候，风把纸吹得翻了一页。' },
      { who: '云掌柜', tx: '（很久）他不是为了害你。' },
      { who: '小满', tx: '我知道。' },
      { who: '云掌柜', tx: '他为了自己那本账。' },
      { who: '云掌柜', tx: '这一章你学的不是怎么砍价。' },
      { who: '云掌柜', tx: '是怎么让自己有第二个能走的地方。' },
      { who: '旁白', tx: '柜台上的价签只剩最后一角。两个头都松开了嘴，那角价钱落在秤上，一点声音都没有。' }
    ]
  },

    {
      n: 13,
      ch: 5,
      kicker: '第 十 三 夜 · 拍 卖 行',
      title: '一个亿',
      boss: '泡沫龙 · 刚吹起来',
      bossSub: '打掉一层，它拿「一个亿」又吹回来',
      sub: '你拿到了钱，也接过了那个得替它撑住的数。',
      hp: 54, guard: 0.18, maxTurn: 6,
      goal: '签下这个数就得撑住它；这一夜做完，抽屉至少厚 80 文',
      goalTest: function (cash, cred, s) { return cash - s.startCash >= 80; },
      goalFail: '那张纸签下去，「一个亿」没进抽屉，倒先压在身上。',
      mix: { must: ['T13'], alt: 2, echo: 0 },
      reward: 1200,
      cost: 1300,
      costNote: '拍卖行的茶水、车马、那一叠纸的笔墨钱。钱还没到手，先花的是排场。',
      rent: 0,
      open: [
        { who: '阿吉', tx: '（踮脚往门里看）这地砖，比我一年赚的都亮。' },
        { who: '小满', tx: '别踩脏了。' },
        { who: '沈砚', tx: '（领人进来）裘管事，这位就是小满姑娘。' },
        { who: '裘管事', tx: '（摘手套，不坐）我时间金贵。你们铺子，我们算它值一个亿。' },
        { who: '小满', tx: '一个亿。' },
        { who: '阿吉', tx: '（算盘掉在地上）' },
        { who: '裘管事', tx: '（弯腰拾起算盘，放回柜台）先给你二十万周转。今天到账。' },
        { who: '云掌柜', tx: '条件。' },
        { who: '裘管事', tx: '（笑）走个形式。签张纸：业绩没到，股份翻倍给出去。' },
        { who: '小满', tx: '翻倍给出去。' },
        { who: '裘管事', tx: '一个亿的盘子，翻个倍也是纸上的。你又不掏现钱。' },
        { who: '旁白', tx: '纸推过来，纸角压着一杯没动过的茶。' },
        { who: '小满', tx: '（看着纸）我舅舅那笔烂账，名字钉在名册上，划都划不掉。' },
        { who: '小满', tx: '这张纸要能划掉一个名字——（停住）我签。' },
        { who: '云掌柜', tx: '（把茶端起来，压在纸上）先压住。' }
      ],
      betSpec: { base: 'T13', who: '云掌柜', q: '二十万周转，占那个「一个亿」的几成？', make: b13 },
      calm: [
        { who: '阿吉', tx: '二十万，一个亿。我算不清。' },
        { who: '云掌柜', tx: '二十万是一个亿的两百分之一。' },
        { who: '阿吉', tx: '两百分之一是多少。' },
        { who: '小满', tx: '（顿了顿）百分之零点二。' },
        { who: '阿吉', tx: '那我们是拿两百分之一的铺子，换二十万现钱？' },
        { who: '云掌柜', tx: '反过来。是拿整个铺子往后所有的股份，换今天这二十万。' },
        { who: '小满', tx: '纸上写的是「翻倍给出去」。' },
        { who: '云掌柜', tx: '他没写「给的哪一股」。他写的是「翻倍」。' },
        { who: '旁白', tx: '墨墨跳上柜台，用爪子按那张纸，茶杯跟着晃了一下。' },
        { who: '小满', tx: '（把墨墨抱开）别晃，字要糊了。' },
        { who: '云掌柜', tx: '字糊了不要紧。要紧的是那个「一个亿」，从今天起长在你身上了。' },
        { who: '小满', tx: '长在身上。' },
        { who: '云掌柜', tx: '你得把它撑住。撑不住那天，他拿的不是纸，是你按过手印的这张。' }
      ],
      close: [
        { who: '裘管事', tx: '（起身，戴回手套）钱明早到。纸你收好。' },
        { who: '小满', tx: '这个「一个亿」——' },
        { who: '裘管事', tx: '（在门口回头）是你们自己的数。我只是写下来。' },
        { who: '旁白', tx: '门帘落下来。柜台上那杯茶，凉了。' },
        { who: '阿吉', tx: '（小声）苗管事那六文一壶，咱们让了三夜都没让出这个多。' },
        { who: '云掌柜', tx: '六文一壶是你自己扛的。这个一个亿，是别人替你扛的——扛到你头上。' },
        { who: '小满', tx: '我签的时候，手是稳的。' },
        { who: '云掌柜', tx: '稳就对了。他们就等你稳。' },
        { who: '旁白', tx: '三天后，裘管事来了一趟，没谈生意，只把那个数又念了一遍：一个亿。' },
        { who: '小满', tx: '他又来。' },
        { who: '云掌柜', tx: '下回他来，那个数会往上抬。' },
        { who: '小满', tx: '抬到多少。' },
        { who: '云掌柜', tx: '抬到你自己都信了为止。' },
        { who: '旁白', tx: '拍卖行的灯灭了。那张纸锁进抽屉，纸角上的茶渍，没干透。' }
      ]
    },

    {
      n: 14,
      ch: 5,
      kicker: '第 十 四 夜 · 拍 卖 行',
      title: '越吹越大',
      boss: '泡沫龙 · 再吹一口',
      bossSub: '每回有人来看，它就鼓一圈',
      sub: '那个数每被念一遍，就长一分。你手上的钱，一分没长。',
      hp: 87, guard: 0.18, maxTurn: 7,
      goal: '别把铺子押给越吹越大的数；这一夜做完，抽屉至少厚 240 文',
      goalTest: function (cash, cred, s) { return cash - s.startCash >= 240; },
      goalFail: '那个数吹到两个亿，抽屉里一分没多，摊子先空了。',
      mix: { must: ['T14'], alt: 2, echo: 1 },
      reward: 1300,
      cost: 1400,
      costNote: '新摊子的押金、租金、开张的酒钱。钱铺出去了，铺面还没回本。',
      rent: 0,
      open: [
        { who: '阿吉', tx: '（擦着新摊子的柜台）这个月第三个新摊子了。' },
        { who: '小满', tx: '账上好看就行。' },
        { who: '阿吉', tx: '账上是好看。钱呢。' },
        { who: '旁白', tx: '门帘一响，裘管事来了，手里还是那副手套。' },
        { who: '裘管事', tx: '（不坐，站着看）上回那个数，是一个亿吧。' },
        { who: '小满', tx: '（点头）是。' },
        { who: '裘管事', tx: '我回去想了想，一个亿太委屈你们了。往后按两个亿算。' },
        { who: '阿吉', tx: '（手里的抹布掉下去）' },
        { who: '小满', tx: '你说抬就抬。' },
        { who: '裘管事', tx: '（笑）不是我抬。是你们摊子铺得快，值这个数。' },
        { who: '云掌柜', tx: '（从后堂出来）摊子还没影，钱先借了。' },
        { who: '裘管事', tx: '借钱铺摊子，摊子就更值钱了。这叫——' },
        { who: '旁白', tx: '他没说完，用手指在柜台上画了个圈。圈越大，中间越空。' },
        { who: '小满', tx: '（看着那个圈）为了让这个数站住，我再铺两个摊子。' }
      ],
      betSpec: { base: 'T14', who: '云掌柜', q: '那个数从一个亿吹到两个亿，你让出去的一成，从一千万变成两千万。这是钱吗？', make: b14 },
      calm: [
        { who: '阿吉', tx: '一千万变两千万。翻了一倍。' },
        { who: '小满', tx: '翻了一倍。' },
        { who: '阿吉', tx: '那我们是不是赚了一千万。' },
        { who: '云掌柜', tx: '（把算盘拨到一边）你伸手摸摸抽屉。' },
        { who: '阿吉', tx: '（摸）空的。' },
        { who: '云掌柜', tx: '那两千万，是别人嘴里的一个数。它不是钱。' },
        { who: '小满', tx: '纸上写着呢。' },
        { who: '云掌柜', tx: '纸上画个饼，也写着「饼」字。你咬一口试试。' },
        { who: '旁白', tx: '墨墨跳上柜台，对着那个手指画的圈嗅了嗅，走开了。' },
        { who: '阿吉', tx: '那我们铺摊子的钱呢。' },
        { who: '云掌柜', tx: '铺到新摊子上去了。账上多两行，手上少一摞。' },
        { who: '小满', tx: '账上好看，手上空。' },
        { who: '云掌柜', tx: '他要看的就是账上那两行。你手上空不空，他不问。' }
      ],
      close: [
        { who: '小满', tx: '（翻账本）新摊子都开起来了。' },
        { who: '云掌柜', tx: '开起来了。钱也铺光了。' },
        { who: '阿吉', tx: '（搓着手，站在门口）那个……这批货的工钱……该开了。' },
        { who: '旁白', tx: '阿吉没说下去。他每个月这几天都站这儿，搓手。' },
        { who: '小满', tx: '我知道。' },
        { who: '阿吉', tx: '我不是催。我就是……我娘等这个钱抓药。' },
        { who: '云掌柜', tx: '（很久）账上有数，抽屉没数。' },
        { who: '小满', tx: '我去想办法。' },
        { who: '旁白', tx: '她把铜板数了一遍又一遍。这张抽屉，和她舅舅那本坏账名册，一样空。' },
        { who: '裘管事', tx: '（不知何时站在门外）发不出工钱？' },
        { who: '小满', tx: '（回头）你听见了。' },
        { who: '裘管事', tx: '我专门来听这个的。我有个法子——发纸就行，不用发现钱。' },
        { who: '旁白', tx: '他从袖子里抽出一叠东西，纸上画着饼，没有数字。' }
      ]
    },

    {
      n: 15,
      ch: 5,
      kicker: '第 十 五 夜 · 拍 卖 行',
      title: '工资发股票',
      boss: '泡沫龙 · 一身纸鳞',
      bossSub: '它身上的鳞，全是画着饼的纸',
      sub: '你发出去的是纸，收进来的是嘴。',
      hp: 145, guard: 0.18, maxTurn: 7,
      goal: '工钱发纸也要算成本；这一夜做完，抽屉至少厚 240 文',
      goalTest: function (cash, cred, s) { return cash - s.startCash >= 240; },
      goalFail: '工钱拿纸抵了，抽屉没厚起来，倒添了几张嘴。',
      mix: { must: ['T15'], alt: 2, echo: 1 },
      reward: 1500,
      cost: 1600,
      costNote: '新招的人当月饭钱、住处押金。纸发下去了，嘴还得喂。',
      rent: 0,
      open: [
        { who: '阿吉', tx: '（站在门口，没进来）今天……又开不出工钱。' },
        { who: '小满', tx: '我知道。' },
        { who: '阿吉', tx: '我娘的药，停了三天了。' },
        { who: '旁白', tx: '他搓着手。这双手给他娘抓了十年药。' },
        { who: '云掌柜', tx: '（从账本上抬头）钱铺在新摊子上，抽不回来。' },
        { who: '裘管事', tx: '（推门进来，手里那叠纸晃了晃）我听见了。' },
        { who: '小满', tx: '你又听见了。' },
        { who: '裘管事', tx: '我耳朵灵。发纸吧——公司起来那天，这些纸就值钱了。' },
        { who: '阿吉', tx: '纸能抓药吗。' },
        { who: '裘管事', tx: '（笑）不能。可纸能让你现在不欠着。等公司起来——' },
        { who: '小满', tx: '起来是哪天。' },
        { who: '裘管事', tx: '说不准。可「以后值钱」这四个字，现在就能写进工钱簿。' },
        { who: '旁白', tx: '他把那叠纸搁在柜台上。纸上画着饼，没有数字。' },
        { who: '小满', tx: '（拿起一张，对着光看）我舅舅那笔账，也是这样——写了一句「以后补」，补了一辈子。' },
        { who: '小满', tx: '（放下纸）发吧。再招几个人，场面撑起来。' }
      ],
      betSpec: { base: 'T15', who: '云掌柜', q: '阿吉一天三文，做了三十天。你拿那叠「以后值钱」的纸抵了工钱——这九十文，今天在抽屉里吗？', make: b15 },
      calm: [
        { who: '阿吉', tx: '（捏着那张纸）三文一天，三十天，九十文。' },
        { who: '小满', tx: '九十文。' },
        { who: '阿吉', tx: '这纸以后真值钱吗。' },
        { who: '云掌柜', tx: '也许。可你娘今天抓药，药铺收纸吗。' },
        { who: '阿吉', tx: '（摇头）不收。' },
        { who: '云掌柜', tx: '那这九十文，今天就不在抽屉里。它在那张纸上，在「以后」两个字里。' },
        { who: '小满', tx: '以后。' },
        { who: '云掌柜', tx: '「以后」是最长的账期。长到你可以永远不结。' },
        { who: '旁白', tx: '墨墨跳上柜台，在那叠纸上按了按爪子，留下一串灰印。谁也没去擦。' },
        { who: '阿吉', tx: '那我这个月……' },
        { who: '小满', tx: '（把另一叠纸推过去）这个也给你。够撑到公司起来。' },
        { who: '阿吉', tx: '公司起来是哪天。' },
        { who: '小满', tx: '我不知道。' },
        { who: '云掌柜', tx: '（很轻）你不知道，可你今天把话说出去了。' }
      ],
      close: [
        { who: '旁白', tx: '第二天，门口排了七个人，都是来上工的。' },
        { who: '阿吉', tx: '（数人头）七张嘴。' },
        { who: '小满', tx: '场面撑起来了。' },
        { who: '云掌柜', tx: '场面是撑起来了。米缸没撑起来。' },
        { who: '阿吉', tx: '七个人，一个月工钱……' },
        { who: '云掌柜', tx: '拿纸抵了。' },
        { who: '阿吉', tx: '纸抵的是这个月。下个月呢。' },
        { who: '旁白', tx: '没人接这句。柜台上的算盘，珠子停在「七」上。' },
        { who: '小满', tx: '（看着那叠画着饼的纸）我舅舅的名字，我总有一天要划掉。' },
        { who: '云掌柜', tx: '先把眼前这本账划明白。' },
        { who: '小满', tx: '眼前这本账——' },
        { who: '云掌柜', tx: '你签出去的，是还没赚到的那部分。' },
        { who: '旁白', tx: '拍卖行的灯一盏一盏灭了。那叠纸留在柜台上，饼画得很圆，一个数字也没有。' }
      ]
    }
  ,

    {
      n: 16,
      ch: 6,
      kicker: '第 十 六 夜 · 旧 账 巷',
      title: '砍谁',
      boss: '冗员塔 · 塔基',
      bossSub: '砍掉一层，它拿走的人又砌回一层',
      sub: '名单上每一行都写着省多少，没有一行写着谁会跟着走。',
      hp: 100, guard: 0.18, maxTurn: 4,
      goal: '名单上不只有省下的钱；这一夜做完，抽屉至少厚 80 文',
      goalTest: function (cash, cred, s) { return cash - s.startCash >= 80; },
      goalFail: '照名单砍完，客户跟着人走了。抽屉没厚起来。',
      mix: { must: ['T16'], alt: 2, echo: 0 },
      reward: 1300,
      cost: 1400,
      costNote: '走人的补偿、搬货的脚钱，还有那几个客户走时带走的定金。名单上的数，没算这些。',
      rent: 0,
      open: [
        { who: '账房', tx: '（把一张纸推过来）这个月，工钱把赚的吃光了。' },
        { who: '小满', tx: '吃光了还剩什么。' },
        { who: '账房', tx: '剩这张名单。' },
        { who: '云掌柜', tx: '（没接）你自己念。' },
        { who: '账房', tx: '一刀砍掉，成本马上降。' },
        { who: '阿吉', tx: '砍……几个？' },
        { who: '账房', tx: '名单上这些。' },
        { who: '旁白', tx: '纸上有名字，名字后头跟着一串数。数都比人好看。' },
        { who: '彭叔', tx: '（站在门口，手里还端着账册）我在这铺子十六年。' },
        { who: '小满', tx: '彭叔。' },
        { who: '彭叔', tx: '我不认字，可我认得这纸——它不写谁干活，只写谁省钱。' },
        { who: '云掌柜', tx: '（把算盘拨了一下）他说的不是气话。' },
        { who: '阿吉', tx: '那……砍完了，活谁干。' },
        { who: '账房', tx: '留下的人多干点。' },
        { who: '旁白', tx: '塔影从码头那边压过来。你数了数名单，一共五个人。你拿起笔。' },
        { who: '小满', tx: '（顿了顿）我先照名单来。' }
      ],
      betSpec: { base: 'T16', who: '云掌柜', q: '照名单砍五个人，每人每月省三串；可其中两个各自带走一个客户，一单赚十串。这一刀下去，每月净省多少？', make: b16 },
      calm: [
        { who: '阿吉', tx: '五个人。' },
        { who: '小满', tx: '五个。' },
        { who: '阿吉', tx: '他们早上还在搬货。' },
        { who: '云掌柜', tx: '早上还在，下午就不在了。这条街上是这么算的。' },
        { who: '旁白', tx: '笔搁在名单上，墨还没干。' },
        { who: '彭叔', tx: '（把账册放下）我那本，记了十六年。' },
        { who: '彭叔', tx: '今天翻到最后一页，是自己的名字。' },
        { who: '小满', tx: '彭叔，我……' },
        { who: '彭叔', tx: '（摆手）不用。你先把账算完。' },
        { who: '旁白', tx: '他出去的时候，把门帘掀得很高，像怕蹭到什么人似的。' },
        { who: '阿吉', tx: '苗管事那批货，是谁在跟。' },
        { who: '云掌柜', tx: '（停了一下）刚才走的那两个。' },
        { who: '阿吉', tx: '那……' },
        { who: '云掌柜', tx: '名单是账房写的。账房只数工钱。' },
        { who: '旁白', tx: '墨墨跳上桌，把名单上的一个名字踩住了。你没挪开它。' },
        { who: '小满', tx: '（很轻）我知道。' }
      ],
      close: [
        { who: '阿吉', tx: '（第二天早上）苗管事没来。' },
        { who: '小满', tx: '货呢。' },
        { who: '阿吉', tx: '退回来了。连老客户那批，也退了。' },
        { who: '云掌柜', tx: '跟着谁走的。' },
        { who: '阿吉', tx: '跟着昨天走的那两个人。' },
        { who: '旁白', tx: '名单上第五个名字底下，账房补了一行小字：客户带走两户。' },
        { who: '阿吉', tx: '（突然）小满。' },
        { who: '小满', tx: '嗯。' },
        { who: '阿吉', tx: '我们是不是坏人。' },
        { who: '旁白', tx: '铺子里很安静。秤上的灰被风吹起来一点。' },
        { who: '小满', tx: '我不是。' },
        { who: '阿吉', tx: '那为什么。' },
        { who: '云掌柜', tx: '（把算盘合上）因为账上只写省了多少，不写谁走了。' },
        { who: '小满', tx: '（很久）我要把舅舅从那本坏账上划掉。划不掉，我就先别学坏人那一套。' },
        { who: '旁白', tx: '阿吉没听懂后半句。他只记住了前半句——那本账，还在。' },
        { who: '旁白', tx: '码头那边，塔又长高了一层。' }
      ]
    },

    {
      n: 17,
      ch: 6,
      kicker: '第 十 七 夜 · 旧 账 巷',
      title: '培训先停',
      boss: '冗员塔 · 断梯',
      bossSub: '你停了培训，它就把返工砌成新的一级',
      sub: '省下的是一笔钱，多出来的是每一单都要再付的一次。',
      hp: 98, guard: 0.18, maxTurn: 4,
      goal: '省下的培训费别赔在返工里；这一夜做完，抽屉至少厚 240 文',
      goalTest: function (cash, cred, s) { return cash - s.startCash >= 240; },
      goalFail: '培训停了，返工没停。这一夜白熬。',
      mix: { must: ['T17'], alt: 2, echo: 1 },
      reward: 1400,
      cost: 1500,
      costNote: '返工的料钱、加班的饭钱，还有那张被折起来的培训纸。省下来的六串，最后都从这儿出。',
      rent: 0,
      open: [
        { who: '阿吉', tx: '（抱着一摞退货进门）这批又返工了。' },
        { who: '小满', tx: '昨天不是刚教过。' },
        { who: '阿吉', tx: '教的人是昨天走的那两个。' },
        { who: '旁白', tx: '新来的人把手举着，不知道往哪儿放。' },
        { who: '账房', tx: '（递上一张纸）培训这笔，一个月六串。' },
        { who: '账房', tx: '停了，马上省一笔。' },
        { who: '云掌柜', tx: '（看着退货）先算算返工。' },
        { who: '账房', tx: '返工是后头的事。省下的是眼前的。' },
        { who: '阿吉', tx: '那……停不停。' },
        { who: '小满', tx: '（拿起笔）先停一个月。' },
        { who: '旁白', tx: '那张教人怎么干活的纸，被折起来塞进抽屉。' },
        { who: '阿吉', tx: '那新手怎么办。' },
        { who: '云掌柜', tx: '他说，先干着，干着就会了。' },
        { who: '阿吉', tx: '上回也是这么说的。' },
        { who: '旁白', tx: '塔身晃了一下，掉下来一块砖。砖上写着「返工」两个字。' },
        { who: '小满', tx: '（把笔搁下）我倒要看看，省下这六串，最后剩什么。' }
      ],
      betSpec: { base: 'T17', who: '云掌柜', q: '停培训一个月省六串。可新手返工多了四次，一次赔两串。这一停，是省还是赔？', make: b17 },
      calm: [
        { who: '阿吉', tx: '今天又返工四次。' },
        { who: '云掌柜', tx: '一次赔多少。' },
        { who: '阿吉', tx: '两串。' },
        { who: '小满', tx: '四次，八串。' },
        { who: '云掌柜', tx: '省下六串，赔进去八串。' },
        { who: '阿吉', tx: '那不就等于……' },
        { who: '小满', tx: '亏两串。' },
        { who: '旁白', tx: '抽屉里那六串还在原地，旁边多了八串的窟窿。' },
        { who: '云掌柜', tx: '上回你砍人之前，该算客户没算。' },
        { who: '云掌柜', tx: '这回你停培训之前，该算返工没算。' },
        { who: '小满', tx: '同一个毛病。' },
        { who: '云掌柜', tx: '同一只手。它不写字，它划字。' },
        { who: '旁白', tx: '墨墨把抽屉里那张折起来的纸扒出来，推到你跟前。' },
        { who: '阿吉', tx: '（小声）那……还开不开培训。' },
        { who: '小满', tx: '（把纸重新摊开）开。先补上这四次。' },
        { who: '旁白', tx: '塔上的砖掉得慢了一点。它开始长别的了。' }
      ],
      close: [
        { who: '阿吉', tx: '（跑进来）货交不了了。' },
        { who: '小满', tx: '还差多少。' },
        { who: '阿吉', tx: '不是差多少。是没人肯干。' },
        { who: '旁白', tx: '桌上摊着一张纸，上头没有人名，只有一串空位。' },
        { who: '云掌柜', tx: '工钱没少，人怎么不肯干。' },
        { who: '阿吉', tx: '干多干少一个样，谁还卖力。' },
        { who: '小满', tx: '那你想怎样。' },
        { who: '阿吉', tx: '（犹豫）有人说……把死工钱改成按单算。多干多得。' },
        { who: '云掌柜', tx: '（抬眼）谁说的。' },
        { who: '阿吉', tx: '门口那个姓薛的。他说他那儿就这么干。' },
        { who: '旁白', tx: '薛渡站在门外，没进来，只把伞收了收。' },
        { who: '薛渡', tx: '（隔着门帘）我这法子，救过好几家快散的铺子。' },
        { who: '小满', tx: '救完了，人呢。' },
        { who: '薛渡', tx: '（笑）人跟着单子走。单子多的地方，人自己就来了。' },
        { who: '旁白', tx: '你看着那张空位表。塔又长了一层，这一层的砖是「人心」。' },
        { who: '小满', tx: '（很轻）先把培训补完。别的，明天再说。' }
      ]
    },

    {
      n: 18,
      ch: 6,
      kicker: '第 十 八 夜 · 码 头',
      title: '多干多得',
      boss: '冗员塔 · 顶层',
      bossSub: '塔顶没有砖，站着的是你自己',
      sub: '秤还是那杆秤，砝码被人换过了。',
      hp: 141, guard: 0.18, maxTurn: 6,
      goal: '换砝码之前先看秤；这一夜做完，抽屉至少厚 240 文',
      goalTest: function (cash, cred, s) { return cash - s.startCash >= 240; },
      goalFail: '工钱改成按单算，人走了，账也带走了。',
      mix: { must: ['T18'], alt: 2, echo: 1 },
      reward: 1600,
      cost: 1700,
      costNote: '按单算的钱看着少，可跑远的没人去、客户册子被人带走。这一夜的成本，不在工资表上。',
      rent: 0,
      open: [
        { who: '旁白', tx: '（码头边，塔已经顶到货棚）' },
        { who: '薛渡', tx: '（把一张纸摊在箱子上）按单算钱，多干多得。' },
        { who: '小满', tx: '原来一份工钱，养一个人。' },
        { who: '薛渡', tx: '那是养懒人的钱。' },
        { who: '云掌柜', tx: '改成按单，人就得抢着干。' },
        { who: '阿吉', tx: '那没单子的时候呢。' },
        { who: '薛渡', tx: '没单子，说明他没本事。' },
        { who: '旁白', tx: '他说得很顺，像这句话在别处已经说过很多遍。' },
        { who: '小满', tx: '（看着那张纸）一份工钱三串，一单一串。' },
        { who: '薛渡', tx: '做三单，他就拿三串。谁也不吃亏。' },
        { who: '阿吉', tx: '上个月他做了两单。' },
        { who: '薛渡', tx: '那他这个月多做一单就是了。' },
        { who: '云掌柜', tx: '（把笔递过来）你签。' },
        { who: '旁白', tx: '笔尖落下去的时候，塔顶那层没有砖，只有一个空位。' },
        { who: '小满', tx: '（抬头）我要把舅舅从那本坏账上划掉——可这字一签，账上又多一笔。' },
        { who: '旁白', tx: '你还是签了。' }
      ],
      betSpec: { base: 'T18', who: '云掌柜', q: '一份死工钱三串改成每成一单给一串。这个月他做了两单——是省了，还是留不住人？', make: b18 },
      calm: [
        { who: '阿吉', tx: '这个月，老陈只挑近的单子做。' },
        { who: '小满', tx: '远的单子呢。' },
        { who: '阿吉', tx: '没人接。' },
        { who: '云掌柜', tx: '一份工钱的时候，远的单子也有人跑。' },
        { who: '阿吉', tx: '现在按单算，远的近的都是一个价。' },
        { who: '小满', tx: '那谁还跑远的。' },
        { who: '旁白', tx: '秤上的砝码被换过了。看着还是那杆秤，称出来的数轻了。' },
        { who: '阿吉', tx: '老陈昨天没来。' },
        { who: '小满', tx: '他做了几单。' },
        { who: '阿吉', tx: '一单。按新法子，他拿一串。' },
        { who: '云掌柜', tx: '原来三串，现在一串。' },
        { who: '阿吉', tx: '他家里三口人。' },
        { who: '旁白', tx: '你把那本记工钱的册子翻到最后一页。那一栏空着，没有名字。' },
        { who: '小满', tx: '（很久）省下的那一串，在他那里是一顿饭。' },
        { who: '云掌柜', tx: '在你这里，是一串。' },
        { who: '旁白', tx: '墨墨跳上秤盘。秤杆往空的那头沉下去，一直没回平。' }
      ],
      close: [
        { who: '阿吉', tx: '（冲进来）老陈走了。' },
        { who: '小满', tx: '去哪了。' },
        { who: '阿吉', tx: '薛渡那儿。他走的时候，把柜上那本客户册子带走了。' },
        { who: '云掌柜', tx: '（站起来）那本册子记着谁欠我们钱。' },
        { who: '旁白', tx: '当天下午，薛渡派人送来一张纸。纸上没有威胁，只有一句「按合同办」。' },
        { who: '薛渡', tx: '（在门外，隔着帘子）你那份纸，写得挺清楚。' },
        { who: '小满', tx: '哪一份。' },
        { who: '薛渡', tx: '你签的那个「走个形式」。' },
        { who: '旁白', tx: '你想起那张纸。你签的时候，只看了最后一行的数。' },
        { who: '阿吉', tx: '我们是不是坏人。' },
        { who: '小满', tx: '（停了很久）我以前说不是。' },
        { who: '阿吉', tx: '现在呢。' },
        { who: '小满', tx: '现在我不知道。我只知道账还没划完。' },
        { who: '云掌柜', tx: '（把秤擦干净）舅舅那笔，先放着。' },
        { who: '旁白', tx: '塔顶站着的那个人，影子一直铺到码头上。你省下的每一串，都变成了薛渡手里的一张牌。' },
        { who: '旁白', tx: '巷口有张新的告示，墨还没干——下一段路，是灰账法院。' }
      ]
    }
  ,

    {
      n: 19,
      ch: 7,
      kicker: '第 十 九 夜 · 灰 账',
      title: '两本账',
      boss: '灰账判官 · 朱书吏',
      bossSub: '他不听你说什么，只翻账上写了什么',
      sub: '一本给翻，一本真的。差的那四十串，哪本都不肯认。',
      hp: 104, guard: 0.20, maxTurn: 4,
      goal: '账只能留一本真的；这一夜做完，抽屉至少厚 80 文',
      goalTest: function (cash, cred, s) { return cash - s.startCash >= 80; },
      goalFail: '两本账做完了，给人看的那本没露破绽，可抽屉没厚起来。',
      mix: { must: ['T19'], alt: 2, echo: 0 },
      reward: 1400,
      cost: 1500,
      costNote: '递状的、打点的、翻账人的饭钱。查一趟账，进也花钱，出也花钱。',
      rent: 0,
      open: [
        { who: '阿吉', tx: '（跑进来）门口两个人，一个拿纸，一个拿算盘。' },
        { who: '小满', tx: '拿纸的先说。' },
        { who: '薛渡', tx: '（把纸拍在柜台上）你答应过的事，没办到。' },
        { who: '小满', tx: '哪一件。' },
        { who: '薛渡', tx: '（笑）你心里清楚。这张纸，我递到官家去了。' },
        { who: '旁白', tx: '拿算盘那个一直没出声。他把算盘搁下，拨了三下。' },
        { who: '朱书吏', tx: '（终于开口）我不是来听你们吵的。' },
        { who: '朱书吏', tx: '我来翻账。' },
        { who: '阿吉', tx: '（小声）翻账干什么。' },
        { who: '朱书吏', tx: '（翻账簿）钱从哪进，到哪去，我要一条线。' },
        { who: '云掌柜', tx: '（把另一本账簿放柜台上）那这本，您也看看。' },
        { who: '旁白', tx: '两本账簿，封皮一模一样。一本厚，一本薄。' },
        { who: '掮客', tx: '（凑过来，压低声）这点钱，走小账就行。谁还一本账到底啊。' },
        { who: '小满', tx: '我舅舅的名字，还压在那本坏账册子上。我不能让这本新账，再添一个。' },
        { who: '云掌柜', tx: '（看了她一眼）先把眼前这本翻完。' },
        { who: '旁白', tx: '朱书吏的手，停在两本账簿中间。他还没决定翻哪一本。' }
      ],
      betSpec: { base: 'T19', who: '云掌柜', q: '一笔一百串的生意走了小账，给翻的那本上只记了六十串。查起来，你是少赚了，还是少报了？', make: b19 },
      calm: [
        { who: '阿吉', tx: '两本账……' },
        { who: '小满', tx: '一本记六十，一本记一百。' },
        { who: '阿吉', tx: '那到底赚了多少。' },
        { who: '云掌柜', tx: '赚了一百。六十是给翻账的人看的。' },
        { who: '阿吉', tx: '那四十串呢。' },
        { who: '云掌柜', tx: '四十串没丢，它没写在给人看的那本上。' },
        { who: '旁白', tx: '算盘珠子被拨回原位。三下，又三下。' },
        { who: '小满', tx: '查出来，那四十串算什么。' },
        { who: '云掌柜', tx: '算你没报。赚了，可没说。查出来得补回去。' },
        { who: '阿吉', tx: '补多少。' },
        { who: '云掌柜', tx: '先别管多少。记住：它不是你少赚的，是你没敢记的。' },
        { who: '旁白', tx: '墨墨跳上柜台，卧在两本账簿中间。厚的那本被它压住一角。' },
        { who: '小满', tx: '那本坏账册子上，我舅舅的名字，也是「没说清」三个字。' },
        { who: '云掌柜', tx: '（把算盘推正）所以，别再添一本。' }
      ],
      close: [
        { who: '朱书吏', tx: '（合上账簿）这本上，「本钱」一栏空着。' },
        { who: '小满', tx: '空着怎么了。' },
        { who: '朱书吏', tx: '你做了一百串的生意，本钱在哪。账上答不上来。' },
        { who: '云掌柜', tx: '（不说话）' },
        { who: '掮客', tx: '（又凑上来）本钱填不上？好办。找点票，冲一下就有了。' },
        { who: '小满', tx: '什么票。' },
        { who: '掮客', tx: '（笑）大家都这么干。纸上的本钱，谁真去数啊。' },
        { who: '旁白', tx: '他说完就走了，袖口带起一点灰。柜台上多了一张纸条，没写名字，只有一个「票」字。' },
        { who: '阿吉', tx: '这人是谁。' },
        { who: '云掌柜', tx: '卖纸的。' },
        { who: '小满', tx: '本钱填不上，会怎样。' },
        { who: '朱书吏', tx: '（在门口回头）填不上，这本账就不真。不真的账，我不看第二眼——直接上报。' },
        { who: '旁白', tx: '门帘落下来。两本账簿还摊着，厚的那本，「本钱」一栏白着一个角。' },
        { who: '小满', tx: '（低声）我不能让舅舅的名字，再连一张这样的纸。' }
      ]
    },

    {
      n: 20,
      ch: 7,
      kicker: '第 二 十 夜 · 灰 账',
      title: '找点票冲',
      boss: '灰账判官 · 朱书吏',
      bossSub: '他把三张纸摆在一起，等它们自己露出破绽',
      sub: '一张纸填上了本钱，也把三条线拧成了死结。',
      hp: 98, guard: 0.20, maxTurn: 4,
      goal: '填本钱别把三条线拧成死结；这一夜做完，抽屉至少厚 240 文',
      goalTest: function (cash, cred, s) { return cash - s.startCash >= 240; },
      goalFail: '本钱填上了，纸也买了，查账的人却顺着那条线摸了过来。',
      mix: { must: ['T20'], alt: 2, echo: 1 },
      reward: 1500,
      cost: 1600,
      costNote: '买纸的钱、牵线的钱、把三样纸对齐的钱。纸不贵，贵的是纸后头那个念头。',
      rent: 0,
      open: [
        { who: '旁白', tx: '第二回来，柜台上那本「本钱」空着的账，被人填满了。' },
        { who: '朱书吏', tx: '（翻账）本钱有了。合同、纸、钱，三样都对得上。' },
        { who: '小满', tx: '（松了口气）' },
        { who: '云掌柜', tx: '（没松）对得太上了。' },
        { who: '朱书吏', tx: '（抬眼）什么意思。' },
        { who: '云掌柜', tx: '真的账，合同和钱中间总差几天。这三样，同一天，同一个数，一笔不差。' },
        { who: '掮客', tx: '（在门外笑着进来）那是人家做事齐整。' },
        { who: '小满', tx: '你又来了。' },
        { who: '掮客', tx: '（把一张纸推过来）上回说的，找点票冲。一百串的纸，你掏一点点，账上就多一百串本钱。人家还说，能省一成三。' },
        { who: '阿吉', tx: '掏一点点，就多一百串？' },
        { who: '掮客', tx: '（笑）纸嘛。' },
        { who: '旁白', tx: '那张纸很薄。薄到能透出后头的字——是另一家铺子的名字。' },
        { who: '朱书吏', tx: '（把三样并排放好）我不看纸好不好看。我看三样能不能对到一处。' },
        { who: '小满', tx: '我舅舅当年，也就是在一张这样的纸上，签了字。' },
        { who: '云掌柜', tx: '买了这张纸，合同是本店的，钱是别处的，纸是第三家的。三条线，从此对不到一处。' },
        { who: '旁白', tx: '小满还是把那张纸，收进了抽屉。' }
      ],
      betSpec: { base: 'T20', who: '云掌柜', q: '买一百串的纸，人家说能省十三串。可查实了，这十三串要吐回去，还得再罚五串，账上留个记号。这一步，你省的是什么钱？', make: b20 },
      calm: [
        { who: '阿吉', tx: '一百串的纸，省十三串，怎么后来又多掏了。' },
        { who: '云掌柜', tx: '那十三串不是省下的，是借的。' },
        { who: '阿吉', tx: '借的？' },
        { who: '云掌柜', tx: '查出来，十三串吐回去，再加五串罚的。等于你多掏五串，还落个记号。' },
        { who: '小满', tx: '借的，要还，还会更多。' },
        { who: '阿吉', tx: '那人家说的「大家都这样」呢。' },
        { who: '云掌柜', tx: '大家都这样，查起来也是一个个查。轮到你，没人替你分。' },
        { who: '旁白', tx: '朱书吏把三张纸并排摆着。合同、钱、那张纸。三张纸的角，怎么也对不齐。' },
        { who: '小满', tx: '那张旧账上，舅舅的名字旁边，也夹着一张这样的纸。' },
        { who: '云掌柜', tx: '（看了她一眼）先算清眼前这张。' },
        { who: '旁白', tx: '墨墨用爪子把那张纸往桌沿推。纸角翘起来，露出背面另一个铺子的印。' },
        { who: '阿吉', tx: '这印是干什么的。' },
        { who: '云掌柜', tx: '证明这张纸，不是这儿出来的。' },
        { who: '小满', tx: '可它已经在我抽屉里了。' }
      ],
      close: [
        { who: '朱书吏', tx: '（翻过一页）本钱这一页，算平了。' },
        { who: '小满', tx: '那……' },
        { who: '朱书吏', tx: '（翻到下一页）现在看用工。' },
        { who: '阿吉', tx: '用工有什么好看的。' },
        { who: '朱书吏', tx: '钱从哪出去，也有一条线。工资表上写多少，就该出去多少。' },
        { who: '云掌柜', tx: '（把工资表抽出来）' },
        { who: '朱书吏', tx: '（一行行往下看）十个人，每人写的是……三串。' },
        { who: '小满', tx: '（顿了一下）三串。' },
        { who: '朱书吏', tx: '这三个字，写得很齐。齐得像刚买的纸。' },
        { who: '旁白', tx: '那本工资表被翻到发亮，纸边起了毛。上头十行「三串」，像十张一样的脸。' },
        { who: '阿吉', tx: '三串怎么了，我们一直写三串啊。' },
        { who: '云掌柜', tx: '（很轻）一直写，不等于一直对。' },
        { who: '朱书吏', tx: '（合上账）明天，把每个人工钱的实数带来。' },
        { who: '小满', tx: '（低声）那张旧账上舅舅的名字，我迟早要划掉。可我得先把眼前这本对清楚。' }
      ]
    },

    {
      n: 21,
      ch: 7,
      kicker: '第 二 十 一 夜 · 灰 账',
      title: '按最低交',
      boss: '灰账判官 · 朱书吏',
      bossSub: '他不问你赚了多少，只问名册上那三个字是谁',
      sub: '补到最后，账上翻出一张旧纸。签名的地方，他不敢念。',
      hp: 145, guard: 0.20, maxTurn: 6,
      goal: '补到最后别翻出旧纸；这一夜做完，抽屉至少厚 240 文',
      goalTest: function (cash, cred, s) { return cash - s.startCash >= 240; },
      goalFail: '补的钱加上罚的钱，抽屉空了。名字查到了，你却笑不出来。',
      mix: { must: ['T21'], alt: 2, echo: 1 },
      reward: 1700,
      cost: 1800,
      costNote: '补上去的钱、罚的钱，还有那张旧账上再也补不回来的东西。',
      rent: 0,
      open: [
        { who: '旁白', tx: '灰账法院的正堂，比铺子冷。朱书吏坐在案后，案上摊着那本工资表。' },
        { who: '朱书吏', tx: '十个人，工钱写三串，实数五串。差的两串，是「该交没交」的那份。' },
        { who: '小满', tx: '大家都按最低的写。' },
        { who: '朱书吏', tx: '（不抬头）大家都，不是你。' },
        { who: '阿吉', tx: '（小声）按最低写，能省多少啊。' },
        { who: '云掌柜', tx: '每人每月省两串。十个人，半年，一百二十串。' },
        { who: '旁白', tx: '案上的算盘响了一串。数落定了，谁也没再说话。' },
        { who: '朱书吏', tx: '查实了，按五串补。一百二十串，一串不少吐回去，再加罚的。' },
        { who: '小满', tx: '（没接话）' },
        { who: '朱书吏', tx: '（翻到最后一页，停住了）等一下。' },
        { who: '旁白', tx: '那一页不是工资表，是一张更旧的纸，边都黄了。' },
        { who: '朱书吏', tx: '这一笔，担保人签了字。' },
        { who: '小满', tx: '（凑近）谁。' },
        { who: '朱书吏', tx: '（把那张纸转过来，对着她）你自己看。' },
        { who: '旁白', tx: '纸角上三个字。小满认得——那是她娘的字。' }
      ],
      betSpec: { base: 'T21', who: '云掌柜', q: '工钱实数五串，按最低的三串记，每人每月省两串。十个人、半年，账上省了多少？查实了按五串补回来，又省下多少？', make: b21 },
      calm: [
        { who: '阿吉', tx: '那张纸……签的是谁。' },
        { who: '小满', tx: '（很久）我娘。' },
        { who: '阿吉', tx: '我……' },
        { who: '云掌柜', tx: '（把算盘推到一边）先算账。' },
        { who: '小满', tx: '算什么账。' },
        { who: '云掌柜', tx: '这张旧单子，谁签的字，谁就该补。可签字的，不是欠钱的人。' },
        { who: '小满', tx: '是我舅舅替她还的。还了一辈子。' },
        { who: '旁白', tx: '那张黄纸被摆在案上。三个字压在旧墨里，压了很多年。' },
        { who: '朱书吏', tx: '（低声）这笔账，我翻到过。签字的和欠钱的，从来不是一个人。' },
        { who: '小满', tx: '那为什么名字钉在舅舅身上。' },
        { who: '云掌柜', tx: '因为签字的人不在了。名册上，总得留一个名字。' },
        { who: '旁白', tx: '墨墨跳上案，卧在那张黄纸旁边。它没碰那三个字。' },
        { who: '小满', tx: '（把纸按住）这个名字，我来划。' },
        { who: '云掌柜', tx: '你划得掉吗。' },
        { who: '小满', tx: '我不知道。可我不能让它再留着。' }
      ],
      close: [
        { who: '旁白', tx: '堂下脚步声。沈砚进来，手里拿着一张纸。' },
        { who: '沈砚', tx: '这笔账，我作证。' },
        { who: '朱书吏', tx: '你作证，对你自己没好处。' },
        { who: '沈砚', tx: '（把纸放下）我知道。' },
        { who: '小满', tx: '沈砚……' },
        { who: '沈砚', tx: '（不回头）旧单子的事，我当年在场。签字的时候，我也在场。' },
        { who: '旁白', tx: '他把袖口整了整。那个位子，他坐了很多年。说完这句，位子就没了。' },
        { who: '阿吉', tx: '你不要那个位子了？' },
        { who: '沈砚', tx: '（很平）位子是我自己的账。这张纸，是你的。' },
        { who: '朱书吏', tx: '（收起那张黄纸）这张纸，够了。' },
        { who: '旁白', tx: '堂上安静下来。案上那本账翻到了最后一页，再没有下一页。' },
        { who: '霍廷', tx: '（在门口，一直没进来）账查完了？' },
        { who: '小满', tx: '（回头）你是谁。' },
        { who: '霍廷', tx: '（把一张请帖放在门槛上）总账塔的霍廷。查完了，上来一趟。' },
        { who: '旁白', tx: '请帖上没写日期。门帘落下时，那张黄纸已经不在案上——它跟着朱书吏走了，可那三个字，留在了小满眼里。' },
        { who: '小满', tx: '（很轻）名字查到了。签字的是我娘。舅舅替她背了一辈子。' }
      ]
    }
  ,

    {
      n: 22,
      ch: 8,
      kicker: '第 二 十 二 夜 · 总 账 塔',
      title: '只看一页',
      boss: '霍廷 · 总账塔',
      bossSub: '他不是怪，是人。他不改数字，只让你看一页',
      sub: '账能骗人，因为它只让你看它想让你看的那页。',
      hp: 103, guard: 0.20, maxTurn: 5,
      goal: '别只信它翻给你的那页；这一夜做完，抽屉至少厚 80 文',
      goalTest: function (cash, cred, s) { return cash - s.startCash >= 80; },
      goalFail: '一页账看到底，抽屉没厚起来。你看懂了，钱没多。',
      mix: { must: ['T22'], alt: 2, echo: 0 },
      reward: 1500,
      cost: 1600,
      costNote: '上塔的鞋底钱、给守塔人的茶钱。看账不要钱，可你为看这一页，把铺子交给阿吉照看了一整夜。',
      rent: 0,
      open: [
        { who: '旁白', tx: '总账塔没有窗。霍廷坐在长桌一头，桌上只摊着一页账。' },
        { who: '霍廷', tx: '（把那页推过来）坐。你娘替你舅舅签的那笔，我能压下去。' },
        { who: '小满', tx: '凭什么。' },
        { who: '霍廷', tx: '凭你先看一页账。看完，你再决定要不要问我要那笔。' },
        { who: '沈砚', tx: '（站在门边，没进来）小满，我作过证了。剩下的，你自己走。' },
        { who: '阿吉', tx: '（小声）霍先生……' },
        { who: '云掌柜', tx: '（拉住阿吉）让他看。' },
        { who: '小满', tx: '（低头看）这一页写着，今年赚了一百串。' },
        { who: '霍廷', tx: '一百串。白纸黑字。你舅舅那点事，在这页上连个墨点都不算。' },
        { who: '小满', tx: '这一百串，在哪儿。' },
        { who: '霍廷', tx: '（笑）在账上。' },
        { who: '小满', tx: '我问的是抽屉。' },
        { who: '霍廷', tx: '（把茶推过来）年轻人，先学会看一页，再学会问下一句。' },
        { who: '旁白', tx: '那一页很干净。干净得看不出钱是从哪儿进来的，也看不出它有没有进来。' },
        { who: '小满', tx: '我要把舅舅的名字从那本名册上划掉。划掉之后，我就不用再听人拿这页纸跟我讲道理。' },
        { who: '霍廷', tx: '（点头）那就先把这页看明白。' }
      ],
      betSpec: { base: 'T22', who: '云掌柜', q: '霍廷只让你看那一页，上面写着今年赚了一百串。可这一页的钱，真进抽屉的有多少？', make: b22 },
      calm: [
        { who: '阿吉', tx: '一百串。那咱们是不是……有钱了？' },
        { who: '云掌柜', tx: '你把那页翻过来。' },
        { who: '阿吉', tx: '（翻）背面是空的。' },
        { who: '云掌柜', tx: '账不是一张纸。这一页说赚了多少，得有另一页说钱在哪儿，再一页说它动没动。' },
        { who: '小满', tx: '另外两页呢。' },
        { who: '霍廷', tx: '（不接话，低头喝茶）' },
        { who: '云掌柜', tx: '他只翻一页给你，不是因为只有一页。' },
        { who: '小满', tx: '是因为另外两页，我一看就懂了。' },
        { who: '旁白', tx: '你把那页按在桌上，等他翻第二页。他没翻。' },
        { who: '阿吉', tx: '那这一百串到底算不算数。' },
        { who: '云掌柜', tx: '算数。可它算的是「该给你」，不是「已经给你」。' },
        { who: '小满', tx: '该给和已给，差一个抽屉。' },
        { who: '云掌柜', tx: '差一个抽屉，就是差一整条街的货款。' },
        { who: '旁白', tx: '霍廷终于抬起眼。他看你的样子，不像看对手，像看一个终于问对问题的学生。' },
        { who: '小满', tx: '把另外两页也拿来。我不看一页。' }
      ],
      close: [
        { who: '霍廷', tx: '（起身，走到书架前，抽出一沓）好。你不看一页，那我给你看一笔大的。' },
        { who: '小满', tx: '什么。' },
        { who: '霍廷', tx: '（把那沓放下）我去年买下一间铺子。账上记着，它现在是我的了。' },
        { who: '阿吉', tx: '买铺子好啊。' },
        { who: '云掌柜', tx: '（翻了两下，停住）买它花了多少。' },
        { who: '霍廷', tx: '两百串。' },
        { who: '云掌柜', tx: '它自己值多少。' },
        { who: '霍廷', tx: '（笑）这个，你明天再看。' },
        { who: '小满', tx: '你今天翻一页给我，明天又藏半句。' },
        { who: '霍廷', tx: '不是藏。是怕你一次性看太多，就不想坐下谈了。' },
        { who: '旁白', tx: '那沓纸上盖着印，印下面压着一个价。价很大，纸很新，新得像刚印出来。' },
        { who: '霍廷', tx: '你舅舅的名字，我还留着。等你把这笔也看明白，我们再谈划掉的事。' },
        { who: '小满', tx: '我偏要现在谈。' },
        { who: '霍廷', tx: '（把茶盏收回）明天。年轻人，账要一夜一夜地看。' },
        { who: '旁白', tx: '塔上的灯灭了一盏。那沓纸留在桌上，两百串的价，在暗处发白。' }
      ]
    },

    {
      n: 23,
      ch: 8,
      kicker: '第 二 十 三 夜 · 总 账 塔',
      title: '以后都是资产',
      boss: '霍廷 · 总账塔',
      bossSub: '他不吓唬你，只把买贵了那笔，说成以后值钱',
      sub: '多付出去的钱，挂上个名字，就真能当钱花吗。',
      hp: 103, guard: 0.17, maxTurn: 6,
      goal: '挂上名字的支出也还是支出；这一夜做完，抽屉至少厚 80 文',
      goalTest: function (cash, cred, s) { return cash - s.startCash >= 80; },
      goalFail: '那笔多付的钱你看穿了，可这一夜做完，抽屉还是没厚。',
      mix: { must: ['T23'], alt: 2, echo: 1 },
      reward: 1600,
      cost: 1700,
      costNote: '抄那沓买铺子的旧纸要纸墨钱，塔里的灯油钱。看明白一笔账，也要花一夜的工夫。',
      rent: 0,
      open: [
        { who: '旁白', tx: '第二夜，塔上那盏灯又亮了。桌上还是那沓纸，价还是两百串。' },
        { who: '霍廷', tx: '（开门见山）你昨天说，不看一页。那我今天多给你看半页。' },
        { who: '小满', tx: '我把那一页看穿了。赚的一百串没进抽屉。' },
        { who: '霍廷', tx: '（点头，像夸学生）好。那你看这半页——我花两百串，买下这间铺子。' },
        { who: '阿吉', tx: '两百串买一间铺子，那得很大。' },
        { who: '云掌柜', tx: '（翻纸）它自己值多少。' },
        { who: '霍廷', tx: '八十串。' },
        { who: '阿吉', tx: '那……多出来的一百二十串呢？' },
        { who: '霍廷', tx: '（很平稳）记在账上。叫「以后都是资产」。' },
        { who: '小满', tx: '多付了一百二十串，就因为它挂着「资产」两个字，它就不是花掉的？' },
        { who: '霍廷', tx: '它明天还在。铺子还在。这叫买下来了。' },
        { who: '旁白', tx: '他把「买下来了」说得很慢，像长辈教一句颠扑不破的道理。' },
        { who: '小满', tx: '铺子在。可那一百二十串，不在了。' },
        { who: '霍廷', tx: '（笑）你又要问抽屉。' },
        { who: '小满', tx: '我就问抽屉。它每年给我生出一文钱吗？' }
      ],
      betSpec: { base: 'T23', who: '云掌柜', q: '霍廷花两百串买下只值八十串的铺子，多付的一百二十串挂在账上。那一百二十串，每年给你生出现钱吗？', make: b23 },
      calm: [
        { who: '阿吉', tx: '一百二十串……铺子值八十，他给两百。' },
        { who: '云掌柜', tx: '多的那一百二十，买的是什么。' },
        { who: '小满', tx: '（想了很久）买的是「这间铺子以后会值钱」这句话。' },
        { who: '云掌柜', tx: '话不生钱。' },
        { who: '霍廷', tx: '（在旁边，不急）话不生钱，可铺子生。明年它就把钱赚回来。' },
        { who: '小满', tx: '赚回来的钱，是那八十串的铺子赚的，还是一百二十串的话赚的。' },
        { who: '霍廷', tx: '（顿了一下）' },
        { who: '旁白', tx: '这是他头一回没有立刻接上话。' },
        { who: '阿吉', tx: '那……一百二十串就白花了？' },
        { who: '云掌柜', tx: '不是白花。是花出去了，还没回来。它挂在那儿，像一笔记着的账。' },
        { who: '小满', tx: '记着的账，早晚要划掉。' },
        { who: '霍廷', tx: '（终于开口）划掉那一笔，账上就少一百二十串。你舍得？' },
        { who: '小满', tx: '不是我舍得不舍得。是它本来就不在抽屉里。' },
        { who: '旁白', tx: '霍廷看着你，看了很久。他没有生气，反而像在确认什么。' },
        { who: '云掌柜', tx: '（很轻）他不是在跟你吵。他在看你敢不敢认。' }
      ],
      close: [
        { who: '霍廷', tx: '（站起来，把塔里的灯全点亮）好。两页你都看穿了。' },
        { who: '小满', tx: '还有第三页我没要。' },
        { who: '霍廷', tx: '（笑）你不用要了。今天我摊给你看。' },
        { who: '旁白', tx: '灯一盏一盏亮起来。满屋子的账，纸挨着纸，价压着价。' },
        { who: '霍廷', tx: '这塔里的账，一大半不是跟外人做的。' },
        { who: '阿吉', tx: '不是外人，是谁。' },
        { who: '霍廷', tx: '自己人。甲号铺卖给乙号铺，乙号铺又卖回给甲号铺。' },
        { who: '小满', tx: '钱转一圈，还是那些钱。' },
        { who: '霍廷', tx: '（很平静）可账上，转一圈就多一笔收入。转十圈，就多十笔。' },
        { who: '云掌柜', tx: '全城的钱，一分没多。' },
        { who: '霍廷', tx: '没多。可账好看。城看着就繁华。' },
        { who: '小满', tx: '繁华是账上的，日子是抽屉里的。' },
        { who: '霍廷', tx: '（看着你，像长辈看一个终于长大的孩子）你都看到了。那明天，你得替这座城做个决定。' },
        { who: '小满', tx: '我？' },
        { who: '霍廷', tx: '这塔，迟早要有人接。看你接不接。' },
        { who: '旁白', tx: '灯全亮着。你第一次发现，这座塔里没有一扇窗能通向外面——除了那道你走上来的门。' }
      ]
    },

    {
      n: 24,
      ch: 8,
      kicker: '第 二 十 四 夜 · 总 账 塔',
      title: '左手倒右手',
      boss: '霍廷 · 总账塔',
      bossSub: '他把两条路摆在你面前，像摆两本一样厚的账',
      sub: '全季终。这一夜，轮到你决定这座城的账怎么记。',
      hp: 78, guard: 0.20, maxTurn: 8,
      goal: '这座城的账怎么记由你定；这一夜做完，抽屉至少厚 80 文',
      goalTest: function (cash, cred, s) { return cash - s.startCash >= 80; },
      goalFail: '城里的账看透了，这一夜做完，抽屉没厚起来。',
      mix: { must: ['T24'], alt: 2, echo: 1 },
      reward: 1800,
      cost: 1900,
      costNote: '塔顶的灯全点着，灯油烧了一夜。大彭的车停在门口，车钱也该结了。',
      rent: 0,
      open: [
        { who: '旁白', tx: '第三夜。霍廷把塔顶的门打开，第一次让你看见门外的城。' },
        { who: '霍廷', tx: '你昨天算出那一百二十串是空的。今天我把话摊开。' },
        { who: '小满', tx: '你说。' },
        { who: '霍廷', tx: '这商会里，一半的单子是自己人跟自己人做的。' },
        { who: '阿吉', tx: '自己人跟自己人做，那……赚的是谁的钱。' },
        { who: '霍廷', tx: '（很稳）钱在城里转了个圈，又回来了。可账上，每一圈都记一笔收入。' },
        { who: '云掌柜', tx: '看着赚钱，钱没进门。' },
        { who: '霍廷', tx: '对。全城都看着这些账过日子。' },
        { who: '小满', tx: '假的。' },
        { who: '霍廷', tx: '（不恼）假不假，看你站哪儿看。站在城外看，是假的。站在城里——这里是唯一的账。' },
        { who: '旁白', tx: '他说得很慢，每个字都像在替你铺台阶，而不是挖坑。' },
        { who: '小满', tx: '你要我做什么。' },
        { who: '霍廷', tx: '两条路。你接手商会，维持住这个秩序；或者，你把账摊开，让全城看见。' },
        { who: '霍廷', tx: '第二条，城会乱。乱多久，我不知道。' },
        { who: '小满', tx: '还有第三条吗。' },
        { who: '霍廷', tx: '（摇头）没有。可你身边那两个人，也许有。' }
      ],
      betSpec: { base: 'T24', who: '云掌柜', q: '甲号铺卖给乙号铺一批货一百串，两家的东家是同一个人。这笔「收入」，让全城的钱多了多少？', make: b24 },
      calm: [
        { who: '阿吉', tx: '一百串，从甲到乙。' },
        { who: '云掌柜', tx: '东家是同一个人。' },
        { who: '小满', tx: '钱从左兜进右兜。全城的钱，一串没多。' },
        { who: '阿吉', tx: '可账上多了一笔收入。' },
        { who: '小满', tx: '多的是账上的，不是城里的。' },
        { who: '旁白', tx: '你想起最早那杆秤。秤没变，变的只是你肯不肯把秤看准。' },
        { who: '云掌柜', tx: '霍廷给你两条路。你算算，两条路各要你还什么。' },
        { who: '小满', tx: '接手，我就得接着记这种账。' },
        { who: '云掌柜', tx: '摊开，全城就得重新学怎么记账。' },
        { who: '阿吉', tx: '（很小声）那舅舅的名字呢。' },
        { who: '小满', tx: '（停了很久）我本来以为，我把他划掉，账就干净了。' },
        { who: '云掌柜', tx: '现在呢。' },
        { who: '小满', tx: '现在我知道，脏的不是他一个名字。' },
        { who: '旁白', tx: '塔外的城亮着灯。每一盏灯底下，都有一本账。' },
        { who: '小满', tx: '（抬头）我要想清楚，划掉名字之后，我还剩什么。' }
      ],
      close: [
        { who: '霍廷', tx: '（把笔递过来）想好了吗。签了这本账，塔就是你的。' },
        { who: '小满', tx: '我签了，舅舅的名字就能划掉？' },
        { who: '霍廷', tx: '（很轻）能。可那本账上，从此写着你的名字。' },
        { who: '阿吉', tx: '（拉小满袖子）掌柜的，我们能不能……' },
        { who: '大彭', tx: '（在门口，扛着两个包袱）能。我把车备好了。' },
        { who: '旁白', tx: '大彭没上过塔。他一直在门口等，等了三夜。' },
        { who: '大彭', tx: '账是死物。人活着，到哪儿都能重新记一本。' },
        { who: '小满', tx: '（看着笔，又看着门口）' },
        { who: '霍廷', tx: '（把茶倒了，像送客）你要摊开这本账，城会乱一阵。乱完了，你重建的那本，谁都看得懂。' },
        { who: '霍廷', tx: '你要接手，你就是下一个霍廷。秩序还在，城不会乱。' },
        { who: '旁白', tx: '两条路摆在桌上，像两本一样厚的账。' },
        { who: '小满', tx: '我舅舅的名字，我还是要划。' },
        { who: '霍廷', tx: '（点头）划吧。用哪支笔，你定。' },
        { who: '旁白', tx: '门外的风吹进来，把桌上的账翻了一页。你伸手，按住了其中的一本。' },
        { who: '旁白', tx: '这一夜没有打斗。全季终账，落在你按住的那一页上。' }
      ]
    },

    {
      n: 25,
      ch: 9,
      kicker: '第 二 十 五 夜 · 满 记',
      title: '钱没到，股先到',
      boss: '契魇 · 入股书',
      bossSub: '字写得很大，钱到得很小',
      sub: '他答应的钱，和你抽屉里的钱，不是一回事。',
      hp: 108, guard: 0.18, maxTurn: 5,
      minFoe: 2, foes: [{ name: '契魇 · 纸稿', minionFrac: 0.25 }],
      goal: '分完股之后，抽屉至少厚 170 文',
      goalTest: function (cash, cred, s) { return cash - s.startCash >= 170; },
      goalFail: '股分出去了，抽屉没厚起来。这一夜，你是拿铺子换了一句话。',
      mix: { must: ['T25'], alt: 2, echo: 1 },
      reward: 1600,
      cost: 1500,
      costNote: '多雇一个伙计、多备一份料。铺子要接更大的单，先得垫得起这些。',
      rent: 0,
      share: 0.3,
      partner: '薛渡',
      open: [
        { who: '旁白', tx: '账摊开之后，满记门口第一次排了队。' },
        { who: '阿吉', tx: '今天的单比上个月多了三成！可豆子只够做到后日。' },
        { who: '小满', tx: '豆子钱呢。' },
        { who: '阿吉', tx: '抽屉里……不够。' },
        { who: '云掌柜', tx: '铺子做大了，钱就显得更少。这是好事，也是麻烦。' },
        { who: '小满', tx: '缺多少。' },
        { who: '云掌柜', tx: '要接这批单，得先垫三百串。' },
        { who: '旁白', tx: '门被推开。薛渡站在门口，手里拿着一叠纸。' },
        { who: '薛渡', tx: '我听说满记缺钱。' },
        { who: '阿吉', tx: '你怎么知道。' },
        { who: '薛渡', tx: '这条街上的事，我比你先知道。（把纸放下）我出三百串，占三成。' },
        { who: '小满', tx: '钱呢。' },
        { who: '薛渡', tx: '（笑）今天先给你一百串。剩下的，分三期。' },
        { who: '云掌柜', tx: '股，按三百算？' },
        { who: '薛渡', tx: '当然按三百算。字都写在纸上了。' },
        { who: '小满', tx: '（看着那张纸）纸上是三百。抽屉里是一百。' }
      ],
      betSpec: { base: 'T25', who: '云掌柜', q: '他说好出三百串占三成，今天只到了一百串。按他说的算，这间铺子等于被作价多少？', make: b25 },
      calm: [
        { who: '阿吉', tx: '一百串……也能进货吧？' },
        { who: '云掌柜', tx: '能进一成。' },
        { who: '小满', tx: '可他占的是三成。' },
        { who: '云掌柜', tx: '那你去问他。' },
        { who: '薛渡', tx: '（在柜台边，很从容）钱会到的。我们是合伙人了，你还怕我跑？' },
        { who: '小满', tx: '我不怕你跑。我怕这间铺子，被一张纸分走三成。' },
        { who: '薛渡', tx: '纸上写着的，就是规矩。' },
        { who: '云掌柜', tx: '（轻声）规矩是人写的。' },
        { who: '阿吉', tx: '那……那一百串，算几成？' },
        { who: '小满', tx: '（算了一会儿）三成里的三分之一。' },
        { who: '薛渡', tx: '（收了笑）你算得倒是快。' },
        { who: '小满', tx: '我舅舅教我的。账要按抽屉算，不按纸算。' },
        { who: '旁白', tx: '薛渡没有接话。他把那叠纸往怀里收了收，收得很慢。' },
        { who: '云掌柜', tx: '（很轻）他刚才那一收，是把话收回去，不是把纸收回去。' }
      ],
      close: [
        { who: '薛渡', tx: '（起身）那张纸，明天我还拿来。' },
        { who: '小满', tx: '拿来做什么。' },
        { who: '薛渡', tx: '签。签完，我明天就把第二期打到抽屉里。' },
        { who: '阿吉', tx: '那不就到账了？' },
        { who: '云掌柜', tx: '（摇头）签完，就是先按三百算，钱再慢慢来。' },
        { who: '小满', tx: '我不签。' },
        { who: '薛渡', tx: '（把纸放回桌上）不签也行。这三百串，我另找一间铺子。' },
        { who: '旁白', tx: '他转身走到门口，又停下。' },
        { who: '薛渡', tx: '对了。你上一批货，卖得不错吧。' },
        { who: '小满', tx: '还行。' },
        { who: '薛渡', tx: '赚了钱，第一笔先给谁，你想过没有。' },
        { who: '小满', tx: '给谁？' },
        { who: '薛渡', tx: '（不看你们，看着门外）我的本钱，是要先退的。' },
        { who: '旁白', tx: '门合上了。屋里静了一会儿——不是因为他走了，是因为他留下的那句话。' },
        { who: '云掌柜', tx: '（把那叠纸翻过来）他没写这一条。可他说了。' }
      ]
    },

    {
      n: 26,
      ch: 9,
      kicker: '第 二 十 六 夜 · 满 记',
      title: '先退本钱',
      boss: '契魇 · 分红单',
      bossSub: '头一行写着「先回本」，写得很工整',
      sub: '赚了钱，第一笔先给谁。',
      hp: 108, guard: 0.18, maxTurn: 5,
      minFoe: 2, foes: [{ name: '契魇 · 纸稿', minionFrac: 0.25 }],
      goal: '分完股之后，抽屉至少厚 280 文',
      goalTest: function (cash, cred, s) { return cash - s.startCash >= 280; },
      goalFail: '账面上是赚的，抽屉没厚。钱先出了门，只是没进你的手。',
      mix: { must: ['T26'], alt: 2, echo: 1 },
      reward: 1700,
      cost: 1600,
      costNote: '这一季的单比上一季多，料钱也翻了一倍。铺子越忙，越要先垫钱。',
      rent: 0,
      share: 0.3,
      partner: '薛渡',
      open: [
        { who: '旁白', tx: '第二天，那张纸又来了。这一次上面多了一行字。' },
        { who: '薛渡', tx: '加了一条。我的本钱，先退。' },
        { who: '小满', tx: '先退，再分。' },
        { who: '薛渡', tx: '对。合伙人的本钱，总得先落地。' },
        { who: '云掌柜', tx: '（把纸读完，抬头）这一条写进去，我们的货款排在哪儿。' },
        { who: '薛渡', tx: '排在后面。' },
        { who: '阿吉', tx: '那我们拿什么进货。' },
        { who: '薛渡', tx: '（很平）赚了就有。' },
        { who: '小满', tx: '赚了先退你本钱。剩下的才进货。' },
        { who: '薛渡', tx: '剩下的够。' },
        { who: '云掌柜', tx: '这一季够。下一季呢。' },
        { who: '薛渡', tx: '（笑）下一季你们赚得更多。' },
        { who: '小满', tx: '（看着那行字）这一笔不是分红。是借钱。' },
        { who: '薛渡', tx: '（收了笑）话别说得这么难听。' },
        { who: '旁白', tx: '那行字很小，写得很工整。工整得像早就算好了。' }
      ],
      betSpec: { base: 'T26', who: '云掌柜', q: '这一季赚了一百八十串，他的本钱是三百串，写在合同里「先退」。这一季你手上还剩多少进货？', make: b26 },
      calm: [
        { who: '阿吉', tx: '本钱先退……听起来也讲道理啊。' },
        { who: '云掌柜', tx: '讲道理的东西，才最伤人。' },
        { who: '阿吉', tx: '为什么。' },
        { who: '云掌柜', tx: '因为它听着对，你就不会去算。' },
        { who: '小满', tx: '（拿笔在纸上算）这一季赚一百二十串，先退他本钱，剩多少。' },
        { who: '阿吉', tx: '……不到二十。' },
        { who: '小满', tx: '二十串，进不去一趟货。' },
        { who: '云掌柜', tx: '所以这一季赚得越多，我们的货越少。' },
        { who: '阿吉', tx: '那不是越干越穷？' },
        { who: '小满', tx: '是把赚的钱先借给他，再拿剩的过日子。' },
        { who: '云掌柜', tx: '（点头）这叫「先回本」。听着像照顾他，其实是让他排在我们前面。' },
        { who: '旁白', tx: '墨墨跳上桌子，爪子按在那行字上，把它按皱了。' },
        { who: '阿吉', tx: '（笑）它也不认这一条。' },
        { who: '小满', tx: '（把纸抽出来，抹平，又折起来）我认这一条。但我得把它写清。' },
        { who: '云掌柜', tx: '写成什么。' },
        { who: '小满', tx: '写成「先补货，再回本，最后分」。' }
      ],
      close: [
        { who: '薛渡', tx: '（第二天早上，站在门口）纸改好了？' },
        { who: '小满', tx: '改好了。先补货，再退你本钱，最后分。' },
        { who: '薛渡', tx: '（看完，很久没说话）' },
        { who: '阿吉', tx: '（小声）他脸色不对。' },
        { who: '薛渡', tx: '（把纸折起来）行。那我不投了。' },
        { who: '小满', tx: '……' },
        { who: '薛渡', tx: '我不投了。我已经投进去的，退给我。' },
        { who: '云掌柜', tx: '退多少。' },
        { who: '薛渡', tx: '铺子现在值多少，我占三成，就退三成。' },
        { who: '阿吉', tx: '铺子值多少？' },
        { who: '薛渡', tx: '（看着柜台后面的货架）你们这一季赚了不少。铺子，值一千二百串。' },
        { who: '小满', tx: '一千二。' },
        { who: '薛渡', tx: '三成，三百六十串。明天，我要现钱。' },
        { who: '旁白', tx: '他说完就走了。门没关，风把柜台上那张改好的纸吹到了地上。' },
        { who: '云掌柜', tx: '（捡起来）铺子值一千二。抽屉里有几个钱，你算过没有。' },
        { who: '小满', tx: '（很慢）算过。不够。' }
      ]
    },

    {
      n: 27,
      ch: 9,
      kicker: '第 二 十 七 夜 · 满 记',
      title: '他要走',
      boss: '契魇 · 退股书',
      bossSub: '它要的不是钱，是现钱',
      sub: '股东要走，拿走的是抽屉里的钱，不是账上的数。',
      hp: 130, guard: 0.20, maxTurn: 6,
      minFoe: 2, foes: [{ name: '契魇 · 纸稿', minionFrac: 0.25 }],
      goal: '退股和分账都算完，抽屉至少厚 310 文',
      goalTest: function (cash, cred, s) { return cash - s.startCash >= 310; },
      goalFail: '他被抽走了。铺子还在赚，抽屉却空了——不是亏死的，是被拿走死的。',
      mix: { must: ['T27'], alt: 2, echo: 1 },
      reward: 1900,
      cost: 1700,
      costNote: '这一夜既要做生意，又要应付退股。料钱一分没少，还多雇了两个人守柜台。',
      rent: 0,
      share: 0.35,
      partner: '薛渡',
      open: [
        { who: '旁白', tx: '第二天，薛渡带了两个人来。他们没有坐下。' },
        { who: '薛渡', tx: '三百六十串。现钱。' },
        { who: '小满', tx: '铺子值一千二，是你说的。' },
        { who: '薛渡', tx: '这条街都认。' },
        { who: '云掌柜', tx: '抽屉里没那么多。' },
        { who: '薛渡', tx: '那就拿货抵。货按市价的七成折。' },
        { who: '阿吉', tx: '七成？' },
        { who: '薛渡', tx: '你们急着要钱，我急着收货。这个价，公道。' },
        { who: '小满', tx: '（看着货架）货折给他，明天开门卖什么。' },
        { who: '薛渡', tx: '那是你的事。我退股，我拿钱。' },
        { who: '云掌柜', tx: '（很轻）退股不是把账上的数划掉。' },
        { who: '薛渡', tx: '（转头）那是什么。' },
        { who: '云掌柜', tx: '是从抽屉里拿现钱走。' },
        { who: '小满', tx: '（抬头）合同上写了怎么退吗。' },
        { who: '薛渡', tx: '（笑）没写。没写，就按我说的来。' },
        { who: '旁白', tx: '他从怀里拿出那张最早的入股书，摊在柜台上。纸很新，字很黑，空着两格「已到」。' }
      ],
      betSpec: { base: 'T27', who: '云掌柜', q: '抽屉里只有一百八十串，差的只能拿货折。货值四百串、按七成折，这一折你亏多少？', make: b27 },
      calm: [
        { who: '阿吉', tx: '三百六十串……我们抽屉里有多少。' },
        { who: '云掌柜', tx: '（把抽屉拉开，又关上）一百八十。' },
        { who: '阿吉', tx: '差一半。' },
        { who: '小满', tx: '差一半，还得留着进货。' },
        { who: '云掌柜', tx: '所以真正能给他的，不到一百。' },
        { who: '阿吉', tx: '那他要货抵……' },
        { who: '小满', tx: '货抵完，明天开门，货架是空的。' },
        { who: '云掌柜', tx: '铺子还在赚，可它会被抽干。' },
        { who: '阿吉', tx: '赚着的铺子也会死？' },
        { who: '小满', tx: '（很久）会。不是亏死的，是被拿走死的。' },
        { who: '旁白', tx: '墨墨从货架上跳下来，落在那张入股书上，把那两格「已到」踩黑了。' },
        { who: '云掌柜', tx: '（看着）它踩得对。' },
        { who: '小满', tx: '哪一格对。' },
        { who: '云掌柜', tx: '空着的那两格。' },
        { who: '小满', tx: '（把纸抽出来，翻到背面，开始写）' }
      ],
      close: [
        { who: '小满', tx: '（把纸推过去）退股可以。分六期，每月初给。' },
        { who: '薛渡', tx: '（看完，抬头）凭什么。' },
        { who: '小满', tx: '凭你入股那天，钱也是分三期来的。' },
        { who: '薛渡', tx: '（顿住）' },
        { who: '阿吉', tx: '（小声）这句狠。' },
        { who: '小满', tx: '你答应的钱分三期。我退你的钱分六期。多三期，算利息。' },
        { who: '薛渡', tx: '（笑了一声，不像笑）你学得真快。' },
        { who: '小满', tx: '我学的不是快。我学的是——账要按抽屉算。' },
        { who: '旁白', tx: '他拿起笔，在纸上签了字。签完，他没有立刻走。' },
        { who: '薛渡', tx: '铺子是你的了。' },
        { who: '小满', tx: '本来就是我舅舅的。' },
        { who: '薛渡', tx: '（走到门口，回头）招牌上，得刻我的姓吧。' },
        { who: '阿吉', tx: '为什么。' },
        { who: '薛渡', tx: '我入过股。这条街都看见了。' },
        { who: '旁白', tx: '门关上。屋里安静下来。柜台上那块招牌还是旧的，只刻了一个字。' },
        { who: '云掌柜', tx: '（很轻）他要的不是钱。' },
        { who: '小满', tx: '（看着招牌）他要的是这条街上，有人记得他在这间铺子里待过。' },
        { who: '旁白', tx: '第二天，招牌换了新的。上面刻了两个姓。' }
      ]
    },


    {
      n: 28,
      ch: 10,
      kicker: '第 二 十 八 夜 · 二 号 铺',
      title: '开张的券',
      boss: '券魇 · 双生券',
      bossSub: '两张券叠在一起，减的是同一笔钱',
      sub: '新铺开张，券发得比客人还多。',
      hp: 110, guard: 0.18, maxTurn: 4,
      goal: '券发完、客散尽，抽屉至少厚 80 文',
      goalTest: gainGoal(80),
      goalFail: '新铺开了张，券也发完了，抽屉却比开门时还薄。',
      mix: { must: ['T2', 'T3'], alt: 2, echo: 0 },
      reward: 2000,
      cost: 2100,
      costNote: '两家店的豆子、杯子、柴火，还有新铺第一天的红纸和灯笼。',
      rent: 0,
      open: [
        { who: '阿吉', tx: '新铺开张了！门口排了半条街，人人手里一张券。' },
        { who: '云掌柜', tx: '券是谁发的。' },
        { who: '阿吉', tx: '薛渡送的贺礼……买一送一，红纸贴了一墙。' },
        { who: '小满', tx: '贺礼。' },
        { who: '云掌柜', tx: '他送的不是礼，是客人的胃口。' },
        { who: '阿吉', tx: '可人真的来了呀。' },
        { who: '小满', tx: '人来了，货也出去了。先算送出去那杯。' },
        { who: '旁白', tx: '新铺的柜台还是空的，红纸已经贴满了墙。' }
      ],
      betSpec: { base: 'T2', who: '云掌柜', q: '买一送一，送出去那杯的料钱是谁掏的？', make: b28 },
      calm: [
        { who: '阿吉', tx: '买一送一，客人一次拿两个，看着热闹。' },
        { who: '云掌柜', tx: '送出去那个，豆子杯子一样是钱。' },
        { who: '阿吉', tx: '可他不来，我们一杯也卖不出去。' },
        { who: '小满', tx: '所以他来，我们卖两杯，收一杯的钱。' },
        { who: '云掌柜', tx: '热闹是借来的。借来的，要还。' },
        { who: '旁白', tx: '墨墨蹲在空货架上，尾巴扫过那叠红纸。' }
      ],
      close: [
        { who: '薛渡', tx: '新铺开张，我没来晚吧。' },
        { who: '小满', tx: '券是你发的。' },
        { who: '薛渡', tx: '贺礼。两家店，一本账，热闹要一起热闹。' },
        { who: '云掌柜', tx: '账呢。' },
        { who: '薛渡', tx: '账在人心上。人记得你便宜，比账上多一行字值钱。' },
        { who: '小满', tx: '人记得便宜，也会记得下次还要便宜。' },
        { who: '旁白', tx: '门外，第二拨客人已经拿着券在等了。' },
        { who: '云掌柜', tx: '（低声）明天进的货，比今天多一倍。' },
        { who: '小满', tx: '钱呢。' },
        { who: '云掌柜', tx: '（看着他）这就是明天要算的。' }
      ]
    },

    {
      n: 29,
      ch: 10,
      kicker: '第 二 十 九 夜 · 二 号 铺',
      title: '多出来的那几箱',
      boss: '券魇 · 双生券',
      bossSub: '单子大了，先垫的本钱也大了',
      sub: '单子大了，先垫的本钱也大了。',
      hp: 115, guard: 0.18, maxTurn: 4,
      goal: '大单做完，抽屉至少厚 90 文',
      goalTest: gainGoal(90),
      goalFail: '二十箱都出了，钱也收了，抽屉却没厚起来——多出来的利，先垫成了本。',
      mix: { must: ['T3', 'T2'], alt: 2, echo: 0 },
      reward: 2050,
      cost: 2150,
      costNote: '二十箱的料钱先垫，仓租、押车、看夜的，一样不少。',
      rent: 0,
      open: [
        { who: '阿吉', tx: '新铺第一单，二十箱！人家说量大，给八折。' },
        { who: '小满', tx: '二十箱，本钱谁垫。' },
        { who: '阿吉', tx: '……我们。' },
        { who: '云掌柜', tx: '八折砍的是价，不是本钱。' },
        { who: '阿吉', tx: '可二十箱卖完，总比两箱赚得多吧？' },
        { who: '小满', tx: '多出来的那十八箱，才算多赚的。' },
        { who: '旁白', tx: '仓房门口，板车一辆接一辆。' }
      ],
      betSpec: { base: 'T3', who: '云掌柜', q: '单子大了，多出来的那几箱，本钱是谁先垫的？', make: b29 },
      calm: [
        { who: '阿吉', tx: '原来单子大，不一定赚得多。' },
        { who: '云掌柜', tx: '单子大，垫的钱也大。先问多出来那几箱。' },
        { who: '小满', tx: '老铺一天卖两箱，新铺一天要二十箱的仓。' },
        { who: '阿吉', tx: '仓租也是钱。' },
        { who: '云掌柜', tx: '仓租、押车、看夜的，都是钱。' },
        { who: '旁白', tx: '墨墨跳上最上面那只箱子，箱子晃了一下。' }
      ],
      close: [
        { who: '阿吉', tx: '霍廷的人来了，说这批货他全收。' },
        { who: '小满', tx: '什么价。' },
        { who: '阿吉', tx: '八折。跟单子上一样。' },
        { who: '云掌柜', tx: '他收走，我们连仓租都省了。' },
        { who: '小满', tx: '那多出来的利，也一起给他了。' },
        { who: '旁白', tx: '霍廷的人没有多话，只把一张三十天结算的单子放在柜上。' },
        { who: '云掌柜', tx: '三十天。' },
        { who: '小满', tx: '（看着那张纸）明天算它。' }
      ]
    },

    {
      n: 30,
      ch: 10,
      kicker: '第 三 十 夜 · 二 号 铺',
      title: '两张券',
      boss: '券魇 · 双生券',
      bossSub: '第二张券，是拿第一张的利贴的',
      sub: '第二张券，是拿第一张的利贴的。',
      hp: 128, guard: 0.18, maxTurn: 6,
      goal: '两张券都认完，抽屉至少厚 100 文',
      goalTest: gainGoal(100),
      goalFail: '券叠着用，客人都说好，抽屉里的钱替他们买了单。',
      mix: { must: ['T2', 'T3'], alt: 2, echo: 0 },
      reward: 2150,
      cost: 2250,
      costNote: '叠券减掉的钱、补印新券的钱，还有门口多请的两个伙计。',
      rent: 0,
      open: [
        { who: '阿吉', tx: '有人把两张券叠在一起用！' },
        { who: '云掌柜', tx: '券上写了不能叠吗。' },
        { who: '阿吉', tx: '没写。' },
        { who: '小满', tx: '那就是能叠。' },
        { who: '云掌柜', tx: '能叠，减的也是我们的钱。' },
        { who: '阿吉', tx: '门口的人说，别家都能叠。' },
        { who: '旁白', tx: '红纸在风里翻，一张压着一张。' }
      ],
      betSpec: { base: 'T2', who: '云掌柜', q: '第二杯半价，半价那杯的料钱减半了吗？', make: b30 },
      calm: [
        { who: '阿吉', tx: '两张券，减两回。' },
        { who: '小满', tx: '第一张减的是利，第二张减的是本。' },
        { who: '云掌柜', tx: '再叠一张，就是赔。' },
        { who: '阿吉', tx: '那我们把券收回来？' },
        { who: '小满', tx: '收回来，客人就说我们不认账。' },
        { who: '旁白', tx: '墨墨伸爪按住一张券，券角被它按出个洞。' }
      ],
      close: [
        { who: '薛渡', tx: '券的事，听说了。' },
        { who: '小满', tx: '你发的。' },
        { who: '薛渡', tx: '我发的是人气。怎么用，是客人的事。' },
        { who: '云掌柜', tx: '人气记在你账上，钱记在我们账上。' },
        { who: '薛渡', tx: '（笑）两家店，一本账。分那么清做什么。' },
        { who: '旁白', tx: '他走后，柜台上多了一张三十天的结算单。落款是码头的号。' },
        { who: '小满', tx: '（把两张券叠好，收进抽屉）下一夜，算这张。' }
      ]
    },

    {
      n: 31,
      ch: 11,
      kicker: '第 三 十 一 夜 · 账 期',
      title: '三十天的单',
      boss: '账期魇 · 长账',
      bossSub: '货出了门，钱还在路上',
      sub: '货出了门，钱还在路上。',
      hp: 112, guard: 0.18, maxTurn: 4,
      goal: '码头这单扛完，抽屉至少厚 80 文',
      goalTest: gainGoal(80),
      goalFail: '货出了门，账上赚了，抽屉却被料钱掏空了。',
      mix: { must: ['T4'], alt: 2, echo: 0 },
      reward: 2150,
      cost: 2250,
      costNote: '两百箱的料钱今天就要付，豆行一文不赊。',
      rent: 0,
      open: [
        { who: '阿吉', tx: '码头要两百箱，三十天后结账。' },
        { who: '小满', tx: '货今天出？' },
        { who: '阿吉', tx: '今天就出。' },
        { who: '云掌柜', tx: '料钱呢。' },
        { who: '阿吉', tx: '……今天付。' },
        { who: '小满', tx: '那就是我们垫三十天。' },
        { who: '旁白', tx: '码头的单子盖着红印，日期写在最下面。' }
      ],
      betSpec: { base: 'T4', who: '云掌柜', q: '货出了门，钱三十天后才到。这三十天，谁在垫钱？', make: b31 },
      calm: [
        { who: '阿吉', tx: '三十天后钱就到，跑不了。' },
        { who: '云掌柜', tx: '跑不了的是单子，不是钱。' },
        { who: '小满', tx: '这三十天，豆行要现钱，伙计要现钱。' },
        { who: '阿吉', tx: '账上不是赚了吗。' },
        { who: '云掌柜', tx: '账上赚了，抽屉里没有。' },
        { who: '旁白', tx: '墨墨趴在账本上，正好压住「应收」那一栏。' }
      ],
      close: [
        { who: '阿吉', tx: '码头的人说，可以先付三成定金。' },
        { who: '小满', tx: '三成。' },
        { who: '云掌柜', tx: '三成不够买豆子。' },
        { who: '小满', tx: '差的那七成，谁垫。' },
        { who: '旁白', tx: '门外有人咳嗽了一声。是薛渡手下的掮客，手里捏着一叠纸。' },
        { who: '掮客', tx: '垫钱的事，好说。' },
        { who: '云掌柜', tx: '（把账本合上）明天再说。' }
      ]
    },

    {
      n: 32,
      ch: 11,
      kicker: '第 三 十 二 夜 · 账 期',
      title: '定金三成',
      boss: '账期魇 · 定金',
      bossSub: '先拿到手的，才是自己的',
      sub: '先拿到手的，才是自己的。',
      hp: 118, guard: 0.18, maxTurn: 4,
      goal: '定金这单做完，抽屉至少厚 90 文',
      goalTest: gainGoal(90),
      goalFail: '定金到了手，料钱也出了手，抽屉还是空了一截。',
      mix: { must: ['T4'], alt: 2, echo: 0 },
      reward: 2250,
      cost: 2350,
      costNote: '三成定金不够买料，剩下的七成得自己先垫。',
      rent: 0,
      open: [
        { who: '掮客', tx: '三成定金，九十天尾款。这单稳。' },
        { who: '小满', tx: '稳在哪。' },
        { who: '掮客', tx: '码头跑不了。' },
        { who: '云掌柜', tx: '码头跑不了，钱会跑。' },
        { who: '阿吉', tx: '九十天……豆行肯赊我们吗。' },
        { who: '掮客', tx: '不肯。所以我来。' },
        { who: '旁白', tx: '他把一叠纸摊开，最上面一张写着「垫资」。' }
      ],
      betSpec: { base: 'T4', who: '云掌柜', q: '三成定金到了手，够不够付今天的料钱？', make: b32 },
      calm: [
        { who: '阿吉', tx: '三成定金，够买多少豆子。' },
        { who: '小满', tx: '够三成。' },
        { who: '云掌柜', tx: '剩下的七成，要么赊，要么借。' },
        { who: '阿吉', tx: '借了，尾款到了再还。' },
        { who: '小满', tx: '尾款到之前，利息先到。' },
        { who: '旁白', tx: '算盘珠子响了两下，停住。' }
      ],
      close: [
        { who: '掮客', tx: '借新还旧，大家都这么干。' },
        { who: '云掌柜', tx: '（抬眼）你替谁说话。' },
        { who: '掮客', tx: '替钱说话。' },
        { who: '小满', tx: '钱的利息，谁付。' },
        { who: '掮客', tx: '（笑）谁借，谁付。' },
        { who: '旁白', tx: '他走后，那张「垫资」的纸留在柜上，边角压着一枚旧铜钱。' },
        { who: '云掌柜', tx: '明天，算利息。' }
      ]
    },

    {
      n: 33,
      ch: 11,
      kicker: '第 三 十 三 夜 · 账 期',
      title: '借一笔，还一笔',
      boss: '账期魇 · 旧账',
      bossSub: '旧账到期，新账的利息先到了',
      sub: '旧账到期，新账的利息先到了。',
      hp: 132, guard: 0.18, maxTurn: 6,
      goal: '旧账滚过去，抽屉至少厚 100 文',
      goalTest: gainGoal(100),
      goalFail: '旧账还了，新账又压上来。抽屉没厚，利息先厚了。',
      mix: { must: ['T4'], alt: 2, echo: 0 },
      reward: 2400,
      cost: 2500,
      costNote: '旧账的利息、新账的手续费，还有这一夜照常要出的料钱。',
      rent: 0,
      open: [
        { who: '旁白', tx: '旧账到期那天，天还没亮，门口就站了人。' },
        { who: '掮客', tx: '一千的旧账，今天到期。' },
        { who: '小满', tx: '抽屉里没有一千。' },
        { who: '掮客', tx: '我这儿有。借新还旧，利钱一分不少。' },
        { who: '云掌柜', tx: '新账的利，比旧账高。' },
        { who: '掮客', tx: '高一点，总比还不上强。' },
        { who: '小满', tx: '（看着那张新契）高多少。' }
      ],
      betSpec: { base: 'T4', who: '云掌柜', q: '借新账还旧账，旧账的利就清了吗？', make: b33 },
      calm: [
        { who: '阿吉', tx: '借新还旧，不就是把账挪个地方？' },
        { who: '云掌柜', tx: '挪地方要付脚钱。' },
        { who: '小满', tx: '旧账的利还没还完，新账的利已经开始算。' },
        { who: '阿吉', tx: '那不就越还越多。' },
        { who: '云掌柜', tx: '所以叫还旧，不叫还清。' },
        { who: '旁白', tx: '墨墨把那张新契推到桌沿，纸角垂下去。' }
      ],
      close: [
        { who: '朱书吏', tx: '（在门口）两位，合同我看过了。' },
        { who: '小满', tx: '哪一份。' },
        { who: '朱书吏', tx: '你们和码头签的那份。验收那一栏，空着。' },
        { who: '云掌柜', tx: '空着，就是没写清。' },
        { who: '朱书吏', tx: '没写清，就得按对方说的算。' },
        { who: '旁白', tx: '他把合同翻到最后一页，手指停在一条细字上。' },
        { who: '小满', tx: '（低声）下一夜，算条款。' }
      ]
    },

    {
      n: 34,
      ch: 12,
      kicker: '第 三 十 四 夜 · 条 款',
      title: '验收那天',
      boss: '条款魇 · 活字',
      bossSub: '做到什么程度算完，纸上没写',
      sub: '做到什么程度算完，纸上没写。',
      hp: 115, guard: 0.18, maxTurn: 4,
      goal: '验收这一关过了，抽屉至少厚 80 文',
      goalTest: gainGoal(80),
      goalFail: '货交了，「满意」两个字却一直没落下来，返工把抽屉掏薄了。',
      mix: { must: ['T7'], alt: 2, echo: 0 },
      reward: 2300,
      cost: 2400,
      costNote: '交了的货、压着的尾款，还有这一夜挑费。',
      rent: 0,
      open: [
        { who: '阿吉', tx: '码头说，验收「按满意为准」。' },
        { who: '云掌柜', tx: '谁满意。' },
        { who: '阿吉', tx: '他们满意。' },
        { who: '小满', tx: '那就是没有标准。' },
        { who: '云掌柜', tx: '没有标准，就是他说了算。' },
        { who: '旁白', tx: '货已经交了，验收单还空着。' }
      ],
      betSpec: { base: 'T7', who: '云掌柜', q: '「按满意为准」，这个「满意」是谁定的？', make: b34 },
      calm: [
        { who: '阿吉', tx: '他们说不满意，要返工。' },
        { who: '小满', tx: '返工的钱谁出。' },
        { who: '云掌柜', tx: '合同没写，就是我们出。' },
        { who: '阿吉', tx: '那要返到什么时候。' },
        { who: '小满', tx: '返到他满意。' },
        { who: '旁白', tx: '墨墨跳上那叠验收单，爪印盖在「满意」两个字上。' }
      ],
      close: [
        { who: '朱书吏', tx: '（翻合同）「满意」不是标准。' },
        { who: '小满', tx: '那什么才是。' },
        { who: '朱书吏', tx: '数量、尺寸、交期，写得出来的才是。' },
        { who: '云掌柜', tx: '现在补，来得及吗。' },
        { who: '朱书吏', tx: '补一条，算一条。' },
        { who: '旁白', tx: '他留下笔。门外，码头的人又来了，说还有几处要改。' },
        { who: '小满', tx: '（提笔）先写清楚，再改。' }
      ]
    },

    {
      n: 35,
      ch: 12,
      kicker: '第 三 十 五 夜 · 条 款',
      title: '再改一点点',
      boss: '条款魇 · 活字',
      bossSub: '每改一点，都是一天的工',
      sub: '每改一点，都是一天的工。',
      hp: 120, guard: 0.18, maxTurn: 4,
      goal: '改稿压住了，抽屉至少厚 90 文',
      goalTest: gainGoal(90),
      goalFail: '改到第四回，料也重开了，工也白搭了，抽屉没保住。',
      mix: { must: ['T8'], alt: 2, echo: 0 },
      reward: 2400,
      cost: 2500,
      costNote: '重开的料、加班的工钱，还有这一夜照常的挑费。',
      rent: 0,
      open: [
        { who: '阿吉', tx: '改第三回了。' },
        { who: '小满', tx: '合同写了几回。' },
        { who: '阿吉', tx: '……没写。' },
        { who: '云掌柜', tx: '没写，就是改到他说停。' },
        { who: '小满', tx: '这一回改什么。' },
        { who: '阿吉', tx: '尺寸再收一寸，颜色再深一点。' },
        { who: '旁白', tx: '工坊里的人已经连着加了三夜班。' }
      ],
      betSpec: { base: 'T8', who: '云掌柜', q: '合同写了改三回，第四回的钱谁出？', make: b35 },
      calm: [
        { who: '阿吉', tx: '一寸而已，很快。' },
        { who: '云掌柜', tx: '一寸要重开料。' },
        { who: '小满', tx: '重开的料，谁付。' },
        { who: '阿吉', tx: '我们。' },
        { who: '云掌柜', tx: '改一回，赔一回。' },
        { who: '旁白', tx: '墨墨趴在料堆上，尾巴一甩，把一张改稿单扫到地上。' }
      ],
      close: [
        { who: '朱书吏', tx: '改稿单，我看了。' },
        { who: '小满', tx: '三回。' },
        { who: '朱书吏', tx: '合同里写的是「三回以内」。第四回，要加钱。' },
        { who: '云掌柜', tx: '（一愣）还有这一条。' },
        { who: '朱书吏', tx: '有。只是你们没读到最后。' },
        { who: '旁白', tx: '小满把合同翻到最后一页，那里有一行极小的字。' },
        { who: '小满', tx: '（低声）原来退路，写在最后一行。' }
      ]
    },

    {
      n: 36,
      ch: 12,
      kicker: '第 三 十 六 夜 · 条 款',
      title: '一句口头话',
      boss: '条款魇 · 活字',
      bossSub: '没写下来的，风一吹就没了',
      sub: '没写下来的，风一吹就没了。',
      hp: 128, guard: 0.18, maxTurn: 6,
      goal: '口头让利认下来，抽屉至少厚 100 文',
      goalTest: gainGoal(100),
      goalFail: '口头答应的让利没写进纸里，最后从抽屉里补了出去。',
      mix: { must: ['T9'], alt: 2, echo: 0 },
      reward: 2500,
      cost: 2600,
      costNote: '让掉的那几个点、补写的纸，还有这一夜的挑费。',
      rent: 0,
      open: [
        { who: '旁白', tx: '薛渡的人来了，说码头那单可以「让五个点」。' },
        { who: '阿吉', tx: '五个点！他说的。' },
        { who: '小满', tx: '写下来了吗。' },
        { who: '阿吉', tx: '他亲口说的。' },
        { who: '云掌柜', tx: '亲口说的，风一吹就散。' },
        { who: '小满', tx: '（拿出纸）那就现在写。' },
        { who: '旁白', tx: '那人笑着摆手：都是老交情，写什么。' }
      ],
      betSpec: { base: 'T9', who: '云掌柜', q: '一句口头让利，账上认不认？', make: b36 },
      calm: [
        { who: '阿吉', tx: '老交情，应该不会赖吧。' },
        { who: '云掌柜', tx: '赖的时候，交情就不在了。' },
        { who: '小满', tx: '五个点，是一百文。' },
        { who: '阿吉', tx: '一百文，也不少。' },
        { who: '云掌柜', tx: '没写下来，一文都不算。' },
        { who: '旁白', tx: '墨墨抬头看了一眼门外，那人已经走了。' }
      ],
      close: [
        { who: '朱书吏', tx: '口头让利，账上认吗。' },
        { who: '小满', tx: '不认。' },
        { who: '朱书吏', tx: '对。账只认纸。' },
        { who: '云掌柜', tx: '（把纸推过去）那现在补。' },
        { who: '朱书吏', tx: '补可以。补完，这一条才算数。' },
        { who: '旁白', tx: '小满一笔一笔写下去。写到「让五个点」时，笔尖顿了一下。' },
        { who: '小满', tx: '（低声）以后，先写，再做。' }
      ]
    },

    {
      n: 37,
      ch: 13,
      kicker: '第 三 十 七 夜 · 退 路',
      title: '只剩一个买家',
      boss: '压价蛇 · 第二窝',
      bossSub: '全城只有一个买家的时候，价是谁定的',
      sub: '全城只有一个买家的时候，价是谁定的。',
      hp: 118, guard: 0.18, maxTurn: 4,
      goal: '这批货出掉，抽屉至少厚 80 文',
      goalTest: gainGoal(80),
      goalFail: '货压在仓里，买家只有一个，价也只能由他定。',
      mix: { must: ['T10'], alt: 2, echo: 0 },
      reward: 2400,
      cost: 2500,
      costNote: '仓租、看夜的、还有这一夜照常的料钱。',
      rent: 0,
      open: [
        { who: '阿吉', tx: '新铺那批货，只有霍廷肯收。' },
        { who: '小满', tx: '他给什么价。' },
        { who: '阿吉', tx: '原价的七成。' },
        { who: '云掌柜', tx: '七成，连本都不够。' },
        { who: '阿吉', tx: '可别家不收。' },
        { who: '小满', tx: '所以他说了算。' },
        { who: '旁白', tx: '霍廷的人坐在门外，茶已经喝到第三杯。' }
      ],
      betSpec: { base: 'T10', who: '云掌柜', q: '全城只剩一个买家，价是谁定的？', make: b37 },
      calm: [
        { who: '阿吉', tx: '不卖，货就压在仓里。' },
        { who: '云掌柜', tx: '卖，亏三成。不卖，亏全部。' },
        { who: '小满', tx: '亏三成，还是亏。' },
        { who: '阿吉', tx: '那怎么办。' },
        { who: '云掌柜', tx: '先问一句：除了他，还有谁。' },
        { who: '旁白', tx: '墨墨蹲在仓门口，看着那批货，一动不动。' }
      ],
      close: [
        { who: '霍廷的人', tx: '想好了吗。' },
        { who: '小满', tx: '你这价，是算过我们没退路。' },
        { who: '霍廷的人', tx: '（笑）这条街，谁有退路。' },
        { who: '云掌柜', tx: '有。仓里的货，可以慢慢卖。' },
        { who: '霍廷的人', tx: '慢慢卖，利息慢慢涨。' },
        { who: '旁白', tx: '他走后，小满在纸上写下两个字：退路。' },
        { who: '小满', tx: '（低声）明天，找第二条。' }
      ]
    },

    {
      n: 38,
      ch: 13,
      kicker: '第 三 十 八 夜 · 退 路',
      title: '别家都排着队',
      boss: '压价蛇 · 第二窝',
      bossSub: '他说别人在排队，你得自己去看一眼',
      sub: '他说别人在排队，你得自己去看一眼。',
      hp: 124, guard: 0.18, maxTurn: 4,
      goal: '看穿这一句，抽屉至少厚 90 文',
      goalTest: gainGoal(90),
      goalFail: '一句「别家都在排队」，把价压掉了两成，抽屉也跟着薄了。',
      mix: { must: ['T10'], alt: 2, echo: 0 },
      reward: 2500,
      cost: 2600,
      costNote: '货的料钱、跑腿打听的钱，还有这一夜的挑费。',
      rent: 0,
      open: [
        { who: '霍廷的人', tx: '别家都排着队收，你不卖，有的是人卖。' },
        { who: '阿吉', tx: '真的吗。' },
        { who: '小满', tx: '去看。' },
        { who: '阿吉', tx: '（跑出去，又跑回来）街上……没有别人收。' },
        { who: '云掌柜', tx: '他说的是「有」，不是「现在有」。' },
        { who: '小满', tx: '（看着那人）你的队，在哪。' },
        { who: '旁白', tx: '那人脸上的笑，僵了一下。' }
      ],
      betSpec: { base: 'T10', who: '云掌柜', q: '他说别家都在排队，你亲眼看见了吗？', make: b38 },
      calm: [
        { who: '阿吉', tx: '他骗我们。' },
        { who: '云掌柜', tx: '他没骗，他只是让我们自己吓自己。' },
        { who: '小满', tx: '一个假买家，压掉两成价。' },
        { who: '阿吉', tx: '那我们不卖了？' },
        { who: '云掌柜', tx: '不卖，也不按他的价卖。' },
        { who: '旁白', tx: '墨墨从门外回来，嘴里叼着一根别人的草标。' }
      ],
      close: [
        { who: '霍廷的人', tx: '不卖就算了。' },
        { who: '小满', tx: '卖。按原价的九成。' },
        { who: '霍廷的人', tx: '你凭什么。' },
        { who: '小满', tx: '凭街上真的没有第二家。你也一样。' },
        { who: '旁白', tx: '那人看了他很久，最后点了头。' },
        { who: '云掌柜', tx: '（低声）这一回，退路是你自己找的。' },
        { who: '小满', tx: '下一回，他会换个法子。' }
      ]
    },

    {
      n: 39,
      ch: 13,
      kicker: '第 三 十 九 夜 · 退 路',
      title: '抹个零头',
      boss: '压价蛇 · 第二窝',
      bossSub: '每次只让一点，加起来就是一整条退路',
      sub: '每次只让一点，加起来就是一整条退路。',
      hp: 138, guard: 0.18, maxTurn: 6,
      goal: '这一回不让到底，抽屉至少厚 100 文',
      goalTest: gainGoal(100),
      goalFail: '零头抹了又抹，最后一算，让掉的是一整条退路。',
      mix: { must: ['T10'], alt: 2, echo: 0 },
      reward: 2650,
      cost: 2750,
      costNote: '让掉的价、这一夜出的货，还有照常的挑费。',
      rent: 0,
      open: [
        { who: '霍廷的人', tx: '零头抹了，凑个整。' },
        { who: '小满', tx: '多少。' },
        { who: '霍廷的人', tx: '三成。' },
        { who: '云掌柜', tx: '三成不是零头。' },
        { who: '霍廷的人', tx: '那就再让一点，图个长久。' },
        { who: '小满', tx: '一点是多少。' },
        { who: '旁白', tx: '那人笑而不答，把契书往他面前推了推。' }
      ],
      betSpec: { base: 'T10', who: '云掌柜', q: '一次让一点，让到最后，退路还剩多少？', make: b39 },
      calm: [
        { who: '阿吉', tx: '先让一点，生意做成了再说。' },
        { who: '云掌柜', tx: '让出去的一点，不会自己回来。' },
        { who: '小满', tx: '第一次让三成，第二次让两成，第三次让一成。' },
        { who: '阿吉', tx: '加起来……' },
        { who: '云掌柜', tx: '加起来是六成。' },
        { who: '旁白', tx: '墨墨用爪子把契书往回拨了一寸。' }
      ],
      close: [
        { who: '小满', tx: '（把契书推回去）价可以让，退路不能让。' },
        { who: '霍廷的人', tx: '（收起笑）那就不谈了。' },
        { who: '云掌柜', tx: '不谈，货还在我们仓里。' },
        { who: '旁白', tx: '那人走后，小满在账本上写下：今日未让。' },
        { who: '阿吉', tx: '未让，也算一笔账？' },
        { who: '小满', tx: '算。它记的是你还能站住。' },
        { who: '旁白', tx: '门外，一辆马车停下。车上下来的人，抱着一只上锁的匣子。' }
      ]
    },

    {
      n: 40,
      ch: 14,
      kicker: '第 四 十 夜 · 卖 未 来',
      title: '对赌',
      boss: '泡沫龙 · 第二口气',
      bossSub: '钱先给你，做不到就要按更贵的价买回去',
      sub: '钱先给你，做不到就要按更贵的价买回去。',
      hp: 112, guard: 0.18, maxTurn: 4,
      goal: '这笔钱接下来，抽屉至少厚 80 文',
      goalTest: gainGoal(80),
      goalFail: '钱进了抽屉，回购的价也进了账。两年后的利息，今天先压上来。',
      mix: { must: ['T13'], alt: 2, echo: 0 },
      reward: 2550,
      cost: 2650,
      costNote: '谈契的茶钱、跑腿的钱，还有这一夜照常的挑费。',
      rent: 0,
      open: [
        { who: '旁白', tx: '抱匣子的人打开锁，里面是一叠崭新的银票。' },
        { who: '投资人', tx: '一千两，先给你。' },
        { who: '小满', tx: '利息呢。' },
        { who: '投资人', tx: '不要利息。只要两年后，铺子值两千两。' },
        { who: '云掌柜', tx: '到不了呢。' },
        { who: '投资人', tx: '到不了，我按一千二百两买回去。' },
        { who: '小满', tx: '（看着那张契）这是对赌。' }
      ],
      betSpec: { base: 'T13', who: '云掌柜', q: '钱先给你，做不到要按什么价买回去？', make: b40 },
      calm: [
        { who: '阿吉', tx: '一千两，白用两年？' },
        { who: '云掌柜', tx: '不是白用。做不到，要多掏二百两。' },
        { who: '小满', tx: '做得到，他分走一半；做不到，我们赔。' },
        { who: '阿吉', tx: '那……赢面大吗。' },
        { who: '云掌柜', tx: '赢面写在纸上，不在他嘴里。' },
        { who: '旁白', tx: '墨墨趴在银票上，压住最上面一张。' }
      ],
      close: [
        { who: '云掌柜', tx: '（翻到最后一页）回购的价，是按复利算的。' },
        { who: '小满', tx: '复利。' },
        { who: '云掌柜', tx: '利滚利，两年不止二百两。' },
        { who: '小满', tx: '（把契书合上）先算清楚，再签。' },
        { who: '投资人', tx: '（笑）账算得清，生意就做不大。' },
        { who: '小满', tx: '账算不清，铺子就没了。' },
        { who: '旁白', tx: '银票还摊在柜上。没人去动它。' }
      ]
    },

    {
      n: 41,
      ch: 14,
      kicker: '第 四 十 一 夜 · 卖 未 来',
      title: '值多少',
      boss: '泡沫龙 · 第二口气',
      bossSub: '按赚的算，还是按家底算，差得很远',
      sub: '按赚的算，还是按家底算，差得很远。',
      hp: 118, guard: 0.18, maxTurn: 4,
      goal: '估值这一关算清，抽屉至少厚 90 文',
      goalTest: gainGoal(90),
      goalFail: '按八倍作价，账上好看，抽屉里的钱却没跟上。',
      mix: { must: ['T14'], alt: 2, echo: 0 },
      reward: 2650,
      cost: 2750,
      costNote: '估价的中人钱、查家底的钱，还有这一夜的挑费。',
      rent: 0,
      open: [
        { who: '投资人', tx: '你这铺子，一年赚二百两。按八倍算，值一千六百两。' },
        { who: '云掌柜', tx: '按家底算呢。' },
        { who: '投资人', tx: '家底是死的。值钱的是以后。' },
        { who: '小满', tx: '以后没到，先把价抬上去了。' },
        { who: '投资人', tx: '所以叫估值。' },
        { who: '旁白', tx: '他把算盘拨得很快，快得像怕人看清。' }
      ],
      betSpec: { base: 'T14', who: '云掌柜', q: '按赚的算，还是按家底算，差在哪？', make: b41 },
      calm: [
        { who: '阿吉', tx: '八倍，好多。' },
        { who: '云掌柜', tx: '多出来的，是「以后」的钱。' },
        { who: '小满', tx: '以后赚不到，多出来的就要减掉。' },
        { who: '阿吉', tx: '减掉，账上就少一块。' },
        { who: '云掌柜', tx: '那一块，叫商誉。' },
        { who: '旁白', tx: '墨墨用尾巴扫过算盘，珠子乱了一排。' }
      ],
      close: [
        { who: '投资人', tx: '（收起算盘）那就按一千六。' },
        { who: '小满', tx: '按八百。' },
        { who: '投资人', tx: '你砍自己一半？' },
        { who: '小满', tx: '我按家底算。赚到的，才算我的。' },
        { who: '旁白', tx: '那人第一次认真地看了他一眼。' },
        { who: '云掌柜', tx: '（低声）这一刀，砍得对。' },
        { who: '小满', tx: '下一刀，他会换个地方砍。' }
      ]
    },

    {
      n: 42,
      ch: 14,
      kicker: '第 四 十 二 夜 · 卖 未 来',
      title: '工钱折成股',
      boss: '泡沫龙 · 第二口气',
      bossSub: '纸上的股，换不来明天的米',
      sub: '纸上的股，换不来明天的米。',
      hp: 142, guard: 0.18, maxTurn: 6,
      goal: '工钱发下去，抽屉至少厚 100 文',
      goalTest: gainGoal(100),
      goalFail: '工钱折成了股，米缸见了底，铺子里的人心也散了。',
      mix: { must: ['T15'], alt: 2, echo: 0 },
      reward: 2800,
      cost: 2900,
      costNote: '要发出去的工钱、要买的米，还有这一夜照常的挑费。',
      rent: 0,
      open: [
        { who: '阿吉', tx: '投资人说，工钱可以折成股。' },
        { who: '小满', tx: '谁的工钱。' },
        { who: '阿吉', tx: '我们的。伙计们的。' },
        { who: '云掌柜', tx: '折成股，明天买米拿什么。' },
        { who: '阿吉', tx: '……股。' },
        { who: '小满', tx: '米铺不收股。' },
        { who: '旁白', tx: '伙计们站在门口，谁也没说话。' }
      ],
      betSpec: { base: 'T15', who: '云掌柜', q: '工钱折成股，明天的米拿什么买？', make: b42 },
      calm: [
        { who: '阿吉', tx: '有了股，铺子好，我们也跟着好。' },
        { who: '云掌柜', tx: '铺子不好呢。' },
        { who: '小满', tx: '股在纸上，米在袋里。' },
        { who: '阿吉', tx: '那……不能全折。' },
        { who: '云掌柜', tx: '先留够吃饭的，再谈股。' },
        { who: '旁白', tx: '墨墨跳上米缸，缸底已经见了光。' }
      ],
      close: [
        { who: '投资人', tx: '（把契书推过来）签了，人人都是东家。' },
        { who: '小满', tx: '（把契书推回去）先发工钱。' },
        { who: '投资人', tx: '发了工钱，就没钱入股了。' },
        { who: '小满', tx: '那就不入。' },
        { who: '旁白', tx: '屋里静了很久。伙计们看着他，没人走。' },
        { who: '云掌柜', tx: '（低声）这一夜，你买回的是人心。' },
        { who: '小满', tx: '人心也要吃饭。明天，照发。' }
      ]
    },

    {
      n: 43,
      ch: 15,
      kicker: '第 四 十 三 夜 · 人',
      title: '裁两个人',
      boss: '冗员塔 · 重建',
      bossSub: '省下的工钱，和一整条街的客人，哪个重',
      sub: '省下的工钱，和一整条街的客人，哪个重。',
      hp: 122, guard: 0.18, maxTurn: 4,
      goal: '人保住了，抽屉至少厚 80 文',
      goalTest: gainGoal(80),
      goalFail: '人裁了，工钱省了，客人也跟着走了，抽屉没补回来。',
      mix: { must: ['T16'], alt: 2, echo: 0 },
      reward: 2700,
      cost: 2800,
      costNote: '两个人的工钱、留下的熟客，还有这一夜照常的挑费。',
      rent: 0,
      open: [
        { who: '旁白', tx: '新铺连着亏了两个月。管事的把名册摊在柜上。' },
        { who: '管事', tx: '裁两个人，一个月省八百。' },
        { who: '阿吉', tx: '裁谁。' },
        { who: '管事', tx: '最贵的两个。' },
        { who: '云掌柜', tx: '最贵的，往往也是最熟的。' },
        { who: '小满', tx: '熟客认人，不认招牌。' },
        { who: '旁白', tx: '名册上两个名字，被红笔圈了起来。' }
      ],
      betSpec: { base: 'T16', who: '云掌柜', q: '裁掉两个人，省下的工钱够不够补上走掉的客人？', make: b43 },
      calm: [
        { who: '阿吉', tx: '省八百，不少。' },
        { who: '小满', tx: '他们手上那批客，一个月带来多少。' },
        { who: '管事', tx: '账上没这一栏。' },
        { who: '云掌柜', tx: '没这一栏，不等于没有。' },
        { who: '小满', tx: '裁掉一个熟手，客人跟着走。' },
        { who: '旁白', tx: '门外，老陈正把一袋豆子扛进来。' }
      ],
      close: [
        { who: '管事', tx: '那裁不裁。' },
        { who: '小满', tx: '先算客人，再算工钱。' },
        { who: '管事', tx: '算客人？' },
        { who: '云掌柜', tx: '一个熟客一年来多少回，带多少人，账上有。' },
        { who: '小满', tx: '（翻开另一本账）先把这个数补上。' },
        { who: '旁白', tx: '红笔圈住的两个名字，被划掉了。名册合上时，老陈正好进门。' },
        { who: '阿吉', tx: '（小声）这一回，保住了。' }
      ]
    },

    {
      n: 44,
      ch: 15,
      kicker: '第 四 十 四 夜 · 人',
      title: '培训先砍了',
      boss: '冗员塔 · 重建',
      bossSub: '省下的课钱，会从返工里长回来',
      sub: '省下的课钱，会从返工里长回来。',
      hp: 120, guard: 0.18, maxTurn: 4,
      goal: '课钱保住了，抽屉至少厚 90 文',
      goalTest: gainGoal(90),
      goalFail: '课钱省了，料切坏了三块，返工把省下的又赔了进去。',
      mix: { must: ['T17'], alt: 2, echo: 0 },
      reward: 2800,
      cost: 2900,
      costNote: '课钱、切坏的料、返工的工，还有这一夜的挑费。',
      rent: 0,
      open: [
        { who: '管事', tx: '培训的钱，先砍了吧。' },
        { who: '小满', tx: '砍了，新人怎么上手。' },
        { who: '管事', tx: '边做边学。' },
        { who: '云掌柜', tx: '边做边学，做坏的算谁的。' },
        { who: '管事', tx: '……算铺子的。' },
        { who: '旁白', tx: '工坊里，新来的伙计正把一块料切歪。' }
      ],
      betSpec: { base: 'T17', who: '云掌柜', q: '培训的钱省了，返工的钱谁来出？', make: b44 },
      calm: [
        { who: '阿吉', tx: '切歪一块，赔一块。' },
        { who: '小满', tx: '一块料多少钱。' },
        { who: '阿吉', tx: '三百。' },
        { who: '云掌柜', tx: '培训一个月多少钱。' },
        { who: '阿吉', tx: '五百。' },
        { who: '旁白', tx: '墨墨跳上料台，把切歪的那块拨到一边。' }
      ],
      close: [
        { who: '小满', tx: '（合上账）培训不砍。' },
        { who: '管事', tx: '那钱从哪出。' },
        { who: '云掌柜', tx: '从返工里省。' },
        { who: '小满', tx: '切歪三块，就够一个月课钱。' },
        { who: '旁白', tx: '管事没再说话。工坊里，新伙计把那块料重新摆正。' },
        { who: '阿吉', tx: '（小声）原来省钱，也有省错的时候。' }
      ]
    },

    {
      n: 45,
      ch: 15,
      kicker: '第 四 十 五 夜 · 人',
      title: '底薪不要了',
      boss: '冗员塔 · 重建',
      bossSub: '固定改提成，省的是底薪，丢的是稳当',
      sub: '固定改提成，省的是底薪，丢的是稳当。',
      hp: 145, guard: 0.18, maxTurn: 6,
      goal: '工钱簿改稳，抽屉至少厚 100 文',
      goalTest: gainGoal(100),
      goalFail: '底薪砍了，淡季一来，人都走了，柜台后面空了一半。',
      mix: { must: ['T18'], alt: 2, echo: 0 },
      reward: 2950,
      cost: 3050,
      costNote: '留住的底薪、淡季的挑费，还有这一夜照常的料钱。',
      rent: 0,
      open: [
        { who: '管事', tx: '伙计们的工钱，改成提成吧。' },
        { who: '小满', tx: '底薪呢。' },
        { who: '管事', tx: '不要底薪，多卖多得。' },
        { who: '云掌柜', tx: '淡季呢。' },
        { who: '管事', tx: '淡季，就少得。' },
        { who: '小满', tx: '淡季少得，人就走。' },
        { who: '旁白', tx: '门外的雨下了三天，店里一个客人都没有。' }
      ],
      betSpec: { base: 'T18', who: '云掌柜', q: '底薪不要了，淡季吃什么？', make: b45 },
      calm: [
        { who: '阿吉', tx: '提成听着公平。' },
        { who: '云掌柜', tx: '公平是公平，可人要吃饭。' },
        { who: '小满', tx: '固定底薪，买的是他留下来。' },
        { who: '阿吉', tx: '留下来，淡季也有工钱。' },
        { who: '云掌柜', tx: '那笔钱，是铺子的底。' },
        { who: '旁白', tx: '墨墨蜷在灶边，灶里的火比平时小。' }
      ],
      close: [
        { who: '管事', tx: '那……留多少底薪。' },
        { who: '小满', tx: '留够吃饭的。' },
        { who: '管事', tx: '剩下的，做提成？' },
        { who: '云掌柜', tx: '剩下的，做提成。' },
        { who: '旁白', tx: '新的工钱簿写好后，伙计们一个一个按了手印。' },
        { who: '小满', tx: '（看着手印）这一夜，保住的不是账，是人。' }
      ]
    },

    {
      n: 46,
      ch: 16,
      kicker: '第 四 十 六 夜 · 灰 账',
      title: '两本账，又来了',
      boss: '灰账判官 · 回庭',
      bossSub: '两间铺子的账，翻开来对不上',
      sub: '两间铺子的账，翻开来对不上。',
      hp: 125, guard: 0.18, maxTurn: 4,
      goal: '两本并一本，抽屉至少厚 80 文',
      goalTest: gainGoal(80),
      goalFail: '两本账并成一本，差的那一截没查清，抽屉先薄了。',
      mix: { must: ['T19'], alt: 2, echo: 0 },
      reward: 2850,
      cost: 2950,
      costNote: '查账的饭钱、翻账的人手，还有这一夜照常的挑费。',
      rent: 0,
      open: [
        { who: '旁白', tx: '朱书吏第二次来，带了两只箱子。' },
        { who: '朱书吏', tx: '一间铺子一本账。两本对不上。' },
        { who: '小满', tx: '哪对不上。' },
        { who: '朱书吏', tx: '新铺的进货，记在老铺的账上。' },
        { who: '云掌柜', tx: '（沉默）' },
        { who: '小满', tx: '差多少。' },
        { who: '朱书吏', tx: '四十串。' },
        { who: '旁白', tx: '两只箱子打开，两本账簿并排摆着。' }
      ],
      betSpec: { base: 'T19', who: '云掌柜', q: '两本账对不上，差的那一截记在谁头上？', make: b46 },
      calm: [
        { who: '阿吉', tx: '记在哪本，不都是我们的钱？' },
        { who: '云掌柜', tx: '钱是我们的，账要分得清。' },
        { who: '小满', tx: '分不清，查起来就是两本账。' },
        { who: '阿吉', tx: '两本账，很严重吗。' },
        { who: '朱书吏', tx: '严重的是，你不知道哪本是真的。' },
        { who: '旁白', tx: '墨墨卧在两本账中间，压住其中一本的角。' }
      ],
      close: [
        { who: '小满', tx: '（把两本账并到一起）那就做一本。' },
        { who: '朱书吏', tx: '做一本，要一条线。' },
        { who: '云掌柜', tx: '进货、出货、收钱，一条线。' },
        { who: '小满', tx: '（提笔）从今天起，两家店，一本账。' },
        { who: '旁白', tx: '朱书吏看着他写，没有催。' },
        { who: '阿吉', tx: '（小声）那多出来的四十串呢。' },
        { who: '小满', tx: '（停笔）先查清是谁记的。' }
      ]
    },

    {
      n: 47,
      ch: 16,
      kicker: '第 四 十 七 夜 · 灰 账',
      title: '买张票冲一冲',
      boss: '灰账判官 · 回庭',
      bossSub: '买来的票，冲不平真的账',
      sub: '买来的票，冲不平真的账。',
      hp: 130, guard: 0.18, maxTurn: 4,
      goal: '这张票没买，抽屉至少厚 90 文',
      goalTest: gainGoal(90),
      goalFail: '票买了，账上好看了一阵，查下来还是从抽屉里赔。',
      mix: { must: ['T20'], alt: 2, echo: 0 },
      reward: 2950,
      cost: 3050,
      costNote: '买票的钱、补账的工夫，还有这一夜照常的挑费。',
      rent: 0,
      open: [
        { who: '掮客', tx: '（凑过来）账上不是还差一截吗。买张票，冲一下。' },
        { who: '小满', tx: '票多少钱。' },
        { who: '掮客', tx: '一千的票，一百三。' },
        { who: '云掌柜', tx: '能省多少税。' },
        { who: '掮客', tx: '一百。' },
        { who: '小满', tx: '买票一百三，省税一百。' },
        { who: '掮客', tx: '账上好看啊。' },
        { who: '旁白', tx: '那张票很新，新得能闻到墨味。' }
      ],
      betSpec: { base: 'T20', who: '云掌柜', q: '买来的票，能把账冲平吗？', make: b47 },
      calm: [
        { who: '阿吉', tx: '账好看了，有什么用。' },
        { who: '云掌柜', tx: '查起来，好看会变成难看。' },
        { who: '小满', tx: '一百三买一百，先亏三十。' },
        { who: '掮客', tx: '查不到，就不亏。' },
        { who: '云掌柜', tx: '查到了呢。' },
        { who: '旁白', tx: '墨墨一爪把那张票按住，按出一个印。' }
      ],
      close: [
        { who: '小满', tx: '（把票推回去）不买。' },
        { who: '掮客', tx: '（收起笑）你们这样，做不大。' },
        { who: '云掌柜', tx: '做不大，也比做假强。' },
        { who: '小满', tx: '账上差的那一截，我们自己补。' },
        { who: '旁白', tx: '掮客走后，小满把那张票的印子记在账本上：某日，拒。' },
        { who: '阿吉', tx: '拒也记账？' },
        { who: '小满', tx: '记。下次来，就有据可查。' }
      ]
    },

    {
      n: 48,
      ch: 16,
      kicker: '第 四 十 八 夜 · 灰 账',
      title: '按最低的交',
      boss: '灰账判官 · 回庭',
      bossSub: '按最低交，差的那一截迟早要补',
      sub: '按最低交，差的那一截迟早要补。',
      hp: 148, guard: 0.18, maxTurn: 6,
      goal: '足额交完，抽屉至少厚 100 文',
      goalTest: gainGoal(100),
      goalFail: '按最低交了，手上宽了一时，账上却挂着一笔躲不掉的数。',
      mix: { must: ['T21'], alt: 2, echo: 0 },
      reward: 3100,
      cost: 3200,
      costNote: '足额交的税、账房的工钱，还有这一夜照常的挑费。',
      rent: 0,
      open: [
        { who: '账房', tx: '今年的税，按最低的交吧。' },
        { who: '小满', tx: '最低是多少。' },
        { who: '账房', tx: '实缴的六成。' },
        { who: '云掌柜', tx: '剩下的四成呢。' },
        { who: '账房', tx: '先挂着，等查了再说。' },
        { who: '小满', tx: '查了，就不止四成。' },
        { who: '旁白', tx: '账房把算盘往下一压，珠子没响。' }
      ],
      betSpec: { base: 'T21', who: '云掌柜', q: '按最低交，少交的那一截，早晚要补吗？', make: b48 },
      calm: [
        { who: '阿吉', tx: '先少交，手上就宽裕。' },
        { who: '云掌柜', tx: '宽裕的是今天，紧的是明天。' },
        { who: '小满', tx: '四成挂在那，是一笔躲不掉的账。' },
        { who: '阿吉', tx: '那现在交？' },
        { who: '云掌柜', tx: '现在交，账是干净的。' },
        { who: '旁白', tx: '墨墨趴在税单上，尾巴一下一下地拍。' }
      ],
      close: [
        { who: '小满', tx: '（提笔）按实缴的足额交。' },
        { who: '账房', tx: '东家，这一笔出去，抽屉就薄了。' },
        { who: '云掌柜', tx: '薄了，睡得着。' },
        { who: '旁白', tx: '税单盖上印，账房的手停了一下。' },
        { who: '小满', tx: '（低声）账干净，人才站得直。' },
        { who: '阿吉', tx: '（看着门外）霍廷的人来了。' },
        { who: '旁白', tx: '他手里抱着一本很厚的总账。' }
      ]
    },

    {
      n: 49,
      ch: 17,
      kicker: '第 四 十 九 夜 · 总 账',
      title: '利润不是现金',
      boss: '霍廷 · 总账塔 · 再立',
      bossSub: '账上赚了，抽屉里没有',
      sub: '账上赚了，抽屉里没有。',
      hp: 108, guard: 0.15, maxTurn: 5,
      goal: '三张表对完，抽屉至少厚 80 文',
      goalTest: gainGoal(80),
      goalFail: '利润表上说赚了，现金表上说没有，你只信了一张。',
      mix: { must: ['T22'], alt: 2, echo: 0 },
      reward: 3000,
      cost: 3100,
      costNote: '查三张表的工夫、中人的茶钱，还有这一夜的挑费。',
      rent: 0,
      open: [
        { who: '霍廷', tx: '（把总账摊开）这是你两间铺子一年的账。' },
        { who: '小满', tx: '赚了多少。' },
        { who: '霍廷', tx: '账上，赚了三百两。' },
        { who: '云掌柜', tx: '抽屉里呢。' },
        { who: '霍廷', tx: '（翻页）少一百两。' },
        { who: '小满', tx: '赚了钱，现金少了。' },
        { who: '霍廷', tx: '有什么奇怪。钱都在「应收」里。' },
        { who: '旁白', tx: '总账上，「应收」那一栏，比利润还长。' }
      ],
      betSpec: { base: 'T22', who: '云掌柜', q: '账上赚了，抽屉里为什么没有？', make: b49 },
      calm: [
        { who: '阿吉', tx: '应收，不就是别人欠我们的？' },
        { who: '云掌柜', tx: '欠着，就没到手。' },
        { who: '小满', tx: '利润是算出来的，现金是摸得到的。' },
        { who: '阿吉', tx: '那到底哪个算赚。' },
        { who: '云掌柜', tx: '两个都要看。' },
        { who: '旁白', tx: '墨墨跳到总账上，压住「应收」那一页。' }
      ],
      close: [
        { who: '霍廷', tx: '（合上账）你看哪一张表。' },
        { who: '小满', tx: '三张都看。' },
        { who: '霍廷', tx: '（挑眉）' },
        { who: '小满', tx: '利润、现金、家底，少一张，账就是残的。' },
        { who: '旁白', tx: '霍廷第一次没有笑。' },
        { who: '云掌柜', tx: '（低声）他今天来，不是来教你的。' },
        { who: '小满', tx: '我知道。他是来看我算得对不对。' }
      ]
    },

    {
      n: 50,
      ch: 17,
      kicker: '第 五 十 夜 · 总 账',
      title: '买贵的那间铺子',
      boss: '霍廷 · 总账塔 · 再立',
      bossSub: '多付出去的钱，不会自己变回来',
      sub: '多付出去的钱，不会自己变回来。',
      hp: 112, guard: 0.16, maxTurn: 5,
      goal: '这间铺子没买贵，抽屉至少厚 90 文',
      goalTest: gainGoal(90),
      goalFail: '多付的那截记成了商誉，减起值来，抽屉跟着薄。',
      mix: { must: ['T23'], alt: 2, echo: 0 },
      reward: 3100,
      cost: 3200,
      costNote: '估价的钱、查家底的钱，还有这一夜照常的挑费。',
      rent: 0,
      open: [
        { who: '霍廷', tx: '我这间铺子，一千二百两卖你。' },
        { who: '小满', tx: '家底值多少。' },
        { who: '霍廷', tx: '八百两。' },
        { who: '云掌柜', tx: '多出来的四百两，是什么。' },
        { who: '霍廷', tx: '是名头。' },
        { who: '小满', tx: '名头，会减值吗。' },
        { who: '霍廷', tx: '（笑）名头怎么会减。' },
        { who: '旁白', tx: '他把契书推过来，纸上的「商誉」两个字写得很重。' }
      ],
      betSpec: { base: 'T23', who: '云掌柜', q: '多付出去的钱，会自己变回来吗？', make: b50 },
      calm: [
        { who: '阿吉', tx: '名头也能卖钱？' },
        { who: '云掌柜', tx: '能。可名头不值钱的时候，账上要减。' },
        { who: '小满', tx: '减多少。' },
        { who: '云掌柜', tx: '减到它值多少为止。' },
        { who: '阿吉', tx: '那……四百两可能全没。' },
        { who: '旁白', tx: '墨墨趴在「商誉」两个字上，尾巴扫了扫。' }
      ],
      close: [
        { who: '小满', tx: '（把契书推回去）按八百两，我买。' },
        { who: '霍廷', tx: '名头呢。' },
        { who: '小满', tx: '名头，我自己做。' },
        { who: '旁白', tx: '霍廷看了他很久，最后把契书收了回去。' },
        { who: '云掌柜', tx: '（低声）这一回，你没替他的名头付钱。' },
        { who: '小满', tx: '下一回，他会拿别的东西来。' }
      ]
    },

    {
      n: 51,
      ch: 17,
      kicker: '第 五 十 一 夜 · 总 账',
      title: '左手倒右手',
      boss: '霍廷 · 总账塔 · 再立',
      bossSub: '两家铺子互卖，全城的钱一分没多',
      sub: '两家铺子互卖，全城的钱一分没多。',
      hp: 120, guard: 0.16, maxTurn: 6,
      goal: '把这一招看穿，抽屉至少厚 100 文',
      goalTest: gainGoal(100),
      goalFail: '账上多了收入，仓里没多货，抽屉也没多钱。',
      mix: { must: ['T24'], alt: 2, echo: 0 },
      reward: 3300,
      cost: 3400,
      costNote: '查两家铺子的工夫、中人的钱，还有这一夜照常的挑费。',
      rent: 0,
      open: [
        { who: '阿吉', tx: '霍廷的两间铺子，互相买货！' },
        { who: '小满', tx: '买了多少。' },
        { who: '阿吉', tx: '五百两。账上记了收入。' },
        { who: '云掌柜', tx: '钱呢。' },
        { who: '阿吉', tx: '……从左兜到右兜。' },
        { who: '小满', tx: '那全城的钱，多了吗。' },
        { who: '阿吉', tx: '没有。' },
        { who: '旁白', tx: '两本账上各多了一行，城里的钱一文没多。' }
      ],
      betSpec: { base: 'T24', who: '云掌柜', q: '两家铺子互买，全城的钱多了吗？', make: b51 },
      calm: [
        { who: '阿吉', tx: '账好看，有什么用。' },
        { who: '云掌柜', tx: '好看给外人看。' },
        { who: '小满', tx: '外人看见收入，看不见东家是同一个人。' },
        { who: '阿吉', tx: '那我们也这么干？' },
        { who: '云掌柜', tx: '干了，账就是假的。' },
        { who: '旁白', tx: '墨墨把两本账往两边拨开，中间空出一条缝。' }
      ],
      close: [
        { who: '小满', tx: '（把两本账合上）不学。' },
        { who: '阿吉', tx: '可他们做得比我们大。' },
        { who: '小满', tx: '大在纸上，不在仓里。' },
        { who: '旁白', tx: '窗外，霍廷的总账塔还亮着灯。' },
        { who: '云掌柜', tx: '（收拾柜台）明天，回老铺。' },
        { who: '小满', tx: '回去做什么。' },
        { who: '云掌柜', tx: '回去算一杯茶。' }
      ]
    },

    {
      n: 52,
      ch: 18,
      kicker: '第 五 十 二 夜 · 回 到 第 一 本',
      title: '一杯茶的成本',
      boss: '毛利兽 · 回柜',
      bossSub: '铺子大了，一杯茶还是那杯茶',
      sub: '铺子大了，一杯茶还是那杯茶。',
      hp: 132, guard: 0.18, maxTurn: 4,
      goal: '这一杯算清，抽屉至少厚 80 文',
      goalTest: gainGoal(80),
      goalFail: '一杯茶算到最后，房租和人工都没摊进去，账还是虚的。',
      mix: { must: ['T1'], alt: 2, echo: 0 },
      reward: 3200,
      cost: 3300,
      costNote: '料钱、杯子、房租、人工、灯油柴火，一样一样摊进这一杯。',
      rent: 0,
      share: 0.15,
      open: [
        { who: '旁白', tx: '第二天，小满关了总号的门，回到最早那间铺子。' },
        { who: '阿吉', tx: '怎么回来了。' },
        { who: '小满', tx: '回来算一杯茶。' },
        { who: '阿吉', tx: '一杯茶，有什么好算的。' },
        { who: '小满', tx: '铺子大了，这杯茶就没算清过。' },
        { who: '云掌柜', tx: '（把旧算盘推过来）算吧。' },
        { who: '旁白', tx: '柜台上还是那只缺口杯。' }
      ],
      betSpec: { base: 'T1', who: '云掌柜', q: '一杯茶卖八文，成本到底几文？', make: b52 },
      calm: [
        { who: '阿吉', tx: '茶钱八文，豆子三文，杯子一文。' },
        { who: '小满', tx: '还有呢。' },
        { who: '阿吉', tx: '……房租。' },
        { who: '云掌柜', tx: '人工、灯油、柴火。' },
        { who: '小满', tx: '都摊进一杯里，才算毛利。' },
        { who: '旁白', tx: '墨墨跳上柜台，蹲在缺口杯旁边。' }
      ],
      close: [
        { who: '阿吉', tx: '算出来，一杯赚两文。' },
        { who: '小满', tx: '两文，也不少。' },
        { who: '云掌柜', tx: '少，可是真的。' },
        { who: '旁白', tx: '门外有人送来一张纸，是平台想替他卖茶。' },
        { who: '阿吉', tx: '平台说，能带好多客人。' },
        { who: '小满', tx: '（看着那张纸）先算它抽多少。' }
      ]
    },

    {
      n: 53,
      ch: 18,
      kicker: '第 五 十 三 夜 · 回 到 第 一 本',
      title: '平台抽两成',
      boss: '毛利兽 · 回柜',
      bossSub: '多来的单，要先扣掉平台那一份',
      sub: '多来的单，要先扣掉平台那一份。',
      hp: 130, guard: 0.18, maxTurn: 5,
      goal: '多来的单接住，抽屉至少厚 50 文',
      goalTest: gainGoal(50),
      goalFail: '单多了，平台抽走了两成，人手也跟着多，抽屉没厚起来。',
      mix: { must: ['T1'], alt: 2, echo: 0 },
      reward: 3350,
      cost: 3450,
      costNote: '平台抽成、多请的人手、多买的料，还有这一夜的挑费。',
      rent: 0,
      share: 0.15,
      open: [
        { who: '阿吉', tx: '平台说，一单抽两成，客人能多一倍。' },
        { who: '小满', tx: '多一倍，是多少。' },
        { who: '阿吉', tx: '一天多十单。' },
        { who: '云掌柜', tx: '一单多少钱。' },
        { who: '阿吉', tx: '十五文。' },
        { who: '小满', tx: '抽两成，剩十二。' },
        { who: '云掌柜', tx: '本钱九文。' },
        { who: '旁白', tx: '算盘珠子动了两下。' }
      ],
      betSpec: { base: 'T1', who: '云掌柜', q: '平台抽两成，多来的单还赚不赚？', make: b53 },
      calm: [
        { who: '阿吉', tx: '一单还能赚三文。' },
        { who: '小满', tx: '多出来的十单，赚三十文。' },
        { who: '云掌柜', tx: '不多。' },
        { who: '阿吉', tx: '可客人多了。' },
        { who: '小满', tx: '客人多了，人手也要多。' },
        { who: '旁白', tx: '墨墨趴在算盘边，尾巴尖轻轻敲着桌面。' }
      ],
      close: [
        { who: '小满', tx: '（提笔）接。' },
        { who: '阿吉', tx: '才赚三十文，也接？' },
        { who: '小满', tx: '三十文是真的。比账上好看的那些真。' },
        { who: '旁白', tx: '平台的人走后，订单一张一张进来。' },
        { who: '云掌柜', tx: '（低声）两间铺子，一杯茶。' },
        { who: '小满', tx: '（点头）明天，算总账。' }
      ]
    },

    {
      n: 54,
      ch: 18,
      kicker: '第 五 十 四 夜 · 回 到 第 一 本',
      title: '两间铺子，一杯茶',
      boss: '毛利兽 · 回柜',
      bossSub: '招牌上两个姓，柜台后还是那杯茶',
      sub: '招牌上两个姓，柜台后还是那杯茶。',
      hp: 150, guard: 0.20, maxTurn: 7,
      goal: '两本合一本，抽屉至少厚 30 文',
      goalTest: gainGoal(30),
      goalFail: '两间铺子的账合到一起，毛利率算错了，抽屉也跟着错。',
      mix: { must: ['T1'], alt: 2, echo: 0 },
      reward: 3600,
      cost: 3700,
      costNote: '两家店的料钱、人工、房租，还有这一夜最后一笔挑费。',
      rent: 0,
      share: 0.15,
      open: [
        { who: '旁白', tx: '最后一个晚上，两间铺子的账都摆在了柜台上。' },
        { who: '阿吉', tx: '老铺赚的，新铺亏的，要合在一起算吗。' },
        { who: '小满', tx: '合。' },
        { who: '云掌柜', tx: '合之前，先分开看。' },
        { who: '小满', tx: '老铺毛利三成，新铺一成五。' },
        { who: '阿吉', tx: '合起来是多少。' },
        { who: '小满', tx: '（拨算盘）两间店合起来，两成半。' },
        { who: '旁白', tx: '招牌上刻着两个姓。风一吹，灯笼晃了晃。' }
      ],
      betSpec: { base: 'T1', who: '云掌柜', q: '两间铺子的毛利，合起来怎么算？', make: b54 },
      calm: [
        { who: '阿吉', tx: '两间铺子，还是一杯茶。' },
        { who: '小满', tx: '一杯茶算不清，两间铺子就是两本糊涂账。' },
        { who: '云掌柜', tx: '现在算得清了。' },
        { who: '阿吉', tx: '算清了，然后呢。' },
        { who: '小满', tx: '然后，明天照常开门。' },
        { who: '旁白', tx: '墨墨跳上柜台，蹲在那只缺口杯旁边，尾巴上的火照着杯沿。' }
      ],
      close: [
        { who: '薛渡', tx: '（站在门口）两间铺子，招牌上有我的姓。' },
        { who: '小满', tx: '有。' },
        { who: '薛渡', tx: '账上，也有我一份？' },
        { who: '小满', tx: '有。按你入股那天说的，一分不少。' },
        { who: '薛渡', tx: '（看了他很久）你学得真快。' },
        { who: '小满', tx: '我学的不是快。我学的是，一杯一杯算。' },
        { who: '旁白', tx: '薛渡走了。门没关，风把柜台上的账页吹翻了一页。' },
        { who: '云掌柜', tx: '（把账页按住）明天还开门吗。' },
        { who: '小满', tx: '开。' },
        { who: '旁白', tx: '第二天，两块招牌都亮着。柜台后头站着的，还是那个会算一杯茶的人。' }
      ]
    }
];


function b1(rnd) {
  var cups = 12 + rndInt(rnd, 0, 2) * 2;
  var price = 4, cost = 6;
  var got = cups * price;
  var out = cups * cost;
  var lose = out - got;
  return {
    pre: '一下要 ' + cups + ' 杯，' + price + ' 文一杯。豆子加杯子，一杯 ' + cost + ' 文。',
    opts: [
      { v: '多 ' + got + ' 文', wrong: '你只数了收进来的钱。' },
      { v: '少 ' + lose + ' 文', ok: 1 },
      { v: '不赚不亏', wrong: '量大了，账不会自己平。' }
    ],
    why: '收进来 ' + got + ' 文，花出去 ' + out + ' 文。差的那 ' + lose + ' 文，是你自己贴的 —— 一杯贴 ' + (cost - price) + ' 文，' + cups + ' 杯就是 ' + lose + '。',
    say: '卖一杯倒贴 ' + (cost - price) + ' 文，卖得越多亏得越快。'
  };
}

function b2(rnd) {
  var cups = 4 + rndInt(rnd, 0, 2);
  var price = 5, cost = 6, coupon = 5;
  var got = cups * price - coupon;
  var out = cups * cost;
  var lose = out - got;
  return {
    pre: cups + ' 杯，一杯 ' + price + ' 文。凑够二十，券减 ' + coupon + '。' + cups + ' 杯的本钱，' + out + ' 文。',
    opts: [
      { v: '赚 ' + got + ' 文', wrong: got + ' 文是你收到的，不是你赚的。' },
      { v: '亏 ' + lose + ' 文', ok: 1 },
      { v: '不赚不亏', wrong: '少收的 ' + coupon + ' 文，总得有人出。' }
    ],
    why: '你收到 ' + got + ' 文，出去 ' + out + ' 文的货。差的那 ' + lose + ' 文，是从抽屉里补的。',
    say: '券上减的那 ' + coupon + ' 文，是从我抽屉里掏的。'
  };
}

function b3(rnd) {
  var boxes = 8 + rndInt(rnd, 0, 4);
  var price = 10, cost = 7;
  var offOpts = [{ off: 2, label: '八折' }, { off: 3, label: '七折' }];
  var d = offOpts[rndInt(rnd, 0, 1)];
  var full = boxes * price;
  var cut = boxes * d.off;              /* 砍掉的钱 */
  var gainFull = boxes * (price - cost);
  var gainDisc = full - cut - boxes * cost;
  return {
    pre: boxes + ' 箱，一箱 ' + price + ' 文，本钱 ' + cost + ' 文。他给' + d.label + '。',
    opts: [
      {
        v: '少赚 ' + boxes + ' 文',
        wrong: '一成是一箱 1 文，' + boxes + ' 箱才 ' + boxes + ' 文。他砍的是一箱 ' + d.off + ' 文。'
      },
      { v: '少赚 ' + cut + ' 文', ok: 1 },
      { v: '不差，量大了', wrong: '量大了，本钱也跟着大了。' }
    ],
    why: '原价卖这 ' + boxes + ' 箱赚 ' + gainFull + ' 文，' + d.label + '卖只赚 ' + gainDisc + ' 文。少的那 ' + cut + ' 文，正是被砍掉的 ' + d.off + ' 成。',
    say: '减价砍的不是价签，是我的利。'
  };
}


function b4(rnd) {
  var goods = 1000 + rndInt(rnd, 0, 2) * 200;
  var recv = Math.round(goods * 1.5);
  var gross = recv - goods;
  return {
    pre: '豆子 ' + goods + ' 文，是赊的，月中就要还。鱼行月底付 ' + recv + ' 文。',
    opts: [
      { v: '垫 ' + goods + ' 文', ok: 1 },
      { v: '垫 ' + gross + ' 文', wrong: '那是账面赚的，可它月底才存在。' },
      { v: '一分不用垫', wrong: '鱼行付钱在月底，豆行要钱在月中。' }
    ],
    why: '账面你赚 ' + gross + ' 文。可鱼行的钱月底才到，豆行月中就来要 ' + goods + ' 文。中间这半个月，你一分钱都没收到，' + goods + ' 文却得先掏出来。赚的那 ' + gross + ' 文，补不了这个窟窿。',
    say: '收钱的日子在后面，还钱的日子在前面。'
  };
}

function b5(rnd) {
  var mat = 1800 + rndInt(rnd, 0, 2) * 200;
  var recv = Math.round(mat * 1.3);
  var gross = recv - mat;
  var interest = Math.round(mat * 0.06);
  var real = gross - interest;
  return {
    pre: '料钱 ' + mat + ' 文，现在就得付。商会三个月后付 ' + recv + ' 文。赊货簿的月息两分。',
    opts: [
      { v: '赚 ' + gross + ' 文', wrong: '这三个月里，' + mat + ' 文不在你手上。' },
      { v: '赚 ' + real + ' 文', ok: 1 },
      { v: '赚 ' + interest + ' 文', wrong: '利息是要扣掉的，不是赚到的。' }
    ],
    why: '收入减料钱是 ' + gross + ' 文。可这三个月你手上少了 ' + mat + ' 文，按两分利算要付 ' + interest + ' 文利息。' + gross + ' 减 ' + interest + '，剩 ' + real + ' 文。垫出去的钱，本身也是要花钱的。',
    say: '钱压在别人手上，也是要付利息的。'
  };
}

function b6(rnd) {
  var owe = 1800 + rndInt(rnd, 0, 2) * 200;
  var borrow = owe + 400;
  var after = Math.round(borrow * 1.2);
  var more = after - owe;
  return {
    pre: '你现在欠 ' + owe + ' 文。他借你 ' + borrow + ' 文还掉它，三个月后要 ' + after + ' 文。',
    opts: [
      { v: '没多欠，换了个债主', wrong: '账主换了，数没换。而且数变大了。' },
      { v: '多欠 ' + more + ' 文', ok: 1 },
      { v: '多欠 400 文', wrong: '那是多借的那部分。利息还没算。' }
    ],
    why: '旧的 ' + owe + ' 文没了，新的 ' + after + ' 文来了。一来一去，你比原来多欠 ' + more + ' 文。借新还旧不减少债务，它只把到期日往后挪 —— 而挪一次，数就大一圈。',
    say: '债主换了，数没换。'
  };
}

function b7(rnd) {
  var n = 60;
  var price = 8, cost = 6;
  var k = 10 + rndInt(rnd, 0, 2) * 5;      /* 10 / 15 / 20 壶被判不合格 */
  var got = price * (n - k);
  var full = price * n;
  var gross = (price - cost) * n;
  return {
    pre: '这一批交了 ' + n + ' 壶，一壶 ' + price + ' 文，料钱一壶 ' + cost + ' 文。第九页那条念下来，判了 ' + k + ' 壶不合格。',
    opts: [
      { v: '到手 ' + full + ' 文', wrong: '照合同上的数收。可那 ' + k + ' 壶没结。' },
      { v: '到手 ' + got + ' 文', ok: 1 },
      { v: '到手 ' + gross + ' 文', wrong: '那是你赚的部分，不是收到手的钱。' }
    ],
    why: '交上去 ' + n + ' 壶，只有 ' + (n - k) + ' 壶结了账。' + (n - k) + ' × ' + price + ' = ' + got + ' 文。那 ' + k + ' 壶的料钱你照付了，一分钱没换回来 —— 白交 ' + (k * price) + ' 文。',
    say: '判了不合格的那几壶，料钱是我出的。'
  };
}

function b8(rnd) {
  var rounds = 2, day = 40;
  var m = 5 + rndInt(rnd, 0, 2);           /* 5 / 6 / 7 版 */
  var waste = (m - rounds) * day;
  return {
    pre: '纸上写，改两版以内不收钱。这一单改到了第 ' + m + ' 版。改一版，一个工一天，' + day + ' 文。',
    opts: [
      { v: '白干 ' + waste + ' 文', ok: 1 },
      { v: '白干 ' + (m * day) + ' 文', wrong: '前两版纸上写着不收钱，那两版不算白干。' },
      { v: '一分没白干', wrong: '「就改一下」改到第 ' + m + ' 版，人还在，钱没进。' }
    ],
    why: '改到第 ' + m + ' 版，前面两版纸上包了。多出来 ' + (m - rounds) + ' 版，每一版一个工一天：' + (m - rounds) + ' × ' + day + ' = ' + waste + ' 文。这 ' + waste + ' 文没有任何人付给你。',
    say: '改到第 ' + m + ' 版，前面两版是纸上包了的。'
  };
}

function b9(rnd) {
  var n = 80, price = 9;
  var k = 20 + rndInt(rnd, 0, 2) * 5;      /* 20 / 25 / 30 壶 */
  var lost = price * k;
  return {
    pre: '这一批交了 ' + n + ' 壶，一壶 ' + price + ' 文。上一批那个人口头答应过，价钱照旧。新来验收的照纸上那条念，判了 ' + k + ' 壶不合格。',
    opts: [
      { v: '不少，他答应过', wrong: '答应他的那个人已经不在这片了。' },
      { v: '少收 ' + lost + ' 文', ok: 1 },
      { v: '少收 ' + (price * n) + ' 文', wrong: '那是整批的钱。只判了 ' + k + ' 壶。' }
    ],
    why: '判了 ' + k + ' 壶不合格，' + k + ' × ' + price + ' = ' + lost + ' 文收不回来。答应过的那句话，纸上没有一个字；而纸上写的那些，换个人念还是那些字。',
    say: '答应过的话，纸上没有一个字。'
  };
}
function b10(rnd) {
  var n = 200, old = 10, now = 6;
  var cut = (old - now) * n;
  return {
    pre: '这一批两百壶。原本一壶卖十文，苗管事只给六文。你的料钱一壶六文，一文没降。',
    opts: [
      { v: '不算少收，反正一分不赚', wrong: '不赚是真的。可你本来一壶赚四文 —— 这四文不是天上掉的，是从你兜里走的。' },
      { v: '少收 ' + cut + ' 文', ok: 1 },
      { v: '少收 ' + (old * n) + ' 文', wrong: '两千是这个月整批的货钱，不是「少收」的那一块。' }
    ],
    why: '一壶从十文压到六文，少四文；两百壶 × 四文 = ' + cut + ' 文。料钱一文没降，所以这 ' + cut + ' 文全是从毛利里走的：本来一壶赚四文，现在一壶赚零，两百壶的 ' + cut + ' 文毛利全没了。',
    say: '一壶少四文，两百壶就是八百文。'
  };
}

function b11(rnd) {
  var n = 200, old = 10, now = 8;
  var cut = (old - now) * n;
  return {
    pre: '他一口一个「隔壁给八折」，你没问出是哪一家。为了留住他，你把十文让到八文。这一批两百壶。',
    opts: [
      { v: '少收 ' + cut + ' 文', ok: 1 },
      { v: '少收 ' + (cut * 2) + ' 文', wrong: '你让的是两文，不是四文。六文那一单的数，别记到这一单上。' },
      { v: '一分没少，八折是他自己说的', wrong: '那个价是他说的。可你照着让的这两文，是你自己掏的。' }
    ],
    why: '十文让到八文，一壶少两文，两百壶少 ' + cut + ' 文。他说的「八折」一次也没被核过 —— 哪家、多少量、什么时候给，三个数一个都没落地。你让出去的两文是真的，换回来的那句话是空的。',
    say: '让出去的两文是真的，换回来那句话是空的。'
  };
}

function b12(rnd) {
  var zero = 40, gift = 10 * 6, late = 20;
  var sum = zero + gift + late;
  return {
    pre: '他分三次让：抹掉零头 ' + zero + ' 文；带走一筐十壶，一壶料钱 6 文；晚半个月给钱，按一分利算 ' + late + ' 文。',
    opts: [
      { v: '少了 ' + gift + ' 文', wrong: '六十只是送出去那十壶的料钱。抹掉的零头和晚给的半个月，你没算。' },
      { v: '少了 ' + sum + ' 文', ok: 1 },
      { v: '少了 ' + zero + ' 文', wrong: '四十只是那点零头。送出去的壶和晚给的钱，也是你出的。' }
    ],
    why: '抹零 ' + zero + '，送十壶的料钱 6 × 10 = ' + gift + '，晚半个月按一分利 ' + late + '。三笔加起来 ' + sum + ' 文。一壶赚四文，' + sum + ' 文就是三十壶的毛利 —— 你让了三次，每一次都觉得只有一点。',
    say: '三笔小让加起来，是一百二十文。'
  };
}

function b13(rnd) {
  var yi = 100000000, zhou = 200000;
  var base = yi / 100;            // 一个亿的百分之一 = 一百万
  var pct = zhou / base;          // 0.2（百分之零点二）
  var pct10 = zhou * 10 / base;   // 2  —— 小数点错一位
  var pct100 = zhou * 100 / base; // 20 —— 小数点错两位
  return {
    pre: '先拿到二十万周转，那个数是「一个亿」。这二十万，占一个亿的几成？',
    opts: [
      { v: '占 ' + pct10 + '%', wrong: '小数点错了一位。二十万不是两百万，别多算一个零。' },
      { v: '占 ' + pct + '%', ok: 1 },
      { v: '占 ' + pct100 + '%', wrong: '小数点错了两位。两成是一个亿的两成，不是二十万的两成。' }
    ],
    why: '二十万 ÷ 一亿 = ' + pct + '%。你拿走的是两百分之一的现钱，按手印认下的却是整整一个亿往后所有的股份 —— 这就是那张纸最不对等的地方。',
    say: '二十万占一个亿，只有零点二个百分点。'
  };
}

function b14(rnd) {
  var yi = 100000000, liang = 2 * yi, cheng = 0.1;
  var qianWan = yi * cheng / 10000;      // 1000（万）
  var houWan = liang * cheng / 10000;    // 2000（万）
  return {
    pre: '那个数从一个亿吹到两个亿。你让出去的一成，纸面上从 ' + qianWan + ' 万变成 ' + houWan + ' 万。',
    opts: [
      { v: '是 ' + qianWan + ' 万，原先那个数', wrong: '那是吹之前那一版的纸面数。他每回来都往上抬，你别替他停在旧数上。' },
      { v: '不是钱，是纸上的一个数', ok: 1 },
      { v: '是 ' + houWan + ' 万，真金白银', wrong: '那是纸面翻倍的那一版。有人真拿 ' + houWan + ' 万现钱来买你那一成吗？没有。' }
    ],
    why: '一亿 × 一成 = ' + qianWan + ' 万，两亿 × 一成 = ' + houWan + ' 万。两个都是纸上的数，翻倍的是别人嘴里那句话。抽屉里的钱一分没多，工钱照样发不出 —— 估值不是现金。',
    say: '从 ' + qianWan + ' 万到 ' + houWan + ' 万，翻的是纸，不是钱。'
  };
}

function b15(rnd) {
  var ri = 3, tian = 30;
  var gong = ri * tian;      // 90
  var ban = gong / 2;        // 45
  return {
    pre: '阿吉一天三文，做了三十天。你拿那叠「以后值钱」的纸，把这 ' + gong + ' 文工钱抵了。',
    opts: [
      { v: '在，那叠纸以后值钱', wrong: '以后值钱，不是今天在。你娘等药钱，等的是今天。' },
      { v: '不在抽屉里', ok: 1 },
      { v: '在，抽屉里还有 ' + ban + ' 文', wrong: '那 ' + ban + ' 文是 ' + gong + ' 文砍一刀的数。可你一分现钱都没发出去，一半也不在。' }
    ],
    why: '三文 × 三十天 = ' + gong + ' 文。这 ' + gong + ' 文今天不在抽屉里 —— 它在那叠画着饼的纸上，在「以后」两个字里。期权在兑现那天之前，交不了房租、抓不了药。',
    say: '九十文的工钱，今天一分都不在抽屉里。'
  };
}

function b16(rnd) {
  var save = 5 * 3;             // 五个人，每人每月省三串 = 15
  var lost = 2 * 10;            // 两个人各带走一单十串 = 20
  var net = save - lost;        // -5
  return {
    pre: '名单上五个人，每人每月省三串工钱；可有两个人手里各捏着一个客户，一单赚十串。他们一走，客户跟着走。',
    opts: [
      { v: '每月省 ' + save + ' 串', wrong: '十五串是客户没走时的数。有两个人手里的客户跟着走了，那两笔进项不在了。' },
      { v: '每月省 ' + (save - 10) + ' 串', wrong: '你只减了一个客户的十串。走的是两个人，两个客户。' },
      { v: '每月净亏 ' + (-net) + ' 串', ok: 1 }
    ],
    why: '五个人 × 三串 = 省 ' + save + ' 串；两个人各带走一单十串 = 少 ' + lost + ' 串。' + save + ' − ' + lost + ' = ' + net + '。省下的没进抽屉，丢掉的先走了：这一刀每月净亏五串。',
    say: '省十五，丢二十，净亏五串。'
  };
}

function b17(rnd) {
  var save = 6, per = 2, times = 4;
  var loss = per * times;       // 4 次 × 2 串 = 8
  var net = save - loss;        // -2
  return {
    pre: '培训停一个月，省下 ' + save + ' 串。可生手干得慢，这一个月多返工 ' + times + ' 次，一次赔 ' + per + ' 串。',
    opts: [
      { v: '省 ' + save + ' 串', wrong: '六串是没返工时的数。多返的那四次，一次赔两串，没人替你付。' },
      { v: '省 ' + (save - times) + ' 串', wrong: '你把「四次」当成「四串」了。六减四得二，可每一次是赔两串，不是一串。' },
      { v: '净赔 ' + (-net) + ' 串', ok: 1 }
    ],
    why: '省 ' + save + ' 串；' + times + ' 次返工 × ' + per + ' 串 = 赔 ' + loss + ' 串。' + save + ' − ' + loss + ' = ' + net + '。省的那六串没进抽屉，赔的八串先从里头走了。',
    say: '省六，赔八，净赔两串。'
  };
}

function b18(rnd) {
  var base = 3, per = 1, orders = 2;
  var now = per * orders;       // 一单一串，两单 = 2
  var saved = base - now;       // 看着省 1
  return {
    pre: '一个老手，原来一个月拿死工钱 ' + base + ' 串。你改成每成一单给 ' + per + ' 串。这个月他成了 ' + orders + ' 单。',
    opts: [
      { v: '省下 ' + saved + ' 串', wrong: '是少给了一串。可他这个月只拿了 ' + now + ' 串，比原来少一串——第二个月他就不来了。' },
      { v: '和原来一样', wrong: '原来 ' + base + ' 串，现在 ' + now + ' 串。差了一串，他心里那本账记得比你清楚。' },
      { v: '人走了，账也带走了', ok: 1 }
    ],
    why: '死工钱 ' + base + ' 串改成每单 ' + per + ' 串，做了 ' + orders + ' 单就是 ' + now + ' 串，看着省 ' + saved + ' 串。可他手里攒着你的客户名单，转身去了薛渡那里。省下的一串，换走的是一个带客户的人。',
    say: '省一串，走一人。'
  };
}

function b19(rnd) {
  var total = 100, booked = 60;
  var gap = total - booked;
  return {
    pre: '一笔一百串的生意走了小账，给翻的那本上只记了六十串。查起来，这差出来的，是少赚，还是少报？',
    opts: [
      { v: '少报 ' + gap + ' 串，查出来得补回去', ok: 1 },
      { v: '少赚 ' + gap + ' 串，钱根本没进过抽屉', wrong: '钱进了小账，就是赚了。它不是没赚到，是没敢记——这两件事差得远。' },
      { v: '没差别，记在哪本不是记', wrong: '记在哪本，就是差别本身。一本给查的，一本真的，差的那四十串就悬在半空。' }
    ],
    why: '一百串的生意，给查的那本记六十串，差的 ' + gap + ' 串不是没赚，是没记。查出来，这 ' + gap + ' 串得补回去，还得挨罚——它叫「少报」，不叫「少赚」。',
    say: '差出来的四十串，是少报，不是少赚。'
  };
}

function b20(rnd) {
  var face = 100, save = 13, fine = 5;
  var payback = save + fine;
  var net = save - payback;
  return {
    pre: '买一百串的纸，人家说能省 ' + save + ' 串。可查实了，这 ' + save + ' 串要吐回去，还得再罚 ' + fine + ' 串，账上留个记号。这一步，你省的到底是什么钱？',
    opts: [
      { v: '借的，要还，还得更多', ok: 1 },
      { v: '真省了 ' + save + ' 串', wrong: '那 ' + save + ' 串不是省下的，是欠着的。查出来，连本带罚一起还。' },
      { v: '省了 ' + (save - fine) + ' 串', wrong: '你以为罚的 ' + fine + ' 串只是从 ' + save + ' 串里扣一点。可 ' + save + ' 串本身也得吐回去——到头来是多掏 ' + (-net) + ' 串。' }
    ],
    why: '表面省 ' + save + ' 串。查实了：' + save + ' 串吐回去，再罚 ' + fine + ' 串，一共掏 ' + payback + ' 串。' + save + ' − ' + payback + ' = ' + net + '，不但没省，还多掏 ' + (-net) + ' 串，账上留个记号。这不是省下的钱，是借的。',
    say: '那不是省的钱，是借的钱——要还，还会更多。'
  };
}

function b21(rnd) {
  var real = 5, low = 3, people = 10, months = 6;
  var perMonth = real - low;
  var saved = perMonth * people * months;
  return {
    pre: '工钱实数五串，按最低的三串记，每人每月省 ' + perMonth + ' 串。' + people + ' 个人、' + months + ' 个月，账上省了多少？查实了按五串补回来，又省下多少？',
    opts: [
      { v: '一分没省，还得加罚的', ok: 1 },
      { v: '省了 ' + saved + ' 串', wrong: '这 ' + saved + ' 串是账上「省」的，不是兜里剩的。查实了按五串补，一串不少吐回去。' },
      { v: '省了 ' + (saved / 2) + ' 串', wrong: '以为只补一半？补的时候按实数五串算，' + saved + ' 串全算旧账——「省一半」是想错了。' }
    ],
    why: '每人每月 ' + real + ' − ' + low + ' = ' + perMonth + ' 串，' + people + ' 人 × ' + months + ' 月 × ' + perMonth + ' = ' + saved + ' 串，这是账上「省」的。可查实了按五串补，这 ' + saved + ' 串全吐回去，一分没省，还得加罚的。',
    say: '一百二十串，一串没省，还多一笔罚的。'
  };
}
function b22(rnd) {
  var onPaper = 100, notCollected = 100;
  var inDrawer = onPaper - notCollected;
  return {
    pre: '霍廷只让你看那一页：今年账上赚了 ' + onPaper + ' 串。可这一页的钱，全是「先记账、后收钱」——客户一分还没给。',
    opts: [
      { v: '进抽屉 ' + onPaper + ' 串', wrong: '那是账上的数，不是兜里的钱。先记账后收钱，收钱那一步今年没发生。' },
      { v: '进抽屉 ' + (onPaper / 2) + ' 串', wrong: '没有「一半到账」这回事。这一页上的钱，一分都还没进抽屉。' },
      { v: '进抽屉 ' + inDrawer + ' 串（纸上赚的，没进抽屉）', ok: 1 }
    ],
    why: '这一页赚 ' + onPaper + ' 串，可全是先记账、后收钱的——' + notCollected + ' 串还没到手。真进抽屉的现金 = ' + onPaper + ' − ' + notCollected + ' = ' + inDrawer + ' 串。好看的是那一页，空的是这个抽屉。',
    say: '纸上赚的，没进抽屉。'
  };
}

function b23(rnd) {
  var paid = 200, worth = 80;
  var overpaid = paid - worth;
  var cashOut = 0;
  return {
    pre: '霍廷花 ' + paid + ' 串买下一间只值 ' + worth + ' 串的铺子，多付的 ' + overpaid + ' 串挂在账上，说「以后都是资产」。',
    opts: [
      { v: '每年生 ' + overpaid + ' 串', wrong: '那 ' + overpaid + ' 串是你多付出去的，不是它生出来的。买贵了，不会自己变回来。' },
      { v: '每年生 ' + (overpaid / 2) + ' 串', wrong: '生一半也是生。它一分都不生——多付的钱躺在账上，等着哪天认掉。' },
      { v: '一分不生，早晚要减掉（生 ' + cashOut + ' 串）', ok: 1 }
    ],
    why: '多付的 ' + overpaid + ' = ' + paid + ' − ' + worth + ' 串，挂在账上。它不产生一分现金：每年生 ' + cashOut + ' 串。空的那 ' + overpaid + ' 串早晚要从账上减掉。',
    say: '不生钱，早晚要减掉。'
  };
}

function b24(rnd) {
  var goods = 100, sameOwner = 100;
  var cityMoney = goods - sameOwner;
  return {
    pre: '甲号铺卖给乙号铺一批货 ' + goods + ' 串，账上记了一笔收入。可这两家铺子的东家，是同一个人。',
    opts: [
      { v: '全城多了 ' + goods + ' 串', wrong: '钱从左兜进了右兜。全城的钱一分没多，多的只是账上那行字。' },
      { v: '全城多了 ' + (goods / 2) + ' 串', wrong: '没有「多一半」这回事——账上过了一手，城里的钱既不生也不灭。' },
      { v: '全城没变，左手倒右手（多 ' + cityMoney + ' 串）', ok: 1 }
    ],
    why: '甲卖给乙 ' + goods + ' 串，看着是收入，可东家是同一个人：钱从一只手进另一只手，全城的钱变化 = ' + goods + ' − ' + sameOwner + ' = ' + cityMoney + ' 串。左手倒右手，账好看，钱没进门。',
    say: '左手倒右手，钱没变。'
  };
}


function b25(rnd) {
  var promised = 300;
  var paid = 100 + rndInt(rnd, 0, 2) * 50;      /* 100 / 150 / 200 */
  var rate = 0.3;
  var implied = Math.round(paid / rate);        /* 333 / 500 / 667 */
  var onPaper = Math.round(promised / rate);    /* 1000 */
  return {
    pre: '入股书上写：出 ' + promised + ' 串，占三成。抽屉里今天只到了 ' + paid + ' 串。',
    opts: [
      { v: '铺子还是按 ' + onPaper + ' 串作价', wrong: '那是纸上写的价。抽屉里只到 ' + paid + ' 串，价就得按到账的算。' },
      { v: '铺子只被作价 ' + implied + ' 串', ok: 1 },
      { v: '跟作价没关系，三成就是三成', wrong: '股比是按钱算出来的。钱少一角，铺子就被算贱一角。' }
    ],
    why: '他拿 ' + paid + ' 串，占走三成 —— 反推回去，整间铺子就被作价 ' + paid + ' ÷ 0.3 ≈ ' + implied + ' 串。而纸上写的是 ' + promised + ' 串换三成，等于铺子值 ' + onPaper + ' 串。差的那 ' + (promised - paid) + ' 串没到，铺子却已经按他的规矩缩水了。',
    say: '钱到多少，股才算多少。'
  };
}

function b26(rnd) {
  var gain = 150 + rndInt(rnd, 0, 2) * 30;      /* 150 / 180 / 210 */
  var principal = 300;
  var left = Math.max(0, gain - principal);
  var short = Math.max(0, principal - gain);
  return {
    pre: '这一季净赚 ' + gain + ' 串。他的本钱是 ' + principal + ' 串，合同写着「先退本钱，剩下的再分」。',
    opts: [
      { v: '剩 ' + gain + ' 串，赚的都留下', wrong: '「先退本钱」写在最前面。赚的先填他的本金，轮不到你。' },
      { v: '剩 0 串，还差 ' + short + ' 串没退完', ok: 1 },
      { v: '剩 ' + Math.round(gain / 2) + ' 串，两人对半分', wrong: '「先回本」不是对半分。钱先填他的本金，填完才轮到分。' }
    ],
    why: '这一季赚 ' + gain + '，先退他 ' + principal + ' 的本钱：' + gain + ' − ' + principal + ' = 还差 ' + short + ' 串。钱全进了他的本金，你手上剩 0 串——进货的钱还得从别处找。',
    say: '第一笔先给谁，决定它是分红还是抽血。'
  };
}

function b27(rnd) {
  var goods = 400 + rndInt(rnd, 0, 2) * 50;     /* 400 / 450 / 500 */
  var rate = 0.7;
  var got = Math.round(goods * rate);
  var loss = goods - got;
  return {
    pre: '抽屉里的现钱不够退他。差的只能用货抵：货值 ' + goods + ' 串，按市价七成折给他。',
    opts: [
      { v: '亏 ' + loss + ' 串', ok: 1 },
      { v: '不亏，货还是那些货', wrong: '货值 ' + goods + ' 串，只换回 ' + got + ' 串现钱。少的那截，是真金白银。' },
      { v: '亏 ' + got + ' 串', wrong: '那是折完拿到的钱，不是你亏的数。' }
    ],
    why: '货值 ' + goods + ' 串，七成折只收 ' + got + ' 串，' + goods + ' − ' + got + ' = 亏 ' + loss + ' 串。而这批货本来是能按全价卖出去的——他退股拿走的，一半是现钱，一半是你明天的生意。',
    say: '退股拿走的是现钱，不是账上的数。'
  };
}

function gainGoal(min) {
  return function (cash, cred, s) {
    return cash - (s && typeof s.startCash === 'number' ? s.startCash : 0) >= min;
  };
}

function bet3(rnd, pre, okV, w1, w2, why, say) {
  var arr = [
    { v: okV, ok: 1 },
    { v: w1.v, wrong: w1.why },
    { v: w2.v, wrong: w2.why }
  ];
  shuffleIn(rnd, arr);
  return { pre: pre, opts: arr, why: why, say: say };
}

function b28(rnd) {
  var n = 5 + rndInt(rnd, 0, 2);
  var price = 100, cost = 85, coupon = 30;
  var got = n * price - coupon, out = n * cost, profit = got - out;
  return bet3(rnd,
    '满一百减三十。卖 ' + n + ' 件，一件一百文，本钱八十五文。',
    '赚 ' + profit + ' 文',
    { v: '赚 ' + (n * price) + ' 文', why: '你只数了收进来的，没减券，也没减本钱。' },
    { v: '亏 ' + coupon + ' 文', why: '券减的三十文，不是这一单的全部账。' },
    '收 ' + got + ' 文，本钱 ' + out + ' 文，差 ' + profit + ' 文。券减的每一文，都从毛利里出。',
    '券减的每一文，都从我的毛利里出。');
}

function b29(rnd) {
  var boxes = 5, price = 30, disc = 24, cost = 22;
  var extra = boxes * (disc - cost);
  return bet3(rnd,
    '多接五箱，一箱三十文，八折后二十四文，本钱二十二文。多出来这五箱，多赚多少？',
    '多赚 ' + extra + ' 文',
    { v: '多收 ' + (boxes * disc) + ' 文', why: '那是收进来的钱，本钱还没减。' },
    { v: '多赚 ' + (boxes * (price - cost)) + ' 文', why: '八折砍掉的那两成，不在你口袋里。' },
    '五箱每箱只多赚 ' + (disc - cost) + ' 文，五箱 ' + extra + ' 文。',
    '只看多出来那几箱，别拿总量骗自己。');
}

function b30(rnd) {
  var cups = 4 + rndInt(rnd, 0, 2);
  var price = 20, half = 10, cost = 12;
  var pairs = Math.floor(cups / 2), odd = cups % 2;
  var got = pairs * (price + half) + odd * price;
  var out = cups * cost, profit = got - out;
  return bet3(rnd,
    '第二杯半价。一桌点 ' + cups + ' 杯，一杯二十文，本钱十二文。',
    '赚 ' + profit + ' 文',
    { v: '赚 ' + got + ' 文', why: '那是收进来的钱，本钱还没减。' },
    { v: '赚 ' + Math.round(profit / 2) + ' 文', why: '半价那杯不是白送，也不是只赚一半。' },
    '收 ' + got + ' 文，本钱 ' + out + ' 文，差 ' + profit + ' 文。半价那杯的豆子杯子一样没少。',
    '半价卖出去的那杯，料钱一分没少。');
}

function b31(rnd) {
  var principal = 700, rate = 0.02, months = 2;
  var cost = principal * rate * months;
  return bet3(rnd,
    '货一出门，七百文本钱要垫两个月。街上的钱，月息两分。',
    '占用资金成本 ' + cost + ' 文',
    { v: '0 文，账上没写利息', why: '钱被占着就有利息，账上不写不代表没有。' },
    { v: '14 文', why: '两个月只算了一个月。' },
    '700 × 2% × 2 = ' + cost + ' 文。这三十天，你的钱在别人手里。',
    '货出了门，钱还在路上，利息先到了。');
}

function b32(rnd) {
  var order = 2000, deposit = Math.round(order * 0.3), cost = 1400;
  var gap = cost - deposit;
  return bet3(rnd,
    '两千文的单，先付三成定金，本钱一千四百文今天要出。定金够不够？',
    '还差 ' + gap + ' 文',
    { v: '差 ' + deposit + ' 文', why: '六百是收到的定金，不是缺的料钱。' },
    { v: '差 ' + cost + ' 文', why: '定金已经到了一部分。' },
    '料钱 1400，定金 ' + deposit + '，还差 ' + gap + ' 文。先拿到手的，才是自己的。',
    '三成定金，买不了全部豆子。');
}

function b33(rnd) {
  var oldP = 1000, oldRate = 0.08, newRate = 0.10, fee = 20;
  var oldCost = oldP * oldRate, newCost = oldP * newRate;
  var extra = newCost - oldCost + fee;
  return bet3(rnd,
    '旧账一千文，年息八分。借新账一千还旧账，年息十分，另收二十文手续费。这一借，多付多少？',
    '多付 ' + extra + ' 文',
    { v: '省 20 文', why: '新利息比旧利息高，不会省。' },
    { v: '多付 ' + newCost + ' 文', why: '还要减去旧账原本的利息，再加手续费。' },
    '新息 ' + newCost + '，旧息 ' + oldCost + '，多 ' + (newCost - oldCost) + '；再加快续 ' + fee + '，共 ' + extra + ' 文。',
    '借新还旧，旧账的利没清，新账的利先到。');
}

function b34(rnd) {
  var contract = 3000, withheld = Math.round(contract * 0.2), rework = Math.round(contract * 0.15);
  return bet3(rnd,
    '三千文的单，验收不过押着两成。返工一次，要花一成五。返工这一次，先垫多少？',
    rework + ' 文',
    { v: withheld + ' 文', why: '那是押着的尾款，不是返工要垫的。' },
    { v: contract + ' 文', why: '返工只花一成五。' },
    '返工花的是 3000 × 15% = ' + rework + '。押着的那 ' + withheld + ' 是另一笔。',
    '验收没有标准，返工就没有底。');
}

function b35(rnd) {
  var included = 3, extra = 2, each = 200;
  var total = extra * each;
  return bet3(rnd,
    '合同写改三回。对方又要改两回，一回工料两百文。多出来这两回，多花多少？',
    '多花 ' + total + ' 文',
    { v: '多花 ' + each + ' 文', why: '又多改了两回。' },
    { v: '多花 ' + (total + each) + ' 文', why: '原来那三回不另外算钱。' },
    '两回 × 200 = ' + total + ' 文。改到第几回，要在纸上先写清。',
    '每改一点，都是一天的工。');
}

function b36(rnd) {
  var order = 2000, rate = 0.05;
  var cut = Math.round(order * rate);
  return bet3(rnd,
    '两千文的单，对方口头说让五个点，没写进合同。这五个点是多少？',
    '少收 ' + cut + ' 文',
    { v: '不少，口头答应不算', why: '口头答应过，账上认不认是另一回事；这笔钱确实让出去了。' },
    { v: '少收 ' + (cut * 2) + ' 文', why: '五个点是百分之五，不是百分之十。' },
    '2000 × 5% = ' + cut + ' 文。没写下来，这 ' + cut + ' 文多半收不回来。',
    '没写下来的，风一吹就没了。');
}

function b37(rnd) {
  var goods = 2200, offer = 1800;
  var loss = goods - offer;
  return bet3(rnd,
    '一批货值两千二百文。只有一个买家，出价一千八百文。卖还是不卖，差多少？',
    '卖，亏 ' + loss + ' 文',
    { v: '不卖，不亏', why: '货压在仓里，本钱也压着，不卖不等于不亏。' },
    { v: '卖，亏 ' + goods + ' 文', why: '亏的是货值与卖价的差，不是全部货值。' },
    '卖，收 ' + offer + '，比货值少 ' + loss + '；不卖，货压着，可能一分收不回。',
    '全城只剩一个买家，价就不是你定的。');
}

function b38(rnd) {
  var target = 1700, claimed = 1500, cost = 1400;
  var lost = (target - cost) - (claimed - cost);
  return bet3(rnd,
    '货本钱一千四百文，本来能卖一千七百文。买家说别家只出一千五。信了这句话，少赚多少？',
    '少赚 ' + lost + ' 文',
    { v: '不赚，刚好保本', why: '一千五还高于本钱，不是保本。' },
    { v: '少赚 ' + (target - cost) + ' 文', why: '少赚的是两个价之间的差，不是全部利润。' },
    '按 1700 卖，赚 ' + (target - cost) + '；按 1500 卖，赚 ' + (claimed - cost) + '；少赚 ' + lost + ' 文。',
    '他说别人在排队，你得自己去看一眼。');
}

function b39(rnd) {
  var order = 2000, a = 0.03, b = 0.02, c = 0.01;
  var total = Math.round(order * (a + b + c));
  return bet3(rnd,
    '两千文的单，第一次让三个点，第二次让两个点，第三次让一个点。三次一共让了多少？',
    '一共让了 ' + total + ' 文',
    { v: '只让了 ' + Math.round(order * a) + ' 文', why: '那只算了第一次。' },
    { v: '让了 ' + Math.round(order * 0.1) + ' 文', why: '三次加起来是六个点，不是十个点。' },
    '3% + 2% + 1% = 6%，2000 × 6% = ' + total + ' 文。',
    '一次让一点，让到最后就是一条退路。');
}

function b40(rnd) {
  var principal = 1000, rate = 0.12, years = 2;
  var interest = principal * rate * years;
  return bet3(rnd,
    '先拿一千文，两年后做不到，要按年息十二分买回去。两年利息多少？',
    '多付 ' + interest + ' 文',
    { v: '多付 ' + Math.round(principal * rate) + ' 文', why: '只算了一年。' },
    { v: '多付 ' + principal + ' 文', why: '那是一千文本金，不是利息。' },
    '1000 × 12% × 2 = ' + interest + ' 文。',
    '钱先给你，做不到就要按更贵的价买回去。');
}

function b41(rnd) {
  var profit = 200, multiple = 8, assets = 800;
  var valued = profit * multiple, over = valued - assets;
  return bet3(rnd,
    '一间铺子一年赚两百文，按八倍作价一千六百文；家底只值八百文。按这个价买，多付多少？',
    '多付 ' + over + ' 文',
    { v: '多付 ' + valued + ' 文', why: '多付的是作价和家底的差，不是全部作价。' },
    { v: '多付 ' + profit + ' 文', why: '两百是一年的利润，不是多付的钱。' },
    '作价 ' + valued + '，家底 ' + assets + '，多付 ' + over + ' 文。',
    '按赚的算，还是按家底算，差得很远。');
}

function b42(rnd) {
  var wage = 600, equity = 400;
  return bet3(rnd,
    '这个月工钱六百文，东家说折成股。股现在值四百文。工钱折股，现钱少拿多少？',
    '少拿 ' + wage + ' 文现钱',
    { v: '少拿 ' + equity + ' 文', why: '四百是股现在的价，不是少拿的现钱。' },
    { v: '不少，股也是钱', why: '股在纸上，米铺不收。' },
    '工钱 600 文本该是现钱，折股后一分现钱没到手，少拿 ' + wage + ' 文。',
    '纸上的股，换不来明天的米。');
}

function b43(rnd) {
  var save = 800, lose = 1800;
  var net = lose - save;
  return bet3(rnd,
    '裁两个人，一个月省八百文。可他们手上的客人一年少来六个月，一个月少赚三百文。这一裁，账上净差多少？',
    '反而少赚 ' + net + ' 文',
    { v: '省了 ' + save + ' 文', why: '只算了省下的工钱，没算走掉的客人。' },
    { v: '亏 ' + lose + ' 文', why: '省下的八百要减掉。' },
    '省 800，丢 1800，净差 −' + net + ' 文。',
    '省下的工钱，和一整条街的客人，哪个重。');
}

function b44(rnd) {
  var training = 500, rework = 900;
  var extra = rework - training;
  return bet3(rnd,
    '培训一个月五百文。不培训，新人一个月切坏三块料，一块三百文。不培训，多花多少？',
    '多花 ' + extra + ' 文',
    { v: '省了 ' + training + ' 文', why: '省了课钱，返工的钱更多。' },
    { v: '多花 ' + rework + ' 文', why: '要减掉省下的课钱。' },
    '返工 900 − 课钱 500 = 多花 ' + extra + ' 文。',
    '省下的课钱，会从返工里长回来。');
}

function b45(rnd) {
  var fixed = 500, sales = 3000, rate = 0.2;
  var commission = Math.round(sales * rate);
  var extra = commission - fixed;
  return bet3(rnd,
    '伙计原来固定工钱五百文。改成两成提成，他一个月做三千文的生意。这一改，你多付多少？',
    '多付 ' + extra + ' 文',
    { v: '少付 ' + fixed + ' 文', why: '提成比固定工钱高。' },
    { v: '多付 ' + commission + ' 文', why: '要减掉原来的固定工钱。' },
    '提成 3000 × 20% = ' + commission + '，比固定 ' + fixed + ' 多 ' + extra + ' 文。',
    '底薪不要了，淡季吃什么。');
}

function b46(rnd) {
  var real = 1000, reported = 600;
  var diff = real - reported;
  return bet3(rnd,
    '一笔生意实收一千文，给查账看的那本记了六百文。两本账差多少？',
    '差 ' + diff + ' 文',
    { v: '差 ' + reported + ' 文', why: '六百是记上的，不是差的那一截。' },
    { v: '差 ' + real + ' 文', why: '差的是两本账之间的数。' },
    '1000 − 600 = ' + diff + ' 文。',
    '两本账对不上，差的不是数，是敢不敢让人看。');
}

function b47(rnd) {
  var invoice = 1000, fee = 130, tax = 100;
  var net = fee - tax;
  return bet3(rnd,
    '买一千文的票，花一百三十文，能抵一百文的税。这一买，净亏多少？',
    '净亏 ' + net + ' 文',
    { v: '净亏 ' + fee + ' 文', why: '抵掉的那一百税钱要减掉。' },
    { v: '省了 ' + tax + ' 文', why: '票钱比抵的税还多。' },
    '花 130，抵 100，净亏 ' + net + ' 文。',
    '买来的票，冲不平真的账。');
}

function b48(rnd) {
  var actual = 1000, minBase = 600, rate = 0.1;
  var full = Math.round(actual * rate), low = Math.round(minBase * rate);
  var short = full - low;
  return bet3(rnd,
    '实缴一千文，按六成交，税率一成。按最低交，比足额少交多少？',
    '少交 ' + short + ' 文',
    { v: '少交 ' + full + ' 文', why: '那是足额要交的，不是少交的差。' },
    { v: '少交 ' + low + ' 文', why: '那是按最低交的数，不是差额。' },
    '足额 ' + full + '，按最低 ' + low + '，少 ' + short + ' 文。',
    '按最低交，差的那一截迟早要补。');
}

function b49(rnd) {
  var revenue = 1000, cost = 700, collected = 600;
  var profit = revenue - cost, cash = collected - cost;
  return bet3(rnd,
    '卖了一千文的货，本钱七百文，只收回六百文，剩下四百文挂着。账面赚多少，现金多少？',
    '账面赚 ' + profit + '，现金少 ' + Math.abs(cash),
    { v: '账面赚 ' + profit + '，现金也 ' + profit, why: '现金只算收回来的那部分。' },
    { v: '亏 ' + (revenue - collected) + ' 文', why: '账面上并没有亏。' },
    '利润 1000 − 700 = ' + profit + '；现金 600 − 700 = ' + cash + '。',
    '利润是算出来的，现金是摸得到的。');
}

function b50(rnd) {
  var paid = 1200, worth = 800, impair = 0.3;
  var goodwill = paid - worth, hit = Math.round(goodwill * impair);
  return bet3(rnd,
    '花一千二百文买一间家底八百文的铺子，多付的记作商誉。商誉减值三成，减多少？',
    '减 ' + hit + ' 文',
    { v: '减 ' + goodwill + ' 文', why: '只减三成，不是全减。' },
    { v: '减 ' + worth + ' 文', why: '减值的是多付的那一截。' },
    '商誉 ' + goodwill + '，减三成 ' + hit + ' 文。',
    '多付出去的钱，不会自己变回来。');
}

function b51(rnd) {
  var amount = 500;
  return bet3(rnd,
    '同一东家的两间铺子互相买了五百文的货，账上都记了收入。全城的钱多了多少？',
    '全城多 0 文',
    { v: '全城多 ' + amount + ' 文', why: '钱从左手进右手，全城一分没多。' },
    { v: '全城多 ' + Math.round(amount / 2) + ' 文', why: '没有「多一半」这回事。' },
    '甲卖给乙 ' + amount + '，东家是同一个人，全城的钱变化 = 0。',
    '左手倒右手，钱没进门。');
}

function b52(rnd) {
  var price = 8, ingredients = 3, cup = 1, rent = 2, cups = 50;
  var cost = ingredients + cup + rent, margin = price - cost;
  var profit = margin * cups;
  return bet3(rnd,
    '一杯茶卖八文。料三文、杯子一文、房租摊两文。卖五十杯，赚多少？',
    '赚 ' + profit + ' 文',
    { v: '赚 ' + ((price - ingredients) * cups) + ' 文', why: '杯子和房租没摊进去。' },
    { v: '赚 ' + ((price - ingredients - cup) * cups) + ' 文', why: '房租也要摊进这一杯。' },
    '一杯成本 3 + 1 + 2 = ' + cost + '，赚 ' + margin + '；五十杯 ' + profit + ' 文。',
    '铺子大了，一杯茶还是那杯茶。');
}

function b53(rnd) {
  var extraOrders = 10, price = 15, rate = 0.2, cost = 9;
  var net = Math.round(price * (1 - rate));
  var profit = (net - cost) * extraOrders;
  return bet3(rnd,
    '平台每单抽两成。多来十单，一单十五文，本钱九文。多出来这十单，多赚多少？',
    '多赚 ' + profit + ' 文',
    { v: '多收 ' + (extraOrders * price) + ' 文', why: '那是收进来的，平台抽成和本钱都没减。' },
    { v: '多赚 ' + ((price - cost) * extraOrders) + ' 文', why: '平台抽走的那两成没减。' },
    '平台抽两成，一单剩 ' + net + '；减本钱 ' + cost + '，一单赚 ' + (net - cost) + '；十单 ' + profit + ' 文。',
    '多来的单，要先扣掉平台那一份。');
}

function b54(rnd) {
  var aRev = 2000, aRate = 0.3, bRev = 1000, bRate = 0.15;
  var gross = Math.round(aRev * aRate + bRev * bRate);
  var rate = Math.round(gross / (aRev + bRev) * 100);
  return bet3(rnd,
    '老铺卖两千文，毛利三成；新铺卖一千文，毛利一成五。合起来，毛利率是多少？',
    rate + '%',
    { v: '22.5%', why: '两个毛利率不能直接平均，两间店的营业额不一样。' },
    { v: '30%', why: '新铺的毛利比老铺低，合起来会被拉下来。' },
    '毛利 ' + gross + ' 文，营业额 ' + (aRev + bRev) + ' 文，毛利率 ' + rate + '%。',
    '两间铺子的毛利，要按营业额合起来算。');
}

function echoPoolOf(n) {
  var out = [];
  var ch = 0;
  for (var k = 0; k < NIGHTS.length; k++) if (NIGHTS[k].n === n) ch = NIGHTS[k].ch;
  for (var i = 0; i < NIGHTS.length; i++) {
    var m = NIGHTS[i];
    if (m.n >= n) break;
    if (m.ch !== ch) continue;
    var must = (m.mix && m.mix.must) || [];
    for (var a = 0; a < must.length; a++) {
      var fam = familyOf(must[a]);
      for (var b = 0; b < fam.length; b++) {
        if (fam[b] === must[a]) continue;
        if (out.indexOf(fam[b]) < 0) out.push(fam[b]);
      }
    }
  }
  return out;
}

function makeTraps(night, rnd) {
  var m = night.mix || {};
  var must = m.must || [];
  var q = [];
  for (var i = 0; i < must.length; i++) q.push(must[i]);

  var altPool = [];
  for (var a = 0; a < must.length; a++) {
    var fam = familyOf(must[a]);
    for (var b = 0; b < fam.length; b++) {
      if (fam[b] !== must[a] && altPool.indexOf(fam[b]) < 0) altPool.push(fam[b]);
    }
  }
  shuffleIn(rnd, altPool);
  var altN = Math.min(m.alt || 0, altPool.length);
  for (var c = 0; c < altN; c++) q.push(altPool[c]);

  var echoPool = echoPoolOf(night.n);
  var echoN = Math.min(m.echo || 0, echoPool.length);
  if (echoN > 0) {
    var picks = shuffleIn(rnd, echoPool.slice()).slice(0, echoN);
    for (var d = 0; d < picks.length; d++) q.push(picks[d]);
  }

  var head = q.shift();
  shuffleIn(rnd, q);
  q.unshift(head);
  return q;
}

function makeBet(night, rnd) {
  var spec = night.betSpec;
  if (!spec) return null;
  var made = spec.make(rnd);
  return {
    base: spec.base,
    who: spec.who,
    pre: made.pre,
    q: spec.q,
    opts: made.opts,
    why: made.why,
    say: made.say
  };
}

function resolveNight(night, seed) {
  var s = (seed === undefined || seed === null) ? 0 : (seed >>> 0);
  var rnd = rngOf(s);
  var out = {};
  for (var k in night) out[k] = night[k];
  out.seed = s;
  out.traps = makeTraps(night, rnd);
  out.bet = makeBet(night, rnd);
  return out;
}

(function pinDefault() {
  for (var i = 0; i < NIGHTS.length; i++) {
    var r = resolveNight(NIGHTS[i], 0);
    NIGHTS[i].traps = r.traps;
    NIGHTS[i].bet = r.bet;
  }
})();

function num2(n) { return Math.abs(Math.round(n)); }

function describeOrder(m) {
  var out = [];
  if (!m) return '';
  if (m.cash < 0) out.push('开局现金 −' + num2(m.cash) + ' 文');
  if (m.cash > 0) out.push('开局现金 +' + num2(m.cash) + ' 文');
  if (m.en) out.push('气势 ' + (m.en > 0 ? '+' : '−') + num2(m.en));
  if (m.cred) out.push('信用 ' + (m.cred > 0 ? '+' : '−') + num2(m.cred));
  if (m.foeFirstTurn > 0) out.push('头一回合，它自己先掉 ' + num2(m.foeFirstTurn) + ' 血');
  if (m.foe < 0) out.push('对方开局少 ' + num2(m.foe) + ' 血');
  if (m.draw > 0) out.push('开局多 ' + num2(m.draw) + ' 张牌');
  return out.join('、');
}

var ORDERS = [
  {
    id: 'A',
    n: '按他说的，四文一杯',
    d: '客人当场就答应。人气来了，气势也足——但你是拿成本在换热闹。',
    cost: describeOrder({ cash: -600, en: 2 }),
    mod: { cash: -600, en: 2, cred: 0, foe: 0 }
  },
  {
    id: 'B',
    n: '守住六文，只卖八杯',
    d: '客人嘟囔了两句，还是买了八杯。价钱没掉，量少了。',
    cost: describeOrder({ cred: -6, foeFirstTurn: 12 }),
    mod: { cash: 0, en: 0, cred: -6, foeFirstTurn: 12 }
  },
  {
    id: 'C',
    n: '先问一句：这十几杯，哪天给钱？',
    d: '对方愣了一下，说「月底」。你把这句话记在了账上。',
    cost: describeOrder({ en: -1, cred: 8, draw: 1 }),
    mod: { cash: 0, en: -1, cred: 8, foe: 0, draw: 1 }
  }
];

var CHAPTERS = [
  { ch: 1, name: '第一单', first: 1, last: 3,
    endLine: '铺子保住了。可簿子上那个名字，还在。',
    kept: '这间铺子', lost: '舅舅留下的那只缺口杯' },
  { ch: 2, name: '赊货簿', first: 4, last: 6,
    endLine: '三十天走完了。抽屉里的钱，比开门那天还少。',
    kept: '门还开着', lost: '开门那天的本钱' },
  { ch: 3, name: '条款迷宫', first: 7, last: 9,
    endLine: '合同一个字没改，换的是念它的人。',
    kept: '这一单', lost: '替自己念条款的那个人' },
  { ch: 4, name: '谁的退路', first: 10, last: 12,
    endLine: '价让到了底。不是对方狠，是你走不开。',
    kept: '退路还握在自己手里', lost: '再还一次价的余地' },
  { ch: 5, name: '卖未来', first: 13, last: 15,
    endLine: '你拿到了钱。可你签出去的，是还没赚到的那部分。',
    kept: '眼下到手的钱', lost: '还没赚到的那部分' },
  { ch: 6, name: '人不是成本', first: 16, last: 18,
    endLine: '你省下的每一串，都变成了薛渡手里的一张牌。',
    kept: '账面上的漂亮', lost: '把人当人看的余地' },
  { ch: 7, name: '灰账', first: 19, last: 21,
    endLine: '名字查到了。签字的是我娘。舅舅替她背了一辈子。',
    kept: '查到底的那口气', lost: '舅舅一辈子的名声' },
  { ch: 8, name: '总账', first: 22, last: 24,
    endLine: '账摊开了。这一回，念账的人换成了你。',
    kept: '这本摊开的账', lost: '只盯着数字过日子的旧活法' },
  { ch: 9, name: '合伙', first: 25, last: 27,
    endLine: '铺子大了。招牌上，从此多了一个姓。',
    kept: '把铺子做大的那笔本钱', lost: '柜台上只刻一个姓的招牌' },
  { ch: 10, name: '二号铺', first: 28, last: 30,
    endLine: '两间铺子，一本账。可第二本账，是自己长出来的。',
    kept: '第二间铺子的门', lost: '一间铺子时的清静' },
  { ch: 11, name: '账期又来了', first: 31, last: 33,
    endLine: '三十天的账，这次要拿两间铺子的流水去垫。',
    kept: '两家都还开着门', lost: '一手交钱一手交货的利落' },
  { ch: 12, name: '条款第二版', first: 34, last: 36,
    endLine: '合同厚了一倍，能看懂的那一页还是那一页。',
    kept: '字面上的边界', lost: '一句口头就信的轻快' },
  { ch: 13, name: '退路的价钱', first: 37, last: 39,
    endLine: '两间铺子一起让价，退路就只剩一条。',
    kept: '还能不卖的那条路', lost: '再让一次的余地' },
  { ch: 14, name: '卖未来的人', first: 40, last: 42,
    endLine: '钱先到了。可这一次，押出去的是两家店的明天。',
    kept: '撑过旺季的现钱', lost: '没被抵押的明天' },
  { ch: 15, name: '人不是成本', first: 43, last: 45,
    endLine: '你裁掉的每个人，都带着一间铺子的记性走了。',
    kept: '账面上的整齐', lost: '把人当人看的那点余地' },
  { ch: 16, name: '灰账回潮', first: 46, last: 48,
    endLine: '两本账并成一本不难，难的是把名字从旧账上划掉。',
    kept: '查到底的那口气', lost: '舅舅清清白白的旧名' },
  { ch: 17, name: '总账第二本', first: 49, last: 51,
    endLine: '账摊开了两回。这一回，你知道该先看哪一张表。',
    kept: '一本谁都看得懂的账', lost: '只看总数就安心的旧日子' },
  { ch: 18, name: '回到第一本', first: 52, last: 54,
    endLine: '铺子又大了一圈。柜台后头站着的，还是那个会算一杯茶的人。',
    kept: '一间铺子最开始的算法', lost: '以为大了就不用算的侥幸' }
];

function chapterOf(n) {
  var no = Number(n) || 1;
  for (var i = 0; i < CHAPTERS.length; i++) {
    if (no >= CHAPTERS[i].first && no <= CHAPTERS[i].last) return CHAPTERS[i];
  }
  return CHAPTERS[CHAPTERS.length - 1];
}

function isChapterEnd(n) { return chapterOf(n).last === (Number(n) || 1); }

function isChapterStart(n) { return chapterOf(n).first === (Number(n) || 1); }

function lastNight() { return CHAPTERS[CHAPTERS.length - 1].last; }

function nightOf(n, seed) {
  var base = NIGHTS[0];
  for (var i = 0; i < NIGHTS.length; i++) if (NIGHTS[i].n === n) base = NIGHTS[i];
  if (seed === undefined || seed === null) return base;
  return resolveNight(base, seed);
}

function newSeed() {
  return (Math.floor(Math.random() * 999999) + 1) >>> 0;
}

module.exports.describeOrder = describeOrder;
module.exports = {
  NIGHTS: NIGHTS, ORDERS: ORDERS, nightOf: nightOf,
  resolveNight: resolveNight, newSeed: newSeed,
  rngOf: rngOf, familyOf: familyOf, echoPoolOf: echoPoolOf,
  describeOrder: describeOrder,
  CHAPTERS: CHAPTERS, chapterOf: chapterOf, isChapterEnd: isChapterEnd,
  isChapterStart: isChapterStart, lastNight: lastNight
};

});

__def("lib/purse", function(module, exports, require){

var NUM = {
  base: 120,        /* 守了一夜：保底工钱。低了玩家攒不起东西，高了钱不值钱 */
  perNeedle: 40,    /* 算穿一笔的赏钱。三条全破 +120，比保底还多——破招才该是主要收入 */
  betOk: 60,        /* 押对那一句。比一笔的赏钱高一点，因为它是「打之前就判断对了」 */
  rankS: 80,
  rankA: 40,
  bite: 80,         /* 输/超时被叼走。不设太重，否则输一夜等于整章白打 */
  floor: 40         /* 再怎么惨，柜子里至少进这一点，别让人彻底没得选 */
};

var SHOP = [
  {
    id: 'tea',
    n: '一包雷公茶',
    price: 120,
    kind: 'night',
    tag: '只顶一夜',
    d: '阿吉家自己炒的。呛得人眼泪直流，但喝下去手不抖。',
    eff: '下一夜开局气势 +2',
    who: '阿吉',
    line: '这个管用！我爹说喝了不怕打雷。'
  },
  {
    id: 'abacus',
    n: '旧算盘',
    price: 180,
    kind: 'chapter',
    tag: '整章有效',
    d: '云掌柜柜台后面那一副。珠子被啃掉了一半，剩下的还拨得动。',
    eff: '每夜能白问一次墨墨，不花气势',
    who: '云掌柜',
    line: '……那副还在。我当你早烧了。'
  },
  {
    id: 'bar',
    n: '一道门闩',
    price: 260,
    kind: 'night',
    tag: '只顶一夜',
    d: '铜的，比原来那根木棍沉一倍。夜里顶得住门。',
    eff: '下一夜开局现金 +800',
    who: '阿吉',
    line: '上回就是有人半夜来泼漆……'
  },
  {
    id: 'needle',
    n: '一根银针',
    price: 340,
    kind: 'chapter',
    tag: '整章有效',
    d: '云掌柜压在箱底的，不知道原先扎什么用。',
    eff: '每次算穿，多打 8 点',
    who: '云掌柜',
    line: '扎它一下，它才记得住你。'
  },
  {
    id: 'scale',
    n: '一杆新秤',
    price: 400,
    kind: 'chapter',
    tag: '整章有效',
    d: '秤星子刻得深，抹不掉。老那杆，早被人做过手脚了。',
    eff: '每夜起手多 1 张牌（4 → 5）',
    who: '云掌柜',
    line: '秤上动手脚的，都是熟人。'
  }
];

var ST = require('lib/store');

var KEY = 'lt-purse-v1';

function blank() {
  return { purse: 0, items: [], pending: {}, rounds: 0 };
}

function load() {
  var v = null;
  try { v = ST.get(KEY); } catch (e) { v = null; }
  if (!v || typeof v !== 'object') return blank();
  return {
    purse: typeof v.purse === 'number' && v.purse >= 0 ? Math.floor(v.purse) : 0,
    items: Object.prototype.toString.call(v.items) === '[object Array]' ? v.items : [],
    pending: (v.pending && typeof v.pending === 'object') ? v.pending : {},
    rounds: typeof v.rounds === 'number' ? v.rounds : 0
  };
}

function save(p) {
  try { ST.set(KEY, p); } catch (e) { /* 存满了也别把游戏搞崩 */ }
  return p;
}

function get() { return load().purse; }

function add(n) {
  var p = load();
  p.purse = Math.max(0, p.purse + Math.round(n || 0));
  save(p);
  return p.purse;
}

function take(n) {
  var p = load();
  var want = Math.round(n || 0);
  if (p.purse < want) return { ok: false, left: p.purse, why: '柜子里的钱不够。' };
  p.purse -= want;
  save(p);
  return { ok: true, left: p.purse };
}

function shopList(night) {
  var p = load();
  return SHOP.map(function (s) {
    var owned = p.items.indexOf(s.id) >= 0;
    var pend = p.pending[s.id] || 0;
    return {
      id: s.id, n: s.n, price: s.price, kind: s.kind, tag: s.tag,
      d: s.d, eff: s.eff, who: s.who, line: s.line,
      owned: owned || !!pend,
      armed: !!pend,
      pendTo: pend,
      tonight: pend === night,
      can: !owned && !pend && p.purse >= s.price,
      short: Math.max(0, s.price - p.purse)
    };
  });
}

function buy(id, night) {
  var p = load();
  var s = null;
  for (var i = 0; i < SHOP.length; i++) if (SHOP[i].id === id) s = SHOP[i];
  if (!s) return { ok: false, why: '没有这件东西。' };
  if (p.items.indexOf(id) >= 0) return { ok: false, why: '这件已经在你柜子里了。' };
  if (p.pending[id]) return { ok: false, why: '这件已经备下了。' };
  if (p.purse < s.price) return { ok: false, why: '柜子里还差 ' + (s.price - p.purse) + ' 文。' };
  p.purse -= s.price;
  if (s.kind === 'chapter') p.items.push(id);
  else p.pending[id] = (night || 1) + 1;
  save(p);
  return { ok: true, left: p.purse, item: s };
}

function perkFor(night) {
  var p = load();
  var k = { en0: 0, cash0: 0, draw0: 0, ask0: 0, needle: 0 };
  if (p.items.indexOf('abacus') >= 0) k.ask0 += 1;
  if (p.items.indexOf('needle') >= 0) k.needle += 8;
  if (p.items.indexOf('scale') >= 0) k.draw0 += 1;
  if (p.pending['tea'] === night) k.en0 += 2;
  if (p.pending['bar'] === night) k.cash0 += 800;
  return k;
}

function consumeNight(night) {
  var p = load();
  var hit = false;
  for (var id in p.pending) {
    if (p.pending[id] === night) { delete p.pending[id]; hit = true; }
  }
  if (hit) save(p);
  return hit;
}

function settle(res) {
  var parts = [];
  var total = 0;
  function put(k, v, cls) { parts.push({ k: k, v: v, cls: cls || '' }); total += v; }

  put('守了一夜', NUM.base, 'up');

  var nb = (res && res.needleCount ? res.needleCount : 0) * NUM.perNeedle;
  if (nb > 0) put('算穿 ' + res.needleCount + ' 笔', nb, 'up');

  if (res && res.recon && res.recon.ok) put('那一句押对了', NUM.betOk, 'up');

  var rb = res && res.rank === 'S' ? NUM.rankS : (res && res.rank === 'A' ? NUM.rankA : 0);
  if (rb > 0) put('这一夜的评价 · ' + res.rank, rb, 'up');

  if (res && (res.how === 'lose' || res.how === 'timeout')) {
    put('它从柜子里叼走了一笔', -NUM.bite, 'dn');
  }

  if (total < NUM.floor) total = NUM.floor;
  return { parts: parts, total: total };
}

function newRound() {
  var p = load();
  var r = p.rounds + 1;
  save({ purse: 0, items: [], pending: {}, rounds: r });
  return r;
}

module.exports = {
  NUM: NUM, SHOP: SHOP, KEY: KEY,
  load: load, save: save, blank: blank,
  get: get, add: add, take: take,
  shopList: shopList, buy: buy, perkFor: perkFor, consumeNight: consumeNight,
  settle: settle, newRound: newRound
};

});

__def("lib/rules", function(module, exports, require){
const trapsMod = require('lib/traps');
const nightsMod = require('lib/nights');
const cycleMod = require('lib/cycle');
const endlessMod = require('lib/endless');
const expMod = require('lib/expansions');
const ascMod = require('lib/ascension');
const vouMod = require('lib/vouchers');
const eventsMod = require('lib/events');

const TRAPS = trapsMod.TRAPS;
const trapById = trapsMod.trapById;
const NIGHTS = nightsMod.NIGHTS;
const nightOf = nightsMod.nightOf;
const ORDERS = nightsMod.ORDERS;
const chapterOf = nightsMod.chapterOf;
const isChapterEnd = nightsMod.isChapterEnd;
const isChapterStart = nightsMod.isChapterStart;
const lastNight = nightsMod.lastNight;
const CHAPTERS = nightsMod.CHAPTERS;

function resolveN(night, seed, mode) {
  if (mode === 'endless') return endlessMod.nightOfEndless(night, seed);
  if (mode === 'pack-01' || mode === 'pack-02') return expMod.nightOf(mode, night);
  return nightOf(night, seed);
}

const CARDS = {
  chaikai: { n: '拆开算', t: 'atk', r: '算守证', cost: 1, dmg: 16, seal: '拆', tx: '伤害 16 · 把一杯的价拆成「料钱 + 剩下的」', lesson: '毛利' },
  suanzeng: { n: '算赠品', t: 'chip', r: '证', cost: 1, draw: 1, en: 2, seal: '赠', tx: '抽 1 张、气势 +2 · 把送出去那份的料钱也算进去', lesson: '赠品成本' },
  zengliang: { n: '算增量', t: 'atk', r: '算证', cost: 2, dmg: 14, draw: 1, seal: '量', tx: '伤害 14、抽 1 张 · 只算「多出来那几箱」的利', lesson: '增量利润' },
  shouzhu: { n: '守住底价', t: 'def', r: '守', cost: 1, dmg: 11, block: 0.6, seal: '守', tx: '伤害 11、本回合伤害 −60% · 咬住一个不能再低的数', lesson: '定价' },
  zaikan: { n: '再看一眼', t: 'chip', r: '证', cost: 0, dmg: 7, draw: 1, en: 1, seal: '看', tx: '伤害 7、抽 1 张，气势 +1 · 把账摊开再看一行', lesson: '信息' },
  suanqing: { n: '算清成本', t: 'atk', r: '算守', cost: 2, dmg: 13, pierce: true, block: 0.15, seal: '本', tx: '无视防备，伤害 13、减伤 15% · 只数「卖一份才花的那份钱」', lesson: '变动成本' },
  pingju: { n: '留个凭据', t: 'def', r: '守证', cost: 1, dmg: 9, block: 0.35, cleanse: true, draw: 1, seal: '据', tx: '伤害 9、减伤 35%，清 1 个标记、抽 1 张 · 把它的话写下来', lesson: '书面确认' },
  buzhe: { n: '我不接这单', t: 'def', r: '守', cost: 2, flee: true, seal: '走', tx: '结束这一单，不掉钱 · 你有权走开', lesson: 'BATNA' },
  dingxian: {
    n: '盯住现金', t: 'atk', r: '算证', cost: 1, dmg: 12, pierce: true, seal: '盯',
    tx: '无视防备，伤害 12 · 不看这一单赚多少，只看今天抽屉里还有多少', lesson: '现金流'
  },
  dingshou: {
    n: '先收定金', t: 'def', r: '守', cost: 1, dmg: 7, block: 0.5, en: 1, seal: '定',
    tx: '伤害 7、减伤 50%、气势 +1 · 先拿到手，再开工', lesson: '定金'
  },
  buzhaijie: {
    n: '不再借', t: 'def', r: '守', cost: 2, dmg: 7, block: 0.45, cleanse: true, seal: '断',
    tx: '伤害 7、减伤 45%，清 1 个标记 · 借新还旧是换个名字，不是减少', lesson: '债务'
  },
  xieqing: {
    n: '写清楚', t: 'def', r: '守证', cost: 1, dmg: 8, block: 0.5, draw: 1, seal: '写',
    tx: '伤害 6、减伤 50%、抽 1 张 · 把「做多少、几号交、谁签字」写死在纸上', lesson: '验收标准'
  },
  buqian: {
    n: '不签这个', t: 'def', r: '守', cost: 2, dmg: 7, block: 0.55, en: 1, seal: '拒',
    tx: '伤害 7、减伤 55%、气势 +1 · 保本条款不签，公司的事就不变你个人的债', lesson: '个人担保'
  },
  suankehu: {
    n: '先算客户', t: 'atk', r: '算证', cost: 1, dmg: 12, draw: 1, seal: '客',
    tx: '伤害 12、抽 1 张 · 先数清谁在带客户，再决定动谁', lesson: '人的成本'
  },
  zhiliuyi: {
    n: '只留一本', t: 'def', r: '守', cost: 1, dmg: 7, block: 0.4, cleanse: true, seal: '一',
    tx: '伤害 7、减伤 40%，清 1 个标记 · 合同、发票、钱三条线指向同一笔生意', lesson: '合规'
  },
  sanzhang: {
    n: '看三张表', t: 'atk', r: '算', cost: 2, dmg: 18, pierce: true, seal: '表',
    tx: '无视防备，伤害 18 · 利润表、资产负债表、现金流量表，对不上的地方就是坑', lesson: '现金流'
  },
  beiyong: {
    n: '另找一家', t: 'atk', r: '算守', cost: 1, dmg: 12, block: 0.2, seal: '路',
    tx: '伤害 12、减伤 20% · 先找到第二个买家，你才敢说不', lesson: '退路'
  },
  chouti: {
    n: '看抽屉', t: 'atk', r: '算证', cost: 1, dmg: 12, draw: 1, seal: '屉',
    tx: '伤害 12、抽 1 张 · 只认抽屉里真有的钱：认缴、分红、账面，都先问一句「到了没有」',
    lesson: '现金制'
  }
};
const DECK1 = ['chaikai', 'chaikai', 'suanzeng', 'shouzhu', 'zaikan', 'suanqing', 'pingju', 'zengliang'];
const DECK2 = DECK1.concat([
  'dingxian', 'dingxian',
  'dingshou', 'dingshou',
  'buzhaijie', 'buzhaijie'
]);
const DECK = DECK1;

const DECK_CORE = ['chaikai', 'chaikai', 'suanqing', 'zengliang', 'zaikan', 'pingju'];
const DECK_EXTRA = {
  3: ['xieqing', 'xieqing'],
  4: ['beiyong', 'beiyong', 'shouzhu', 'shouzhu'],
  5: ['buqian', 'buqian'],
  6: ['suankehu', 'suankehu'],
  7: ['zhiliuyi', 'zhiliuyi'],
  8: ['sanzhang', 'sanzhang'],
  9: ['chouti', 'chouti'],
  10: ['suanzeng', 'zengliang'],
  11: ['dingxian', 'dingxian'],
  12: ['xieqing', 'xieqing'],
  13: ['beiyong', 'beiyong'],
  14: ['buqian', 'buqian'],
  15: ['suankehu', 'suankehu'],
  16: ['zhiliuyi', 'zhiliuyi'],
  17: ['sanzhang', 'sanzhang'],
  18: ['chaikai', 'chaikai']
};
function deckForChapter(ch) {
  const extra = DECK_EXTRA[ch];
  if (!extra) return DECK_CORE.slice();
  return DECK_CORE.concat(extra);
}
const DECK3 = deckForChapter(3);

function deckOfCh(ch) {
  if (ch === 1) return DECK1;
  if (ch === 2) return DECK2;
  return deckForChapter(ch);
}

function deckOf(night) {
  return deckOfCh(nightsMod.chapterOf(night).ch);
}

const CHAPTER = 1;
const CRED0 = 42;                 /* 起始信用 */
const EN0 = 2, EN_MAX = 6;        /* 起始气势 / 气势上限 */
const BREAK0 = 18;                /* 算穿一笔的固定加成 */
const COMBO_STEP = 8;             /* 连环每多一层加多少 */
const COMBO_CAP = 3;              /* 连环加成最多算到第几层 */
const CHARGE_AT = 3;              /* 留几点以上算蓄势 */
const CHARGE_MULT = 1.5;          /* 蓄势那一张的倍率 */
const ROUTE_STEP = 0.10;
const ROUTE_CAP = 3;
const ROUTE_BLOCK_CAP = 0.9;
const SAVE_PCT = 0.28;            /* 账本救场回到几成 */

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

function newState(night, carry) {
  const no = night || 1;
  const c = carry || {};
  const p = c.perk || {};
  const cash = typeof c.cash === 'number' ? Math.max(800, c.cash) : 8000;
  const S = {
    night: no,
    seed: (typeof c.seed === 'number' && isFinite(c.seed)) ? (c.seed >>> 0) : 0,
    hp: Math.max(0, (typeof cash === 'number' ? cash : 0) + (p.cash0 || 0)),
    hpMax: 8000,
    hp0: Math.max(0, (typeof cash === 'number' ? cash : 0) + (p.cash0 || 0)),
    cred: typeof c.cred === 'number' ? c.cred : CRED0,
    en: clamp(EN0 + (p.en0 || 0), 0, EN_MAX), enMax: EN_MAX, charge: false,
    freeAsk: p.ask0 || 0, needleBonus: p.needle || 0, draw0: p.draw0 || 0,
    revealFirst: !!c.revealFirst,
    foe: 84, foeMax: 84, guard: 0.15, maxTurn: 7,
    foeFirstTurn: 0,
    marks: [], seeds: [], thin: null,
    ngCycle: Math.max(1, Math.round(Number(c.cycle) || 1)),
    mode: (c.mode === 'endless') ? 'endless' : 'season',
    challenge: Math.max(0, Math.min(3, Math.round(Number(c.challenge) || 0))),
    ngScale: (c.mode === 'endless') ? 1 : cycleMod.scaleOf(c.cycle),
    ngHit: (c.mode === 'endless') ? endlessMod.hitScaleOf(no) : null,
    ngMark: (c.mode === 'endless') ? null : cycleMod.openingMark(c.cycle),
    activeTrap: null, trapQueue: [], trapIdx: 0,
    block: 0, turn: 1, combo: 0, brokeThisTurn: false, askedTrap: '',
    routeLast: '', routeN: 0,
    plays: 0,
    voucher: (typeof c.voucher === 'string' && vouMod.has(c.voucher)) ? c.voucher : '',
    playsPerTurn: 3,
    betGrace: (c.voucher === 'bet') ? 1 : 0,
    hand: [], drawPile: [], discard: [],
    savedByLedger: false, savedUsed: !!c.savedUsed,
    needles: [], learn: [], earned: 0, how: null, over: false, recall: false,
    rng: c.rng || Math.random
  };
  const _ev = eventsMod.eventOf(no, S.seed);
  S.event = _ev;
  if (_ev) {
    const em = _ev.mods || {};
    if (em.cash) { S.hp = Math.max(800, S.hp + em.cash); S.hp0 = S.hp; }
    if (em.cred) S.cred = Math.round(clamp(S.cred + em.cred, 0, 100));
    if (em.en) S.en = clamp(S.en + em.en, 0, S.enMax);
    if (em.draw) S.draw0 = (S.draw0 || 0) + em.draw;
    if (em.cost) S.eventCost = em.cost;
    if (em.foe) S.eventFoe = em.foe;
  }
  S.cred0 = S.cred;
  return S;
}

function shuffle(a, rng) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor((rng || Math.random)() * (i + 1));
    const t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}

const MFMT = require('lib/month').fmt;
function fmt(n) { return MFMT(n); }

function drawOne(S) {
  if (!S.drawPile.length) {
    if (!S.discard.length) return null;
    S.drawPile = shuffle(S.discard.slice(), S.rng);
    S.discard = [];
  }
  return S.drawPile.pop();
}

function activeTrap(S) { return S.activeTrap ? trapById(S.activeTrap) : null; }

function applyOrder(S, pickId) {
  const o = ORDERS.filter(function (x) { return x.id === pickId; })[0];
  if (!o) return [];
  const m = o.mod;
  const ev = [];
  if (m.cash) {
    S.hp = clamp(S.hp + m.cash, 0, S.hpMax);
    ev.push({ t: 'log', tx: '你答应了价，先垫出去 ' + Math.abs(m.cash) + ' 文料钱。', cls: 'bad' });
  }
  if (m.en) {
    S.en = clamp(S.en + m.en, 0, S.enMax);
    ev.push({ t: 'log', tx: m.en > 0 ? '客人围上来，气势 +' + m.en : '多问一句，耽搁了工夫，气势 −' + Math.abs(m.en), cls: m.en > 0 ? 'good' : 'bad' });
  }
  if (m.cred) {
    S.cred = Math.round(clamp(S.cred + m.cred, 0, 100));
    ev.push({ t: 'log', tx: m.cred > 0 ? '你把话记在账上，信用 +' + m.cred : '客人记你不通融，信用 −' + Math.abs(m.cred), cls: m.cred > 0 ? 'good' : 'bad' });
  }
  if (m.foe) {
    S.foe = clamp(S.foe + m.foe, 10, S.foeMax);
    if (m.foe < 0) ev.push({ t: 'log', tx: '价钱没掉，它少了一口气。', cls: 'good' });
  }
  if (m.foeFirstTurn) {
    S.foeFirstTurn = m.foeFirstTurn;
    ev.push({ t: 'log', tx: '价钱咬住了。它憋着的那口气，撑不过头一回合。', cls: 'good' });
  }
  if (m.draw) S.extraDraw = (S.extraDraw || 0) + m.draw;
  S.order = o.id;
  return ev;
}

function altOfFamily(baseId) {
  for (let i = 0; i < TRAPS.length; i++) {
    if (TRAPS[i].altOf === baseId) return TRAPS[i].id;
  }
  return '';
}

function buildQueue(base, hardIds) {
  const q = base.slice();
  if (!hardIds || !hardIds.length) return q;
  const moved = [];
  for (let i = 0; i < hardIds.length; i++) {
    const baseId = hardIds[i];
    if (!baseId || moved.indexOf(baseId) >= 0) continue;
    let hit = -1;
    for (let j = 0; j < q.length; j++) {
      const tr = trapById(q[j]);
      if (!tr) continue;
      if (tr.altOf === baseId) { hit = j; break; }
    }
    if (hit < 0) {
      for (let j = 0; j < q.length; j++) {
        const tr = trapById(q[j]);
        if (tr && !tr.altOf && tr.id === baseId) { hit = j; break; }
      }
    }
    if (hit < 0) {
      const alt = altOfFamily(hardIds[i]);
      if (!alt) continue;
      const at = q.indexOf(alt);
      if (at >= 0) q.splice(at, 1);   /* 已经在队里就挪到前面，不重复摆两次 */
      q.unshift(alt);
      moved.push(baseId);
      continue;
    }
    const v = q.splice(hit, 1)[0];
    q.unshift(v);
    moved.push(baseId);
  }
  return q;
}

const BASE_REROLL = 2;
function rerollEnabled() {
  try {
    if (typeof wx === 'undefined' || !wx.getStorageSync) return false;
    const s = wx.getStorageSync('lt-settings-v1') || {};
    return !!(s.reroll === 1 || s.reroll === true);
  } catch (e) { return false; }
}
function reroll(S) {
  if (!S || !S.rerollLeft) return { ok: false, why: 'off' };
  if (S.over) return { ok: false, why: 'over' };
  if ((S.turn || 1) > 1) return { ok: false, why: 'played' };
  if ((S.plays || 0) > 0) return { ok: false, why: 'played' };
  const n = S.hand.length;
  if (!n) return { ok: false, why: 'empty' };
  while (S.hand.length) S.discard.push(S.hand.pop());
  for (let i = 0; i < n; i++) { const c = drawOne(S); if (c) S.hand.push(c); }
  S.rerollLeft -= 1;
  return { ok: true, hand: S.hand.length, left: S.rerollLeft, ev: [{ t: 'sync' }] };
}

function startDuel(S, hardIds) {
  const N = resolveN(S.night, S.seed, S.mode);
  const _ascLv = ascMod.level();
  if (_ascLv > 0) { S.asc = ascMod.modsOf(_ascLv); S.ascLine = ascMod.lineOf(_ascLv); S.ascLv = _ascLv; }
  if (rerollEnabled()) {
    S.rerollLeft = Math.max(0, BASE_REROLL - ((S.asc && S.asc.rerollMinus) || 0));
  }
  const ev = [];
  const vou = S.voucher || '';
  if (vou === 'interest') {
    const bonus = Math.min(vouMod.INTEREST_CAP, Math.round(S.hp * vouMod.INTEREST_RATE));
    if (bonus > 0) { S.hp += bonus; S.hp0 += bonus; S.voucherCash = bonus; }
  }
  S.openCash = S.hp;
  S.hand = [];
  S.drawPile = shuffle(deckOfCh(N.ch || nightsMod.chapterOf(S.night).ch).slice(), S.rng);
  S.discard = [];
  S.foeMax = Math.round(N.hp * (S.ngScale || 1));
  const _foeBeforeCap = S.foe;
  S.foe = Math.min(S.foe, N.hp) || N.hp;
  if ((S.ngScale || 1) > 1) S.foe = Math.min(_foeBeforeCap, S.foeMax) || S.foeMax;
  if (!S.order) S.foe = N.hp;
  if (S.asc && S.asc.hpPlus > 0) {
    S.foeMax = Math.round(S.foeMax + S.asc.hpPlus);
    S.foe = Math.round(S.foe + S.asc.hpPlus);
  }
  if (S.eventFoe) {
    S.foeMax = Math.max(10, S.foeMax + S.eventFoe);
    S.foe = Math.max(10, S.foe + S.eventFoe);
  }
  S.guard = N.guard;
  S.maxTurn = N.maxTurn;
  S.playsPerTurn = (vou === 'chain') ? (PLAYS_PER_TURN + 1) : PLAYS_PER_TURN;
  if (vou === 'bet') S.betGrace = 1;
  if (S.challenge >= 1) {
    const cut = Math.round(S.hp * 0.2);
    S.hp = Math.max(0, S.hp - cut);
    S.hpMax = Math.max(1, S.hpMax - cut);
  }
  if (S.challenge >= 2) S.cred = Math.max(0, S.cred - 8);
  if (S.challenge >= 3) {
    S.maxTurn = Math.max(4, S.maxTurn - 1);
    S.foeMax = Math.max(1, Math.round(S.foeMax * 0.9));
    S.foe = Math.max(1, Math.round(S.foe * 0.9));
  }
  S.chipStreak = 0;
  S.audit = 0;
  const _hard = (vou === 'waive') ? [] : hardIds;
  S.trapQueue = buildQueue(N.traps, _hard);
  S.recall = !!(_hard && _hard.length && S.trapQueue[0] !== N.traps[0]);
  S.trapIdx = 1;
  S.activeTrap = S.trapQueue[0];
  S.askedTrap = '';

  const ci = S.drawPile.indexOf('chaikai');
  if (ci >= 0) { S.drawPile.splice(ci, 1); S.drawPile.push('chaikai'); }
  const n0 = 5 + (S.extraDraw || 0) + (S.draw0 || 0);
  for (let i = 0; i < n0; i++) { const c = drawOne(S); if (c) S.hand.push(c); }
  if (vou === 'redraw' && S.hand.length) {
    const nHand = S.hand.length;
    while (S.hand.length) S.drawPile.push(S.hand.pop());
    shuffle(S.drawPile, S.rng);
    for (let i = 0; i < nHand; i++) { const c = drawOne(S); if (c) S.hand.push(c); }
  }
  if (vou === 'copy') {
    let at = -1;
    for (let i = 0; i < S.hand.length; i++) {
      const cc = CARDS[S.hand[i]];
      if (cc && cc.t === 'chip') { at = i; break; }
    }
    if (at >= 0) S.hand.push(S.hand[at]);
    else {
      for (let i = 0; i < S.drawPile.length; i++) {
        const cc = CARDS[S.drawPile[i]];
        if (cc && cc.t === 'chip') { S.hand.push(S.drawPile.splice(i, 1)[0]); break; }
      }
    }
  }

  S.foes = null;
  if (N.minFoe >= 2 && N.foes && N.foes.length) {
    const frac = Math.max(0.05, Math.min(0.6, Number(N.foes[0].minionFrac) || 0.25));
    S.foes = {
      minionHp: Math.max(1, Math.round(S.foeMax * frac)),
      minionName: N.foes[0].name || '杂兵',
      bossName: N.boss || 'Boss',
      n: 2
    };
  }

  ev.push({ t: 'sync' });
  return ev;
}

const PLAYS_PER_TURN = 3;

function canPlay(S, idx) {
  const id = S.hand[idx];
  if (!id) return { ok: false, why: '' };
  const c = CARDS[id];
  if (S.over) return { ok: false, why: '' };
  if ((S.plays || 0) >= (S.playsPerTurn || PLAYS_PER_TURN)) return { ok: false, why: '这一回合你已经打了三张，剩下的留到下一回合。' };
  if (c.cost > S.en) return { ok: false, why: '气势不够，这张打不出去。' };
  return { ok: true, card: c, id: id };
}

function findCardId(c) {
  for (const k in CARDS) if (CARDS[k] === c) return k;
  return '';
}

function playCard(S, idx) {
  const chk = canPlay(S, idx);
  if (!chk.ok) return { ok: false, reason: chk.why, ev: chk.why ? [{ t: 'deny', tx: chk.why }] : [] };
  const c = chk.card;
  const ev = [];
  if (c.t === 'chip') {
    S.chipStreak = (S.chipStreak || 0) + 1;
    if (S.chipStreak >= 2) {
      S.chipStreak = 0;
      S.audit = 1;
      ev.push({ t: 'pop', tx: '连账 · 下一击翻倍', c: '#f2c94c' });
    }
  } else {
    S.chipStreak = 0;
  }

  S.en -= c.cost;
  S.plays = (S.plays || 0) + 1;
  S.hand.splice(idx, 1);
  S.discard.push(chk.id);
  ev.push({ t: 'cardOut', id: chk.id });

  const t = activeTrap(S);
  const broken = !!(t && S.activeTrap && t.counter.card === findCardId(c));

  if (broken) {
    if (S.routeLast) S.routeN = (S.routeN || 0) + 1;
    else if (c.r) { S.routeLast = c.r.charAt(0); S.routeN = 1; }
  } else {
    const _routes = c.r || '';
    let _route = S.routeLast;
    if (!_routes) _route = '';
    else if (!_route || _routes.indexOf(_route) < 0) _route = _routes.charAt(0);
    if (_route && _route === S.routeLast) S.routeN = (S.routeN || 0) + 1;
    else S.routeN = _route ? 1 : 0;
    S.routeLast = _route;
  }
  const routeMult = 1 + Math.min(Math.max((S.routeN || 0) - 1, 0), ROUTE_CAP) * ROUTE_STEP;
  if (!broken && routeMult > 1) ev.push({ t: 'pop', tx: '同路 ×' + routeMult.toFixed(1), c: '#a8c8e8' });

  if (c.flee) {
    ev.push({ t: 'log', tx: '你把单子推了回去：「这单我不接。」', cls: 'good' });
    S.earned = 0; S.how = 'flee'; S.over = true;
    ev.push({ t: 'over', how: 'flee' });
    ev.push({ t: 'sync' });
    return { ok: true, ev: ev };
  }

  let dmg = c.dmg || 0;
  if (S.thin) dmg = Math.round(dmg * S.thin.mult);
  if (S.audit && dmg > 0) {
    dmg *= 2;
    S.audit = 0;
    ev.push({ t: 'pop', tx: '对账 ×2', c: '#ffe89a' });
  }
  if (S.charge && dmg > 0) {
    dmg = Math.round(dmg * CHARGE_MULT);
    S.charge = false;
    ev.push({ t: 'charge', on: false });
    ev.push({ t: 'pop', tx: '蓄势', c: '#a8c8e8' });
  }
  if (routeMult > 1 && dmg > 0) dmg = Math.round(dmg * routeMult);

  if (broken) {
    S.combo += 1;
    S.brokeThisTurn = true;
    const bonus = Math.round((BREAK0 + Math.min(S.combo - 1, COMBO_CAP) * COMBO_STEP + (S.needleBonus || 0)) * routeMult);
    S.foe -= bonus;
    ev.push({ t: 'foeHit', n: bonus, big: true });
    ev.push({ t: 'pop', tx: '破 +' + bonus, c: '#ffe89a', side: 'foe' });
    ev.push({ t: 'sfx', k: 'break' });

    const base = t.altOf || t.id;
    if (S.needles.indexOf(base) < 0) {
      S.needles.push(base);
      const bt = trapById(base);
      ev.push({ t: 'needle', id: base, name: bt ? bt.name : t.name });
    }
    if (S.combo >= 2) {
      ev.push({ t: 'combo', n: S.combo });
      ev.push({ t: 'pop', tx: '连环结算 ×' + S.combo, c: '#f2c94c' });
    }

    ev.push({ t: 'brokeTrap', id: t.id });
    ev.push({ t: 'log', tx: '你算穿了：「' + t.name + '」——' + (t.human || t.one), cls: 'good' });
    ev.push({ t: 'knowledge', title: '这一招错在哪', tx: t.human || t.one });
    S.activeTrap = null;
    S.askedTrap = '';
  } else if (dmg > 0) {
    const real = c.pierce ? dmg : Math.round(dmg * (1 - S.guard));
    S.foe -= real;
    ev.push({ t: 'foeHit', n: real, big: real >= 18 });
    ev.push({ t: 'pop', tx: '-' + real, c: '#ffe9a0', side: 'foe' });
    ev.push({ t: 'log', tx: '你打出「' + c.n + '」→ 它掉了 ' + real + ' 点。' });
  } else {
    ev.push({ t: 'log', tx: '你打出「' + c.n + '」。' });
  }

  if (c.block) {
    const blk = Math.min(ROUTE_BLOCK_CAP, c.block * routeMult);
    S.block = Math.max(S.block, blk);
    ev.push({ t: 'log', tx: '你守住了：本回合伤害 −' + Math.round(blk * 100) + '%。', cls: 'good' });
  }
  if (c.cleanse) {
    const had = S.marks.length;
    if (had) S.marks.shift();
    ev.push({ t: 'log', tx: had ? '你把一条模糊条款划掉了。' : '没什么可划的。', cls: 'good' });
  }
  if (c.draw) {
    for (let d = 0; d < c.draw; d++) { const nn = drawOne(S); if (nn && S.hand.length < 5) S.hand.push(nn); }
    ev.push({ t: 'log', tx: '你多看了一眼，抽到 1 张。' });
  }
  if (c.en) S.en = clamp(S.en + c.en, 0, S.enMax);

  if (S.foe <= 0) {
    S.foe = 0;
    S.earned = 0; S.how = 'win'; S.over = true;
    ev.push({ t: 'win' });
    ev.push({ t: 'over', how: 'win' });
  }
  ev.push({ t: 'sync' });
  return { ok: true, ev: ev };
}

function askMo(S) {
  const t = activeTrap(S);
  if (!t) return { ok: false, tx: '' };
  if (S.askedTrap === (t.altOf || t.id)) return { ok: false, tx: '这一招我问过了。剩下的得你自己算。' };
  const free = (S.freeAsk || 0) > 0;
  if (!free && S.en < 1) return { ok: false, tx: '气势不够了，连问一句的力气都没有。' };
  if (free) S.freeAsk -= 1; else S.en -= 1;
  S.askedTrap = t.altOf || t.id;
  const ev = [
    { t: 'sfx', k: 'tap' },
    { t: 'tip', tx: t.hint || '它说的每一句，都有一笔账在后面。' },
    { t: 'sync' }
  ];
  if (free) ev.splice(1, 0, { t: 'log', tx: '你拨了两下算盘珠子，这一个问题没花气势。', cls: 'good' });
  return { ok: true, tx: t.hint || '', ev: ev };
}


const FOE_DMG_K = 1.5;

function applyBlock(S, dmg) {
  if (!S.block) return dmg;
  return Math.round(dmg * (1 - S.block));
}
function calcDamage(S, raw) {
  let d = applyBlock(S, Math.round(raw * FOE_DMG_K));
  let absorb = 0;
  if (S.cred > 8) {
    absorb = Math.min(Math.round(d * 0.45), Math.round(S.cred * 12));
    d -= absorb;
  }
  return { hp: d, absorb: Math.round(absorb), credCost: absorb / 60 };
}

function takeDamage(S, raw) {
  const r = calcDamage(S, raw);
  S.cred = Math.round(Math.max(0, S.cred - r.credCost));
  S.hp -= r.hp;
  return { hp: r.hp, absorb: r.absorb };
}

function previewHit(S, idx) {
  const chk = canPlay(S, idx);
  if (!chk.ok) return { ok: false, n: 0, why: chk.why || '' };
  const c = chk.card;
  if (c.flee || !c.dmg) return { ok: true, n: 0, kind: c.block ? 'block' : 'chip' };
  let dmg = c.dmg;
  if (S.thin) dmg = Math.round(dmg * S.thin.mult);
  if (S.charge) dmg = Math.round(dmg * CHARGE_MULT);
  const _cr = c.r || '';
  const _same = !!(_cr && S.routeLast && _cr.indexOf(S.routeLast) >= 0);
  const _rn = _same ? (S.routeN || 0) + 1 : (_cr ? 1 : 0);
  const _rm = 1 + Math.min(Math.max(_rn - 1, 0), ROUTE_CAP) * ROUTE_STEP;
  if (_rm > 1) dmg = Math.round(dmg * _rm);
  const n = c.pierce ? dmg : Math.round(dmg * (1 - S.guard));
  return { ok: true, n: Math.max(0, n), kind: 'atk' };
}

function previewIncoming(S) {
  const t = activeTrap(S);
  if (!t || !S.activeTrap || S.over) return null;
  const I = t.intent || {};
  const out = { kind: I.kind || '', n: I.n || '', cash: 0, cred: 0, extra: '', perTurn: false };
  if (I.kind === 'heavy' || I.kind === 'cred' || I.kind === 'insta') {
    const r = calcDamage(S, intentRaw(S, I.pct));
    out.cash = r.hp;
    out.cred = Math.round(((I.cred || 0) + r.credCost) * 10) / 10;
  } else if (I.kind === 'dot') {
    const r = calcDamage(S, intentRaw(S, I.pct));
    out.cash = r.hp; out.perTurn = true;
    out.extra = '每回合 · 共 ' + (I.dur || 0) + ' 回合';
  } else if (I.kind === 'energy') {
    out.extra = '气势 −' + (I.en || 2) + (I.discard ? ' · 少 ' + I.discard + ' 张牌' : '');
  } else if (I.kind === 'discard') {
    out.extra = '少 ' + (I.discard || 1) + ' 张牌';
  } else if (I.kind === 'thin') {
    out.extra = '牌的伤害 −' + Math.round((1 - (I.mult || 0.7)) * 100) + '%';
  } else if (I.kind === 'grow') {
    out.extra = '它回一口血';
  } else if (I.kind === 'seed') {
    out.extra = (I.delay || 0) + ' 回合后爆';
  }
  return out;
}

function intentRaw(S, pct) {
  return Math.round(S.hpMax * (Number(pct) || 0) / 100 * (S.ngHit || S.ngScale || 1));
}

function applyTrap(S, t, ev) {
  const I = t.intent;
  ev.push({ t: 'log', tx: '它喊：「' + t.line + '」', cls: 'bad' });
  switch (I.kind) {
    case 'dot':
      S.marks.push({ id: t.id, name: I.n, turns: I.dur, pct: I.pct });
      ev.push({ t: 'log', tx: '它这么干着，你每回合都在往外掏钱（−' + I.pct + '%）。', cls: 'bad' });
      if (I.heal) S.foe = Math.min(S.foeMax, S.foe + I.heal);
      break;
    case 'heavy': {
      const d1 = takeDamage(S, intentRaw(S, I.pct));
      ev.push({ t: 'playerHit', n: d1.hp, big: true });
      ev.push({ t: 'log', tx: '现金 −' + d1.hp + '。', cls: 'bad' });
      break;
    }
    case 'cred': {
      const d2 = takeDamage(S, intentRaw(S, I.pct));
      S.cred = Math.round(clamp(S.cred - (I.cred || 0), 0, 100));
      ev.push({ t: 'playerHit', n: d2.hp, big: false });
      ev.push({ t: 'log', tx: '现金 −' + d2.hp + '、信用 −' + (I.cred || 0) + '。', cls: 'bad' });
      break;
    }
    case 'discard':
      for (let i = 0; i < I.discard; i++) if (S.hand.length) S.discard.push(S.hand.pop());
      ev.push({ t: 'log', tx: '你手里少了 ' + I.discard + ' 张牌。', cls: 'bad' });
      break;
    case 'energy':
      S.en = clamp(S.en - (I.en || 2), 0, S.enMax);
      if (I.discard) for (let j = 0; j < I.discard; j++) if (S.hand.length) S.discard.push(S.hand.pop());
      ev.push({ t: 'log', tx: '气势 −' + (I.en || 2) + '。', cls: 'bad' });
      break;
    case 'seed':
      S.seeds.push({ name: I.n, turns: I.delay, pct: I.pct });
      ev.push({ t: 'log', tx: '它埋了个雷：' + I.delay + ' 回合后爆。', cls: 'bad' });
      break;
    case 'grow': {
      const g = Math.max(2, Math.round(intentRaw(S, I.pct) / 20));
      S.foe = Math.min(S.foeMax, S.foe + g);
      S.marks.push({ id: t.id, name: I.n, turns: I.dur || 2, pct: 0, grow: g });
      ev.push({ t: 'log', tx: '它鼓起来了（血条是「预期」）。', cls: 'bad' });
      break;
    }
    case 'thin':
      S.thin = { mult: I.mult || 0.7, turns: I.dur || 2 };
      ev.push({ t: 'log', tx: '你的牌变轻了：伤害 −' + Math.round((1 - (I.mult || 0.7)) * 100) + '%。', cls: 'bad' });
      break;
    case 'insta': {
      const d3 = takeDamage(S, intentRaw(S, I.pct));
      ev.push({ t: 'playerHit', n: d3.hp, big: true });
      ev.push({ t: 'log', tx: '你没退路，只能认这个价：现金 −' + d3.hp + '。', cls: 'bad' });
      break;
    }
    default:
      break;
  }
}

function endTurn(S) {
  const ev = [];
  if (S.over) return ev;
  const t = activeTrap(S);

  if (t && S.activeTrap) { applyTrap(S, t, ev); S.activeTrap = null; }

  if (S.foeFirstTurn > 0 && S.turn === 1) {
    const cut = Math.min(S.foeFirstTurn, Math.max(0, S.foe));
    S.foe = Math.max(0, S.foe - cut);
    S.foeFirstTurn = 0;
    ev.push({ t: 'foeHit', n: cut, big: false });
    ev.push({ t: 'pop', tx: '预期 −' + cut, c: '#ffe9a0', side: 'me' });
    ev.push({ t: 'log', tx: '你没让价。它撑了一回合，气焰矮了 ' + cut + ' 点。', cls: 'good' });
    if (S.foe <= 0) {
      S.foe = 0; S.earned = 0; S.how = 'win'; S.over = true;
      ev.push({ t: 'win' });
      ev.push({ t: 'over', how: 'win' });
      ev.push({ t: 'sync' });
      return ev;
    }
  }

  S.marks.forEach((m) => {
    if (m.pct > 0) {
      const d = takeDamage(S, intentRaw(S, m.pct));
      ev.push({ t: 'playerHit', n: d.hp, big: false });
      ev.push({ t: 'log', tx: '「' + m.name + '」还在掏你的钱：现金 −' + d.hp + '。', cls: 'bad' });
    }
    if (m.grow) {
      S.foe = Math.min(S.foeMax, S.foe + m.grow);
      ev.push({ t: 'log', tx: '「' + m.name + '」又鼓了一圈。', cls: 'bad' });
    }
    m.turns--;
  });
  S.marks = S.marks.filter((m) => m.turns > 0);

  if (S.ngMark && S.ngMark.pct > 0 && !S.over) {
    const d = takeDamage(S, intentRaw(S, S.ngMark.pct));
    ev.push({ t: 'playerHit', n: d.hp, big: false });
    ev.push({ t: 'log', tx: '「' + S.ngMark.name + '」还在抽屉里：现金 −' + d.hp + '。', cls: 'bad' });
  }

  S.seeds.forEach((s) => { s.turns--; });
  S.seeds.filter((s) => s.turns <= 0).forEach((s) => {
    const d = takeDamage(S, intentRaw(S, s.pct));
    ev.push({ t: 'playerHit', n: d.hp, big: true });
    ev.push({ t: 'log', tx: s.name + ' 到点了：现金 −' + d.hp + '。', cls: 'bad' });
  });
  S.seeds = S.seeds.filter((s) => s.turns > 0);

  if (S.thin) { S.thin.turns--; if (S.thin.turns <= 0) S.thin = null; }

  if (!S.brokeThisTurn && S.combo > 0) {
    S.combo = 0;
    ev.push({ t: 'combo', n: 0 });
  }

  if (S.en >= CHARGE_AT && !S.charge) {
    S.charge = true;
    ev.push({ t: 'charge', on: true });
    ev.push({ t: 'log', tx: '你把剩下的 ' + S.en + ' 点气势攒着——下回合第一张牌 +50%。', cls: 'good' });
  }

  if (S.hp <= 0 && !S.savedByLedger && !S.savedUsed) {
    S.savedByLedger = true; S.savedUsed = true;
    S.hp = Math.round(S.hpMax * SAVE_PCT);
    ev.push({ t: 'log', tx: '账本自己翻开了——「这笔我先垫着。」', cls: 'good' });
    ev.push({ t: 'knowledge', title: '它救了你一次', tx: '整章只会救你一次。下次它不会再翻。' });
  }

  S.block = 0;
  S.turn++;
  S.plays = 0;
  S.routeLast = '';
  S.routeN = 0;
  S.brokeThisTurn = false;

  if (S.hp <= 0) {
    S.hp = 0; S.earned = 0; S.how = 'lose'; S.over = true;
    ev.push({ t: 'over', how: 'lose' });
    ev.push({ t: 'sync' });
    return ev;
  }
  if (S.turn > S.maxTurn) {
    S.earned = 0; S.how = 'timeout'; S.over = true;
    ev.push({ t: 'over', how: 'timeout' });
    ev.push({ t: 'sync' });
    return ev;
  }

  const q = S.trapQueue.length ? S.trapQueue : ['T1'];
  S.activeTrap = q[(S.trapIdx++) % q.length];
  S.askedTrap = '';
  S.en = clamp(S.en + 2, 0, S.enMax);
  for (let dr = 0; dr < 3; dr++) {
    const n = drawOne(S);
    if (n && S.hand.length < 5) S.hand.push(n);
  }
  ev.push({ t: 'newTurn', turn: S.turn, trap: S.activeTrap });
  ev.push({ t: 'sync' });
  return ev;
}

function betOf(night, rng, seed, mode) {
  const rand = typeof rng === 'function' ? rng : Math.random;
  const N = resolveN(night, seed, mode);
  const b = N.bet;
  if (!b) return null;
  const opts = b.opts.map((o, i) => ({ v: o.v, ok: o.ok ? 1 : 0, wrong: o.wrong || '', i: i }));
  for (let k = opts.length - 1; k > 0; k--) {
    const j = Math.floor(rand() * (k + 1));
    const t = opts[k]; opts[k] = opts[j]; opts[j] = t;
  }
  return { who: b.who, pre: b.pre, q: b.q, opts: opts };
}

function buildRecon(night, picked, seed, mode) {
  const N = resolveN(night, seed, mode);
  const b = N.bet;
  if (!b) return {
    q: '', picked: '', truth: '', ok: false,
    verdict: '本夜无下注', why: '本夜无下注', say: '本夜无下注', empty: true
  };
  const pickedOk = !!(picked && picked.ok);
  let truth = '';
  for (let i = 0; i < b.opts.length; i++) if (b.opts[i].ok) { truth = b.opts[i].v; break; }
  return {
    q: b.q,
    picked: picked ? picked.v : '',
    truth: truth,
    ok: pickedOk,
    verdict: pickedOk
      ? '你押对了。这笔账你算得比它干净。'
      : (picked && picked.wrong ? picked.wrong : '押偏了一点。'),
    why: b.why,
    say: b.say
  };
}

function drawerOf(S) {
  const N = resolveN(S.night, S.seed, S.mode);
  const base = N.reward;
  const bonusPerNeedle = 200;
  const earned = S.how === 'win' ? base + bonusPerNeedle * S.needles.length
    : S.how === 'flee' ? 0
      : Math.round(base * 0.4);

  const cost = Math.max(0, (N.cost || 0) + (S.eventCost || 0));
  const rent = N.rent || 0;
  const keep = N.keep || 0;
  const beforeRent = S.hp + earned - cost;
  const finalCash = Math.max(0, beforeRent - rent);
  const rentPaid = rent > 0 ? Math.min(rent, Math.max(0, beforeRent)) : 0;
  const need = rent + keep;
  const shortfall = Math.max(0, need - beforeRent);
  const unpayable = Math.max(0, rent - beforeRent);
  return {
    N: N, base: base, earned: earned, cost: cost, rent: rent, keep: keep,
    beforeRent: beforeRent, finalCash: finalCash, rentPaid: rentPaid,
    need: need, shortfall: shortfall, unpayable: unpayable
  };
}

function goalPass(N, finalCash, cred, ctx, pct) {
  const creditGoal = /信用/.test(N.goal || '');
  const p = Number(pct) || 0;
  if (p <= 0) {
    return { ok: !!N.goalTest(finalCash, cred, ctx), need: null, target: null, creditGoal: creditGoal };
  }
  const test = creditGoal
    ? function (x) { return N.goalTest(finalCash, x, ctx); }
    : function (x) { return N.goalTest(x, cred, ctx); };
  const hi = creditGoal ? 100 : 100000;
  if (!test(hi)) return { ok: false, need: null, target: null, creditGoal: creditGoal };
  let lo = 0, hi2 = hi;
  while (lo < hi2) {
    const mid = Math.floor((lo + hi2) / 2);
    if (mid <= lo) break;
    if (test(mid)) hi2 = mid; else lo = mid + 1;
  }
  const target = ascMod.scaleNeed(lo, p);
  const actual = creditGoal ? cred : finalCash;
  return { ok: actual >= target, need: lo, target: target, creditGoal: creditGoal };
}

function buildResult(S, bet, opt) {
  if (typeof S.cred === 'number' && !Number.isInteger(S.cred)) S.cred = Math.round(S.cred);
  const D = drawerOf(S);
  const N = D.N;
  const earned = D.earned;
  const cost = D.cost;
  const rent = D.rent;
  const keep = D.keep;
  const beforeRent = D.beforeRent;
  let finalCash = D.finalCash;
  const rentPaid = D.rentPaid;
  const need = D.need;
  const shortfall = D.shortfall;

  const cp = (opt && opt.creditPay) || null;
  const cpPaid = cp ? Math.max(0, Math.round(cp.paid || 0)) : 0;
  if (cpPaid > 0) finalCash = Math.max(0, finalCash - cpPaid);

  const sharePct = Math.max(0, Math.min(1, Number(N.share) || 0));
  let partnerCut = 0;
  if (sharePct > 0) {
    const gainBase = Math.max(0, finalCash - S.hp0);
    partnerCut = Math.round(gainBase * sharePct);
    if (partnerCut > 0) finalCash = Math.max(0, finalCash - partnerCut);
  }

  const credGain = (S.how === 'win')
    ? (bet && bet.ok ? 4 : 0) + Math.min(3, S.needles.length) * 3
    : 0;
  if (credGain > 0 && !S.credGained) {
    S.cred = Math.round(clamp(S.cred + credGain, 0, 100));
    S.credGained = true;
  }

  const _ascPct = (S.asc && S.asc.goalPct) || 0;
  const _gp = goalPass(N, finalCash, S.cred, {
    startCash: S.hp0, startCred: S.cred0,
    dropCred: S.cred0 - S.cred
  }, _ascPct);
  const goalOk = (S.how === 'win') && _gp.ok;
  const _creditGoal = _gp.creditGoal;

  const _glyph = !_creditGoal
    ? (finalCash >= S.hp0
        ? '抽屉比开门时只多了 ' + fmt(finalCash - S.hp0) + ' 文'
        : '抽屉比开门时少了 ' + fmt(S.hp0 - finalCash) + ' 文')
    : (S.cred >= S.cred0
        ? '信用比开门时只高了 ' + (S.cred - S.cred0)
        : '信用比开门时低了 ' + (S.cred0 - S.cred));
  const goalNoteTx = _glyph + '。';

  let goalGap = null;
  if (S.how === 'win' && !goalOk && _gp.target != null) {
    const _a = _creditGoal ? S.cred : finalCash;
    const _g = _gp.target - _a;
    if (_g > 0) goalGap = _g;
  }
  if (S.how === 'win' && !goalOk && _gp.target == null) {
    try {
      const _ctx = { startCash: S.hp0, startCred: S.cred0, dropCred: S.cred0 - S.cred };
      const _test = _creditGoal
        ? function (x) { return N.goalTest(finalCash, x, _ctx); }
        : function (x) { return N.goalTest(x, S.cred, _ctx); };
      const _actual = _creditGoal ? S.cred : finalCash;
      const _hi = _creditGoal ? 100 : 100000;
      if (_test(_hi)) {
        let lo = _actual > 0 ? Math.ceil(_actual) : 0, hi = _hi;
        while (lo < hi) {
          const mid = Math.floor((lo + hi) / 2);
          if (mid <= lo) break; /* 兜底：区间只剩一个整数仍不收敛就退，绝不死循环 */
          if (_test(mid)) hi = mid; else lo = mid + 1;
        }
        const g = lo - _actual;
        if (g > 0) goalGap = g;
      }
    } catch (e) { goalGap = null; }
  }
  let goalTx = N.goal;
  if (_ascPct > 0 && _gp.target != null) {
    const _pctTx = Math.round(_ascPct * 100);
    const _lvTx = S.ascLv ? ('进阶 Lv.' + S.ascLv + ' · ') : '进阶 · ';
    goalTx = _creditGoal
      ? ('这一夜，信用至少 ' + _gp.target)
      : (/厚/.test(N.goal || '')
        ? ('这一夜做完，抽屉至少厚 ' + fmt(Math.max(0, _gp.target - S.hp0)))
        : ('这一夜做完，抽屉至少 ' + fmt(_gp.target) + ' 文'));
    goalTx += '（' + _lvTx + '门槛 +' + _pctTx + '%）';
  }
  const betOk = !!(bet && bet.ok);
  const recon = buildRecon(S.night, bet, S.seed);

  const needlePts = Math.min(3, S.needles.length);
  const won = S.how === 'win';
  const score = (won ? 1 : 0) + needlePts + (betOk ? 1 : 0) + (goalOk ? 1 : 0);
  let rank, label;
  if (!won) {
    rank = 'C';
    label = S.how === 'flee'
      ? '这单你没接。不接也是一种算账——但你得知道自己在躲哪一笔。'
      : '这一夜没接住。它没被打穿，账就没对完。';
  }
  else if (score >= 5) { rank = 'S'; label = '这一夜，账算得比它还干净'; }
  else if (score === 4) { rank = 'A'; label = '撑住了，钱也守住了'; }
  else if (score === 3) { rank = 'B'; label = '过了，但有一笔没算透'; }
  else { rank = 'C'; label = '疼了一次。这很值——记住这个疼。'; }

  const outcome = won ? '打穿了'
    : S.how === 'flee' ? '没接这单'
      : S.how === 'lose' ? '抽屉空了'
        : '天亮了还没打完';
  const outcomeNote = won
    ? '它散了。这一单的账，你算到了底。'
    : S.how === 'flee'
      ? '你把单子推了回去。今晚一分没收，但也没赔——这是这一章唯一一次可以不出手。'
      : S.how === 'lose'
        ? '现金见了底，它没散。这一夜的账得重来。'
        : '回合用完了，它还在。撑到天亮不等于账对完了——它没被打穿，这一夜就不算过。';

  const baseIds = [];
  N.traps.forEach((id) => {
    const tr = trapById(id);
    if (!tr) return;
    const b = tr.altOf || tr.id;
    if (baseIds.indexOf(b) < 0) baseIds.push(b);
  });
  const needles = baseIds.map((id) => {
    const tr = trapById(id);
    return { id: id, name: tr.name, on: S.needles.indexOf(id) >= 0 };
  });
  const got = needles.filter((n) => n.on).length;

  const openCash = (typeof S.openCash === 'number' && isFinite(S.openCash))
    ? S.openCash : S.hp + Math.max(0, S.hpMax - S.hp);
  const spend = Math.max(0, openCash - S.hp);
  const netCash = finalCash - S.hp0;
  const stars = !won ? 0
    : (netCash >= 150 && spend === 0) ? 3
      : netCash >= 50 ? 2 : 1;
  const unpayable = Math.max(0, rent - beforeRent);
  const rows = [
    { k: '开打时抽屉', cls: '', sign: '', v: openCash },
    { k: '这一夜掉的钱', cls: 'dn', sign: '−', v: spend },
    { k: '这一单的收项', cls: 'up', sign: '+', v: earned }
  ];
  if (cost) rows.push({ k: '今天的挑费', cls: 'dn', sign: '−', v: cost });
  if (rent) rows.push({ k: '交头期', cls: 'dn', sign: '−', v: rent });
  if (unpayable > 0) rows.push({ k: '垫不上的窟窿', cls: 'dn', sign: '+', v: unpayable });
  if (cp && (cpPaid > 0 || (cp.short || 0) > 0)) {
    const _who = cp.who || '赊货';
    if (cpPaid > 0) rows.push({ k: '还赊货 · ' + _who, cls: 'dn', sign: '−', v: cpPaid });
    if ((cp.short || 0) > 0) rows.push({ k: '这一夜没还上', cls: 'dn', sign: '+', v: cp.fee || 0 });
  }
  if (partnerCut > 0) {
    rows.push({ k: '分给合伙人 · ' + (N.partner || '合伙人'), cls: 'dn', sign: '−', v: partnerCut });
  }
  rows.push({ k: '抽屉里还剩', cls: finalCash >= keep ? 'up' : 'dn', sign: '', v: finalCash });
  const credDelta = Math.round(S.cred - S.cred0);
  if (credDelta !== 0) {
    rows.push({ k: '信用', cls: credDelta > 0 ? 'up' : 'dn', sign: credDelta > 0 ? '+' : '−', v: Math.abs(credDelta) });
  }

  return {
    night: N.n,
    nightTitle: N.title,
    how: S.how,
    failed: !won,
    outcome: outcome,
    outcomeNote: outcomeNote,
    rank: rank, label: label,
    stars: stars,
    goal: goalTx, goalOk: goalOk, goalFail: N.goalFail,
    goalState: !won ? 'skip' : (goalOk ? 'ok' : 'no'),
    goalHead: !won ? '今日目标 · 这一夜没打完，不作数'
      : (goalOk ? '今日目标 · 达成'
        : (stars === 1 ? '加星目标 · 没达到' : '这一夜还有一笔没算透')),
    goalNote: goalOk || !won ? '' : goalNoteTx,
    goalGap: goalGap,
    goalGapTx: goalGap == null ? '' : ('差 ' + fmt(goalGap) + (_creditGoal ? ' 点' : ' 文')),
    goalBonusTx: (won && !goalOk) ? '不影响通关' : '',
    rows: rows,
    cash: finalCash,
    rentPaid: rentPaid,
    creditPay: cp ? {
      paid: cpPaid, short: Math.max(0, cp.short || 0), who: cp.who || '',
      owedTotal: Math.max(0, Number(cp.owedTotal) || 0), fee: Math.max(0, cp.fee || 0),
      credHit: Math.max(0, Number(cp.credHit) || 0)
    } : null,
    partnerCut: partnerCut,
    partnerName: N.partner || '',
    unpayable: unpayable,
    shortfall: shortfall,
    cost: cost,
    costNote: N.costNote || '',
    rent: rent,
    keep: keep,
    keepNote: N.keepNote || '',
    need: need,
    beforeRent: beforeRent,
    earned: earned,
    spend: spend,
    needleCount: got, needleTotal: needles.length, needles: needles,
    recon: recon,
    recall: !!S.recall,
    sentence: recon ? '我在账本上写：' + recon.say : '',
    card: {
      badge: '知识卡 · 第 ' + N.n + ' 张',
      title: ['', '毛利与贡献', '赠品与满减', '增量与垫资'][N.n] || '今夜这一笔',
      lines: [
        recon ? recon.why : '',
        '这一夜你碰到的账：' + needles.map((n) => n.name).join('、') + '。',
        '下一次它换个说法再来，你还得重新算一遍——名字不重要，账才重要。'
      ].filter((x) => !!x),
      foot: recon ? recon.say : ''
    }
  };
}

module.exports = {
  CARDS: CARDS, DECK: DECK, DECK1: DECK1, DECK2: DECK2, deckOf: deckOf, CHAPTER: CHAPTER,
  newState: newState, applyOrder: applyOrder, startDuel: startDuel,
  canPlay: canPlay, playCard: playCard, endTurn: endTurn, askMo: askMo,
  previewHit: previewHit, previewIncoming: previewIncoming,
  activeTrap: activeTrap, drawOne: drawOne, fmt: fmt,
  betOf: betOf, buildRecon: buildRecon, buildResult: buildResult, drawerOf: drawerOf,
  goalPass: goalPass,
  eventOf: eventsMod.eventOf, EVENTS: eventsMod.EVENTS,
  reroll: reroll, BASE_REROLL: BASE_REROLL, rerollEnabled: rerollEnabled,
  buildQueue: buildQueue,
  PLAYS_PER_TURN: PLAYS_PER_TURN,
  CRED0: CRED0, EN0: EN0, EN_MAX: EN_MAX,
  BREAK0: BREAK0, COMBO_STEP: COMBO_STEP, COMBO_CAP: COMBO_CAP,
  CHARGE_AT: CHARGE_AT, CHARGE_MULT: CHARGE_MULT, SAVE_PCT: SAVE_PCT,
  ROUTE_STEP: ROUTE_STEP, ROUTE_CAP: ROUTE_CAP,
  shuffle: shuffle, nightOf: nightOf, resolveN: resolveN, NIGHTS: NIGHTS, ORDERS: ORDERS,
  cycleMod: cycleMod, endlessMod: endlessMod,
  chapterOf: chapterOf, isChapterEnd: isChapterEnd,
  isChapterStart: isChapterStart, lastNight: lastNight, CHAPTERS: CHAPTERS,
  newSeed: nightsMod.newSeed
};

});

__def("lib/saveguard", function(module, exports, require){
var KEY_OK = ':sgok';
var KEY_BAK = ':sgbak';

function checksum(o) {
  var keys = Object.keys(o || {}).filter(function (k) { return k !== '_sg'; }).sort();
  var s = '';
  for (var i = 0; i < keys.length; i++) {
    var v = o[keys[i]];
    s += keys[i] + '=' + (v && typeof v === 'object' ? JSON.stringify(v) : String(v)) + ';';
  }
  var h = 0;
  for (var j = 0; j < s.length; j++) { h = (h * 31 + s.charCodeAt(j)) | 0; }
  return (h >>> 0).toString(36);
}

function rawGet(k) {
  try { return wx.getStorageSync(k); } catch (e) { return ''; }
}
function rawSet(k, v) {
  try { wx.setStorageSync(k, v); return true; } catch (e) { return false; }
}
function parse(s) {
  var v = s;
  for (var i = 0; i < 2 && typeof v === 'string'; i++) {
    try { v = JSON.parse(v); } catch (e) { return null; }
  }
  return (v && typeof v === 'object') ? v : null;
}

function write(mainKey, value) {
  var prev = rawGet(mainKey);
  var prevObj = parse(prev);
  if (prevObj && prevObj._sg && prevObj._sg === checksum(prevObj)) {
    rawSet(mainKey + KEY_BAK, prevObj);
  } else {
    rawSet(mainKey + KEY_BAK, '');
  }
  var out = Object.assign({}, value);
  out._sg = checksum(out);
  if (!rawSet(mainKey, out)) return { ok: false, reason: 'writeFailed' };
  rawSet(mainKey + KEY_OK, 1);
  return { ok: true };
}

function read(mainKey) {
  var s = rawGet(mainKey);
  var o = parse(s);
  if (o && o._sg && o._sg === checksum(o)) {
    return { value: o, recovered: false, reason: '' };
  }
  if (o && !o._sg) {
    return { value: o, recovered: false, reason: 'legacy-no-checksum' };
  }
  var bak = parse(rawGet(mainKey + KEY_BAK));
  if (bak && bak._sg && bak._sg === checksum(bak)) {
    rawSet(mainKey, bak);
    rawSet(mainKey + KEY_OK, 1);
    return { value: bak, recovered: true, reason: 'main-corrupt-restored-from-shadow' };
  }
  if (/:s\d+$/.test(mainKey)) {
    var legacyKey = mainKey.replace(/:s\d+$/, '');
    var lg = parse(rawGet(legacyKey));
    if (lg && (lg._sg ? lg._sg === checksum(lg) : true)) {
      return { value: lg, recovered: false, reason: 'legacy-key-fallback' };
    }
  }
  return {
    value: o || null,
    recovered: false,
    reason: o ? 'checksum-mismatch-no-shadow' : 'missing-or-unparseable'
  };
}

function cloudAvailable() {
  return false;
}
function cloudUpload(mainKey) {
  return { ok: false, reason: 'cloud-unavailable', key: mainKey };
}
function cloudDownload(mainKey) {
  return { ok: false, reason: 'cloud-unavailable', key: mainKey };
}

module.exports = {
  KEY_OK: KEY_OK, KEY_BAK: KEY_BAK,
  checksum: checksum,
  write: write,
  read: read,
  cloudAvailable: cloudAvailable,
  cloudUpload: cloudUpload,
  cloudDownload: cloudDownload
};

});

__def("lib/sfx", function(module, exports, require){
const KEY = 'ledger_sfx';
let vol = 60;
let loaded = false;

const LICENSED = {
  draw: 'draw_B.wav · Kenney cards-pack-take-out-1 · CC0 1.0',
  settle: 'settle_A.wav · Kenney bookFlip2 · CC0 1.0',
  bet: 'bet_B.wav · Kenney chips-stack-3 · CC0 1.0',
  block: 'block_A.wav · Kenney impactWood_medium · CC0 1.0',
  button: 'button.wav · Kenney RPG Audio metalClick · CC0 1.0',
  coin: 'coin.wav · Kenney RPG Audio handleCoins · CC0 1.0',
  page: 'page.wav · Kenney RPG Audio bookFlip3 · CC0 1.0',
  stamp: 'stamp.wav · Kenney RPG Audio chop · CC0 1.0',
  abacus: 'abacus.wav · Kenney RPG Audio handleCoins2 · CC0 1.0',
  chain: 'chain.wav · Kenney RPG Audio metalLatch · CC0 1.0',
  baddebt: 'baddebt.wav · Kenney RPG Audio doorClose_2 · CC0 1.0',
  chapter: 'chapter.wav · Kenney RPG Audio bookClose · CC0 1.0'
};

const EVENTS = ['tap', 'break', 'hit', 'block', 'draw', 'bet', 'win', 'lose', 'settle'];
const MAP = {
  tap: 'button', break: 'chain', hit: 'hit', block: 'stamp', draw: 'page',
  bet: 'coin', win: 'abacus', lose: 'baddebt', settle: 'chapter'
};
const FILE = {
  tap: '/sfx/tap.wav', win: '/sfx/win.wav', card: '/sfx/card.wav',
  breakOld: '/sfx/break.wav', hitOld: '/sfx/hit.wav',
  bet: '/sfx/bet.wav', draw: '/sfx/draw.wav', block: '/sfx/block.wav',
  break: '/sfx/break-20261129.wav', hit: '/sfx/hit-20261129.wav',
  lose: '/sfx/lose.wav', settle: '/sfx/settle.wav',
  button: '/pkgGame/assets/audio/button.wav',
  coin: '/pkgGame/assets/audio/coin.wav',
  page: '/pkgGame/assets/audio/page.wav',
  stamp: '/pkgGame/assets/audio/stamp.wav',
  abacus: '/pkgGame/assets/audio/abacus.wav',
  chain: '/pkgGame/assets/audio/chain.wav',
  baddebt: '/pkgGame/assets/audio/baddebt.wav',
  chapter: '/pkgGame/assets/audio/chapter.wav'
};

function load() {
  if (loaded) return;
  loaded = true;
  try {
    const v = wx.getStorageSync(KEY);
    if (v === 0 || v === '0') vol = 0;
    else if (typeof v === 'number' && isFinite(v)) vol = Math.max(0, Math.min(100, Math.round(v)));
  } catch (e) {}
}

function get() { load(); return vol; }
function set(v) {
  load();
  vol = Math.max(0, Math.min(100, Math.round(Number(v) || 0)));
  try { wx.setStorageSync(KEY, vol); } catch (e) {}
  return vol;
}

function play(k) {
  load();
  if (vol <= 0) return false;
  const id = MAP[k];
  if (!id || !FILE[id]) return false;
  try {
    const c = wx.createInnerAudioContext();
    c.src = FILE[id];
    c.volume = vol / 100;
    c.play();
    return true;
  } catch (e) { return false; }
}

module.exports = { EVENTS, MAP, FILE, LICENSED, get, set, play };

});

__def("lib/shoplines", function(module, exports, require){

var FIXED = {
  'shop-open': {
    who: '云掌柜',
    tx: '铺子收摊了。抽屉里那本，归铺子；柜里这本，归你。'
  },

  'shop-done': {
    who: '云掌柜',
    tx: '头期交上了，明天的本钱也留住了。'
  },
  'shop-mine': {
    who: '云掌柜',
    tx: '柜子里那点钱，自己收好。那不是铺子的钱。'
  },
  'shop-lent': {
    who: '云掌柜',
    tx: '铺子记着你这一笔。账不会赖，只是这个月还不上。'
  },
  'shop-gap': {
    who: '云掌柜',
    tx: '差的这一截，记在我账上。'
  },
  'shop-nopad': {
    who: '云掌柜',
    tx: '柜子里的钱，你留着。不该拿你的来贴铺子的洞。'
  },

  'credit-open': {
    who: '薛渡',
    tx: '这本赊货簿，比你柜子里那点钱厚。但它不是你的钱。'
  }
};

function itemId(goodId) { return 'shop-item-' + goodId; }

module.exports = { FIXED: FIXED, itemId: itemId };

});

__def("lib/sprites", function(module, exports, require){
var SPR = (function () {
  'use strict';

  function R(g, x, y, w, h, c) {
    if (w <= 0 || h <= 0) return;
    g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }
  function dot(g, x, y, c) { R(g, x, y, 1, 1, c); }
  function ell(g, x, y, rx, ry, c) {
    g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 6.284); g.fill();
  }
  function shadow(g, cx, y, rx, k) {
    ell(g, cx, y, rx * (1 + (k || 0)), 4.5 * (1 - (k || 0) * 0.4), 'rgba(0,0,0,.42)');
  }
  function eyes(g, pts, o) {
    o = o || {};
    pts.forEach(function (p) {
      var x = p[0], y = p[1];
      if (o.blink) { R(g, x, y + 3, 6, 1, o.lid || '#3a2a1c'); return; }
      R(g, x, y, 6, 7, '#191320');
      R(g, x + 1, y + 1, 4, 5, '#f7f5ec');
      R(g, x + 1, y + 2, 4, 3, o.iris || '#4a2f1c');
      R(g, x + 1, y + 1, 4, 1, '#2b1a10');        // 上眼睑
      dot(g, x + 2, y + 2, '#ffffff');
      dot(g, x + 3, y + 3, o.glint || '#f2c94c');
    });
  }

  var C = {
    ink: '#191320',
    hairD: '#2b1a10', hair: '#452a19', hairL: '#6b4324', hairH: '#96653a',
    skinD: '#a87050', skin: '#cf966c', skinL: '#e8b78e', skinH: '#f8dcc0',
    blush: '#d9816f',
    coatD: '#442b16', coat: '#63431f', coatL: '#8a5f34', coatH: '#b5834a',
    shirt: '#dcc9a2', shirtH: '#f7e9cb',
    pantD: '#221c2c', pant: '#332b40', pantL: '#493c5c',
    shoe: '#17131f', shoeL: '#2b2334',
    bookD: '#4e3018', book: '#6d4523', page: '#e8dcc0', pageL: '#f9f1dc',
    gold: '#b07d1c', goldL: '#dda829', goldH: '#f7d76a',
    jade: '#41505f', jadeD: '#2e3a46', jadeL: '#56697b', jadeH: '#78909f',
    white: '#dfe5ec', whiteH: '#f6f8fb',
    moon: '#7fa0c4', warm: '#f2c94c',
    paper: '#ddcaa2', paperD: '#b8a179', paperL: '#f4ecd8',
    fur: '#141018', furL: '#241c2c', furH: '#3a3044',
    eye: '#ffe14a', eyeD: '#c98a12',
    blood: '#a3332c'
  };

  function hero(g, t, o) {
    o = o || {};
    var atk = o.atk || 0, hurt = o.hurt || 0;
    var bob = Math.round(Math.sin(t / 780) * 0.9) + (atk ? -2 : 0);
    var lift = Math.round(atk * 8);
    var blink = (t % 3400) < 120 || hurt > 0.3;
    var skin = hurt > 0.3 ? '#f2c4a4' : C.skinL;

    shadow(g, 40, 98, 16, 0);

    R(g, 28, 70 + bob, 11, 23, C.ink); R(g, 29, 71 + bob, 9, 21, C.pant);
    R(g, 30, 71 + bob, 3, 20, C.pantL);
    R(g, 42, 70 + bob, 11, 23, C.ink); R(g, 43, 71 + bob, 9, 21, C.pantD);
    R(g, 44, 71 + bob, 3, 20, C.pant);
    R(g, 26, 91 + bob, 15, 7, C.ink); R(g, 27, 92 + bob, 13, 4, C.shoeL);
    R(g, 41, 91 + bob, 15, 7, C.ink); R(g, 42, 92 + bob, 13, 4, C.shoeL);
    dot(g, 29, 95 + bob, '#5c5170'); dot(g, 44, 95 + bob, '#5c5170');

    R(g, 26, 39 + bob, 28, 3, C.ink);                 // 肩（窄）
    R(g, 22, 42 + bob, 36, 3, C.ink);
    R(g, 20, 45 + bob, 40, 32, C.ink);
    R(g, 18, 53 + bob, 44, 25, C.ink);                // 下摆外扩
    R(g, 21, 46 + bob, 38, 31, C.coatD);
    R(g, 19, 54 + bob, 42, 23, C.coatD);
    R(g, 23, 46 + bob, 34, 30, C.coat);
    R(g, 20, 54 + bob, 40, 22, C.coat);
    R(g, 27, 40 + bob, 26, 3, C.coatH);               // 肩顶受月光
    R(g, 23, 46 + bob, 34, 3, C.coatH);
    R(g, 21, 46 + bob, 2, 30, C.moon);                // 左冷边光
    R(g, 56, 46 + bob, 2, 30, C.warm);                // 右暖边光
    R(g, 21, 56 + bob, 1, 19, C.moon);
    R(g, 57, 56 + bob, 1, 19, C.warm);
    R(g, 39, 58 + bob, 2, 18, C.coatD);               // 开襟
    dot(g, 41, 62 + bob, C.goldL); dot(g, 41, 70 + bob, C.goldL);
    R(g, 20, 74 + bob, 40, 3, C.coatD);               // 下摆阴影压住腿根

    R(g, 29, 35 + bob, 22, 9, C.ink);
    R(g, 30, 36 + bob, 20, 7, '#8c3b30');
    R(g, 30, 36 + bob, 20, 2, '#b1503f');
    R(g, 31, 43 + bob, 7, 5, C.ink); R(g, 32, 43 + bob, 5, 4, '#8c3b30');

    R(g, 56, 44 + bob, 10, 28, C.ink);
    R(g, 57, 45 + bob, 8, 26, C.coatD);
    R(g, 58, 45 + bob, 3, 25, C.coat);
    R(g, 63, 45 + bob, 2, 25, C.warm);
    R(g, 56, 69 + bob, 10, 9, C.ink); R(g, 57, 70 + bob, 8, 7, skin);
    dot(g, 59, 72 + bob, C.skinD); dot(g, 61, 75 + bob, C.skinD);

    R(g, 14, 44 + bob - Math.round(lift * 0.5), 11, 24, C.ink);
    R(g, 15, 45 + bob - Math.round(lift * 0.5), 9, 22, C.coat);
    R(g, 16, 45 + bob - Math.round(lift * 0.5), 3, 21, C.coatL);
    R(g, 15, 44 + bob - Math.round(lift * 0.5), 2, 21, C.moon);

    var by = 53 + bob - lift;
    R(g, 27, by, 21, 17, C.ink);
    R(g, 28, by + 1, 19, 15, C.book);
    R(g, 29, by + 2, 16, 13, C.bookD);
    R(g, 29, by + 2, 16, 2, C.book);
    R(g, 31, by + 5, 11, 1, '#7a4f2e');
    R(g, 31, by + 8, 8, 1, '#7a4f2e');
    R(g, 44, by + 2, 3, 13, C.page);                  // 纸页侧边
    R(g, 44, by + 3, 2, 11, C.pageL);
    R(g, 29, by + 15, 16, 2, C.ink);
    R(g, 24, by + 7, 8, 9, C.ink); R(g, 25, by + 8, 6, 7, skin);
    R(g, 26, by + 8, 5, 1, C.skinD);
    R(g, 42, by + 8, 8, 8, C.ink); R(g, 43, by + 9, 6, 6, skin);
    R(g, 44, by + 9, 5, 1, C.skinD);

    R(g, 24, 8 + bob, 32, 31, C.ink);
    R(g, 26, 10 + bob, 28, 27, skin);
    R(g, 27, 11 + bob, 26, 25, C.skinL);
    R(g, 26, 10 + bob, 28, 3, C.skinH);
    R(g, 24, 10 + bob, 2, 25, C.moon);
    R(g, 54, 10 + bob, 2, 25, C.warm);
    R(g, 27, 32 + bob, 26, 4, C.skinD);               // 下巴阴影
    R(g, 22, 22 + bob, 4, 8, C.ink); R(g, 23, 23 + bob, 2, 6, C.skinD);
    R(g, 54, 22 + bob, 4, 8, C.ink); R(g, 55, 23 + bob, 2, 6, C.skinD);

    R(g, 23, 3 + bob, 34, 12, C.ink);
    R(g, 23, 2 + bob, 34, 11, C.hairD);
    R(g, 25, 2 + bob, 30, 8, C.hair);
    R(g, 27, 2 + bob, 22, 4, C.hairL);
    R(g, 29, 1 + bob, 10, 2, C.hairH);
    R(g, 21, 8 + bob, 5, 16, C.hairD);
    R(g, 56, 8 + bob, 5, 15, C.hairD);
    R(g, 22, 9 + bob, 2, 12, C.hair);
    R(g, 26, 13 + bob, 6, 5, C.hair); R(g, 30, 14 + bob, 4, 6, C.hairD);
    R(g, 35, 12 + bob, 5, 5, C.hair); R(g, 41, 13 + bob, 5, 6, C.hairD);
    R(g, 47, 12 + bob, 5, 5, C.hair); R(g, 51, 13 + bob, 4, 4, C.hairD);
    R(g, 34, 2 + bob, 6, 3, C.hairH);
    R(g, 36, -1 + bob, 4, 4, C.hair);

    R(g, 29, 19 + bob, 7, 2, C.hairD); dot(g, 29, 20 + bob, C.hair);
    R(g, 44, 19 + bob, 7, 2, C.hairD); dot(g, 50, 20 + bob, C.hair);

    eyes(g, [[30, 21 + bob], [43, 21 + bob]], { blink: blink });

    R(g, 27, 28 + bob, 5, 3, C.blush);
    R(g, 50, 28 + bob, 5, 3, C.blush);
    dot(g, 40, 29 + bob, C.skinD);
    R(g, 37, 32 + bob, 8, hurt > 0.3 ? 3 : 2, '#9c5148');
    R(g, 38, 32 + bob, 6, 1, '#c07064');
  }

  function yun(g, t, o) {
    o = o || {};
    var bob = Math.round(Math.sin(t / 900) * 0.8);
    var talk = o.talk || 0;
    shadow(g, 40, 98, 17, 0);

    R(g, 23, 45 + bob, 34, 4, C.ink);
    R(g, 18, 49 + bob, 44, 45, C.ink);
    R(g, 20, 50 + bob, 40, 43, C.jadeD);
    R(g, 22, 51 + bob, 36, 41, C.jade);
    R(g, 22, 51 + bob, 36, 4, C.jadeH);
    R(g, 20, 51 + bob, 2, 41, C.moon);
    R(g, 58, 51 + bob, 2, 41, C.warm);
    R(g, 22, 84 + bob, 36, 3, C.jadeL);
    for (var f = 0; f < 4; f++) R(g, 25 + f * 8, 86 + bob, 2, 7, C.jadeD);
    R(g, 26, 91 + bob, 14, 6, C.ink); R(g, 27, 92 + bob, 12, 3, C.shoeL);
    R(g, 41, 91 + bob, 14, 6, C.ink); R(g, 42, 92 + bob, 12, 3, C.shoeL);

    R(g, 31, 44 + bob, 18, 7, C.ink);
    R(g, 32, 45 + bob, 16, 5, C.shirt);
    R(g, 32, 45 + bob, 16, 2, C.shirtH);
    R(g, 36, 50 + bob, 3, 24, C.jadeD);
    R(g, 39, 52 + bob, 2, 22, C.jadeL);
    [56, 63, 70].forEach(function (y) { dot(g, 41, y + bob, C.goldL); dot(g, 42, y + bob, C.gold); });

    R(g, 19, 75 + bob, 42, 5, C.ink);
    R(g, 20, 76 + bob, 40, 3, '#6b4a26');
    R(g, 37, 75 + bob, 8, 5, C.goldL); dot(g, 40, 77 + bob, C.gold);

    R(g, 13, 52 + bob, 11, 22, C.ink);
    R(g, 14, 53 + bob, 9, 20, C.jade);
    R(g, 15, 53 + bob, 3, 19, C.jadeH);
    R(g, 14, 72 + bob, 12, 8, C.ink); R(g, 15, 73 + bob, 10, 6, C.jadeL);
    R(g, 11, 64 + bob, 14, 12, C.ink);
    R(g, 12, 65 + bob, 12, 10, C.book);
    R(g, 13, 66 + bob, 10, 8, C.page);
    R(g, 14, 68 + bob, 8, 1, '#b8a179'); R(g, 14, 71 + bob, 5, 1, '#b8a179');

    R(g, 56, 52 + bob, 11, 24, C.ink);
    R(g, 57, 53 + bob, 9, 22, C.jade);
    R(g, 63, 53 + bob, 2, 21, C.jadeH);
    R(g, 57, 74 + bob, 10, 8, C.ink); R(g, 58, 75 + bob, 8, 6, '#d1a37c');
    R(g, 51, 79 + bob, 15, 11, C.ink);
    R(g, 52, 80 + bob, 13, 9, '#7a4f2e');
    R(g, 53, 81 + bob, 11, 7, '#c9a15c');
    for (var r = 0; r < 2; r++) {
      R(g, 53, 82 + r * 3 + bob, 11, 1, '#6b4526');
      for (var b = 0; b < 4; b++) dot(g, 54 + b * 3, 83 + r * 3 + bob, C.ink);
    }

    R(g, 35, 35 + bob, 12, 10, C.ink);
    R(g, 36, 36 + bob, 10, 9, '#c99a74');
    R(g, 36, 36 + bob, 10, 2, '#b08257');

    R(g, 25, 10 + bob, 30, 29, C.ink);
    R(g, 27, 12 + bob, 26, 25, '#d1a37c');
    R(g, 28, 13 + bob, 24, 23, '#e5b993');
    R(g, 27, 12 + bob, 26, 3, '#f5d3b2');
    R(g, 25, 12 + bob, 2, 23, C.moon);
    R(g, 53, 12 + bob, 2, 23, C.warm);
    R(g, 20, 20 + bob, 5, 7, C.ink); R(g, 21, 21 + bob, 3, 5, '#d1a37c');
    R(g, 54, 20 + bob, 5, 7, C.ink); R(g, 55, 21 + bob, 3, 5, '#d1a37c');

    R(g, 24, 6 + bob, 32, 9, C.ink);
    R(g, 25, 5 + bob, 30, 8, C.white);
    R(g, 27, 5 + bob, 26, 4, C.whiteH);
    R(g, 22, 11 + bob, 6, 13, C.white);
    R(g, 53, 11 + bob, 6, 13, C.white);
    R(g, 21, 12 + bob, 2, 11, C.moon);
    R(g, 37, 2 + bob, 8, 5, C.ink); R(g, 38, 2 + bob, 6, 4, C.white);
    dot(g, 40, 3 + bob, C.whiteH);

    [[28, 19], [44, 19]].forEach(function (p) {
      var x = p[0], y = p[1] + bob;
      R(g, x, y, 10, 10, C.gold);                    // 框
      R(g, x + 1, y + 1, 8, 8, '#9dbfd2');           // 镜片
      R(g, x + 2, y + 2, 3, 4, '#3a2a1c');           // 眼（透过镜片）
      dot(g, x + 2, y + 2, '#ffffff');
      dot(g, x + 1, y + 1, 'rgba(255,255,255,.5)');
    });
    R(g, 38, 23 + bob, 6, 1, C.goldL);
    dot(g, 26, 20 + bob, C.goldL); dot(g, 55, 20 + bob, C.goldL);
    R(g, 28, 17 + bob, 10, 2, C.whiteH);             // 白眉压镜框
    R(g, 44, 17 + bob, 10, 2, C.whiteH);

    dot(g, 40, 28 + bob, '#c98f63');
    var bY = 30 + bob + (talk > 0.3 ? 1 : 0);
    R(g, 28, bY, 25, 8, C.ink);
    R(g, 29, bY, 23, 7, C.white);
    R(g, 31, bY + 1, 6, 6, C.whiteH);
    R(g, 32, bY + 6, 18, 5, C.ink);
    R(g, 33, bY + 6, 16, 4, C.whiteH);
    R(g, 36, bY + 10, 10, 4, C.ink);
    R(g, 37, bY + 10, 8, 3, C.white);
    if (talk > 0.3) R(g, 37, bY + 11, 7, 2, '#8a4a42');
  }

  function aji(g, t, o) {
    o = o || {};
    var bob = Math.round(Math.sin(t / 620) * 1.4);
    var hair = [C.hairD, '#7a4220', '#8a4a26', '#a85f33'];
    var blush = (t % 5200) < 900;              // 动不动脸红一下
    var blink = (t % 2900) < 110;
    shadow(g, 40, 98, 15, 0);

    R(g, 30, 68 + bob, 9, 17, C.ink); R(g, 31, 69 + bob, 7, 15, '#4a3a2a');
    R(g, 42, 68 + bob, 9, 17, C.ink); R(g, 43, 69 + bob, 7, 15, '#5a4632');
    R(g, 31, 84 + bob, 8, 7, C.ink); R(g, 32, 85 + bob, 6, 5, C.skinL);
    R(g, 43, 84 + bob, 8, 7, C.ink); R(g, 44, 85 + bob, 6, 5, C.skinL);
    R(g, 28, 91 + bob, 13, 6, C.ink); R(g, 29, 92 + bob, 11, 3, C.shoeL);
    R(g, 41, 91 + bob, 13, 6, C.ink); R(g, 42, 92 + bob, 11, 3, C.shoeL);

    R(g, 26, 43 + bob, 30, 3, C.ink);
    R(g, 25, 45 + bob, 32, 25, C.ink);
    R(g, 27, 46 + bob, 28, 23, '#2f4d24');
    R(g, 28, 47 + bob, 26, 21, '#3f6730');
    R(g, 28, 47 + bob, 26, 3, '#537f3a');
    R(g, 26, 47 + bob, 2, 22, C.moon);
    R(g, 53, 47 + bob, 2, 22, C.warm);
    R(g, 39, 47 + bob, 3, 21, '#2f4d24');
    R(g, 27, 49 + bob, 26, 4, C.shirt);
    dot(g, 41, 53 + bob, C.goldL); dot(g, 41, 59 + bob, C.goldL);
    R(g, 25, 67 + bob, 32, 5, C.ink);
    R(g, 26, 68 + bob, 30, 3, '#5a3a10');
    for (var c = 0; c < 5; c++) {
      R(g, 28 + c * 6, 67 + bob, 5, 5, '#d09a48');
      R(g, 29 + c * 6, 68 + bob, 3, 3, '#5a3a10');
      dot(g, 30 + c * 6, 69 + bob, '#d09a48');
    }

    R(g, 19, 45 + bob, 8, 24, C.ink); R(g, 20, 46 + bob, 6, 22, '#3f6730');
    R(g, 21, 46 + bob, 2, 21, '#537f3a');
    R(g, 20, 67 + bob, 8, 8, C.ink); R(g, 21, 68 + bob, 6, 6, C.skinL);
    R(g, 54, 45 + bob, 8, 24, C.ink); R(g, 55, 46 + bob, 6, 22, '#2f4d24');
    R(g, 55, 67 + bob, 8, 8, C.ink); R(g, 56, 68 + bob, 6, 6, C.skinL);

    R(g, 24, 8 + bob, 32, 33, C.ink);
    R(g, 26, 10 + bob, 28, 29, C.skin);
    R(g, 27, 11 + bob, 26, 27, C.skinL);
    R(g, 26, 10 + bob, 28, 3, C.skinH);
    R(g, 24, 11 + bob, 2, 27, C.moon);
    R(g, 54, 11 + bob, 2, 27, C.warm);
    R(g, 22, 22 + bob, 4, 7, C.ink); dot(g, 23, 24 + bob, C.skinD);
    R(g, 54, 22 + bob, 4, 7, C.ink); dot(g, 55, 24 + bob, C.skinD);

    R(g, 23, 3 + bob, 34, 12, C.ink);
    R(g, 24, 2 + bob, 32, 11, hair[1]);
    R(g, 26, 2 + bob, 28, 7, hair[2]);
    R(g, 28, 2 + bob, 20, 3, hair[3]);
    R(g, 22, 8 + bob, 4, 10, hair[0]);
    R(g, 55, 8 + bob, 4, 10, hair[0]);
    R(g, 27, 13 + bob, 6, 5, hair[1]); R(g, 36, 14 + bob, 5, 4, hair[2]);
    R(g, 46, 13 + bob, 6, 5, hair[1]);
    R(g, 33, 0 + bob, 6, 4, hair[2]); R(g, 35, -2 + bob, 4, 3, hair[3]);

    R(g, 28, 19 + bob, 8, 2, hair[0]); dot(g, 35, 18 + bob, hair[0]);
    R(g, 45, 19 + bob, 8, 2, hair[0]); dot(g, 44, 18 + bob, hair[0]);

    eyes(g, [[29, 21 + bob], [44, 21 + bob]], { blink: blink, iris: '#3a2a20' });

    R(g, 27, 27 + bob, 6, 3, C.blush);
    R(g, 48, 27 + bob, 6, 3, C.blush);
    if (blush) { R(g, 26, 26 + bob, 8, 4, '#e08a78'); R(g, 47, 26 + bob, 8, 4, '#e08a78'); }
    dot(g, 40, 29 + bob, C.skinD);
    R(g, 36, 32 + bob, 8, 3, '#8a4440');
    R(g, 37, 33 + bob, 6, 1, '#c07064');
  }

  function foe(g, t, st) {
    st = st || {};
    var hurt = st.hurt || 0;
    var bob = Math.round(Math.sin(t / 640) * 1.6);
    var sway = Math.round(Math.sin(t / 520) * 1.2);
    var atk = st.atk || 0, lift = Math.round(atk * 12);
    var P = hurt ? '#c9b491' : C.paper;
    var Pd = hurt ? '#9c8865' : C.paperD;
    var Pl = hurt ? '#e2d3b2' : C.paperL;
    var body = hurt ? '#dcc9a8' : '#e8dcc0';

    shadow(g, 48, 94, 19, atk ? 0.12 : 0);

    R(g, 32, 62 + bob, 12, 28, C.ink);
    R(g, 33, 63 + bob, 10, 26, Pd);
    R(g, 34, 63 + bob, 8, 25, P);
    R(g, 35, 64 + bob, 1, 23, Pl);
    R(g, 34, 70 + bob, 8, 1, '#b8a179'); R(g, 34, 78 + bob, 8, 1, '#b8a179');
    R(g, 51, 62 + bob, 12, 28, C.ink);
    R(g, 52, 63 + bob, 10, 26, Pd);
    R(g, 53, 63 + bob, 8, 25, body);
    R(g, 54, 64 + bob, 1, 23, Pl);
    R(g, 53, 70 + bob, 8, 1, '#b8a179'); R(g, 53, 78 + bob, 8, 1, '#b8a179');
    R(g, 29, 88 + bob, 18, 6, C.ink); R(g, 31, 89 + bob, 14, 3, P);
    R(g, 48, 87 + bob, 18, 7, C.ink); R(g, 50, 88 + bob, 14, 3, body);
    dot(g, 29, 90 + bob, P); dot(g, 65, 90 + bob, P);

    R(g, 26, 34 + bob, 44, 32, C.ink);
    R(g, 27, 35 + bob, 42, 30, Pd);
    R(g, 28, 36 + bob, 40, 28, body);
    R(g, 28, 36 + bob, 40, 3, Pl);
    R(g, 26, 36 + bob, 2, 28, C.moon);
    R(g, 68, 36 + bob, 2, 28, C.warm);
    for (var i = 0; i < 5; i++) {
      R(g, 30, 39 + i * 3 + bob, 15, 1, '#b8a179');
      R(g, 51, 39 + i * 3 + bob, 15, 1, '#b8a179');
    }
    R(g, 45, 41 + bob, 12, 2, C.blood);
    [0, 1, 2, 3, 4, 5, 6].forEach(function (k) {
      R(g, 28 + k * 6, 62 + bob + (k % 2 ? 0 : 2), 4, 3, C.ink);
    });
    R(g, 33, 44 + bob, 1, 6, '#b8a179'); R(g, 57, 46 + bob, 1, 7, '#b8a179');
    R(g, 34, 45 + bob, 2, 1, '#b8a179'); R(g, 56, 47 + bob, 2, 1, '#b8a179');

    var hx = 48 + sway, hy = 53 + bob;
    ell(g, hx, hy, 12, 10, C.ink);
    ell(g, hx, hy, 10.5, 8.5, '#0a0710');
    ell(g, hx, hy, 7.5, 6, '#040309');
    [[-10, -6], [-7, -9], [-2, -10], [3, -10], [8, -8], [10, -3], [11, 2], [8, 7], [3, 9], [-2, 9], [-8, 7], [-11, 2]].forEach(function (p) {
      R(g, hx + p[0], hy + p[1], 2, 2, Pd);
    });
    dot(g, hx - 3, hy - 2, '#20172a'); dot(g, hx + 3, hy + 1, '#20172a');

    R(g, 15, 35 + bob, 13, 17, C.ink);
    R(g, 16, 36 + bob, 11, 15, Pd);
    R(g, 17, 36 + bob, 9, 13, body);
    R(g, 16, 36 + bob, 1, 13, Pl);
    R(g, 13, 50 + bob, 13, 17, C.ink);            // 肘 + 前臂
    R(g, 14, 51 + bob, 11, 15, Pd);
    R(g, 15, 51 + bob, 8, 14, body);
    R(g, 12, 65 + bob, 13, 9, C.ink);             // 手
    R(g, 13, 66 + bob, 11, 7, body);
    R(g, 13, 70 + bob, 2, 3, Pd); R(g, 18, 71 + bob, 2, 3, Pd);
    R(g, 66, 33 + bob - lift, 13, 17, C.ink);
    R(g, 67, 34 + bob - lift, 11, 15, Pd);
    R(g, 68, 34 + bob - lift, 9, 13, body);
    R(g, 68, 34 + bob - lift, 1, 13, Pl);
    R(g, 65, 48 + bob - lift, 13, 17, C.ink);
    R(g, 66, 49 + bob - lift, 11, 15, Pd);
    R(g, 67, 49 + bob - lift, 8, 14, body);
    R(g, 64, 63 + bob - lift, 14, 10, C.ink);
    R(g, 65, 64 + bob - lift, 12, 8, body);
    R(g, 66, 70 + bob - lift, 2, 4, Pd); R(g, 71, 71 + bob - lift, 2, 4, Pd); R(g, 75, 69 + bob - lift, 2, 4, Pd);

    R(g, 31, 5 + bob, 34, 29, C.ink);
    R(g, 32, 6 + bob, 32, 27, Pd);
    R(g, 33, 7 + bob, 30, 25, body);
    R(g, 33, 7 + bob, 30, 2, Pl);
    R(g, 31, 8 + bob, 2, 23, C.moon);
    R(g, 64, 8 + bob, 2, 23, C.warm);
    R(g, 33, 6 + bob, 5, 3, C.ink);
    R(g, 34, 7 + bob, 3, 2, body);
    R(g, 47, 5 + bob, 6, 4, C.ink);
    R(g, 48, 6 + bob, 4, 3, body);
    R(g, 58, 6 + bob, 4, 3, C.ink);
    R(g, 31, 4 + bob, 6, 6, C.ink);
    R(g, 31, 5 + bob, 5, 4, Pl);
    R(g, 32, 8 + bob, 4, 2, Pd);
    var eyeGlow = hurt ? '#ff9a6a' : '#ffe14a';
    [[36, 13], [52, 13]].forEach(function (p) {
      var x = p[0], y = p[1] + bob;
      R(g, x, y, 11, 9, C.ink);
      R(g, x + 1, y + 1, 9, 7, eyeGlow);
      R(g, x + 1, y + 6, 9, 2, '#2a1a10');
      R(g, x + 4, y + 2, 3, 4, '#2a1a10');
      dot(g, x + 2, y + 2, '#fffbe0');
    });
    R(g, 34, 10 + bob, 12, 2, '#7a5a34'); dot(g, 34, 11 + bob, '#7a5a34');
    R(g, 51, 10 + bob, 12, 2, '#7a5a34'); dot(g, 62, 11 + bob, '#7a5a34');
    var mo = Math.sin(t / 300) > 0.9 ? 3 : 0;
    R(g, 39, 25 + bob, 19, 2, '#2a1a10');
    for (var m = 0; m < 5; m++) R(g, 40 + m * 4, 25 + bob + (m % 2 ? 0 : 2), 3, 3 + mo, '#2a1a10');
    if (mo) { R(g, 42, 27 + bob, 12, mo, '#5a2a24'); }
    R(g, 44, 7 + bob, 9, 2, C.blood);
  }

  function momo(g, t, o) {
    o = o || {};
    var bob = Math.round(Math.sin(t / 760) * 0.7);
    var tailA = Math.sin(t / 820);
    var blink = (t % 3600) < 140;
    var ta = Math.round(tailA * 2);

    shadow(g, 21, 45, 11, 0);

    R(g, 30, 37 + bob, 7, 6, C.fur);
    R(g, 33, 32 + bob, 6, 7, C.furL);
    R(g, 34, 27 + bob + ta, 5, 7, C.furH);
    R(g, 33, 22 + bob + ta, 5, 6, '#c98a3a');
    R(g, 33, 19 + bob + ta, 4, 4, '#f0b45c');
    dot(g, 33, 18 + bob + ta, '#fff0c0');
    dot(g, 35, 19 + bob + ta, '#ffe08a');
    R(g, 32, 35 + bob, 2, 5, C.fur);

    R(g, 24, 30 + bob, 9, 12, C.ink);
    R(g, 25, 31 + bob, 7, 10, C.fur);
    R(g, 26, 31 + bob, 5, 8, C.furL);
    R(g, 11, 25 + bob, 15, 18, C.ink);
    R(g, 12, 26 + bob, 13, 16, C.fur);
    R(g, 13, 27 + bob, 11, 13, C.furL);
    R(g, 11, 27 + bob, 2, 15, C.moon);            // 左冷边光（贴着夜色）
    R(g, 24, 27 + bob, 2, 14, C.warm);            // 右暖边光（贴着灯）
    R(g, 13, 27 + bob, 11, 2, C.furH);
    R(g, 13, 36 + bob, 5, 8, C.furL); R(g, 14, 36 + bob, 2, 7, C.furH);
    R(g, 20, 36 + bob, 4, 8, C.fur); R(g, 21, 36 + bob, 1, 7, C.furL);
    R(g, 12, 43 + bob, 7, 3, C.ink); R(g, 19, 43 + bob, 6, 3, C.ink);
    R(g, 25, 41 + bob, 8, 4, C.ink); R(g, 26, 41 + bob, 6, 2, C.furL);
    R(g, 16, 24 + bob, 8, 3, C.gold); R(g, 19, 26 + bob, 3, 3, C.goldH);
    dot(g, 20, 26 + bob, '#fff2b8');

    R(g, 7, 7 + bob, 26, 19, C.ink);
    R(g, 8, 8 + bob, 24, 17, C.fur);
    R(g, 9, 9 + bob, 22, 14, C.furL);
    R(g, 9, 9 + bob, 22, 2, C.furH);
    R(g, 7, 10 + bob, 2, 13, C.moon);
    R(g, 31, 10 + bob, 2, 13, C.warm);
    R(g, 13, 23 + bob, 13, 3, C.furL);            // 下巴
    [[7, 0], [26, 0]].forEach(function (p) {
      R(g, p[0], p[1] + bob, 8, 11, C.ink);
      R(g, p[0] + 1, p[1] + 2 + bob, 6, 7, C.fur);
      R(g, p[0] + 2, p[1] + 4 + bob, 4, 4, '#b86a58');
      R(g, p[0] + 3, p[1] + 5 + bob, 2, 2, '#d98a76');
    });
    if (blink) {
      R(g, 11, 16 + bob, 7, 2, C.eyeD); R(g, 23, 16 + bob, 7, 2, C.eyeD);
    } else {
      [[11, 12], [23, 12]].forEach(function (p) {
        R(g, p[0], p[1] + bob, 8, 8, C.ink);
        R(g, p[0] + 1, p[1] + 1 + bob, 6, 6, C.eye);
        R(g, p[0] + 3, p[1] + 1 + bob, 2, 6, C.ink);
        dot(g, p[0] + 2, p[1] + 1 + bob, '#fffbe0');
        dot(g, p[0] + 5, p[1] + 5 + bob, '#ffb84a');
      });
    }
    R(g, 19, 20 + bob, 3, 2, '#c2705a');
    R(g, 5, 19 + bob, 6, 1, '#4e4458'); R(g, 9, 21 + bob, 5, 1, '#4e4458');
    R(g, 30, 19 + bob, 6, 1, '#4e4458'); R(g, 27, 21 + bob, 5, 1, '#4e4458');
  }

  return { hero: hero, yun: yun, aji: aji, foe: foe, momo: momo, C: C };
})();

module.exports = SPR;

});

__def("lib/stage", function(module, exports, require){
const SPR = require('lib/sprites');

const DW = 160;            // 设计空间宽
const DH = 100;            // 设计空间高
const GROUND = 90;         // 地平线

const POS = {
  hero: { x: 6, y: 0, k: 0.90, w: 80, h: 100 },
  foe: { x: 74, y: 25, k: 0.68, w: 96, h: 96 },
  momo: { x: 6, y: 53, k: 0.72, w: 33, h: 48 }
};

function artRect(art, h, fallbackW) {
  if (!art || !art.width || !art.height) return { w: fallbackW, h: h };
  return { w: h * (art.width / art.height), h: h };
}

function drawArt(g, img, dx, dy, dw, dh) {
  if (!img || !img.width || !img.height) return;
  const prev = g.imageSmoothingEnabled;
  let m = null;
  try { m = g.getTransform ? g.getTransform() : null; } catch (e) { m = null; }
  if (m && dw > 0) {
    const s = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)) || 1;
    g.imageSmoothingEnabled = (dw * s / img.width) < 1;
  }
  g.drawImage(img, dx, dy, dw, dh);
  g.imageSmoothingEnabled = prev;
}

function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
function seg(p, a, b) { return clamp01((p - a) / (b - a)); }
function easeOut(p) { p = clamp01(p); return 1 - Math.pow(1 - p, 2.2); }
function h1(i) {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

const INTRO = {
  lamp: [0, 420],
  ground: [60, 460],
  foe: [200, 780],
  hero: [320, 900]
};
const INTRO_MS = 900;

function drawContactShadow(g, cx, cy, rx, ry, a) {
  if (!(rx > 0) || !(a > 0.01)) return;
  g.save();
  g.translate(cx, cy);
  g.scale(1, ry / rx);
  const grd = g.createRadialGradient(0, 0, 0, 0, 0, rx);
  grd.addColorStop(0, 'rgba(6,4,9,' + a.toFixed(3) + ')');
  grd.addColorStop(0.45, 'rgba(6,4,9,' + (a * 0.62).toFixed(3) + ')');
  grd.addColorStop(0.78, 'rgba(6,4,9,' + (a * 0.20).toFixed(3) + ')');
  grd.addColorStop(1, 'rgba(6,4,9,0)');
  g.beginPath();
  g.arc(0, 0, rx, 0, Math.PI * 2);
  g.fillStyle = grd;
  g.fill();
  g.restore();
}

function drawLightPool(g, cx, cy, rx, ry, a) {
  if (!(a > 0.005)) return;
  g.save();
  g.translate(cx, cy);
  g.scale(1, ry / rx);
  const grd = g.createRadialGradient(0, 0, 0, 0, 0, rx);
  grd.addColorStop(0, 'rgba(255,206,128,' + a.toFixed(3) + ')');
  grd.addColorStop(0.55, 'rgba(255,190,110,' + (a * 0.44).toFixed(3) + ')');
  grd.addColorStop(1, 'rgba(255,180,100,0)');
  g.beginPath();
  g.arc(0, 0, rx, 0, Math.PI * 2);
  g.fillStyle = grd;
  g.fill();
  g.restore();
}

function drawPool(g, cx, cy, rx, ry, rgb, a) {
  if (!(a > 0.004) || !(rx > 0)) return;
  g.save();
  g.translate(cx, cy);
  g.scale(1, ry / rx);
  const grd = g.createRadialGradient(0, 0, 0, 0, 0, rx);
  grd.addColorStop(0, 'rgba(' + rgb + ',' + a.toFixed(3) + ')');
  grd.addColorStop(0.5, 'rgba(' + rgb + ',' + (a * 0.5).toFixed(3) + ')');
  grd.addColorStop(0.82, 'rgba(' + rgb + ',' + (a * 0.16).toFixed(3) + ')');
  grd.addColorStop(1, 'rgba(' + rgb + ',0)');
  g.beginPath();
  g.arc(0, 0, rx, 0, 6.284);
  g.fillStyle = grd;
  g.fill();
  g.restore();
}

function drawShot(g, s, p) {
  const pp = clamp01(p);
  const e = 1 - Math.pow(1 - pp, 2.4);
  const x = s.x0 + (s.x1 - s.x0) * e;
  const y = s.y0 + (s.y1 - s.y0) * e - Math.sin(pp * Math.PI) * 7;
  const ang = Math.atan2(s.y1 - s.y0, s.x1 - s.x0);
  const tail = 9 + 10 * Math.sin(pp * Math.PI);

  const halo = 8 + 4 * Math.sin(pp * Math.PI);
  const hg = g.createRadialGradient(x, y, 0, x, y, halo);
  hg.addColorStop(0, 'rgba(255,246,214,.98)');
  hg.addColorStop(0.3, 'rgba(255,196,88,.55)');
  hg.addColorStop(0.68, 'rgba(240,150,50,.20)');
  hg.addColorStop(1, 'rgba(220,120,40,0)');
  g.fillStyle = hg;
  g.beginPath();
  g.arc(x, y, halo, 0, 6.284);
  g.fill();

  g.save();
  g.translate(x, y);
  g.rotate(ang);
  for (let i = 4; i >= 1; i--) {
    const bx = -i * (tail / 4.2);
    const br = 2.5 * (1 - i * 0.17);
    g.globalAlpha = 0.55;
    g.strokeStyle = '#3a1d0c';
    g.lineWidth = 0.7;
    g.beginPath();
    g.arc(bx, 0, br, 0, 6.284);
    g.stroke();
    g.globalAlpha = 0.92 * (1 - i * 0.15);
    g.fillStyle = s.kind === 'heal'
      ? (i < 3 ? '#cdf0a4' : '#8fc46a')
      : (i < 3 ? '#ffdc7a' : '#e8a63c');
    g.beginPath();
    g.arc(bx, 0, br, 0, 6.284);
    g.fill();
  }
  g.globalAlpha = 1;
  g.fillStyle = '#3a1d0c';
  g.beginPath();
  g.arc(0, 0, 2.1, 0, 6.284);
  g.fill();
  g.fillStyle = '#fffdf6';
  g.beginPath();
  g.arc(0, 0, 1.2, 0, 6.284);
  g.fill();
  g.restore();
}

function drawTornFoe(g, img, w, h, dead, tint) {
  const N = 7;
  const sw = w / N;
  for (let i = 0; i < N; i++) {
    const p = clamp01((dead - i * 0.055) / 0.6);
    if (p >= 1) continue;
    const dy = -p * (10 + h1(i) * 16) + p * p * 40;
    const dx = (h1(i + 31) - 0.5) * 18 * p;
    const rot = (h1(i + 77) - 0.5) * 0.5 * p;
    g.save();
    g.globalAlpha = 1 - p * p;
    g.translate(sw * (i + 0.5) + dx, h * 0.5 + dy);
    g.rotate(rot);
    {
      const prevSm = g.imageSmoothingEnabled;
      let mm = null;
      try { mm = g.getTransform ? g.getTransform() : null; } catch (e) { mm = null; }
      if (mm) {
        const sc = Math.sqrt(Math.abs(mm.a * mm.d - mm.b * mm.c)) || 1;
        g.imageSmoothingEnabled = (sw * sc / (img.width / 7)) < 1;
      }
      g.drawImage(img, i * sw, 0, sw, h, -sw / 2, -h / 2, sw, h);
      g.imageSmoothingEnabled = prevSm;
    }
    if (tint > 0.02) {
      g.globalCompositeOperation = 'source-atop';
      g.globalAlpha = tint * (1 - p * p);
      g.fillStyle = '#c8402c';
      g.fillRect(-sw / 2, -h / 2, sw, h);
      g.globalCompositeOperation = 'source-over';
    }
    g.restore();
  }
  g.globalAlpha = 1;
}

function makeStage(node, cssW, cssH, dpr) {
  const d = Math.max(1, Math.min(3, dpr || 1));
  node.width = Math.round(cssW * d);
  node.height = Math.round(cssH * d);
  const ctx = node.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  const s0 = Math.min(cssW / DW, cssH / DH);
  const s = s0 * (cssW / Math.max(1, cssH) > 1.4 ? 0.62 : 1);
  return {
    node: node,
    ctx: ctx,
    ds: s,
    dpr: d,
    offX: Math.round((cssW - DW * s) / 2 * d),
    offY: Math.round((cssH - DH * s - 4) * d),
    cssW: cssW,
    cssH: cssH
  };
}

const NIGHT_BG = {
  1: '/img/bg-shop-night.jpg',
  2: '/img/bg-street.jpg',
  3: '/img/bg-desk.jpg',
  4: '/img/bg-ledger-room.jpg', 5: '/img/bg-ledger-room.jpg', 6: '/img/bg-ledger-room.jpg',
  7: '/img/bg-bazaar.jpg', 8: '/img/bg-bazaar.jpg', 9: '/img/bg-bazaar.jpg',
  10: '/img/bg-price-lane.jpg', 11: '/img/bg-price-lane.jpg', 12: '/img/bg-price-lane.jpg',
  13: '/img/bg-pawn.jpg', 14: '/img/bg-pawn.jpg', 15: '/img/bg-pawn.jpg',
  16: '/img/bg-alley.jpg', 17: '/img/bg-alley.jpg', 18: '/img/bg-alley.jpg',
  19: '/img/bg-court.jpg', 20: '/img/bg-court.jpg', 21: '/img/bg-court.jpg',
  22: '/img/bg-archive.jpg', 23: '/img/bg-archive.jpg', 24: '/img/bg-archive.jpg',
  25: '/img/bg-planroom-wide.jpg', 26: '/img/bg-warehouse-wide.jpg', 27: '/img/bg-planroom-wide.jpg',
  28: '/img/bg-street.jpg', 29: '/img/bg-street.jpg', 30: '/img/bg-street.jpg',
  31: '/img/bg-warehouse-wide.jpg', 32: '/img/bg-warehouse-wide.jpg', 33: '/img/bg-warehouse-wide.jpg',
  34: '/img/bg-ledger-room.jpg', 35: '/img/bg-ledger-room.jpg', 36: '/img/bg-ledger-room.jpg',
  37: '/img/bg-price-lane.jpg', 38: '/img/bg-price-lane.jpg', 39: '/img/bg-price-lane.jpg',
  40: '/img/bg-planroom-wide.jpg', 41: '/img/bg-planroom-wide.jpg', 42: '/img/bg-planroom-wide.jpg',
  43: '/img/bg-alley.jpg', 44: '/img/bg-alley.jpg', 45: '/img/bg-alley.jpg',
  46: '/img/bg-court.jpg', 47: '/img/bg-court.jpg', 48: '/img/bg-court.jpg',
  49: '/img/bg-archive.jpg', 50: '/img/bg-archive.jpg', 51: '/img/bg-archive.jpg',
  52: '/img/bg-shop-night.jpg', 53: '/img/bg-shop-night.jpg', 54: '/img/bg-shop-night.jpg'
};

const FOE_POS = {
  1: { x: 78, y: 21, k: 0.72 },
  2: { x: 72, y: 4, k: 0.90 },
  3: { x: 76, y: 15, k: 0.78 },
  4: { x: 71, y: 4, k: 0.90 },
  5: { x: 80, y: 23, k: 0.70 },
  6: { x: 75, y: 11, k: 0.82 },
  7: { x: 76, y: 13, k: 0.80 },
  8: { x: 71, y: 4, k: 0.90 },
  9: { x: 71, y: 4, k: 0.90 },
  10: { x: 81, y: 25, k: 0.68 },  /* 红头蛇 宽0.92 */
  11: { x: 81, y: 25, k: 0.68 },  /* 白头蛇 宽0.95 */
  12: { x: 81, y: 25, k: 0.68 },  /* 双头蛇 宽1.00 */
  13: { x: 75, y: 11, k: 0.82 },  /* 泡沫龙1 宽0.82 */
  14: { x: 71, y: 4,  k: 0.90 },  /* 泡沫龙2 宽0.90 */
  15: { x: 75, y: 11, k: 0.82 },  /* 泡沫龙3 宽0.70 */
  16: { x: 68, y: -1, k: 0.96 },
  17: { x: 65, y: -4, k: 1.00 },
  18: { x: 68, y: -1, k: 0.96 },
  19: { x: 83, y: 29, k: 0.64 },
  20: { x: 83, y: 29, k: 0.64 },
  21: { x: 83, y: 29, k: 0.64 },
  22: { x: 75, y: 11, k: 0.82 },
  23: { x: 75, y: 11, k: 0.82 },
  24: { x: 79, y: 19, k: 0.75 },
  25: { x: 76, y: 22, k: 0.82 },
  26: { x: 76, y: 20, k: 0.88 },
  27: { x: 76, y: 18, k: 0.94 },
  28: { x: 72, y: 4, k: 0.90 }, 29: { x: 72, y: 4, k: 0.90 }, 30: { x: 72, y: 4, k: 0.90 },
  31: { x: 75, y: 11, k: 0.82 }, 32: { x: 75, y: 11, k: 0.82 }, 33: { x: 75, y: 11, k: 0.82 },
  34: { x: 76, y: 13, k: 0.80 }, 35: { x: 76, y: 13, k: 0.80 }, 36: { x: 76, y: 13, k: 0.80 },
  37: { x: 81, y: 25, k: 0.68 }, 38: { x: 81, y: 25, k: 0.68 }, 39: { x: 81, y: 25, k: 0.68 },
  40: { x: 75, y: 11, k: 0.82 }, 41: { x: 71, y: 4, k: 0.90 }, 42: { x: 75, y: 11, k: 0.82 },
  43: { x: 68, y: -1, k: 0.96 }, 44: { x: 65, y: -4, k: 1.00 }, 45: { x: 68, y: -1, k: 0.96 },
  46: { x: 83, y: 29, k: 0.64 }, 47: { x: 83, y: 29, k: 0.64 }, 48: { x: 83, y: 29, k: 0.64 },
  49: { x: 75, y: 11, k: 0.82 }, 50: { x: 75, y: 11, k: 0.82 }, 51: { x: 79, y: 19, k: 0.75 },
  52: { x: 78, y: 21, k: 0.72 }, 53: { x: 78, y: 21, k: 0.72 }, 54: { x: 78, y: 21, k: 0.72 }
};

function foePosOf(night) {
  return FOE_POS[night] || FOE_POS[2];
}

function bgOf(night) {
  return NIGHT_BG[night] || NIGHT_BG[1];
}

const NIGHT_BG_WIDE = {
  1: '/img/bg-shop-night-wide.jpg',
  2: '/img/bg-street-rain-night.jpg',
  3: '/img/bg-desk-wide.jpg',
  4: '/img/bg-ledger-room-wide.jpg',
  10: '/img/bg-price-lane-wide.jpg', 12: '/img/bg-price-lane-wide.jpg',
  8: '/img/bg-desk-wide.jpg',
  11: '/img/bg-street-wide.jpg',
  14: '/img/bg-shop-night-wide.jpg',
  17: '/img/bg-ledger-room-wide.jpg',
  20: '/img/bg-desk-wide.jpg',
  23: '/img/bg-ledger-room-wide.jpg',
  25: '/img/bg-planroom-wide.jpg',
  26: '/img/bg-warehouse-wide.jpg',
  27: '/img/bg-planroom-wide.jpg',
  5: '/img/bg-alley-wide.jpg',
  6: '/img/bg-pawn-wide.jpg',
  7: '/img/bg-contract-wide.jpg',
  9: '/img/bg-docroom-wide.jpg',
  13: '/img/bg-pavilion-wide.jpg',
  15: '/img/bg-courtyard-wide.jpg',
  16: '/img/bg-brick-wide.jpg',
  18: '/img/bg-towertop-wide.jpg',
  19: '/img/bg-yamen-wide.jpg',
  21: '/img/bg-roster-wide.jpg',
  22: '/img/bg-archive-wide.jpg',
  24: '/img/bg-dualdesk-wide.jpg'
};

function bgWideOf(night) {
  return NIGHT_BG_WIDE[night] || null;
}

const FOE_ART = {
  1: '/img/foe-maoli.png',             /* 毛利兽 · 旧纸卷成的公牛 */
  2: '/img/foe-coupon.png',             /* 券魇 · 券纸叠成的半身，身上盖红戳（2026-11-18 换掉通用账魇） */
  3: '/img/foe-pricetag.png',           /* 价签魇 · 木价签牌 + 铜钱绳手 */
  4: '/img/foe-emptyshirt.png',         /* 空着的一件长衫 · 领口是一团深不见底的黑 */
  5: '/img/foe-bigmouth.png',           /* 一张合不上的大嘴 · 两本账本当上下颚 */
  6: '/img/foe-pageroll.png',           /* 转个不停的账页环 · 环心一只竖眼 */
  7: '/img/foe-contract.png',           /* 合同页叠成的巨像 · 胸口一方朱印当心脏 */
  8: '/img/foe-easel.png',              /* 永远画不完的图样 · 画板 + 便签 + 红绳 */
  9: '/img/foe-fadingpage.png',         /* 一张正在褪字的纸 · 红章 + 往下滴的墨 */
  10: '/img/foe-snake-red.png',
  11: '/img/foe-snake-white.png',
  12: '/img/foe-snake-two.png',
  13: '/img/foe-bubble1.png',
  14: '/img/foe-bubble2.png',
  15: '/img/foe-bubble3.png',
  16: '/img/foe-tower1.png',
  17: '/img/foe-tower2.png',
  18: '/img/foe-tower3.png',
  19: '/img/foe-judge1.png',
  20: '/img/foe-judge2.png',
  21: '/img/foe-judge3.png',
  22: '/img/foe-huiting1.png',
  23: '/img/foe-huiting2.png',
  24: '/img/foe-huiting3.png',
  25: '/img/foe-deed.png',
  26: '/img/foe-deed.png',
  27: '/img/foe-deed-form2.png',
  28: '/img/foe-coupon.png', 29: '/img/foe-coupon.png', 30: '/img/foe-coupon.png',
  31: '/img/foe-pageroll.png', 32: '/img/foe-pageroll.png', 33: '/img/foe-pageroll.png',
  34: '/img/foe-contract.png', 35: '/img/foe-contract.png', 36: '/img/foe-contract.png',
  37: '/img/foe-snake-red.png', 38: '/img/foe-snake-white.png', 39: '/img/foe-snake-two.png',
  40: '/img/foe-bubble1.png', 41: '/img/foe-bubble2.png', 42: '/img/foe-bubble3.png',
  43: '/img/foe-tower1.png', 44: '/img/foe-tower2.png', 45: '/img/foe-tower3.png',
  46: '/img/foe-judge1.png', 47: '/img/foe-judge2.png', 48: '/img/foe-judge3.png',
  49: '/img/foe-huiting1.png', 50: '/img/foe-huiting2.png', 51: '/img/foe-huiting3.png',
  52: '/img/foe-maoli.png', 53: '/img/foe-maoli.png', 54: '/img/foe-maoli.png'
};

const FOE_ART_MINION = {
  25: '/img/foe-deed.png',
  26: '/img/foe-deed.png',
  27: '/img/foe-deed.png'
};

const FOE_ART_HIT = {
  1: '/img/foe-maoli-hit.png',          /* 毛利兽 · 挨了一记 */
  2: '/img/foe-coupon-hit.png',
  3: '/img/foe-pricetag-hit.png',
  4: '/img/foe-emptyshirt-hit.png',     /* 空长衫 · 身体后塌 */
  5: '/img/foe-bigmouth-hit.png',       /* 大嘴 · 上下颚错开 */
  6: '/img/foe-pageroll-hit.png',       /* 账页环 · 纸环打裂 */
  7: '/img/foe-contract-hit.png',       /* 合同巨像 · 上半身后折 */
  8: '/img/foe-easel-hit.png',          /* 画板 · 歪倒便签飞散 */
  9: '/img/foe-fadingpage-hit.png',     /* 褪字纸 · 纸身折墨点炸 */
  10: '/img/foe-snake-red-hit.png',
  11: '/img/foe-snake-white-hit.png',
  12: '/img/foe-snake-two-hit.png',
  13: '/img/foe-bubble1-hit.png',
  14: '/img/foe-bubble2-hit.png',
  15: '/img/foe-bubble3-hit.png',
  16: '/img/foe-tower1-hit.png',
  17: '/img/foe-tower2-hit.png',
  18: '/img/foe-tower3-hit.png',
  19: '/img/foe-judge1-hit.png',
  20: '/img/foe-judge2-hit.png',
  21: '/img/foe-judge3-hit.png',
  22: '/img/foe-huiting1-hit.png',
  23: '/img/foe-huiting2-hit.png'
};

const FOE_ART_WIND = {
  1: '/img/foe-maoli-wind.png',
  4: '/img/foe-emptyshirt-wind.png',
  5: '/img/foe-bigmouth-wind.png',
  6: '/img/foe-pageroll-wind.png',
  7: '/img/foe-contract-wind.png',
  8: '/img/foe-easel-wind.png',
  10: '/img/foe-snake-red-wind.png',
  2: '/img/foe-coupon-wind.png',
  3: '/img/foe-pricetag-wind.png',
  11: '/img/foe-snake-white-wind.png',
  12: '/img/foe-snake-two-wind.png',
  13: '/img/foe-bubble1-wind.png',
  14: '/img/foe-bubble2-wind.png',
  15: '/img/foe-bubble3-wind.png',
  16: '/img/foe-tower1-wind.png',
  17: '/img/foe-tower2-wind.png',
  18: '/img/foe-tower3-wind.png',
  19: '/img/foe-judge1-wind.png',
  20: '/img/foe-judge2-wind.png',
  21: '/img/foe-judge3-wind.png',
  22: '/img/foe-huiting1-wind.png',
  23: '/img/foe-huiting2-wind.png'
};

const FX_ART = {
  spark: '/img/fx-broke-spark.png',
  hit: '/img/fx-hit.png',
  charge: '/img/fx-charge.png',
  guard: '/img/fx-guard.png',
  paper: '/img/fx-paperdie.png'
};

function loadOne(src, cb) {
  try {
    const img = wx.createImage();
    img.onload = function () { cb(img); };
    img.onerror = function () { cb(null); };
    img.src = src;
  } catch (e) {
    cb(null);
  }
}

function loadFoeImage(night, cb) {
  loadOne(FOE_ART[night] || FOE_ART[2], function (main) {
    const hitSrc = FOE_ART_HIT[night];
    const windSrc = FOE_ART_WIND[night];
    let left = (hitSrc ? 1 : 0) + (windSrc ? 1 : 0);
    if (!left) { cb(main, null, null); return; }
    let hit = null, wind = null;
    const done = function () { if (--left <= 0) cb(main, hit, wind); };
    if (hitSrc) loadOne(hitSrc, function (im) { hit = im; done(); });
    if (windSrc) loadOne(windSrc, function (im) { wind = im; done(); });
  });
}

function loadMinionImage(night, cb) {
  const src = FOE_ART_MINION[night];
  if (!src) { cb(null, null, null); return; }
  loadOne(src, function (main) { cb(main, null, null); });
}

function loadFxImages(cb) {
  const keys = Object.keys(FX_ART);
  const out = {};
  let left = keys.length;
  const done = function () { if (--left <= 0 && cb) cb(out); };
  keys.forEach(function (k) {
    loadOne(FX_ART[k], function (im) { out[k] = im; done(); });
  });
}

const ART_FILES = [
  ['hero', '/pkgGame/img/spr-hero.png'],
  ['heroPlay', '/pkgGame/img/spr-hero-play.png'],
  ['momo', '/img/spr-momo-idle.png'],
  ['momoAlert', '/img/spr-momo-alert.png']
];

const ART = {};
function loadArtImages(cb) {
  const list = ART_FILES;
  let left = list.length;
  const done = function () { if (--left <= 0 && cb) cb(ART); };
  list.forEach(function (it) {
    try {
      const img = wx.createImage();
      img.onload = function () { ART[it[0]] = img; done(); };
      img.onerror = function () { done(); };
      img.src = it[1];
    } catch (e) { done(); }
  });
}

function heroPoint(which) {
  const hr = artRect(ART.hero, POS.hero.h, POS.hero.w);
  const w = hr.w * POS.hero.k;
  const h = hr.h * POS.hero.k;
  const cx = POS.hero.x + w / 2;
  return {
    x: cx,
    y: POS.hero.y + h * 0.44,
    w: w, h: h,
    footX: cx,
    footY: POS.hero.y + h
  };
}

function foePoint(night, foeImg) {
  const fp = foePosOf(night);
  const fr = artRect(foeImg, POS.foe.h, fp.w);
  const w = fr.w * fp.k;
  const h = fr.h * fp.k;
  const cx = fp.x + w / 2;
  return {
    x: cx,
    y: fp.y + h * 0.42,
    w: w, h: h,
    footX: cx,
    footY: fp.y + h
  };
}

function drawMood(g, night, t, EW, EX, PW, PH) {
  const WW = EW || DW, XX = (EX == null ? 0 : EX);
  const FULL = [XX - 6, -34, WW + 12, DH + 70];
  if (night === 1) {
    g.fillStyle = 'rgba(206,146,58,0.14)';      /* 闷：暖黄往上顶一档 */
  } else if (night === 2) {
    g.fillStyle = 'rgba(58,86,124,0.12)';       /* 凉：整张压蓝，黄昏被浇灭 */
  } else {
    g.fillStyle = 'rgba(96,40,30,0.11)';        /* 沉：整张往赭红里沉 */
  }
  if (PW && PH) {
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillRect(0, 0, PW, PH);
    g.restore();
  } else {
    g.fillRect(FULL[0], FULL[1], FULL[2], FULL[3]);
  }
  if (night === 1) {
    const hz = g.createLinearGradient(0, GROUND - 34, 0, DH);
    hz.addColorStop(0, 'rgba(190,140,70,0)');
    hz.addColorStop(1, 'rgba(190,140,70,0.20)');
    g.fillStyle = hz;
    g.fillRect(XX, GROUND - 34, WW, DH - GROUND + 34);

    for (let i = 0; i < 16; i++) {
      const px = (h1(i) * DW + t * 0.0016 * (1 + h1(i + 9))) % DW;
      const py = GROUND - 30 + h1(i + 21) * 34 + Math.sin(t / 2600 + i) * 1.6;
      const a = 0.10 + 0.09 * Math.sin(t / 900 + i * 1.7);
      g.fillStyle = 'rgba(255,224,170,' + Math.max(0, a).toFixed(3) + ')';
      g.fillRect(px, py, 0.9, 0.9);
    }
  } else if (night === 2) {
    g.strokeStyle = 'rgba(196,216,238,0.30)';
    g.lineWidth = 0.6;
    for (let i = 0; i < 28; i++) {
      const sp = 26 + h1(i + 5) * 34;            /* 每滴速度差拉大，才有纵深 */
      const x0 = h1(i) * (DW + 40) - 20;
      const y0 = ((h1(i + 13) * DH + t * 0.0012 * sp) % (DH + 30)) - 15;
      const len = 5.5 + h1(i + 31) * 7.5;
      g.globalAlpha = 0.35 + h1(i + 47) * 0.65;
      g.beginPath();
      g.moveTo(x0, y0);
      g.lineTo(x0 - len * 0.28, y0 + len);
      g.stroke();
    }
    g.globalAlpha = 1;
    const wet = g.createLinearGradient(0, GROUND - 8, 0, DH);
    wet.addColorStop(0, 'rgba(150,180,210,0)');
    wet.addColorStop(0.45, 'rgba(150,180,210,0.20)');
    wet.addColorStop(1, 'rgba(150,180,210,0)');
    g.fillStyle = wet;
    g.fillRect(0, GROUND - 8, DW, DH - GROUND + 8);
  } else {
    const rg = g.createRadialGradient(DW * 0.5, DH * 0.5, DH * 0.30, DW * 0.5, DH * 0.5, DW * 0.80);
    rg.addColorStop(0, 'rgba(120,36,26,0)');
    rg.addColorStop(1, 'rgba(120,36,26,0.26)');
    g.fillStyle = rg;
    g.fillRect(FULL[0], FULL[1], FULL[2], FULL[3]);

    for (let i = 0; i < 9; i++) {
      const sp = 5 + h1(i + 3) * 6;
      const y0 = ((t * 0.001 * sp + h1(i) * DH) % DH);
      const x0 = DW * (0.18 + 0.64 * h1(i + 7)) + Math.sin(t / 1400 + i) * 3;
      const fade = 1 - Math.abs(y0 / DH - 0.45) * 1.7;
      if (fade <= 0.02) continue;
      const pr = 0.75 + 0.25 * Math.sin(t / 260 + i);
      g.fillStyle = 'rgba(255,170,80,' + (0.16 * fade).toFixed(3) + ')';
      g.beginPath(); g.arc(x0, y0, 2.4 * pr, 0, 6.284); g.fill();
      g.fillStyle = 'rgba(255,222,150,' + (0.80 * fade).toFixed(3) + ')';
      g.beginPath(); g.arc(x0, y0, 0.72 * pr, 0, 6.284); g.fill();
    }
  }
}

function drawStage(st, o) {
  const g = st.ctx;
  const ds = st.ds;
  const dpr = st.dpr || 1;
  const k = ds * dpr;
  const age = o.age == null ? 99999 : o.age;
  const t = o.t || 0;
  const night = o.night || 1;
  const fp = foePosOf(night);
  const EW = Math.max(DW, st.node.width / Math.max(0.0001, ds * dpr));
  const EX = (DW - EW) / 2;
  const WIDE = st.node.width / Math.max(1, st.node.height) > 1.4;

  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, st.node.width, st.node.height);

  if (o.bgImg) {
    const W = st.node.width, H = st.node.height;
    const wideNow = st.cssW / Math.max(1, st.cssH) > 1.4;
    if (wideNow) {
      const iw = o.bgImg.width || o.bgImg.naturalWidth || 1;
      const ih = o.bgImg.height || o.bgImg.naturalHeight || 1;
      const sc = Math.max(W / iw, H / ih);
      const dw = iw * sc, dh = ih * sc;
      g.drawImage(o.bgImg, (W - dw) / 2, (H - dh) / 2, dw, dh);
    }
  }


  const sh = o.shake || 0;
  const shx = sh ? Math.round((Math.random() - 0.5) * sh * 2 * dpr) : 0;
  const shy = sh ? Math.round((Math.random() - 0.5) * sh * 2 * dpr) : 0;

  g.setTransform(k, 0, 0, k, st.offX + shx, st.offY + shy);
  g.imageSmoothingEnabled = true;

  const lampOn = easeOut(seg(age, INTRO.lamp[0], INTRO.lamp[1]));
  const groundIn = easeOut(seg(age, INTRO.ground[0], INTRO.ground[1]));
  const foeIn = easeOut(seg(age, INTRO.foe[0], INTRO.foe[1]));
  const heroIn = easeOut(seg(age, INTRO.hero[0], INTRO.hero[1]));

  g.fillStyle = 'rgba(8,6,14,.5)';
  g.fillRect(0, GROUND + 1, DW, (DH - GROUND - 1) * groundIn);

  const lampPulse = 0.5 + 0.5 * Math.sin(t / 1100);
  const lampHit = clamp01(o.lamp || 0);
  drawLightPool(g,
    DW * 0.60, GROUND + 4,
    DW * 0.42, 15,
    (0.065 + 0.022 * lampPulse + 0.11 * lampHit) * lampOn);

  const dustA = lampOn * (0.85 + 0.15 * lampPulse);
  for (let i = 0; i < 11; i++) {
    const px = (i * 37 + t * 0.006) % DW;
    const py = GROUND - 6 - ((i * 23 + t * 0.004) % 64);
    g.globalAlpha = dustA * (i % 3 ? 0.20 : 0.24);
    g.fillStyle = i % 3 ? '#f7d977' : '#7fa0c4';
    g.fillRect(Math.round(px), Math.round(py), 1, 1);
  }
  g.globalAlpha = 1;

  const hero = o.hero || {};
  const atk = clamp01(hero.atk || 0);
  const poseImg = (atk > 0.25 && ART.heroPlay) ? ART.heroPlay : ART.hero;
  const hr = artRect(poseImg, POS.hero.h, POS.hero.w);
  const punch = atk * 4;
  const hx = POS.hero.x + punch;
  const hFootY = POS.hero.y + hr.h * POS.hero.k + (1 - heroIn) * 14;
  drawContactShadow(g, hx + hr.w * POS.hero.k / 2,
    hFootY - 2,
    hr.w * POS.hero.k * 0.52, 4.2,
    0.42 * heroIn);
  g.save();
  g.globalAlpha = heroIn;
  g.translate(hx + hr.w * POS.hero.k / 2, hFootY);
  g.scale(POS.hero.k, POS.hero.k);
  g.rotate(-atk * 0.09);
  const hBr = Math.sin(t / 900) * 0.010;
  g.scale(1 + hBr, 1 - hBr);
  g.translate(-hr.w / 2, -hr.h);
  if (poseImg) {
    drawArt(g, poseImg, 0, 0, hr.w, hr.h);
    if (hero.hurt > 0.02) {
      g.globalCompositeOperation = 'source-atop';
      g.globalAlpha = heroIn * (0.22 + 0.22 * hero.hurt);
      g.fillStyle = '#c8402c';
      g.fillRect(0, 0, hr.w, hr.h);
      g.globalAlpha = heroIn;
      g.globalCompositeOperation = 'source-over';
    }
  } else {
    SPR.hero(g, t, { atk: atk, hurt: hero.hurt || 0 });
  }
  g.restore();

  const guard = clamp01(hero.guard || 0);

  if (guard > 0.02) {
    const gx = hx + hr.w * POS.hero.k / 2;
    const gy = hFootY - hr.h * POS.hero.k * 0.5;
    const grx = hr.w * POS.hero.k * 0.60;
    const gry = hr.h * POS.hero.k * 0.46;
    g.save();
    g.translate(gx, gy);
    g.scale(1, gry / grx);
    const gg = g.createRadialGradient(0, 0, grx * 0.35, 0, 0, grx);
    gg.addColorStop(0, 'rgba(168,200,232,0)');
    gg.addColorStop(0.82, 'rgba(168,200,232,' + (0.09 * guard).toFixed(3) + ')');
    gg.addColorStop(1, 'rgba(200,224,248,' + (0.18 * guard).toFixed(3) + ')');
    g.fillStyle = gg;
    g.beginPath();
    g.arc(0, 0, grx, 0, 6.284);
    g.fill();
    g.restore();
  }

  if (guard > 0.02 && o.fx && o.fx.guard) {
    const gr = o.fx.guard;
    const gw = hr.w * POS.hero.k * 1.02;
    const gh = gw * (gr.height / gr.width);
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = Math.min(1, guard) * 0.85;
    g.drawImage(gr, hx + hr.w * POS.hero.k / 2 - gw / 2,
      hFootY - hr.h * POS.hero.k * 0.42 - gh / 2, gw, gh);
    g.restore();
  }

  const foe = o.foe || {};
  const ratio = foe.ratio == null ? 1 : foe.ratio;
  const fr = artRect(o.foeImg, POS.foe.h, fp.w);
  const dead = clamp01(foe.dead || 0);
  const kb = clamp01(foe.kb || 0);
  const lunge = clamp01(foe.lunge || 0);
  const fs = 1 + lunge * 0.07;          /* 扑过来时略微放大，冲脸 */
  const fx = fp.x + (1 - foeIn) * 26 + kb * 5 - lunge * 9;
  const fFootY = fp.y + fr.h * fp.k + (1 - foeIn) * -12;
  const fW = fr.w * fp.k * fs;
  const fH = fr.h * fp.k * fs;

  drawContactShadow(g, fx + fW / 2, fFootY - 2,
    fW * 0.46, 3.6,
    (0.40 * foeIn) * Math.max(0, 1 - dead * 1.2));

  const danger = clamp01(o.danger || 0);
  if (danger > 0.02 && dead < 0.1) {
    const dp = 0.5 + 0.5 * Math.sin(t / 420);
    drawPool(g, fx + fW / 2, fFootY - 1, fW * 0.66, 11,
      '214,132,74', (0.20 + 0.11 * dp) * danger);
  }

  g.save();
  g.globalAlpha = foeIn;
  g.translate(fx + fW / 2, fFootY);
  g.scale(fs, fs);
  const fBr = Math.sin(t / 620) * 0.024 * (1 - dead);
  g.scale(1 + fBr, 1 - fBr);
  g.rotate(kb * 0.05 - lunge * 0.04);
  g.translate(-fW / 2, -fH);

  if (o.foeImg && dead > 0.02) {
    drawTornFoe(g, o.foeImg, fW, fH, dead, ratio < 0.45 ? 0.14 : 0);
  } else if (o.foeImg) {
    const hitImg = (o.foeHit > 0.35 && o.foeImgHit) ? o.foeImgHit : null;
    const windImg = (o.foeWind > 0.35 || lunge > 0.35) && o.foeImgWind ? o.foeImgWind : null;
    drawArt(g, hitImg || windImg || o.foeImg, 0, 0, fW, fH);
    if (ratio < 0.45) {
      g.globalCompositeOperation = 'source-atop';
      g.globalAlpha = foeIn * 0.14;
      g.fillStyle = '#c8402c';
      g.fillRect(0, 0, fW, fH);
      g.globalAlpha = foeIn;
      g.globalCompositeOperation = 'source-over';
    }
  } else {
    SPR.foe(g, t, { hurt: ratio < 0.45 ? 1 : 0, atk: lunge });
  }

  const spk = clamp01(o.spark || 0);
  if (spk > 0.02 && o.sparkImg) {
    const k = 0.55 + 0.75 * (1 - spk);       /* 越大越收：一开始小、炸开最大 */
    const sw = fW * 0.95 * k;
    const sh = sw * (o.sparkImg.height / o.sparkImg.width);
    g.save();
    g.globalAlpha = Math.min(1, spk * 1.35) * 0.95;
    g.globalCompositeOperation = 'lighter';
    g.drawImage(o.sparkImg, fW / 2 - sw / 2, fH * 0.46 - sh / 2, sw, sh);
    g.restore();
  }

  g.globalAlpha = 1;
  if (foe.flash > 0.02) {
    g.globalCompositeOperation = 'source-atop';
    g.globalAlpha = Math.min(0.78, foe.flash) * foeIn;
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, fW, fH);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
  }

  if (danger > 0.02 && dead < 0.1) {
    const dv = (0.08 + 0.12 * (0.5 + 0.5 * Math.sin(t / 420))) * danger;
    g.globalCompositeOperation = 'source-atop';
    g.globalAlpha = dv;
    g.fillStyle = '#b8643a';
    g.fillRect(0, 0, fW, fH);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
  }

  const crack = clamp01(o.crack || 0);
  if (crack > 0.02 && dead < 0.15) {
    g.globalAlpha = crack;
    g.strokeStyle = '#ffd873';
    g.lineWidth = 0.9;
    for (let i = 0; i < 3; i++) {
      const x0 = fW * (0.3 + 0.18 * i);
      const y0 = fH * (0.26 + 0.1 * h1(i));
      g.beginPath();
      g.moveTo(x0, y0);
      g.lineTo(x0 - 4 + 8 * h1(i + 3), y0 + fH * 0.18);
      g.lineTo(x0 + 6 * (h1(i + 9) - 0.5), y0 + fH * 0.36);
      g.stroke();
    }
    g.globalAlpha = 1;
  }

  if (o.fx) {
    const fh = clamp01(foe.flash || 0);
    if (fh > 0.02 && o.fx.hit) {
      const hw = fW * 1.02;
      const hh = hw * (o.fx.hit.height / o.fx.hit.width);
      g.save();
      g.globalCompositeOperation = 'lighter';
      g.globalAlpha = Math.min(1, fh * 1.25) * 0.78;
      g.drawImage(o.fx.hit, fW / 2 - hw / 2, fH * 0.50 - hh / 2, hw, hh);
      g.restore();
    }

    const wv = clamp01(o.foeWind || 0);
    if (wv > 0.05 && o.fx.charge) {
      const cw = fW * (1.14 + 0.10 * wv);
      const ch2 = cw * (o.fx.charge.height / o.fx.charge.width);
      g.save();
      g.globalCompositeOperation = 'lighter';
      g.globalAlpha = Math.min(1, wv) * (0.55 + 0.30 * Math.sin(t / 260));
      g.drawImage(o.fx.charge, fW / 2 - cw / 2, fH - ch2 * 0.809, cw, ch2);
      g.restore();
    }

    if (dead > 0.02 && o.fx.paper) {
      const pw = fW * (0.85 + 1.1 * dead);
      const ph = pw * (o.fx.paper.height / o.fx.paper.width);
      g.save();
      g.globalCompositeOperation = 'lighter';
      g.globalAlpha = Math.max(0, 1 - dead * 1.15) * 0.85;
      g.drawImage(o.fx.paper, fW / 2 - pw / 2, fH * 0.5 - ph / 2, pw, ph);
      g.restore();
    }
  }
  g.restore();

  if (danger > 0.02 && dead < 0.1) {
    const dm = 0.70 + 0.30 * (0.5 + 0.5 * Math.sin(t / 420));
    for (let i = 0; i < 4; i++) {
      const ph = ((t / 1800) + i * 0.25) % 1;
      const px = fx + fW * (0.12 + 0.76 * h1(i));
      const py = fFootY - ph * (fH * 0.78);
      const r = 1.5 + ph * 2.6;
      const ga = (1 - ph) * 0.36 * danger * dm;
      g.globalAlpha = ga;
      g.fillStyle = i % 2 ? '#d9a06a' : '#c0705a';
      g.save();
      g.translate(px, py);
      g.scale(0.62, 1.7);
      g.beginPath();
      g.arc(0, 0, r, 0, 6.284);
      g.restore();
      g.fill();
    }
    g.globalAlpha = 1;
  }

  const catDanger = clamp01(o.danger || 0);
  const momoImg = (catDanger > 0.02 && ART.momoAlert) ? ART.momoAlert : ART.momo;
  const mr = artRect(momoImg, POS.momo.h, POS.momo.w);
  if (ART.momo) {
    const mcx = POS.momo.x + mr.w * POS.momo.k * 0.5;
    const my = POS.momo.y + mr.h * POS.momo.k * 0.78;
    const rr = mr.w * POS.momo.k * 1.02;
    const mg = g.createRadialGradient(mcx, my, 0, mcx, my, rr);
    mg.addColorStop(0, 'rgba(255,206,136,0.32)');
    mg.addColorStop(0.45, 'rgba(236,176,96,0.14)');
    mg.addColorStop(1, 'rgba(236,176,96,0)');
    g.save();
    g.globalAlpha = heroIn;
    g.fillStyle = mg;
    g.fillRect(mcx - rr, my - rr, rr * 2, rr * 2);
    g.restore();
  }
  g.save();
  g.globalAlpha = heroIn;
  g.translate(POS.momo.x, POS.momo.y + Math.sin(t / 780) * 0.7);
  g.scale(POS.momo.k, POS.momo.k);
  if (momoImg) drawArt(g, momoImg, 0, 0, mr.w, mr.h);
  else SPR.momo(g, t, {});
  g.restore();

  const ps = o.particles || [];
  for (let i = 0; i < ps.length; i++) {
    const p = ps[i];
    const a = Math.max(0, p.life / p.max);
    g.globalAlpha = a > 0.75 ? 1 : a;
    g.fillStyle = p.c;
    g.fillRect(Math.round(p.x), Math.round(p.y), p.w, p.h);
  }
  g.globalAlpha = 1;

  const shots = o.shots || [];
  for (let i = 0; i < shots.length; i++) {
    drawShot(g, shots[i], shots[i].t / shots[i].max);
  }

  const fog = g.createLinearGradient(0, GROUND - 26, 0, DH);
  fog.addColorStop(0, 'rgba(12,8,5,0)');
  fog.addColorStop(1, 'rgba(12,8,5,0.36)');
  g.fillStyle = fog;
  g.fillRect(EX, GROUND - 26, EW, DH - GROUND + 26);
  if (WIDE) {
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    const VW2 = st.node.width, VH2 = st.node.height;
    const fy0 = st.offY + (GROUND - 26) * k;
    const fg2 = g.createLinearGradient(0, fy0, 0, VH2);
    fg2.addColorStop(0, 'rgba(12,8,5,0)');
    fg2.addColorStop(1, 'rgba(12,8,5,0.36)');
    g.fillStyle = fg2;
    g.fillRect(0, fy0, VW2, Math.max(0, VH2 - fy0));
    g.restore();
  }

  if (WIDE) {
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    const VW = st.node.width, VH = st.node.height;
    const vgw = g.createRadialGradient(
      VW * 0.5, VH * 0.50, Math.min(VW, VH) * 0.38,
      VW * 0.5, VH * 0.50, Math.max(VW, VH) * 0.82);
    vgw.addColorStop(0, 'rgba(8,5,3,0)');
    vgw.addColorStop(0.72, 'rgba(8,5,3,0.12)');
    vgw.addColorStop(1, 'rgba(8,5,3,0.44)');
    g.fillStyle = vgw;
    g.fillRect(0, 0, VW, VH);
    g.restore();
  } else {
    const vgR = Math.max(EW * 0.62, DH * 0.92);
    const vg = g.createRadialGradient(DW * 0.5, DH * 0.48, DH * 0.22, DW * 0.5, DH * 0.48, vgR);
    vg.addColorStop(0, 'rgba(8,5,3,0)');
    vg.addColorStop(0.72, 'rgba(8,5,3,0.12)');
    vg.addColorStop(1, 'rgba(8,5,3,0.44)');
    g.fillStyle = vg;
    g.fillRect(EX - 6, -34, EW + 12, DH + 70);
  }

  drawMood(g, night, t, EW, EX, WIDE ? st.node.width : 0, WIDE ? st.node.height : 0);

  const pulse = clamp01(o.pulse || 0);
  if (pulse > 0.02) {
    g.globalAlpha = pulse * 0.16;
    g.fillStyle = '#f2c94c';
    g.fillRect(0, 0, DW, DH);
    g.globalAlpha = 1;
  }


  g.setTransform(1, 0, 0, 1, 0, 0);
}

module.exports = {
  makeStage: makeStage,
  ART_FILES: ART_FILES,
  bgOf: bgOf,
  bgWideOf: bgWideOf,
  foePosOf: foePosOf,
  heroPoint: heroPoint,
  foePoint: foePoint,
  NIGHT_BG: NIGHT_BG,
  INTRO_MS: INTRO_MS,
  drawStage: drawStage,
  drawMood: drawMood,
  loadFoeImage: loadFoeImage,
  loadMinionImage: loadMinionImage,
  loadFxImages: loadFxImages,
  loadScene: loadOne,
  FOE_ART: FOE_ART,
  FOE_ART_MINION: FOE_ART_MINION,
  FOE_ART_HIT: FOE_ART_HIT,
  FOE_ART_WIND: FOE_ART_WIND,
  FX_ART: FX_ART,
  loadArtImages: loadArtImages,
  POS: POS, DW: DW, DH: DH, GROUND: GROUND
};

});

__def("lib/store", function(module, exports, require){

const SLOT_N = 3;
const META_KEY = 'lt-slot-meta';

const SCOPED = [
  'lt-save-v1',    /* 主进度 */
  'lt-ach-v1',     /* 成就 */
  'lt-credit-v2',  /* 赊货簿 */
  'lt-home-v1',    /* 白天的行动次数 */
  'lt-learn-v1',   /* 知识卡（软） */
  'lt-hard-v1',    /* 知识卡（硬，收章清） */
  'lt-momo-v1',    /* 墨墨 */
  'lt-purse-v1'    /* 柜子里的工钱 */
];

let cur = 1;
let ready = false;

function isScoped(k) { return SCOPED.indexOf(k) >= 0; }

function keyOf(k, slot) {
  if (!isScoped(k)) return k;
  return k + ':s' + (slot || cur);
}

function rawGet(k) {
  try { return wx.getStorageSync(k); } catch (e) { return ''; }
}
function rawSet(k, v) {
  try { wx.setStorageSync(k, v); } catch (e) {}
}
function rawDel(k) {
  try { wx.removeStorageSync(k); } catch (e) {}
}

function meta() {
  const m = rawGet(META_KEY);
  return (m && typeof m === 'object') ? m : {};
}
function writeMeta(patch) {
  const m = Object.assign({}, meta(), patch || {});
  rawSet(META_KEY, m);
  return m;
}

function clampSlot(n) {
  const v = Math.round(Number(n) || 1);
  return v < 1 ? 1 : (v > SLOT_N ? SLOT_N : v);
}

function slot() { return cur; }

function setSlot(n) {
  cur = clampSlot(n);
  writeMeta({ active: cur });
  return cur;
}

function slotInfo(n) {
  const s = clampSlot(n);
  const f = rawGet(keyOf('lt-save-v1', s));
  const save = (f && typeof f === 'object') ? f : null;
  const purse = rawGet(keyOf('lt-purse-v1', s));
  return {
    n: s,
    empty: !save || !save.introDone && !(Number(save.night) > 1),
    night: save ? Math.max(1, Math.round(Number(save.night) || 1)) : 1,
    cycle: save ? Math.max(1, Math.round(Number(save.cycle) || 1)) : 1,
    introDone: !!(save && save.introDone),
    endlessBest: save ? Math.max(0, Math.round(Number(save.endlessBest) || 0)) : 0,
    purse: Math.max(0, Math.round(Number(purse) || 0)),
    savedAt: save ? Math.max(0, Number(save.savedAt) || 0) : 0
  };
}

function allSlots() {
  const out = [];
  for (let i = 1; i <= SLOT_N; i++) out.push(slotInfo(i));
  return out;
}

function clearSlot(n) {
  const s = clampSlot(n);
  for (const k of SCOPED) rawDel(keyOf(k, s));
  return true;
}

function copySlot(from, to) {
  const a = clampSlot(from), b = clampSlot(to);
  for (const k of SCOPED) {
    const v = rawGet(keyOf(k, a));
    if (v === '' || v === null || v === undefined) rawDel(keyOf(k, b));
    else rawSet(keyOf(k, b), v);
  }
  return true;
}

function migrateLegacy() {
  const m = meta();
  const hasLegacy = rawGet('lt-save-v1') !== '' && rawGet('lt-save-v1') !== null;
  const slot1 = rawGet(keyOf('lt-save-v1', 1));
  if (!hasLegacy) return { moved: false, reason: 'no-legacy' };
  if (slot1 !== '' && slot1 !== null) {
    if (!m.migratedAt) writeMeta({ migratedAt: Date.now(), migratedFrom: 'legacy', kept: false });
    return { moved: false, reason: 'slot1-occupied' };
  }
  for (const k of SCOPED) {
    const v = rawGet(k);
    if (v === '' || v === null || v === undefined) continue;
    rawSet(keyOf(k, 1), v);
  }
  writeMeta({ migratedAt: Date.now(), migratedFrom: 'legacy', kept: true });
  return { moved: true, reason: 'legacy-to-slot1' };
}

function boot() {
  const m = meta();
  cur = clampSlot(m.active);
  const mv = migrateLegacy();
  ready = true;
  return { slot: cur, migrated: mv.moved, reason: mv.reason };
}

module.exports = {
  SLOT_N: SLOT_N,
  SCOPED: SCOPED,
  META_KEY: META_KEY,
  isScoped: isScoped,
  keyOf: keyOf,
  boot: boot,
  ready: function () { return ready; },
  slot: slot,
  setSlot: setSlot,
  slotInfo: slotInfo,
  allSlots: allSlots,
  clearSlot: clearSlot,
  copySlot: copySlot,
  migrateLegacy: migrateLegacy,
  meta: meta,
  get: function (k) { return rawGet(keyOf(k)); },
  set: function (k, v) { rawSet(keyOf(k), v); },
  del: function (k) { rawDel(keyOf(k)); }
};

});

__def("lib/teachback", function(module, exports, require){
var T = require('lib/traps');
var NIGHTS = require('lib/nights').NIGHTS;

var Q = '这一夜的账，到底错在哪？';

function pickWrong(ch, rightId, seed) {
  var pool = T.TRAPS.filter(function (t) {
    return t.ch === ch && t.id !== rightId && !t.altOf && t.one;
  });
  var a = [];
  var s = Math.max(1, Math.round(Number(seed) || 1));
  for (var i = 0; i < 2 && pool.length; i++) {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    var k = s % pool.length;
    a.push({ id: pool[k].id, tx: pool[k].one, ok: false });
    pool.splice(k, 1);
  }
  if (a.length < 2) {
    var more = T.TRAPS.filter(function (t) { return t.id !== rightId && t.one && !t.altOf; });
    for (var j = 0; a.length < 2 && j < more.length; j++) {
      if (more[j].ch !== ch) a.push({ id: more[j].id, tx: more[j].one, ok: false });
    }
  }
  return a;
}

function question(night, seed) {
  var N = NIGHTS[Math.max(0, Math.min(NIGHTS.length - 1, (Number(night) || 1) - 1))];
  var must = (N.mix && N.mix.must && N.mix.must[0]) || '';
  var t = T.trapById(must);
  if (!t || !t.one) return null;
  var opts = [{ id: t.id, tx: t.one, ok: true }].concat(pickWrong(t.ch, t.id, seed));
  var s = Math.max(1, Math.round(Number(seed) || 1));
  for (var i = opts.length - 1; i > 0; i--) {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    var k = s % (i + 1);
    var tmp = opts[i]; opts[i] = opts[k]; opts[k] = tmp;
  }
  return { q: Q, opts: opts, truth: t.one, rightId: t.id, one: t.one };
}

module.exports = { Q: Q, question: question };

});

__def("lib/traps", function(module, exports, require){
var TRAPS = [
  {
    id: 'T1', ch: 1, main: true, rank: '中', name: '薄利多销',
    one: '卖得越多，亏得越快',
    line: '再便宜点，多卖点，就不亏了。',
    form: '被揉皱的收据，肚子是空的',
    sign: '它把价签按在桌上，一路往下压，嘴里念：多卖点，不就补回来了。',
    human: '它以为「卖得多」能补「卖得亏」。可一杯卖四文、豆子和杯子六文，卖一杯自己贴两文——卖得越多，赔得越多。',
    hint: '它拿「卖得多」解释「不亏」。你该算的不是卖多少，是卖一杯，你手上还剩多少。',
    intent: { kind: 'dot', n: '薄利多销', ic: '📄', pct: 3, dur: 3, tx: '每回合现金 −3%，不破就一直掉' },
    counter: { n: '拆开算', card: 'chaikai', why: '把售价拆成「成本 + 毛利」，看得见才敢卖' }
  },
  {
    id: 'T2', ch: 1, main: false, rank: '小', name: '满减券',
    one: '送出去的那杯，豆子也是钱',
    line: '满二十减五，客人就来了。',
    form: '一叠印着「满减」的券，边角烫穿了一个洞',
    sign: '它撒出一把券，满二十减五，门口客人手里都攥着一张。',
    human: '券上写「减五」，可这五文不是天上掉的，是你从抽屉里掏的。客人凑够二十，你收十五，货却出满二十的货。',
    hint: '券上那个「减五」——这五文是谁掏的？掏的人算过货钱没有？',
    intent: { kind: 'cred', n: '满二十减五', ic: '🎟️', pct: 2, cred: 4, tx: '现金 −2%、信用 −4（送的都是真成本）' },
    counter: { n: '算赠品', card: 'suanzeng', why: '赠品那杯的豆子、杯子、人工，一样要进成本' }
  },
  {
    id: 'T3', ch: 1, main: false, rank: '小', name: '大单八折',
    one: '量翻三倍，利润可能只剩一半',
    line: '量大八折，薄利多销嘛。',
    form: '一块被咬掉一角的价签，缺口正是那两折',
    sign: '它把整箱货往你面前一推：十箱，给你八折，量大从优。',
    human: '十箱八折，看着单子大了三倍。可多出来的每箱，本钱一分没少，只是卖价少了两成——增量那部分的利润，才是你真赚的。',
    hint: '单子变大是好事。可多出来那几箱，本钱是谁先垫的？八折砍掉的那两成，从谁的利润里出？',
    intent: { kind: 'heavy', n: '量大八折', ic: '🏷️', pct: 5, tx: '现金 −5%（多做的量要你先垫本钱）' },
    counter: { n: '算增量', card: 'zengliang', why: '多出来的量，成本也翻倍——增量利润才是真利润' }
  },

  {
    id: 'T1b', altOf: 'T1', ch: 1, main: false, rank: '小', name: '买二送一',
    one: '送出去那份，料钱照付',
    line: '买二送一，客人一次拿两个。',
    form: '一张写着「赠」的红纸，边角被水泡烂了',
    sign: '它在柜台贴了张红纸：买二送一，就今天一天。',
    human: '送出去那个没收钱，可豆子、杯子、柴火一样是钱。两份货收一份的钱，卖得越多，贴得越多。',
    hint: '它把「送」说成了好事。你该算的是：送出去那一份，成本是谁掏的？',
    intent: { kind: 'dot', n: '买二送一', ic: '📄', pct: 3, dur: 3, tx: '每回合现金 −3%，不破就一直掉' },
    counter: { n: '拆开算', card: 'chaikai', why: '送出去那份的料钱，也得摊进这一单' }
  },
  {
    id: 'T1c', altOf: 'T1', ch: 1, main: false, rank: '小', name: '免配送费',
    one: '跑腿的工钱，也是成本',
    line: '送货上门，跑腿钱我不收你的。',
    form: '一只空了的扁担钩子，绳上还挂着价签',
    sign: '它把扁担往门口一放：送货上门，不收跑腿钱。',
    human: '你不收跑腿钱，可跑腿的还是得有人跑、得有工钱。这笔钱不会消失，只是从客人口袋挪到了你的抽屉里。',
    hint: '「不收」不等于「不花」。问一句：这一趟，谁出的力？',
    intent: { kind: 'dot', n: '免配送费', ic: '📦', pct: 3, dur: 3, tx: '每回合现金 −3%，不破就一直掉' },
    counter: { n: '拆开算', card: 'chaikai', why: '跑腿的人工要算进成本，不能当作不存在' }
  },
  {
    id: 'T2b', altOf: 'T2', ch: 1, main: false, rank: '小', name: '第二杯半价',
    one: '半价那杯，料一点没少',
    line: '第二杯半价，两个人一起来最划算。',
    form: '两只并排的茶碗，右边那个只装了半碗',
    sign: '它把两个茶碗并排摆好：第二杯半价，两个人来最划算。',
    human: '第二杯只收一半的钱，可那杯的茶叶、水、柴火一样没少。客人省下的那一半，是从你这一单的毛利里出去的。',
    hint: '半价卖出去的那杯，成本有没有跟着减半？',
    intent: { kind: 'cred', n: '第二杯半价', ic: '🎟️', pct: 2, cred: 4, tx: '现金 −2%、信用 −4（送的都是真成本）' },
    counter: { n: '算赠品', card: 'suanzeng', why: '半价那杯的料钱一分没少，得算进去' }
  },
  {
    id: 'T3b', altOf: 'T3', ch: 1, main: false, rank: '小', name: '十箱起批',
    one: '多出来的那些，本钱照付',
    line: '十箱起批，价钱给你压到最低。',
    form: '一只堆到十层的木箱塔，最上面那层是空的',
    sign: '它把十只木箱叠起来：十箱起批，价钱压到最低。',
    human: '单价是低了，可多出来那九箱的钱要你一次付清，货堆在仓里还要占地方。算的是「多出来这几箱赚不赚」，不是「总共赚多少」。',
    hint: '整批的价看着划算。只算多出来那几箱：它们的本钱和利润各是多少？',
    intent: { kind: 'heavy', n: '十箱起批', ic: '🏷️', pct: 4, tx: '现金 −4%（多做的量要你先垫本钱）' },
    counter: { n: '算增量', card: 'zengliang', why: '只算多出来那几箱的利，别用总量骗自己' }
  },

  {
    id: 'T4', ch: 2, main: true, rank: '大', name: '账期错配',
    one: '账面赚了钱，抽屉里没钱',
    line: '月底一起结，跑不了的。',
    form: '大半半透明，只有日历牌实心',
    sign: '货先拉走，钱月底结。它一直在说这单有多大，不说哪天付。',
    human: '你算的是毛利，它算的是你垫出去的本钱。货出门那天，料钱、工钱你已经付清；钱要三十天后才回来。这三十天里再进一单，你就得拿明天的钱补今天——账面是赚的，抽屉是空的。',
    hint: '先问一句：这笔钱哪天到我手上？',
    intent: { kind: 'seed', n: '月底一起结', ic: '📅', delay: 2, pct: 18, tx: '两回合后一次性 −18%（到账日才发现没钱）' },
    counter: { n: '盯现金', card: 'dingxian', why: '利润是账面的，工资和货款是要现金的' }
  },
  {
    id: 'T5', ch: 2, main: false, rank: '中', name: '垫资大单',
    one: '单子越大，先掏的钱越多',
    line: '这单大，你先垫一下。',
    form: '一只托盘，堆得越高，底下的手越抖',
    sign: '托盘一层层往上堆，它说先拉货、钱回头给；推得越高，底下那只手抖得越厉害。',
    human: '它要的不是你的货，是你先掏的那笔钱。单子一万，料钱你先垫六千，人工再垫两千；它一句「不满意」，这八千就压在仓里动不了。你算的是这单赚多少，该算的是这笔钱哪天回到手上。',
    hint: '先问清楚：料钱谁先出，出多少。',
    intent: { kind: 'heavy', n: '先垫一下', ic: '📦', pct: 8, tx: '现金 −8%（垫出去的钱，收回前不是你的）' },
    counter: { n: '先收定金', card: 'dingshou', why: '三成定金，垫资就不算垫资' }
  },
  {
    id: 'T6', ch: 2, main: false, rank: '大', name: '借新还旧',
    one: '用下一单补上一单，窟窿只会更大',
    line: '先借来周转，下个月就还上。',
    form: '一个越补越大的洞，补丁叠着补丁',
    sign: '它把这个月的窟窿拿一块新补丁盖上，又从你手里抽走一张新借据。',
    human: '第二笔钱进来，第一笔账看着像还上了——可两笔都要还，还多出一份利。窟窿没变小，只是换了个更晚的日子找你要；到那个月，你手上有两笔账加一份新利，比上个月更难还得上。',
    hint: '别急着借。先把两笔的还款日子和利息加起来，看每月要还多少。',
    intent: { kind: 'dot', n: '先借来周转', ic: '🕳️', pct: 5, dur: 2, tx: '每回合现金 −5%，它还借机回一口血', heal: 6 },
    counter: { n: '不再借', card: 'buzhaijie', why: '窟窿不会因为借新钱变小，只会变大' }
  },

  {
    id: 'T4b', altOf: 'T4', ch: 2, main: false, rank: '小', name: '货到付款',
    one: '货送到了才谈钱',
    line: '货到了就给，你还怕什么。',
    form: '一辆卸完货却没人签收的车',
    sign: '它把货一箱箱卸在你门口，转身就走，一句钱都没提。',
    human: '货卸在你这儿了，钱在你手上没了。料钱是你先垫的，它连价都还没谈。',
    hint: '它在等你先开口算钱。你该算的是：货到了，钱到了吗？',
    intent: { kind: 'seed', n: '货到付款', ic: '🚚', delay: 2, pct: 18, tx: '两回合后一次性 −18%（货到了，钱没到）' },
    counter: { n: '盯住现金', card: 'dingxian', why: '货到不等于钱到，抽屉里的数才是真的' }
  },
  {
    id: 'T4c', altOf: 'T4', ch: 2, main: false, rank: '小', name: '月底对账',
    one: '一个月结一次，中间全靠自己扛',
    line: '月底统一对账，咱们老规矩。',
    form: '一本要等到月底才翻开的账',
    sign: '它把一摞单据压进抽屉，说月底一起算。',
    human: '单据压着不等于账不存在。这一个月里你要付的钱一分不少，收的钱一分没到。',
    hint: '它在用「月底」这个日子换你的现金。你该算的是：这一个月里，你手上有多少是真的。',
    intent: { kind: 'seed', n: '月底对账', ic: '🗄️', delay: 2, pct: 16, tx: '两回合后一次性 −16%（单据压着，钱也压着）' },
    counter: { n: '盯住现金', card: 'dingxian', why: '账期长短不改金额，改的是你有没有钱付' }
  },
  {
    id: 'T5b', altOf: 'T5', ch: 2, main: false, rank: '小', name: '押金压三个月',
    one: '押金退回来之前，那不是你的钱',
    line: '押金而已，做完就退。',
    form: '一只封了口、写着「三个月后退」的罐子',
    sign: '它收走一只罐子，封了口，写上日子，抱走了。',
    human: '押金不是费用，可它躺在别人手里的时候，你要用钱就得另找一笔。三个月后还你，那三个月你已经付过代价。',
    hint: '它说这是「押」不是「花」。你该算的是：这笔钱离开你这三个月，值多少。',
    intent: { kind: 'heavy', n: '押金', ic: '🏺', pct: 8, tx: '现金 −8%（押走的钱，这三个月不是你的）' },
    counter: { n: '先收定金', card: 'dingshou', why: '钱在谁手上，谁就有主动权' }
  },
  {
    id: 'T5c', altOf: 'T5', ch: 2, main: false, rank: '小', name: '先做后验收',
    one: '验收不过，重做的料钱还是你的',
    line: '先做，验收过了就结。',
    form: '一堆被打回重做的半成品',
    sign: '它把手一指：这批不行，重做。料钱它一个字没提。',
    human: '重做的料钱没人报销。第一次是你垫的，第二次还是你垫的 —— 它只出「不满意」这三个字。',
    hint: '它在用「验收」当橡皮擦。你该算的是：重做一次，谁掏钱。',
    intent: { kind: 'heavy', n: '重做', ic: '🧱', pct: 9, tx: '现金 −9%（重做的料钱，没人给你补）' },
    counter: { n: '先收定金', card: 'dingshou', why: '先拿到钱，验不验收都不至于白做' }
  },
  {
    id: 'T6b', altOf: 'T6', ch: 2, main: false, rank: '小', name: '拆东墙',
    one: '从这家借的，还那家',
    line: '先从那家挪一点，马上就补上。',
    form: '一堵被拆了又补的墙',
    sign: '它从墙这头抽砖，补到那头，墙上那个洞一点没小。',
    human: '挪来挪去，砖还是那几块。每挪一次，中间人的手就要过一道。',
    hint: '它把「挪」说成了「补」。你该算的是：挪完之后，总数变了没有。',
    intent: { kind: 'dot', n: '拆东墙', ic: '🧱', pct: 5, dur: 2, tx: '每回合现金 −5%，它还借机回一口血', heal: 6 },
    counter: { n: '不再借', card: 'buzhaijie', why: '挪不等于还，砖的总数一块没多' }
  },
  {
    id: 'T6c', altOf: 'T6', ch: 2, main: false, rank: '小', name: '分期展期',
    one: '还不上就展期，手续费另算',
    line: '这个月紧，展一期，手续我帮你免一半。',
    form: '一张被反复续期的借据',
    sign: '它把日期往后一改，又添了一行小字。',
    human: '展期不是免掉，是把今天挪到明天，还多收一笔手续费。每展一次，要还的那天更远，数更大。',
    hint: '它在给你「宽限」。你该算的是：多宽一个月，多付多少。',
    intent: { kind: 'dot', n: '展期', ic: '📆', pct: 3, dur: 2, tx: '每回合现金 −3%，它还借机回一口血', heal: 1 },
    counter: { n: '不再借', card: 'buzhaijie', why: '宽限不是减债，是把今天挪到明天' }
  },

  {
    id: 'T7', ch: 3, main: true, rank: '大', name: '以满意为准',
    one: '写「满意」等于没写',
    line: '验收嘛，我们满意就行。',
    form: '巨像关节处全是「（略）」，看不见接缝',
    sign: '它把合同翻到验收那一页，上面只有两个字：满意。它说到了那天，它说行才算行。',
    human: '「满意」不是一个能交差的数。没写几号交、几项过、谁签字，它就永远可以说不满意——它不用付钱，你也不用收工。活干得越多，这两个字越贵，赔进去的是工期、料钱和你的觉。',
    hint: '先问：几号交、几项算过、谁签字。三个数缺一个就还写不清楚。',
    intent: { kind: 'dot', n: '以甲方满意为准', ic: '📝', pct: 5, dur: 99, tx: '每回合现金 −5%，不设终止' },
    counter: { n: '量化验收', card: 'xieqing', why: '几号交、几项过、谁签字，写清三个数' }
  },
  {
    id: 'T8', ch: 3, main: false, rank: '中', name: '再改一点点',
    one: '每次只改一点，改到最后不赚钱',
    line: '就改一点点，很快的。',
    form: '一张永远画不完的图，四周叠满新贴的便签',
    sign: '它把图推回来，上面贴满便签，每张都写着「就一点点，很快的」。',
    human: '一次改一点，听着不多；可每改一次都要从头再画一遍，工钱按单收，不按你改了几次收。改到第五版，这一单的时薪比扫地还低，你还欠着下一版——时间全赔在这一版里，连觉都赔进去。',
    hint: '开工前写死两件事：改几次、改哪几处。',
    intent: { kind: 'energy', n: '再改一点点', ic: '✏️', en: 2, discard: 1, tx: '气势 −2、随机弃 1 张牌' },
    counter: { n: '写清范围', card: 'xieqing', why: '改几次、改哪几处，写进合同再开工' }
  },
  {
    id: 'T9', ch: 3, main: false, rank: '中', name: '口头承诺',
    one: '没写在纸上的，等于没说',
    line: '放心，我说了算。',
    form: '一张会自己褪色的纸，字迹在消失',
    sign: '它拍着胸口说「我说了算」，手上一个字也没落下；那张纸上的字正在褪色。',
    human: '它答应的时候是真的，翻脸的时候也是真的——因为它没留下一样能拿出来的东西。到那天你说「你答应过」，它说「谁听见了」，这一笔就归你赔。信它一句，不如当时留个字据。',
    hint: '让它写下来、画个押；写清谁答应、答应什么、哪天算数。',
    intent: { kind: 'seed', n: '放心我说了算', ic: '💬', delay: 3, pct: 20, tx: '三回合后一次性 −20%（到点翻脸）' },
    counter: { n: '书面确认', card: 'pingju', why: '微信也算数——但要留下「谁答应、答应什么」' }
  },
  {
    id: 'T7b', altOf: 'T7', ch: 3, main: false, rank: '中', name: '你觉得行就行',
    one: '「还行」是个人人都能解释的词',
    line: '做到你觉得行就行，我很好说话。',
    form: '一张空白验收单，签字栏只有一个问号',
    sign: '它把验收单推过来，签字那一栏是空的：你觉得行就行，我很好说话。',
    human: '「你觉得行」听着是放权，其实是把标准从纸上挪到了他嘴上。他哪天觉得不行，你哪天的工就白做——而且你没法说他错，因为标准本来就没写下来。',
    hint: '「好说话」的那一方，随时可以变得不好说话。你手上有一份写着他认可什么的纸吗？',
    intent: { kind: 'dot', n: '你觉得行就行', ic: '📝', pct: 5, dur: 99, tx: '每回合现金 −5%，不设终止' },
    counter: { n: '量化验收', card: 'xieqing', why: '几号交、几项过、谁签字，写清三个数' }
  },
  {
    id: 'T7c', altOf: 'T7', ch: 3, main: false, rank: '中', name: '按行规来',
    one: '行规是谁写的，写在哪一页',
    line: '这行的规矩你还不懂？按行规来就行。',
    form: '一本翻烂的行规册子，关键那页被撕掉了',
    sign: '它拍了拍桌上一本旧册子：这行的规矩你还不懂？按行规来。',
    human: '行规是真的有，可每一家念的都不一样。你不问清他要的是哪一条，等于把验收权交给他一个人。「大家都这么干」从来不是一条能写在纸上的标准。',
    hint: '它引用了一条规矩，但没说是哪一条。你该问的不是「有没有这规矩」，是「哪一条、写在哪」。',
    intent: { kind: 'dot', n: '按行规来', ic: '📜', pct: 5, dur: 99, tx: '每回合现金 −5%，不设终止' },
    counter: { n: '量化验收', card: 'xieqing', why: '把他口中的行规抄成你的验收条款，让他签字' }
  },
  {
    id: 'T8b', altOf: 'T8', ch: 3, main: false, rank: '中', name: '顺手加一个',
    one: '「顺手」的那一下，也是工钱',
    line: '顺手帮我加一个嘛，又不难。',
    form: '一张画好的图，边角被人用铅笔添了一笔',
    sign: '它拿铅笔在你的图上点了一下：顺手加一个嘛，又不难。',
    human: '「不难」是按他的眼力算的，不是按你的工时算的。一件不难的小事做十遍，就是十件小事；一件都不要钱，合起来就是一个人的工资。',
    hint: '加一次不要紧，加十次呢。你手上有一句「改几次以内不加钱」吗？',
    intent: { kind: 'energy', n: '顺手加一个', ic: '✏️', en: 2, discard: 1, tx: '气势 −2、随机弃 1 张牌' },
    counter: { n: '写清范围', card: 'xieqing', why: '改几次、改哪几处，写进合同再开工' }
  },
  {
    id: 'T8c', altOf: 'T8', ch: 3, main: false, rank: '中', name: '再出一版',
    one: '第三版比第一版，多出来的都是白干',
    line: '再出一版，这版肯定就是最后一版。',
    form: '三张叠在一起的纸，每一张都写着「最终版」',
    sign: '它把三张纸叠在一起推过来，每一张上面都写着「最终版」。',
    human: '「最后一版」如果说了三遍，它就只是个语气词。改稿本身不是问题，没写「几版以内」才是问题——超出那几版，每一版都是你白干的一天。',
    hint: '它说了「最后一版」，但它昨天也这么说过。数一数这是第几版了。',
    intent: { kind: 'energy', n: '再出一版', ic: '🗂️', en: 2, discard: 1, tx: '气势 −2、随机弃 1 张牌' },
    counter: { n: '写清范围', card: 'xieqing', why: '改几次、改哪几处，写进合同再开工' }
  },
  {
    id: 'T9b', altOf: 'T9', ch: 3, main: false, rank: '中', name: '我打个电话就行',
    one: '电话里答应的，事后可以没打过',
    line: '这事我打个电话就定了，你不用跑一趟。',
    form: '一只没有接线的电话，听筒上落着灰',
    sign: '它拿起听筒，没拨号就贴到耳朵上：这事我打个电话就定了。',
    human: '电话里说的话，事后他可以不承认——不是坏，是忘了。人记不住自己答应过什么，尤其是答应的是麻烦事。留一条能翻出来的记录，是给两个人省麻烦。',
    hint: '他打算把一件要紧事放在一个留不下痕迹的地方。你该问的是：这条记录，一个月后谁翻得出来。',
    intent: { kind: 'seed', n: '我打个电话就行', ic: '☎️', delay: 3, pct: 20, tx: '三回合后一次性 −20%（到点翻脸）' },
    counter: { n: '书面确认', card: 'pingju', why: '电话可以打，但打完要有一条「谁答应、答应什么」' }
  },
  {
    id: 'T9c', altOf: 'T9', ch: 3, main: false, rank: '中', name: '都是老交情',
    one: '交情越老，越不好意思去要那张纸',
    line: '咱们这么多年的交情，还用写？',
    form: '两只握在一起的手，指缝里夹着一张没签字的纸',
    sign: '它握住你的手晃了晃：咱们这么多年的交情，还用写？',
    human: '正因为是老交情，才更要写——写下来是为了让交情不用替一笔钱作保。真到要钱那一天，那纸不是拿来告他的，是拿来让两个人不用翻旧账的。',
    hint: '他把「写下来」说成了「不信我」。这是两件事，你得分得开。',
    intent: { kind: 'seed', n: '都是老交情', ic: '🤝', delay: 3, pct: 20, tx: '三回合后一次性 −20%（到点翻脸）' },
    counter: { n: '书面确认', card: 'pingju', why: '交情归交情，谁答应什么还是得落在纸上' }
  },

  {
    id: 'T10', ch: 4, main: true, rank: '大', name: '没有退路',
    one: '你能不能走开，决定你能卖多少钱',
    line: '你不接，有的是人接。',
    form: '双头蛇中间咬着一张价签，被咬得只剩一角',
    sign: '它两个头一起说话：一个压价，一个提醒你这条街上还有谁收你的货。',
    human: '它敢把价砍到六成，不是因为它的成本低，是因为它知道你走不开。你手上没有第二个买家，那这个价就是唯一的价——议价能力不在嘴上，在你「不成交也能活」的那条路上。',
    hint: '它一直在算你走不走得开。你该算的不是它给多少，是你还有没有别处可卖。',
    intent: { kind: 'insta', n: '你不接有人接', ic: '🐍', pct: 20, tx: '没有「备用买家」，这一招直接压垮你' },
    counter: { n: '备用买家', card: 'beiyong', why: '先找到第二个买家，你才敢说不' }
  },
  {
    id: 'T11', ch: 4, main: false, rank: '中', name: '假 BATNA',
    one: '他说「别人给八折」，你得先问「哪家」',
    line: '隔壁给八折，你给我多少？',
    form: '两张一模一样的脸，只有一张会眨眼',
    sign: '它报出一个数，然后说这是「别处的价」，那处它一次也没说清在哪。',
    human: '「隔壁给八折」这句话里没有一个字是能核的：哪家、多少量、什么时候给钱。可它一说完，八折就变成了桌上那个「市价」——你还没还价，先替它把价定好了。',
    hint: '它给了一个价，没给一个出处。你该问的是「哪家」，不是「那我给多少」。',
    intent: { kind: 'cred', n: '隔壁给八折', ic: '🎭', pct: 4, cred: 8, tx: '现金 −4%、信用 −8（被假报价压价）' },
    counter: { n: '先问哪家', card: 'shouzhu', why: '哪家、什么量、什么时候给——问三句就露馅' }
  },
  {
    id: 'T12', ch: 4, main: false, rank: '中', name: '蚕食式让步',
    one: '一次让一点，五次就让到底了',
    line: '就这一次，下不为例。',
    form: '一条被一格一格切短的尺，刻度越来越密',
    sign: '它每次只提一件小事，每件都小到你不好意思拒绝。',
    human: '一次让一点，每一笔单看都不疼——这就是它为什么要分五次。三笔小让加起来，抵得上三十壶的毛利，而你一次也没觉得「我让了价」。',
    hint: '它没让你降过价。它只是每次都多要一样小东西。你该数的不是它这次要什么，是它一共要走了多少。',
    intent: { kind: 'thin', n: '就这一次', ic: '📉', mult: 0.6, dur: 3, tx: '你的伤害 −40%（让掉的是你的底气）' },
    counter: { n: '换着让', card: 'shouzhu', why: '让一步，就换一样东西回来——不让白步' }
  },

  {
    id: 'T10b', altOf: 'T10', ch: 4, main: false, rank: '中', name: '别家都排着队',
    one: '他说「有的是人接」，你得先问「人在哪」',
    line: '我这门口天天有人等着，你排第几位？',
    sign: '它把门帘掀开一条缝：外头确实站着两个人。它说，你排第三。',
    human: '门口那两个人是它自己的伙计。它们的活儿是让你看见有人排队——看见之后，你自己就把价压下去了。',
    intent: { kind: 'insta', n: '门口有人排队', ic: '🚪', pct: 15, tx: '没有第二条路，这一招直接压你一截' },
    counter: { n: '备用买家', card: 'beiyong', why: '先找到第二个买家，你才敢说不' }
  },
  {
    id: 'T10c', altOf: 'T10', ch: 4, main: false, rank: '中', name: '全城只有我收',
    one: '垄断不是他厉害，是别家你不知道在哪',
    line: '这条街上除了我，没人收你的货。',
    sign: '它把整条街的收货牌一块一块翻过来——背面全是它自己的名字。',
    human: '它没撒谎：这条街的收货牌确实都写着它。可这条街只有半里长，过桥还有一条街。它赌的就是你不肯过桥。',
    intent: { kind: 'insta', n: '只有我收你的货', ic: '🏚️', pct: 17, tx: '没有第二条路，这一招直接压你一截' },
    counter: { n: '备用买家', card: 'beiyong', why: '先找到第二个买家，你才敢说不' }
  },
  {
    id: 'T11b', altOf: 'T11', ch: 4, main: false, rank: '小', name: '我朋友说',
    one: '「我朋友」是最便宜的一个价',
    line: '我朋友说他那边给七折，你这儿呢？',
    sign: '它每次开口都先绕到门口，回头说一句：我朋友说……',
    human: '「我朋友」不用出钱、不用签、不用交货，说什么都行。它的作用只有一个：让你觉得市场价是它说的那个数。',
    intent: { kind: 'cred', n: '我朋友说七折', ic: '🎭', pct: 4, cred: 6, tx: '现金 −4%、信用 −6（被一句没出处的话压价）' },
    counter: { n: '先问哪家', card: 'shouzhu', why: '哪家、什么量、什么时候给——问三句就露馅' }
  },
  {
    id: 'T11c', altOf: 'T11', ch: 4, main: false, rank: '小', name: '行情就是这样',
    one: '「行情」是一句谁都不用负责的话',
    line: '你打听打听，行情就是这样。',
    sign: '它把一张没写任何数字的纸拍在桌上，说：照行情来。',
    human: '行情是真的，可行情是一堆人的成交价，不是一个数。它拿「行情」这三个字，替掉你本来要问的那三个数：哪家、多少、什么时候给。',
    intent: { kind: 'cred', n: '行情就是这样', ic: '📰', pct: 4, cred: 6, tx: '现金 −4%、信用 −6（被一句没出处的话压价）' },
    counter: { n: '先问哪家', card: 'shouzhu', why: '哪家、什么量、什么时候给——问三句就露馅' }
  },
  {
    id: 'T12b', altOf: 'T12', ch: 4, main: false, rank: '小', name: '抹个零头',
    one: '零头是小的，次数不是',
    line: '零头抹了，我一次性付清。',
    sign: '它伸手指了指账单最末一位：这个零头，就不用了吧。',
    human: '抹零头单看永远划算——几十文而已。可它每来一次都抹一下，一年来十二次；而且抹完之后，那份账单上的价钱就成了新的「老价钱」。',
    intent: { kind: 'thin', n: '抹个零头', ic: '✂️', mult: 0.65, dur: 2, tx: '你的伤害 −35%（让一次，底就矮一寸）' },
    counter: { n: '换着让', card: 'shouzhu', why: '让一步，就换一样东西回来——不让白步' }
  },
  {
    id: 'T12c', altOf: 'T12', ch: 4, main: false, rank: '小', name: '顺便多送两壶',
    one: '送出去的是货，收不回来的是先例',
    line: '这两壶就算添头，下批一块儿算。',
    sign: '它拎起两只壶掂了掂，笑了一下：这个就当我拿回去尝尝。',
    human: '两壶的料钱是几文，可它要的不是那两壶。它要的是「添头」这个词从今天起立在桌上——以后每一批，桌上都多两壶没有价钱。',
    intent: { kind: 'thin', n: '顺便多送两壶', ic: '🫖', mult: 0.65, dur: 2, tx: '你的伤害 −35%（让一次，底就矮一寸）' },
    counter: { n: '换着让', card: 'shouzhu', why: '让一步，就换一样东西回来——不让白步' }
  },

  {
    id: 'T13', ch: 5, main: true, rank: '大', name: '对赌回购',
    one: '签的时候叫估值，赔的时候叫个人欠条',
    line: '签个业绩承诺，走个形式。',
    form: '越打越鼓，鼓到快裂开',
    sign: '它把一张纸推过来，说先给你二十万周转，落款那行空着，让你按手印。它一直用手指压着前面那几页。',
    human: '「走个形式」四个字最贵。回购条款写在那张纸里：业绩没达标，你要按约定把股份加倍给出去，或者按约定的价把出钱那人的股份买回来。签的时候那是一个亿的故事，赔的时候那是你按过手印的个人欠条——公司的事，变成了你一个人的债。',
    hint: '它催你签。你该看的不是这二十万，是那张纸上「没做到会怎样」那一行。',
    intent: { kind: 'grow', n: '走个形式', ic: '🫧', pct: 4, dur: 2, tx: '它每回合回血 4%（血条是「预期」）' },
    counter: { n: '不签回购', card: 'buqian', why: '回购条款一签，公司的事就变成你个人的债' }
  },
  {
    id: 'T14', ch: 5, main: false, rank: '中', name: '估值幻觉',
    one: '估值一个亿，你手上那股可能一文不值',
    line: '我们估值一个亿。',
    form: '一个巨大的肥皂泡，里面空空的',
    sign: '它每回来一次，就把同一个数念一遍，末尾多加一个字。上回一个亿，这回两个亿，中间什么也没发生。',
    human: '估值不是钱，是别人愿意为一个故事出的价。它一亿变两亿，只是那个故事被讲了两遍。你让出去的一成股份，纸面从一千万涨到两千万，可这两千万既不能发工钱也不能交房租——除非有人真拿两千万现金来买你那一成。',
    hint: '它只报数，不报货。你该问的是：这个数，今天有没有一分进过抽屉。',
    intent: { kind: 'grow', n: '估值一个亿', ic: '💭', pct: 3, dur: 2, tx: '它每回合回血 3%（估值是别人说的，不是钱）' },
    counter: { n: '看净资产', card: 'buqian', why: '估值看故事，净资产看还剩什么' }
  },
  {
    id: 'T15', ch: 5, main: false, rank: '小', name: '股权当工资',
    one: '期权不能交房租',
    line: '先拿期权，公司起来就发了。',
    form: '一叠画着饼的纸，纸上没有数字',
    sign: '工钱发不出来了，它递来一叠画着饼的纸，说先拿这个顶，公司起来就发了。',
    human: '股权当工资，是用一个「以后可能值钱」的承诺，抵掉一笔「今天必须付」的现金。工钱是工钱，股权是赌注——把两样混在一栏里，账上看着发过了，可你抽屉里一分没多。药铺、房东、米缸，没有一个收期权。',
    hint: '它说「以后值钱」。你该问的是：今天房东收不收这张纸。',
    intent: { kind: 'energy', n: '先拿期权', ic: '🍪', en: 2, tx: '气势 −2（手里没钱，出不了牌）' },
    counter: { n: '要现钱', card: 'buqian', why: '工资是工资，股权是赌注，别混在一起' }
  },

  {
    id: 'T16', ch: 6, main: true, rank: '大', name: '一刀切裁员',
    one: '省下一个人的工钱，可能丢掉三个客户的单',
    line: '一刀砍掉，成本马上降。',
    form: '塔打掉一层长一层，塔基的小人正往外走',
    sign: '它把一张名单拍在桌上，说照这个砍，成本明天就降下来。名单最上面几行，名字后头画着圈。',
    human: '名单上的人，有几个手里攥着客户。客户认的是人，不是铺子。人一走，单子跟着走——你省的是工钱，丢的是进项。',
    hint: '它算的是省下几份工钱。你该数的是：走这些人手上，原本攥着几笔生意。',
    intent: { kind: 'heavy', n: '一刀切', ic: '🪓', pct: 10, cred: 6, tx: '现金 −10%、信用 −6（客户跟着人走）' },
    counter: { n: '先算客户', card: 'suankehu', why: '先算谁在带客户，再决定砍谁' }
  },
  {
    id: 'T17', ch: 6, main: false, rank: '中', name: '砍培训',
    one: '省下的培训费，会变成返工和离职',
    line: '培训先停一停，能省不少。',
    form: '一架没有油的梯子，爬到一半就断',
    sign: '活开始出错，它说培训先停一停。账上那一笔省下来了，返工的单子却摞在墙角。',
    human: '培训省的是一笔固定的钱；返工赔的是每一单都多一次的钱。停一个月，省六串，多四次返工赔八串——净赔两串。',
    hint: '它给你看省下的那笔。你该看的是墙角那摞返工单，数一数几张。',
    intent: { kind: 'thin', n: '培训先停停', ic: '🪜', mult: 0.7, dur: 2, tx: '你的伤害 −30%（不熟的手，干得慢）' },
    counter: { n: '算返工', card: 'suankehu', why: '返工一次的成本，够培训十次' }
  },
  {
    id: 'T18', ch: 6, main: false, rank: '中', name: '固定改提成',
    one: '把死工钱改成按单算，人心就跟着单子走了',
    line: '底薪改提成，多干多得。',
    form: '一杆秤，一头被悄悄换了砝码',
    sign: '人心散了，它把工钱牌子翻过来，写上「多干多得」。第二天有人开始挑单子，没单子的那天就没人来。',
    human: '原来一份工钱三串，改成一单一串，这个人做了两单，拿两串。你省了一串；可他转头去了薛渡，把客户册子也带走了。',
    hint: '它说多劳多得。你该看的是：没活的那几天，人还在不在。',
    intent: { kind: 'discard', n: '底薪改提成', ic: '⚖️', discard: 2, tx: '随机弃 2 张牌（人心跟着单子走了）' },
    counter: { n: '留底薪', card: 'suankehu', why: '底薪是安全感，提成是动力，缺一个都留不住人' }
  },

  {
    id: 'T19', ch: 7, main: true, rank: '大', name: '两本账',
    one: '一本给查的，一本真的——查的，偏偏是给的那本',
    line: '这点钱走私户就行。',
    form: '半透明的青色鬼影，胸口一张实心账表',
    sign: '有人上门查账，账房递来一本薄册子，说这本给他们看。柜台底下还压着一本厚的。',
    human: '做两本账，赚的钱一分没少，可「少报」这件事已经落下了。给查的那本上少写的四十串，不是你没赚，是你没说——查出来，得补税，还得挨罚。',
    hint: '它让你挑一本交上去。你该算的是：两本对不上时，差的那部分算谁的。',
    intent: { kind: 'cred', n: '这点钱走私户', ic: '📕', pct: 3, cred: 10, tx: '现金 −3%、信用 −10（不扣钱，扣名）' },
    counter: { n: '只留一本', card: 'zhiliuyi', why: '只能有一本账，多出来的那本早晚要念出来' }
  },
  {
    id: 'T20', ch: 7, main: false, rank: '大', name: '买票冲账',
    one: '一张纸填上本钱，也把三条线拧成死结',
    line: '找点票冲一下，大家都这样。',
    form: '一张发票，三条线对不齐（合同/发票/资金）',
    sign: '公户上本钱填不平，掮客说找几张票冲一下，大家都这么干，还能省一成多。票上的章，看着就新。',
    human: '买一百串的纸，人家说能省十三串。可纸是别家的，钱是真的，合同是你家的——合同、票据、钱三条线对不到一处。查实了，十三串吐回去，再加滞纳金，账上还落下案底。',
    hint: '它说大家都在用。你该看的是：合同、票、钱，三样是不是指着同一笔货。',
    intent: { kind: 'seed', n: '找点票冲冲', ic: '🧾', delay: 2, pct: 25, tx: '两回合后一次性 −25%（三流不一致，早晚被查）' },
    counter: { n: '三流一致', card: 'zhiliuyi', why: '合同、发票、资金三条线要指向同一笔生意' }
  },
  {
    id: 'T21', ch: 7, main: false, rank: '中', name: '按最低交',
    one: '省下的是账上的数，欠下的是往后的钱',
    line: '社保按最低交，没人查。',
    form: '一摞按最低档填的表，边角在渗水',
    sign: '顺着工钱表往下查，社保那一栏齐齐整整填着同一个最低数，十个人一个样。',
    human: '工钱五串，按最低三串记，每人每月省两串，十个人半年省一百二十串。可查实了按五串补缴——一百二十串全吐回去，一分没省，还得加滞纳金。',
    hint: '它说按最低交没人查。你该算的是：真要补的那天，按哪个数补。',
    intent: { kind: 'seed', n: '按最低交', ic: '📋', delay: 3, pct: 20, tx: '三回合后一次性 −20%（补缴带滞纳金）' },
    counter: { n: '按实缴', card: 'zhiliuyi', why: '该交的按实际工资交，补缴的时候要连滞纳金一起' }
  },

  {
    id: 'T22', ch: 8, main: true, rank: '大', name: '利润不等于现金',
    one: '一张表能骗人，三张表对不上就骗不了了',
    line: '看利润表，我们今年赚的。',
    form: '霍廷不是怪，是人：他不改数字，只让你看一页',
    sign: '他不给你算盘，只翻开账本的一页推过来：看，今年赚的。那一页挺好看，他把另外两页压在胳膊底下。',
    human: '利润表上赚一百串，可能一分钱没进抽屉——因为赚的是「先记账、后收钱」的应收。账上的数和兜里的钱，从来不是一回事。',
    hint: '他只让你看一页。你该要的是被压住的另外两页，三页放一起对。',
    intent: { kind: 'dot', n: '看利润表', ic: '📊', pct: 6, dur: 3, tx: '每回合现金 −6%（赚的是应收，不是现金）' },
    counter: { n: '看三张表', card: 'sanzhang', why: '利润表、资产负债表、现金流量表，对不上的地方就是坑' }
  },
  {
    id: 'T23', ch: 8, main: false, rank: '大', name: '商誉暴雷',
    one: '买贵了的那部分，迟早要认亏',
    line: '溢价买下来，以后都是资产。',
    form: '一座漂亮的空壳楼，里面没有房间',
    sign: '他把一家铺子的价签拍在桌上：花大价钱买下来的，往后都是资产。价签背后那间铺子，屋里是空的。',
    human: '花两百串买只值八十串的，多付的一百二十串挂成「商誉」。它不产生一分现金，只是账上的一个名目——名目填不满抽屉。',
    hint: '他说以后都是资产。你该问的是：这块资产，今年生出一个铜板没有。',
    intent: { kind: 'heavy', n: '溢价买下来', ic: '💣', pct: 10, tx: '现金 −10%（商誉减值一次性认亏）' },
    counter: { n: '算减值', card: 'sanzhang', why: '买贵的那部分不产生现金，迟早要减掉' }
  },
  {
    id: 'T24', ch: 8, main: false, rank: '中', name: '关联交易',
    one: '左手卖给右手，看着赚钱，其实一分没进',
    line: '自己人之间的单子，放心。',
    form: '两只手在桌下握在一起，桌上放着一份合同',
    sign: '账越翻越薄。他摊手：商会里好多单子是自己人跟自己人做的，肥水不流外人田。两家的东家，是同一个人。',
    human: '甲号铺卖给乙号铺一百串，两家东家是同一个人。钱从左兜进右兜，全城的钱一串没多——账上却多了一笔收入。',
    hint: '他说肥水不流外人田。你该看的是：钱进门了没有，还是从左兜倒进了右兜。',
    intent: { kind: 'grow', n: '自己人的单子', ic: '🤝', pct: 3, dur: 2, tx: '它每回合回血 3%（左手倒右手，钱没进来）' },
    counter: { n: '看外部单', card: 'sanzhang', why: '只有外面的人愿意付的钱，才算真的收入' }
  },

    {
      id: 'T13b', altOf: 'T13', ch: 5, main: false, rank: '中', name: '翻到最后一页',
      one: '他让你签在末行，没让你读那一行上面写了什么',
      line: '合同厚，你翻到末页签字就行。',
      sign: '它把一沓纸推过来，翻到最末一页，指着一条空白让你落笔。前面那几十页，它一直用手压着。',
      human: '回购条款几乎从不写在末页，它藏在被压着的那几页里。等你签完，整份合同都作数，包括你没读过的部分——「我只签了最后一页」不是理由。对赌真正厉害的是「回购」两个字：公司的事一旦变成你按过手印的个人债，输掉的就是自己的身家。',
      intent: { kind: 'grow', n: '翻到末页签字', ic: '📄', pct: 3, dur: 2, tx: '它每回合回血 3%（血条是「预期」）' },
      counter: { n: '不签回购', card: 'buqian', why: '回购条款一签，公司的事就变成你个人的债' }
    },
    {
      id: 'T13c', altOf: 'T13', ch: 5, main: false, rank: '中', name: '回头补日期',
      one: '先签字，后补内容——补的那一条才是真的',
      line: '日期先空着，回头我填。',
      sign: '它递来的纸上，落款那格空着。它说回头补。你签完，那格填上了，字压着你的手印。',
      human: '空白日期是对赌里最常见的埋伏：先让你签，回头再填。填进去的往往就是回购条款和业绩承诺。你按手印时纸上是空的，可手印认的是那张纸，不是你当时看到的那几行字。稀释也藏在「回头补」的比例里——你连自己让出多少都不知道。',
      intent: { kind: 'grow', n: '回头补日期', ic: '🖊️', pct: 3, dur: 2, tx: '它每回合回血 3%（血条是「预期」）' },
      counter: { n: '不签回购', card: 'buqian', why: '回购条款一签，公司的事就变成你个人的债' }
    },
    {
      id: 'T14b', altOf: 'T14', ch: 5, main: false, rank: '小', name: '隔壁也这个值',
      one: '一个数是它说的，可它说这是同行给的',
      line: '隔壁那家，一样的铺子，也报这个数。',
      sign: '它报出一个数，又立刻说隔壁那家也是这个价。你问隔壁在哪，它说同行都这么算。',
      human: '这是估值幻觉借别人的嘴说话：同行那个数也是估出来的，不是成交出来的。两个估出来的数互相印证，就成了谁都不再去核的「市价」。可估值再漂亮也不代表一分现金——它只是别人愿意为一个故事出的价。',
      intent: { kind: 'grow', n: '隔壁也这个值', ic: '🪞', pct: 2, dur: 2, tx: '它每回合回血 2%（估值是别人说的，不是钱）' },
      counter: { n: '看净资产', card: 'buqian', why: '估值看故事，净资产看还剩什么' }
    },
    {
      id: 'T14c', altOf: 'T14', ch: 5, main: false, rank: '小', name: '又往上抬一格',
      one: '它每回来，那个数就自己长一格',
      line: '上个月一个亿，这个月两个亿，很合理。',
      sign: '它每次来都把上回那个数念一遍，再在后面多加一个字。上回「一个亿」，这回「两个亿」，中间没发生别的。',
      human: '估值幻觉靠的就是这种「只加一个字」的重复。它不解释为什么，只强调时间——「上个月还……这个月就……」。每重复一次，那个数在你心里就坐实一分，最后你拿它当真钱去借钱、去铺摊子。可从头到尾，它只是别人嘴里的一个预期。',
      intent: { kind: 'grow', n: '又往上抬一格', ic: '📈', pct: 2, dur: 2, tx: '它每回合回血 2%（估值是别人说的，不是钱）' },
      counter: { n: '看净资产', card: 'buqian', why: '估值看故事，净资产看还剩什么' }
    },
    {
      id: 'T15b', altOf: 'T15', ch: 5, main: false, rank: '小', name: '先记在工钱簿上',
      one: '纸不叫纸，记进「已发」那一栏就成了发过了',
      line: '先记上，钱回头补。',
      sign: '它在工钱簿那一栏里写下了一个数，笔迹很工整。你问钱呢，它指着那一栏说：写着呢。',
      human: '股权当工资最隐蔽的一步，是把纸记进「已发」栏。账上它确实发了——发的是期权不是现金。工资是工资，股权是赌注，两样混进同一栏，现金流缺口就被一行工整的字盖住了。账面干净，抽屉空空，房东和药铺可不认这一栏。',
      intent: { kind: 'energy', n: '先记上回头补', ic: '📒', en: 1, tx: '气势 −1（手里没钱，出不了牌）' },
      counter: { n: '要现钱', card: 'buqian', why: '工资是工资，股权是赌注，别混在一起' }
    },
    {
      id: 'T15c', altOf: 'T15', ch: 5, main: false, rank: '小', name: '一起入伙吧',
      one: '不发工钱了，改发「以后是一家人」',
      line: '别叫工钱了，算你入伙。',
      sign: '它把工钱簿合上，换了个新本子，在第一页写下你的名字，说这不是雇，是伙。',
      human: '这是股权当工资最软的一层皮：它不欠你钱了，它说你是合伙人。债主变成「一家人」，工钱变成股份——可房租、药钱、米缸都不认「一家人」。期权在兑现之前，就是一张画着饼的纸，换不来今天的任何东西。',
      intent: { kind: 'energy', n: '算你入伙', ic: '🤝', en: 1, tx: '气势 −1（手里没钱，出不了牌）' },
      counter: { n: '要现钱', card: 'buqian', why: '工资是工资，股权是赌注，别混在一起' }
    }
  ,

    {
      id: 'T16b', altOf: 'T16', ch: 6, main: false, rank: '中', name: '先砍没活儿的那个',
      one: '表上没出货的那几个，看着最该砍',
      line: '先砍手上没活的，不影响出货。',
      sign: '它把考勤表翻到最后一页，指指那几个空着的名字：这些人这个月没出过货。',
      human: '它砍的是表上「没出货」的人。可那几个人不出货，是因为客户点名要他们接别的单——账记在别人名下，人却把客户带走了。',
      intent: { kind: 'heavy', n: '先砍没活儿的那个', ic: '🪓', pct: 8, cred: 4, tx: '现金 −8%、信用 −4（客户跟着人走）' },
      counter: { n: '先算客户', card: 'suankehu', why: '先算谁在带客户，再决定砍谁' }
    },
    {
      id: 'T16c', altOf: 'T16', ch: 6, main: false, rank: '中', name: '砍最贵的那个',
      one: '工钱最高的那个，看着最划算砍',
      line: '那个拿三串的，砍掉最省。',
      sign: '它把工钱表按从高到低排好，手指头停在第一行。',
      human: '它砍的是数字最大的那个人。可那一个人身上压着三条客户的线——他的三串工钱，是那三条线的钱。',
      intent: { kind: 'heavy', n: '砍最贵的那个', ic: '🪓', pct: 7, cred: 4, tx: '现金 −7%、信用 −4（客户跟着人走）' },
      counter: { n: '先算客户', card: 'suankehu', why: '先算谁在带客户，再决定砍谁' }
    },
    {
      id: 'T17b', altOf: 'T17', ch: 6, main: false, rank: '小', name: '以老带新',
      one: '「带着干」不要钱，可它占着老手的活',
      line: '让老手带着干，不用专门培训。',
      sign: '它把培训那一栏划掉，添了一行「以老带新」，没添钱。',
      human: '它没停培训，它把培训换了个不要钱的名字。老手本来就忙，带人就得停自己的活——那笔账没写出来，可每天都有一份产出替它付钱。',
      intent: { kind: 'thin', n: '以老带新', ic: '🪜', mult: 0.75, dur: 2, tx: '你的伤害 −25%（不熟的手，干得慢）' },
      counter: { n: '算返工', card: 'suankehu', why: '返工一次的成本，够培训十次' }
    },
    {
      id: 'T17c', altOf: 'T17', ch: 6, main: false, rank: '小', name: '等淡季再说',
      one: '「等忙完再说」，就是永远不说',
      line: '现在忙，等淡季再培训。',
      sign: '它把培训的日子往日历后头挪了一格，又挪了一格。',
      human: '它每次都挪一格。旺季等淡季，淡季等开春，开春又是新旺季——教人的事，永远排在下一页。',
      intent: { kind: 'thin', n: '等淡季再说', ic: '📅', mult: 0.8, dur: 2, tx: '你的伤害 −20%（不熟的手，干得慢）' },
      counter: { n: '算返工', card: 'suankehu', why: '返工一次的成本，够培训十次' }
    },
    {
      id: 'T18b', altOf: 'T18', ch: 6, main: false, rank: '小', name: '做好了再补',
      one: '「另议」那一格，永远是空的',
      line: '先按单算，做好了月底再补你。',
      sign: '它在那张纸上留了一格空的，写着「另议」。',
      human: '它用那一格换你先把死工钱签出去——下个月翻开，那格还是空的。盼头不进抽屉，进抽屉的只有少给的那串。',
      intent: { kind: 'discard', n: '做好了再补', ic: '⚖️', discard: 1, tx: '随机弃 1 张牌（人心跟着单子走了）' },
      counter: { n: '留底薪', card: 'suankehu', why: '底薪是安全感，提成是动力，缺一个都留不住人' }
    },
    {
      id: 'T18c', altOf: 'T18', ch: 6, main: false, rank: '小', name: '街上都这么干',
      one: '整条街都改了，不等于这个坑变浅了',
      line: '这条街现在都按单算，就你还发死工钱。',
      sign: '它把整条街的铺子挨个指了一遍，每一家门口都贴着一样的纸。',
      human: '它说的是真的：整条街都改了。可大家一起掉进去的坑，不会因为有二十个人就变浅——别人也在走，不是你该走的理由。',
      intent: { kind: 'discard', n: '街上都这么干', ic: '⚖️', discard: 1, tx: '随机弃 1 张牌（人心跟着单子走了）' },
      counter: { n: '留底薪', card: 'suankehu', why: '底薪是安全感，提成是动力，缺一个都留不住人' }
    }
  ,

    {
      id: 'T19b', altOf: 'T19', ch: 7, main: false, rank: '中', name: '给你看的那本',
      one: '账越工整，越像专门写给别人看的',
      line: '这本您放心，一笔不差。',
      sign: '它把一本账簿推过来。页页工整，连墨都没洇。它用指尖点了点封皮。',
      human: '真账不会这么好看——做买卖总有抹零、有赊账、有对不上的角。它把那些角全磨平了。磨平的那本，是专门给人看的；真那本，它不往外拿。',
      intent: { kind: 'cred', n: '这本是干净的', ic: '📒', pct: 4, cred: 9, tx: '现金 −4%、信用 −9（给人看的账太整齐）' },
      counter: { n: '只留一本', card: 'zhiliuyi', why: '账就记一本，真的那本经得起从头翻' }
    },
    {
      id: 'T19c', altOf: 'T19', ch: 7, main: false, rank: '中', name: '真账在里屋',
      one: '有两本账的人，总有一本不敢往外拿',
      line: '外头这本您随便翻，里头那本才是流水。',
      sign: '它让你翻桌上这本，手肘却一直挡着身后的柜子。你伸手，它就把身子挪过去一点。',
      human: '它挡的不是柜子，是另一本账。桌上那本给它看，柜里那本才是真的。两本一旦被翻出来，就不是「记错了」那么简单——是明明记了，却装没记。',
      intent: { kind: 'cred', n: '真账在里屋', ic: '🚪', pct: 4, cred: 8, tx: '现金 −4%、信用 −8（藏起的那本被翻出来）' },
      counter: { n: '只留一本', card: 'zhiliuyi', why: '账就记一本，真的那本经得起从头翻' }
    },
    {
      id: 'T20b', altOf: 'T20', ch: 7, main: false, rank: '中', name: '三样都齐了',
      one: '合同、票据、钱三样全对上，反而最不对',
      line: '您看，合同、纸、钱，三样一笔不差。',
      sign: '它把三张纸并排摆好。日期、数目、名字，三张纸上一字不差，连墨色都是新的。',
      human: '真的生意，钱总比合同晚几天，纸总比钱早一步。三样同一天、同一个数，是有人照着一份样子填出来的——买张纸把本钱冲平，三条线从此拧在一起。',
      intent: { kind: 'seed', n: '三样都齐', ic: '🧾', pct: 4, cred: 9, tx: '现金 −4%、信用 −9（三样对得太齐，露了馅）' },
      counter: { n: '只留一本', card: 'zhiliuyi', why: '账就记一本，真的那本经得起从头翻' }
    },
    {
      id: 'T20c', altOf: 'T20', ch: 7, main: false, rank: '中', name: '借一张纸',
      one: '别人家的票据，填你家的本钱',
      line: '就借这张纸冲一下，下月还你。',
      sign: '它递过来一张纸，纸角上印着别的铺子的名字。它用指头盖住那几个字，冲你笑。',
      human: '纸是真的，可它是别家的。拿别家的纸填你家的本钱，账上就多了一条不属于你的线。查起来，顺着这条线，一步就摸到你。',
      intent: { kind: 'seed', n: '借张纸用用', ic: '📄', pct: 4, cred: 8, tx: '现金 −4%、信用 −8（顺着别家的纸查到你）' },
      counter: { n: '只留一本', card: 'zhiliuyi', why: '账就记一本，真的那本经得起从头翻' }
    },
    {
      id: 'T21b', altOf: 'T21', ch: 7, main: false, rank: '小', name: '大家都这么写',
      one: '十行一样的数，比十行不同的数更扎眼',
      line: '这条街都按最低的写，我们又不是头一个。',
      sign: '它把工资表推过来。十行工钱，十行都是同一个数，连小数点都站得一样齐。',
      human: '真发出去的工钱有零有整。十个人写成一个数，不是省出来的，是按同一条线压出来的——按最低记，省下的是账上的数，欠下的是往后的钱。',
      intent: { kind: 'seed', n: '都按最低写', ic: '📋', pct: 4, cred: 8, tx: '现金 −4%、信用 −8（工资表十行一个数）' },
      counter: { n: '只留一本', card: 'zhiliuyi', why: '账就记一本，真的那本经得起从头翻' }
    },
    {
      id: 'T21c', altOf: 'T21', ch: 7, main: false, rank: '小', name: '签个字而已',
      one: '替人签一次，名字就再也拿不回来',
      line: '就替她签一笔，她回头补上。',
      sign: '它把一支笔递过去，指着一张旧纸的末尾。那处空着，只等一个名字。',
      human: '签下去那一刻，这笔账就从别人身上挪到了签字人身上。名字一落纸，谁欠的都不重要了——旧账名册，只认签名。',
      intent: { kind: 'seed', n: '签个字而已', ic: '🖊️', pct: 4, cred: 8, tx: '现金 −4%、信用 −8（签名落到你头上）' },
      counter: { n: '只留一本', card: 'zhiliuyi', why: '账就记一本，真的那本经得起从头翻' }
    }
  ,

    {
      id: 'T22b', altOf: 'T22', ch: 8, main: false, rank: '中', name: '只看那个总数',
      one: '一个总数，比十笔明细更好看，也更会骗人',
      line: '光看这个数就够了。',
      sign: '它把一沓账推到你面前，只露出最上面那个总数，下面的全压住了。',
      human: '一页上的总数好看，是因为它把「还没到账的那部分」也记了进去。你看不见明细，就分不出哪些是钱、哪些是白条。',
      intent: { kind: 'dot', n: '光看这个数', ic: '📊', pct: 4, dur: 3, tx: '每回合现金 −4%（赚的是还没到账的数）' },
      counter: { n: '看三张表', card: 'sanzhang', why: '把总数拆回明细，才知道哪笔进了抽屉' }
    },
    {
      id: 'T22c', altOf: 'T22', ch: 8, main: false, rank: '中', name: '去年的好账',
      one: '去年的好账，填不了今年的抽屉',
      line: '你看去年，我们赚得更多。',
      sign: '它翻出一本旧账，指着中间一页：你看，那年多好。',
      human: '旧账上的数再漂亮，也是去年的。抽屉是今年的——拿去年的账撑今天的门面，跟拿旧地图找新路一样。',
      intent: { kind: 'dot', n: '看去年的账', ic: '📅', pct: 5, dur: 3, tx: '每回合现金 −5%（拿旧账撑今天的门面）' },
      counter: { n: '看三张表', card: 'sanzhang', why: '今年的账，要对今年的抽屉' }
    },
    {
      id: 'T23b', altOf: 'T23', ch: 8, main: false, rank: '中', name: '买个名头',
      one: '招牌是买来的，钱是付出去的',
      line: '这块牌子，千金难换。',
      sign: '它指给你看一块新擦亮的招牌，说：这块牌子，千金难换。',
      human: '招牌是买来的，钱是付出去的。牌子亮不亮，跟它能不能生出现钱，是两回事——招牌不能当饭吃。',
      intent: { kind: 'heavy', n: '买个名头', ic: '🪧', pct: 8, tx: '现金 −8%（买名头的钱，认亏时一次掉）' },
      counter: { n: '算减值', card: 'sanzhang', why: '名头生不生钱，要看它每年能不能拿出真金白银' }
    },
    {
      id: 'T23c', altOf: 'T23', ch: 8, main: false, rank: '中', name: '先占个坑',
      one: '占住位置，不等于收到钱',
      line: '这块地，以后整条街都得从这儿过。',
      sign: '它把一枚钉子敲进墙里，说：这块地，以后整条街都得从这儿过。',
      human: '占住位置不等于收到钱。多付的那笔，得等真有人从这儿过、真掏了钱，才算回来。',
      intent: { kind: 'heavy', n: '先占个坑', ic: '📌', pct: 8, tx: '现金 −8%（占坑的钱，认亏时一次掉）' },
      counter: { n: '算减值', card: 'sanzhang', why: '「以后」还没来，多付的就是账上的风险' }
    },
    {
      id: 'T24b', altOf: 'T24', ch: 8, main: false, rank: '小', name: '内部消化',
      one: '货没出这条街，钱没进这个门',
      line: '这批货，我们内部消化了。',
      sign: '它把一箱货从这间铺子搬到隔壁，回来就在账上记了一笔「卖出」。',
      human: '货没出这条街，钱没进这个门。搬一次，账上多一笔；搬十次，城里还是那些货、那些钱。',
      intent: { kind: 'grow', n: '内部消化', ic: '📦', pct: 2, dur: 2, tx: '它每回合回血 2%（货在自家门里转，钱没进来）' },
      counter: { n: '看外部单', card: 'sanzhang', why: '只有外面的人愿意付的钱，才算真的收入' }
    },
    {
      id: 'T24c', altOf: 'T24', ch: 8, main: false, rank: '小', name: '左右手抬价',
      one: '两个自己人喊的价，喊不出真的收入',
      line: '你看，又有人出更高的价了。',
      sign: '它让甲喊一个价，乙立刻跟一个更高的，来回喊了几轮，账上的价就翻了番。',
      human: '两个价都是自己人喊的，没有一个外面的钱进来。喊上去的是数字，不是收入。',
      intent: { kind: 'grow', n: '左右手抬价', ic: '🙌', pct: 2, dur: 2, tx: '它每回合回血 2%（价是自家喊的，钱没进来）' },
      counter: { n: '看外部单', card: 'sanzhang', why: '真正的涨价，得有外面的人真金白银地接' }
    },


  {
    id: 'T25', ch: 9, main: true, rank: '大', name: '空口入股',
    one: '他答应的钱，不在你抽屉里',
    line: '我先认三成，钱分三期到。',
    form: '一张墨还没干的入股书，三百串写得很大，旁边空着三格「已到」',
    sign: '他把入股书推过来，上头写着三百串，落笔的墨还湿着。抽屉里，只多了一百串。',
    human: '入股书上写三百串，抽屉里到了一百串。按三百串给他算三成股，等于用一百串的钱买走三成的铺子——剩下那两百串，只是他一句话。认下来的股，得按真到账的钱算。',
    hint: '他答应出的钱，和你手上有的钱，是同一个数吗？',
    intent: { kind: 'heavy', n: '按认缴分股', ic: '📜', pct: 6, tx: '现金 −6%（按他答应的数分股，付的是你铺子的价）' },
    counter: { n: '看抽屉', card: 'chouti', why: '股比只认抽屉里真到的那笔，认缴的部分不算' }
  },
  {
    id: 'T26', ch: 9, main: true, rank: '大', name: '先回本',
    one: '「先回本」排在所有人前面',
    line: '我的本钱先退，剩下的咱们再分。',
    form: '一纸分红方案，头一行被朱笔圈了个圈',
    sign: '他念分红方案，头一句是「我的本钱先退」，念得很轻，像这是天经地义的事。',
    human: '「先回本」写进合同，他的钱就排在你所有股东前面，也排在补货款前面。铺子刚赚一点，先把他本钱抽走，剩下的才轮到进货和工钱——这不是分红，是一笔不用付利息的借款。',
    hint: '第一笔钱先给谁，决定这笔钱是分红，还是抽你的周转。',
    intent: { kind: 'dot', n: '先回本', ic: '🔁', pct: 3, dur: 3, tx: '每回合现金 −3%，不破就一直抽' },
    counter: { n: '看抽屉', card: 'chouti', why: '分红之前先留够补货和工钱，剩下的才是能分的' }
  },
  {
    id: 'T27', ch: 9, main: true, rank: '大', name: '退股抽血',
    one: '股东要走，拿走的是现钱',
    line: '我不干了，按现在的价把我的退给我。',
    form: '一张退股申请，边角被指头捏得发软，日期写着「明日」',
    sign: '他把退股申请放下，说按现在的价退，一分不能少，明天就要现钱。',
    human: '退股不是把账上的数划掉，是从抽屉里拿现钱走。铺子正靠这批货周转，一下抽走三成现金，货进不来、工钱发不出——铺子不是不赚钱，是被抽干了。',
    hint: '他要退的那笔，是账上写着的一个数，还是抽屉里得真拿出去的钱？',
    intent: { kind: 'insta', n: '一次性退股', ic: '💸', pct: 8, tx: '现金 −8%（退股本钱一次抽走，周转直接断）' },
    counter: { n: '看抽屉', card: 'chouti', why: '退股的钱得分期付，一次抽走会把铺子的周转抽断' }
  },

  {
    id: 'T25b', altOf: 'T25', ch: 9, main: false, rank: '中', name: '分期入股',
    one: '说好的分期，前两期没到',
    line: '钱分三期打，股先按全额算。',
    form: '一张入股书，三期的小格只填了头一格',
    sign: '他指着入股书上三期的小格：股先按全额算，钱我慢慢打。',
    human: '三期只到了第一期，股却按全额给。等于他拿三分之一的钱，拿走三成的铺子——后两期什么时候到，全看他心情。',
    hint: '股按全额算的时候，钱到了几成？',
    intent: { kind: 'heavy', n: '分期入股', ic: '📜', pct: 5, tx: '现金 −5%（股给足了，钱没到齐）' },
    counter: { n: '看抽屉', card: 'chouti', why: '到一期算一期，没到的部分不占股' }
  },
  {
    id: 'T25c', altOf: 'T25', ch: 9, main: false, rank: '中', name: '先挂账后补钱',
    one: '「记我账上」，账上不带钱',
    line: '先记我账上，月底一起补。',
    form: '账页上一行「周记入股·待补」，后面空着',
    sign: '他伸手在账上写下一行「待补」，说月底一起补，股先算他的。',
    human: '账上写一行「待补」，铺子的股就分出去了，抽屉里一文没多。等到月底，他可以说生意不好、再宽限几天——股已经在他手里了，钱还在他嘴里。',
    hint: '「待补」两个字，能拿去进货吗？',
    intent: { kind: 'grow', n: '先挂账', ic: '📝', pct: 2, dur: 2, tx: '它每回合回血 2%（股分出去了，钱没进来）' },
    counter: { n: '看抽屉', card: 'chouti', why: '钱没进抽屉，股就先别分' }
  },
  {
    id: 'T26b', altOf: 'T26', ch: 9, main: false, rank: '中', name: '先分红后补货',
    one: '货架空着，红利先分了',
    line: '赚了就分，别攒着。',
    form: '一张分红单，压在空货架的照片上',
    sign: '他把分红单拍在桌上：赚了就分，攒着做什么。货架第二层是空的。',
    human: '钱先分掉，货就没钱进。货架空三天，客人就走了，走了不回来。分红的钱是「赚完还能剩的钱」，不是「进货的钱」。',
    hint: '这一笔分完，明天开门拿什么进货？',
    intent: { kind: 'thin', n: '先分红', ic: '🪙', pct: 4, tx: '现金 −4%（钱分了，货进不来）' },
    counter: { n: '看抽屉', card: 'chouti', why: '分之前先扣掉下一轮进货的钱' }
  },
  {
    id: 'T26c', altOf: 'T26', ch: 9, main: false, rank: '中', name: '工钱算分红',
    one: '他在铺子里干活，工钱记成红利',
    line: '我的工钱不发了，记成分红。',
    form: '一张自己写的条子，「工钱」两字被划掉改成「红利」',
    sign: '他把条子上「工钱」两个字划掉，改成「红利」，说这样铺子账上好看。',
    human: '工钱是开门就得付的成本，红利是赚完才有的分配。把工钱记成红利，账上利润凭空变高，可下一轮进货的钱，还是被这一笔拿走了——名字换了，钱一样出门。',
    hint: '改的是名字，还是出门的钱？',
    intent: { kind: 'dot', n: '工钱转分红', ic: '🔁', pct: 2, dur: 3, tx: '每回合现金 −2%（换个名目，钱照走）' },
    counter: { n: '看抽屉', card: 'chouti', why: '工钱归成本、红利归分配，两本账不许混' }
  },
  {
    id: 'T27b', altOf: 'T27', ch: 9, main: false, rank: '中', name: '按账面退',
    one: '按账上那个数退，抽屉得掏空',
    line: '账上写我占三成，那就按三成退现钱。',
    form: '一张账页，三成那一栏被指甲掐出了印',
    sign: '他指着账上三成那一栏：这是我的，按这个数退现钱，今天就要。',
    human: '账上三成是「值多少」，抽屉里的钱是「有多少」。按账面退现钱，等于让铺子把值钱的东西当场换成钱给他——货要贱卖，账要断。',
    hint: '账上写着三成，抽屉里真有那三成的现钱吗？',
    intent: { kind: 'heavy', n: '按账面退', ic: '💸', pct: 7, tx: '现金 −7%（按账面折现，货得贱卖）' },
    counter: { n: '看抽屉', card: 'chouti', why: '退股按约定的期数给，不按账面一次折现' }
  },
  {
    id: 'T27c', altOf: 'T27', ch: 9, main: false, rank: '中', name: '退股不分期',
    one: '合同里没写「退股怎么退」',
    line: '合同上没写这条，那就是我现在说了算。',
    form: '一纸合同，翻到最后一页，没有一条写「退股」',
    sign: '他把合同翻到最后，摊手：没写退股这一条，那就按我说的来。',
    human: '合同里没写退出机制，出事那天就只能由出钱多、嗓门大的人定规矩。真正要写在纸上的不是「我们关系好」，是「谁要走的时候，钱怎么给、给几期」。',
    hint: '纸上没写的那一条，出事那天由谁说了算？',
    intent: { kind: 'discard', n: '没有退出条款', ic: '📄', discard: 2, tx: '随机弃 2 张牌（规矩没写，只能临时听他的）' },
    counter: { n: '看抽屉', card: 'chouti', why: '退出机制要在合伙那天就写进合同' }
  }
];



function trapsOfChapter(ch) {
  return TRAPS.filter(function (t) { return t.ch === ch; });
}
function trapById(id) {
  for (var i = 0; i < TRAPS.length; i++) if (TRAPS[i].id === id) return TRAPS[i];
  return null;
}

module.exports = {
  TRAPS: TRAPS,
  trapsOfChapter: trapsOfChapter, trapById: trapById
};

});

__def("lib/tutorial", function(module, exports, require){
var T = require('lib/traps');
var NIGHTS = require('lib/nights').NIGHTS;

var SETTINGS_KEY = 'lt-settings-v1';

var TEACH_NIGHTS = [1, 2, 3, 4, 5, 6];

function loadSettings() {
  try {
    var s = wx.getStorageSync(SETTINGS_KEY);
    return (s && typeof s === 'object') ? s : {};
  } catch (e) { return {}; }
}

function coachEnabled() {
  var v = loadSettings().coach;
  return !(v === 0 || v === false || v === '0');
}

function replayOf(night) {
  var n = Math.max(1, Math.min(NIGHTS.length, Math.round(Number(night) || 1)));
  var N = NIGHTS[n - 1] || {};
  var must = (N.mix && N.mix.must && N.mix.must[0]) || '';
  var t = T.trapById ? T.trapById(must) : null;
  if (t && t.one) return {
    night: n, trapId: t.id, tx: t.one,
    counter: (t.counter && t.counter.card) ? { n: t.counter.n || '', why: t.counter.why || '' } : null
  };
  return { night: n, trapId: '', tx: '' };
}

module.exports = {
  SETTINGS_KEY: SETTINGS_KEY,
  TEACH_NIGHTS: TEACH_NIGHTS,
  coachEnabled: coachEnabled,
  replayOf: replayOf
};

});

__def("lib/version", function(module, exports, require){
module.exports = {
  ver: '1.2.0',
  label: 'v1.2.0',
  build: '2026-11-29',
  name: '账簿小镇'
};

});

__def("lib/voice-map", function(module, exports, require){
var VOICE_MAP = {
  "home-l1": "/voice/home-l1.mp3",
  "home-l2": "/voice/home-l2.mp3",
  "intro0": "/voice/intro0.mp3",
  "intro1": "/voice/intro1.mp3",
  "intro2": "/voice/intro2.mp3",
  "n1-open-0": "/pkgGame/voice/n1-open-0.mp3",
  "n1-open-1": "/pkgGame/voice/n1-open-1.mp3",
  "n1-open-2": "/pkgGame/voice/n1-open-2.mp3",
  "n1-open-3": "/pkgGame/voice/n1-open-3.mp3",
  "n1-open-4": "/pkgGame/voice/n1-open-4.mp3",
  "n1-open-5": "/pkgGame/voice/n1-open-5.mp3",
  "n1-open-6": "/pkgGame/voice/n1-open-6.mp3",
  "n1-bet": "/pkgGame/voice/n1-bet.mp3",
  "n1-say": "/pkgGame/voice/n1-say.mp3",
  "n1-close-0": "/pkgGame/voice/n1-close-0.mp3",
  "n1-close-1": "/pkgGame/voice/n1-close-1.mp3",
  "n1-close-2": "/pkgGame/voice/n1-close-2.mp3",
  "n1-close-3": "/pkgGame/voice/n1-close-3.mp3",
  "n1-close-4": "/pkgGame/voice/n1-close-4.mp3",
  "n1-close-5": "/pkgGame/voice/n1-close-5.mp3",
  "n1-close-6": "/pkgGame/voice/n1-close-6.mp3",
  "n1-calm-0": "/pkgGame/voice/n1-calm-0.mp3",
  "n1-calm-1": "/pkgGame/voice/n1-calm-1.mp3",
  "n1-calm-2": "/pkgGame/voice/n1-calm-2.mp3",
  "n1-calm-3": "/pkgGame/voice/n1-calm-3.mp3",
  "n1-calm-4": "/pkgGame/voice/n1-calm-4.mp3",
  "n1-calm-5": "/pkgGame/voice/n1-calm-5.mp3",
  "n1-calm-6": "/pkgGame/voice/n1-calm-6.mp3",
  "n1-calm-7": "/pkgGame/voice/n1-calm-7.mp3",
  "n1-calm-8": "/pkgGame/voice/n1-calm-8.mp3",
  "n1-calm-9": "/pkgGame/voice/n1-calm-9.mp3",
  "n1-calm-10": "/pkgGame/voice/n1-calm-10.mp3",
  "n2-open-0": "/pkgGame/voice/n2-open-0.mp3",
  "n2-open-1": "/pkgGame/voice/n2-open-1.mp3",
  "n2-open-2": "/pkgGame/voice/n2-open-2.mp3",
  "n2-open-3": "/pkgGame/voice/n2-open-3.mp3",
  "n2-open-4": "/pkgGame/voice/n2-open-4.mp3",
  "n2-open-5": "/pkgGame/voice/n2-open-5.mp3",
  "n2-open-6": "/pkgGame/voice/n2-open-6.mp3",
  "n2-bet": "/pkgGame/voice/n2-bet.mp3",
  "n2-say": "/pkgGame/voice/n2-say.mp3",
  "n2-close-0": "/pkgGame/voice/n2-close-0.mp3",
  "n2-close-1": "/pkgGame/voice/n2-close-1.mp3",
  "n2-close-2": "/pkgGame/voice/n2-close-2.mp3",
  "n2-close-3": "/pkgGame/voice/n2-close-3.mp3",
  "n2-close-4": "/pkgGame/voice/n2-close-4.mp3",
  "n2-close-5": "/pkgGame/voice/n2-close-5.mp3",
  "n2-calm-0": "/pkgGame/voice/n2-calm-0.mp3",
  "n2-calm-1": "/pkgGame/voice/n2-calm-1.mp3",
  "n2-calm-2": "/pkgGame/voice/n2-calm-2.mp3",
  "n2-calm-3": "/pkgGame/voice/n2-calm-3.mp3",
  "n2-calm-4": "/pkgGame/voice/n2-calm-4.mp3",
  "n2-calm-5": "/pkgGame/voice/n2-calm-5.mp3",
  "n2-calm-6": "/pkgGame/voice/n2-calm-6.mp3",
  "n2-calm-7": "/pkgGame/voice/n2-calm-7.mp3",
  "n2-calm-8": "/pkgGame/voice/n2-calm-8.mp3",
  "n2-calm-9": "/pkgGame/voice/n2-calm-9.mp3",
  "n3-open-0": "/pkgGame/voice/n3-open-0.mp3",
  "n3-open-1": "/pkgGame/voice/n3-open-1.mp3",
  "n3-open-2": "/pkgGame/voice/n3-open-2.mp3",
  "n3-open-3": "/pkgGame/voice/n3-open-3.mp3",
  "n3-open-4": "/pkgGame/voice/n3-open-4.mp3",
  "n3-open-5": "/pkgGame/voice/n3-open-5.mp3",
  "n3-open-6": "/pkgGame/voice/n3-open-6.mp3",
  "n3-open-7": "/pkgGame/voice/n3-open-7.mp3",
  "n3-open-8": "/pkgGame/voice/n3-open-8.mp3",
  "n3-open-9": "/pkgGame/voice/n3-open-9.mp3",
  "n3-open-10": "/pkgGame/voice/n3-open-10.mp3",
  "n3-open-11": "/pkgGame/voice/n3-open-11.mp3",
  "n3-bet": "/pkgGame/voice/n3-bet.mp3",
  "n3-say": "/pkgGame/voice/n3-say.mp3",
  "n3-close-0": "/pkgGame/voice/n3-close-0.mp3",
  "n3-close-1": "/pkgGame/voice/n3-close-1.mp3",
  "n3-close-2": "/pkgGame/voice/n3-close-2.mp3",
  "n3-close-3": "/pkgGame/voice/n3-close-3.mp3",
  "n3-close-4": "/pkgGame/voice/n3-close-4.mp3",
  "n3-close-5": "/pkgGame/voice/n3-close-5.mp3",
  "n3-close-6": "/pkgGame/voice/n3-close-6.mp3",
  "n3-close-7": "/pkgGame/voice/n3-close-7.mp3",
  "n3-close-8": "/pkgGame/voice/n3-close-8.mp3",
  "n3-close-9": "/pkgGame/voice/n3-close-9.mp3",
  "n3-close-10": "/pkgGame/voice/n3-close-10.mp3",
  "n3-close-11": "/pkgGame/voice/n3-close-11.mp3",
  "n3-close-12": "/pkgGame/voice/n3-close-12.mp3",
  "n3-calm-0": "/pkgGame/voice/n3-calm-0.mp3",
  "n3-calm-1": "/pkgGame/voice/n3-calm-1.mp3",
  "n3-calm-2": "/pkgGame/voice/n3-calm-2.mp3",
  "n3-calm-3": "/pkgGame/voice/n3-calm-3.mp3",
  "n3-calm-4": "/pkgGame/voice/n3-calm-4.mp3",
  "n3-calm-5": "/pkgGame/voice/n3-calm-5.mp3",
  "n3-calm-6": "/pkgGame/voice/n3-calm-6.mp3",
  "n3-calm-7": "/pkgGame/voice/n3-calm-7.mp3",
  "n3-calm-8": "/pkgGame/voice/n3-calm-8.mp3",
  "n3-calm-9": "/pkgGame/voice/n3-calm-9.mp3",
  "n3-calm-10": "/pkgGame/voice/n3-calm-10.mp3",
  "n4-open-0": "/pkgGame/voice/n4-open-0.mp3",
  "n4-open-1": "/pkgGame/voice/n4-open-1.mp3",
  "n4-open-2": "/pkgGame/voice/n4-open-2.mp3",
  "n4-open-3": "/pkgGame/voice/n4-open-3.mp3",
  "n4-open-4": "/pkgGame/voice/n4-open-4.mp3",
  "n4-open-5": "/pkgGame/voice/n4-open-5.mp3",
  "n4-open-6": "/pkgGame/voice/n4-open-6.mp3",
  "n4-open-7": "/pkgGame/voice/n4-open-7.mp3",
  "n4-open-8": "/pkgGame/voice/n4-open-8.mp3",
  "n4-open-9": "/pkgGame/voice/n4-open-9.mp3",
  "n4-open-10": "/pkgGame/voice/n4-open-10.mp3",
  "n4-open-11": "/pkgGame/voice/n4-open-11.mp3",
  "n4-open-12": "/pkgGame/voice/n4-open-12.mp3",
  "n4-open-13": "/pkgGame/voice/n4-open-13.mp3",
  "n4-open-14": "/pkgGame/voice/n4-open-14.mp3",
  "n4-bet": "/pkgGame/voice/n4-bet.mp3",
  "n4-say": "/pkgGame/voice/n4-say.mp3",
  "n4-close-0": "/pkgGame/voice/n4-close-0.mp3",
  "n4-close-1": "/pkgGame/voice/n4-close-1.mp3",
  "n4-close-2": "/pkgGame/voice/n4-close-2.mp3",
  "n4-close-3": "/pkgGame/voice/n4-close-3.mp3",
  "n4-close-4": "/pkgGame/voice/n4-close-4.mp3",
  "n4-close-5": "/pkgGame/voice/n4-close-5.mp3",
  "n4-close-6": "/pkgGame/voice/n4-close-6.mp3",
  "n4-close-7": "/pkgGame/voice/n4-close-7.mp3",
  "n4-calm-0": "/pkgGame/voice/n4-calm-0.mp3",
  "n4-calm-1": "/pkgGame/voice/n4-calm-1.mp3",
  "n4-calm-2": "/pkgGame/voice/n4-calm-2.mp3",
  "n4-calm-3": "/pkgGame/voice/n4-calm-3.mp3",
  "n4-calm-4": "/pkgGame/voice/n4-calm-4.mp3",
  "n4-calm-5": "/pkgGame/voice/n4-calm-5.mp3",
  "n4-calm-6": "/pkgGame/voice/n4-calm-6.mp3",
  "n4-calm-7": "/pkgGame/voice/n4-calm-7.mp3",
  "n4-calm-8": "/pkgGame/voice/n4-calm-8.mp3",
  "n4-calm-9": "/pkgGame/voice/n4-calm-9.mp3",
  "n5-open-0": "/pkgGame/voice/n5-open-0.mp3",
  "n5-open-1": "/pkgGame/voice/n5-open-1.mp3",
  "n5-open-2": "/pkgGame/voice/n5-open-2.mp3",
  "n5-open-3": "/pkgGame/voice/n5-open-3.mp3",
  "n5-open-4": "/pkgGame/voice/n5-open-4.mp3",
  "n5-open-5": "/pkgGame/voice/n5-open-5.mp3",
  "n5-open-6": "/pkgGame/voice/n5-open-6.mp3",
  "n5-open-7": "/pkgGame/voice/n5-open-7.mp3",
  "n5-open-8": "/pkgGame/voice/n5-open-8.mp3",
  "n5-open-9": "/pkgGame/voice/n5-open-9.mp3",
  "n5-open-10": "/pkgGame/voice/n5-open-10.mp3",
  "n5-open-11": "/pkgGame/voice/n5-open-11.mp3",
  "n5-open-12": "/pkgGame/voice/n5-open-12.mp3",
  "n5-bet": "/pkgGame/voice/n5-bet.mp3",
  "n5-say": "/pkgGame/voice/n5-say.mp3",
  "n5-close-0": "/pkgGame/voice/n5-close-0.mp3",
  "n5-close-1": "/pkgGame/voice/n5-close-1.mp3",
  "n5-close-2": "/pkgGame/voice/n5-close-2.mp3",
  "n5-close-3": "/pkgGame/voice/n5-close-3.mp3",
  "n5-close-4": "/pkgGame/voice/n5-close-4.mp3",
  "n5-calm-0": "/pkgGame/voice/n5-calm-0.mp3",
  "n5-calm-1": "/pkgGame/voice/n5-calm-1.mp3",
  "n5-calm-2": "/pkgGame/voice/n5-calm-2.mp3",
  "n5-calm-3": "/pkgGame/voice/n5-calm-3.mp3",
  "n5-calm-4": "/pkgGame/voice/n5-calm-4.mp3",
  "n5-calm-5": "/pkgGame/voice/n5-calm-5.mp3",
  "n5-calm-6": "/pkgGame/voice/n5-calm-6.mp3",
  "n5-calm-7": "/pkgGame/voice/n5-calm-7.mp3",
  "n6-open-0": "/pkgGame/voice/n6-open-0.mp3",
  "n6-open-1": "/pkgGame/voice/n6-open-1.mp3",
  "n6-open-2": "/pkgGame/voice/n6-open-2.mp3",
  "n6-open-3": "/pkgGame/voice/n6-open-3.mp3",
  "n6-open-4": "/pkgGame/voice/n6-open-4.mp3",
  "n6-open-5": "/pkgGame/voice/n6-open-5.mp3",
  "n6-open-6": "/pkgGame/voice/n6-open-6.mp3",
  "n6-open-7": "/pkgGame/voice/n6-open-7.mp3",
  "n6-open-8": "/pkgGame/voice/n6-open-8.mp3",
  "n6-open-9": "/pkgGame/voice/n6-open-9.mp3",
  "n6-open-10": "/pkgGame/voice/n6-open-10.mp3",
  "n6-open-11": "/pkgGame/voice/n6-open-11.mp3",
  "n6-open-12": "/pkgGame/voice/n6-open-12.mp3",
  "n6-open-13": "/pkgGame/voice/n6-open-13.mp3",
  "n6-open-14": "/pkgGame/voice/n6-open-14.mp3",
  "n6-bet": "/pkgGame/voice/n6-bet.mp3",
  "n6-say": "/pkgGame/voice/n6-say.mp3",
  "n6-close-0": "/pkgGame/voice/n6-close-0.mp3",
  "n6-close-1": "/pkgGame/voice/n6-close-1.mp3",
  "n6-close-2": "/pkgGame/voice/n6-close-2.mp3",
  "n6-close-3": "/pkgGame/voice/n6-close-3.mp3",
  "n6-close-4": "/pkgGame/voice/n6-close-4.mp3",
  "n6-close-5": "/pkgGame/voice/n6-close-5.mp3",
  "n6-close-6": "/pkgGame/voice/n6-close-6.mp3",
  "n6-close-7": "/pkgGame/voice/n6-close-7.mp3",
  "n6-close-8": "/pkgGame/voice/n6-close-8.mp3",
  "n6-close-9": "/pkgGame/voice/n6-close-9.mp3",
  "n6-close-10": "/pkgGame/voice/n6-close-10.mp3",
  "n6-close-11": "/pkgGame/voice/n6-close-11.mp3",
  "n6-close-12": "/pkgGame/voice/n6-close-12.mp3",
  "n6-close-13": "/pkgGame/voice/n6-close-13.mp3",
  "n6-close-14": "/pkgGame/voice/n6-close-14.mp3",
  "n6-close-15": "/pkgGame/voice/n6-close-15.mp3",
  "n6-close-16": "/pkgGame/voice/n6-close-16.mp3",
  "n6-close-17": "/pkgGame/voice/n6-close-17.mp3",
  "n6-calm-0": "/pkgGame/voice/n6-calm-0.mp3",
  "n6-calm-1": "/pkgGame/voice/n6-calm-1.mp3",
  "n6-calm-2": "/pkgGame/voice/n6-calm-2.mp3",
  "n6-calm-3": "/pkgGame/voice/n6-calm-3.mp3",
  "n6-calm-4": "/pkgGame/voice/n6-calm-4.mp3",
  "n6-calm-5": "/pkgGame/voice/n6-calm-5.mp3",
  "n7-open-0": "/pkgGame/voice/n7-open-0.mp3",
  "n7-open-1": "/pkgGame/voice/n7-open-1.mp3",
  "n7-open-2": "/pkgGame/voice/n7-open-2.mp3",
  "n7-open-3": "/pkgGame/voice/n7-open-3.mp3",
  "n7-open-4": "/pkgGame/voice/n7-open-4.mp3",
  "n7-open-5": "/pkgGame/voice/n7-open-5.mp3",
  "n7-open-6": "/pkgGame/voice/n7-open-6.mp3",
  "n7-open-7": "/pkgGame/voice/n7-open-7.mp3",
  "n7-open-8": "/pkgGame/voice/n7-open-8.mp3",
  "n7-open-9": "/pkgGame/voice/n7-open-9.mp3",
  "n7-open-10": "/pkgGame/voice/n7-open-10.mp3",
  "n7-open-11": "/pkgGame/voice/n7-open-11.mp3",
  "n7-open-12": "/pkgGame/voice/n7-open-12.mp3",
  "n7-open-13": "/pkgGame/voice/n7-open-13.mp3",
  "n7-open-14": "/pkgGame/voice/n7-open-14.mp3",
  "n7-open-15": "/pkgGame/voice/n7-open-15.mp3",
  "n7-open-16": "/pkgGame/voice/n7-open-16.mp3",
  "n7-open-17": "/pkgGame/voice/n7-open-17.mp3",
  "n7-open-18": "/pkgGame/voice/n7-open-18.mp3",
  "n7-open-19": "/pkgGame/voice/n7-open-19.mp3",
  "n7-open-20": "/pkgGame/voice/n7-open-20.mp3",
  "n7-bet": "/pkgGame/voice/n7-bet.mp3",
  "n7-say": "/pkgGame/voice/n7-say.mp3",
  "n7-close-0": "/pkgGame/voice/n7-close-0.mp3",
  "n7-close-1": "/pkgGame/voice/n7-close-1.mp3",
  "n7-close-2": "/pkgGame/voice/n7-close-2.mp3",
  "n7-close-3": "/pkgGame/voice/n7-close-3.mp3",
  "n7-close-4": "/pkgGame/voice/n7-close-4.mp3",
  "n7-close-5": "/pkgGame/voice/n7-close-5.mp3",
  "n7-close-6": "/pkgGame/voice/n7-close-6.mp3",
  "n7-calm-0": "/pkgGame/voice/n7-calm-0.mp3",
  "n7-calm-1": "/pkgGame/voice/n7-calm-1.mp3",
  "n7-calm-2": "/pkgGame/voice/n7-calm-2.mp3",
  "n7-calm-3": "/pkgGame/voice/n7-calm-3.mp3",
  "n7-calm-4": "/pkgGame/voice/n7-calm-4.mp3",
  "n7-calm-5": "/pkgGame/voice/n7-calm-5.mp3",
  "n7-calm-6": "/pkgGame/voice/n7-calm-6.mp3",
  "n7-calm-7": "/pkgGame/voice/n7-calm-7.mp3",
  "n7-calm-8": "/pkgGame/voice/n7-calm-8.mp3",
  "n7-calm-9": "/pkgGame/voice/n7-calm-9.mp3",
  "n7-calm-10": "/pkgGame/voice/n7-calm-10.mp3",
  "n8-open-0": "/pkgGame/voice/n8-open-0.mp3",
  "n8-open-1": "/pkgGame/voice/n8-open-1.mp3",
  "n8-open-2": "/pkgGame/voice/n8-open-2.mp3",
  "n8-open-3": "/pkgGame/voice/n8-open-3.mp3",
  "n8-open-4": "/pkgGame/voice/n8-open-4.mp3",
  "n8-open-5": "/pkgGame/voice/n8-open-5.mp3",
  "n8-open-6": "/pkgGame/voice/n8-open-6.mp3",
  "n8-open-7": "/pkgGame/voice/n8-open-7.mp3",
  "n8-open-8": "/pkgGame/voice/n8-open-8.mp3",
  "n8-open-9": "/pkgGame/voice/n8-open-9.mp3",
  "n8-open-10": "/pkgGame/voice/n8-open-10.mp3",
  "n8-open-11": "/pkgGame/voice/n8-open-11.mp3",
  "n8-open-12": "/pkgGame/voice/n8-open-12.mp3",
  "n8-open-13": "/pkgGame/voice/n8-open-13.mp3",
  "n8-open-14": "/pkgGame/voice/n8-open-14.mp3",
  "n8-bet": "/pkgGame/voice/n8-bet.mp3",
  "n8-say": "/pkgGame/voice/n8-say.mp3",
  "n8-close-0": "/pkgGame/voice/n8-close-0.mp3",
  "n8-close-1": "/pkgGame/voice/n8-close-1.mp3",
  "n8-close-2": "/pkgGame/voice/n8-close-2.mp3",
  "n8-close-3": "/pkgGame/voice/n8-close-3.mp3",
  "n8-close-4": "/pkgGame/voice/n8-close-4.mp3",
  "n8-close-5": "/pkgGame/voice/n8-close-5.mp3",
  "n8-close-6": "/pkgGame/voice/n8-close-6.mp3",
  "n8-close-7": "/pkgGame/voice/n8-close-7.mp3",
  "n8-close-8": "/pkgGame/voice/n8-close-8.mp3",
  "n8-calm-0": "/pkgGame/voice/n8-calm-0.mp3",
  "n8-calm-1": "/pkgGame/voice/n8-calm-1.mp3",
  "n8-calm-2": "/pkgGame/voice/n8-calm-2.mp3",
  "n8-calm-3": "/pkgGame/voice/n8-calm-3.mp3",
  "n8-calm-4": "/pkgGame/voice/n8-calm-4.mp3",
  "n8-calm-5": "/pkgGame/voice/n8-calm-5.mp3",
  "n8-calm-6": "/pkgGame/voice/n8-calm-6.mp3",
  "n8-calm-7": "/pkgGame/voice/n8-calm-7.mp3",
  "n8-calm-8": "/pkgGame/voice/n8-calm-8.mp3",
  "n8-calm-9": "/pkgGame/voice/n8-calm-9.mp3",
  "n8-calm-10": "/pkgGame/voice/n8-calm-10.mp3",
  "n9-open-0": "/pkgGame/voice/n9-open-0.mp3",
  "n9-open-1": "/pkgGame/voice/n9-open-1.mp3",
  "n9-open-2": "/pkgGame/voice/n9-open-2.mp3",
  "n9-open-3": "/pkgGame/voice/n9-open-3.mp3",
  "n9-open-4": "/pkgGame/voice/n9-open-4.mp3",
  "n9-open-5": "/pkgGame/voice/n9-open-5.mp3",
  "n9-open-6": "/pkgGame/voice/n9-open-6.mp3",
  "n9-open-7": "/pkgGame/voice/n9-open-7.mp3",
  "n9-open-8": "/pkgGame/voice/n9-open-8.mp3",
  "n9-open-9": "/pkgGame/voice/n9-open-9.mp3",
  "n9-open-10": "/pkgGame/voice/n9-open-10.mp3",
  "n9-open-11": "/pkgGame/voice/n9-open-11.mp3",
  "n9-open-12": "/pkgGame/voice/n9-open-12.mp3",
  "n9-open-13": "/pkgGame/voice/n9-open-13.mp3",
  "n9-open-14": "/pkgGame/voice/n9-open-14.mp3",
  "n9-bet": "/pkgGame/voice/n9-bet.mp3",
  "n9-say": "/pkgGame/voice/n9-say.mp3",
  "n9-close-0": "/pkgGame/voice/n9-close-0.mp3",
  "n9-close-1": "/pkgGame/voice/n9-close-1.mp3",
  "n9-close-2": "/pkgGame/voice/n9-close-2.mp3",
  "n9-close-3": "/pkgGame/voice/n9-close-3.mp3",
  "n9-close-4": "/pkgGame/voice/n9-close-4.mp3",
  "n9-close-5": "/pkgGame/voice/n9-close-5.mp3",
  "n9-close-6": "/pkgGame/voice/n9-close-6.mp3",
  "n9-close-7": "/pkgGame/voice/n9-close-7.mp3",
  "n9-close-8": "/pkgGame/voice/n9-close-8.mp3",
  "n9-close-9": "/pkgGame/voice/n9-close-9.mp3",
  "n9-close-10": "/pkgGame/voice/n9-close-10.mp3",
  "n9-close-11": "/pkgGame/voice/n9-close-11.mp3",
  "n9-close-12": "/pkgGame/voice/n9-close-12.mp3",
  "n9-close-13": "/pkgGame/voice/n9-close-13.mp3",
  "n9-calm-0": "/pkgGame/voice/n9-calm-0.mp3",
  "n9-calm-1": "/pkgGame/voice/n9-calm-1.mp3",
  "n9-calm-2": "/pkgGame/voice/n9-calm-2.mp3",
  "n9-calm-3": "/pkgGame/voice/n9-calm-3.mp3",
  "n9-calm-4": "/pkgGame/voice/n9-calm-4.mp3",
  "n9-calm-5": "/pkgGame/voice/n9-calm-5.mp3",
  "n9-calm-6": "/pkgGame/voice/n9-calm-6.mp3",
  "n9-calm-7": "/pkgGame/voice/n9-calm-7.mp3",
  "n9-calm-8": "/pkgGame/voice/n9-calm-8.mp3",
  "n10-open-0": "/pkgGame/voice/n10-open-0.mp3",
  "n10-open-1": "/pkgGame/voice/n10-open-1.mp3",
  "n10-open-2": "/pkgGame/voice/n10-open-2.mp3",
  "n10-open-3": "/pkgGame/voice/n10-open-3.mp3",
  "n10-open-4": "/pkgGame/voice/n10-open-4.mp3",
  "n10-open-5": "/pkgGame/voice/n10-open-5.mp3",
  "n10-open-6": "/pkgGame/voice/n10-open-6.mp3",
  "n10-open-7": "/pkgGame/voice/n10-open-7.mp3",
  "n10-open-8": "/pkgGame/voice/n10-open-8.mp3",
  "n10-open-9": "/pkgGame/voice/n10-open-9.mp3",
  "n10-open-10": "/pkgGame/voice/n10-open-10.mp3",
  "n10-open-11": "/pkgGame/voice/n10-open-11.mp3",
  "n10-open-12": "/pkgGame/voice/n10-open-12.mp3",
  "n10-open-13": "/pkgGame/voice/n10-open-13.mp3",
  "n10-open-14": "/pkgGame/voice/n10-open-14.mp3",
  "n10-open-15": "/pkgGame/voice/n10-open-15.mp3",
  "n10-bet": "/pkgGame/voice/n10-bet.mp3",
  "n10-say": "/pkgGame/voice/n10-say.mp3",
  "n10-close-0": "/pkgGame/voice/n10-close-0.mp3",
  "n10-close-1": "/pkgGame/voice/n10-close-1.mp3",
  "n10-close-2": "/pkgGame/voice/n10-close-2.mp3",
  "n10-close-3": "/pkgGame/voice/n10-close-3.mp3",
  "n10-close-4": "/pkgGame/voice/n10-close-4.mp3",
  "n10-close-5": "/pkgGame/voice/n10-close-5.mp3",
  "n10-close-6": "/pkgGame/voice/n10-close-6.mp3",
  "n10-close-7": "/pkgGame/voice/n10-close-7.mp3",
  "n10-close-8": "/pkgGame/voice/n10-close-8.mp3",
  "n10-close-9": "/pkgGame/voice/n10-close-9.mp3",
  "n10-close-10": "/pkgGame/voice/n10-close-10.mp3",
  "n10-calm-0": "/pkgGame/voice/n10-calm-0.mp3",
  "n10-calm-1": "/pkgGame/voice/n10-calm-1.mp3",
  "n10-calm-2": "/pkgGame/voice/n10-calm-2.mp3",
  "n10-calm-3": "/pkgGame/voice/n10-calm-3.mp3",
  "n10-calm-4": "/pkgGame/voice/n10-calm-4.mp3",
  "n10-calm-5": "/pkgGame/voice/n10-calm-5.mp3",
  "n10-calm-6": "/pkgGame/voice/n10-calm-6.mp3",
  "n10-calm-7": "/pkgGame/voice/n10-calm-7.mp3",
  "n10-calm-8": "/pkgGame/voice/n10-calm-8.mp3",
  "n10-calm-9": "/pkgGame/voice/n10-calm-9.mp3",
  "n10-calm-10": "/pkgGame/voice/n10-calm-10.mp3",
  "n10-calm-11": "/pkgGame/voice/n10-calm-11.mp3",
  "n10-calm-12": "/pkgGame/voice/n10-calm-12.mp3",
  "n11-open-0": "/pkgGame/voice/n11-open-0.mp3",
  "n11-open-1": "/pkgGame/voice/n11-open-1.mp3",
  "n11-open-2": "/pkgGame/voice/n11-open-2.mp3",
  "n11-open-3": "/pkgGame/voice/n11-open-3.mp3",
  "n11-open-4": "/pkgGame/voice/n11-open-4.mp3",
  "n11-open-5": "/pkgGame/voice/n11-open-5.mp3",
  "n11-open-6": "/pkgGame/voice/n11-open-6.mp3",
  "n11-open-7": "/pkgGame/voice/n11-open-7.mp3",
  "n11-open-8": "/pkgGame/voice/n11-open-8.mp3",
  "n11-open-9": "/pkgGame/voice/n11-open-9.mp3",
  "n11-open-10": "/pkgGame/voice/n11-open-10.mp3",
  "n11-open-11": "/pkgGame/voice/n11-open-11.mp3",
  "n11-open-12": "/pkgGame/voice/n11-open-12.mp3",
  "n11-open-13": "/pkgGame/voice/n11-open-13.mp3",
  "n11-open-14": "/pkgGame/voice/n11-open-14.mp3",
  "n11-open-15": "/pkgGame/voice/n11-open-15.mp3",
  "n11-open-16": "/pkgGame/voice/n11-open-16.mp3",
  "n11-open-17": "/pkgGame/voice/n11-open-17.mp3",
  "n11-bet": "/pkgGame/voice/n11-bet.mp3",
  "n11-say": "/pkgGame/voice/n11-say.mp3",
  "n11-close-0": "/pkgGame/voice/n11-close-0.mp3",
  "n11-close-1": "/pkgGame/voice/n11-close-1.mp3",
  "n11-close-2": "/pkgGame/voice/n11-close-2.mp3",
  "n11-close-3": "/pkgGame/voice/n11-close-3.mp3",
  "n11-close-4": "/pkgGame/voice/n11-close-4.mp3",
  "n11-close-5": "/pkgGame/voice/n11-close-5.mp3",
  "n11-close-6": "/pkgGame/voice/n11-close-6.mp3",
  "n11-close-7": "/pkgGame/voice/n11-close-7.mp3",
  "n11-close-8": "/pkgGame/voice/n11-close-8.mp3",
  "n11-close-9": "/pkgGame/voice/n11-close-9.mp3",
  "n11-calm-0": "/pkgGame/voice/n11-calm-0.mp3",
  "n11-calm-1": "/pkgGame/voice/n11-calm-1.mp3",
  "n11-calm-2": "/pkgGame/voice/n11-calm-2.mp3",
  "n11-calm-3": "/pkgGame/voice/n11-calm-3.mp3",
  "n11-calm-4": "/pkgGame/voice/n11-calm-4.mp3",
  "n11-calm-5": "/pkgGame/voice/n11-calm-5.mp3",
  "n11-calm-6": "/pkgGame/voice/n11-calm-6.mp3",
  "n11-calm-7": "/pkgGame/voice/n11-calm-7.mp3",
  "n11-calm-8": "/pkgGame/voice/n11-calm-8.mp3",
  "n11-calm-9": "/pkgGame/voice/n11-calm-9.mp3",
  "n11-calm-10": "/pkgGame/voice/n11-calm-10.mp3",
  "n12-open-0": "/pkgGame/voice/n12-open-0.mp3",
  "n12-open-1": "/pkgGame/voice/n12-open-1.mp3",
  "n12-open-2": "/pkgGame/voice/n12-open-2.mp3",
  "n12-open-3": "/pkgGame/voice/n12-open-3.mp3",
  "n12-open-4": "/pkgGame/voice/n12-open-4.mp3",
  "n12-open-5": "/pkgGame/voice/n12-open-5.mp3",
  "n12-open-6": "/pkgGame/voice/n12-open-6.mp3",
  "n12-open-7": "/pkgGame/voice/n12-open-7.mp3",
  "n12-open-8": "/pkgGame/voice/n12-open-8.mp3",
  "n12-open-9": "/pkgGame/voice/n12-open-9.mp3",
  "n12-open-10": "/pkgGame/voice/n12-open-10.mp3",
  "n12-open-11": "/pkgGame/voice/n12-open-11.mp3",
  "n12-open-12": "/pkgGame/voice/n12-open-12.mp3",
  "n12-open-13": "/pkgGame/voice/n12-open-13.mp3",
  "n12-open-14": "/pkgGame/voice/n12-open-14.mp3",
  "n12-open-15": "/pkgGame/voice/n12-open-15.mp3",
  "n12-open-16": "/pkgGame/voice/n12-open-16.mp3",
  "n12-open-17": "/pkgGame/voice/n12-open-17.mp3",
  "n12-bet": "/pkgGame/voice/n12-bet.mp3",
  "n12-say": "/pkgGame/voice/n12-say.mp3",
  "n12-close-0": "/pkgGame/voice/n12-close-0.mp3",
  "n12-close-1": "/pkgGame/voice/n12-close-1.mp3",
  "n12-close-2": "/pkgGame/voice/n12-close-2.mp3",
  "n12-close-3": "/pkgGame/voice/n12-close-3.mp3",
  "n12-close-4": "/pkgGame/voice/n12-close-4.mp3",
  "n12-close-5": "/pkgGame/voice/n12-close-5.mp3",
  "n12-close-6": "/pkgGame/voice/n12-close-6.mp3",
  "n12-close-7": "/pkgGame/voice/n12-close-7.mp3",
  "n12-close-8": "/pkgGame/voice/n12-close-8.mp3",
  "n12-close-9": "/pkgGame/voice/n12-close-9.mp3",
  "n12-close-10": "/pkgGame/voice/n12-close-10.mp3",
  "n12-close-11": "/pkgGame/voice/n12-close-11.mp3",
  "n12-close-12": "/pkgGame/voice/n12-close-12.mp3",
  "n12-close-13": "/pkgGame/voice/n12-close-13.mp3",
  "n12-close-14": "/pkgGame/voice/n12-close-14.mp3",
  "n12-calm-0": "/pkgGame/voice/n12-calm-0.mp3",
  "n12-calm-1": "/pkgGame/voice/n12-calm-1.mp3",
  "n12-calm-2": "/pkgGame/voice/n12-calm-2.mp3",
  "n12-calm-3": "/pkgGame/voice/n12-calm-3.mp3",
  "n12-calm-4": "/pkgGame/voice/n12-calm-4.mp3",
  "n12-calm-5": "/pkgGame/voice/n12-calm-5.mp3",
  "n12-calm-6": "/pkgGame/voice/n12-calm-6.mp3",
  "n12-calm-7": "/pkgGame/voice/n12-calm-7.mp3",
  "n12-calm-8": "/pkgGame/voice/n12-calm-8.mp3",
  "n12-calm-9": "/pkgGame/voice/n12-calm-9.mp3",
  "n12-calm-10": "/pkgGame/voice/n12-calm-10.mp3",
  "n12-calm-11": "/pkgGame/voice/n12-calm-11.mp3",
  "n13-open-0": "/pkgGame/voice/n13-open-0.mp3",
  "n13-open-1": "/pkgGame/voice/n13-open-1.mp3",
  "n13-open-2": "/pkgGame/voice/n13-open-2.mp3",
  "n13-open-3": "/pkgGame/voice/n13-open-3.mp3",
  "n13-open-4": "/pkgGame/voice/n13-open-4.mp3",
  "n13-open-6": "/pkgGame/voice/n13-open-6.mp3",
  "n13-open-7": "/pkgGame/voice/n13-open-7.mp3",
  "n13-open-8": "/pkgGame/voice/n13-open-8.mp3",
  "n13-open-9": "/pkgGame/voice/n13-open-9.mp3",
  "n13-open-10": "/pkgGame/voice/n13-open-10.mp3",
  "n13-open-11": "/pkgGame/voice/n13-open-11.mp3",
  "n13-open-12": "/pkgGame/voice/n13-open-12.mp3",
  "n13-open-13": "/pkgGame/voice/n13-open-13.mp3",
  "n13-open-14": "/pkgGame/voice/n13-open-14.mp3",
  "n13-bet": "/pkgGame/voice/n13-bet.mp3",
  "n13-say": "/pkgGame/voice/n13-say.mp3",
  "n13-close-0": "/pkgGame/voice/n13-close-0.mp3",
  "n13-close-1": "/pkgGame/voice/n13-close-1.mp3",
  "n13-close-2": "/pkgGame/voice/n13-close-2.mp3",
  "n13-close-3": "/pkgGame/voice/n13-close-3.mp3",
  "n13-close-4": "/pkgGame/voice/n13-close-4.mp3",
  "n13-close-5": "/pkgGame/voice/n13-close-5.mp3",
  "n13-close-6": "/pkgGame/voice/n13-close-6.mp3",
  "n13-close-7": "/pkgGame/voice/n13-close-7.mp3",
  "n13-close-8": "/pkgGame/voice/n13-close-8.mp3",
  "n13-close-9": "/pkgGame/voice/n13-close-9.mp3",
  "n13-close-10": "/pkgGame/voice/n13-close-10.mp3",
  "n13-close-11": "/pkgGame/voice/n13-close-11.mp3",
  "n13-close-12": "/pkgGame/voice/n13-close-12.mp3",
  "n13-close-13": "/pkgGame/voice/n13-close-13.mp3",
  "n13-calm-0": "/pkgGame/voice/n13-calm-0.mp3",
  "n13-calm-1": "/pkgGame/voice/n13-calm-1.mp3",
  "n13-calm-2": "/pkgGame/voice/n13-calm-2.mp3",
  "n13-calm-3": "/pkgGame/voice/n13-calm-3.mp3",
  "n13-calm-4": "/pkgGame/voice/n13-calm-4.mp3",
  "n13-calm-5": "/pkgGame/voice/n13-calm-5.mp3",
  "n13-calm-6": "/pkgGame/voice/n13-calm-6.mp3",
  "n13-calm-7": "/pkgGame/voice/n13-calm-7.mp3",
  "n13-calm-8": "/pkgGame/voice/n13-calm-8.mp3",
  "n13-calm-9": "/pkgGame/voice/n13-calm-9.mp3",
  "n13-calm-10": "/pkgGame/voice/n13-calm-10.mp3",
  "n13-calm-11": "/pkgGame/voice/n13-calm-11.mp3",
  "n13-calm-12": "/pkgGame/voice/n13-calm-12.mp3",
  "n14-open-0": "/pkgGame/voice/n14-open-0.mp3",
  "n14-open-1": "/pkgGame/voice/n14-open-1.mp3",
  "n14-open-2": "/pkgGame/voice/n14-open-2.mp3",
  "n14-open-3": "/pkgGame/voice/n14-open-3.mp3",
  "n14-open-4": "/pkgGame/voice/n14-open-4.mp3",
  "n14-open-5": "/pkgGame/voice/n14-open-5.mp3",
  "n14-open-6": "/pkgGame/voice/n14-open-6.mp3",
  "n14-open-8": "/pkgGame/voice/n14-open-8.mp3",
  "n14-open-9": "/pkgGame/voice/n14-open-9.mp3",
  "n14-open-10": "/pkgGame/voice/n14-open-10.mp3",
  "n14-open-11": "/pkgGame/voice/n14-open-11.mp3",
  "n14-open-12": "/pkgGame/voice/n14-open-12.mp3",
  "n14-open-13": "/pkgGame/voice/n14-open-13.mp3",
  "n14-bet": "/pkgGame/voice/n14-bet.mp3",
  "n14-say": "/pkgGame/voice/n14-say.mp3",
  "n14-close-0": "/pkgGame/voice/n14-close-0.mp3",
  "n14-close-1": "/pkgGame/voice/n14-close-1.mp3",
  "n14-close-2": "/pkgGame/voice/n14-close-2.mp3",
  "n14-close-3": "/pkgGame/voice/n14-close-3.mp3",
  "n14-close-4": "/pkgGame/voice/n14-close-4.mp3",
  "n14-close-5": "/pkgGame/voice/n14-close-5.mp3",
  "n14-close-6": "/pkgGame/voice/n14-close-6.mp3",
  "n14-close-7": "/pkgGame/voice/n14-close-7.mp3",
  "n14-close-8": "/pkgGame/voice/n14-close-8.mp3",
  "n14-close-9": "/pkgGame/voice/n14-close-9.mp3",
  "n14-close-10": "/pkgGame/voice/n14-close-10.mp3",
  "n14-close-11": "/pkgGame/voice/n14-close-11.mp3",
  "n14-close-12": "/pkgGame/voice/n14-close-12.mp3",
  "n14-calm-0": "/pkgGame/voice/n14-calm-0.mp3",
  "n14-calm-1": "/pkgGame/voice/n14-calm-1.mp3",
  "n14-calm-2": "/pkgGame/voice/n14-calm-2.mp3",
  "n14-calm-3": "/pkgGame/voice/n14-calm-3.mp3",
  "n14-calm-4": "/pkgGame/voice/n14-calm-4.mp3",
  "n14-calm-5": "/pkgGame/voice/n14-calm-5.mp3",
  "n14-calm-6": "/pkgGame/voice/n14-calm-6.mp3",
  "n14-calm-7": "/pkgGame/voice/n14-calm-7.mp3",
  "n14-calm-8": "/pkgGame/voice/n14-calm-8.mp3",
  "n14-calm-9": "/pkgGame/voice/n14-calm-9.mp3",
  "n14-calm-10": "/pkgGame/voice/n14-calm-10.mp3",
  "n14-calm-11": "/pkgGame/voice/n14-calm-11.mp3",
  "n14-calm-12": "/pkgGame/voice/n14-calm-12.mp3",
  "n15-open-0": "/pkgGame/voice/n15-open-0.mp3",
  "n15-open-1": "/pkgGame/voice/n15-open-1.mp3",
  "n15-open-2": "/pkgGame/voice/n15-open-2.mp3",
  "n15-open-3": "/pkgGame/voice/n15-open-3.mp3",
  "n15-open-4": "/pkgGame/voice/n15-open-4.mp3",
  "n15-open-5": "/pkgGame/voice/n15-open-5.mp3",
  "n15-open-6": "/pkgGame/voice/n15-open-6.mp3",
  "n15-open-7": "/pkgGame/voice/n15-open-7.mp3",
  "n15-open-8": "/pkgGame/voice/n15-open-8.mp3",
  "n15-open-9": "/pkgGame/voice/n15-open-9.mp3",
  "n15-open-10": "/pkgGame/voice/n15-open-10.mp3",
  "n15-open-11": "/pkgGame/voice/n15-open-11.mp3",
  "n15-open-12": "/pkgGame/voice/n15-open-12.mp3",
  "n15-open-13": "/pkgGame/voice/n15-open-13.mp3",
  "n15-open-14": "/pkgGame/voice/n15-open-14.mp3",
  "n15-bet": "/pkgGame/voice/n15-bet.mp3",
  "n15-say": "/pkgGame/voice/n15-say.mp3",
  "n15-close-0": "/pkgGame/voice/n15-close-0.mp3",
  "n15-close-1": "/pkgGame/voice/n15-close-1.mp3",
  "n15-close-2": "/pkgGame/voice/n15-close-2.mp3",
  "n15-close-3": "/pkgGame/voice/n15-close-3.mp3",
  "n15-close-4": "/pkgGame/voice/n15-close-4.mp3",
  "n15-close-5": "/pkgGame/voice/n15-close-5.mp3",
  "n15-close-6": "/pkgGame/voice/n15-close-6.mp3",
  "n15-close-7": "/pkgGame/voice/n15-close-7.mp3",
  "n15-close-8": "/pkgGame/voice/n15-close-8.mp3",
  "n15-close-9": "/pkgGame/voice/n15-close-9.mp3",
  "n15-close-10": "/pkgGame/voice/n15-close-10.mp3",
  "n15-close-11": "/pkgGame/voice/n15-close-11.mp3",
  "n15-close-12": "/pkgGame/voice/n15-close-12.mp3",
  "n15-calm-0": "/pkgGame/voice/n15-calm-0.mp3",
  "n15-calm-1": "/pkgGame/voice/n15-calm-1.mp3",
  "n15-calm-2": "/pkgGame/voice/n15-calm-2.mp3",
  "n15-calm-3": "/pkgGame/voice/n15-calm-3.mp3",
  "n15-calm-4": "/pkgGame/voice/n15-calm-4.mp3",
  "n15-calm-5": "/pkgGame/voice/n15-calm-5.mp3",
  "n15-calm-6": "/pkgGame/voice/n15-calm-6.mp3",
  "n15-calm-7": "/pkgGame/voice/n15-calm-7.mp3",
  "n15-calm-8": "/pkgGame/voice/n15-calm-8.mp3",
  "n15-calm-9": "/pkgGame/voice/n15-calm-9.mp3",
  "n15-calm-10": "/pkgGame/voice/n15-calm-10.mp3",
  "n15-calm-11": "/pkgGame/voice/n15-calm-11.mp3",
  "n15-calm-12": "/pkgGame/voice/n15-calm-12.mp3",
  "n15-calm-13": "/pkgGame/voice/n15-calm-13.mp3",
  "n16-open-0": "/pkgGame/voice/n16-open-0.mp3",
  "n16-open-1": "/pkgGame/voice/n16-open-1.mp3",
  "n16-open-2": "/pkgGame/voice/n16-open-2.mp3",
  "n16-open-3": "/pkgGame/voice/n16-open-3.mp3",
  "n16-open-4": "/pkgGame/voice/n16-open-4.mp3",
  "n16-open-5": "/pkgGame/voice/n16-open-5.mp3",
  "n16-open-6": "/pkgGame/voice/n16-open-6.mp3",
  "n16-open-7": "/pkgGame/voice/n16-open-7.mp3",
  "n16-open-8": "/pkgGame/voice/n16-open-8.mp3",
  "n16-open-9": "/pkgGame/voice/n16-open-9.mp3",
  "n16-open-10": "/pkgGame/voice/n16-open-10.mp3",
  "n16-open-11": "/pkgGame/voice/n16-open-11.mp3",
  "n16-open-12": "/pkgGame/voice/n16-open-12.mp3",
  "n16-open-13": "/pkgGame/voice/n16-open-13.mp3",
  "n16-open-14": "/pkgGame/voice/n16-open-14.mp3",
  "n16-open-15": "/pkgGame/voice/n16-open-15.mp3",
  "n16-bet": "/pkgGame/voice/n16-bet.mp3",
  "n16-say": "/pkgGame/voice/n16-say.mp3",
  "n16-close-0": "/pkgGame/voice/n16-close-0.mp3",
  "n16-close-1": "/pkgGame/voice/n16-close-1.mp3",
  "n16-close-2": "/pkgGame/voice/n16-close-2.mp3",
  "n16-close-3": "/pkgGame/voice/n16-close-3.mp3",
  "n16-close-4": "/pkgGame/voice/n16-close-4.mp3",
  "n16-close-5": "/pkgGame/voice/n16-close-5.mp3",
  "n16-close-6": "/pkgGame/voice/n16-close-6.mp3",
  "n16-close-7": "/pkgGame/voice/n16-close-7.mp3",
  "n16-close-8": "/pkgGame/voice/n16-close-8.mp3",
  "n16-close-9": "/pkgGame/voice/n16-close-9.mp3",
  "n16-close-10": "/pkgGame/voice/n16-close-10.mp3",
  "n16-close-11": "/pkgGame/voice/n16-close-11.mp3",
  "n16-close-12": "/pkgGame/voice/n16-close-12.mp3",
  "n16-close-13": "/pkgGame/voice/n16-close-13.mp3",
  "n16-close-14": "/pkgGame/voice/n16-close-14.mp3",
  "n16-close-15": "/pkgGame/voice/n16-close-15.mp3",
  "n16-calm-0": "/pkgGame/voice/n16-calm-0.mp3",
  "n16-calm-1": "/pkgGame/voice/n16-calm-1.mp3",
  "n16-calm-2": "/pkgGame/voice/n16-calm-2.mp3",
  "n16-calm-3": "/pkgGame/voice/n16-calm-3.mp3",
  "n16-calm-4": "/pkgGame/voice/n16-calm-4.mp3",
  "n16-calm-5": "/pkgGame/voice/n16-calm-5.mp3",
  "n16-calm-6": "/pkgGame/voice/n16-calm-6.mp3",
  "n16-calm-7": "/pkgGame/voice/n16-calm-7.mp3",
  "n16-calm-8": "/pkgGame/voice/n16-calm-8.mp3",
  "n16-calm-9": "/pkgGame/voice/n16-calm-9.mp3",
  "n16-calm-10": "/pkgGame/voice/n16-calm-10.mp3",
  "n16-calm-11": "/pkgGame/voice/n16-calm-11.mp3",
  "n16-calm-12": "/pkgGame/voice/n16-calm-12.mp3",
  "n16-calm-13": "/pkgGame/voice/n16-calm-13.mp3",
  "n16-calm-14": "/pkgGame/voice/n16-calm-14.mp3",
  "n16-calm-15": "/pkgGame/voice/n16-calm-15.mp3",
  "n17-open-0": "/pkgGame/voice/n17-open-0.mp3",
  "n17-open-1": "/pkgGame/voice/n17-open-1.mp3",
  "n17-open-2": "/pkgGame/voice/n17-open-2.mp3",
  "n17-open-3": "/pkgGame/voice/n17-open-3.mp3",
  "n17-open-4": "/pkgGame/voice/n17-open-4.mp3",
  "n17-open-5": "/pkgGame/voice/n17-open-5.mp3",
  "n17-open-6": "/pkgGame/voice/n17-open-6.mp3",
  "n17-open-7": "/pkgGame/voice/n17-open-7.mp3",
  "n17-open-8": "/pkgGame/voice/n17-open-8.mp3",
  "n17-open-9": "/pkgGame/voice/n17-open-9.mp3",
  "n17-open-10": "/pkgGame/voice/n17-open-10.mp3",
  "n17-open-11": "/pkgGame/voice/n17-open-11.mp3",
  "n17-open-12": "/pkgGame/voice/n17-open-12.mp3",
  "n17-open-13": "/pkgGame/voice/n17-open-13.mp3",
  "n17-open-14": "/pkgGame/voice/n17-open-14.mp3",
  "n17-open-15": "/pkgGame/voice/n17-open-15.mp3",
  "n17-bet": "/pkgGame/voice/n17-bet.mp3",
  "n17-say": "/pkgGame/voice/n17-say.mp3",
  "n17-close-0": "/pkgGame/voice/n17-close-0.mp3",
  "n17-close-1": "/pkgGame/voice/n17-close-1.mp3",
  "n17-close-2": "/pkgGame/voice/n17-close-2.mp3",
  "n17-close-3": "/pkgGame/voice/n17-close-3.mp3",
  "n17-close-4": "/pkgGame/voice/n17-close-4.mp3",
  "n17-close-5": "/pkgGame/voice/n17-close-5.mp3",
  "n17-close-6": "/pkgGame/voice/n17-close-6.mp3",
  "n17-close-7": "/pkgGame/voice/n17-close-7.mp3",
  "n17-close-8": "/pkgGame/voice/n17-close-8.mp3",
  "n17-close-9": "/pkgGame/voice/n17-close-9.mp3",
  "n17-close-10": "/pkgGame/voice/n17-close-10.mp3",
  "n17-close-11": "/pkgGame/voice/n17-close-11.mp3",
  "n17-close-12": "/pkgGame/voice/n17-close-12.mp3",
  "n17-close-13": "/pkgGame/voice/n17-close-13.mp3",
  "n17-close-14": "/pkgGame/voice/n17-close-14.mp3",
  "n17-close-15": "/pkgGame/voice/n17-close-15.mp3",
  "n17-calm-0": "/pkgGame/voice/n17-calm-0.mp3",
  "n17-calm-1": "/pkgGame/voice/n17-calm-1.mp3",
  "n17-calm-2": "/pkgGame/voice/n17-calm-2.mp3",
  "n17-calm-3": "/pkgGame/voice/n17-calm-3.mp3",
  "n17-calm-4": "/pkgGame/voice/n17-calm-4.mp3",
  "n17-calm-5": "/pkgGame/voice/n17-calm-5.mp3",
  "n17-calm-6": "/pkgGame/voice/n17-calm-6.mp3",
  "n17-calm-7": "/pkgGame/voice/n17-calm-7.mp3",
  "n17-calm-8": "/pkgGame/voice/n17-calm-8.mp3",
  "n17-calm-9": "/pkgGame/voice/n17-calm-9.mp3",
  "n17-calm-10": "/pkgGame/voice/n17-calm-10.mp3",
  "n17-calm-11": "/pkgGame/voice/n17-calm-11.mp3",
  "n17-calm-12": "/pkgGame/voice/n17-calm-12.mp3",
  "n17-calm-13": "/pkgGame/voice/n17-calm-13.mp3",
  "n17-calm-14": "/pkgGame/voice/n17-calm-14.mp3",
  "n17-calm-15": "/pkgGame/voice/n17-calm-15.mp3",
  "n18-open-1": "/pkgGame/voice/n18-open-1.mp3",
  "n18-open-2": "/pkgGame/voice/n18-open-2.mp3",
  "n18-open-3": "/pkgGame/voice/n18-open-3.mp3",
  "n18-open-4": "/pkgGame/voice/n18-open-4.mp3",
  "n18-open-5": "/pkgGame/voice/n18-open-5.mp3",
  "n18-open-6": "/pkgGame/voice/n18-open-6.mp3",
  "n18-open-7": "/pkgGame/voice/n18-open-7.mp3",
  "n18-open-8": "/pkgGame/voice/n18-open-8.mp3",
  "n18-open-9": "/pkgGame/voice/n18-open-9.mp3",
  "n18-open-10": "/pkgGame/voice/n18-open-10.mp3",
  "n18-open-11": "/pkgGame/voice/n18-open-11.mp3",
  "n18-open-12": "/pkgGame/voice/n18-open-12.mp3",
  "n18-open-13": "/pkgGame/voice/n18-open-13.mp3",
  "n18-open-14": "/pkgGame/voice/n18-open-14.mp3",
  "n18-open-15": "/pkgGame/voice/n18-open-15.mp3",
  "n18-bet": "/pkgGame/voice/n18-bet.mp3",
  "n18-say": "/pkgGame/voice/n18-say.mp3",
  "n18-close-0": "/pkgGame/voice/n18-close-0.mp3",
  "n18-close-1": "/pkgGame/voice/n18-close-1.mp3",
  "n18-close-2": "/pkgGame/voice/n18-close-2.mp3",
  "n18-close-3": "/pkgGame/voice/n18-close-3.mp3",
  "n18-close-4": "/pkgGame/voice/n18-close-4.mp3",
  "n18-close-5": "/pkgGame/voice/n18-close-5.mp3",
  "n18-close-6": "/pkgGame/voice/n18-close-6.mp3",
  "n18-close-7": "/pkgGame/voice/n18-close-7.mp3",
  "n18-close-8": "/pkgGame/voice/n18-close-8.mp3",
  "n18-close-9": "/pkgGame/voice/n18-close-9.mp3",
  "n18-close-10": "/pkgGame/voice/n18-close-10.mp3",
  "n18-close-11": "/pkgGame/voice/n18-close-11.mp3",
  "n18-close-12": "/pkgGame/voice/n18-close-12.mp3",
  "n18-close-13": "/pkgGame/voice/n18-close-13.mp3",
  "n18-close-14": "/pkgGame/voice/n18-close-14.mp3",
  "n18-close-15": "/pkgGame/voice/n18-close-15.mp3",
  "n18-calm-0": "/pkgGame/voice/n18-calm-0.mp3",
  "n18-calm-1": "/pkgGame/voice/n18-calm-1.mp3",
  "n18-calm-2": "/pkgGame/voice/n18-calm-2.mp3",
  "n18-calm-3": "/pkgGame/voice/n18-calm-3.mp3",
  "n18-calm-4": "/pkgGame/voice/n18-calm-4.mp3",
  "n18-calm-5": "/pkgGame/voice/n18-calm-5.mp3",
  "n18-calm-6": "/pkgGame/voice/n18-calm-6.mp3",
  "n18-calm-7": "/pkgGame/voice/n18-calm-7.mp3",
  "n18-calm-8": "/pkgGame/voice/n18-calm-8.mp3",
  "n18-calm-9": "/pkgGame/voice/n18-calm-9.mp3",
  "n18-calm-10": "/pkgGame/voice/n18-calm-10.mp3",
  "n18-calm-11": "/pkgGame/voice/n18-calm-11.mp3",
  "n18-calm-12": "/pkgGame/voice/n18-calm-12.mp3",
  "n18-calm-13": "/pkgGame/voice/n18-calm-13.mp3",
  "n18-calm-14": "/pkgGame/voice/n18-calm-14.mp3",
  "n18-calm-15": "/pkgGame/voice/n18-calm-15.mp3",
  "n19-open-0": "/pkgGame/voice/n19-open-0.mp3",
  "n19-open-1": "/pkgGame/voice/n19-open-1.mp3",
  "n19-open-2": "/pkgGame/voice/n19-open-2.mp3",
  "n19-open-3": "/pkgGame/voice/n19-open-3.mp3",
  "n19-open-4": "/pkgGame/voice/n19-open-4.mp3",
  "n19-open-5": "/pkgGame/voice/n19-open-5.mp3",
  "n19-open-6": "/pkgGame/voice/n19-open-6.mp3",
  "n19-open-7": "/pkgGame/voice/n19-open-7.mp3",
  "n19-open-8": "/pkgGame/voice/n19-open-8.mp3",
  "n19-open-9": "/pkgGame/voice/n19-open-9.mp3",
  "n19-open-10": "/pkgGame/voice/n19-open-10.mp3",
  "n19-open-11": "/pkgGame/voice/n19-open-11.mp3",
  "n19-open-12": "/pkgGame/voice/n19-open-12.mp3",
  "n19-open-13": "/pkgGame/voice/n19-open-13.mp3",
  "n19-open-14": "/pkgGame/voice/n19-open-14.mp3",
  "n19-open-15": "/pkgGame/voice/n19-open-15.mp3",
  "n19-bet": "/pkgGame/voice/n19-bet.mp3",
  "n19-say": "/pkgGame/voice/n19-say.mp3",
  "n19-close-0": "/pkgGame/voice/n19-close-0.mp3",
  "n19-close-1": "/pkgGame/voice/n19-close-1.mp3",
  "n19-close-2": "/pkgGame/voice/n19-close-2.mp3",
  "n19-close-4": "/pkgGame/voice/n19-close-4.mp3",
  "n19-close-5": "/pkgGame/voice/n19-close-5.mp3",
  "n19-close-6": "/pkgGame/voice/n19-close-6.mp3",
  "n19-close-7": "/pkgGame/voice/n19-close-7.mp3",
  "n19-close-8": "/pkgGame/voice/n19-close-8.mp3",
  "n19-close-9": "/pkgGame/voice/n19-close-9.mp3",
  "n19-close-10": "/pkgGame/voice/n19-close-10.mp3",
  "n19-close-11": "/pkgGame/voice/n19-close-11.mp3",
  "n19-close-12": "/pkgGame/voice/n19-close-12.mp3",
  "n19-close-13": "/pkgGame/voice/n19-close-13.mp3",
  "n19-calm-0": "/pkgGame/voice/n19-calm-0.mp3",
  "n19-calm-1": "/pkgGame/voice/n19-calm-1.mp3",
  "n19-calm-2": "/pkgGame/voice/n19-calm-2.mp3",
  "n19-calm-3": "/pkgGame/voice/n19-calm-3.mp3",
  "n19-calm-4": "/pkgGame/voice/n19-calm-4.mp3",
  "n19-calm-5": "/pkgGame/voice/n19-calm-5.mp3",
  "n19-calm-6": "/pkgGame/voice/n19-calm-6.mp3",
  "n19-calm-7": "/pkgGame/voice/n19-calm-7.mp3",
  "n19-calm-8": "/pkgGame/voice/n19-calm-8.mp3",
  "n19-calm-9": "/pkgGame/voice/n19-calm-9.mp3",
  "n19-calm-10": "/pkgGame/voice/n19-calm-10.mp3",
  "n19-calm-11": "/pkgGame/voice/n19-calm-11.mp3",
  "n19-calm-12": "/pkgGame/voice/n19-calm-12.mp3",
  "n19-calm-13": "/pkgGame/voice/n19-calm-13.mp3",
  "n20-open-0": "/pkgGame/voice/n20-open-0.mp3",
  "n20-open-1": "/pkgGame/voice/n20-open-1.mp3",
  "n20-open-3": "/pkgGame/voice/n20-open-3.mp3",
  "n20-open-4": "/pkgGame/voice/n20-open-4.mp3",
  "n20-open-5": "/pkgGame/voice/n20-open-5.mp3",
  "n20-open-6": "/pkgGame/voice/n20-open-6.mp3",
  "n20-open-7": "/pkgGame/voice/n20-open-7.mp3",
  "n20-open-8": "/pkgGame/voice/n20-open-8.mp3",
  "n20-open-9": "/pkgGame/voice/n20-open-9.mp3",
  "n20-open-10": "/pkgGame/voice/n20-open-10.mp3",
  "n20-open-11": "/pkgGame/voice/n20-open-11.mp3",
  "n20-open-12": "/pkgGame/voice/n20-open-12.mp3",
  "n20-open-13": "/pkgGame/voice/n20-open-13.mp3",
  "n20-open-14": "/pkgGame/voice/n20-open-14.mp3",
  "n20-open-15": "/pkgGame/voice/n20-open-15.mp3",
  "n20-bet": "/pkgGame/voice/n20-bet.mp3",
  "n20-say": "/pkgGame/voice/n20-say.mp3",
  "n20-close-0": "/pkgGame/voice/n20-close-0.mp3",
  "n20-close-1": "/pkgGame/voice/n20-close-1.mp3",
  "n20-close-2": "/pkgGame/voice/n20-close-2.mp3",
  "n20-close-3": "/pkgGame/voice/n20-close-3.mp3",
  "n20-close-4": "/pkgGame/voice/n20-close-4.mp3",
  "n20-close-6": "/pkgGame/voice/n20-close-6.mp3",
  "n20-close-7": "/pkgGame/voice/n20-close-7.mp3",
  "n20-close-8": "/pkgGame/voice/n20-close-8.mp3",
  "n20-close-9": "/pkgGame/voice/n20-close-9.mp3",
  "n20-close-10": "/pkgGame/voice/n20-close-10.mp3",
  "n20-close-11": "/pkgGame/voice/n20-close-11.mp3",
  "n20-close-12": "/pkgGame/voice/n20-close-12.mp3",
  "n20-close-13": "/pkgGame/voice/n20-close-13.mp3",
  "n20-calm-0": "/pkgGame/voice/n20-calm-0.mp3",
  "n20-calm-1": "/pkgGame/voice/n20-calm-1.mp3",
  "n20-calm-2": "/pkgGame/voice/n20-calm-2.mp3",
  "n20-calm-3": "/pkgGame/voice/n20-calm-3.mp3",
  "n20-calm-4": "/pkgGame/voice/n20-calm-4.mp3",
  "n20-calm-5": "/pkgGame/voice/n20-calm-5.mp3",
  "n20-calm-6": "/pkgGame/voice/n20-calm-6.mp3",
  "n20-calm-7": "/pkgGame/voice/n20-calm-7.mp3",
  "n20-calm-8": "/pkgGame/voice/n20-calm-8.mp3",
  "n20-calm-9": "/pkgGame/voice/n20-calm-9.mp3",
  "n20-calm-10": "/pkgGame/voice/n20-calm-10.mp3",
  "n20-calm-11": "/pkgGame/voice/n20-calm-11.mp3",
  "n20-calm-12": "/pkgGame/voice/n20-calm-12.mp3",
  "n20-calm-13": "/pkgGame/voice/n20-calm-13.mp3",
  "n21-open-0": "/pkgGame/voice/n21-open-0.mp3",
  "n21-open-1": "/pkgGame/voice/n21-open-1.mp3",
  "n21-open-2": "/pkgGame/voice/n21-open-2.mp3",
  "n21-open-3": "/pkgGame/voice/n21-open-3.mp3",
  "n21-open-4": "/pkgGame/voice/n21-open-4.mp3",
  "n21-open-5": "/pkgGame/voice/n21-open-5.mp3",
  "n21-open-6": "/pkgGame/voice/n21-open-6.mp3",
  "n21-open-7": "/pkgGame/voice/n21-open-7.mp3",
  "n21-open-9": "/pkgGame/voice/n21-open-9.mp3",
  "n21-open-10": "/pkgGame/voice/n21-open-10.mp3",
  "n21-open-11": "/pkgGame/voice/n21-open-11.mp3",
  "n21-open-12": "/pkgGame/voice/n21-open-12.mp3",
  "n21-open-13": "/pkgGame/voice/n21-open-13.mp3",
  "n21-open-14": "/pkgGame/voice/n21-open-14.mp3",
  "n21-bet": "/pkgGame/voice/n21-bet.mp3",
  "n21-say": "/pkgGame/voice/n21-say.mp3",
  "n21-close-0": "/pkgGame/voice/n21-close-0.mp3",
  "n21-close-1": "/pkgGame/voice/n21-close-1.mp3",
  "n21-close-2": "/pkgGame/voice/n21-close-2.mp3",
  "n21-close-3": "/pkgGame/voice/n21-close-3.mp3",
  "n21-close-4": "/pkgGame/voice/n21-close-4.mp3",
  "n21-close-5": "/pkgGame/voice/n21-close-5.mp3",
  "n21-close-6": "/pkgGame/voice/n21-close-6.mp3",
  "n21-close-7": "/pkgGame/voice/n21-close-7.mp3",
  "n21-close-8": "/pkgGame/voice/n21-close-8.mp3",
  "n21-close-9": "/pkgGame/voice/n21-close-9.mp3",
  "n21-close-10": "/pkgGame/voice/n21-close-10.mp3",
  "n21-close-11": "/pkgGame/voice/n21-close-11.mp3",
  "n21-close-12": "/pkgGame/voice/n21-close-12.mp3",
  "n21-close-13": "/pkgGame/voice/n21-close-13.mp3",
  "n21-close-14": "/pkgGame/voice/n21-close-14.mp3",
  "n21-close-15": "/pkgGame/voice/n21-close-15.mp3",
  "n21-calm-0": "/pkgGame/voice/n21-calm-0.mp3",
  "n21-calm-1": "/pkgGame/voice/n21-calm-1.mp3",
  "n21-calm-2": "/pkgGame/voice/n21-calm-2.mp3",
  "n21-calm-3": "/pkgGame/voice/n21-calm-3.mp3",
  "n21-calm-4": "/pkgGame/voice/n21-calm-4.mp3",
  "n21-calm-5": "/pkgGame/voice/n21-calm-5.mp3",
  "n21-calm-6": "/pkgGame/voice/n21-calm-6.mp3",
  "n21-calm-7": "/pkgGame/voice/n21-calm-7.mp3",
  "n21-calm-8": "/pkgGame/voice/n21-calm-8.mp3",
  "n21-calm-9": "/pkgGame/voice/n21-calm-9.mp3",
  "n21-calm-10": "/pkgGame/voice/n21-calm-10.mp3",
  "n21-calm-11": "/pkgGame/voice/n21-calm-11.mp3",
  "n21-calm-12": "/pkgGame/voice/n21-calm-12.mp3",
  "n21-calm-13": "/pkgGame/voice/n21-calm-13.mp3",
  "n21-calm-14": "/pkgGame/voice/n21-calm-14.mp3",
  "n22-open-0": "/pkgGame/voice/n22-open-0.mp3",
  "n22-open-1": "/pkgGame/voice/n22-open-1.mp3",
  "n22-open-2": "/pkgGame/voice/n22-open-2.mp3",
  "n22-open-3": "/pkgGame/voice/n22-open-3.mp3",
  "n22-open-4": "/pkgGame/voice/n22-open-4.mp3",
  "n22-open-5": "/pkgGame/voice/n22-open-5.mp3",
  "n22-open-6": "/pkgGame/voice/n22-open-6.mp3",
  "n22-open-7": "/pkgGame/voice/n22-open-7.mp3",
  "n22-open-8": "/pkgGame/voice/n22-open-8.mp3",
  "n22-open-9": "/pkgGame/voice/n22-open-9.mp3",
  "n22-open-10": "/pkgGame/voice/n22-open-10.mp3",
  "n22-open-11": "/pkgGame/voice/n22-open-11.mp3",
  "n22-open-12": "/pkgGame/voice/n22-open-12.mp3",
  "n22-open-13": "/pkgGame/voice/n22-open-13.mp3",
  "n22-open-14": "/pkgGame/voice/n22-open-14.mp3",
  "n22-open-15": "/pkgGame/voice/n22-open-15.mp3",
  "n22-bet": "/pkgGame/voice/n22-bet.mp3",
  "n22-say": "/pkgGame/voice/n22-say.mp3",
  "n22-close-0": "/pkgGame/voice/n22-close-0.mp3",
  "n22-close-1": "/pkgGame/voice/n22-close-1.mp3",
  "n22-close-2": "/pkgGame/voice/n22-close-2.mp3",
  "n22-close-3": "/pkgGame/voice/n22-close-3.mp3",
  "n22-close-4": "/pkgGame/voice/n22-close-4.mp3",
  "n22-close-5": "/pkgGame/voice/n22-close-5.mp3",
  "n22-close-6": "/pkgGame/voice/n22-close-6.mp3",
  "n22-close-7": "/pkgGame/voice/n22-close-7.mp3",
  "n22-close-8": "/pkgGame/voice/n22-close-8.mp3",
  "n22-close-9": "/pkgGame/voice/n22-close-9.mp3",
  "n22-close-10": "/pkgGame/voice/n22-close-10.mp3",
  "n22-close-11": "/pkgGame/voice/n22-close-11.mp3",
  "n22-close-12": "/pkgGame/voice/n22-close-12.mp3",
  "n22-close-13": "/pkgGame/voice/n22-close-13.mp3",
  "n22-close-14": "/pkgGame/voice/n22-close-14.mp3",
  "n22-calm-0": "/pkgGame/voice/n22-calm-0.mp3",
  "n22-calm-1": "/pkgGame/voice/n22-calm-1.mp3",
  "n22-calm-2": "/pkgGame/voice/n22-calm-2.mp3",
  "n22-calm-3": "/pkgGame/voice/n22-calm-3.mp3",
  "n22-calm-4": "/pkgGame/voice/n22-calm-4.mp3",
  "n22-calm-6": "/pkgGame/voice/n22-calm-6.mp3",
  "n22-calm-7": "/pkgGame/voice/n22-calm-7.mp3",
  "n22-calm-8": "/pkgGame/voice/n22-calm-8.mp3",
  "n22-calm-9": "/pkgGame/voice/n22-calm-9.mp3",
  "n22-calm-10": "/pkgGame/voice/n22-calm-10.mp3",
  "n22-calm-11": "/pkgGame/voice/n22-calm-11.mp3",
  "n22-calm-12": "/pkgGame/voice/n22-calm-12.mp3",
  "n22-calm-13": "/pkgGame/voice/n22-calm-13.mp3",
  "n22-calm-14": "/pkgGame/voice/n22-calm-14.mp3",
  "n23-open-0": "/pkgGame/voice/n23-open-0.mp3",
  "n23-open-1": "/pkgGame/voice/n23-open-1.mp3",
  "n23-open-2": "/pkgGame/voice/n23-open-2.mp3",
  "n23-open-3": "/pkgGame/voice/n23-open-3.mp3",
  "n23-open-4": "/pkgGame/voice/n23-open-4.mp3",
  "n23-open-5": "/pkgGame/voice/n23-open-5.mp3",
  "n23-open-6": "/pkgGame/voice/n23-open-6.mp3",
  "n23-open-7": "/pkgGame/voice/n23-open-7.mp3",
  "n23-open-8": "/pkgGame/voice/n23-open-8.mp3",
  "n23-open-9": "/pkgGame/voice/n23-open-9.mp3",
  "n23-open-10": "/pkgGame/voice/n23-open-10.mp3",
  "n23-open-11": "/pkgGame/voice/n23-open-11.mp3",
  "n23-open-12": "/pkgGame/voice/n23-open-12.mp3",
  "n23-open-13": "/pkgGame/voice/n23-open-13.mp3",
  "n23-open-14": "/pkgGame/voice/n23-open-14.mp3",
  "n23-bet": "/pkgGame/voice/n23-bet.mp3",
  "n23-say": "/pkgGame/voice/n23-say.mp3",
  "n23-close-0": "/pkgGame/voice/n23-close-0.mp3",
  "n23-close-1": "/pkgGame/voice/n23-close-1.mp3",
  "n23-close-2": "/pkgGame/voice/n23-close-2.mp3",
  "n23-close-3": "/pkgGame/voice/n23-close-3.mp3",
  "n23-close-4": "/pkgGame/voice/n23-close-4.mp3",
  "n23-close-5": "/pkgGame/voice/n23-close-5.mp3",
  "n23-close-6": "/pkgGame/voice/n23-close-6.mp3",
  "n23-close-7": "/pkgGame/voice/n23-close-7.mp3",
  "n23-close-8": "/pkgGame/voice/n23-close-8.mp3",
  "n23-close-9": "/pkgGame/voice/n23-close-9.mp3",
  "n23-close-10": "/pkgGame/voice/n23-close-10.mp3",
  "n23-close-11": "/pkgGame/voice/n23-close-11.mp3",
  "n23-close-12": "/pkgGame/voice/n23-close-12.mp3",
  "n23-close-13": "/pkgGame/voice/n23-close-13.mp3",
  "n23-close-14": "/pkgGame/voice/n23-close-14.mp3",
  "n23-close-15": "/pkgGame/voice/n23-close-15.mp3",
  "n23-calm-0": "/pkgGame/voice/n23-calm-0.mp3",
  "n23-calm-1": "/pkgGame/voice/n23-calm-1.mp3",
  "n23-calm-2": "/pkgGame/voice/n23-calm-2.mp3",
  "n23-calm-3": "/pkgGame/voice/n23-calm-3.mp3",
  "n23-calm-4": "/pkgGame/voice/n23-calm-4.mp3",
  "n23-calm-5": "/pkgGame/voice/n23-calm-5.mp3",
  "n23-calm-7": "/pkgGame/voice/n23-calm-7.mp3",
  "n23-calm-8": "/pkgGame/voice/n23-calm-8.mp3",
  "n23-calm-9": "/pkgGame/voice/n23-calm-9.mp3",
  "n23-calm-10": "/pkgGame/voice/n23-calm-10.mp3",
  "n23-calm-11": "/pkgGame/voice/n23-calm-11.mp3",
  "n23-calm-12": "/pkgGame/voice/n23-calm-12.mp3",
  "n23-calm-13": "/pkgGame/voice/n23-calm-13.mp3",
  "n23-calm-14": "/pkgGame/voice/n23-calm-14.mp3",
  "n24-open-0": "/pkgGame/voice/n24-open-0.mp3",
  "n24-open-1": "/pkgGame/voice/n24-open-1.mp3",
  "n24-open-2": "/pkgGame/voice/n24-open-2.mp3",
  "n24-open-3": "/pkgGame/voice/n24-open-3.mp3",
  "n24-open-4": "/pkgGame/voice/n24-open-4.mp3",
  "n24-open-5": "/pkgGame/voice/n24-open-5.mp3",
  "n24-open-6": "/pkgGame/voice/n24-open-6.mp3",
  "n24-open-7": "/pkgGame/voice/n24-open-7.mp3",
  "n24-open-8": "/pkgGame/voice/n24-open-8.mp3",
  "n24-open-9": "/pkgGame/voice/n24-open-9.mp3",
  "n24-open-10": "/pkgGame/voice/n24-open-10.mp3",
  "n24-open-11": "/pkgGame/voice/n24-open-11.mp3",
  "n24-open-12": "/pkgGame/voice/n24-open-12.mp3",
  "n24-open-13": "/pkgGame/voice/n24-open-13.mp3",
  "n24-open-14": "/pkgGame/voice/n24-open-14.mp3",
  "n24-open-15": "/pkgGame/voice/n24-open-15.mp3",
  "n24-bet": "/pkgGame/voice/n24-bet.mp3",
  "n24-say": "/pkgGame/voice/n24-say.mp3",
  "n24-close-0": "/pkgGame/voice/n24-close-0.mp3",
  "n24-close-1": "/pkgGame/voice/n24-close-1.mp3",
  "n24-close-2": "/pkgGame/voice/n24-close-2.mp3",
  "n24-close-3": "/pkgGame/voice/n24-close-3.mp3",
  "n24-close-4": "/pkgGame/voice/n24-close-4.mp3",
  "n24-close-5": "/pkgGame/voice/n24-close-5.mp3",
  "n24-close-6": "/pkgGame/voice/n24-close-6.mp3",
  "n24-close-8": "/pkgGame/voice/n24-close-8.mp3",
  "n24-close-9": "/pkgGame/voice/n24-close-9.mp3",
  "n24-close-10": "/pkgGame/voice/n24-close-10.mp3",
  "n24-close-11": "/pkgGame/voice/n24-close-11.mp3",
  "n24-close-12": "/pkgGame/voice/n24-close-12.mp3",
  "n24-close-13": "/pkgGame/voice/n24-close-13.mp3",
  "n24-close-14": "/pkgGame/voice/n24-close-14.mp3",
  "n24-calm-0": "/pkgGame/voice/n24-calm-0.mp3",
  "n24-calm-1": "/pkgGame/voice/n24-calm-1.mp3",
  "n24-calm-2": "/pkgGame/voice/n24-calm-2.mp3",
  "n24-calm-3": "/pkgGame/voice/n24-calm-3.mp3",
  "n24-calm-4": "/pkgGame/voice/n24-calm-4.mp3",
  "n24-calm-5": "/pkgGame/voice/n24-calm-5.mp3",
  "n24-calm-6": "/pkgGame/voice/n24-calm-6.mp3",
  "n24-calm-7": "/pkgGame/voice/n24-calm-7.mp3",
  "n24-calm-8": "/pkgGame/voice/n24-calm-8.mp3",
  "n24-calm-9": "/pkgGame/voice/n24-calm-9.mp3",
  "n24-calm-10": "/pkgGame/voice/n24-calm-10.mp3",
  "n24-calm-11": "/pkgGame/voice/n24-calm-11.mp3",
  "n24-calm-12": "/pkgGame/voice/n24-calm-12.mp3",
  "n24-calm-13": "/pkgGame/voice/n24-calm-13.mp3",
  "n24-calm-14": "/pkgGame/voice/n24-calm-14.mp3",
  "n2-taunt": "/pkgGame/voice/n2-taunt.mp3",
  "n3-taunt": "/pkgGame/voice/n3-taunt.mp3",
  "c-T1-see": "/pkgGame/voice/c-T1-see.mp3",
  "c-T1-broke": "/pkgGame/voice/c-T1-broke.mp3",
  "c-T1-hurt": "/pkgGame/voice/c-T1-hurt.mp3",
  "c-T1b-see": "/pkgGame/voice/c-T1b-see.mp3",
  "c-T1b-broke": "/pkgGame/voice/c-T1b-broke.mp3",
  "c-T1b-hurt": "/pkgGame/voice/c-T1b-hurt.mp3",
  "c-T1c-see": "/pkgGame/voice/c-T1c-see.mp3",
  "c-T1c-broke": "/pkgGame/voice/c-T1c-broke.mp3",
  "c-T1c-hurt": "/pkgGame/voice/c-T1c-hurt.mp3",
  "c-T2-see": "/pkgGame/voice/c-T2-see.mp3",
  "c-T2-broke": "/pkgGame/voice/c-T2-broke.mp3",
  "c-T2-hurt": "/pkgGame/voice/c-T2-hurt.mp3",
  "c-T2b-see": "/pkgGame/voice/c-T2b-see.mp3",
  "c-T2b-broke": "/pkgGame/voice/c-T2b-broke.mp3",
  "c-T2b-hurt": "/pkgGame/voice/c-T2b-hurt.mp3",
  "c-T3-see": "/pkgGame/voice/c-T3-see.mp3",
  "c-T3-broke": "/pkgGame/voice/c-T3-broke.mp3",
  "c-T3-hurt": "/pkgGame/voice/c-T3-hurt.mp3",
  "c-T3b-see": "/pkgGame/voice/c-T3b-see.mp3",
  "c-T3b-broke": "/pkgGame/voice/c-T3b-broke.mp3",
  "c-T3b-hurt": "/pkgGame/voice/c-T3b-hurt.mp3",
  "credit-bean": "/pkgGame/voice/credit-bean.mp3",
  "credit-kiln": "/pkgGame/voice/credit-kiln.mp3",
  "credit-xue": "/pkgGame/voice/credit-xue.mp3",
  "shop-open": "/pkgGame/voice/shop-open.mp3",
  "shop-done": "/pkgGame/voice/shop-done.mp3",
  "shop-mine": "/pkgGame/voice/shop-mine.mp3",
  "shop-lent": "/pkgGame/voice/shop-lent.mp3",
  "shop-gap": "/pkgGame/voice/shop-gap.mp3",
  "shop-nopad": "/pkgGame/voice/shop-nopad.mp3",
  "credit-open": "/pkgGame/voice/credit-open.mp3",
  "shop-item-tea": "/pkgGame/voice/shop-item-tea.mp3",
  "shop-item-abacus": "/pkgGame/voice/shop-item-abacus.mp3",
  "shop-item-bar": "/pkgGame/voice/shop-item-bar.mp3",
  "shop-item-needle": "/pkgGame/voice/shop-item-needle.mp3",
  "shop-item-scale": "/pkgGame/voice/shop-item-scale.mp3",
};

module.exports = { VOICE_MAP: VOICE_MAP };
});

__def("lib/voice", function(module, exports, require){
const { VOICE_MAP } = require('lib/voice-map');

const KEY = 'ledger_voice';
const KEY_ASK = 'ledger_voice_asked';

const MASTER = false;
let ctx = null;      // 当前播放器
let enabled = false;
let loaded = false;

function load() {
  if (loaded) return;
  loaded = true;
  try {
    const v = wx.getStorageSync(KEY);
    if (v === 0 || v === '0' || v === false) enabled = false;
  } catch (e) {}
}

function isOn() { load(); return MASTER ? enabled : false; }

function available() { return MASTER; }

function hasAsked() {
  if (!MASTER) return true;
  try {
    if (wx.getStorageSync(KEY_ASK)) return true;
    const v = wx.getStorageSync(KEY);
    return v === 0 || v === '0' || v === false
      || v === 1 || v === '1' || v === true;
  } catch (e) { return false; }
}

function setOn(v) {
  load();
  if (!MASTER) { enabled = false; stop(); return; }
  enabled = !!v;
  try {
    wx.setStorageSync(KEY, enabled ? 1 : 0);
    wx.setStorageSync(KEY_ASK, 1);
  } catch (e) {}
  if (!enabled) stop();
}

function stop() {
  if (!ctx) return;
  try { ctx.stop(); } catch (e) {}
  try { ctx.destroy(); } catch (e) {}
  ctx = null;
}

function play(id) {
  load();
  stop();
  if (!MASTER) return Promise.resolve(0);
  return new Promise((resolve) => {
    if (!enabled || !id) return resolve(0);
    const src = VOICE_MAP[id];
    if (!src) return resolve(0);
    let done = false;
    const finish = (sec) => {
      if (done) return;
      done = true;
      resolve(sec > 0 ? sec : 0);
    };
    let c;
    try {
      c = wx.createInnerAudioContext();
    } catch (e) {
      return resolve(0);
    }
    c.obeyMuteSwitch = false; // 游戏里配音跟画面走，手机静音键不该让台词哑掉
    c.volume = 1;
    const grab = () => {
      const d = c && c.duration;
      if (d && !isNaN(d) && d > 0) finish(d);
    };
    c.onCanplay(grab);
    c.onPlay(grab);
    c.onTimeUpdate(grab);
    c.onEnded(() => { if (ctx === c) stop(); });
    c.onError(() => { if (ctx === c) stop(); finish(0); });
    c.src = src;
    ctx = c;
    try { c.play(); } catch (e) { finish(0); }
    setTimeout(() => finish(0), 300);
  });
}

function guess(text) {
  const n = (text || '').length;
  return Math.max(1.2, n / 4.2);
}

module.exports = { play, stop, isOn, available, hasAsked, setOn, guess, has: (id) => !!VOICE_MAP[id] };

});

__def("lib/vouchers", function(module, exports, require){
const N = require('lib/nights');

const INTEREST_RATE = 0.16;   /* 街价 8% × 2 */
const INTEREST_CAP = 800;     /* 一夜最多结这么多，别把中后期难度冲平 */

const LIST = [
  {
    id: 'redraw', n: '重抽', tag: '手牌',
    tx: '下一夜开局，整手牌重新发一次。'
  },
  {
    id: 'bet', n: '改押注', tag: '押注',
    tx: '下一夜押错的那一句，账房替你改回对的。'
  },
  {
    id: 'waive', n: '免一次坏账', tag: '旧账',
    tx: '下一夜，账魇不会翻出你押错的那笔旧账。'
  },
  {
    id: 'copy', n: '复制留证', tag: '连账',
    tx: '下一夜开局，手里多一张「留证」牌。'
  },
  {
    id: 'chain', n: '+1 连账上限', tag: '回合',
    tx: '下一夜每回合能多出一张牌。'
  },
  {
    id: 'interest', n: '下夜利息翻倍', tag: '现金',
    tx: '下一夜开门，柜上的钱按双倍街息结一次（最多 800 文）。'
  }
];

function has(id) {
  for (let i = 0; i < LIST.length; i++) if (LIST[i].id === id) return true;
  return false;
}

function get(id) {
  for (let i = 0; i < LIST.length; i++) if (LIST[i].id === id) return LIST[i];
  return null;
}

function skipEligible(night) {
  const no = Number(night) || 1;
  const ch = N.chapterOf(no);
  return ch.ch >= 2 && !N.isChapterEnd(no);
}

module.exports = {
  LIST: LIST,
  has: has,
  get: get,
  skipEligible: skipEligible,
  INTEREST_RATE: INTEREST_RATE,
  INTEREST_CAP: INTEREST_CAP
};

});

__MP__.pages["pages/index/index"] = {
  wxml: "<view class=\"wrap\">\n  <image class=\"bg\" src=\"/img/title.jpg\" mode=\"aspectFill\"></image>\n  <view class=\"scrim\"></view>\n\n  <view class=\"top\">\n    <view class=\"kicker\">L E D G E R &nbsp; T O W N</view>\n    <view class=\"title\">\n      <view>账簿</view>\n      <view class=\"em\">小镇</view>\n    </view>\n    <view class=\"tag\">{{tag}}</view>\n    \n    <view class=\"ngLine\" wx:if=\"{{ngLine}}\">{{ngLine}}</view>\n    \n    <view class=\"ascLine\" wx:if=\"{{ascLine}}\">{{ascLine}}</view>\n  </view>\n\n  \n  <view class=\"foot\">\n    \n    <view class=\"ngTip\" wx:if=\"{{ngTip}}\">{{ngTip}}</view>\n    \n    <view class=\"monLine\" wx:if=\"{{mon}}\">\n      <text class=\"mDay\">月账 · {{mon.dayTx}}</text>\n      <text class=\"mRent\">已还 {{mon.paidTx}} / {{mon.totalTx}}</text>\n    </view>\n    <view class=\"monAhead\" wx:if=\"{{mon && mon.ahead}}\">{{mon.ahead}}</view>\n\n    \n    <view class=\"monLine cold\" wx:if=\"{{cred}}\">\n      <text class=\"mDay\">赊货簿 · 还欠 {{cred.owedTx}}</text>\n      <text class=\"mRent\">还能赊 {{cred.canTx}}</text>\n    </view>\n    <view class=\"monAhead cold\" wx:if=\"{{cred}}\">债主都在同一本簿子上，只是利息不一样。</view>\n\n    \n    <view class=\"monAhead\" wx:if=\"{{chLine}}\">{{chLine}}</view>\n\n    <view class=\"sub\" wx:if=\"{{sub}}\">今晚这一单，先学：<text class=\"b\">{{sub}}</text></view>\n    <view class=\"goalOne\">今晚 · {{goal}}</view>\n    <view class=\"lendLine\" wx:if=\"{{lentTotal > 0}}\">你借给铺子 <text class=\"lb\">{{lentTx}}</text> 文 · 这一笔它还不上</view>\n\n    \n    <view class=\"chalBox\">\n      <view class=\"chalHd\">挑战 · 可选（不选就是标准一周目）</view>\n      <view class=\"chalRow\">\n        <view class=\"chalChip {{chal === 0 ? 'on' : ''}}\" data-k=\"0\" bindtap=\"onChal\">标准</view>\n        <view class=\"chalChip {{chal === 1 ? 'on' : ''}}\" data-k=\"1\" bindtap=\"onChal\">薄本</view>\n        <view class=\"chalChip {{chal === 2 ? 'on' : ''}}\" data-k=\"2\" bindtap=\"onChal\">紧信</view>\n        <view class=\"chalChip {{chal === 3 ? 'on' : ''}}\" data-k=\"3\" bindtap=\"onChal\">短夜</view>\n      </view>\n      <view class=\"chalTip\">{{chalTip}}</view>\n    </view>\n\n    <button class=\"btn go\" hover-class=\"hover\" bindtap=\"onStart\">{{hasSave ? '继 续 经 营' : '开 始'}}</button>\n\n    \n    <view class=\"endlessRow\" wx:if=\"{{hasSave}}\" bindtap=\"onEndless\">\n      <text class=\"eK\">无 尽 · 轮 转</text>\n      <text class=\"eSep\">·</text>\n      <text class=\"eV\">{{endlessTx}}</text>\n    </view>\n\n    \n    <view class=\"tail\">约 5 分钟一夜 · 可随时退出</view>\n    <view class=\"tail2\">\n      <view class=\"tItem tap\" bindtap=\"onGlossary\">玩法术语</view>\n      <text class=\"tSep\">·</text>\n      <view class=\"tItem tap\" bindtap=\"onTraps\">知识手册 <text class=\"lc\">{{learnTx}}</text></view>\n      <text class=\"tSep\">·</text>\n      <view class=\"tItem tap\" bindtap=\"onArchive\">档案</view>\n      <text class=\"tSep\">·</text>\n      \n      <view class=\"tItem tap\" bindtap=\"onSaves\">存档 <text class=\"lc\">{{slotTx}}</text></view>\n      <text class=\"tSep\">·</text>\n      <view class=\"tItem tap {{voiceOn ? 'vOn' : ''}}\" wx:if=\"{{voiceAvail}}\" bindtap=\"onVoice\">{{voiceOn ? '♪ 配音开' : '♪ 配音关'}}</view>\n    </view>\n  </view>\n\n  <view class=\"ver\">{{ver}}</view>\n</view>\n",
  wxss: " \n.wrap {\n  position: relative;\n  width: 100vw;\n  height: 100vh;\n  overflow: hidden;\n  background: var(--ink);\n}\n\n.bg {\n  position: absolute;\n  left: 0;\n  top: 0;\n  width: 100%;\n  height: 100%;\n}\n\n.scrim {\n  position: absolute;\n  left: 0;\n  right: 0;\n  top: 0;\n  bottom: 0;\n   \n  background: linear-gradient(180deg,\n    rgba(23,19,15,0.50) 0%,\n    rgba(23,19,15,0.14) 50%,\n    rgba(23,19,15,0.72) 100%);\n}\n\n.top {\n  position: relative;\n  z-index: 2;\n  padding: 140rpx 32rpx 0;\n  text-align: center;\n}\n\n.title {\n  margin-top: 16rpx;\n  font-size: 88rpx;\n  line-height: 1.35;\n  font-weight: 700;\n  letter-spacing: 14rpx;\n  color: var(--paper);\n}\n\n.title .em {\n  color: var(--gold2);\n}\n\n.tag {\n  display: inline-block;\n  margin-top: 24rpx;\n  padding: 8rpx 24rpx;\n  font-size: 24rpx;\n  letter-spacing: 1rpx;\n  color: var(--gold2);\n  border: 2rpx solid var(--gold);\n  background: rgba(23,19,15,0.6);\n}\n\n.foot {\n  position: absolute;\n  z-index: 2;\n  left: 0;\n  right: 0;\n  bottom: calc(92rpx + env(safe-area-inset-bottom));\n  padding: 0 32rpx;\n  text-align: center;\n}\n\n.sub {\n  font-size: 28rpx;\n  line-height: 1.6;\n  color: var(--paper2);\n  margin-top: 26rpx;\n}\n\n.sub .b {\n  color: var(--gold2);\n  font-weight: 700;\n}\n\n.go {\n  width: 100%;\n  margin-top: 30rpx;\n  border-radius: 0;\n}\n\n \n.monLine {\n  display: flex;\n  align-items: baseline;\n  justify-content: space-between;\n  padding-bottom: 10rpx;\n  border-bottom: 2rpx solid rgba(184,137,47,0.45);\n}\n\n.mDay {\n  flex: 0 1 auto;\n  margin-right: 12rpx;\n  font-size: 24rpx;\n  font-weight: 700;\n  letter-spacing: 1rpx;\n  color: var(--paper);\n  white-space: nowrap;\n}\n\n.mRent {\n  flex: 0 0 auto;\n  font-size: 24rpx;\n  font-weight: 700;\n  color: var(--gold2);\n  font-variant-numeric: tabular-nums;\n  white-space: nowrap;\n}\n\n.monAhead {\n  margin-top: 10rpx;\n  font-size: 24rpx;\n  line-height: 1.6;\n  color: var(--paper3);\n  text-align: left;\n}\n\n \n.monLine.cold {\n  border-bottom-color: rgba(130,166,180,0.45);\n}\n\n.monLine.cold .mDay {\n  color: var(--paper);\n}\n\n.monLine.cold .mRent {\n  color: var(--blue);\n}\n\n.monAhead.cold {\n  color: var(--blue);\n}\n\n \n.goalOne {\n  margin-top: 8rpx;\n  font-size: 24rpx;\n  line-height: 1.6;\n  color: var(--paper2);\n}\n\n \n.lendLine {\n  margin-top: 10rpx;\n  padding: 8rpx 14rpx;\n  font-size: 24rpx;\n  line-height: 1.6;\n  color: var(--paper2);\n  text-align: left;\n  background: rgba(23,19,15,0.6);\n  border-left: 5rpx solid var(--gold);\n}\n\n.lb {\n  color: var(--gold2);\n  font-weight: 700;\n}\n\n \n.tail {\n  margin-top: 22rpx;\n  font-size: 24rpx;\n  letter-spacing: 1rpx;\n  color: var(--muted2);\n   \n}\n\n.tail2 {\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  flex-wrap: wrap;\n  margin-top: 6rpx;\n}\n\n.tItem {\n  font-size: 24rpx;\n  letter-spacing: 1rpx;\n  color: var(--muted2);\n  padding: 6rpx 2rpx;\n}\n\n.tItem.tap {\n  color: var(--blue);\n  text-decoration: underline;\n  margin: 0 2rpx;\n}\n\n \n.tItem.tap.vOn {\n  color: var(--gold2);\n}\n\n.lc {\n  font-size: 24rpx;\n  color: var(--gold2);\n  text-decoration: none;\n}\n\n.tSep {\n  margin: 0 10rpx;\n  font-size: 24rpx;\n  color: var(--muted);\n}\n\n.ver {\n  position: absolute;\n  left: 0;\n  right: 0;\n  bottom: calc(14rpx + env(safe-area-inset-bottom));\n  text-align: center;\n  font-size: 24rpx;\n  color: var(--muted);\n  letter-spacing: 1rpx;\n}\n\n \n.ngLine {\n  display: inline-block;\n  margin-top: 18rpx;\n  padding: 8rpx 24rpx;\n  font-size: 24rpx;\n  line-height: 1.6;\n  color: var(--gold2);\n  background: rgba(23,19,15,0.66);\n  border-left: 6rpx solid var(--gold2);\n}\n\n \n.ascLine {\n  display: inline-block;\n  margin-top: 12rpx;\n  padding: 8rpx 24rpx;\n  font-size: 24rpx;\n  line-height: 1.6;\n  color: var(--red2, #a83b32);\n  background: rgba(23,19,15,0.66);\n  border-left: 6rpx solid var(--red2, #a83b32);\n}\n\n \n.ngTip {\n  margin: 0 0 20rpx;\n  padding: 16rpx 20rpx;\n  font-size: 24rpx;\n  line-height: 1.6;\n  color: var(--paper);\n  background: rgba(23,19,15,0.82);\n  border: 2rpx solid var(--gold2);\n}\n\n \n.endlessRow {\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  min-height: 88rpx;\n  margin-top: 4rpx;\n}\n\n.eK {\n  font-size: 24rpx;\n  line-height: 1.35;\n  letter-spacing: 1rpx;\n  color: var(--gold2);\n}\n\n.eSep {\n  margin: 0 10rpx;\n  font-size: 24rpx;\n  line-height: 1.35;\n  color: var(--line);\n}\n\n.eV {\n  font-size: 24rpx;\n  line-height: 1.35;\n  letter-spacing: 1rpx;\n  color: var(--muted2);\n}\n\n \n.chalBox {\n  margin: 18rpx 0 8rpx;\n  padding: 18rpx 20rpx;\n  border: 1rpx solid rgba(214, 196, 168, .26);\n  border-radius: 14rpx;\n}\n.chalHd { font-size: 24rpx; letter-spacing: 2rpx; color: var(--muted2); }\n.chalRow { display: flex; gap: 14rpx; margin-top: 12rpx; }\n.chalChip {\n  flex: 1;\n  text-align: center;\n  font-size: 28rpx;\n  padding: 14rpx 0;\n  border: 1rpx solid rgba(214, 196, 168, .32);\n  border-radius: 12rpx;\n  color: var(--paper);\n}\n.chalChip.on {\n  background: rgba(242, 201, 76, .16);\n  border-color: #f2c94c;\n  color: #f2c94c;\n}\n.chalTip { font-size: 24rpx; line-height: 1.5; color: var(--muted2); margin-top: 10rpx; }\n\n \n@media (min-aspect-ratio: 1/1) {\n  .chalBox {\n    position: fixed;\n    left: auto;\n    right: 32px;\n    bottom: 88px;\n    width: 400px;\n    margin: 0;\n    padding: 6px 12px;\n    z-index: 5;\n  }\n  .chalHd { font-size: 12px; line-height: 1.3; letter-spacing: 1px; }\n  .chalRow { margin-top: 4px; gap: 8px; }\n  .chalChip { font-size: 14px; padding: 4px 0; }\n  .chalTip { font-size: 12px; line-height: 1.35; margin-top: 4px; }\n}\n\n \nbody.landscape #mp-page .wrap .kicker {\n  font-size: 11px !important;\n  letter-spacing: .42em !important;\n  color: var(--gold2) !important;\n  text-align: left !important;\n}\n\n \nbody.landscape #mp-page .chalChip {\n  min-height: 44px;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n}\n",
  json: {"navigationStyle":"custom","disableScroll":true},
  conf: null
};
__def("pages/index/index", function(module, exports, require){
  var __pageConf = null;
  var Page = function(c){ __pageConf = c; };
  var Component = function(c){ __pageConf = c; };
  const app = getApp();
const R = require('lib/rules');
const V = require('lib/voice');
const K = require('lib/knowledge');
const P = require('lib/purse');
const M = require('lib/month');
const CR = require('lib/credit');
const Y = require('lib/cycle');
const I18N = require('lib/i18n');
const A = require('lib/ascension');


const CHAL_TIPS = [
  '标准：开局 8,000 文 · 信用 42，和以前完全一样',
  '薄本：开局抽屉 −20% · 模拟通关 19.5%（标准 19.9%）',
  '紧信：起始信用 −8 · 模拟通关 18.7%，破产 23.2%',
  '短夜：回合 −1（不少于 4）、敌血 −10% · 模拟通关 13.6%'
];
Page({
  data: {
    hasSave: false,
    night: 1,
    nightKicker: '第 一 夜',
    nightTitle: '',
    goal: '',
    cash: '8,000',
    purse: 0,
    purseTx: '0',
    lentTotal: 0,
    lentTx: '0',
    tag: '',
    endlessBest: 0, endlessTx: '还没打过',
    mon: null,
    cred: null,
    chLine: '',
    sub: '',
    chal: 0,
    chalTip: '标准：开局 8,000 文 · 信用 42，和以前完全一样',
    voiceOn: true,
    voiceAvail: V.available(),
    learnTx: '',
    ngLine: '',
    ngTip: '',
    ascLine: '',
    slotTx: I18N.tr('一号'),
    ver: app.globalData.ver
  },

  onShow() {
    const f = (app.globalData && app.globalData.flags) || {};
    let _chal = 0;
    try { _chal = Math.max(0, Math.min(3, Math.round(Number(wx.getStorageSync('mp:challenge')) || 0))); } catch (e) { _chal = 0; }
    if (_chal !== this.data.chal) this.setData({ chal: _chal, chalTip: CHAL_TIPS[_chal] });
    const night = Math.max(1, Math.min(R.NIGHTS.length, Number(f.night) || 1));
    const N = R.nightOf(night);
    const cash = typeof f.cash === 'number' ? f.cash : 8000;
    let purse = 0;
    try { purse = P.get(); } catch (e) { purse = 0; }
    let mon = null;
    let cred = null;
    let chLine = '';
    const chObj = R.chapterOf(night);
    if (chObj.ch === 2) {
      try {
        const s = CR.snapshot();
        cred = {
          owedTx: R.fmt(s.owedTotal),
          canTx: R.fmt(s.available)
        };
      } catch (e) { cred = null; }
    } else if (chObj.ch === 1) {
      try { mon = M.board({ clearedNight: f.clearedNight, cash: cash, paidTotal: Number(f.rentPaidTotal) || 0 }); } catch (e) { mon = null; }
    } else {
      const left = Math.max(0, (chObj.last || night) - night + 1);
      chLine = I18N.chapterLine(chObj.ch, chObj.name || '', left);
    }
    let ngLine = '';
    let ngTip = '';
    {
      const cyc = Math.max(1, Math.round(Number(f.cycle) || 1));
      if (cyc > 1) {
        const sc = Y.scaleOf(cyc);
        ngLine = '第 ' + cyc + ' 周目 · 难度 ×' + sc.toFixed(2);
        const seen = Math.max(0, Math.round(Number(f.ngSeen) || 0));
        if (seen < cyc) {
          ngTip = '旧账换了规矩：敌人出手 ×' + sc.toFixed(2) + '，每回合抽屉再少 2%。学到的东西都还在。';
          try { app.save({ ngSeen: cyc }); } catch (e) {}
        }
      }
    }
    const SLOT_CN = ['', '一号', '二号', '三号'];
    const sn = Math.max(1, Math.min(3, Math.round(Number(app.globalData.slot) || 1)));
    this.setData({
      slotTx: I18N.tr(SLOT_CN[sn] || '一号'),
      hasSave: !!f.introDone,
      night: night,
      nightKicker: N.kicker,
      nightTitle: N.title,
      goal: N.goal,
      cash: R.fmt(cash),
      mon: mon,
      cred: cred,
      chLine: chLine,
      sub: N.sub || '',
      purse: purse,
      lentTotal: Math.max(0, Number(f.lentTotal) || 0),
    lentTx: R.fmt(Math.max(0, Number(f.lentTotal) || 0)),
    purseTx: R.fmt(purse),
    tag: N.kicker + ' · ' + N.title,
    ngLine: ngLine,
    ngTip: ngTip,
    ascLine: A.lineOf(A.level()),
    endlessBest: Math.max(0, Math.round(Number(f.endlessBest) || 0)),
    endlessTx: (Math.max(0, Math.round(Number(f.endlessBest) || 0)) > 0)
      ? ('最好 · 第 ' + Math.max(0, Math.round(Number(f.endlessBest) || 0)) + ' 夜')
      : '一局到底 · 死了就重来',
    voiceOn: V.isOn(),
    learnTx: (function () { const st = K.stats(); return st.done + '/' + st.total; })()
    });
  },

  onUnload() {
    V.stop();
  },

  onVoice() {
    const next = !this.data.voiceOn;
    V.setOn(next);
    this.setData({ voiceOn: next });
    try { wx.vibrateShort({ type: 'light' }); } catch (e) {}
    if (next) V.play('home-l1');
  },

  onChal(e) {
    const k = Math.max(0, Math.min(3, Number(e.currentTarget.dataset.k) || 0));
    try { wx.setStorageSync('mp:challenge', k); } catch (err) {}
    this.setData({ chal: k, chalTip: CHAL_TIPS[k] });
  },
  onStart() {
    const f = (app.globalData && app.globalData.flags) || {};
    if (!f.introDone) {
      wx.navigateTo({ url: '/pages/intro/intro' });
      return;
    }
    const night = Math.max(1, Math.min(R.NIGHTS.length, Number(f.night) || 1));
    wx.navigateTo({ url: '/pkgGame/pages/duel/duel?n=' + night });
  },

  onEndless() {
    const f = (app.globalData && app.globalData.flags) || {};
    if (!f.introDone) { wx.navigateTo({ url: '/pages/intro/intro' }); return; }
    let s = 0;
    try { s = R.newSeed(); } catch (e) { s = 20261129; }
    wx.navigateTo({ url: '/pkgGame/pages/duel/duel?n=1&mode=endless&s=' + s });
  },

  onGlossary() {
    wx.navigateTo({ url: '/pages/glossary/glossary' });
  },

  onTraps() {
    wx.navigateTo({ url: '/pages/traps/traps' });
  },

  onArchive() {
    wx.navigateTo({ url: '/pages/archive/archive' });
  },

  onSaves() {
    wx.navigateTo({ url: '/pages/saves/saves' });
  }
});

  module.exports = __pageConf;
});

__MP__.pages["pages/intro/intro"] = {
  wxml: "<view class=\"pg\">\n  <view class=\"vsw {{voiceOn ? 'on' : ''}}\" wx:if=\"{{voiceAvail && !showVoiceAsk}}\" catchtap=\"onVoice\">{{voiceOn ? '♪ 配音' : '♪ 静音'}}</view>\n\n  \n  <view class=\"vaskScrim\" wx:if=\"{{showVoiceAsk}}\">\n    <view class=\"vask\">\n      <view class=\"vaskK\">开 场 之 前</view>\n      <view class=\"vaskT\">要不要让铺子里的人出声？</view>\n      <view class=\"vaskD\">这一屋子人很爱说话。你可以现在选，也可以以后在右上角改。不跟随手机静音键。</view>\n      <view class=\"vaskBtns\">\n        <view class=\"vaskB on\" data-on=\"1\" catchtap=\"onVoiceAsk\">开声音（推荐）</view>\n        <view class=\"vaskB\" data-on=\"0\" catchtap=\"onVoiceAsk\">先静音</view>\n      </view>\n    </view>\n  </view>\n\n  \n  <block wx:if=\"{{step === 0}}\">\n    <view class=\"hero\">\n      <image class=\"heroImg\" src=\"/img/intro-ledger.jpg\" mode=\"aspectFill\"></image>\n      <view class=\"heroScrim\"></view>\n      <view class=\"heroTag\">序 · 三 天</view>\n    </view>\n\n    <scroll-view class=\"body\" scroll-y=\"true\">\n      <view class=\"h1\">商会的人把一张纸拍在柜台上</view>\n\n      <view class=\"p\"><text class=\"kw\">欠条：八,〇〇〇文。</text>三天内先交头期 <text class=\"hl\">三,〇〇〇</text>。交不上，铺子收走。</view>\n\n      <view class=\"p\">你叫<text class=\"hl\">小满</text>。刚从城里回来，接下舅舅留下的这间铺子——半间记账，半间卖茶。柜台底下压着的就是这张纸。</view>\n\n      <view class=\"p\">刚才，柜台后面那本账自己翻了一页。</view>\n      <view class=\"p\"><text class=\"kw\">云掌柜：</text>「别拍它。它今天脾气不好。」</view>\n\n      <view class=\"p\">他在这间铺子里待了四十年。他不替你还钱，只肯教你一件事：<text class=\"hl\">卖一杯，到底赚不赚。</text></view>\n\n      <view class=\"whoTitle\">今 天 在 场 的 人</view>\n      <view class=\"who\">\n        <view class=\"whoCard\">\n          <image class=\"whoImg\" src=\"/img/por-hero.png\" mode=\"aspectFit\"></image>\n          <view class=\"whoNm\">小满</view>\n          <view class=\"whoTx\">接手铺子的新人</view>\n        </view>\n        <view class=\"whoCard\">\n          <image class=\"whoImg\" src=\"/img/por-yun.png\" mode=\"aspectFit\"></image>\n          <view class=\"whoNm\">云掌柜</view>\n          <view class=\"whoTx\">算了一辈子账</view>\n        </view>\n        <view class=\"whoCard\">\n          <image class=\"whoImg\" src=\"/img/por-aji.png\" mode=\"aspectFit\"></image>\n          <view class=\"whoNm\">阿吉</view>\n          <view class=\"whoTx\">跑腿伙计</view>\n        </view>\n      </view>\n\n      <view class=\"worldBox\">\n        <view class=\"wbT\">顺带一句，这镇子是怎么回事</view>\n        <view class=\"wbP\">账簿小镇靠一本总账立着，谁欠谁多少，全记在上面。账算错了没人改，欠的、赖的、抹平的，一笔一笔沉下去。沉久了，从账页里爬出来的东西，就叫<text class=\"hl\">账魇</text>。</view>\n        <view class=\"wbP\">它不邪恶。它只是一笔<text class=\"hl\">没算清的账</text>。你要做的不是杀它，是把它算清楚——账清了，它就不疼了，也就散了。</view>\n      </view>\n\n      <view class=\"p\">今晚，第一头已经进门了。</view>\n      <view class=\"gap\"></view>\n    </scroll-view>\n  </block>\n\n  \n  <block wx:if=\"{{step === 1}}\">\n    <view class=\"head\">\n      <view class=\"kicker\">一 · 先 认 四 个 数</view>\n      <view class=\"h1\">这四个数，决定你今晚关不关门</view>\n    </view>\n    <scroll-view class=\"body\" scroll-y=\"true\">\n      <view class=\"term\">\n        <image class=\"termIc\" src=\"/img/ico-02.png\" mode=\"aspectFit\"></image>\n        <view class=\"termTx\">\n          <view class=\"termTop\"><text class=\"termNm\">现金</text><text class=\"termVal\">8,000</text><text class=\"termTag\">你的命</text></view>\n          <view class=\"termD\">抽屉里还能动的钱。归零，铺子就关门。打架的时候，它就是你的血条。</view>\n        </view>\n      </view>\n      <view class=\"term\">\n        <image class=\"termIc\" src=\"/img/ico-01.png\" mode=\"aspectFit\"></image>\n        <view class=\"termTx\">\n          <view class=\"termTop\"><text class=\"termNm\">信用</text><text class=\"termVal\">42</text><text class=\"termTag\">你的脸面</text></view>\n          <view class=\"termD\">这条街上还有多少人肯信你。挨打时它先替你挡，挡完了才轮到现金。</view>\n        </view>\n      </view>\n      <view class=\"term\">\n        <image class=\"termIc\" src=\"/img/ico-04.png\" mode=\"aspectFit\"></image>\n        <view class=\"termTx\">\n          <view class=\"termTop\"><text class=\"termNm\">气势</text><text class=\"termVal\">2 / 6</text><text class=\"termTag\">今天的底气</text></view>\n          <view class=\"termD\">一天里你还能张几次口。每张牌左上角就是要花的气势。留着不打能攒成蓄势。</view>\n        </view>\n      </view>\n      <view class=\"term\">\n        <image class=\"termIc\" src=\"/img/ico-09.png\" mode=\"aspectFit\"></image>\n        <view class=\"termTx\">\n          <view class=\"termTop\"><text class=\"termNm\">毛利</text><text class=\"termVal\">它身上的账</text><text class=\"termTag\">敌人的血条</text></view>\n          <view class=\"termD\">账魇身上写着一个算错的概念。把这一笔算穿，它就散了。打它，就是算清这笔账。</view>\n        </view>\n      </view>\n      <view class=\"note\">记不住没关系。战斗左下角有个「?」，随时点开查。</view>\n      <view class=\"gap\"></view>\n    </scroll-view>\n  </block>\n\n  \n  <block wx:if=\"{{step === 2}}\">\n    <view class=\"head\">\n      <view class=\"kicker\">二 · 今 晚 这 一 单</view>\n      <view class=\"h1\">你只能做一件事：怎么接</view>\n    </view>\n    <scroll-view class=\"body\" scroll-y=\"true\">\n      <view class=\"p\">阿吉跑进来说，街口有人一口气要 <text class=\"hl\">十二杯</text>，出价<text class=\"hl\">四文一杯</text>。</view>\n      <view class=\"p\">云掌柜没吭声。柜台后面现在站着的是你。</view>\n\n      <view class=\"pickHint\">三个都合法，但每个都有代价。选哪个，今晚就打什么样的仗。</view>\n\n      <view\n        wx:for=\"{{orders}}\"\n        wx:key=\"id\"\n        class=\"order {{pick === item.id ? 'on' : ''}}\"\n        bindtap=\"onPick\"\n        data-id=\"{{item.id}}\"\n      >\n        <view class=\"odTop\">\n          <view class=\"odId\">{{item.id}}</view>\n          <view class=\"odN\">{{item.n}}</view>\n        </view>\n        <view class=\"odD\">{{item.d}}</view>\n        <view class=\"odC\">代价 · {{item.cost}}</view>\n      </view>\n\n      <view class=\"note\">选完就进第一夜。想改随时能改，进战斗之前都算数。</view>\n      <view class=\"gap\"></view>\n    </scroll-view>\n  </block>\n\n  \n  <view class=\"foot\">\n    <view class=\"dots\">\n      <view class=\"dot {{step >= 0 ? 'on' : ''}}\"></view>\n      <view class=\"dot {{step >= 1 ? 'on' : ''}}\"></view>\n      <view class=\"dot {{step >= 2 ? 'on' : ''}}\"></view>\n    </view>\n    <view class=\"btnRow\">\n      <view class=\"skip\" bindtap=\"onSkip\">跳 过</view>\n      <view class=\"next\" bindtap=\"onNext\">{{step === 2 ? '开 始 第 一 夜' : '下 一 步'}}</view>\n    </view>\n  </view>\n</view>\n",
  wxss: " \r\n.pg {\r\n  position: relative;\r\n  width: 100vw;\r\n  height: 100vh;\r\n  display: flex;\r\n  flex-direction: column;\r\n  background: var(--ink);\r\n  overflow: hidden;\r\n}\r\n\r\n \r\n.vsw {\r\n  position: absolute;\r\n  top: calc(env(safe-area-inset-top) + 24rpx);\r\n  right: 24rpx;\r\n  z-index: 20;\r\n  font-size: 24rpx;\r\n  letter-spacing: 1rpx;\r\n  padding: 8rpx 16rpx;\r\n  border: 2rpx solid var(--ink3);\r\n  color: var(--muted);\r\n  background: rgba(23,19,15,0.72);\r\n}\r\n\r\n.vsw.on {\r\n  border-color: var(--gold2);\r\n  color: var(--gold2);\r\n}\r\n\r\n \r\n.vaskScrim {\r\n  position: absolute;\r\n  inset: 0;\r\n  z-index: 40;\r\n  display: flex;\r\n  align-items: center;\r\n  justify-content: center;\r\n  background: rgba(23,19,15,0.82);\r\n}\r\n.vask {\r\n  width: 84vw;\r\n  max-width: 620rpx;\r\n  padding: 40rpx 32rpx 32rpx;\r\n  background: var(--ink2);\r\n  border: 3rpx solid var(--line);\r\n  box-shadow: none;\r\n}\r\n.vaskK {\r\n  font-size: 24rpx;\r\n  letter-spacing: 4rpx;\r\n  color: var(--gold2);\r\n  margin-bottom: 16rpx;\r\n}\r\n.vaskT {\r\n  font-size: 32rpx;\r\n  font-weight: 700;\r\n  color: var(--paper);\r\n  margin-bottom: 18rpx;\r\n}\r\n.vaskD {\r\n  font-size: 24rpx;\r\n  line-height: 1.6;\r\n  color: var(--paper2);\r\n  margin-bottom: 30rpx;\r\n}\r\n.vaskBtns {\r\n  display: flex;\r\n  gap: 18rpx;\r\n}\r\n.vaskB {\r\n  flex: 1;\r\n  text-align: center;\r\n  padding: 20rpx 8rpx;\r\n  font-size: 28rpx;\r\n  color: var(--paper2);\r\n  border: 2rpx solid var(--line);\r\n  background: var(--ink);\r\n}\r\n.vaskB.on {\r\n  color: var(--ink2);\r\n  font-weight: 700;\r\n  border-color: var(--gold2);\r\n  background: var(--gold2);\r\n}\r\n\r\n \r\n.hero {\r\n  position: relative;\r\n  flex: none;\r\n  width: 100%;\r\n  height: 400rpx;\r\n  overflow: hidden;\r\n}\r\n\r\n.heroImg {\r\n  position: absolute;\r\n  left: 0;\r\n  top: 0;\r\n  width: 100%;\r\n  height: 100%;\r\n}\r\n\r\n.heroScrim {\r\n  position: absolute;\r\n  left: 0;\r\n  top: 0;\r\n  right: 0;\r\n  bottom: 0;\r\n  background: linear-gradient(180deg,\r\n    rgba(23,19,15,0.55) 0%,\r\n    rgba(23,19,15,0.12) 40%,\r\n    rgba(23,19,15,0.72) 82%,\r\n    var(--ink) 100%);\r\n}\r\n\r\n.heroTag {\r\n  position: absolute;\r\n  left: 32rpx;\r\n  bottom: 24rpx;\r\n  padding: 6rpx 18rpx;\r\n  font-size: 24rpx;\r\n  letter-spacing: 4rpx;\r\n  color: var(--gold2);\r\n  border: 2rpx solid var(--gold);\r\n  background: rgba(23,19,15,0.66);\r\n}\r\n\r\n \r\n.head {\r\n  flex: none;\r\n  padding: calc(env(safe-area-inset-top) + 34rpx) 32rpx 18rpx;\r\n  border-bottom: 3rpx solid var(--ink2);\r\n}\r\n\r\n.h1 {\r\n  margin-top: 12rpx;\r\n  font-size: 40rpx;\r\n  line-height: 1.35;\r\n  font-weight: 700;\r\n  letter-spacing: 2rpx;\r\n  color: var(--paper);\r\n}\r\n\r\n \r\n.body {\r\n  flex: 1 1 auto;\r\n  height: 0;\r\n  padding: 26rpx 32rpx 0;\r\n}\r\n\r\n.p {\r\n  margin-bottom: 22rpx;\r\n  font-size: 28rpx;\r\n  line-height: 1.6;\r\n  color: var(--paper2);\r\n}\r\n\r\n.kw {\r\n  color: var(--paper);\r\n  font-weight: 700;\r\n}\r\n\r\n.hl {\r\n  color: var(--gold2);\r\n  font-weight: 700;\r\n}\r\n\r\n \r\n.whoTitle {\r\n  margin: 30rpx 0 14rpx;\r\n  font-size: 24rpx;\r\n  letter-spacing: 4rpx;\r\n  color: var(--muted);\r\n}\r\n\r\n.who {\r\n  display: flex;\r\n  margin-bottom: 26rpx;\r\n}\r\n\r\n.whoCard {\r\n  flex: 1;\r\n  margin-right: 14rpx;\r\n  padding: 14rpx 10rpx 16rpx;\r\n  background: var(--ink2);\r\n  border: 3rpx solid var(--ink2);\r\n  border-bottom: 6rpx solid var(--ink3);\r\n  display: flex;\r\n  flex-direction: column;\r\n  align-items: center;\r\n}\r\n\r\n.whoCard:last-child {\r\n  margin-right: 0;\r\n}\r\n\r\n.whoImg {\r\n  width: 100%;\r\n  height: 184rpx;\r\n}\r\n\r\n.whoNm {\r\n  margin-top: 10rpx;\r\n  font-size: 28rpx;\r\n  font-weight: 700;\r\n  color: var(--paper);\r\n}\r\n\r\n.whoTx {\r\n  margin-top: 2rpx;\r\n  font-size: 24rpx;\r\n  color: var(--muted);\r\n  text-align: center;\r\n  line-height: 1.35;\r\n}\r\n\r\n \nhtml body.landscape #mp-page .pg:has(.hero)>.body .who .whoCard {\n  background: #1E1915 !important;\n  background-image: none !important;\n  border: 1px solid rgba(216,174,85,.55) !important;\n  box-shadow: inset 0 0 0 1px rgba(216,174,85,.18), 0 3px 0 rgba(0,0,0,.35) !important;\n  color: var(--paper) !important;\n}\nhtml body.landscape #mp-page .pg:has(.hero)>.body .who .whoNm {\n  color: var(--paper) !important;\n}\n \nhtml body.landscape #mp-page .pg:has(.hero)>.body .who .whoTx {\n  color: var(--muted2) !important;\n  font-size: 13px !important;\n  line-height: 1.45 !important;\n  white-space: normal !important;\n  overflow: visible !important;\n  word-break: break-word !important;\n  padding: 0 4px 10px !important;\n  margin-top: 4px !important;\n}\nhtml body.landscape #mp-page .pg:has(.hero)>.body .who .whoCard {\n  min-height: 212px !important;\n  padding-bottom: 14px !important;\n}\n\n \nhtml body.landscape #mp-page .pg:has(.hero) {\n  background: #17130F !important;\n  background-image: none !important;\n}\nhtml body.landscape #mp-page .pg:has(.hero)>.body {\n  background: transparent !important;\n}\r\n.term {\r\n  display: flex;\r\n  align-items: flex-start;\r\n  margin-bottom: 16rpx;\r\n  padding: 18rpx 18rpx 18rpx 14rpx;\r\n  background: var(--ink2);\r\n  border: 3rpx solid var(--ink2);\r\n  border-left: 6rpx solid var(--ink3);\r\n}\r\n\r\n.termIc {\r\n  flex: none;\r\n  width: 78rpx;\r\n  height: 78rpx;\r\n  margin-right: 16rpx;\r\n}\r\n\r\n.termTx {\r\n  flex: 1;\r\n  min-width: 0;\r\n}\r\n\r\n.termTop {\r\n  display: flex;\r\n  align-items: baseline;\r\n}\r\n\r\n.termNm {\r\n  font-size: 28rpx;\r\n  font-weight: 700;\r\n  color: var(--paper);\r\n}\r\n\r\n.termVal {\r\n  margin-left: 12rpx;\r\n  font-size: 28rpx;\r\n  font-weight: 700;\r\n  color: var(--gold2);\r\n}\r\n\r\n.termTag {\r\n  margin-left: auto;\r\n  padding: 2rpx 10rpx;\r\n  font-size: 24rpx;\r\n  color: var(--muted2);\r\n  border: 2rpx solid var(--ink3);\r\n}\r\n\r\n.termD {\r\n  margin-top: 8rpx;\r\n  font-size: 24rpx;\r\n  line-height: 1.6;\r\n  color: var(--paper2);\r\n}\r\n\r\n.note {\r\n  margin: 18rpx 0 0;\r\n  padding: 16rpx 18rpx;\r\n  font-size: 24rpx;\r\n  line-height: 1.6;\r\n  color: var(--green2);\r\n  background: rgba(79,115,101,0.10);\r\n  border-left: 5rpx solid var(--green2);\r\n}\r\n\r\n \r\n.stepCard {\r\n  display: flex;\r\n  align-items: flex-start;\r\n  margin-bottom: 16rpx;\r\n  padding: 20rpx 18rpx;\r\n  background: var(--ink2);\r\n  border: 3rpx solid var(--ink2);\r\n}\r\n\r\n.stepIc {\r\n  flex: none;\r\n  width: 64rpx;\r\n  height: 64rpx;\r\n  margin-right: 16rpx;\r\n}\r\n\r\n.stepTx {\r\n  flex: 1;\r\n  min-width: 0;\r\n}\r\n\r\n.stepNm {\r\n  font-size: 28rpx;\r\n  font-weight: 700;\r\n  color: var(--gold2);\r\n}\r\n\r\n.stepD {\r\n  margin-top: 8rpx;\r\n  font-size: 24rpx;\r\n  line-height: 1.6;\r\n  color: var(--paper2);\r\n}\r\n\r\n.warnBox {\r\n  display: flex;\r\n  align-items: flex-start;\r\n  margin-top: 8rpx;\r\n  padding: 18rpx;\r\n  background: rgba(166,56,43,0.10);\r\n  border-left: 5rpx solid var(--red2);\r\n}\r\n\r\n.warnIc {\r\n  flex: none;\r\n  width: 52rpx;\r\n  height: 52rpx;\r\n  margin-right: 14rpx;\r\n}\r\n\r\n.warnTx {\r\n  flex: 1;\r\n  font-size: 24rpx;\r\n  line-height: 1.6;\r\n  color: var(--paper);\r\n}\r\n\r\n \r\n.foot {\r\n  flex: none;\r\n  padding: 14rpx 34rpx calc(24rpx + env(safe-area-inset-bottom));\r\n  background: linear-gradient(180deg, rgba(23,19,15,0) 0%, var(--ink) 32%);\r\n}\r\n\r\n.dots {\r\n  display: flex;\r\n  justify-content: center;\r\n  margin-bottom: 16rpx;\r\n}\r\n\r\n.dot {\r\n  width: 46rpx;\r\n  height: 6rpx;\r\n  margin: 0 6rpx;\r\n  background: var(--ink3);\r\n}\r\n\r\n.dot.on {\r\n  background: var(--gold2);\r\n}\r\n\r\n.btnRow {\r\n  display: flex;\r\n  align-items: stretch;\r\n}\r\n\r\n.skip {\r\n  flex: none;\r\n  width: 150rpx;\r\n  margin-right: 14rpx;\r\n  height: 96rpx;\r\n  line-height: 1.35;\r\n  text-align: center;\r\n  font-size: 28rpx;\r\n  letter-spacing: 2rpx;\r\n  color: var(--muted);\r\n  background: var(--ink);\r\n  border: 3rpx solid var(--ink2);\r\n}\r\n\r\n.skip:active {\r\n  background: var(--ink2);\r\n}\r\n\r\n.next {\r\n  flex: 1;\r\n  height: 96rpx;\r\n  line-height: 1.35;\r\n  text-align: center;\r\n  font-size: 32rpx;\r\n  font-weight: 700;\r\n  letter-spacing: 4rpx;\r\n  color: var(--ink2);\r\n  background: var(--gold2);\r\n  border: 4rpx solid var(--ink);\r\n  box-shadow: none;\r\n}\r\n\r\n.next:active {\r\n  transform: translateY(8rpx);\r\n  box-shadow: none;\r\n}\r\n\r\n.gap {\r\n  height: 40rpx;\r\n}\r\n\r\n \r\n\r\n.worldBox {\r\n  margin: 24rpx 0 8rpx;\r\n  padding: 22rpx 22rpx 18rpx;\r\n  background: rgba(23,19,15,0.82);\r\n  border: 2rpx solid var(--ink3);\r\n  border-left: 6rpx solid var(--gold);\r\n}\r\n\r\n.wbT {\r\n  font-size: 24rpx;\r\n  letter-spacing: 2rpx;\r\n  color: var(--red2);\r\n  margin-bottom: 12rpx;\r\n}\r\n\r\n.wbP {\r\n  font-size: 24rpx;\r\n  line-height: 1.6;\r\n  color: var(--paper2);\r\n  margin-bottom: 10rpx;\r\n}\r\n\r\n.pickHint {\r\n  margin: 22rpx 0 6rpx;\r\n  font-size: 24rpx;\r\n  line-height: 1.6;\r\n  color: var(--muted2);\r\n}\r\n\r\n.order {\r\n  margin-top: 16rpx;\r\n  padding: 20rpx 20rpx 16rpx;\r\n  background: var(--ink2);\r\n  border: 3rpx solid var(--ink3);\r\n}\r\n\r\n.order.on {\r\n  border-color: var(--gold2);\r\n  background: var(--ink2);\r\n}\r\n\r\n.odTop {\r\n  display: flex;\r\n  align-items: center;\r\n  margin-bottom: 8rpx;\r\n}\r\n\r\n.odId {\r\n  flex: none;\r\n  width: 40rpx;\r\n  height: 40rpx;\r\n  line-height: 1.35;\r\n  text-align: center;\r\n  font-size: 24rpx;\r\n  font-weight: 700;\r\n  color: var(--ink2);\r\n  background: var(--muted);\r\n  margin-right: 14rpx;\r\n}\r\n\r\n.order.on .odId {\r\n  background: var(--gold2);\r\n}\r\n\r\n.odN {\r\n  flex: 1;\r\n  font-size: 28rpx;\r\n  font-weight: 700;\r\n  color: var(--paper);\r\n  line-height: 1.35;\r\n}\r\n\r\n.odD {\r\n  font-size: 24rpx;\r\n  line-height: 1.6;\r\n  color: var(--muted2);\r\n}\r\n\r\n.odC {\r\n  margin-top: 10rpx;\r\n  font-size: 24rpx;\r\n  line-height: 1.6;\r\n  color: var(--paper2);\r\n}\r\n",
  json: {"navigationStyle":"custom","disableScroll":true},
  conf: null
};
__def("pages/intro/intro", function(module, exports, require){
  var __pageConf = null;
  var Page = function(c){ __pageConf = c; };
  var Component = function(c){ __pageConf = c; };
  const app = getApp();
const NIGHTS = require('lib/nights');
const V = require('lib/voice');

Page({
  data: {
    step: 0,
    orders: NIGHTS.ORDERS,
    pick: '',
    voiceOn: true,
    voiceAvail: V.available(),
    showVoiceAsk: false
  },

  onLoad() {
    this.setData({ voiceOn: V.isOn(), showVoiceAsk: !V.hasAsked() });
  },

  onReady() {
    if (!this.data.showVoiceAsk) this.speak(0);
  },

  onUnload() {
    V.stop();
  },

  speak(step) {
    V.play('intro' + step);
  },

  onNext() {
    const s = this.data.step;
    if (s < 2) {
      this.setData({ step: s + 1 });
      this.speak(s + 1);
      return;
    }
    if (!this.data.pick) {
      wx.showToast({ title: '先挑一个', icon: 'none' });
      return;
    }
    this.finish();
  },

  onPick(e) {
    const id = e.currentTarget.dataset.id;
    try { wx.vibrateShort({ type: 'light' }); } catch (err) {}
    this.setData({ pick: id });
  },

  onVoiceAsk(e) {
    const on = Number(e.currentTarget.dataset.on) === 1;
    V.setOn(on);
    V.stop();
    this.setData({ showVoiceAsk: false, voiceOn: on });
    if (on) this.speak(this.data.step);
  },

  onVoice() {
    const next = !this.data.voiceOn;
    V.setOn(next);
    if (!next) V.stop();
    else this.speak(this.data.step);
    this.setData({ voiceOn: next, showVoiceAsk: false });
  },

  onSkip() {
    this.finish();
  },

  finish() {
    V.stop();
    try {
      app.save({ introDone: true, picked: this.data.pick || '', night: 1 });
    } catch (e) {
    }
    wx.redirectTo({ url: '/pkgGame/pages/duel/duel?n=1' });
  }
});

  module.exports = __pageConf;
});

__MP__.pages["pages/glossary/glossary"] = {
  wxml: "<view class=\"pg\">\r\n  <view class=\"hd\">\r\n    <view class=\"hdRow\">\r\n      <view class=\"back\" bindtap=\"onBack\">‹ 返 回</view>\r\n      <view class=\"kicker\">G L O S S A R Y</view>\r\n      <view class=\"sp\"></view>\r\n    </view>\r\n    <view class=\"h1\">玩法术语</view>\r\n    <view class=\"sub\">这十三个词看懂了，这一章就通了</view>\r\n  </view>\r\n\r\n  <scroll-view class=\"list\" scroll-y=\"true\">\r\n    <view class=\"t\" wx:for=\"{{terms}}\" wx:key=\"nm\">\r\n      <image class=\"ic\" src=\"{{item.src}}\" mode=\"aspectFit\"></image>\r\n      <view class=\"tx\">\r\n        <view class=\"top\">\r\n          <text class=\"nm\">{{item.nm}}</text>\r\n          <text class=\"val\">{{item.val}}</text>\r\n          <text class=\"tag\">{{item.tag}}</text>\r\n        </view>\r\n        <view class=\"d\">{{item.d}}</view>\r\n      </view>\r\n    </view>\r\n    <view class=\"foot\">数字和规则是同一份：战场里怎么算，这里就怎么写。</view>\r\n  </scroll-view>\r\n</view>\r\n",
  wxss: " \n.pg {\n  width: 100vw;\n  height: 100vh;\n  display: flex;\n  flex-direction: column;\n  background: var(--ink);\n}\n\n.hd {\n  flex: none;\n  padding: calc(env(safe-area-inset-top) + 18rpx) 32rpx 18rpx;\n  border-bottom: 3rpx solid var(--ink2);\n}\n\n.hdRow {\n  display: flex;\n  align-items: center;\n}\n\n.back {\n  flex: none;\n  width: 130rpx;\n  font-size: 24rpx;\n  color: var(--muted2);\n  letter-spacing: 1rpx;\n}\n\n.back:active {\n  color: var(--gold2);\n}\n\n.hdRow .kicker {\n  flex: 1;\n  text-align: center;\n}\n\n.sp {\n  flex: none;\n  width: 130rpx;\n}\n\n.h1 {\n  margin-top: 10rpx;\n  font-size: 40rpx;\n  font-weight: 700;\n  color: var(--paper);\n  letter-spacing: 1rpx;\n}\n\n.sub {\n  margin-top: 4rpx;\n  font-size: 24rpx;\n  color: var(--muted);\n}\n\n.list {\n  flex: 1 1 auto;\n  height: 0;\n  padding: 18rpx 24rpx 0;\n}\n\n.t {\n  display: flex;\n  align-items: flex-start;\n  margin-bottom: 14rpx;\n  padding: 18rpx 18rpx 18rpx 14rpx;\n  background: var(--ink2);\n  border: 3rpx solid var(--ink2);\n  border-left: 6rpx solid var(--ink3);\n}\n\n.ic {\n  flex: none;\n  width: 76rpx;\n  height: 76rpx;\n  margin-right: 16rpx;\n}\n\n.tx {\n  flex: 1;\n  min-width: 0;\n}\n\n.top {\n  display: flex;\n  align-items: baseline;\n}\n\n.nm {\n  font-size: 28rpx;\n  font-weight: 700;\n  color: var(--paper);\n}\n\n.val {\n  margin-left: 12rpx;\n  font-size: 28rpx;\n  font-weight: 700;\n  color: var(--gold2);\n}\n\n.tag {\n  margin-left: auto;\n  padding: 2rpx 10rpx;\n  font-size: 24rpx;\n  color: var(--muted2);\n  border: 2rpx solid var(--ink3);\n}\n\n.d {\n  margin-top: 8rpx;\n  font-size: 24rpx;\n  line-height: 1.6;\n  color: var(--paper2);\n}\n\n.foot {\n  padding: 26rpx 0 60rpx;\n  text-align: center;\n  font-size: 24rpx;\n  color: var(--muted);\n  line-height: 1.6;\n}\n\n \nbody.landscape #mp-page .pg>.hd .kicker {\n  font-size: 11px !important;\n  letter-spacing: .42em !important;\n  color: var(--gold2) !important;\n}\nbody.landscape #mp-page .pg>.hd .h1 {\n  margin-top: 10px;\n  font-size: 32px !important;\n  letter-spacing: 0 !important;\n  color: var(--paper) !important;\n}\nbody.landscape #mp-page .pg>.hd .sub {\n  margin-top: 6px;\n  font-size: 14px !important;\n  color: var(--muted) !important;\n} \n",
  json: {"navigationStyle":"custom","disableScroll":true},
  conf: null
};
__def("pages/glossary/glossary", function(module, exports, require){
  var __pageConf = null;
  var Page = function(c){ __pageConf = c; };
  var Component = function(c){ __pageConf = c; };
  const N = require('lib/nights');
const R = require('lib/rules');
const M = require('lib/month');
const NN = N.NIGHTS.slice(0, 3);
const hpTx = NN.map((x) => x.hp).join(' / ');
const guardTx = NN.map((x) => Math.round(x.guard * 100) + '%').join(' / ');
const turnTx = NN.map((x) => x.maxTurn).join(' / ');
const TERMS = [
  {
    ic: 'ico-02.png', nm: '现金', val: M.fmt(M.MONTH.openCash) + ' 起', tag: '你的命',
    d: '铺子的周转钱，归零就关门。开局 ' + M.fmt(M.MONTH.openCash) + ' 文——这就是你的血条。'
  },
  {
    ic: 'ico-01.png', nm: '信用', val: String(R.CRED0), tag: '你的护甲',
    d: '客人信不信你。挨打时最多替你挡 45%，挡完自己会掉；信用低了，这一拳就实数打在现金上。'
  },
  {
    ic: 'ico-04.png', nm: '气势', val: R.EN0 + ' / ' + R.EN_MAX, tag: '出牌费',
    d: '每张牌左上角的数字，就是要花的气势。结束回合只回 2 点，不回满——所以别乱打。'
  },
  {
    ic: 'ico-09.png', nm: '毛利', val: hpTx, tag: '敌人血条',
    d: '账魇身上写着它算错的那个概念，那就是它的血。三夜分别是 ' + hpTx + '，打到 0 它就散了。'
  },
  {
    ic: 'mk-check.png', nm: '破', val: '+' + R.BREAK0 + ' 起', tag: '算对账',
    d: '牌上不写「破什么」。它头上那行只说它干了什么，你得自己找那张算同一笔账的牌。算对了，当场多打 ' + R.BREAK0 + ' 点，还记一根避雷针。'
  },
  {
    ic: 'mk-coin.png', nm: '连环结算', val: '×2 起', tag: '连着算对',
    d: '连着两回合都算对，第二下多打 ' + (R.BREAK0 + R.COMBO_STEP) + ' 点，第三下 ' +
      (R.BREAK0 + Math.min(2, R.COMBO_CAP) * R.COMBO_STEP) + ' 点。停一回合就断——所以别犹豫，也别乱出。'
  },
  {
    ic: 'ico-04.png', nm: '蓄势', val: '+' + Math.round((R.CHARGE_MULT - 1) * 100) + '%', tag: '存着不用',
    d: '结束回合时手上还剩 ' + R.CHARGE_AT + ' 点以上气势，就攒成蓄势：下回合第一张牌伤害 +' +
      Math.round((R.CHARGE_MULT - 1) * 100) + '%。'
  },
  {
    ic: 'mk-note.png', nm: '问墨墨', val: '−1 气势', tag: '半句提示',
    d: '想不出来就点「问墨墨」。它给半句提示，绝不告诉你出哪张牌；同一招只能问一次。'
  },
  {
    ic: 'mk-warn.png', nm: '避雷针', val: '按根算', tag: '结算',
    d: '这一夜你算穿了几条雷点。结算按根数评级，也决定这一条你能记多牢。'
  },
  {
    ic: 'ico-03.png', nm: '防御', val: guardTx, tag: '它的被动',
    d: '账魇自带减伤，三夜分别是 ' + guardTx + '。「算清成本」无视防御，是穿透牌。'
  },
  {
    ic: 'mk-note.png', nm: '标记', val: '持续', tag: '负面状态',
    d: '账魇会给你贴标记，每回合掉现金、或者让它自己变胖。「留个凭据」能划掉一个。'
  },
  {
    ic: 'mk-alert.png', nm: '每夜深限', val: turnTx, tag: '别拖',
    d: '三夜分别是 ' + turnTx + ' 回合。拖到最后一回合还没算穿，这单就算没接成，只能拿保底。拖得越久，它越胖。'
  },
  {
    ic: 'ico-08.png', nm: '账本救场', val: '整章一次', tag: '兜底',
    d: '现金归零时，账本会自己翻开替你垫一次，回到 ' + Math.round(R.SAVE_PCT * 100) + '%。整章只救你一次，下一夜它不会再翻。'
  }
];

Page({
  data: {
    terms: TERMS.map((t) => Object.assign({}, t, { src: '/img/' + t.ic }))
  },

  onBack() {
    const pages = getCurrentPages();
    if (pages.length > 1) wx.navigateBack({ delta: 1 });
    else wx.redirectTo({ url: '/pages/index/index' });
  }
});

  module.exports = __pageConf;
});

__MP__.pages["pages/traps/traps"] = {
  wxml: "<view class=\"pg\">\r\n  <view class=\"hd\">\r\n    <view class=\"kicker\">L E D G E R &nbsp; B O O K</view>\r\n    <view class=\"h1\">知识手册</view>\r\n    <view class=\"sub\">这一夜你在算的，其实就是这几笔账</view>\r\n\r\n    <view class=\"prog\">\r\n      <view class=\"bar\"><i style=\"width:{{pct}}%\"></i></view>\r\n      <view class=\"pT\">\r\n        <text class=\"pN\">{{done}}</text><text class=\"pS\"> / {{total}} 笔算穿</text>\r\n        <text class=\"pM\">碰过 {{met}} 笔</text>\r\n      </view>\r\n    </view>\r\n\r\n    \r\n    <view class=\"hardBox\" wx:if=\"{{hardN > 0}}\">\r\n      <view class=\"hbK\">账魇还记着你 {{hardN}} 笔</view>\r\n      <view class=\"hbD\">下一夜它会换个说法，先把这几笔摆到柜台上。</view>\r\n      <view wx:for=\"{{hard}}\" wx:key=\"id\" class=\"hbRow\">\r\n        <text class=\"hbN\">{{item.name}}</text>\r\n        <text class=\"hbX\">{{item.next ? '下一夜换皮：' + item.next : '它还会拿这个再来一次'}}</text>\r\n      </view>\r\n    </view>\r\n  </view>\r\n\r\n  <scroll-view class=\"list\" scroll-y=\"true\">\r\n    <view wx:for=\"{{groups}}\" wx:key=\"n\" wx:for-item=\"g\">\r\n      <view class=\"chHead\">\r\n        <text class=\"chT\">{{g.title}}</text>\r\n        <text class=\"chN\">{{g.got}} / {{g.total}}</text>\r\n      </view>\r\n\r\n      <view wx:for=\"{{g.items}}\" wx:key=\"id\" wx:for-item=\"t\"\r\n            class=\"item {{t.locked ? 'lock' : ''}} {{t.open ? 'open' : ''}}\"\r\n            data-id=\"{{t.id}}\" bindtap=\"onToggle\">\r\n        <view class=\"row1\">\r\n          <image class=\"trapTag\" src=\"{{t.lv == 2 ? '/img/trap/ui-trap-cleared.png' : (t.lv == 1 ? '/img/trap/ui-trap-met.png' : '/img/trap/ui-trap-unknown.png')}}\" mode=\"aspectFit\"></image>\r\n          <text class=\"nm\">{{t.locked ? '？ ？ ？' : t.name}}</text>\r\n          <text class=\"lv {{t.lv == 2 ? 'done' : (t.lv == 1 ? 'met' : '')}}\">{{t.lv == 2 ? '已算穿' : (t.lv == 1 ? '碰过' : '没碰到')}}</text>\r\n        </view>\r\n        <view class=\"one\">{{t.locked ? '它还没来过你柜台前' : t.one}}</view>\r\n\r\n        <block wx:if=\"{{t.open && t.lv >= 1}}\">\r\n          <view class=\"body\">\r\n            <view class=\"blk\">\r\n              <view class=\"bk\">它当时说</view>\r\n              <view class=\"bv say\">「{{t.say}}」</view>\r\n            </view>\r\n\r\n            <block wx:if=\"{{t.lv >= 2}}\">\r\n              <view class=\"blk\">\r\n                <view class=\"bk\">错在哪</view>\r\n                <view class=\"bv\">{{t.wrong}}</view>\r\n              </view>\r\n              <view class=\"blk\">\r\n                <view class=\"bk\">这笔账怎么算</view>\r\n                <view class=\"bv calc\">{{t.how}}</view>\r\n              </view>\r\n              <view class=\"blk real\">\r\n                <view class=\"bk\">现实里</view>\r\n                <view class=\"bv\">{{t.real}}</view>\r\n              </view>\r\n            </block>\r\n\r\n            <view wx:else class=\"hook\">{{t.hint}}</view>\r\n          </view>\r\n        </block>\r\n\r\n        <view wx:if=\"{{t.lv >= 1}}\" class=\"more\">{{t.open ? '收起 ⌃' : '展开看这笔账 ⌄'}}</view>\r\n      </view>\r\n    </view>\r\n\r\n    <view class=\"future\">\r\n      <view class=\"fHead\" bindtap=\"onFuture\">\r\n        <text class=\"fT\">还没走到的地方 · {{futureCount}} 笔账</text>\r\n        <text class=\"fA\">{{futureOpen ? '收起' : '展开'}}</text>\r\n      </view>\r\n      <view class=\"fTip\">后面几章才有。这里只留名字，不给解法——到了那一夜，你自己算。</view>\r\n\r\n      <block wx:if=\"{{futureOpen}}\">\r\n        <view wx:for=\"{{locked}}\" wx:key=\"ch\" wx:for-item=\"g\">\r\n          <view class=\"fCh\">{{g.title}}</view>\r\n          <view wx:for=\"{{g.items}}\" wx:key=\"id\" wx:for-item=\"t\" class=\"fItem\">\r\n            <view class=\"fNm\">{{t.name}}</view>\r\n            <view class=\"fOne\">{{t.one}}</view>\r\n          </view>\r\n        </view>\r\n      </block>\r\n    </view>\r\n\r\n    <view class=\"foot\">这里不会告诉你出哪张牌。牌在手上，账在你脑子里。</view>\r\n  </scroll-view>\r\n\r\n  <view class=\"back\" bindtap=\"onBack\">‹ 返 回</view>\r\n</view>\r\n",
  wxss: " \r\n.pg {\r\n  width: 100vw;\r\n  height: 100vh;\r\n  display: flex;\r\n  flex-direction: column;\r\n  background: var(--ink);\r\n}\r\n\r\n \r\n.hd {\r\n  flex: none;\r\n  padding: calc(env(safe-area-inset-top) + 24rpx) 32rpx 20rpx;\r\n  border-bottom: 3rpx solid var(--ink2);\r\n}\r\n\r\n.kicker {\r\n  font-size: 24rpx;\r\n  letter-spacing: 1rpx;\r\n  color: var(--muted);\r\n}\r\n\r\n.h1 {\r\n  margin-top: 8rpx;\r\n  font-size: 40rpx;\r\n  font-weight: 700;\r\n  color: var(--paper);\r\n  letter-spacing: 1rpx;\r\n}\r\n\r\n.sub {\r\n  margin-top: 6rpx;\r\n  font-size: 24rpx;\r\n  color: var(--muted);\r\n}\r\n\r\n.prog {\r\n  margin-top: 16rpx;\r\n}\r\n\r\n.bar {\r\n  height: 8rpx;\r\n  background: var(--ink2);\r\n  border-radius: 0;\r\n  overflow: hidden;\r\n}\r\n\r\n.bar i {\r\n  display: block;\r\n  height: 100%;\r\n  background: linear-gradient(90deg, var(--gold2), var(--gold2));\r\n  transition: width .4s;\r\n}\r\n\r\n.pT {\r\n  margin-top: 8rpx;\r\n  display: flex;\r\n  align-items: baseline;\r\n  font-size: 24rpx;\r\n  color: var(--muted);\r\n}\r\n\r\n.pN {\r\n  font-size: 28rpx;\r\n  font-weight: 700;\r\n  color: var(--gold2);\r\n}\r\n\r\n.pS {\r\n  margin-left: 2rpx;\r\n}\r\n\r\n.pM {\r\n  margin-left: auto;\r\n  font-size: 24rpx;\r\n  color: var(--muted);\r\n}\r\n\r\n \r\n.list {\r\n  flex: 1 1 auto;\r\n  height: 0;\r\n  padding: 0 24rpx;\r\n}\r\n\r\n \r\n.hardBox {\r\n  margin-top: 22rpx;\r\n  padding: 20rpx 22rpx;\r\n  background: rgba(166,56,43,0.14);\r\n  border-left: 6rpx solid var(--red2);\r\n}\r\n\r\n.hbK {\r\n  font-size: 24rpx;\r\n  font-weight: 700;\r\n  color: var(--paper);\r\n  letter-spacing: 1rpx;\r\n}\r\n\r\n.hbD {\r\n  margin-top: 8rpx;\r\n  font-size: 24rpx;\r\n  line-height: 1.6;\r\n  color: var(--paper2);\r\n}\r\n\r\n.hbRow {\r\n  margin-top: 14rpx;\r\n  padding-top: 12rpx;\r\n  border-top: 2rpx dashed rgba(166,56,43,0.35);\r\n}\r\n\r\n.hbN {\r\n  display: block;\r\n  font-size: 24rpx;\r\n  color: var(--paper);\r\n}\r\n\r\n.hbX {\r\n  display: block;\r\n  margin-top: 4rpx;\r\n  font-size: 24rpx;\r\n  color: var(--muted2);\r\n}\r\n\r\n.chHead {\r\n  margin: 26rpx 0 12rpx;\r\n  display: flex;\r\n  align-items: baseline;\r\n  color: var(--gold2);\r\n}\r\n\r\n.chT {\r\n  font-size: 24rpx;\r\n  letter-spacing: 1rpx;\r\n}\r\n\r\n.chN {\r\n  margin-left: auto;\r\n  font-size: 24rpx;\r\n  color: var(--muted);\r\n}\r\n\r\n.item {\r\n  margin-bottom: 16rpx;\r\n  padding: 20rpx;\r\n  background: var(--ink2);\r\n  border: 3rpx solid var(--ink2);\r\n  border-left: 6rpx solid var(--ink3);\r\n}\r\n\r\n.item.open {\r\n  border-color: var(--muted);\r\n  border-left-color: var(--gold2);\r\n  background: var(--ink2);\r\n}\r\n\r\n.item.lock {\r\n  opacity: .55;\r\n  border-left-color: var(--ink2);\r\n  background: var(--ink);\r\n}\r\n\r\n.row1 {\r\n  display: flex;\r\n  align-items: center;\r\n}\r\n\r\n \r\n.trapTag {\r\n  flex: none;\r\n  width: 22px;\r\n  height: 22px;\r\n  margin-right: 8px;\r\n  image-rendering: pixelated;\r\n}\r\n\r\n \r\nbody.landscape #mp-page .pg:has(.chHead)>.hd .kicker {\r\n  font-size: 11px !important;\r\n  letter-spacing: .42em !important;\r\n  color: var(--gold2) !important;\r\n  text-align: left;\r\n}\r\nbody.landscape #mp-page .pg:has(.chHead)>.hd .h1 {\r\n  margin-top: 10px;\r\n  font-size: 32px !important;\r\n  letter-spacing: 0 !important;\r\n  color: var(--paper) !important;\r\n  text-align: left;\r\n}\r\nbody.landscape #mp-page .pg:has(.chHead)>.hd .sub {\r\n  margin-top: 6px;\r\n  font-size: 14px !important;\r\n  color: var(--muted) !important;\r\n  text-align: left;\r\n}\r\n\r\n \r\nbody.landscape #mp-page .pg:has(.chHead)>.list {\r\n  position: absolute !important;\r\n  left: 24px !important;\r\n  right: 24px !important;\r\n  top: 96px !important;\r\n  bottom: 16px !important;\r\n  height: auto !important;\r\n  overflow-y: auto !important;\r\n} \r\n\r\n.nm {\r\n  font-size: 28rpx;\r\n  font-weight: 700;\r\n  color: var(--paper);\r\n  letter-spacing: 1rpx;\r\n}\r\n\r\n.item.lock .nm {\r\n  color: var(--muted);\r\n  letter-spacing: 4rpx;\r\n}\r\n\r\n.lv {\r\n  margin-left: auto;\r\n  padding: 3rpx 10rpx;\r\n  font-size: 24rpx;\r\n  color: var(--muted);\r\n  border: 2rpx solid var(--ink2);\r\n  border-radius: 0;\r\n}\r\n\r\n.lv.met {\r\n  color: var(--blue);\r\n  border-color: var(--blue);\r\n}\r\n\r\n.lv.done {\r\n  color: var(--ink2);\r\n  background: var(--gold2);\r\n  border-color: var(--gold2);\r\n  font-weight: 700;\r\n}\r\n\r\n.one {\r\n  margin-top: 8rpx;\r\n  font-size: 24rpx;\r\n  color: var(--muted2);\r\n  line-height: 1.6;\r\n}\r\n\r\n \r\n.body {\r\n  margin-top: 16rpx;\r\n  padding-top: 16rpx;\r\n  border-top: 2rpx dashed var(--ink3);\r\n}\r\n\r\n.blk {\r\n  margin-bottom: 16rpx;\r\n}\r\n\r\n.blk:last-child {\r\n  margin-bottom: 0;\r\n}\r\n\r\n.bk {\r\n  font-size: 24rpx;\r\n  letter-spacing: 1rpx;\r\n  color: var(--gold);\r\n  margin-bottom: 6rpx;\r\n}\r\n\r\n.bv {\r\n  font-size: 24rpx;\r\n  line-height: 1.6;\r\n  color: var(--muted2);\r\n}\r\n\r\n.bv.say {\r\n  color: var(--muted2);\r\n}\r\n\r\n.bv.calc {\r\n  color: var(--green2);\r\n}\r\n\r\n.blk.real {\r\n  padding: 14rpx 16rpx;\r\n  background: rgba(216,174,85,.07);\r\n  border-left: 4rpx solid var(--gold);\r\n}\r\n\r\n.blk.real .bk {\r\n  color: var(--gold2);\r\n}\r\n\r\n.blk.real .bv {\r\n  color: var(--paper);\r\n  font-size: 24rpx;\r\n}\r\n\r\n.hook {\r\n  padding: 14rpx 16rpx;\r\n  font-size: 24rpx;\r\n  line-height: 1.6;\r\n  color: var(--blue);\r\n  background: rgba(130,166,180,.1);\r\n  border-left: 4rpx solid var(--blue);\r\n}\r\n\r\n.more {\r\n  margin-top: 14rpx;\r\n  text-align: right;\r\n  font-size: 24rpx;\r\n  color: var(--muted);\r\n}\r\n\r\n.item.open .more {\r\n  color: var(--gold2);\r\n}\r\n\r\n \r\n.future {\r\n  margin: 34rpx 0 20rpx;\r\n  padding: 20rpx;\r\n  border: 2rpx dashed var(--ink2);\r\n  border-radius: 0;\r\n}\r\n\r\n.fHead {\r\n  display: flex;\r\n  align-items: center;\r\n}\r\n\r\n.fT {\r\n  font-size: 24rpx;\r\n  color: var(--muted);\r\n  letter-spacing: 1rpx;\r\n}\r\n\r\n.fA {\r\n  margin-left: auto;\r\n  font-size: 24rpx;\r\n  color: var(--muted);\r\n}\r\n\r\n.fTip {\r\n  margin-top: 8rpx;\r\n  font-size: 24rpx;\r\n  line-height: 1.6;\r\n  color: var(--muted);\r\n}\r\n\r\n.fCh {\r\n  margin: 18rpx 0 8rpx;\r\n  font-size: 24rpx;\r\n  letter-spacing: 1rpx;\r\n  color: var(--muted);\r\n}\r\n\r\n.fItem {\r\n  padding: 10rpx 0;\r\n  border-bottom: 2rpx solid var(--ink2);\r\n}\r\n\r\n.fNm {\r\n  font-size: 24rpx;\r\n  color: var(--muted2);\r\n}\r\n\r\n.fOne {\r\n  margin-top: 3rpx;\r\n  font-size: 24rpx;\r\n  color: var(--muted);\r\n  line-height: 1.6;\r\n}\r\n\r\n.foot {\r\n  padding: 26rpx 8rpx 40rpx;\r\n  font-size: 24rpx;\r\n  line-height: 1.6;\r\n  color: var(--muted);\r\n  text-align: center;\r\n}\r\n\r\n \r\n.back {\r\n  flex: none;\r\n  padding: 22rpx 0 calc(env(safe-area-inset-bottom) + 22rpx);\r\n  text-align: center;\r\n  font-size: 24rpx;\r\n  letter-spacing: 1rpx;\r\n  color: var(--muted2);\r\n  background: var(--ink);\r\n  border-top: 3rpx solid var(--ink2);\r\n}\r\n\r\n.back:active {\r\n  color: var(--gold2);\r\n}\r\n",
  json: {"navigationStyle":"custom","disableScroll":true},
  conf: null
};
__def("pages/traps/traps", function(module, exports, require){
  var __pageConf = null;
  var Page = function(c){ __pageConf = c; };
  var Component = function(c){ __pageConf = c; };
  const K = require('lib/knowledge');

Page({
  data: {
    groups: [],
    locked: [],
    futureOpen: false,
    futureCount: 0,
    done: 0, met: 0, total: 0, pct: 0,
    hard: [], hardN: 0
  },

  onLoad() {
    this._open = {};
    this.build();
  },

  onShow() {
    this.build();
  },

  build() {
    const st = K.stats();
    const open = this._open || {};
    const groups = K.byNight().map((g) => Object.assign({}, g, {
      items: g.items.map((t) => Object.assign({}, t, {
        open: !!open[t.id] && t.lv >= 1
      }))
    }));
    const locked = K.lockedGroups();
    let hard = [];
    try { hard = K.hardList(); } catch (e) { hard = []; }
    this.setData({
      groups: groups,
      locked: locked,
      hard: hard, hardN: hard.length,
      futureCount: locked.reduce((n, g) => n + g.items.length, 0),
      done: st.done, met: st.met, total: st.total,
      pct: st.total ? Math.round((st.done / st.total) * 100) : 0
    });
  },

  onToggle(e) {
    const id = e.currentTarget.dataset.id;
    if (!id) return;
    const lv = K.levelOf(id);
    if (lv < 1) {
      wx.showToast({ title: '先在那一夜碰到它', icon: 'none' });
      return;
    }
    this._open[id] = !this._open[id];
    this.build();
    try { wx.vibrateShort({ type: 'light' }); } catch (err) {}
  },

  onFuture() {
    this.setData({ futureOpen: !this.data.futureOpen });
  },

  onBack() {
    const pages = getCurrentPages();
    if (pages.length > 1) wx.navigateBack({ delta: 1 });
    else wx.redirectTo({ url: '/pages/index/index' });
  }
});

  module.exports = __pageConf;
});

__MP__.pages["pages/archive/archive"] = {
  wxml: "<view class=\"pg arch\">\n  <view class=\"hd\">\n    <view class=\"hdRow\">\n      <view class=\"back\" bindtap=\"onBack\">‹ 返 回</view>\n      <view class=\"kicker\">A R C H I V E</view>\n      <view class=\"sp\"></view>\n    </view>\n    <view class=\"h1\">铺子档案</view>\n    <view class=\"sub\">你做过什么、每张牌为什么是这个数</view>\n    <view class=\"tabs\">\n      <view class=\"tb {{tab === 'ach' ? 'on' : ''}}\" data-t=\"ach\" bindtap=\"onTab\">成就簿</view>\n      <view class=\"tb {{tab === 'card' ? 'on' : ''}}\" data-t=\"card\" bindtap=\"onTab\">牌库说明</view>\n      <view class=\"tb {{tab === 'cycle' ? 'on' : ''}}\" data-t=\"cycle\" bindtap=\"onTab\">轮次规则</view>\n    </view>\n    <view class=\"opt\" bindtap=\"onToggleHurt\">\n      <text>敌方这一手掉多少</text>\n      <text class=\"sw {{showHurt ? 'on' : ''}}\">{{showHurt ? '显示' : '只给现象'}}</text>\n    </view>\n  </view>\n\n  <scroll-view class=\"list\" scroll-y=\"true\">\n    \n    <block wx:if=\"{{tab === 'ach'}}\">\n      <view class=\"sum\">留下 {{ach.got}} / {{ach.total}} 件事</view>\n      <view class=\"note\">成就不发钱、不发信用。它只是账本记得你做过什么。</view>\n      <view wx:for=\"{{ach.list}}\" wx:key=\"id\" class=\"it {{item.got ? 'got' : ''}}\">\n        <view class=\"seal\">{{item.got ? '✓' : '？'}}</view>\n        <view class=\"itx\">\n          <view class=\"nm\">{{item.n}}</view>\n          <view class=\"d\">{{item.d}}</view>\n        </view>\n      </view>\n    </block>\n\n    \n    <block wx:if=\"{{tab === 'card'}}\">\n      <view class=\"sum\">{{cards.length}} 张牌 · 起手气势 {{consts.en0}}/{{consts.enMax}} · 每回合最多 {{consts.plays}} 张</view>\n      <view class=\"note\">所有数值都还没有真人试玩记录。这里写的是「为什么先定成这个数」和「靠什么验证」，不是保证它已经平衡。</view>\n      <view wx:for=\"{{cards}}\" wx:key=\"id\" class=\"it card\">\n        <view class=\"cn\">\n          <text class=\"nm\">{{item.n}}</text>\n          <text class=\"cost\">{{item.cost}} 气</text>\n        </view>\n        <view class=\"d\">{{item.tx}}</view>\n        <view class=\"nums\">伤害 {{item.dmg}} · 减伤 {{item.block}} · 抽 {{item.draw}} · 回气 {{item.en}}<text wx:if=\"{{item.pierce}}\"> · 穿透</text><text wx:if=\"{{item.cleanse}}\"> · 清标记</text></view>\n        <view class=\"why\"><text class=\"wk\">为什么是这个数</text>{{item.why}}</view>\n        <view class=\"vf\"><text class=\"wk\">怎么验证</text>{{item.verify}}</view>\n      </view>\n    </block>\n\n    \n    <block wx:if=\"{{tab === 'cycle'}}\">\n      <view class=\"sum\">这一轮 · 第 {{cycle.now}} 周目</view>\n      <view class=\"note\">账魇的记性（押错的那笔下一夜换皮再来）只管这一轮。二周目是整季重新开门：学到的东西留下，规矩变紧。</view>\n      <view class=\"it card\">\n        <view class=\"nm\">当前难度系数 ×{{cycle.scale}}</view>\n        <view class=\"d\">下一轮 ×{{cycle.next}}。敌人的招按这个系数掏钱，敌血也按它加厚。第一周目系数恒为 1，一个字节都没改。</view>\n      </view>\n      <view class=\"it card\">\n        <view class=\"nm\">上一轮的旧账</view>\n        <view class=\"d\">第二周目起，每回合抽屉再少 2%。它不是今晚这张单子上的条款，划不掉——只能靠多算一遍熬过去。</view>\n      </view>\n      <view class=\"it card\">\n        <view class=\"nm\">留下什么 · 清掉什么</view>\n        <view class=\"d\">留下：知识手册、成就、周目数。清掉：现金、信用、夜数、柜上的工钱和货、账魇的记性。不清记性的话，第二周目第一夜就摆着上轮押错的账，惩罚和行为对不上。</view>\n      </view>\n      <view class=\"it card\">\n        <view class=\"nm\">这套难度还没验过</view>\n        <view class=\"d\" wx:for=\"{{cycle.verify}}\" wx:key=\"*this\">{{index + 1}}. {{item}}</view>\n      </view>\n    </block>\n\n    <view class=\"foot\">数字和规则都从代码里现取，不在这页另存一份。</view>\n  </scroll-view>\n</view>\n",
  wxss: " \n.pg { width: 100vw; height: 100vh; display: flex; flex-direction: column; background: var(--ink); }\n.hd { flex: none; padding: calc(env(safe-area-inset-top) + 18rpx) 28rpx 16rpx; border-bottom: 3rpx solid var(--ink2); }\n.hdRow { display: flex; align-items: center; }\n.back { flex: none; width: 130rpx; font-size: 24rpx; color: var(--muted2); letter-spacing: 1rpx; }\n.back:active { color: var(--gold2); }\n.hdRow .kicker { flex: 1; text-align: center; font-size: 24rpx; color: var(--muted); letter-spacing: 5rpx; }\n.sp { flex: none; width: 130rpx; }\n.h1 { margin-top: 10rpx; font-size: 40rpx; font-weight: 700; color: var(--paper); letter-spacing: 4rpx; }\n.sub { margin-top: 4rpx; font-size: 24rpx; color: var(--muted); }\n.tabs { display: flex; margin-top: 18rpx; border-bottom: 2rpx solid var(--ink2); }\n.tb { flex: 1; text-align: center; padding: 12rpx 0; font-size: 24rpx; color: var(--muted); letter-spacing: 2rpx; }\n.tb.on { color: var(--gold2); border-bottom: 4rpx solid var(--gold2); font-weight: 700; }\n\n.list { flex: 1 1 auto; height: 0; padding: 16rpx 24rpx 40rpx; box-sizing: border-box; }\n.sum { font-size: 24rpx; color: var(--gold2); margin: 4rpx 0 8rpx; }\n.note { font-size: 24rpx; color: var(--muted); line-height: 1.6; margin-bottom: 16rpx; padding: 12rpx 14rpx; background: var(--ink); border-left: 4rpx solid var(--muted); }\n.it { display: flex; align-items: flex-start; padding: 16rpx; margin-bottom: 12rpx; background: var(--ink); border: 2rpx solid var(--ink2); border-radius: 0; }\n.it.got { border-color: var(--gold); background: var(--ink); }\n.seal { flex: none; width: 54rpx; height: 54rpx; line-height: 1.35; text-align: center; font-size: 28rpx; color: var(--muted); border: 2rpx solid var(--ink3); border-radius: 0; margin-right: 14rpx; }\n.got .seal { color: var(--gold2); border-color: var(--gold2); }\n.itx { flex: 1; }\n.nm { font-size: 28rpx; color: var(--paper); font-weight: 700; }\n.d { font-size: 24rpx; color: var(--muted2); line-height: 1.6; margin-top: 6rpx; }\n.it.card { display: block; }\n.cn { display: flex; align-items: center; justify-content: space-between; }\n.cost { font-size: 24rpx; color: var(--gold2); }\n.nums { font-size: 24rpx; color: var(--blue); margin-top: 8rpx; }\n.why, .vf { font-size: 24rpx; color: var(--muted2); line-height: 1.6; margin-top: 10rpx; }\n.vf { color: var(--muted); }\n.wk { color: var(--gold2); margin-right: 10rpx; }\n.foot { font-size: 24rpx; color: var(--muted); text-align: center; padding: 20rpx 0; }\n \n.opt { display: flex; align-items: center; justify-content: space-between; margin-top: 14rpx; font-size: 24rpx; color: var(--muted2); }\n.sw { display: inline-flex; align-items: center; justify-content: center; min-height: 88rpx; min-width: 88rpx; padding: 6rpx 16rpx; border: 2rpx solid var(--muted); border-radius: 0; color: var(--muted2); }   \n.sw.on { color: var(--gold2); border-color: var(--gold); }\n\n \nbody.landscape #mp-page .pg.arch>.hd .kicker {\n  font-size: 11px !important;\n  letter-spacing: .42em !important;\n  color: var(--gold2) !important;\n}\nbody.landscape #mp-page .pg.arch>.hd .h1 {\n  margin-top: 10px;\n  font-size: 32px !important;\n  letter-spacing: 0 !important;\n  color: var(--paper) !important;\n}\nbody.landscape #mp-page .pg.arch>.hd .sub {\n  margin-top: 6px;\n  font-size: 14px !important;\n  color: var(--muted) !important;\n} \n",
  json: {"navigationStyle":"custom","disableScroll":true},
  conf: null
};
__def("pages/archive/archive", function(module, exports, require){
  var __pageConf = null;
  var Page = function(c){ __pageConf = c; };
  var Component = function(c){ __pageConf = c; };
  const A = require('lib/achieve');
const C = require('lib/cardbook');
const Y = require('lib/cycle');

Page({
  data: {
    tab: 'ach',
    ach: null, cards: null, consts: null, cycle: null, showHurt: true
  },

  onLoad() { this.build(); },
  onShow() { this.build(); },

  build() {
    const cb = C.view();
    const f = (getApp().globalData && getApp().globalData.flags) || {};
    const cyc = Math.max(1, Math.round(Number(f.cycle) || 1));
    this.setData({
      ach: A.view(),
      cards: cb.list,
      consts: cb.constants,
      showHurt: f.showHurt !== false,
      cycle: {
        now: cyc,
        scale: Y.scaleOf(cyc),
        next: Y.scaleOf(cyc + 1),
        verify: Y.verify
      }
    });
  },

  onTab(e) { this.setData({ tab: e.currentTarget.dataset.t }); },

  onToggleHurt() {
    const v = !this.data.showHurt;
    try { getApp().save({ showHurt: v }); } catch (e) {}
    this.setData({ showHurt: v });
  },

  onBack() {
    const pages = getCurrentPages();
    if (pages.length > 1) wx.navigateBack({ delta: 1 });
    else wx.redirectTo({ url: '/pages/index/index' });
  }
});

  module.exports = __pageConf;
});

__MP__.pages["pages/saves/saves"] = {
  wxml: "<view class=\"pg sav\">\n  \n  <view class=\"savHd\">\n    <view class=\"savHdRow\">\n      <view class=\"back\" bindtap=\"onBack\">‹ 返 回</view>\n      <view class=\"kicker\">L E D G E R S</view>\n      <view class=\"sp\"></view>\n    </view>\n    <view class=\"savH1\">账 本</view>\n    <view class=\"savSub\">三格账，各归各的。换格不删东西。</view>\n  </view>\n\n  <scroll-view class=\"savList\" scroll-y=\"true\">\n    <view class=\"savCard {{s.active ? 'on' : ''}} {{s.empty ? 'mt' : ''}}\" wx:for=\"{{slots}}\" wx:key=\"n\" data-n=\"{{s.n}}\" bindtap=\"onPick\">\n      <view class=\"savTop\">\n        <view class=\"savName\">{{s.name}}</view>\n        <view class=\"savTag\" wx:if=\"{{s.active}}\">正 在 用</view>\n        <view class=\"savTag ghost\" wx:elif=\"{{!s.empty}}\">有 档</view>\n        <view class=\"savTag dim\" wx:else>空 白</view>\n      </view>\n\n      <view class=\"savLine\">{{s.line}}</view>\n      <view class=\"savSub2\" wx:if=\"{{s.endlessTx}}\">{{s.endlessTx}}</view>\n      <view class=\"savSub2\" wx:if=\"{{s.purseTx}}\">{{s.purseTx}}</view>\n      <view class=\"savFoot\">{{s.sub}}</view>\n\n      \n      <view class=\"savClear\" wx:if=\"{{!s.active && !s.empty}}\" data-n=\"{{s.n}}\" catchtap=\"onAskClear\">清空这一格</view>\n\n      \n      <view class=\"savAsk\" wx:if=\"{{pending === s.n}}\">\n        <view class=\"savAskTx\">{{pendingKind === 'clear' ? '清空这一格？里面的进度就没了。' : '换到这一格？别的那格不会丢。'}}</view>\n        <view class=\"savAskRow\">\n          <view class=\"savBtn no\" catchtap=\"onCancel\">算 了</view>\n          <view class=\"savBtn yes\" catchtap=\"onConfirm\">{{pendingKind === 'clear' ? '清 空' : '换 过 去'}}</view>\n        </view>\n      </view>\n    </view>\n\n    <view class=\"savNote\">换格之后回到封面，接着打的就是这一格的账。知识卡、工钱、赊货簿都跟着格子走。</view>\n  </scroll-view>\n</view>\n",
  wxss: " \n\n \n\n.pg.sav {\n  display: flex;\n  flex-direction: column;\n  height: 100%;\n  box-sizing: border-box;\n  background: #17130F;\n  color: var(--paper);\n}\n\n.pg.sav .savHd {\n  flex: none;\n  padding: 32rpx 40rpx 16rpx;\n}\n\n.pg.sav .savHdRow {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n}\n\n.pg.sav .back {\n  min-width: 88rpx;\n  min-height: 88rpx;\n  display: flex;\n  align-items: center;\n  font-size: 24rpx;\n  letter-spacing: 1rpx;\n  color: var(--muted);\n}\n\n.pg.sav .kicker {\n  font-size: 24rpx;\n  letter-spacing: 1rpx;\n  color: var(--gold2);\n}\n\n.pg.sav .sp { width: 88rpx; }\n\n.pg.sav .savH1 {\n  margin-top: 8rpx;\n  font-size: 40rpx;\n  letter-spacing: 8rpx;\n  color: var(--gold2);\n}\n\n.pg.sav .savSub {\n  margin-top: 6rpx;\n  font-size: 24rpx;\n  line-height: 1.35;\n  color: var(--muted);\n}\n\n.pg.sav .savList {\n  flex: 1;\n  min-height: 0;\n  padding: 8rpx 40rpx 40rpx;\n  box-sizing: border-box;\n  overflow-x: hidden;\n  overflow-y: auto;\n}\n\n.pg.sav .savCard {\n  position: relative;\n  margin-bottom: 20rpx;\n  padding: 24rpx 24rpx 20rpx;\n  background: rgba(35, 39, 43, 0.92);\n  border: 2rpx solid rgba(216, 174, 85, 0.28);\n  border-left: 6rpx solid rgba(216, 174, 85, 0.60);\n}\n\n \n.pg.sav .savCard.on {\n  background: rgba(216, 174, 85, 0.12);\n  border-color: rgba(216, 174, 85, 0.72);\n  border-left-width: 10rpx;\n}\n\n \n.pg.sav .savCard.mt {\n  background: rgba(35, 39, 43, 0.62);\n}\n\n.pg.sav .savTop {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n}\n\n.pg.sav .savName {\n  font-size: 32rpx;\n  letter-spacing: 2rpx;\n  color: var(--paper);\n}\n\n.pg.sav .savTag {\n  font-size: 24rpx;\n  letter-spacing: 1rpx;\n  padding: 4rpx 12rpx;\n  color: #17130F;\n  background: var(--gold2);\n}\n\n.pg.sav .savTag.ghost {\n  color: var(--gold2);\n  background: transparent;\n  border: 2rpx solid rgba(216, 174, 85, 0.55);\n}\n\n.pg.sav .savTag.dim {\n  color: var(--muted);\n  background: transparent;\n  border: 2rpx solid rgba(160, 160, 160, 0.28);\n}\n\n.pg.sav .savLine {\n  margin-top: 12rpx;\n  font-size: 28rpx;\n  line-height: 1.35;\n  color: var(--gold2);\n}\n\n.pg.sav .savSub2 {\n  margin-top: 4rpx;\n  font-size: 24rpx;\n  line-height: 1.35;\n  color: var(--paper);\n  opacity: 0.86;\n}\n\n.pg.sav .savFoot {\n  margin-top: 10rpx;\n  font-size: 24rpx;\n  line-height: 1.35;\n  color: var(--muted);\n}\n\n.pg.sav .savClear {\n  margin-top: 16rpx;\n  font-size: 24rpx;\n  line-height: 1.35;\n  letter-spacing: 1rpx;\n  color: var(--muted);\n  text-decoration: underline;\n}\n\n \n.pg.sav .savAsk {\n  margin-top: 18rpx;\n  padding: 16rpx;\n  background: rgba(23, 19, 15, 0.96);\n  border: 2rpx solid var(--gold2);\n}\n\n.pg.sav .savAskTx {\n  font-size: 24rpx;\n  line-height: 1.35;\n  color: var(--paper);\n}\n\n.pg.sav .savAskRow {\n  display: flex;\n  justify-content: flex-end;\n  margin-top: 12rpx;\n}\n\n.pg.sav .savBtn {\n  min-width: 160rpx;\n  min-height: 72rpx;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  margin-left: 16rpx;\n  font-size: 24rpx;\n  letter-spacing: 1rpx;\n  border: 2rpx solid rgba(216, 174, 85, 0.55);\n}\n\n.pg.sav .savBtn.no { color: var(--muted); }\n.pg.sav .savBtn.yes { color: #17130F; background: var(--gold2); }\n\n.pg.sav .savNote {\n  margin-top: 8rpx;\n  font-size: 24rpx;\n  line-height: 1.35;\n  color: var(--muted);\n}\n\n \n\nbody.landscape #mp-page .pg.sav {\n  background: #17130F;\n}\n\nbody.landscape #mp-page .pg.sav .savHd {\n  padding: 22px 48px 10px;\n}\n\nbody.landscape #mp-page .pg.sav .back {\n  min-width: 64px;\n  min-height: 40px;\n  font-size: 14px !important;\n  line-height: 20px !important;\n  letter-spacing: 1px !important;\n}\n\nbody.landscape #mp-page .pg.sav .kicker {\n  font-size: 13px !important;\n  line-height: 20px !important;\n  letter-spacing: 3px !important;\n}\n\nbody.landscape #mp-page .pg.sav .sp { width: 64px; }\n\nbody.landscape #mp-page .pg.sav .savH1 {\n  margin-top: 2px;\n  font-size: 30px !important;\n  line-height: 40px !important;\n  letter-spacing: 10px !important;\n}\n\nbody.landscape #mp-page .pg.sav .savSub {\n  margin-top: 2px;\n  font-size: 13px !important;\n  line-height: 20px !important;\n  letter-spacing: 1px !important;\n}\n\n \nbody.landscape #mp-page .pg.sav .savList {\n  display: flex;\n  align-items: flex-start;\n  gap: 18px;\n  padding: 6px 48px 20px;\n  overflow: visible;\n}\n\nbody.landscape #mp-page .pg.sav .savCard {\n  flex: 1 1 0;\n  min-width: 0;\n  margin-bottom: 0;\n  padding: 14px 16px 12px;\n  border-width: 1px;\n  border-left-width: 3px;\n  cursor: pointer;\n}\n\nbody.landscape #mp-page .pg.sav .savCard.on {\n  border-left-width: 5px;\n}\n\nbody.landscape #mp-page .pg.sav .savName {\n  font-size: 20px !important;\n  line-height: 28px !important;\n  letter-spacing: 3px !important;\n}\n\nbody.landscape #mp-page .pg.sav .savTag {\n  font-size: 13px !important;\n  line-height: 20px !important;\n  letter-spacing: 1px !important;\n  padding: 2px 8px;\n}\n\nbody.landscape #mp-page .pg.sav .savLine {\n  margin-top: 8px;\n  font-size: 17px !important;\n  line-height: 26px !important;\n  letter-spacing: 1px !important;\n}\n\nbody.landscape #mp-page .pg.sav .savSub2 {\n  margin-top: 2px;\n  font-size: 14px !important;\n  line-height: 20px !important;\n  letter-spacing: 0.5px !important;\n}\n\nbody.landscape #mp-page .pg.sav .savFoot {\n  margin-top: 6px;\n  font-size: 13px !important;\n  line-height: 20px !important;\n  letter-spacing: 0.5px !important;\n}\n\nbody.landscape #mp-page .pg.sav .savClear {\n  margin-top: 10px;\n  font-size: 13px !important;\n  line-height: 20px !important;\n}\n\nbody.landscape #mp-page .pg.sav .savAsk {\n  margin-top: 10px;\n  padding: 10px;\n}\n\nbody.landscape #mp-page .pg.sav .savAskTx {\n  font-size: 13px !important;\n  line-height: 20px !important;\n}\n\nbody.landscape #mp-page .pg.sav .savBtn {\n  min-width: 88px;\n  min-height: 34px;\n  margin-left: 10px;\n  font-size: 14px !important;\n  line-height: 20px !important;\n  letter-spacing: 1px !important;\n}\n\nbody.landscape #mp-page .pg.sav .savNote {\n  display: none;\n}\n",
  json: {},
  conf: null
};
__def("pages/saves/saves", function(module, exports, require){
  var __pageConf = null;
  var Page = function(c){ __pageConf = c; };
  var Component = function(c){ __pageConf = c; };
  const ST = require('lib/store');
const I18N = require('lib/i18n');

const NUM = ['', '一', '二', '三'];

function dayTx(ms) { return I18N.dateTx(ms); }

Page({
  data: {
    slots: [],
    active: 1,
    pending: 0,     /* 正在等确认的槽号；0 = 没有 */
    pendingKind: '' /* 'switch' | 'clear' */
  },

  onLoad() { this.refresh(); },
  onShow() { this.refresh(); },

  refresh() {
    let active = 1;
    try { active = ST.setSlot(ST.slot()); } catch (e) {}
    let list = [];
    try { list = ST.allSlots(); } catch (e) { list = []; }
    const slots = [];
    for (let i = 0; i < 3; i++) {
      const s = list[i] || { n: i + 1, empty: true, night: 1, cycle: 1, endlessBest: 0, purse: 0, savedAt: 0 };
      slots.push({
        n: s.n,
        name: I18N.tr(NUM[s.n] + '号账'),
        empty: !!s.empty,
        active: s.n === active,
        night: s.night,
        cycle: s.cycle,
        endlessBest: s.endlessBest,
        line: s.empty ? I18N.tr('空着') : I18N.tr('第 ' + s.night + ' 夜 · 第 ' + s.cycle + ' 周目'),
        sub: s.empty
          ? I18N.tr('点它就在这一格从头开一局')
          : (s.savedAt ? dayTx(s.savedAt) : dayTx(0)),
        endlessTx: s.endlessBest > 0 ? I18N.tr('无尽 · 最好第 ' + s.endlessBest + ' 夜') : '',
        purseTx: s.empty ? '' : I18N.tr('柜子 ' + s.purse + ' 文')
      });
    }
    this.setData({ slots: slots, active: active });
  },

  onPick(e) {
    const n = Math.round(Number((e.currentTarget.dataset || {}).n) || 0);
    if (!n) return;
    if (n === this.data.active) {
      try { wx.showToast({ title: '正在用这一格', icon: 'none' }); } catch (err) {}
      return;
    }
    this.setData({ pending: n, pendingKind: 'switch' });
  },

  onAskClear(e) {
    const n = Math.round(Number((e.currentTarget.dataset || {}).n) || 0);
    if (!n || n === this.data.active) return;
    this.setData({ pending: n, pendingKind: 'clear' });
  },

  onCancel() { this.setData({ pending: 0, pendingKind: '' }); },

  onConfirm() {
    const n = this.data.pending;
    const kind = this.data.pendingKind;
    if (!n) return;
    if (kind === 'clear') {
      try { ST.clearSlot(n); } catch (e) {}
      this.setData({ pending: 0, pendingKind: '' });
      this.refresh();
      try { wx.showToast({ title: NUM[n] + '号账已清空', icon: 'none' }); } catch (e) {}
      return;
    }
    try { getApp().switchSlot(n); } catch (e) {}
    this.setData({ pending: 0, pendingKind: '' });
    this.refresh();
    try { wx.showToast({ title: '换到' + NUM[n] + '号账', icon: 'none' }); } catch (e) {}
  },

  onBack() {
    const pages = getCurrentPages();
    if (pages.length > 1) wx.navigateBack({ delta: 1 });
    else wx.redirectTo({ url: '/pages/index/index' });
  }
});

  module.exports = __pageConf;
});

__MP__.pages["pages/settings/settings"] = {
  wxml: "<view class=\"pg set\">\r\n  \r\n  <view class=\"setHd\">\r\n    <view class=\"setHdRow\">\r\n      <view class=\"back\" bindtap=\"onBack\">‹ 返 回</view>\r\n      <view class=\"kicker\">S E T T I N G S</view>\r\n      <view class=\"sp\"></view>\r\n    </view>\r\n    <view class=\"setH1\">设置</view>\r\n    <view class=\"setSub\">改了立刻生效，存在本地，不上传</view>\r\n  </view>\r\n\r\n  \r\n  <scroll-view class=\"setList\" scroll-y=\"true\">\r\n    <view class=\"setRow\" data-set=\"bgm\" bindtap=\"onRow\">\r\n      <view class=\"setTx\">\r\n        <view class=\"setName\">主音量</view>\r\n        <view class=\"setNote\">铺子里的环境声与主题曲</view>\r\n      </view>\r\n      <view class=\"setVal\">{{bgmTx}}</view>\r\n      <view class=\"setStep\" catchtap=\"onRow\" data-set=\"bgm\">＋</view>\r\n    </view>\r\n\r\n    <view class=\"setRow\" data-set=\"sfx\" bindtap=\"onRow\">\r\n      <view class=\"setTx\">\r\n        <view class=\"setName\">音效</view>\r\n        <view class=\"setNote\">出牌、破招、翻账的短音</view>\r\n      </view>\r\n      <view class=\"setVal\">{{sfx}}%</view>\r\n      <view class=\"setStep\" catchtap=\"onRow\" data-set=\"sfx\">＋</view>\r\n    </view>\r\n\r\n    <view class=\"setRow\" data-set=\"fullscreen\" bindtap=\"onRow\">\r\n      <view class=\"setTx\">\r\n        <view class=\"setName\">全屏</view>\r\n        <view class=\"setNote\">桌面端把窗口铺满屏幕</view>\r\n      </view>\r\n      <view class=\"setVal\">{{fullscreen ? '开' : '关'}}</view>\r\n      <view class=\"setStep\" catchtap=\"onRow\" data-set=\"fullscreen\">↺</view>\r\n    </view>\r\n\r\n    <view class=\"setRow\" data-set=\"coach\" bindtap=\"onRow\">\r\n      <view class=\"setTx\">\r\n        <view class=\"setName\">场边提示</view>\r\n        <view class=\"setNote\">云掌柜在你出牌前点一句「该看哪个数」</view>\r\n      </view>\r\n      <view class=\"setVal\">{{coach ? '开' : '关'}}</view>\r\n      <view class=\"setStep\" catchtap=\"onRow\" data-set=\"coach\">↺</view>\r\n    </view>\r\n\r\n    <view class=\"setRow\" data-set=\"reroll\" bindtap=\"onRow\">\n      <view class=\"setTx\">\n        <view class=\"setName\">重摸手牌</view>\n        <view class=\"setNote\">默认关。打开后每夜第一手前能换一手牌，进阶越高次数越少</view>\n      </view>\n      <view class=\"setVal\">{{reroll ? '开' : '关'}}</view>\n      <view class=\"setStep\" catchtap=\"onRow\" data-set=\"reroll\">↺</view>\n    </view>\n\n    <view class=\"setRow\" data-set=\"colorblind\" bindtap=\"onRow\">\n      <view class=\"setTx\">\n        <view class=\"setName\">色盲模式</view>\n        <view class=\"setNote\">结算账目正负改用蓝/橙，不用红/绿</view>\n      </view>\n      <view class=\"setVal\">{{colorblind ? '开' : '关'}}</view>\n      <view class=\"setStep\" catchtap=\"onRow\" data-set=\"colorblind\">↺</view>\n    </view>\n\n    <view class=\"setRow\" data-set=\"asc\" bindtap=\"onRow\">\n      <view class=\"setTx\">\n        <view class=\"setName\">进阶难度</view>\n        <view class=\"setNote\">每级敌账多一口气；0 为标准</view>\n      </view>\n      <view class=\"setVal lang\">{{ascTx}}</view>\n      <view class=\"setStep\" catchtap=\"onRow\" data-set=\"asc\">↺</view>\n    </view>\n\n    <view class=\"setRow\" data-set=\"cloud\" bindtap=\"onRow\">\n      <view class=\"setTx\">\n        <view class=\"setName\">云存档</view>\n        <view class=\"setNote\">Steam 版接通后自动同步；当前只存本地</view>\n      </view>\n      <view class=\"setVal lang\">{{cloudTx}}</view>\n      <view class=\"setStep\" catchtap=\"onRow\" data-set=\"cloud\">·</view>\n    </view>\n\n    <view class=\"setRow\" data-set=\"lang\" bindtap=\"onRow\">\r\n      <view class=\"setTx\">\r\n        <view class=\"setName\">语言</view>\r\n        <view class=\"setNote\">切界面语言（剧情暂时仍是中文）</view>\r\n      </view>\r\n      <view class=\"setVal lang\">{{langTx}}</view>\r\n      <view class=\"setStep\" catchtap=\"onRow\" data-set=\"lang\">·</view>\r\n    </view>\r\n\r\n    <view class=\"setRow\" data-set=\"home\" bindtap=\"onRow\">\r\n      <view class=\"setTx\">\r\n        <view class=\"setName\">返回标题</view>\r\n        <view class=\"setNote\">这一夜不算，进度照旧</view>\r\n      </view>\r\n      <view class=\"setVal\">›</view>\r\n    </view>\r\n\r\n    <view class=\"setRow\" data-set=\"quit\" bindtap=\"onRow\">\r\n      <view class=\"setTx\">\r\n        <view class=\"setName\">退出</view>\r\n        <view class=\"setNote\">回标题。存档已经落盘，不会丢</view>\r\n      </view>\r\n      <view class=\"setVal\">›</view>\r\n    </view>\r\n\r\n    <view class=\"setFoot\">版本 {{ver}}</view>\r\n  </scroll-view>\r\n</view>\r\n",
  wxss: " \n\n \n\n.pg.set {\n  display: flex;\n  flex-direction: column;\n  height: 100%;\n  box-sizing: border-box;\n  background: #17130F;\n  color: var(--paper);\n}\n\n.pg.set .setHd {\n  flex: none;\n  padding: 32rpx 40rpx 16rpx;\n}\n\n.pg.set .setHdRow {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n}\n\n.pg.set .back {\n  min-width: 88rpx;\n  min-height: 88rpx;\n  display: flex;\n  align-items: center;\n  font-size: 24rpx;\n  letter-spacing: 1rpx;\n  color: var(--muted);\n}\n\n.pg.set .kicker {\n  font-size: 24rpx;\n  letter-spacing: 1rpx;\n  color: var(--gold2);\n}\n\n.pg.set .sp {\n  width: 88rpx;\n}\n\n.pg.set .setH1 {\n  margin-top: 12rpx;\n  font-size: 40rpx;\n  line-height: 1.35;\n  letter-spacing: 1rpx;\n  color: var(--gold2);\n}\n\n.pg.set .setSub {\n  margin-top: 6rpx;\n  font-size: 24rpx;\n  line-height: 1.6;\n  letter-spacing: 1rpx;\n  color: var(--muted);\n}\n\n.pg.set .setList {\n  flex: 1;\n  min-height: 0;\n  width: 700rpx;\n  margin: 8rpx auto 0;\n  padding: 0 0 32rpx;\n  box-sizing: border-box;\n}\n\n.pg.set .setRow {\n  display: flex;\n  align-items: center;\n  min-height: 120rpx;\n  margin-bottom: 14rpx;\n  padding: 16rpx 20rpx;\n  box-sizing: border-box;\n  background: rgba(35, 39, 43, 0.78);\n  border: 2rpx solid rgba(216, 174, 85, 0.32);\n}\n\n.pg.set .setRow:active {\n  background: rgba(216, 174, 85, 0.16);\n  border-color: rgba(216, 174, 85, 0.72);\n}\n\n.pg.set .setTx {\n  flex: 1;\n  min-width: 0;\n}\n\n.pg.set .setName {\n  font-size: 28rpx;\n  line-height: 1.6;\n  letter-spacing: 1rpx;\n  color: var(--paper);\n}\n\n.pg.set .setNote {\n  margin-top: 2rpx;\n  font-size: 24rpx;\n  line-height: 1.6;\n  letter-spacing: 1rpx;\n  color: var(--paper3);\n}\n\n.pg.set .setVal {\n  flex: none;\n  margin-left: 16rpx;\n  font-size: 28rpx;\n  line-height: 1.6;\n  letter-spacing: 1rpx;\n  color: var(--gold2);\n  text-align: right;\n}\n\n.pg.set .setVal.lang {\n  font-size: 24rpx;\n}\n\n.pg.set .setStep {\n  flex: none;\n  margin-left: 16rpx;\n  width: 88rpx;\n  height: 88rpx;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  font-size: 28rpx;\n  line-height: 1.35;\n  letter-spacing: 1rpx;\n  color: var(--gold2);\n  border: 2rpx solid rgba(216, 174, 85, 0.55);\n}\n\n.pg.set .setStep:active {\n  background: rgba(216, 174, 85, 0.22);\n}\n\n.pg.set .setFoot {\n  margin-top: 20rpx;\n  text-align: center;\n  font-size: 24rpx;\n  line-height: 1.6;\n  letter-spacing: 1rpx;\n  color: var(--muted);\n}\n\n \n\n \nbody.landscape #mp-page .pg.set {\n  height: 720px;\n  background-color: #17130F !important;\n}\n\nbody.landscape #mp-page .pg.set .setHd {\n  padding: 22px 40px 12px;\n  border-bottom: 1px solid rgba(216, 174, 85, 0.18);\n}\n\nbody.landscape #mp-page .pg.set .back {\n  min-width: 64px;\n  min-height: 44px;\n  font-size: 14px !important;\n  letter-spacing: 1px !important;\n  cursor: pointer;\n}\n\nbody.landscape #mp-page .pg.set .kicker {\n  font-size: 13px !important;\n  letter-spacing: 5px !important;\n}\n\nbody.landscape #mp-page .pg.set .sp {\n  width: 64px;\n}\n\nbody.landscape #mp-page .pg.set .setH1 {\n  margin-top: 10px;\n  font-size: 32px !important;\n  line-height: 40px !important;\n  letter-spacing: 3px !important;\n}\n\nbody.landscape #mp-page .pg.set .setSub {\n  margin-top: 4px;\n  font-size: 14px !important;\n  line-height: 22px !important;\n  letter-spacing: 0.5px !important;\n}\n\nbody.landscape #mp-page .pg.set .setList {\n  width: 860px;\n  margin: 16px auto 0;\n  padding: 0 0 16px;\n  overflow-x: hidden;\n  overflow-y: auto;\n}\n\n \nbody.landscape #mp-page .pg.set .setRow {\n  min-height: 68px;\n  margin-bottom: 10px;\n  padding: 10px 16px;\n  background: rgba(35, 39, 43, 0.92);\n  border: 1px solid rgba(216, 174, 85, 0.28);\n  border-left: 3px solid rgba(216, 174, 85, 0.60);\n  cursor: pointer;\n}\n\nbody.landscape #mp-page .pg.set .setRow:hover {\n  background: rgba(216, 174, 85, 0.12);\n  border-color: rgba(216, 174, 85, 0.66);\n}\n\nbody.landscape #mp-page .pg.set .setName {\n  font-size: 17px !important;\n  line-height: 26px !important;\n  letter-spacing: 1px !important;\n}\n\nbody.landscape #mp-page .pg.set .setNote {\n  margin-top: 1px;\n  font-size: 13px !important;\n  line-height: 20px !important;\n  letter-spacing: 0.5px !important;\n}\n\nbody.landscape #mp-page .pg.set .setVal {\n  margin-left: 14px;\n  font-size: 17px !important;\n  line-height: 26px !important;\n  letter-spacing: 1px !important;\n  min-width: 62px;\n}\n\nbody.landscape #mp-page .pg.set .setVal.lang {\n  font-size: 14px !important;\n}\n\nbody.landscape #mp-page .pg.set .setStep {\n  margin-left: 14px;\n  width: 44px;\n  height: 44px;\n  font-size: 18px !important;\n  line-height: 24px !important;\n  border: 1px solid rgba(216, 174, 85, 0.55);\n}\n\nbody.landscape #mp-page .pg.set .setFoot {\n  margin-top: 14px;\n  font-size: 13px !important;\n  line-height: 20px !important;\n}\n",
  json: {},
  conf: null
};
__def("pages/settings/settings", function(module, exports, require){
  var __pageConf = null;
  var Page = function(c){ __pageConf = c; };
  var Component = function(c){ __pageConf = c; };
  const SFX = require('lib/sfx');
const I18N = require('lib/i18n');
const TUT = require('lib/tutorial');
const SG = require('lib/saveguard');
const ASC = require('lib/ascension');

const KEY = 'lt-settings-v1';
const PC_VOL = 'pc-vol';       /* web/pc.js 的总线音量键（0..1，JSON 数字） */
const DEFAULTS = { bgm: 60, sfx: 60, fullscreen: 0, lang: 'zh', colorblind: 0, reroll: 0 };
const LANG_ORDER = ['zh', 'en', 'ja', 'ko', 'es', 'ru'];
const LANG_NAME = { zh: '中文', en: 'English', ja: '日本語', ko: '한국어', es: 'Español', ru: 'Русский' };

const isWeb = (typeof window !== 'undefined' && typeof document !== 'undefined' &&
  typeof localStorage !== 'undefined');

Page({
  data: {
    bgm: 60,
    bgmTx: '60%',
    sfx: 60,
    fullscreen: 0,
    coach: true,
    reroll: 0,
    colorblind: 0,
    ascTx: 'Lv.0',
    cloudTx: '未连接（本地存档）',
    langTx: '中文',
    ver: ''
  },

  onLoad() {
    try { this.setData({ ver: getApp().globalData.ver }); } catch (e) {}
    this.load();
  },
  onShow() { this.load(); },

  readStore() {
    try { return wx.getStorageSync(KEY) || {}; } catch (e) { return {}; }
  },

  load() {
    const v = Object.assign({}, DEFAULTS, this.readStore());
    let bgm = Math.round(Number(v.bgm) || 0);
    if (isWeb) {
      try {
        const raw = localStorage.getItem(PC_VOL);
        if (raw != null) {
          const n = JSON.parse(raw);
          if (typeof n === 'number' && isFinite(n)) bgm = Math.round(n * 100);
        }
      } catch (e) {}
    }
    bgm = Math.max(0, Math.min(100, bgm));
    let sfx = 60;
    try { sfx = SFX.get(); } catch (e) { sfx = Math.round(Number(v.sfx) || 60); }
    this.setData({
      bgm,
      bgmTx: bgm + '%',
      sfx: Math.max(0, Math.min(100, sfx)),
      fullscreen: v.fullscreen ? 1 : 0,
      coach: TUT.coachEnabled(),
      reroll: (v.reroll === 1 || v.reroll === true) ? 1 : 0,
      colorblind: v.colorblind ? 1 : 0,
      ascTx: 'Lv.' + (function () { try { return ASC.level(); } catch (e) { return 0; } })(),
      cloudTx: (function () { try { return I18N.t(SG.cloudAvailable() ? '已连接' : '未连接（本地存档）'); } catch (e) { return '未连接（本地存档）'; } })(),
      langTx: (LANG_NAME[I18N.getLang()] || '中文')
    });
  },

  save(patch) {
    const v = Object.assign({}, DEFAULTS, this.readStore(), patch);
    try { wx.setStorageSync(KEY, v); } catch (e) {}
    return v;
  },

  applyMaster(pct) {
    if (!isWeb) return;
    const n = Math.max(0, Math.min(1, pct / 100));
    try { localStorage.setItem(PC_VOL, JSON.stringify(n)); } catch (e) {}
    try { window.__MP_VOL__ = n; } catch (e) {}
  },

  onRow(e) {
    const id = (e.currentTarget.dataset && e.currentTarget.dataset.set) || '';

    if (id === 'bgm') {
      const cur = Math.max(0, Math.min(100, Math.round(Number(this.data.bgm) || 0)));
      const next = cur >= 100 ? 0 : cur + 10;
      this.save({ bgm: next });
      this.applyMaster(next);
      this.setData({ bgm: next, bgmTx: next + '%' });
      try { wx.vibrateShort({ type: 'light' }); } catch (err) {}
      return;
    }

    if (id === 'sfx') {
      const cur = Math.max(0, Math.min(100, Math.round(Number(this.data.sfx) || 0)));
      const next = cur >= 100 ? 0 : cur + 10;
      let real = next;
      try { real = SFX.set(next); } catch (err) { real = next; }
      this.save({ sfx: real });
      this.setData({ sfx: real });
      try { SFX.play('tap'); } catch (err) {}
      try { wx.vibrateShort({ type: 'light' }); } catch (err) {}
      return;
    }

    if (id === 'fullscreen') {
      const on = this.data.fullscreen ? 0 : 1;
      this.save({ fullscreen: on });
      this.setData({ fullscreen: on });
      try {
        if (isWeb) {
          if (on && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen();
          else if (!on && document.exitFullscreen) document.exitFullscreen();
        }
      } catch (err) {}
      return;
    }

    if (id === 'coach') {
      const on = !this.data.coach;
      this.save({ coach: on ? 1 : 0 });
      this.setData({ coach: on });
      try { wx.showToast({ title: on ? '场边提示：开' : '场边提示：关', icon: 'none' }); } catch (err) {}
      return;
    }

    if (id === 'reroll') {
      const on = !this.data.reroll;
      this.save({ reroll: on ? 1 : 0 });
      this.setData({ reroll: on ? 1 : 0 });
      try { wx.showToast({ title: on ? '重摸手牌：开' : '重摸手牌：关', icon: 'none' }); } catch (err) {}
      return;
    }

    if (id === 'lang') {
      const next = LANG_ORDER[(LANG_ORDER.indexOf(I18N.getLang()) + 1) % LANG_ORDER.length] || 'zh';
      I18N.setLang(next);
      this.save({ lang: next });
      this.setData({ langTx: LANG_NAME[next] });
      if (isWeb && typeof window !== 'undefined' && window.__MP_I18N_RELOAD__) {
        try { window.__MP_I18N_RELOAD__(); } catch (err) {}
      }
      try { wx.showToast({ title: next === 'zh' ? '界面：中文' : 'Interface: ' + LANG_NAME[next], icon: 'none' }); } catch (err) {}
      return;
    }

    if (id === 'colorblind') {
      const on = !this.data.colorblind;
      this.save({ colorblind: on ? 1 : 0 });
      this.setData({ colorblind: on ? 1 : 0 });
      try { wx.showToast({ title: on ? '色盲模式：开' : '色盲模式：关', icon: 'none' }); } catch (err) {}
      return;
    }

    if (id === 'asc') {
      const cur = ASC.level();
      const next = (cur + 1) % ASC.LEVELS.length;
      ASC.setLevel(next);
      this.setData({ ascTx: 'Lv.' + next });
      try { wx.showToast({ title: 'Ascension: Lv.' + next, icon: 'none' }); } catch (err) {}
      return;
    }

    if (id === 'cloud') {
      try { wx.showToast({ title: this.data.cloudTx, icon: 'none' }); } catch (err) {}
      return;
    }

    if (id === 'home') {
      try { wx.reLaunch({ url: '/pages/index/index' }); } catch (err) {}
      return;
    }

    if (id === 'quit') {
      try { wx.reLaunch({ url: '/pages/index/index' }); } catch (err) {}
      return;
    }
  },

  onBack() {
    const pages = getCurrentPages();
    if (pages.length > 1) wx.navigateBack({ delta: 1 });
    else wx.redirectTo({ url: '/pages/index/index' });
  }
});

  module.exports = __pageConf;
});

__MP__.pages["pkgGame/pages/duel/duel"] = {
  wxml: "<view class=\"pg n{{night}} skin-{{skinCh}}\">\r\n  <image class=\"bg\" src=\"{{stageBg}}\" mode=\"aspectFill\"></image>\r\n  <view class=\"bgtint\"></view>\r\n  \r\n  <view class=\"bglight\"></view>\r\n\r\n  \r\n  <block wx:if=\"{{phase === 'duel'}}\">\r\n    <view class=\"hud\">\r\n      <view class=\"hudTop\">\r\n        <view class=\"me\">\r\n          <view class=\"avH\"></view>\r\n          <view class=\"meTx\">\r\n            <view class=\"nm\">小满</view>\r\n            <view class=\"cash\">{{cash}}</view>\r\n          </view>\r\n        </view>\r\n        \r\n        <view class=\"enBox\">\r\n          <view class=\"enNum\">气势 {{en}}/{{enMax}} · 信用 {{credPct}} · 第 {{turnN}}/{{turnMax}} 手</view>\n          \n          <view class=\"enNum chainTag\" wx:if=\"{{auditOn || chipN > 0}}\">\n            <text wx:if=\"{{auditOn}}\">连账 · ×2 待用</text>\n            <text wx:else>连账 · 留证 {{chipN}}/2</text>\n          </view>\r\n        </view>\r\n      </view>\r\n      <view class=\"barL\">\r\n        <view class=\"barBg\"><view class=\"barFill\" style=\"width:{{cashPct}}%\"></view></view>\r\n      </view>\r\n      <view class=\"foeRow\">\r\n        \r\n        <view wx:if=\"{{foeSeg}}\" class=\"foeSeg\">{{foeSeg}}</view>\r\n        <view class=\"foeNm\">{{foeNmTx || boss}}</view>\r\n        <view class=\"barBg foe\"><view class=\"barFill foe {{foePct < 30 ? 'low' : ''}}\" style=\"width:{{foePct}}%\"></view></view>\r\n        <view class=\"foeNum\">{{foeNum}}</view>\r\n      </view>\r\n      \r\n      <view class=\"goalRow\">\r\n        <text class=\"goalK\">{{nightKicker}} · {{nightTitle}}</text>\r\n        \r\n        \r\n        <text class=\"goalV\"><text class=\"fgTag\">这一夜要算</text>{{goal}}</text>\r\n      </view>\r\n      \r\n      \r\n      <view class=\"debtRow\" wx:if=\"{{debtOn}}\">\r\n        <text class=\"debtSeal\">欠</text>\r\n        <text class=\"debtK\">这张欠条还剩</text>\r\n        <text class=\"debtV\">{{debtTx}}</text>\r\n        <text class=\"debtU\">文</text>\r\n      </view>\r\n    </view>\r\n\r\n    \r\n    <view class=\"intent\" wx:if=\"{{intentOn}}\">\r\n      <view class=\"ic\">{{intentIc}}</view>\r\n      <view class=\"itx\">\r\n        <view class=\"il1\">{{intentSign}}</view>\r\n        <view class=\"hurt\" wx:if=\"{{hurtTx}}\">这一手掏走：{{hurtTx}}</view>\r\n        <view class=\"il2\">\r\n          <text class=\"ask {{asked ? 'asked' : ''}}\" bindtap=\"onAsk\">{{asked ? '墨墨说过了' : '问墨墨（−1 气势）'}}</text>\r\n          <text class=\"askTip\">它不会告诉你出哪张</text>\r\n        </view>\r\n      </view>\r\n    </view>\r\n    <view class=\"intent ghost\" wx:else></view>\r\n\r\n    <view class=\"badgeRow\">\r\n      <view class=\"bg1 {{combo >= 2 ? 'on' : ''}}\">连环 ×{{combo}}</view>\r\n      <view class=\"bg1 {{charge ? 'on' : ''}}\">{{charge ? '蓄势 +50%' : '蓄势 留3点'}}</view>\r\n      <view class=\"bg1 on\">避雷针 {{needleN}}</view>\r\n    </view>\r\n\r\n    \r\n    <view class=\"lastPlay\" wx:if=\"{{lastPlayTx}}\">{{lastPlayTx}}</view>\r\n\r\n    <view class=\"stageWrap\">\r\n      <canvas type=\"2d\" id=\"stage\" class=\"stage\"></canvas>\r\n\r\n      \r\n      <view class=\"ring {{danger ? 'on' : ''}}\"></view>\r\n\r\n      <view class=\"pops\">\r\n        <view wx:for=\"{{pops}}\" wx:key=\"id\" class=\"pop {{item.cls}}\" style=\"color:{{item.c}}\">{{item.tx}}</view>\r\n      </view>\r\n\r\n      <view class=\"tip\" wx:if=\"{{tipOn}}\">\r\n        <view class=\"tipWho\">墨墨</view>\r\n        <view class=\"tipTx\">{{tipTx}}</view>\r\n      </view>\r\n\r\n      \r\n      <view class=\"coach\" wx:if=\"{{coachOn}}\">\r\n        <view class=\"coachWho\">云掌柜</view>\r\n        <view class=\"coachTx\">{{coachTx}}</view>\r\n      </view>\r\n\r\n      <view class=\"knowledge\" wx:if=\"{{knowledge}}\">\r\n        <view class=\"kt\">{{knowledge.title}}</view>\r\n        <view class=\"kx\">{{knowledge.tx}}</view>\r\n      </view>\r\n\r\n    </view>\r\n\r\n    <view class=\"logbar\">\r\n      <view wx:for=\"{{logs}}\" wx:key=\"index\" class=\"lg {{item.cls}}\">{{item.tx}}</view>\r\n    </view>\r\n\r\n    \r\n    <view class=\"handCue\" wx:if=\"{{handCue && !guide}}\">点下面一张牌就出 ↓</view>\r\n\r\n    <view class=\"handwrap\">\r\n      <view\r\n        wx:for=\"{{hand}}\"\r\n        wx:key=\"i\"\r\n        class=\"slot\"\r\n        style=\"{{item.st}}\"\r\n        bindtap=\"onCard\"\r\n        hover-class=\"slotDown\"\r\n        hover-start-time=\"0\"\r\n        hover-stay-time=\"80\"\r\n        data-i=\"{{item.i}}\"\r\n      >\r\n        <view class=\"card {{item.type}} {{item.cls}} {{item.i === badIdx ? 'bad' : ''}}\">\r\n          \r\n          <view class=\"cardDeny\" wx:if=\"{{item.i === badIdx}}\">气势不够 · 打不出去</view>\r\n          <view class=\"typeBar\"></view>\r\n          \r\n          <view class=\"artBox {{artBad[item.i] ? 'noArt' : ''}}\">\r\n            <image\r\n              wx:if=\"{{!artBad[item.i]}}\"\r\n              class=\"cardArt\"\r\n              src=\"/img/card-{{item.id}}.png\"\r\n              mode=\"aspectFill\"\r\n              binderror=\"onCardArtError\"\r\n              data-i=\"{{item.i}}\"\r\n            />\r\n            <view class=\"artSeal\" wx:if=\"{{artBad[item.i]}}\">缺</view>\r\n          </view>\r\n          <view class=\"cost\">{{item.cost}}</view>\r\n          <view class=\"seal\">{{item.seal}}</view>\r\n          <view class=\"cn\">{{item.n}}</view>\r\n          \r\n          <view class=\"ct\">{{item.e}}</view>\r\n          <view class=\"pv\" wx:if=\"{{item.pv > 0}}\">≈ {{item.pv}}</view>\r\n          <view class=\"tagm\">{{item.tag}}</view>\r\n        </view>\r\n        \r\n        <view class=\"cdt\">\r\n          <view class=\"cdtH\">\r\n            <view class=\"cdtN\">{{item.n}}</view>\r\n            <view class=\"cdtC\">费 {{item.cost}}</view>\r\n          </view>\r\n          <view class=\"cdtT\">{{item.tx}}</view>\r\n          <view class=\"cdtL\">算的是 · {{item.tag}}</view>\r\n        </view>\r\n      </view>\r\n      \r\n      <view class=\"deckPeek\" aria-hidden=\"true\"></view>\r\n    </view>\r\n\r\n    <view class=\"bottom\">\r\n      <view class=\"brow\">\r\n        <view class=\"qbtn\" hover-class=\"qDown\" bindtap=\"onGlossary\">?</view>\r\n        \r\n        <view class=\"rrBtn\" wx:if=\"{{rerollLeft > 0}}\" hover-class=\"rrDown\" bindtap=\"onReroll\">重 摸 {{rerollLeft}}</view>\r\n        <view class=\"hint\">{{hint}}</view>\r\n        \r\n        <view class=\"endBtn {{playsLeft === 0 ? 'hot' : ''}} {{endAsk ? 'ask' : ''}}\" hover-class=\"endDown\" bindtap=\"onEndTurn\">{{endAsk ? '再 点 一 次' : '结 束 回 合'}}</view>\r\n      </view>\r\n    </view>\r\n\r\n    \r\n    <view class=\"hintFloat\" wx:if=\"{{!guide}}\">{{hint}}</view>\r\n\r\n    \r\n    <view class=\"guide\" wx:if=\"{{guide > 0}}\">\r\n      <view class=\"gMask\" bindtap=\"endGuide\"></view>\r\n      <view class=\"gCard\">\r\n        <view class=\"gHead\">\r\n          <view class=\"gStep\">开 打 前</view>\r\n          <view class=\"gTitle\">三句话，决定你怎么打</view>\r\n        </view>\r\n        <view class=\"gL3\">\r\n          <view class=\"gLi gOne\">\r\n            <text class=\"gLiN\">{{guideStep + 1}}</text>\r\n            <text class=\"gLiT\">{{guideLines[guideStep]}}</text>\r\n          </view>\r\n        </view>\r\n        <view class=\"gDots\">\r\n          <text wx:for=\"{{guideLines}}\" wx:key=\"*this\" class=\"gDot {{index === guideStep ? 'on' : ''}}\">●</text>\r\n        </view>\r\n        <view class=\"gBtns\">\r\n          <view class=\"gSkip\" bindtap=\"endGuide\">不 看 了</view>\r\n          <view class=\"gNext\" bindtap=\"nextGuide\">{{guideStep + 1 < guideLines.length ? '下 一 句' : '开 打'}}</view>\r\n        </view>\r\n      </view>\r\n    </view>\r\n\r\n    <view class=\"flash\" style=\"opacity:{{flash}}\"></view>\r\n  </block>\r\n\r\n  \r\n  <view class=\"ovl\" wx:if=\"{{phase === 'dialog'}}\" bindtap=\"onDlgTap\">\r\n    <view class=\"dlgScrim\"></view>\r\n    \r\n    <view class=\"propCard\" wx:if=\"{{dlgArt && dlgDone}}\">\r\n      <image class=\"propImg\" src=\"{{dlgArt}}\" mode=\"aspectFit\"></image>\r\n    </view>\r\n    \r\n    <view class=\"chCard\" wx:if=\"{{chKey && dlgIdx === 0}}\">\r\n      <image class=\"chImg\" src=\"{{chKey}}\" mode=\"aspectFill\"></image>\r\n      <view class=\"chGrad\"></view>\r\n      <view class=\"chCap\">\r\n        <view class=\"chNo\">第 {{chNo}} 章</view>\r\n        <view class=\"chNm\">{{chName}}</view>\r\n      </view>\r\n    </view>\r\n    <view class=\"dlgBox\">\r\n      \r\n      <view class=\"owedOpen\" wx:if=\"{{owedOpen > 0 && dlgIdx < 2}}\">欠条还剩 {{owedOpen}} 文 · 柜底一文不剩</view>\n      \n      <view class=\"owedOpen\" wx:if=\"{{eventTx && dlgIdx < 2}}\">{{eventTag}} · {{eventTx}}</view>\r\n      <view class=\"dlgTop\">\r\n        <view class=\"dlgWho\">\r\n          <image wx:if=\"{{dlgAv}}\" class=\"dlgAv {{dlgName === '旁白' ? 'narr' : ''}}\" src=\"{{dlgAv}}\" mode=\"aspectFill\"></image>\r\n          \r\n          <view wx:elif=\"{{dlgName === '薛渡'}}\" class=\"dlgAv cane\">\r\n            <view class=\"rod\"></view>\r\n            <view class=\"head\"></view>\r\n          </view>\r\n          <view class=\"dlgNm\">{{dlgName}}</view>\r\n        </view>\r\n        <view class=\"dlgTools\">\r\n          <view class=\"vsw {{voiceOn ? 'on' : ''}}\" wx:if=\"{{voiceAvail}}\" catchtap=\"onVoice\">{{voiceOn ? '♪ 配音' : '♪ 静音'}}</view>\r\n          \r\n          <view class=\"vsw spd\" catchtap=\"onTextSpeed\">{{textSpeedLabel}}</view>\r\n          \r\n          <view class=\"vsw log\" catchtap=\"onLogToggle\">回看 ↑</view>\r\n        </view>\r\n      </view>\r\n      <view class=\"dlgTx\">{{dlgText}}<text wx:if=\"{{!dlgDone}}\" class=\"cur\">▌</text></view>\r\n      <view class=\"dlgNext\">{{dlgDone ? '轻点继续 ▼' : '轻点跳过打字'}}</view>\r\n    </view>\r\n\r\n    \r\n    <view class=\"logMask\" wx:if=\"{{logOpen}}\" catchtap=\"onLogClose\">\r\n      <view class=\"logPanel\" bindtap=\"noop\">\r\n        <view class=\"logHead\">\r\n          <view class=\"logTi\">本夜说过的话</view>\r\n          <view class=\"logClose\" catchtap=\"onLogClose\">收起 ✕</view>\r\n        </view>\r\n        <scroll-view class=\"logScroll\" scroll-y>\r\n          <view class=\"logLine\" wx:for=\"{{dlgLog}}\" wx:key=\"index\">\r\n            <view class=\"logWho\">{{item.who}}</view>\r\n            <view class=\"logTx\">{{item.tx}}</view>\r\n          </view>\r\n          <view class=\"logEmpty\" wx:if=\"{{dlgLog.length === 0}}\">还没有人开口。</view>\r\n        </scroll-view>\r\n      </view>\r\n    </view>\r\n  </view>\r\n\r\n  \r\n  <view class=\"ovl scroll\" wx:if=\"{{phase === 'bet'}}\">\r\n    <view class=\"oT\">\r\n      <view class=\"kicker\">{{nightKicker}} · 接单之前</view>\r\n      <view class=\"oTi\">先押一句</view>\r\n      <view class=\"oTs\">押完就开打。押错了不扣你东西，但它会记住。</view>\r\n    </view>\r\n\r\n    <view class=\"betCard\">\r\n      <view class=\"betWho\">{{bet.who}}</view>\r\n      <view class=\"betPre\">{{bet.pre}}</view>\r\n      <view class=\"betQ\">{{bet.q}}</view>\r\n      <view class=\"betOpts\">\r\n        <view\r\n          wx:for=\"{{bet.opts}}\"\r\n          wx:key=\"i\"\r\n          wx:for-item=\"o\"\r\n          class=\"betOpt {{betPick === o.i ? 'on' : ''}}\"\r\n          bindtap=\"onBetPick\"\r\n          data-i=\"{{o.i}}\"\r\n        >\r\n          <view class=\"betDot\"></view>\r\n          <view class=\"betV\">{{o.v}}</view>\r\n        </view>\r\n      </view>\r\n    </view>\r\n\r\n    <view class=\"betFoot\">这局打完，账本会告诉你押得对不对。</view>\r\n    \r\n    <view class=\"betNote\" wx:if=\"{{betNote}}\">{{betNote}}</view>\r\n  </view>\r\n\r\n  \r\n  \r\n  <view class=\"ovl scroll\" wx:if=\"{{phase === 'teach'}}\">\r\n    <view class=\"oT\">\r\n      <view class=\"kicker\">{{nightKicker}} · 账散了</view>\r\n      <view class=\"oTi\">自己讲一遍</view>\r\n      <view class=\"oTs\">账本还没摊开。你先说说，今晚这笔错在哪。</view>\r\n    </view>\r\n    <view class=\"tq\">{{teach.q}}</view>\r\n    <view class=\"topts\">\r\n      <view wx:for=\"{{teach.opts}}\" wx:key=\"id\"\r\n            class=\"topt {{teachPick === index ? (item.ok ? 'right' : 'wrong') : ''}} {{teachPick >= 0 && item.ok ? 'right' : ''}}\"\r\n            data-i=\"{{index}}\" bindtap=\"onTeachPick\">\r\n        <text class=\"tnum\">{{index + 1}}</text>\r\n        <text class=\"ttx\">{{item.tx}}</text>\r\n      </view>\r\n    </view>\r\n    \r\n    <view class=\"tnote\">讲错不扣钱</view>\r\n  </view>\r\n\r\n  \r\n  <view class=\"ovl scroll\" wx:if=\"{{phase === 'recon' && recon}}\">\r\n    <view class=\"oT\">\r\n      <view class=\"kicker\">{{nightKicker}} · 它散了</view>\r\n      <view class=\"oTi\">回头看一眼</view>\r\n      <view class=\"oTs\">{{recon.empty ? '本夜无下注' : '你动手之前押的那一句，账本认不认。'}}</view>\r\n    </view>\r\n\r\n    \n    <view class=\"skipGate\" wx:if=\"{{reconHidden && !skipDone}}\">\n      <view class=\"sgTx\">这一夜的账摊开了。</view>\n      <view class=\"sgSub\">看一眼，还是拿一张凭证走？跳过对账，押对的那一下不算账；押错的旧账照样记着。</view>\n      <button class=\"btn cf\" hover-class=\"hover\" bindtap=\"onReconReveal\">摊 开 看 账</button>\n      <button class=\"btn gray\" hover-class=\"hover\" bindtap=\"onSkipOpen\">跳 过 · 换 一 张 凭 证</button>\n    </view>\n\n    <block wx:if=\"{{!reconHidden}}\">\n    <view class=\"recBox\" wx:if=\"{{!recon.empty}}\">\r\n      <view class=\"recRow teachRow\" wx:if=\"{{teachDone}}\">\r\n        <view class=\"recK\">你刚才讲</view>\r\n        <view class=\"recV\">{{teachDone}}</view>\r\n      </view>\r\n      \r\n      <view class=\"recRow teachInline\" wx:if=\"{{teachInline}}\">\r\n        <view class=\"recK\">这一笔错在</view>\r\n        <view class=\"recV\">{{teachInline.q}}</view>\r\n        <view class=\"tiTruth\">账上认：{{teachInline.truth}}</view>\r\n      </view>\r\n      <view class=\"recRow\">\r\n        <view class=\"recK\">你押的</view>\r\n        <view class=\"recV {{recon.ok ? 'ok' : 'bad'}}\">{{recon.picked}}</view>\r\n      </view>\r\n      <view class=\"recRow\">\r\n        <view class=\"recK\">账上实际</view>\r\n        <view class=\"recV truth\">{{recon.truth}}</view>\r\n      </view>\r\n    </view>\r\n\r\n    <view class=\"recVerdict {{recon.ok ? 'ok' : 'bad'}}\">{{recon.verdict}}</view>\r\n    <view class=\"recWhy\">{{recon.why}}</view>\r\n    <view class=\"recNext\" wx:if=\"{{!recon.ok}}\">{{reconNext}}</view>\r\n\r\n    <button class=\"btn cf\" hover-class=\"hover\" bindtap=\"onReconNext\">{{recon.ok ? '写 进 账 本' : '就 这 样 写 下 去'}}</button>\r\n    </block>\r\n\r\n    \r\n    <view class=\"vPick\" wx:if=\"{{skipOpen}}\">\r\n      <view class=\"vHd\">跳过对账 · 选一张凭证</view>\r\n      <view class=\"vSub\">这张凭证下一夜开门时自动生效。</view>\r\n      <view class=\"vList\">\r\n        <view class=\"vItem\" wx:for=\"{{voucherList}}\" wx:key=\"id\" data-id=\"{{item.id}}\" bindtap=\"onVoucherPick\">\r\n          <view class=\"vTop\"><text class=\"vNm\">{{item.n}}</text><text class=\"vTag\">{{item.tag}}</text></view>\r\n          <view class=\"vTx\">{{item.tx}}</view>\r\n        </view>\r\n      </view>\r\n      <button class=\"btn gray\" hover-class=\"hover\" bindtap=\"onSkipCancel\">再 想 想</button>\r\n    </view>\r\n\r\n    \r\n    <view class=\"skipGate skipDoneBox\" wx:if=\"{{skipDone}}\">\r\n      <view class=\"sgTx\">凭证收好了：{{voucherGot}}</view>\r\n      <view class=\"sgSub\">下一夜开门时自动生效。这一夜的答案就不摊开了。</view>\r\n      <button class=\"btn cf\" hover-class=\"hover\" bindtap=\"onSkipDone\">收 好 · 去 结 算</button>\r\n    </view>\r\n  </view>\r\n\r\n  \r\n  <view class=\"ovl scroll\" wx:if=\"{{phase === 'result'}}\">\r\n    \r\n    <view class=\"lg\" wx:if=\"{{lg && lg.show}}\" bindtap=\"noop\">\r\n      <view class=\"lgBox\">\r\n        <view class=\"lgHd\">这一夜的账</view>\r\n        <view wx:for=\"{{lg.rows}}\" wx:key=\"i\" class=\"lgRow {{index < lg.n ? 'on' : ''}}\">\r\n          <text class=\"lgK\">{{item.k}}</text>\r\n          <text class=\"lgV\">{{item.v}}</text>\r\n        </view>\r\n        <view class=\"lgRow lgNetL {{lg.net ? 'on' : ''}}\">\r\n          <text class=\"lgK\">净额</text>\r\n          <text class=\"lgV\">{{lg.net}}</text>\r\n        </view>\r\n        <view class=\"lgSkip\" bindtap=\"skipLedger\">跳过 ›</view>\r\n      </view>\r\n    </view>\r\n    \r\n    <view class=\"rs-col rs-left\">\r\n    <image class=\"banner\" src=\"/pkgGame/img/banner-result.png\" mode=\"widthFix\"></image>\r\n\r\n    \r\n    <view class=\"outc {{res.failed ? 'bad' : 'ok'}}\">\r\n      \r\n      <image class=\"outcSlash\" wx:if=\"{{!res.failed}}\" src=\"/img/fx-clear.png\" mode=\"scaleToFill\"></image>\r\n      <view class=\"outcK\">{{res.failed ? '这一夜 · 没过' : '这一夜 · 过了'}}</view>\r\n      <view class=\"outcT\">{{res.outcome}}</view>\r\n      <view class=\"outcD\">{{res.outcomeNote}}</view>\r\n      \r\n      <view class=\"outcGain {{winGainCls}}\" wx:if=\"{{winGainTx}}\">{{winGainTx}} 文</view>\r\n      \r\n      <view class=\"replayTx\" wx:if=\"{{nightCarry}}\">挂账 · {{nightCarry.tx}}</view>\r\n      <view class=\"replayCt\" wx:if=\"{{nightCarry}}\">{{nightCarry.foot}}</view>\r\n      \r\n      <view class=\"replayTx\" wx:if=\"{{replay && replay.tx}}\">这一夜错在：{{replay.tx}}</view>\r\n      \r\n      <view class=\"replayCt\" wx:if=\"{{replay && replay.counter}}\">下次它再来：出「{{replay.counter.n}}」——{{replay.counter.why}}</view>\r\n      \r\n    </view>\r\n\r\n    <view class=\"rankRow {{res.failed ? 'fail' : ''}}\">\r\n      \r\n      <view class=\"rank\" wx:if=\"{{!res.failed}}\">{{res.rank}}</view>\r\n      <view class=\"starRow\" wx:if=\"{{!res.failed}}\">\r\n        <text wx:for=\"{{starTicks}}\" wx:key=\"*this\" class=\"star {{item <= res.stars ? 'on' : ''}}\">★</text>\r\n      </view>\r\n      <view class=\"rankL\">{{res.label}}</view>\r\n    </view>\r\n\r\n    <view class=\"goalBox {{res.goalState}}\">\r\n      <view class=\"gbK\">{{res.goalHead}}</view>\r\n      <view class=\"gbT\">{{res.goal}}</view>\r\n      \r\n      <view class=\"gbGap\" wx:if=\"{{res.goalGapTx}}\">离这个数，{{res.goalGapTx}}</view>\r\n      \r\n      <view class=\"gbTag\" wx:if=\"{{res.goalBonusTx}}\">{{res.goalBonusTx}}</view>\r\n      \r\n      \r\n      <view class=\"gbN\" wx:if=\"{{res.stars === 1 && res.goalNote}}\">{{res.goalNote}}</view>\r\n    </view>\r\n    </view>\r\n\r\n    \r\n    <view class=\"rs-spine\"></view>\r\n\r\n    <view class=\"rs-col rs-mid\">\r\n    <view class=\"ledger {{cb ? 'cb' : ''}}\">\r\n      <view class=\"ln\" wx:for=\"{{res.rows}}\" wx:key=\"k\">\r\n        <text>{{item.k}}</text>\r\n        <text class=\"v {{item.cls}}\">{{item.sign}}{{item.v}}</text>\r\n      </view>\r\n    </view>\r\n\r\n    \r\n    <view class=\"debtAfter\" wx:if=\"{{debtAfter}}\">\r\n      <view class=\"daK\">这张欠条 · 还差多少</view>\r\n      <view class=\"daN {{debtAfter.cleared ? 'ok' : ''}}\">{{debtAfter.gapTx}}<text class=\"daU\">文</text></view>\r\n      <view class=\"daM {{debtAfter.closer ? 'up' : ''}}\">{{debtAfter.movedTx}}</view>\r\n    </view>\r\n\r\n    \r\n    <view class=\"crPaid\" wx:if=\"{{res.creditPay}}\">\r\n      <text class=\"crPaidTx\" wx:if=\"{{res.creditPay.paid > 0}}\">这一期还了 {{res.creditPay.paid}} 文给{{res.creditPay.who}}，簿上还欠 {{res.creditPay.owedTotal}} 文。</text>\r\n      <text class=\"crPaidNo\" wx:if=\"{{res.creditPay.short > 0}}\">这一夜没还上：短 {{res.creditPay.short}} 文，欠款再添 {{res.creditPay.fee}} 文，信用 −{{res.creditPay.credHit}}。</text>\r\n    </view>\r\n\r\n    <view class=\"needle\">\r\n      <view class=\"nn\">\r\n        <image wx:for=\"{{res.needles}}\" wx:key=\"id\" class=\"nd {{item.on ? 'on' : ''}}\" src=\"{{item.on ? '/img/trap/ui-trap-met.png' : '/img/trap/ui-trap-unknown.png'}}\" mode=\"aspectFit\"></image>\r\n        <text class=\"ndTx\">避雷针 <text class=\"ndNum\">{{res.needleCount}}/{{res.needleTotal}}</text></text>\r\n      </view>\r\n      <view class=\"ndList\">\r\n        <text wx:for=\"{{res.needles}}\" wx:key=\"id\" class=\"ndIt {{item.on ? 'on' : ''}}\">{{item.on ? '✓' : '·'}}{{item.name}}　</text>\r\n      </view>\r\n    </view>\r\n    </view>\r\n\r\n    <view class=\"rs-col rs-right\">\r\n    <view class=\"kcard\">\r\n      <view class=\"kb\">{{res.card.badge}}</view>\r\n      <view class=\"kt2\">{{res.card.title}}</view>\r\n      <view class=\"kl\" wx:for=\"{{res.card.lines}}\" wx:key=\"index\">{{item}}</view>\r\n      <view class=\"kf\">{{res.card.foot}}</view>\r\n    </view>\r\n\r\n    <view class=\"myline\">{{res.sentence}}</view>\r\n\r\n    <view class=\"learnTip\" bindtap=\"onTraps\">\r\n      这 {{res.needleTotal}} 笔账已收进知识手册 · 算穿 {{learnTx}} ›\r\n    </view>\r\n    <view class=\"achNew\" wx:if=\"{{achNew.length}}\">\r\n      档案记下：<text wx:for=\"{{achNew}}\" wx:key=\"*this\" class=\"an\">{{item}}</text>\r\n    </view>\r\n\r\n    \r\n    <view class=\"endlessBar\" wx:if=\"{{endless}}\">\r\n      <text class=\"ebK\">无 尽 · 轮 转</text>\r\n      <text class=\"ebT\">撑到第 {{res.night}} 夜</text>\r\n      <text class=\"ebB\">最好 {{endlessBest}} 夜</text>\r\n    </view>\r\n\r\n    <view class=\"acts\">\r\n      \r\n      \r\n      <block wx:if=\"{{endless}}\">\r\n        <button wx:if=\"{{!res.failed}}\" class=\"btn\" hover-class=\"hover\" bindtap=\"endlessNext\">进 第 {{res.night + 1}} 夜</button>\r\n        <button wx:else class=\"btn\" hover-class=\"hover\" bindtap=\"endlessExit\">收 工 · 回 开 头</button>\r\n      </block>\r\n      <button wx:elif=\"{{res.failed}}\" class=\"btn\" hover-class=\"hover\" bindtap=\"onAgain\">重 打 这 一 夜</button>\r\n      \r\n      <button wx:else class=\"btn\" hover-class=\"hover\" bindtap=\"goShop\">{{(shop||{}).isLast ? '关 门 · 清 算' : '关 门 · 算 工 钱'}}</button>\r\n      \r\n      <view class=\"actShare\" wx:if=\"{{!res.failed}}\" bindtap=\"onShareCard\">\r\n        <text class=\"asIco\">▤</text><text class=\"asTx\">做 一 张 账 卡 · 发 给 朋 友</text>\r\n      </view>\r\n      <view class=\"actRow\">\r\n        <view class=\"act\" bindtap=\"onTraps\">翻 知 识 手 册</view>\r\n        <view class=\"act\" wx:if=\"{{!res.failed}}\" bindtap=\"onAgain\">这 一 夜 重 打</view>\r\n        <view class=\"act\" bindtap=\"onHome\">回 开 头</view>\r\n      </view>\r\n    </view>\r\n    </view>\r\n  </view>\r\n\r\n  \r\n  <view class=\"scMask\" wx:if=\"{{shareCardOn}}\" bindtap=\"onShareCardClose\"></view>\r\n  <view class=\"scWrap\" wx:if=\"{{shareCardOn && shareCard}}\" catchtap=\"onShareCardClose\">\r\n    <view class=\"scCard\" bindtap=\"noop\">\r\n      <view class=\"scBrand\">账 簿 小 镇</view>\r\n      <view class=\"scNight\">{{shareCard.nightTitle}}</view>\r\n      <view class=\"scRank\" wx:if=\"{{!shareCard.failed}}\">{{shareCard.rank}} · <text wx:for=\"{{starTicks}}\" wx:key=\"*this\" class=\"scStar {{item <= shareCard.stars ? 'on' : ''}}\">★</text></view>\r\n      <view class=\"scRow\" wx:if=\"{{shareCard.betQ}}\">\r\n        <text class=\"scK\">押的那一句</text><text class=\"scV\">{{shareCard.picked}}</text>\r\n      </view>\r\n      <view class=\"scVerdict {{shareCard.betOk ? 'ok' : ''}}\">{{shareCard.betOk ? '押对了' : '押偏了'}}</view>\r\n      <view class=\"scLine\"></view>\r\n      <view class=\"scRow\" wx:for=\"{{shareCard.rows}}\" wx:key=\"k\">\r\n        <text class=\"scK\">{{item.k}}</text><text class=\"scV {{item.cls}}\">{{item.sign}}{{item.v}}</text>\r\n      </view>\r\n      <view class=\"scLine\"></view>\r\n      <view class=\"scRow scBig\">\r\n        <text class=\"scK\">抽屉里还剩</text><text class=\"scV\">{{shareCard.cashTx}} 文</text>\r\n      </view>\r\n      <view class=\"scRow\" wx:if=\"{{shareCard.debtTx}}\">\r\n        <text class=\"scK\">离还清还差</text><text class=\"scV gold\">{{shareCard.debtTx}} 文</text>\r\n      </view>\r\n      <view class=\"scMoved\" wx:if=\"{{shareCard.debtMoved}}\">{{shareCard.debtMoved}}</view>\r\n      <view class=\"scFoot\">截图发给朋友 · 看你能不能也算清这笔账</view>\r\n    </view>\r\n    <view class=\"scTip\">点一下关闭 · 截图即可分享</view>\r\n  </view>\r\n\r\n  \r\n  <view class=\"ovl scroll\" wx:if=\"{{phase === 'shop'}}\">\r\n    <view class=\"oT\">\r\n      <view class=\"kicker\">{{night < 3 ? '打 烊 · 柜 上' : '打 烊 · 清 算'}}</view>\r\n      <view class=\"oTi\">{{shop.paid ? '这一夜的工钱已经结过了' : '今夜的分账'}}</view>\r\n      <view class=\"oTs\">{{shop.openLine}}</view>\r\n    </view>\r\n\r\n    <view class=\"gainBox\">\r\n      <view class=\"gn\" wx:for=\"{{shop.gain.parts}}\" wx:key=\"k\">\r\n        <text class=\"gnK\">{{item.k}}</text>\r\n        <text class=\"gnV {{item.v > 0 ? 'up' : 'dn'}}\">{{item.v > 0 ? '+' : ''}}{{item.v}}</text>\r\n      </view>\r\n      <view class=\"gtot\">\r\n        <text class=\"gtK\">今夜进柜</text>\r\n        <text class=\"gtV\">{{shop.gain.total}} 文</text>\r\n      </view>\r\n    </view>\r\n\r\n    <view class=\"purseBar\">\r\n      <text class=\"pk\">柜子里 · 你自己的钱</text>\r\n      <text class=\"pv\">{{shop.purse}} 文</text>\r\n    </view>\r\n\r\n    \r\n    <block wx:if=\"{{shop.closing}}\">\r\n      <view class=\"clBox\">\r\n        <view class=\"clRow\">\r\n          <text class=\"clK\">交头期前，抽屉里</text>\r\n          <text class=\"clV\">{{shop.closing.beforeRent}} 文</text>\r\n        </view>\r\n        <view class=\"clRow\">\r\n          <text class=\"clK\">头期</text>\r\n          <text class=\"clV dn\">− {{shop.closing.rent}} 文</text>\r\n        </view>\r\n        <view class=\"clRow\">\r\n          <text class=\"clK\">交完剩</text>\r\n          <text class=\"clV\">{{shop.closing.cash}} 文</text>\r\n        </view>\r\n        <view class=\"clRow\">\r\n          <text class=\"clK\">明天进货要留</text>\r\n          <text class=\"clV dn\">− {{shop.closing.keep}} 文</text>\r\n        </view>\r\n        \r\n        <view class=\"clRow big\">\r\n          <text class=\"clK\">{{shop.closing.done ? '够开门了，还剩' : '还差'}}</text>\r\n          <text class=\"clV {{shop.closing.need > 0 ? 'dn' : 'up'}}\">{{shop.closing.done ? shop.closing.cash - shop.closing.keep : shop.closing.need}} 文</text>\r\n        </view>\r\n      </view>\r\n\r\n      <view class=\"clAsk\" wx:if=\"{{shop.closing.done}}\">头期交上了，明天的本钱也留住了。柜子里这 {{shop.purse}} 文，是你自己的，跟铺子没关系。</view>\r\n      <block wx:elif=\"{{shop.closing.can}}\">\r\n        <view class=\"clAsk\">你柜子里攒了 {{shop.purse}} 文。垫进去能补 {{shop.closing.cover}} 文 —— 然后你的柜子就空了。</view>\r\n        <button class=\"btn gray\" hover-class=\"hover\" bindtap=\"onPatch\">把 柜 子 里 的 钱 垫 进 去</button>\r\n      </block>\r\n      <block wx:elif=\"{{shop.closing.padded > 0}}\">\r\n        \r\n        <view class=\"clAsk\">垫进去 {{shop.closing.padded}} 文，柜子空了。</view>\r\n      </block>\r\n      <view class=\"clAsk\" wx:else>柜子里一文也没有。这个洞只能记在掌柜账上。</view>\r\n\r\n      \r\n      <block wx:if=\"{{shop.closing.canLend}}\">\r\n        <view class=\"clAsk small\">这 {{shop.purse}} 文借出去，这一章就看不见它了。铺子不会赖，但也还不上。</view>\r\n        <button class=\"btn gray\" hover-class=\"hover\" bindtap=\"onLend\">把 这 笔 钱 留 给 铺 子</button>\r\n      </block>\r\n      <view class=\"clAsk\" wx:elif=\"{{shop.closing.lent > 0}}\">你留下了 {{shop.closing.lent}} 文。柜子空了，账上记你一笔。</view>\r\n    </block>\r\n\r\n    \r\n    <view class=\"monBox\" wx:if=\"{{shop.mon}}\">\r\n      <view class=\"mHd\">\r\n        <text class=\"mDay\">月 账 · {{shop.mon.dayTx}}</text>\r\n        <text class=\"mRent\">已还 {{shop.mon.paidTx}} / {{shop.mon.totalTx}}</text>\r\n      </view>\r\n      <view class=\"mBar\"><view class=\"mFill\" style=\"width:{{shop.mon.pct}}%\"></view></view>\r\n      <view class=\"mRow\">\r\n        <text class=\"mK\">抽屉里（铺子的钱）</text>\r\n        <text class=\"mV\">{{shop.mon.cashTx}} 文</text>\r\n      </view>\r\n      <view class=\"mRow\">\r\n        <text class=\"mK\">这张欠条还剩</text>\r\n        <text class=\"mV dn\">{{shop.mon.owedTx}} 文</text>\r\n      </view>\r\n      <view class=\"mLine {{shop.mon.gap < 0 ? 'no' : 'ok'}}\">{{shop.mon.line}}</view>\r\n      <view class=\"mAhead\" wx:if=\"{{shop.mon.ahead}}\">{{shop.mon.ahead}}</view>\r\n    </view>\r\n\r\n    \r\n    <view class=\"monBox\" wx:if=\"{{shop.cred}}\">\r\n      <view class=\"mHd\">\r\n        <text class=\"mDay cold\">赊 货 簿 · 还 欠 {{shop.cred.owedTx}}</text>\r\n        <text class=\"mRent cold\">还能赊 {{shop.cred.canTx}}</text>\r\n      </view>\r\n      <view class=\"mLine cold\">{{shop.cred.line}}</view>\r\n    </view>\r\n\r\n    \r\n    <block wx:if=\"{{shop.list.length}}\">\r\n      <view class=\"shopHd\">后 巷 · 货 架</view>\r\n      <view class=\"shopSub\">手上的钱只够挑一两件。看下一夜要怎么打，再决定买什么。</view>\r\n      <view class=\"items\">\r\n        <view class=\"it {{item.owned ? 'owned' : ''}} {{item.can ? '' : 'lock'}}\" wx:for=\"{{shop.list}}\" wx:key=\"id\">\r\n          <view class=\"itTop\">\r\n            <text class=\"itN\">{{item.n}}</text>\r\n            <text class=\"itP {{item.can ? '' : 'no'}}\">{{item.owned ? (item.armed ? '第 ' + item.pendTo + ' 夜带上' : '已在柜里') : item.price + ' 文'}}</text>\r\n          </view>\r\n          <view class=\"itD\">{{item.d}}</view>\r\n          <view class=\"itE\"><text class=\"itTag\">{{item.tag}}</text>{{item.eff}}</view>\r\n          <view class=\"itBtn\">\r\n            <button wx:if=\"{{!item.owned}}\" class=\"btn buy {{item.can ? '' : 'off'}}\" hover-class=\"hover\" data-id=\"{{item.id}}\" bindtap=\"onBuy\">\r\n              {{item.can ? '买 下' : '还差 ' + item.short + ' 文'}}\r\n            </button>\r\n            <view wx:else class=\"itOwned\">{{item.armed ? '已 备 下' : '已 在 柜 里'}}</view>\r\n          </view>\r\n        </view>\r\n      </view>\r\n    </block>\r\n\r\n    <view class=\"shopSay\" wx:if=\"{{shopSay}}\">\r\n      <text class=\"ssW\">{{shopSay.who}}</text>\r\n      <text class=\"ssT\">{{shopSay.tx}}</text>\r\n    </view>\r\n\r\n    <view class=\"acts\">\r\n      <button class=\"btn\" hover-class=\"hover\" bindtap=\"onShopDone\">{{shop.isLast ? '合 上 账 本' : '拉 门 · 进 第 ' + (night + 1) + ' 夜'}}</button>\r\n    </view>\r\n  </view>\r\n\r\n  \r\n  <view class=\"ovl scroll\" wx:if=\"{{phase === 'credit'}}\">\r\n    <view class=\"oT\">\r\n      <view class=\"kicker\">第 二 章 · 赊 货 簿</view>\r\n      <view class=\"oTi\">薛渡把一本簿子推过来</view>\r\n      <view class=\"oTs\">柜子里那点工钱清了。往后开铺子的本钱，不是攒的，是欠的。</view>\r\n      \r\n      <view class=\"oTs crKeep\" wx:if=\"{{!borrowMode}}\">旧欠的利，薛渡先扣下；柜底给你留六百。</view>\r\n    </view>\r\n\r\n    <view class=\"crBar\">\r\n      <text class=\"crK\">你还能欠</text>\r\n      <text class=\"crV\">{{credit.available}}</text>\r\n      <text class=\"crU\">文</text>\r\n    </view>\r\n    <view class=\"crSub\">上限 {{credit.limit}} 文。这不是你的钱，是别人愿意让你先拿货的那个数。</view>\r\n\r\n    \r\n    <view class=\"shopHd crHd\">门 口 站 着 三 个 人</view>\r\n    <view class=\"shopSub crSub\">赊货簿上写的是数目。数目背后，是三户人家这个月的日子。</view>\r\n    <view class=\"crList\">\r\n      <view class=\"crCd\" wx:for=\"{{credit.lenders}}\" wx:key=\"id\">\r\n        \r\n        <image class=\"crImg\" src=\"/img/cr-{{item.id}}.jpg\" mode=\"widthFix\"></image>\r\n        <view class=\"crTop\">\r\n          <text class=\"crN\">{{item.who}}</text>\r\n          <text class=\"crR\">每夜 {{item.rate}}</text>\r\n        </view>\r\n        <view class=\"crShop\">{{item.shop}}</view>\r\n        <view class=\"crDoor\">\r\n          <text class=\"crDd\" wx:for=\"{{item.door}}\" wx:for-item=\"dd\" wx:key=\"*this\">{{dd}}</text>\r\n        </view>\r\n        <view class=\"crLine\">「{{item.line}}」</view>\r\n        <view class=\"crHit\"><text class=\"crHitK\">不还 · </text>{{item.hit}}</view>\r\n        <view class=\"crRule\">{{item.hitRule}}</view>\r\n      </view>\r\n    </view>\r\n\r\n    \r\n    <view class=\"crNote\">第二章里，每晚打烊先还 {{credit.minPay}} 文，连着三夜是 {{credit.minPay * 3}} 文。要是赊满 {{credit.limit}} 文，这三天还掉的连一半都不到 —— 赊来的账，本来就不是靠三天还清的。</view>\r\n\r\n    <view class=\"acts\">\r\n      \r\n      <block wx:if=\"{{borrowMode}}\">\r\n        <view class=\"crPick\">今晚这一夜的挑费 1,200 文。柜底那点钱不够，先赊六百。</view>\r\n        <view class=\"crActs\">\r\n          <button wx:for=\"{{credit.lenders}}\" wx:key=\"id\" class=\"btn crB\" hover-class=\"hover\"\r\n                  data-id=\"{{item.id}}\" bindtap=\"onBorrowNight\">\r\n            <text class=\"crBn\">赊 {{credit.nightBorrow}} 文 · {{item.who}}</text>\r\n            <text class=\"crBr\">每夜 {{item.rate}}</text>\r\n          </button>\r\n          <button class=\"btn crSkip\" hover-class=\"hover\" bindtap=\"onBorrowSkip\">今 晚 不 赊</button>\r\n        </view>\r\n      </block>\r\n      <block wx:else>\r\n        <button class=\"btn\" hover-class=\"hover\" bindtap=\"onCreditDone\">天 亮 之 后 再 说</button>\r\n      </block>\r\n    </view>\r\n  </view>\r\n\r\n  \r\n  <view class=\"ovl endPad\" wx:if=\"{{phase === 'ending'}}\">\r\n    <view class=\"oT\">\r\n      <view class=\"kicker\">{{ending.kicker}}</view>\r\n      <view class=\"oTi\">{{ending.title}}</view>\r\n    </view>\r\n    <image class=\"endKey\" wx:if=\"{{ending.key}}\" src=\"{{ending.key}}\" mode=\"aspectFill\"></image>\r\n    <view class=\"endList\">\r\n      <view class=\"endLine\" wx:for=\"{{ending.lines}}\" wx:key=\"*this\">{{item}}</view>\r\n    </view>\r\n    \r\n    <view class=\"gainLoss\" wx:if=\"{{ending.gainLoss}}\">\r\n      <view class=\"glItem kept\"><text class=\"glK\">保 住 了</text><text class=\"glV\">{{ending.gainLoss.kept}}</text></view>\r\n      <view class=\"glVs\">／</view>\r\n      <view class=\"glItem lost\"><text class=\"glK\">失 去 了</text><text class=\"glV\">{{ending.gainLoss.lost}}</text></view>\r\n    </view>\r\n    <view class=\"crNote\">{{ending.note}}</view>\r\n    \r\n    <view class=\"ngNote\" wx:if=\"{{ending.ng}}\">{{ending.ng}}</view>\r\n    \r\n    <view class=\"endChoices\" wx:if=\"{{ending.choices}}\">\r\n      <button class=\"btn\" hover-class=\"hover\" data-key=\"A\" bindtap=\"onEndingChoice\">接 手 商 会 · 秩 序</button>\r\n      <button class=\"btn\" hover-class=\"hover\" data-key=\"B\" bindtap=\"onEndingChoice\">公 开 假 账 · 真 相</button>\r\n      <button class=\"btn\" hover-class=\"hover\" data-key=\"C\" bindtap=\"onEndingChoice\">带 阿 吉 走 · 走 人</button>\r\n    </view>\r\n    <view class=\"acts\" wx:if=\"{{!ending.choices}}\">\r\n      <button class=\"btn\" hover-class=\"hover\" bindtap=\"onEndingDone\">回 到 最 开 头</button>\r\n    </view>\r\n  </view>\r\n  \r\n  <view class=\"transFx\" wx:if=\"{{transFx}}\"><image src=\"/img/fx-trans.png\" mode=\"aspectFill\"></image></view>\r\n</view>\r\n",
  wxss: " \r\n.pg {\r\n  position: relative;\r\n  width: 100vw;\r\n  height: 100vh;\r\n  overflow: hidden;\r\n  display: flex;\r\n  flex-direction: column;\r\n   \r\n  background: var(--ink);\r\n}\r\n\r\n.bg {\r\n  position: absolute;\r\n  left: 0;\r\n  top: 0;\r\n  width: 100%;\r\n  height: 100%;\r\n}\r\n\r\n.bgtint {\r\n  position: absolute;\r\n  left: 0;\r\n  top: 0;\r\n  width: 100%;\r\n  height: 100%;\r\n   \r\n  background: linear-gradient(180deg,\r\n    rgba(23,19,15,0.66) 0%,\r\n    rgba(23,19,15,0.18) 18%,\r\n    rgba(23,19,15,0.22) 40%,\r\n    rgba(23,19,15,0.30) 58%,\r\n    rgba(23,19,15,0.78) 76%,\r\n    rgba(23,19,15,0.88) 100%);\r\n}\r\n\r\n \r\n.bglight {\r\n  position: absolute;\r\n  left: 0;\r\n  top: 0;\r\n  width: 100%;\r\n  height: 100%;\r\n  pointer-events: none;\r\n  background:\r\n    radial-gradient(64% 20% at 50% 9%, rgba(216,174,85,0.16), rgba(216,174,85,0) 72%),\r\n    radial-gradient(120% 26% at 50% 46%, rgba(216,174,85,0.07), rgba(216,174,85,0) 76%);\r\n}\r\n\r\n \r\n.pg.n1 .bglight {\r\n  background:\r\n    radial-gradient(56% 22% at 50% 10%, rgba(216,174,85,0.24), rgba(216,174,85,0) 74%),\r\n    radial-gradient(90% 30% at 50% 52%, rgba(216,174,85,0.11), rgba(216,174,85,0) 78%);\r\n}\r\n\r\n.pg.n2 .bglight {\r\n   \r\n  background:\r\n    radial-gradient(72% 16% at 50% 52%, rgba(216,174,85,0.22), rgba(216,174,85,0) 76%),\r\n    radial-gradient(120% 24% at 50% 62%, rgba(216,174,85,0.10), rgba(216,174,85,0) 80%);\r\n}\r\n\r\n.pg.n3 .bglight {\r\n   \r\n  background:\r\n    radial-gradient(34% 18% at 30% 8%, rgba(216,174,85,0.20), rgba(216,174,85,0) 74%),\r\n    radial-gradient(34% 18% at 50% 7%, rgba(216,174,85,0.22), rgba(216,174,85,0) 74%),\r\n    radial-gradient(34% 18% at 70% 8%, rgba(216,174,85,0.20), rgba(216,174,85,0) 74%);\r\n}\r\n\r\n \r\n.hud {\r\n  position: relative;\r\n  z-index: 5;\r\n  flex: none;\r\n  padding: calc(env(safe-area-inset-top) + 16rpx) 32rpx 8rpx;\r\n}\r\n\r\n.hudTop {\r\n  display: flex;\r\n  align-items: center;\r\n  justify-content: space-between;\r\n}\r\n\r\n.me {\r\n  display: flex;\r\n  align-items: center;\r\n}\r\n\r\n.avH {\r\n  width: 60rpx;\r\n  height: 60rpx;\r\n  margin-right: 14rpx;\r\n  background: var(--blue);\r\n  border: 4rpx solid var(--gold2);\r\n  box-shadow: none;\r\n}\r\n\r\n.meTx .nm {\r\n  font-size: 24rpx;\r\n  color: var(--muted2);\r\n  letter-spacing: 1rpx;\r\n}\r\n\r\n.meTx .cash {\r\n  font-size: 40rpx;\r\n  font-weight: 700;\r\n  color: var(--gold2);\r\n  line-height: 1.35;\r\n}\r\n\r\n.enBox {\r\n  text-align: right;\r\n}\r\n\r\n.pips {\r\n  display: flex;\r\n  justify-content: flex-end;\r\n  align-items: center;\r\n}\r\n\r\n.pip {\r\n  width: 16rpx;\r\n  height: 16rpx;\r\n  margin-left: 6rpx;\r\n  background: var(--ink2);\r\n  border: 2rpx solid var(--ink);\r\n}\r\n\r\n.pip.on {\r\n  background: var(--gold2);\r\n  box-shadow: none;\r\n}\r\n\r\n.enNum {\r\n  margin-top: 6rpx;\r\n  font-size: 24rpx;\r\n  color: var(--muted);\r\n  letter-spacing: 1rpx;\r\n}\r\n\r\n.barL {\r\n  margin-top: 10rpx;\r\n}\r\n\r\n.barBg {\r\n  height: 16rpx;\r\n  background: var(--ink2);\r\n  border: 3rpx solid var(--ink);\r\n  overflow: hidden;\r\n}\r\n\r\n.barFill {\r\n  height: 100%;\r\n  background: var(--green2);\r\n  transition: width 0.32s ease-out;\r\n}\r\n\r\n.barFill.low {\r\n  background: var(--red2);\r\n}\r\n\r\n.foeRow {\r\n  display: flex;\r\n  align-items: center;\r\n  margin-top: 10rpx;\r\n}\r\n\r\n \r\n.foeSeg {\r\n  font-size: 20rpx;\r\n  color: var(--gold2, #f5d878);\r\n  border: 1rpx solid var(--gold, #d8a832);\r\n  padding: 0 6rpx;\r\n  margin-right: 8rpx;\r\n  line-height: 1.35;\r\n  height: 30rpx;\r\n}\r\n\r\n.foeNm {\r\n  font-size: 24rpx;\r\n  color: var(--red2);\r\n  letter-spacing: 1rpx;\r\n  margin-right: 10rpx;\r\n}\r\n\r\n.barBg.foe {\r\n  flex: 1;\r\n  height: 12rpx;\r\n}\r\n\r\n.barFill.foe {\r\n  background: var(--red2);\r\n}\r\n\r\n.foeNum {\r\n  margin-left: 10rpx;\r\n  font-size: 24rpx;\r\n  color: var(--muted);\r\n}\r\n\r\n \r\n \r\n.intent {\r\n  position: relative;\r\n  z-index: 6;\r\n  flex: none;\r\n  margin: 8rpx 24rpx 0;\r\n  padding: 12rpx 16rpx;\r\n  display: flex;\r\n  align-items: flex-start;\r\n  background: rgba(35,39,43,0.94);\r\n  border: 3rpx solid var(--red);\r\n}\r\n\r\n.intent.ghost {\r\n  background: transparent;\r\n  border-color: transparent;\r\n}\r\n\r\n.intent .ic {\r\n  font-size: 28rpx;\r\n  margin-right: 12rpx;\r\n  line-height: 1.35;\r\n}\r\n\r\n.intent .itx {\r\n  flex: 1;\r\n}\r\n\r\n.il1 {\r\n  font-size: 24rpx;\r\n  color: var(--paper);\r\n  line-height: 1.35;\r\n}\r\n\r\n.il1 .b {\r\n  color: var(--gold2);\r\n  font-weight: 700;\r\n}\r\n\r\n.il2 {\r\n  margin-top: 4rpx;\r\n  font-size: 24rpx;\r\n  color: var(--green2);\r\n}\r\n\r\n \r\n \r\n.stageWrap {\r\n  position: relative;\r\n  z-index: 2;\r\n  flex: 1 1 auto;\r\n  min-height: 300rpx;\r\n  overflow: hidden;\r\n}\r\n\r\n \r\n \r\n.stageWrap::before {\r\n  content: '';\r\n  position: absolute;\r\n  left: 0;\r\n  top: 0;\r\n  right: 0;\r\n  bottom: 0;\r\n  z-index: 3;\r\n  pointer-events: none;\r\n  mix-blend-mode: soft-light;\r\n  background:\r\n    linear-gradient(248deg,\r\n      rgba(130,166,180, 0.52) 0%,\r\n      rgba(130,166,180, 0.22) 18%,\r\n      rgba(130,166,180, 0) 42%),\r\n    linear-gradient(180deg,\r\n      rgba(130,166,180, 0.18) 0%,\r\n      rgba(130,166,180, 0) 34%);\r\n}\r\n\r\n.stageWrap::after {\r\n  content: '';\r\n  position: absolute;\r\n  left: 0;\r\n  top: 0;\r\n  right: 0;\r\n  bottom: 0;\r\n  z-index: 4;\r\n  pointer-events: none;\r\n  background:\r\n    radial-gradient(ellipse 76% 60% at 50% 44%,\r\n      rgba(216,174,85, 0.11) 0%,\r\n      rgba(216,174,85, 0.035) 56%,\r\n      rgba(216,174,85, 0) 78%),\r\n    radial-gradient(ellipse 64% 54% at 50% 46%,\r\n      rgba(23,19,15, 0) 40%,\r\n      rgba(23,19,15, 0.22) 72%,\r\n      rgba(23,19,15, 0.40) 100%);\r\n}\r\n\r\n.stage {\r\n  display: block;\r\n  width: 100%;\r\n  height: 100%;\r\n}\r\n\r\n \r\n.ring {\r\n  position: absolute;\r\n  z-index: 6;\r\n  left: 0;\r\n  top: 0;\r\n  right: 0;\r\n  bottom: 0;\r\n  pointer-events: none;\r\n}\r\n\r\n.ring.on {\r\n   \r\n}\r\n\r\n \r\n.tip {\r\n  position: absolute;\r\n  z-index: 7;\r\n  left: 16rpx;\r\n  right: 16rpx;\r\n  top: 8rpx;\r\n  padding: 16rpx 18rpx;\r\n  background: rgba(23,19,15,0.94);\r\n  border: 3rpx solid var(--gold);\r\n  box-shadow: none;\r\n}\r\n\r\n.tipWho {\r\n  font-size: 24rpx;\r\n  color: var(--paper);\r\n  letter-spacing: 1rpx;\r\n  margin-bottom: 6rpx;\r\n}\r\n\r\n.tipTx {\r\n  font-size: 24rpx;\r\n  color: var(--paper);\r\n  line-height: 1.6;\r\n}\r\n\r\n \r\n.knowledge {\r\n  position: absolute;\r\n  z-index: 8;\r\n  left: 50%;\r\n  top: 32%;\r\n  width: 560rpx;\r\n  margin-left: -280rpx;\r\n  padding: 20rpx 22rpx;\r\n  background: var(--ink2);\r\n  border: 4rpx solid var(--gold2);\r\n  box-shadow: none;\r\n  animation: kin 0.32s ease-out;\r\n}\r\n\r\n.knowledge .kt {\r\n  font-size: 24rpx;\r\n  color: var(--paper);\r\n  letter-spacing: 1rpx;\r\n}\r\n\r\n.knowledge .kx {\r\n  margin-top: 8rpx;\r\n  font-size: 24rpx;\r\n  color: var(--paper);\r\n  line-height: 1.6;\r\n}\r\n\r\n@keyframes kin {\r\n  from { transform: translateY(20rpx) scale(0.94); opacity: 0; }\r\n  to { transform: translateY(0) scale(1); opacity: 1; }\r\n}\r\n\r\n \r\n.logbar {\r\n  position: relative;\r\n  z-index: 11;\r\n  flex: none;\r\n  min-height: 56rpx;\r\n  padding: 0 24rpx;\r\n  display: flex;\r\n  flex-direction: column;\r\n  justify-content: flex-end;\r\n}\r\n\r\n.lg {\r\n  font-size: 24rpx;\r\n  line-height: 1.6;\r\n  color: var(--paper2);\r\n  margin-top: 4rpx;\r\n}\r\n\r\n.lg.good {\r\n  color: var(--green2);\r\n}\r\n\r\n.lg.bad {\r\n  color: var(--red2);\r\n}\r\n\r\n \r\n.handwrap {\r\n  position: relative;\r\n  z-index: 9;\r\n  flex: none;\r\n  height: 370rpx;\r\n}\r\n\r\n.slot {\r\n  position: absolute;\r\n  left: 50%;\r\n  bottom: 30rpx;\r\n  width: 200rpx;\r\n  height: 292rpx;\r\n  transform-origin: 50% 100%;\r\n   \r\n  transition: transform 0.22s cubic-bezier(0.2, 0.8, 0.3, 1), opacity 0.2s linear;\r\n}\r\n\r\n \r\n.slotDown {\r\n  z-index: 70;\r\n}\r\n\r\n.slotDown .card {\r\n  transform: translateY(-28rpx) scale(1.05);\r\n  box-shadow: none;\r\n}\r\n\r\n \r\n.card {\r\n  position: relative;\r\n  width: 216rpx;\r\n  height: 344rpx;\r\n  background: var(--paper);\r\n  border: 4rpx solid var(--ink);\r\n  box-shadow: none;\r\n  overflow: hidden;\r\n  display: flex;\r\n  flex-direction: column;\r\n  align-items: center;\r\n  padding: 6rpx 6rpx 8rpx;\r\n  transition: transform .12s ease-out;\r\n}\r\n\r\n.card.atk, .card.def, .card.chip { background: var(--paper); }\r\n.card.off { filter: grayscale(.55) brightness(.72); }\r\n\r\n \r\n.card .typeBar {\r\n  position: absolute;\r\n  left: 0;\r\n  top: 0;\r\n  bottom: 0;\r\n  width: 8rpx;\r\n  background: var(--muted);\r\n}\r\n.card.atk .typeBar { background: var(--red); }\r\n.card.def .typeBar { background: var(--green); }\r\n.card.chip .typeBar { background: var(--blue); }\r\n\r\n \r\n.card .artBox {\r\n  flex: none;\r\n  width: 192rpx;\r\n  height: 192rpx;\r\n  border-bottom: 2rpx solid var(--line);\r\n  background: var(--paper2);\r\n  overflow: hidden;\r\n  display: flex;\r\n  align-items: center;\r\n  justify-content: center;\r\n}\r\n.card .cardArt {\r\n  width: 192rpx;\r\n  height: 192rpx;\r\n  display: block;\r\n}\r\n \r\n.card .artBox.noArt { background: var(--paper2); }\r\n.card .artSeal {\r\n  width: 64rpx;\r\n  height: 64rpx;\r\n  border: 4rpx solid var(--red);\r\n  color: var(--red);\r\n  font-size: 40rpx;\r\n  font-weight: 700;\r\n  text-align: center;\r\n  line-height: 1.35;\r\n  transform: rotate(-8deg);\r\n}\r\n\r\n \r\n.cardDeny {\r\n  position: absolute;\r\n  z-index: 10;\r\n  left: 0;\r\n  right: 0;\r\n  top: -34rpx;\r\n  padding: 6rpx 4rpx;\r\n  background: var(--red);\r\n  color: var(--paper);\r\n  font-size: 24rpx;\r\n  font-weight: 700;\r\n  text-align: center;\r\n  line-height: 1.35;\r\n  border-radius: 0;\r\n  pointer-events: none;\r\n}\r\n\r\n \r\n.card.bad {\r\n  animation: cardBad .2s ease-out;\r\n}\r\n\r\n@keyframes cardBad {\r\n  0%, 100% { transform: translateX(0); }\r\n  25% { transform: translateX(-8rpx); }\r\n  60% { transform: translateX(8rpx); }\r\n}\r\n\r\n \r\n.card.glow {\r\n  outline: 4rpx solid var(--gold2);\r\n  outline-offset: 4rpx;\r\n}\r\n\r\n.card .cost {\r\n  position: absolute;\r\n  left: 8rpx;\r\n  top: 8rpx;\r\n  width: 40rpx;\r\n  height: 40rpx;\r\n  background: var(--ink);\r\n  color: var(--paper);\r\n  font-size: 28rpx;\r\n  font-weight: 700;\r\n  text-align: center;\r\n  line-height: 1.35;\r\n  z-index: 2;\r\n}\r\n\r\n.card .seal {\r\n  position: absolute;\r\n  right: 10rpx;\r\n  top: 10rpx;\r\n  width: 40rpx;\r\n  height: 40rpx;\r\n  border: 2rpx solid var(--red);\r\n  color: var(--red);\r\n  font-size: 24rpx;\r\n  font-weight: 700;\r\n  text-align: center;\r\n  line-height: 1.35;\r\n  background: var(--paper);\r\n  z-index: 2;\r\n}\r\n\r\n.card .cn {\r\n  flex: none;\r\n  width: 100%;\r\n  margin-top: 8rpx;\r\n  text-align: center;\r\n  font-size: 32rpx;\r\n  font-weight: 700;\r\n  color: var(--ink);\r\n  line-height: 1.35;\r\n  max-height: 44rpx;\r\n  overflow: hidden;\r\n}\r\n\r\n.card .ct {\r\n  flex: none;\r\n  width: 100%;\r\n  margin-top: 4rpx;\r\n  font-size: 24rpx;\r\n  line-height: 1.35;\r\n  color: var(--ink3);\r\n  max-height: 80rpx;\r\n  overflow: hidden;\r\n  display: -webkit-box;\r\n  -webkit-line-clamp: 2;\r\n  -webkit-box-orient: vertical;\r\n}\r\n\r\n.card .tagm {\r\n  position: absolute;\r\n  left: 12rpx;\r\n  bottom: 6rpx;\r\n   \r\n  color: var(--ink3);\r\n  font-size: 24rpx;\r\n  letter-spacing: 1rpx;\r\n}\r\n\r\n \r\n.cdt { display: none; }\r\n\r\n.card .pv {\r\n  position: absolute;\r\n  right: 8rpx;\r\n  bottom: 6rpx;\r\n  font-size: 24rpx;\r\n  font-weight: 700;\r\n  color: var(--red);   \r\n}\r\n\r\n \r\n.bottom {\r\n  position: relative;\r\n  z-index: 10;\r\n  flex: none;\r\n  padding: 4rpx 24rpx calc(env(safe-area-inset-bottom) + 12rpx);\r\n}\r\n\r\n.brow {\r\n  display: flex;\r\n  align-items: center;\r\n  margin-top: 8rpx;\r\n}\r\n\r\n.hint {\r\n  flex: 1;\r\n  font-size: 24rpx;\r\n  color: var(--muted);\r\n  line-height: 1.35;\r\n  padding-right: 16rpx;\r\n}\r\n\r\n.endBtn {\r\n  flex: none;\r\n  width: 210rpx;\r\n  height: 92rpx;\r\n  background: var(--ink3);\r\n  color: var(--gold2);\r\n  font-size: 28rpx;\r\n  font-weight: 700;\r\n  letter-spacing: 1rpx;\r\n  text-align: center;\r\n  line-height: 1.35;\r\n  border: 4rpx solid var(--ink);\r\n  box-shadow: none;\r\n}\r\n\r\n.endDown {\r\n  transform: translateY(6rpx);\r\n  box-shadow: none;\r\n}\r\n\r\n \r\n.rrBtn {\r\n  flex: none;\r\n  height: 92rpx;\r\n  padding: 0 18rpx;\r\n  margin-right: 12rpx;\r\n  background: transparent;\r\n  color: var(--gold2);\r\n  font-size: 24rpx;\r\n  letter-spacing: 1rpx;\r\n  text-align: center;\r\n  line-height: 1.35;\r\n  display: flex;\r\n  align-items: center;\r\n  justify-content: center;\r\n  border: 2rpx solid var(--gold2);\r\n  opacity: .86;\r\n}\r\n\r\n.rrDown {\r\n  transform: translateY(6rpx);\r\n  opacity: 1;\r\n}\r\n\r\n \r\n.endBtn.hot {\r\n  color: var(--ink);\r\n  background: var(--gold2);\r\n  box-shadow: none;\r\n   \r\n}\r\n\r\n \r\n.endBtn.ask {\r\n  background: var(--red);\r\n  color: var(--paper);\r\n  letter-spacing: 1rpx;\r\n}\r\n\r\n \r\n.pops {\r\n  position: absolute;\r\n  z-index: 20;\r\n  left: 0;\r\n  right: 0;\r\n  top: 34%;\r\n  height: 0;\r\n  pointer-events: none;\r\n}\r\n\r\n.pop {\r\n  position: absolute;\r\n  left: 46%;\r\n  font-size: 40rpx;\r\n  font-weight: 700;\r\n  animation: popup 0.24s ease-out forwards;\r\n}\r\n\r\n \r\n.pop.l { left: 15%; }\r\n.pop.r { left: 62%; }\r\n.pop.c { left: 46%; }\r\n\r\n@keyframes popup {\r\n  0% { transform: translate(0, 0) scale(0.7); opacity: 0; }\r\n  22% { transform: translate(0, -16rpx) scale(1.16); opacity: 1; }\r\n  100% { transform: translate(0, -90rpx) scale(1); opacity: 0; }\r\n}\r\n\r\n \r\n.qbtn {\r\n  flex: none;\r\n  width: 44rpx;\r\n  height: 44rpx;\r\n  margin-right: 14rpx;\r\n  line-height: 1.35;\r\n  text-align: center;\r\n  font-size: 24rpx;\r\n  font-weight: 700;\r\n  color: var(--muted2);\r\n  background: var(--ink2);\r\n  border: 3rpx solid var(--ink3);\r\n}\r\n\r\n.qDown {\r\n  background: var(--ink3);\r\n}\r\n\r\n \r\n.guide {\r\n  position: absolute;\r\n  left: 0;\r\n  top: 0;\r\n  width: 100%;\r\n  height: 100%;\r\n  z-index: 30;\r\n  display: flex;\r\n  flex-direction: column;\r\n  align-items: center;\r\n}\r\n\r\n.gMask {\r\n  position: absolute;\r\n  left: 0;\r\n  top: 0;\r\n  width: 100%;\r\n  height: 100%;\r\n  background: rgba(23,19,15,0.68);\r\n}\r\n\r\n.gCard {\r\n  position: relative;\r\n  width: 86%;\r\n   \r\n  margin-top: 26vh;\r\n  padding: 22rpx 22rpx 18rpx;\r\n  background: var(--ink2);\r\n  border: 4rpx solid var(--gold2);\r\n  box-shadow: none;\r\n}\r\n\r\n \r\n.gL3 {\r\n  margin-top: 4rpx;\r\n}\r\n\r\n.gLi {\r\n  display: flex;\r\n  align-items: flex-start;\r\n  margin-top: 10rpx;\r\n}\r\n\r\n.gLiN {\r\n  flex: none;\r\n  width: 32rpx;\r\n  margin-right: 12rpx;\r\n  font-size: 24rpx;\r\n  font-weight: 700;\r\n  line-height: 1.6;\r\n  text-align: center;\r\n  color: var(--ink);\r\n  background: var(--gold2);\r\n}\r\n\r\n.gLiT {\r\n  flex: 1;\r\n  font-size: 28rpx;\r\n  line-height: 1.6;\r\n  color: var(--paper2);\r\n}\r\n\r\n \r\n.gDots {\r\n  display: flex;\r\n  justify-content: center;\r\n  margin-top: 14rpx;\r\n}\r\n\r\n.gDot {\r\n  margin: 0 6rpx;\r\n  font-size: 18rpx;\r\n  color: rgba(216,174,85,0.28);\r\n}\r\n\r\n.gDot.on {\r\n  color: var(--gold2);\r\n}\r\n\r\n.gHead {\r\n  display: flex;\r\n  align-items: baseline;\r\n  margin-bottom: 10rpx;\r\n}\r\n\r\n.gStep {\r\n  flex: none;\r\n  margin-right: 12rpx;\r\n  padding: 2rpx 10rpx;\r\n  font-size: 24rpx;\r\n  font-weight: 700;\r\n  color: var(--ink2);\r\n  background: var(--gold2);\r\n}\r\n\r\n.gTitle {\r\n  font-size: 28rpx;\r\n  font-weight: 700;\r\n  color: var(--gold2);\r\n}\r\n\r\n.gTx {\r\n  font-size: 28rpx;\r\n  line-height: 1.6;\r\n  color: var(--paper2);\r\n}\r\n\r\n.gBtns {\r\n  display: flex;\r\n  margin-top: 18rpx;\r\n}\r\n\r\n.gSkip {\r\n  flex: none;\r\n  width: 150rpx;\r\n  height: 76rpx;\r\n  line-height: 1.35;\r\n  text-align: center;\r\n  font-size: 24rpx;\r\n  color: var(--muted);\r\n  background: var(--ink2);\r\n  border: 3rpx solid var(--ink3);\r\n}\r\n\r\n.gNext {\r\n  flex: 1;\r\n  height: 76rpx;\r\n  line-height: 1.35;\r\n  text-align: center;\r\n  font-size: 28rpx;\r\n  font-weight: 700;\r\n  letter-spacing: 1rpx;\r\n  color: var(--ink2);\r\n  background: var(--gold2);\r\n  border: 3rpx solid var(--ink);\r\n  box-shadow: none;\r\n}\r\n\r\n.gNext:active {\r\n  transform: translateY(6rpx);\r\n  box-shadow: none;\r\n}\r\n\r\n.flash {\r\n  position: absolute;\r\n  z-index: 19;\r\n  left: 0;\r\n  top: 0;\r\n  width: 100%;\r\n  height: 100%;\r\n  background: var(--red2);\r\n  opacity: 0;\r\n  pointer-events: none;\r\n  transition: opacity 0.12s linear;\r\n}\r\n\r\n \r\n.ovl {\r\n  position: absolute;\r\n  z-index: 30;\r\n  left: 0;\r\n  top: 0;\r\n  width: 100%;\r\n  height: 100%;\r\n  overflow-y: auto;\r\n  -webkit-overflow-scrolling: touch;\r\n}\r\n\r\n \r\n.dlgScrim {\r\n  position: absolute;\r\n  left: 0;\r\n  top: 0;\r\n  width: 100%;\r\n  height: 100%;\r\n   \r\n  background: linear-gradient(180deg, rgba(23,19,15,0.10) 0%, rgba(23,19,15,0.52) 62%, rgba(23,19,15,0.76) 100%);\r\n}\r\n\r\n.dlgBox {\r\n  position: absolute;\r\n  left: 24rpx;\r\n  right: 24rpx;\r\n  bottom: calc(env(safe-area-inset-bottom) + 40rpx);\r\n  padding: 24rpx;\r\n   \r\n  background: rgba(23,19,15,0.93);\r\n  border: 4rpx solid var(--ink3);\r\n  box-shadow: none;\r\n}\r\n\r\n \r\n.owedOpen {\r\n  margin: -6rpx 0 14rpx;\r\n  padding: 8rpx 14rpx;\r\n  background: rgba(224,203,164,.10);\r\n  border-left: 4rpx solid var(--gold2);\r\n  color: var(--paper);\r\n  font-size: 24rpx;\r\n  letter-spacing: 1rpx;\r\n}\r\n\r\n.dlgTop {\r\n  display: flex;\r\n  align-items: center;\r\n  justify-content: space-between;\r\n  margin-bottom: 10rpx;\r\n}\r\n\r\n.dlgWho {\r\n  display: flex;\r\n  align-items: center;\r\n}\r\n\r\n \r\n.dlgAv {\r\n  width: 56rpx;\r\n  height: 56rpx;\r\n  margin-right: 14rpx;\r\n  border: 2rpx solid var(--ink3);\r\n  background: var(--ink2);\r\n}\r\n\r\n.dlgAv.narr {\r\n  filter: grayscale(.7);\r\n  opacity: .75;\r\n}\r\n\r\n \r\n.dlgAv.cane {\r\n  position: relative;\r\n  overflow: hidden;\r\n  background: var(--ink);\r\n}\r\n.dlgAv.cane .rod {\r\n  position: absolute;\r\n  left: 46%;\r\n  bottom: 6%;\r\n  width: 3rpx;\r\n  height: 80%;\r\n  background: linear-gradient(180deg, var(--muted2) 0%, var(--muted2) 45%, var(--muted) 100%);\r\n  transform: rotate(-15deg);\r\n  transform-origin: bottom center;\r\n}\r\n.dlgAv.cane .head {\r\n  position: absolute;\r\n  left: 24%;\r\n  top: 10%;\r\n  width: 15rpx;\r\n  height: 15rpx;\r\n  border-radius: 50%;\r\n  background: radial-gradient(circle at 34% 30%, var(--paper) 0%, var(--muted2) 45%, var(--muted) 100%);\r\n}\r\n\r\n.dlgNm {\r\n  font-size: 24rpx;\r\n  color: var(--paper);\r\n  letter-spacing: 1rpx;\r\n}\r\n\r\n \r\n.vsw {\r\n  font-size: 24rpx;\r\n  letter-spacing: 1rpx;\r\n  padding: 6rpx 14rpx;\r\n  border: 2rpx solid var(--ink3);\r\n  color: var(--muted);\r\n  background: rgba(23,19,15,0.3);\r\n}\r\n\r\n.vsw.on {\r\n  border-color: var(--gold2);\r\n  color: var(--gold2);\r\n}\r\n\r\n.dlgTx {\r\n  min-height: 150rpx;\r\n  font-size: 28rpx;\r\n  line-height: 1.6;\r\n  color: var(--paper);\r\n}\r\n\r\n.cur {\r\n  color: var(--gold2);\r\n}\r\n\r\n.dlgNext {\r\n  margin-top: 10rpx;\r\n  text-align: right;\r\n  font-size: 24rpx;\r\n  color: var(--blue);\r\n}\r\n\r\n \r\n.ovl.scroll {\r\n  padding: calc(env(safe-area-inset-top) + 30rpx) 28rpx 60rpx;\r\n  background: var(--ink);\r\n}\r\n\r\n.oT {\r\n  text-align: center;\r\n  margin-bottom: 26rpx;\r\n}\r\n\r\n.oTi {\r\n  margin-top: 12rpx;\r\n  font-size: 32rpx;\r\n  font-weight: 700;\r\n  color: var(--paper);\r\n  letter-spacing: 1rpx;\r\n}\r\n\r\n.oTs {\r\n  margin-top: 8rpx;\r\n  font-size: 24rpx;\r\n  color: var(--muted);\r\n}\r\n\r\n \r\n.coach {\r\n  position: absolute;\r\n  z-index: 7;\r\n  left: 16rpx;\r\n  right: 16rpx;\r\n  bottom: 8rpx;\r\n  padding: 14rpx 18rpx;\r\n  background: rgba(23,19,15,0.95);\r\n  border-left: 6rpx solid var(--blue);\r\n  animation: cin 0.18s ease-out;\r\n}\r\n\r\n.coachWho {\r\n  font-size: 24rpx;\r\n  color: var(--blue);\r\n  letter-spacing: 1rpx;\r\n  margin-bottom: 4rpx;\r\n}\r\n\r\n.coachTx {\r\n  font-size: 24rpx;\r\n  color: var(--paper);\r\n  line-height: 1.6;\r\n}\r\n\r\n@keyframes cin {\r\n  from { transform: translateY(12rpx); opacity: 0; }\r\n  to { transform: translateY(0); opacity: 1; }\r\n}\r\n\r\n \r\n.betCard {\r\n  padding: 22rpx;\r\n  background: var(--ink2);\r\n  border: 3rpx solid var(--ink3);\r\n}\r\n\r\n.betWho {\r\n  font-size: 24rpx;\r\n  color: var(--gold2);\r\n  letter-spacing: 1rpx;\r\n}\r\n\r\n.betPre {\r\n  margin-top: 10rpx;\r\n  font-size: 24rpx;\r\n  color: var(--paper2);\r\n  line-height: 1.6;\r\n}\r\n\r\n.betQ {\r\n  margin-top: 16rpx;\r\n  padding-top: 16rpx;\r\n  border-top: 2rpx dashed var(--ink3);\r\n  font-size: 28rpx;\r\n  font-weight: 700;\r\n  color: var(--paper);\r\n  line-height: 1.6;\r\n}\r\n\r\n.betOpts {\r\n  margin-top: 8rpx;\r\n  display: flex;\r\n  flex-direction: column;\r\n}\r\n\r\n.betOpt {\r\n  display: flex;\r\n  align-items: center;\r\n  margin-top: 14rpx;\r\n  padding: 20rpx 20rpx;\r\n  background: var(--ink2);\r\n  border: 3rpx solid var(--ink3);\r\n}\r\n\r\n.betOpt.on {\r\n  background: var(--gold2);\r\n  border-color: var(--ink);\r\n}\r\n\r\n.betDot {\r\n  flex: none;\r\n  width: 22rpx;\r\n  height: 22rpx;\r\n  margin-right: 16rpx;\r\n  border: 3rpx solid var(--gold);\r\n  border-radius: 50%;\r\n}\r\n\r\n.betOpt.on .betDot {\r\n  border-color: var(--ink);\r\n  background: var(--ink);\r\n}\r\n\r\n.betV {\r\n  font-size: 28rpx;\r\n  color: var(--paper);\r\n}\r\n\r\n.betOpt.on .betV {\r\n  color: var(--ink2);\r\n  font-weight: 700;\r\n}\r\n\r\n.betFoot {\r\n  margin-top: 22rpx;\r\n  text-align: center;\r\n  font-size: 24rpx;\r\n  color: var(--muted);\r\n}\r\n\r\n \r\n.recBox {\r\n  padding: 8rpx 20rpx;\r\n  background: var(--ink2);\r\n  border: 3rpx solid var(--ink2);\r\n}\r\n\r\n.recRow {\r\n  display: flex;\r\n  align-items: center;\r\n  justify-content: space-between;\r\n  padding: 20rpx 0;\r\n  border-bottom: 2rpx dashed var(--ink2);\r\n}\r\n\r\n.recRow:last-child {\r\n  border-bottom: 0;\r\n}\r\n\r\n.recK {\r\n  font-size: 24rpx;\r\n  color: var(--muted);\r\n  letter-spacing: 1rpx;\r\n}\r\n\r\n.recV {\r\n  font-size: 28rpx;\r\n  font-weight: 700;\r\n  color: var(--paper);\r\n}\r\n\r\n.recV.ok { color: var(--green2); }\r\n.recV.bad { color: var(--red2); }\r\n.recV.truth { color: var(--gold2); }\r\n\r\n.recVerdict {\r\n  margin-top: 18rpx;\r\n  padding: 18rpx 20rpx;\r\n  font-size: 28rpx;\r\n  font-weight: 700;\r\n  line-height: 1.6;\r\n}\r\n\r\n.recVerdict.ok {\r\n  color: var(--green2);\r\n  background: rgba(79,115,101,0.18);\r\n  border-left: 6rpx solid var(--green2);\r\n}\r\n\r\n.recVerdict.bad {\r\n  color: var(--paper);\r\n  background: rgba(166,56,43,0.18);\r\n  border-left: 6rpx solid var(--red2);\r\n}\r\n\r\n.recWhy {\r\n  margin-top: 14rpx;\r\n  padding: 18rpx 20rpx;\r\n  font-size: 24rpx;\r\n  line-height: 1.6;\r\n  color: var(--paper);\r\n  background: var(--ink2);\r\n  border-left: 6rpx solid var(--gold2);\r\n}\r\n\r\n.recNext {\r\n  margin-top: 14rpx;\r\n  padding: 16rpx 20rpx;\r\n  font-size: 24rpx;\r\n  line-height: 1.6;\r\n  color: var(--paper);\r\n  background: rgba(166,56,43,0.16);\r\n  border-left: 6rpx solid var(--paper2);\r\n}\r\n\r\n.qBox {\r\n  margin-bottom: 22rpx;\r\n  padding: 18rpx;\r\n  background: var(--ink2);\r\n  border: 3rpx solid var(--ink2);\r\n}\r\n\r\n.qFix {\r\n  font-size: 24rpx;\r\n  color: var(--gold2);\r\n  letter-spacing: 1rpx;\r\n  margin-bottom: 12rpx;\r\n}\r\n\r\n \r\n\r\n.verdict {\r\n  margin-top: 8rpx;\r\n  padding: 20rpx;\r\n  font-size: 24rpx;\r\n  line-height: 1.6;\r\n  color: var(--green2);\r\n  background: rgba(79,115,101,0.18);\r\n  border-left: 6rpx solid var(--green2);\r\n}\r\n\r\n.cf {\r\n  margin-top: 26rpx;\r\n  width: 100%;\r\n}\r\n\r\n \r\n.banner {\r\n  width: 100%;\r\n  display: block;\r\n  border: 4rpx solid var(--ink);\r\n}\r\n\r\n.rankRow {\r\n  display: flex;\r\n  align-items: center;\r\n  margin-top: 20rpx;\r\n}\r\n\r\n.rank {\r\n  width: 96rpx;\r\n  height: 96rpx;\r\n  line-height: 1.35;\r\n  text-align: center;\r\n  font-size: 48rpx;\r\n  font-weight: 700;\r\n  color: var(--ink2);\r\n  background: var(--gold2);\r\n  border: 4rpx solid var(--ink);\r\n}\r\n\r\n.rankL {\r\n  flex: 1;\r\n  margin-left: 18rpx;\r\n  font-size: 32rpx;\r\n  color: var(--paper);\r\n  line-height: 1.35;\r\n}\r\n\r\n \r\n.starRow {\r\n  flex: none;\r\n  display: flex;\r\n  flex-direction: column;\r\n  margin-left: 14rpx;\r\n  line-height: 1.35;\r\n}\r\n.star {\r\n  font-size: 24rpx;\r\n  color: var(--line);\r\n}\r\n.star.on {\r\n  color: var(--gold2);\r\n}\r\n\r\n \r\n.rankRow.fail .rankL {\r\n  margin-left: 0;\r\n  font-size: 32rpx;\r\n  color: var(--paper);\r\n}\r\n\r\n.ledger {\r\n  margin-top: 22rpx;\r\n  background: var(--ink2);\r\n  border: 3rpx solid var(--ink2);\r\n  padding: 8rpx 20rpx;\r\n}\r\n\r\n.ln {\r\n  display: flex;\r\n  justify-content: space-between;\r\n  padding: 14rpx 0;\r\n  font-size: 28rpx;\r\n  color: var(--paper2);\r\n  border-bottom: 2rpx dashed var(--ink2);\r\n}\r\n\r\n.ln:last-child {\r\n  border-bottom: 0;\r\n}\r\n\r\n.ln.total {\r\n  color: var(--paper);\r\n  font-size: 32rpx;\r\n}\r\n\r\n.ln .v {\r\n  font-weight: 700;\r\n}\r\n\r\n.ln .v.up {\r\n  color: var(--gold2);\r\n}\r\n\r\n.ln .v.dn {\r\n  color: var(--red2);\r\n}\r\n\r\n \r\n.ledger.cb .v.up {\r\n  color: #2b6cb0;\r\n}\r\n\r\n.ledger.cb .v.dn {\r\n  color: #c05621;\r\n}\r\n\r\n.needle {\r\n  margin-top: 18rpx;\r\n}\r\n\r\n.nn {\r\n  display: flex;\r\n  align-items: center;\r\n}\r\n\r\n.nd {\r\n  width: 20rpx;\r\n  height: 20rpx;\r\n  margin-right: 8rpx;\r\n  background: var(--gold2);\r\n  transform: rotate(45deg);\r\n  opacity: 0.25;\r\n}\r\n\r\n.nd.on {\r\n  opacity: 1;\r\n}\r\n\r\n.ndTx {\r\n  margin-left: 10rpx;\r\n  font-size: 24rpx;\r\n  color: var(--muted2);\r\n}\r\n\r\n.ndList {\r\n  margin-top: 14rpx;\r\n}\r\n\r\n.ndIt {\r\n  font-size: 24rpx;\r\n  color: var(--muted2);\r\n}\r\n\r\n.ndIt.on {\r\n  color: var(--green2);\r\n}\r\n\r\n.kcard {\r\n  margin-top: 22rpx;\r\n  padding: 22rpx;\r\n  background: var(--paper);\r\n  border: 4rpx solid var(--ink);\r\n  box-shadow: none;\r\n}\r\n\r\n.kb {\r\n  font-size: 24rpx;\r\n  color: var(--red);   \r\n  letter-spacing: 1rpx;\r\n}\r\n\r\n.kt2 {\r\n  margin-top: 6rpx;\r\n  font-size: 32rpx;\r\n  font-weight: 700;\r\n  color: var(--ink2);\r\n}\r\n\r\n.kl {\r\n  margin-top: 10rpx;\r\n  font-size: 24rpx;\r\n  line-height: 1.6;\r\n  color: var(--ink3);\r\n}\r\n\r\n.kf {\r\n  margin-top: 14rpx;\r\n  padding-top: 12rpx;\r\n  border-top: 2rpx dashed var(--gold2);\r\n  font-size: 24rpx;\r\n  color: var(--red);   \r\n  font-weight: 700;\r\n}\r\n\r\n.myline {\r\n  margin-top: 22rpx;\r\n  padding: 18rpx;\r\n  font-size: 24rpx;\r\n  line-height: 1.6;\r\n  color: var(--paper2);\r\n  background: var(--ink2);\r\n  border-left: 6rpx solid var(--gold2);\r\n}\r\n\r\n \r\n.learnTip {\r\n  margin-top: 14rpx;\r\n  padding: 14rpx 16rpx;\r\n  font-size: 24rpx;\r\n  letter-spacing: 1rpx;\r\n  color: var(--blue);\r\n  text-align: center;\r\n  background: rgba(130,166,180,.1);\r\n  border: 2rpx solid var(--blue);\r\n  border-radius: 0;\r\n}\r\n\r\n.learnTip:active {\r\n  background: rgba(130,166,180,.2);\r\n}\r\n\r\n.acts {\r\n  margin-top: 26rpx;\r\n}\r\n\r\n.actRow {\r\n  display: flex;\r\n  justify-content: space-between;\r\n  margin-top: 18rpx;\r\n}\r\n\r\n \r\n.actShare {\r\n  display: flex;\r\n  align-items: center;\r\n  justify-content: center;\r\n  margin-top: 16rpx;\r\n  height: 76rpx;\r\n  border: 3rpx solid var(--gold);\r\n  background: rgba(216,174,85, .08);\r\n}\r\n.asIco {\r\n  font-size: 24rpx; color: var(--gold2); margin-right: 12rpx; opacity: .9;\r\n}\r\n.asTx {\r\n  font-size: 24rpx; letter-spacing: 1rpx; color: var(--gold2);\r\n}\r\n\r\n.act {\r\n  flex: 1;\r\n  margin: 0 6rpx;\r\n  height: 80rpx;\r\n  line-height: 1.35;\r\n  text-align: center;\r\n  font-size: 24rpx;\r\n  color: var(--muted2);\r\n  background: var(--ink2);\r\n  border: 3rpx solid var(--ink2);\r\n}\r\n\r\n \r\n\r\n \r\n.goalRow {\r\n  display: flex;\r\n  align-items: center;\r\n  margin-top: 8rpx;\r\n  padding-top: 8rpx;\r\n  border-top: 1rpx solid rgba(141,147,152,0.35);\r\n}\r\n\r\n.goalK {\r\n  flex: none;\r\n  font-size: 24rpx;\r\n  color: var(--paper3);\r\n  letter-spacing: 1rpx;\r\n  margin-right: 12rpx;\r\n}\r\n\r\n.goalV {\r\n  flex: 1;\r\n  font-size: 24rpx;\r\n  color: var(--paper);\r\n  text-align: right;\r\n}\r\n\r\n \r\n.volRow {\r\n  display: flex;\r\n  align-items: center;\r\n  margin-top: 6rpx;\r\n  gap: 10rpx;\r\n}\r\n.volK {\r\n  flex: none;\r\n  font-size: 24rpx;\r\n  color: var(--paper3);\r\n  letter-spacing: 1rpx;\r\n}\r\n.volBar {\r\n  flex: 1;\r\n  display: flex;\r\n  gap: 4rpx;\r\n}\r\n.volTick {\r\n  flex: 1;\r\n  height: 10rpx;\r\n  background: rgba(141,147,152,.24);\r\n  border: 1rpx solid rgba(141,147,152,.35);\r\n}\r\n.volTick.on {\r\n  background: var(--gold2);\r\n  border-color: var(--gold2);\r\n}\r\n.volN {\r\n  flex: none;\r\n  width: 46rpx;\r\n  text-align: right;\r\n  font-size: 24rpx;\r\n  color: var(--paper);\r\n}\r\n\r\n \r\n.debtRow {\r\n  display: flex;\r\n  align-items: center;\r\n  margin-top: 10rpx;\r\n  padding: 6rpx 10rpx;\r\n  background: rgba(166,56,43,0.28);\r\n  border: 1rpx solid rgba(166,56,43,0.55);\r\n  border-radius: 0;\r\n}\r\n.debtSeal {\r\n  flex: none;\r\n  width: 30rpx; height: 30rpx; line-height: 1.35;\r\n  text-align: center; font-size: 24rpx; font-weight: 700;\r\n  color: var(--paper); background: var(--red2);\r\n  border-radius: 0; margin-right: 10rpx;\r\n}\r\n.debtK { font-size: 24rpx; color: var(--paper); letter-spacing: 1rpx; }\r\n.debtV {\r\n  font-size: 28rpx; font-weight: 700; color: var(--paper);\r\n  margin-left: auto; letter-spacing: 1rpx;\r\n}\r\n.debtU { font-size: 24rpx; color: var(--paper); margin-left: 4rpx; }\r\n\r\n \r\n.badgeRow {\r\n  position: relative;\r\n  z-index: 6;\r\n  flex: none;\r\n  display: flex;\r\n  margin: 8rpx 24rpx 0;\r\n}\r\n\r\n \r\n.bg1 {\r\n  flex: 1;\r\n  margin-right: 8rpx;\r\n  padding: 6rpx 4rpx;\r\n  font-size: 24rpx;\r\n  text-align: center;\r\n  color: var(--muted);\r\n  background: rgba(35,39,43,0.86);\r\n  border: 2rpx solid var(--ink3);\r\n}\r\n\r\n.bg1:last-child {\r\n  margin-right: 0;\r\n}\r\n\r\n.bg1.on {\r\n  color: var(--green2);\r\n  border-color: var(--green);\r\n  background: rgba(35,39,43,0.94);\r\n}\r\n\r\n \r\n.lastPlay {\r\n  margin: 8rpx 24rpx 0;\r\n  padding: 6rpx 12rpx;\r\n  font-size: 24rpx;\r\n  line-height: 1.4;\r\n  color: var(--gold2);\r\n  background: rgba(24,26,29,0.92);\r\n  border-left: 4rpx solid var(--gold2);\r\n}\r\n\r\n \r\nbody.landscape #mp-page .pg>.lastPlay {\r\n  position: absolute;\r\n  z-index: 12;\r\n  left: 14px;\r\n  bottom: 14px;\r\n  width: auto;\r\n  max-width: 330px;\r\n  margin: 0;\r\n  padding: 7px 12px;\r\n  font-size: 15px;\r\n  line-height: 1.4;\r\n  border-left: 4px solid var(--gold2);\r\n  box-shadow: 0 3px 0 rgba(0, 0, 0, 0.35);\r\n  pointer-events: none;\r\n}\r\n\r\n \r\n.handCue {\r\n  position: relative;\r\n  z-index: 9;\r\n  flex: none;\r\n  align-self: center;\r\n  margin: 0 auto 4rpx;\r\n  padding: 6rpx 20rpx;\r\n  font-size: 24rpx;\r\n  line-height: 1.4;\r\n  color: var(--gold2);\r\n  background: rgba(23, 19, 15, 0.86);\r\n  border: 2rpx solid rgba(216, 174, 85, 0.55);\r\n  pointer-events: none;\r\n}\r\n\r\nbody.landscape #mp-page .pg>.handCue {\r\n  position: absolute;\r\n  left: 50%;\r\n  top: 512px;\r\n  margin: 0;\r\n  padding: 5px 14px;\r\n  font-size: 15px;\r\n  line-height: 1.4;\r\n  border-width: 1px;\r\n  animation: handCueBob 1.15s ease-in-out infinite alternate;\r\n}\r\n\r\n@keyframes handCueBob {\r\n  from { transform: translate(-50%, 0); }\r\n  to { transform: translate(-50%, 5px); }\r\n}\r\n\r\n \r\n.hintFloat {\r\n  display: none;\r\n}\r\n\r\nbody.landscape #mp-page .pg>.hintFloat {\r\n  display: block;\r\n  position: absolute;\r\n  z-index: 12;\r\n  right: 14px;\r\n  bottom: 124px;\r\n  max-width: 300px;\r\n  text-align: right;\r\n  font-size: 14px;\r\n  line-height: 1.45;\r\n  color: var(--paper2);\r\n  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.9);\r\n  pointer-events: none;\r\n}\r\n\r\n\r\n \r\n.il2 {\r\n  display: flex;\r\n  align-items: center;\r\n  margin-top: 8rpx;\r\n}\r\n\r\n.ask {\r\n  flex: none;\r\n  padding: 4rpx 14rpx;\r\n  font-size: 24rpx;\r\n  color: var(--ink2);\r\n  background: var(--muted2);\r\n  border: 2rpx solid var(--ink);\r\n  font-weight: 700;\r\n}\r\n\r\n.ask.asked {\r\n  color: var(--muted);\r\n  background: var(--ink2);\r\n  border-color: var(--ink3);\r\n  font-weight: 500;\r\n}\r\n\r\n.askTip {\r\n  flex: 1;\r\n  margin-left: 10rpx;\r\n  font-size: 24rpx;\r\n  color: var(--muted);\r\n}\r\n\r\n \r\n.outc {\r\n  position: relative;    \r\n  overflow: hidden;      \r\n  margin: 18rpx 30rpx 0;\r\n  padding: 16rpx 20rpx 18rpx;\r\n  border: 2rpx solid rgba(216,174,85,0.45);\r\n  border-radius: 0;\r\n  background: linear-gradient(180deg, rgba(58,63,68,0.62), rgba(23,19,15,0.62));\r\n}\r\n\r\n \r\n.outcSlash {\r\n  position: absolute;\r\n  left: -16%;\r\n  top: -55%;\r\n  width: 132%;\r\n  height: 210%;\r\n  pointer-events: none;\r\n  animation: outcSlash 1200ms ease-out both;\r\n}\r\n\r\n \r\n@keyframes outcSlash {\r\n  0%   { opacity: 0; transform: translate(-4%, -4%); }\r\n  6%   { opacity: 0.85; }\r\n  55%  { opacity: 0.85; }\r\n  100% { opacity: 0; transform: translate(3%, 3%); }\r\n}\r\n\r\n.outc.bad {\r\n  border-color: rgba(194,85,67,0.7);\r\n  background: linear-gradient(180deg, rgba(58,63,68,0.66), rgba(58,63,68,0.7));\r\n}\r\n\r\n.outcK {\r\n  font-size: 24rpx;\r\n  letter-spacing: 1rpx;\r\n  color: var(--paper);\r\n}\r\n\r\n.outc.bad .outcK {\r\n  color: var(--paper);\r\n}\r\n\r\n.outcT {\r\n  margin-top: 6rpx;\r\n  font-size: 32rpx;\r\n  letter-spacing: 1rpx;\r\n  color: var(--paper);\r\n}\r\n\r\n.outcD {\r\n  margin-top: 8rpx;\r\n  font-size: 24rpx;\r\n  line-height: 1.6;\r\n  color: var(--paper2);\r\n}\r\n\r\n \r\n.replayTx {\r\n  margin-top: 10rpx;\r\n  padding: 8rpx 12rpx;\r\n  border-left: 4rpx solid var(--red);\r\n  background: rgba(23,19,15,0.55);\r\n  font-size: 24rpx;\r\n  line-height: 1.6;\r\n  color: var(--paper);\r\n}\r\n\r\n \r\n.replayCt {\r\n  margin-top: 8rpx;\r\n  padding: 8rpx 12rpx;\r\n  border-left: 4rpx solid var(--gold2);\r\n  background: rgba(23,19,15,0.55);\r\n  font-size: 24rpx;\r\n  line-height: 1.6;\r\n  color: var(--paper2);\r\n}\r\n\r\n \r\n.outcGain {\r\n  display: inline-block;\r\n  margin-top: 8rpx;\r\n  padding: 4rpx 12rpx;\r\n  border-left: 4rpx solid var(--gold2);\r\n  background: rgba(23,19,15,0.72);\r\n  font-size: 32rpx;\r\n  font-weight: 700;\r\n  letter-spacing: 1rpx;\r\n  color: var(--paper);\r\n}\r\n\r\n.outcGain.up {\r\n  color: var(--green2);\r\n  border-left-color: var(--green);\r\n}\r\n\r\n.outcGain.dn {\r\n  color: var(--paper2);\r\n  font-weight: 400;\r\n  font-size: 28rpx;\r\n}\r\n\r\n \r\n.goalBox {\r\n  margin: 20rpx 30rpx 0;\r\n  padding: 18rpx 20rpx;\r\n  border-left: 6rpx solid var(--gold);\r\n  background: rgba(58,63,68,0.5);\r\n}\r\n\r\n.goalBox.ok {\r\n  border-left-color: var(--green2);\r\n  background: rgba(79,115,101,0.16);\r\n}\r\n\r\n.goalBox.no {\r\n  border-left-color: var(--red);\r\n  background: rgba(166,56,43,0.2);\r\n}\r\n\r\n \r\n.goalBox.skip {\r\n  border-left-color: var(--ink3);\r\n  background: rgba(58,63,68,0.42);\r\n}\r\n\r\n.goalBox.skip .gbK {\r\n  color: var(--muted2);\r\n}\r\n\r\n.gbK {\r\n  font-size: 24rpx;\r\n  letter-spacing: 1rpx;\r\n  color: var(--gold2);\r\n}\r\n\r\n.goalBox.ok .gbK {\r\n  color: var(--green2);\r\n}\r\n\r\n.goalBox.no .gbK {\r\n  color: var(--paper);\r\n}\r\n\r\n.gbT {\r\n  margin-top: 6rpx;\r\n  font-size: 24rpx;\r\n  color: var(--paper);\r\n  line-height: 1.6;\r\n}\r\n\r\n \r\n.gbGap {\r\n  margin-top: 8rpx;\r\n  font-size: 28rpx;\r\n  font-weight: 700;\r\n  letter-spacing: 1rpx;\r\n  color: var(--gold2);\r\n  line-height: 1.6;\r\n}\r\n\r\n.goalBox.ok .gbGap {\r\n  color: var(--paper2);\r\n}\r\n\r\n.gbTag {\r\n  margin-top: 6rpx;\r\n  font-size: 24rpx;\r\n  letter-spacing: 1rpx;\r\n  color: var(--paper2);\r\n  opacity: .82;\r\n}\r\n\r\n.gbD {\r\n  margin-top: 6rpx;\r\n  font-size: 24rpx;\r\n  color: var(--paper2);\r\n  line-height: 1.6;\r\n}\r\n\r\n \r\n.gbN {\r\n  margin-top: 6rpx;\r\n  font-size: 24rpx;\r\n  color: var(--paper);\r\n  line-height: 1.6;\r\n}\r\n\r\n \r\n\r\n.gainBox {\r\n  margin-top: 22rpx;\r\n  padding: 8rpx 20rpx;\r\n  background: var(--ink2);\r\n  border: 3rpx solid var(--ink2);\r\n}\r\n\r\n.gn {\r\n  display: flex;\r\n  justify-content: space-between;\r\n  padding: 13rpx 0;\r\n  font-size: 24rpx;\r\n  color: var(--paper2);\r\n  border-bottom: 2rpx dashed var(--ink2);\r\n}\r\n\r\n.gnK {\r\n  color: var(--paper2);\r\n}\r\n\r\n.gnV {\r\n  font-weight: 700;\r\n}\r\n\r\n.gnV.up {\r\n  color: var(--gold2);\r\n}\r\n\r\n.gnV.dn {\r\n  color: var(--red2);\r\n}\r\n\r\n.gtot {\r\n  display: flex;\r\n  justify-content: space-between;\r\n  align-items: baseline;\r\n  padding: 16rpx 0 8rpx;\r\n}\r\n\r\n.gtK {\r\n  font-size: 24rpx;\r\n  color: var(--paper);\r\n  letter-spacing: 1rpx;\r\n}\r\n\r\n.gtV {\r\n  font-size: 40rpx;\r\n  font-weight: 700;\r\n  color: var(--gold2);\r\n}\r\n\r\n \r\n.purseBar {\r\n  display: flex;\r\n  justify-content: space-between;\r\n  align-items: center;\r\n  margin-top: 16rpx;\r\n  padding: 18rpx 20rpx;\r\n  background: rgba(216,174,85,0.08);\r\n  border: 3rpx solid var(--gold);\r\n}\r\n\r\n.pk {\r\n  font-size: 24rpx;\r\n  color: var(--paper);\r\n  letter-spacing: 1rpx;\r\n}\r\n\r\n.pv {\r\n  font-size: 32rpx;\r\n  font-weight: 700;\r\n  color: var(--gold2);\r\n}\r\n\r\n \r\n.clBox {\r\n  margin-top: 20rpx;\r\n  padding: 8rpx 20rpx;\r\n  background: var(--ink2);\r\n  border: 3rpx solid var(--ink2);\r\n}\r\n\r\n.clRow {\r\n  display: flex;\r\n  justify-content: space-between;\r\n  padding: 13rpx 0;\r\n  font-size: 24rpx;\r\n  border-bottom: 2rpx dashed var(--ink2);\r\n}\r\n\r\n.clRow:last-child {\r\n  border-bottom: 0;\r\n}\r\n\r\n.clRow.big {\r\n  padding-top: 16rpx;\r\n}\r\n\r\n.clRow.big .clK {\r\n  font-size: 28rpx;\r\n  color: var(--paper);\r\n}\r\n\r\n.clRow.big .clV {\r\n  font-size: 32rpx;\r\n}\r\n\r\n.clK {\r\n  color: var(--paper2);\r\n}\r\n\r\n.clV {\r\n  font-weight: 700;\r\n  color: var(--paper);\r\n}\r\n\r\n.clV.up {\r\n  color: var(--gold2);\r\n}\r\n\r\n.clV.dn {\r\n  color: var(--red2);\r\n}\r\n\r\n \r\n.monBox {\r\n  margin-top: 20rpx;\r\n  padding: 18rpx 20rpx 20rpx;\r\n  background: linear-gradient(180deg, rgba(58,63,68,0.9), rgba(23,19,15,0.9));\r\n  border: 3rpx solid var(--gold);\r\n  border-left: 8rpx solid var(--gold2);\r\n}\r\n\r\n.mHd {\r\n  display: flex;\r\n  justify-content: space-between;\r\n  align-items: baseline;\r\n}\r\n\r\n.mDay {\r\n  flex: 0 1 auto;\r\n   \r\n  margin-right: 12rpx;\r\n  font-size: 24rpx;\r\n  font-weight: 700;\r\n  letter-spacing: 1rpx;\r\n  color: var(--paper);\r\n  white-space: nowrap;\r\n}\r\n\r\n.mRent {\r\n  flex: 0 0 auto;\r\n  font-size: 24rpx;\r\n  font-weight: 700;\r\n  color: var(--gold2);\r\n  font-variant-numeric: tabular-nums;\r\n  white-space: nowrap;\r\n}\r\n\r\n.mBar {\r\n  height: 10rpx;\r\n  margin: 12rpx 0 14rpx;\r\n  background: rgba(23,19,15,0.5);\r\n  border: 1rpx solid var(--gold);\r\n  overflow: hidden;\r\n}\r\n\r\n.mFill {\r\n  height: 100%;\r\n  background: linear-gradient(90deg, var(--gold), var(--gold2));\r\n}\r\n\r\n.mRow {\r\n  display: flex;\r\n  justify-content: space-between;\r\n  align-items: baseline;\r\n  padding: 9rpx 0;\r\n  font-size: 24rpx;\r\n  border-bottom: 2rpx dashed rgba(184,137,47,0.4);\r\n}\r\n\r\n.mRow:last-of-type {\r\n  border-bottom: 0;\r\n}\r\n\r\n.mK {\r\n  color: var(--paper2);\r\n}\r\n\r\n.mV {\r\n  font-weight: 700;\r\n  color: var(--paper);\r\n  font-variant-numeric: tabular-nums;\r\n}\r\n\r\n.mV.dn {\r\n  color: var(--red2);\r\n}\r\n\r\n.mLine {\r\n  margin-top: 8rpx;\r\n  font-size: 24rpx;\r\n  line-height: 1.6;\r\n  font-weight: 700;\r\n}\r\n\r\n.mLine.no {\r\n  color: var(--red2);\r\n}\r\n\r\n.mLine.ok {\r\n  color: var(--green2);\r\n}\r\n\r\n.mAhead {\r\n  margin-top: 4rpx;\r\n  font-size: 24rpx;\r\n  line-height: 1.6;\r\n  color: var(--paper3);\r\n}\r\n\r\n.clAsk {\r\n  margin: 18rpx 0;\r\n  padding: 20rpx;\r\n  font-size: 24rpx;\r\n  line-height: 1.6;\r\n  color: var(--paper);\r\n  background: rgba(58,63,68,0.5);\r\n  border-left: 6rpx solid var(--red2);\r\n}\r\n\r\n \r\n.shopHd {\r\n  margin-top: 30rpx;\r\n  font-size: 24rpx;\r\n  color: var(--gold2);\r\n  letter-spacing: 1rpx;\r\n  text-align: center;\r\n}\r\n\r\n.shopSub {\r\n  margin: 8rpx 0 16rpx;\r\n  font-size: 24rpx;\r\n  color: var(--muted);\r\n  text-align: center;\r\n  line-height: 1.6;\r\n}\r\n\r\n.items {\r\n  margin-top: 4rpx;\r\n}\r\n\r\n.it {\r\n  margin-bottom: 14rpx;\r\n  padding: 18rpx;\r\n  background: var(--ink2);\r\n  border: 3rpx solid var(--ink2);\r\n}\r\n\r\n.it.owned {\r\n  opacity: 0.55;\r\n  border-color: var(--ink3);\r\n}\r\n\r\n.it.lock {\r\n  opacity: 0.72;\r\n}\r\n\r\n.itTop {\r\n  display: flex;\r\n  justify-content: space-between;\r\n  align-items: baseline;\r\n}\r\n\r\n.itN {\r\n  font-size: 28rpx;\r\n  font-weight: 700;\r\n  color: var(--paper);\r\n  letter-spacing: 1rpx;\r\n}\r\n\r\n.itP {\r\n  font-size: 24rpx;\r\n  font-weight: 700;\r\n  color: var(--gold2);\r\n}\r\n\r\n.itP.no {\r\n  color: var(--muted);\r\n}\r\n\r\n.itD {\r\n  margin-top: 8rpx;\r\n  font-size: 24rpx;\r\n  line-height: 1.6;\r\n  color: var(--muted2);\r\n}\r\n\r\n.itE {\r\n  margin-top: 10rpx;\r\n  font-size: 24rpx;\r\n  line-height: 1.6;\r\n  color: var(--paper);\r\n}\r\n\r\n.itTag {\r\n  display: inline-block;\r\n  margin-right: 10rpx;\r\n  padding: 2rpx 10rpx;\r\n  font-size: 24rpx;\r\n  color: var(--blue);\r\n  border: 2rpx solid var(--blue);\r\n  background: rgba(130,166,180,0.2);\r\n}\r\n\r\n.itBtn {\r\n  margin-top: 14rpx;\r\n}\r\n\r\n.btn.buy {\r\n  height: 76rpx;\r\n  font-size: 28rpx;\r\n  letter-spacing: 1rpx;\r\n  box-shadow: none;\r\n  padding: 0 20rpx;\r\n}\r\n\r\n.itOwned {\r\n  height: 76rpx;\r\n  line-height: 1.35;\r\n  text-align: center;\r\n  font-size: 24rpx;\r\n  letter-spacing: 1rpx;\r\n  color: var(--muted);\r\n  border: 3rpx dashed var(--ink3);\r\n}\r\n\r\n \r\n.shopSay {\r\n  margin-top: 18rpx;\r\n  padding: 16rpx 18rpx;\r\n  background: rgba(23,19,15,0.95);\r\n  border-left: 6rpx solid var(--gold2);\r\n  animation: cin 0.18s ease-out;\r\n}\r\n\r\n.ssW {\r\n  display: block;\r\n  font-size: 24rpx;\r\n  color: var(--gold2);\r\n  letter-spacing: 1rpx;\r\n  margin-bottom: 6rpx;\r\n}\r\n\r\n.ssT {\r\n  font-size: 24rpx;\r\n  line-height: 1.6;\r\n  color: var(--paper);\r\n}\r\n\r\n.clAsk.small {\r\n  font-size: 24rpx;\r\n  color: var(--paper2);\r\n  border-left-color: var(--blue);\r\n  background: rgba(23,19,15,0.5);\r\n}\r\n\r\n \r\n\r\n.crBar {\r\n  display: flex;\r\n  align-items: baseline;\r\n  justify-content: center;\r\n  margin-top: 24rpx;\r\n  padding: 22rpx 20rpx;\r\n  background: rgba(130,166,180,0.1);\r\n  border: 3rpx solid var(--blue);\r\n}\r\n\r\n.crK {\r\n  font-size: 24rpx;\r\n  color: var(--blue);\r\n  letter-spacing: 1rpx;\r\n  margin-right: 16rpx;\r\n}\r\n\r\n.crV {\r\n  font-size: 48rpx;\r\n  font-weight: 700;\r\n  color: var(--paper);\r\n  letter-spacing: 2rpx;\r\n}\r\n\r\n.crU {\r\n  font-size: 24rpx;\r\n  color: var(--blue);\r\n  margin-left: 8rpx;\r\n}\r\n\r\n.crSub {\r\n  margin-top: 10rpx;\r\n  padding: 0 6rpx;\r\n  font-size: 24rpx;\r\n  line-height: 1.6;\r\n  color: var(--blue);\r\n  text-align: center;\r\n}\r\n\r\n.crList {\r\n  margin-top: 4rpx;\r\n}\r\n\r\n.crCd {\r\n  margin-bottom: 14rpx;\r\n  padding: 18rpx;\r\n  background: var(--ink2);\r\n  border: 3rpx solid var(--ink3);\r\n  border-left: 6rpx solid var(--blue);\r\n}\r\n\r\n \r\n.crImg {\r\n  display: block;\r\n  width: 100%;\r\n  margin-bottom: 12rpx;\r\n  border: 2rpx solid var(--ink3);\r\n  filter: saturate(0.94);\r\n}\r\n\r\n.crTop {\r\n  display: flex;\r\n  justify-content: space-between;\r\n  align-items: baseline;\r\n}\r\n\r\n.crN {\r\n  font-size: 28rpx;\r\n  font-weight: 700;\r\n  color: var(--paper);\r\n  letter-spacing: 1rpx;\r\n}\r\n\r\n.crR {\r\n  font-size: 24rpx;\r\n  font-weight: 700;\r\n  color: var(--blue);\r\n}\r\n\r\n \r\n \r\n.crHd {\r\n  color: var(--blue);\r\n}\r\n\r\n.crSub {\r\n  color: var(--blue);\r\n}\r\n\r\n.crShop {\r\n  margin-top: 2rpx;\r\n  font-size: 24rpx;\r\n  color: var(--blue);\r\n  letter-spacing: 1rpx;\r\n}\r\n\r\n.crDoor {\r\n  margin-top: 14rpx;\r\n  padding-top: 14rpx;\r\n  border-top: 2rpx solid var(--ink3);\r\n}\r\n\r\n.crDd {\r\n  display: block;\r\n  margin-bottom: 8rpx;\r\n  font-size: 24rpx;\r\n  line-height: 1.6;\r\n  color: var(--blue);\r\n}\r\n\r\n.crDd:last-child {\r\n  margin-bottom: 0;\r\n}\r\n\r\n \r\n.crLine {\r\n  margin-top: 14rpx;\r\n  padding: 14rpx 16rpx;\r\n  font-size: 24rpx;\r\n  line-height: 1.6;\r\n  color: var(--paper);\r\n  background: rgba(130,166,180,0.09);\r\n  border-left: 5rpx solid var(--blue);\r\n}\r\n\r\n \r\n.crHit {\r\n  margin-top: 14rpx;\r\n  font-size: 24rpx;\r\n  line-height: 1.6;\r\n  color: var(--blue);\r\n}\r\n\r\n.crHitK {\r\n  color: var(--blue);\r\n  letter-spacing: 2rpx;\r\n}\r\n\r\n \r\n.crRule {\r\n  margin-top: 8rpx;\r\n  padding: 8rpx 12rpx;\r\n  font-size: 24rpx;\r\n  line-height: 1.6;\r\n  color: var(--paper);\r\n  background: rgba(166,56,43,0.28);\r\n  border-left: 4rpx solid var(--red);\r\n}\r\n\r\n.crNote {\r\n  margin: 18rpx 0 8rpx;\r\n  padding: 20rpx;\r\n  font-size: 24rpx;\r\n  line-height: 1.6;\r\n  color: var(--paper);\r\n  background: rgba(23,19,15,0.72);\r\n  border-left: 6rpx solid var(--blue);\r\n}\r\n\r\n \r\n.ngNote {\r\n  margin: 8rpx 0;\r\n  padding: 12rpx 20rpx;\r\n  font-size: 24rpx;\r\n  line-height: 1.6;\r\n  color: var(--gold2);\r\n  background: rgba(23,19,15,0.72);\r\n  border-left: 6rpx solid var(--gold2);\r\n}\r\n\r\n \r\n.crKeep {\r\n  margin-top: 8rpx;\r\n  color: var(--paper);\r\n}\r\n\r\n.crPick {\r\n  margin: 20rpx 0 10rpx;\r\n  font-size: 24rpx;\r\n  line-height: 1.6;\r\n  color: var(--blue);\r\n  text-align: center;\r\n}\r\n\r\n.crActs {\r\n  display: flex;\r\n  flex-direction: column;\r\n}\r\n\r\n.crB {\r\n  display: flex;\r\n  align-items: baseline;\r\n  justify-content: space-between;\r\n  margin-top: 12rpx;\r\n  padding: 0 24rpx;\r\n  border: 2rpx solid rgba(130,166,180,0.5);\r\n  background: rgba(23,19,15,0.86);\r\n  color: var(--paper);\r\n}\r\n\r\n.crBn { font-size: 28rpx; }\r\n.crBr { font-size: 24rpx; color: var(--blue); }\r\n\r\n.crSkip {\r\n  margin-top: 16rpx;\r\n  background: transparent;\r\n  border: 2rpx dashed rgba(130,166,180,0.45);\r\n  color: var(--blue);\r\n  font-size: 24rpx;\r\n}\r\n\r\n \r\n.crPaid {\r\n  margin: 12rpx 30rpx 0;\r\n  padding: 14rpx 18rpx;\r\n  font-size: 24rpx;\r\n  line-height: 1.6;\r\n  color: var(--paper);\r\n  background: rgba(58,63,68,0.42);\r\n  border-left: 5rpx solid var(--gold);\r\n}\r\n\r\n.crPaidTx { display: block; }\r\n.crPaidNo {\r\n  display: block;\r\n  margin-top: 6rpx;\r\n  color: var(--paper);\r\n}\r\n\r\n \r\n.debtAfter {\r\n  margin: 16rpx 30rpx 0;\r\n  padding: 16rpx 20rpx 18rpx;\r\n  background: rgba(35,39,43,0.55);\r\n  border: 2rpx solid rgba(216,174,85,0.45);\r\n  border-radius: 8rpx;\r\n  text-align: center;\r\n}\r\n.daK {\r\n  font-size: 24rpx; color: var(--gold);\r\n  letter-spacing: 1rpx; margin-bottom: 2rpx;\r\n}\r\n.daN {\r\n  font-size: 64rpx; font-weight: 700; line-height: 1.35;\r\n  color: var(--gold2); letter-spacing: .02em;\r\n}\r\n.daN.ok { color: var(--green2); }\r\n.daU { font-size: 24rpx; font-weight: 400; margin-left: 8rpx; color: var(--paper); }\r\n.daM {\r\n  font-size: 24rpx; color: var(--paper3); margin-top: 6rpx;\r\n}\r\n.daM.up { color: var(--green2); }\r\n\r\n \r\n.scMask {\r\n  position: fixed; left: 0; top: 0; right: 0; bottom: 0;\r\n  background: rgba(23,19,15,0.86); z-index: 60;\r\n}\r\n.scWrap {\r\n  position: fixed; left: 0; top: 0; right: 0; bottom: 0;\r\n  z-index: 61; display: flex; flex-direction: column;\r\n  align-items: center; justify-content: center;\r\n  padding: 30rpx;\r\n}\r\n.scCard {\r\n  width: 560rpx; max-width: 92vw;\r\n  background: var(--paper); color: var(--ink);\r\n  border: 6rpx solid var(--gold2); border-radius: 8rpx;\r\n  padding: 36rpx 40rpx 30rpx;\r\n  box-shadow: none;\r\n}\r\n.scBrand {\r\n  font-size: 24rpx; letter-spacing: 1rpx; color: var(--ink3); text-align: center;\r\n}\r\n.scNight {\r\n  font-size: 40rpx; font-weight: 700; text-align: center; margin: 8rpx 0 4rpx;\r\n}\r\n.scRank {\r\n  font-size: 28rpx; text-align: center; color: var(--ink3); margin-bottom: 18rpx;\r\n}\r\n.scStar { color: var(--paper3); }\r\n.scStar.on { color: var(--gold); }\r\n.scRow {\r\n  display: flex; justify-content: space-between; align-items: baseline;\r\n  font-size: 28rpx; padding: 6rpx 0;\r\n}\r\n.scK { color: var(--ink3); }\r\n.scV { font-weight: 600; }\r\n.scV.up { color: var(--ink); }\r\n.scV.dn { color: var(--red); }\r\n.scV.gold { color: var(--red); }\r\n.scVerdict {\r\n  text-align: center; font-size: 24rpx; margin: 4rpx 0 10rpx;\r\n  color: var(--red);\r\n}\r\n.scVerdict.ok { color: var(--ink); }\r\n.scLine { height: 2rpx; background: rgba(90,96,101,0.35); margin: 8rpx 0; }\r\n.scRow.scBig .scV { font-size: 32rpx; color: var(--ink); }\r\n.scMoved {\r\n  font-size: 24rpx; color: var(--ink3); text-align: center; margin-top: 12rpx;\r\n}\r\n.scFoot {\r\n  font-size: 24rpx; color: var(--ink3); text-align: center;\r\n  margin-top: 22rpx; padding-top: 14rpx;\r\n  border-top: 1rpx dashed rgba(90,96,101,0.5);\r\n}\r\n.scTip {\r\n  color: var(--muted2); font-size: 24rpx; margin-top: 24rpx; text-align: center;\r\n}\r\n\r\n \r\n.endList { margin: 26rpx 0 10rpx; }\r\n.endLine {\r\n  font-size: 32rpx; line-height: 1.6; color: var(--paper);\r\n  letter-spacing: 1rpx; margin-bottom: 6rpx;\r\n}\r\n.endLine + .endLine { color: var(--paper2); }\r\n\r\n \r\n.gainLoss {\r\n  display: flex; align-items: stretch; justify-content: center;\r\n  margin: 20rpx 30rpx 6rpx; gap: 8rpx;\r\n}\r\n.glItem {\r\n  flex: 1; min-width: 0; text-align: center;\r\n  padding: 16rpx 12rpx; border-radius: 8rpx;\r\n  background: rgba(35,39,43,0.5);\r\n}\r\n.glItem.kept { border: 2rpx solid rgba(216,174,85,0.5); }\r\n.glItem.lost { border: 2rpx solid rgba(194,85,67,0.45); }\r\n.glK {\r\n  display: block; font-size: 24rpx; letter-spacing: 1rpx;\r\n  margin-bottom: 8rpx; color: var(--gold);\r\n}\r\n.glItem.lost .glK { color: var(--red2); }\r\n.glV { display: block; font-size: 28rpx; line-height: 1.6; color: var(--paper); }\r\n.glVs {\r\n  align-self: center; font-size: 32rpx; color: var(--muted);\r\n  padding: 0 2rpx;\r\n}\r\n\r\n \r\n.mDay.cold {\r\n  color: var(--paper);\r\n}\r\n\r\n.mRent.cold {\r\n  color: var(--blue);\r\n}\r\n\r\n.mLine.cold {\r\n  color: var(--blue);\r\n}\r\n\r\n \r\n.ovl.endPad {\r\n  padding: calc(env(safe-area-inset-top) + 56rpx) 30rpx calc(env(safe-area-inset-bottom) + 40rpx);\r\n  box-sizing: border-box;\r\n}\r\n \r\n.endChoices { display: flex; flex-direction: column; gap: 18rpx; margin: 22rpx 0 8rpx; }\r\n.endChoices .btn { width: 100%; }\r\n\r\n \r\n \r\n.hurt {\r\n  margin-top: 8rpx;\r\n  font-size: 24rpx;\r\n  color: var(--red2);\r\n  letter-spacing: 1rpx;\r\n}\r\n\r\n \r\n.pv {\r\n  position: absolute;\r\n  right: 12rpx;\r\n  bottom: 46rpx;\r\n  font-size: 24rpx;\r\n  font-weight: 700;\r\n  color: var(--gold2);\r\n}\r\n\r\n \r\n.tq {\r\n  margin: 34rpx 0 20rpx;\r\n  font-size: 32rpx;\r\n  color: var(--paper);\r\n  font-weight: 700;\r\n  letter-spacing: 1rpx;\r\n  text-align: center;\r\n}\r\n.topts { display: flex; flex-direction: column; gap: 14rpx; }\r\n.topt {\r\n  display: flex;\r\n  align-items: flex-start;\r\n  padding: 20rpx 18rpx;\r\n  background: var(--ink2);\r\n  border: 2rpx solid var(--ink3);\r\n  border-radius: 8rpx;\r\n}\r\n.topt:active { background: var(--ink2); }\r\n.tnum {\r\n  flex: none;\r\n  width: 40rpx;\r\n  height: 40rpx;\r\n  line-height: 1.35;\r\n  text-align: center;\r\n  border-radius: 50%;\r\n  border: 2rpx solid var(--muted);\r\n  color: var(--muted2);\r\n  font-size: 24rpx;\r\n  margin-right: 14rpx;\r\n}\r\n.ttx { flex: 1; font-size: 28rpx; color: var(--paper); line-height: 1.6; }\r\n.topt.right { border-color: var(--gold2); background: var(--ink2); }\r\n.topt.wrong { border-color: var(--red); background: var(--ink2); }\r\n.tnote { margin-top: 26rpx; font-size: 24rpx; color: var(--muted); line-height: 1.6; text-align: center; }\r\n.recRow.teachRow .recV { color: var(--paper); font-size: 24rpx; }\r\n\r\n \r\n.achNew {\r\n  margin: 14rpx 0 4rpx;\r\n  padding: 12rpx 16rpx;\r\n  font-size: 24rpx;\r\n  color: var(--muted);\r\n  border: 2rpx solid var(--ink3);\r\n  background: var(--ink);\r\n  border-radius: 0;\r\n}\r\n.an { color: var(--gold2); margin-left: 10rpx; }\r\n\r\n \r\n.chCard {\r\n  position: absolute;\r\n  left: 0;\r\n  top: 0;\r\n  width: 100%;\r\n  height: 62%;\r\n  pointer-events: none;\r\n}\r\n.chImg { width: 100%; height: 100%; display: block; }\r\n.chGrad {\r\n  position: absolute;\r\n  left: 0;\r\n  bottom: 0;\r\n  width: 100%;\r\n  height: 60%;\r\n  background: linear-gradient(180deg, rgba(23,19,15,0) 0%, rgba(23,19,15,0.62) 70%, rgba(23,19,15,0.9) 100%);\r\n}\r\n.chCap {\r\n  position: absolute;\r\n  left: 40rpx;\r\n  bottom: 26rpx;\r\n}\r\n.chNo {\r\n  font-size: 24rpx;\r\n  letter-spacing: 1rpx;\r\n  color: var(--gold2);\r\n}\r\n.chNm {\r\n  margin-top: 8rpx;\r\n  font-size: 64rpx;\r\n  letter-spacing: .12em;\r\n  color: var(--paper);\r\n}\r\n\r\n \r\n.propCard {\r\n  position: absolute;\r\n  left: 50%;\r\n  bottom: calc(env(safe-area-inset-bottom) + 380rpx);\r\n  width: 260rpx;\r\n  height: 260rpx;\r\n  margin-left: -130rpx;\r\n  pointer-events: none;\r\n  animation: propIn .34s ease-out both;\r\n}\r\n.propImg { width: 100%; height: 100%; display: block; }\r\n@keyframes propIn {\r\n  from { opacity: 0; transform: translateY(14rpx) scale(.96); }\r\n  to   { opacity: 1; transform: translateY(0) scale(1); }\r\n}\r\n\r\n \r\n.endKey {\r\n  width: 100%;\r\n  height: 300rpx;\r\n  display: block;\r\n  margin: 18rpx 0 20rpx;\r\n  border: 4rpx solid var(--ink3);\r\n  box-shadow: none;\r\n}\r\n\r\n \r\n.transFx{position:fixed;top:0;left:0;right:0;bottom:0;z-index:9999;background:#000;display:flex;align-items:center;justify-content:center}\r\n \r\n.transFx image,.transFx img{width:100%;height:100%;image-rendering:pixelated}\r\n\r\n \r\n.pg.skin-1,.pg.skin-7 { --skin: var(--red2); }\r\n.pg.skin-2,.pg.skin-3,.pg.skin-8 { --skin: var(--gold); }\r\n.pg.skin-4,.pg.skin-6 { --skin: var(--red); }\r\n.pg.skin-5 { --skin: var(--green); }\r\n.pg { --skin: var(--gold); }\r\n \r\n.goalV .fgTag {\r\n  display:inline-block;\r\n  color:var(--skin);\r\n  font-weight:700;\r\n  letter-spacing:1rpx;\r\n  margin-right:14rpx;\r\n  padding:0 8rpx;\r\n  border-left:4rpx solid var(--skin);\r\n}\r\n\r\n \r\n\r\n \r\n.avH {\r\n  background-color: transparent;\r\n  background-image: url('/img/ui-ico-drawer.png');\r\n  background-size: contain;\r\n  background-position: center;\r\n  background-repeat: no-repeat;\r\n  border: 0;\r\n  width: 56rpx;\r\n  height: 56rpx;\r\n}\r\n\r\n \r\n.barBg {\r\n  background-color: transparent;\r\n  background-image: url('/img/ui-bar-hp.png');\r\n  background-size: 100% 100%;\r\n  background-repeat: no-repeat;\r\n  border: 0;\r\n  border-radius: 0;\r\n}\r\n.barBg.foe {\r\n  background-image: url('/img/ui-bar-en.png');\r\n}\r\n \r\n.barFill {\r\n  margin: 1rpx 2rpx;\r\n  height: calc(100% - 2rpx);\r\n  border-radius: 0;\r\n}\r\n\r\n \r\n.dlgBox {\r\n  background-color: transparent;\r\n  border: 26rpx solid transparent;\r\n  padding: 8rpx 12rpx 10rpx;\r\n}\r\n \r\n.dlgBox .dlgTx,\r\n.dlgBox .owedOpen {\r\n  color: var(--ink);\r\n}\r\n.dlgBox .dlgNm {\r\n  color: var(--ink);\r\n}\r\n.dlgBox .dlgNext {\r\n  color: var(--line);\r\n}\r\n.dlgBox .dlgAv {\r\n  border-color: var(--gold);\r\n}\r\n.dlgBox .vsw {\r\n  color: var(--line);\r\n}\r\n.dlgBox .cur {\r\n  color: var(--red);\r\n}\r\n\r\n \r\n.endBtn {\r\n  background-color: transparent;\r\n  background-image: url('/img/ui-btn-gold.png');\r\n  background-size: 100% 100%;\r\n  background-repeat: no-repeat;\r\n  border: 0;\r\n  color: var(--gold2);\r\n}\r\n.endBtn.hot {\r\n  background-image: url('/img/ui-btn-plain.png');\r\n  color: var(--ink);\r\n}\r\n.endBtn.ask {\r\n  background-image: url('/img/ui-btn-danger.png');\r\n  color: var(--paper);\r\n}\r\n\r\n \r\n.betCard {\r\n  background-color: transparent;\r\n  border: 14rpx solid transparent;\r\n  padding: 8rpx 12rpx 10rpx;\r\n  color: var(--ink);\r\n}\r\n.betCard .betWho {\r\n  color: var(--line);\r\n}\r\n.betCard .betPre,\r\n.betCard .betQ {\r\n  color: var(--ink);\r\n}\r\n\r\n.betOpt {\r\n  background-color: transparent;\r\n  border: 10rpx solid transparent;\r\n  padding: 10rpx 10rpx;\r\n}\r\n.betOpt .betV {\r\n  color: var(--ink);\r\n}\r\n.betOpt .betDot {\r\n  border-color: var(--gold);\r\n}\r\n.betOpt.on {\r\n  background-color: transparent;\r\n}\r\n.betOpt.on .betV {\r\n  color: var(--gold2);\r\n}\r\n.betOpt.on .betDot {\r\n  border-color: var(--gold2);\r\n  background: var(--gold2);\r\n}\r\n\r\n \r\n.topt {\r\n  background-color: transparent;\r\n  border: 10rpx solid transparent;\r\n  border-radius: 0;\r\n  padding: 10rpx 8rpx;\r\n}\r\n.topt:active {\r\n  background-color: transparent;\r\n}\r\n.topt .ttx {\r\n  color: var(--ink);\r\n}\r\n.topt .tnum {\r\n  color: var(--ink);\r\n  border-color: var(--ink);\r\n}\r\n.topt.right {\r\n}\r\n.topt.right .ttx {\r\n  color: var(--gold2);\r\n}\r\n.topt.right .tnum {\r\n  color: var(--gold2);\r\n  border-color: var(--gold2);\r\n}\r\n.topt.wrong {\r\n}\r\n.topt.wrong .ttx {\r\n  color: var(--paper);\r\n}\r\n.topt.wrong .tnum {\r\n  color: var(--paper);\r\n  border-color: var(--paper);\r\n}\r\n\r\n \r\n\r\n \r\n.gainBox {\r\n  background-color: transparent;\r\n  border: 12rpx solid transparent;\r\n  padding: 4rpx 10rpx;\r\n  color: var(--ink);\r\n}\r\n.gainBox .gnK {\r\n  color: var(--line);\r\n}\r\n.gainBox .gnV {\r\n  color: var(--ink);\r\n}\r\n.gainBox .gnV.up {\r\n  color: var(--green);\r\n}\r\n.gainBox .gnV.dn {\r\n  color: var(--red);\r\n}\r\n.gainBox .gtK {\r\n  color: var(--line);\r\n}\r\n.gainBox .gtV {\r\n  color: var(--ink);\r\n}\r\n\r\n \r\n.purseBar {\r\n  background-color: transparent;\r\n  border: 10rpx solid transparent;\r\n  color: var(--ink);\r\n}\r\n.purseBar .pk {\r\n  color: var(--line);\r\n}\r\n.purseBar .pv {\r\n  color: var(--gold);\r\n}\r\n\r\n \r\n.monBox {\r\n  background-color: transparent;\r\n  border: 14rpx solid transparent;\r\n  color: var(--ink);\r\n}\r\n.monBox .mDay,\r\n.monBox .mV {\r\n  color: var(--ink);\r\n}\r\n.monBox .mRent,\r\n.monBox .mK,\r\n.monBox .mAhead {\r\n  color: var(--line);\r\n}\r\n.monBox .mV.dn,\r\n.monBox .mLine {\r\n  color: var(--red);\r\n}\r\n.monBox .mLine.ok {\r\n  color: var(--green);\r\n}\r\n\r\n \r\n.outc {\r\n  background: transparent;\r\n  border: 14rpx solid transparent;\r\n  color: var(--ink);\r\n}\r\n.goalBox {\r\n  background-color: transparent;\r\n  border: 12rpx solid transparent;\r\n  color: var(--ink);\r\n  box-shadow: 0 4rpx 0 var(--ink);\r\n}\r\n.ledger {\r\n  background-color: transparent;\r\n  border: 14rpx solid transparent;\r\n  color: var(--ink);\r\n}\r\n\r\n \r\n.outc .outcK {\r\n  color: var(--ink);\r\n}\r\n.outc.ok .outcK {\r\n  color: var(--green);\r\n}\r\n.outc.bad .outcK {\r\n  color: var(--red);\r\n}\r\n.outc .outcT {\r\n  color: var(--ink);\r\n}\r\n.outc .outcD {\r\n  color: var(--line);\r\n}\r\n\r\n.goalBox .gbK {\r\n  color: var(--line);\r\n}\r\n.goalBox .gbT {\r\n  color: var(--ink);\r\n}\r\n.goalBox .gbGap {\r\n  color: var(--red);\r\n}\r\n.goalBox .gbTag {\r\n  color: var(--green);\r\n}\r\n.goalBox .gbN,\r\n.goalBox .gbD {\r\n  color: var(--line);\r\n}\r\n\r\n.ledger .ln {\r\n  color: var(--ink);\r\n}\r\n.ledger .ln .v {\r\n  color: var(--ink);\r\n}\r\n.ledger .ln .v.up {\r\n  color: var(--green);\r\n}\r\n.ledger .ln .v.dn {\r\n  color: var(--red);\r\n}\r\n\r\n \r\n.rank {\r\n  background: transparent url('/img/ui-rank-a.png') center / 100% 100% no-repeat;\r\n  border: 0;\r\n  color: var(--ink);\r\n}\r\n\r\n \r\n.outc.bad,\r\n.goalBox.ok,\r\n.goalBox.no,\r\n.goalBox.skip {\r\n  background: transparent;\r\n}\r\n.goalBox .gbK,\r\n.goalBox.ok .gbK,\r\n.goalBox.no .gbK,\r\n.goalBox.skip .gbK {\r\n  color: var(--line);\r\n}\r\n.goalBox .gbT,\r\n.goalBox.ok .gbT,\r\n.goalBox.no .gbT {\r\n  color: var(--ink);\r\n}\r\n.goalBox .gbGap,\r\n.goalBox.ok .gbGap,\r\n.goalBox.no .gbGap {\r\n  color: var(--red);\r\n}\r\n.goalBox .gbTag {\r\n  color: var(--green);\r\n  opacity: 1;\r\n}\r\n \r\n.goalBox.ok {\r\n  box-shadow: 0 4rpx 0 var(--ink);\r\n}\r\n.goalBox.no {\r\n  box-shadow: 0 4rpx 0 var(--ink);\r\n}\r\n.goalBox.skip {\r\n  box-shadow: 0 4rpx 0 var(--ink);\r\n}\r\n\r\n \r\n.recBox {\r\n  background-color: transparent;\r\n  border: 14rpx solid transparent;\r\n  color: var(--ink);\r\n}\r\n.recBox .recK {\r\n  color: var(--line);\r\n}\r\n.recBox .recV {\r\n  color: var(--ink);\r\n}\r\n.recBox .recV.ok {\r\n  color: var(--green);\r\n}\r\n.recBox .recV.bad {\r\n  color: var(--red);\r\n}\r\n.recBox .recV.truth {\r\n  color: var(--gold);\r\n}\r\n\r\n \r\n.recWhy {\r\n  background-color: transparent;\r\n  border: 12rpx solid transparent;\r\n  color: var(--ink);\r\n}\r\n\r\n \r\n.btn.cf {\r\n  background-color: transparent;\r\n  border: 12rpx solid transparent;\r\n  color: var(--ink);\r\n}\r\n\r\n \r\n.recBox .recRow.teachRow .recV {\r\n  color: var(--ink);\r\n}\r\n\r\n \r\n.recBox .recRow.teachInline {\r\n  display: block;\r\n  padding-top: 8rpx;\r\n  padding-bottom: 8rpx;\r\n}\r\n.recBox .recRow.teachInline .recK {\r\n  display: inline-block;\r\n  margin-right: 12rpx;\r\n}\r\n.recBox .recRow.teachInline .recV {\r\n  display: inline;\r\n  color: var(--ink);\r\n  font-size: 24rpx;\r\n}\r\n.recBox .recRow.teachInline .tiTruth {\r\n  display: block;\r\n  margin-top: 6rpx;\r\n  color: var(--ink);\r\n  font-weight: 700;\r\n  font-size: 24rpx;\r\n}\r\n\r\n \r\n.hud .debtRow .debtSeal {\r\n  background: var(--red);\r\n  color: var(--paper);\r\n}\r\n.recBox .recV.truth {\r\n  color: var(--ink);\r\n  font-weight: 700;\r\n}\r\n.purseBar .pv {\r\n  color: var(--ink);\r\n  font-weight: 700;\r\n}\r\n\r\n \r\n.gCard {\r\n  background-color: transparent;\r\n  border: 14rpx solid transparent;\r\n  padding: 8rpx 12rpx 10rpx;\r\n  color: var(--ink);\r\n}\r\n.gCard .gStep {\r\n  background: var(--ink);\r\n  color: var(--paper);\r\n}\r\n.gCard .gTitle {\r\n  color: var(--ink);\r\n}\r\n.gCard .gLiN {\r\n  color: var(--ink);\r\n}\r\n.gCard .gLiT {\r\n  color: var(--ink);\r\n}\r\n \r\n.gCard .gNext {\r\n  background-color: transparent;\r\n  border: 10rpx solid transparent;\r\n  color: var(--gold2);\r\n}\r\n.gCard .gSkip {\r\n  background-color: transparent;\r\n  border: 2rpx solid var(--line);\r\n  color: var(--line);\r\n}\r\n\r\n \r\n.debtAfter {\r\n  background-color: transparent;\r\n  border: 12rpx solid transparent;\r\n  border-radius: 0;\r\n  color: var(--ink);\r\n}\r\n.debtAfter .daK {\r\n  color: var(--line);\r\n}\r\n.debtAfter .daN {\r\n  color: var(--ink);\r\n}\r\n.debtAfter .daN.ok {\r\n  color: var(--green);\r\n}\r\n.debtAfter .daU {\r\n  color: var(--line);\r\n}\r\n.debtAfter .daM {\r\n  color: var(--line);\r\n}\r\n.debtAfter .daM.up {\r\n  color: var(--green);\r\n}\r\n\r\n \r\n.myline {\r\n  background-color: transparent;\r\n  border: 12rpx solid transparent;\r\n  color: var(--ink);\r\n}\r\n.achNew {\r\n  background-color: transparent;\r\n  border: 10rpx solid transparent;\r\n  color: var(--line);\r\n}\r\n\r\n \r\n@keyframes outcSlashFix {\r\n  0%   { opacity: 0;    transform: translate(-4%, -4%); }\r\n  6%   { opacity: .45; }\r\n  30%  { opacity: .45; }\r\n  100% { opacity: 0;    transform: translate(3%, 3%); }\r\n}\r\n.outc .outcSlash {\r\n  z-index: 1;\r\n  animation-name: outcSlashFix;\r\n}\r\n.outc .outcK,\r\n.outc .outcT,\r\n.outc .outcD {\r\n  position: relative;\r\n  z-index: 2;\r\n}\r\n\r\n \r\n\r\n \r\n.dlgBox,\r\n.betCard,\r\n.gCard,\r\n.gainBox,\r\n.monBox,\r\n.outc,\r\n.ledger,\r\n.recBox,\r\n.debtAfter,\r\n.purseBar,\r\n.goalBox,\r\n.recWhy,\r\n.myline,\r\n.achNew {\r\n  border-style: solid;\r\n  border-color: var(--paper2);\r\n  background-color: var(--paper2);\r\n  background-image: none;\r\n  border-radius: 0;\r\n  color: var(--ink);\r\n   \r\n  box-shadow: 0 4rpx 0 var(--ink);\r\n}\r\n \r\n.purseBar {\r\n  border-color: var(--gold);\r\n}\r\n \r\n.outc.bad,\r\n.goalBox.ok,\r\n.goalBox.no,\r\n.goalBox.skip {\r\n  background-color: var(--paper2);\r\n  background-image: none;\r\n}\r\n.goalBox {\r\n  box-shadow: 0 4rpx 0 var(--ink);\r\n}\r\n.goalBox.ok {\r\n  box-shadow: 0 4rpx 0 var(--ink);\r\n}\r\n.goalBox.no {\r\n  box-shadow: 0 4rpx 0 var(--ink);\r\n}\r\n.goalBox.skip {\r\n  box-shadow: 0 4rpx 0 var(--ink);\r\n}\r\n\r\n \r\n.betOpt,\r\n.topt {\r\n  border: 2rpx solid var(--ink);\r\n  border-radius: 0;\r\n  background-color: var(--paper);\r\n  background-image: none;\r\n  box-shadow: 0 4rpx 0 var(--ink);\r\n  color: var(--ink);\r\n}\r\n.btn.cf {\r\n  border: 2rpx solid var(--ink);\r\n  border-radius: 0;\r\n  background-color: var(--gold2);\r\n  background-image: none;\r\n  box-shadow: 0 4rpx 0 var(--ink);\r\n  color: var(--ink);\r\n}\r\n.endBtn {\r\n  border: 2rpx solid var(--ink);\r\n  border-radius: 0;\r\n  background-color: var(--ink3);\r\n  background-image: none;\r\n  box-shadow: 0 4rpx 0 var(--ink);\r\n  color: var(--paper2);\r\n}\r\n.betOpt .betV,\r\n.topt .ttx,\r\n.topt .tnum {\r\n  color: var(--ink);\r\n}\r\n.topt .tnum {\r\n  border-color: var(--ink);\r\n}\r\n \r\n.betOpt .betDot {\r\n  border-color: var(--ink);\r\n}\r\n \r\n.topt:active {\r\n  background-color: var(--paper3);\r\n}\r\n\r\n.betOpt.on,\r\n.topt.right,\r\n.endBtn.hot,\r\n.gCard .gNext {\r\n  border: 2rpx solid var(--ink);\r\n  background-color: var(--gold2);\r\n  background-image: none;\r\n  box-shadow: 0 4rpx 0 var(--ink);\r\n  color: var(--ink);\r\n}\r\n.topt.right:active {\r\n  background-color: var(--gold2);\r\n}\r\n.betOpt.on .betV,\r\n.topt.right .ttx,\r\n.topt.right .tnum,\r\n.gCard .gNext {\r\n  color: var(--ink);\r\n}\r\n.betOpt.on .betDot {\r\n  border-color: var(--ink);\r\n  background: var(--ink);\r\n}\r\n.topt.right .tnum {\r\n  border-color: var(--ink);\r\n}\r\n\r\n.topt.wrong,\r\n.endBtn.ask {\r\n  border: 2rpx solid var(--ink);\r\n  background-color: var(--red);\r\n  background-image: none;\r\n  box-shadow: 0 4rpx 0 var(--ink);\r\n  color: var(--paper);\r\n}\r\n.topt.wrong:active {\r\n  background-color: var(--red);\r\n}\r\n.topt.wrong .ttx,\r\n.topt.wrong .tnum {\r\n  color: var(--paper);\r\n  border-color: var(--paper);\r\n}\r\n\r\n \r\n.barBg {\r\n  background-color: var(--ink);\r\n  background-image: linear-gradient(180deg, rgba(0,0,0,.50) 0%, rgba(0,0,0,0) 60%, rgba(255,255,255,.05) 100%);\r\n  background-size: 100% 100%;\r\n  background-repeat: no-repeat;\r\n  border: 2rpx solid var(--ink);\r\n  border-radius: 0;\r\n  box-shadow: 0 4rpx 0 var(--ink);\r\n}\r\n.barBg.foe {\r\n  background-image: linear-gradient(180deg, rgba(0,0,0,.50) 0%, rgba(0,0,0,0) 60%, rgba(255,255,255,.05) 100%);\r\n}\r\n\r\n \r\n\r\n \r\n.dlgBox {\r\n  border: 26rpx solid transparent;\r\n  border-image: url('/img/ui-frame-dlg-360.png') 32 / 26rpx stretch;\r\n  background-color: #E0CBA4;\r\n  background-image: none;\r\n  box-shadow: 0 4rpx 0 var(--ink);\r\n  color: var(--ink);\r\n}\r\n \r\n.ledger,\r\n.kcard,\r\n.outc,\r\n.debtAfter,\r\n.betCard,\r\n.gCard,\r\n.recBox,\r\n.recWhy,\r\n.monBox,\r\n.myline,\r\n.achNew {\r\n  border: 16rpx solid transparent;\r\n  border-image: url('/img/ui-frame-panel-128.png') 16 / 16rpx stretch;\r\n  background-color: #E0CBA4;\r\n  background-image: none;\r\n  color: var(--ink);\r\n  box-shadow: 0 4rpx 0 var(--ink);\r\n}\r\n \r\n.goalBox {\r\n  border: 16rpx solid transparent;\r\n  border-image: url('/img/ui-frame-panel-128.png') 16 / 16rpx stretch;\r\n  background-color: #E0CBA4;\r\n  background-image: none;\r\n  color: var(--ink);\r\n  box-shadow: 0 4rpx 0 var(--ink);\r\n}\r\n.goalBox.ok { box-shadow: 0 4rpx 0 var(--ink); }\r\n.goalBox.no { box-shadow: 0 4rpx 0 var(--ink); }\r\n.goalBox.skip { box-shadow: 0 4rpx 0 var(--ink); }\r\n\r\n \r\n.purseBar {\r\n  border-image: none;\r\n}\r\n\r\n \r\n.deckPeek {\r\n  flex: none;\r\n  width: 58rpx;\r\n  height: 92rpx;\r\n  margin-left: 12rpx;\r\n  background: url('/img/ui-cardback.png') center / cover no-repeat;\r\n  border: 2rpx solid var(--ink);\r\n  box-shadow: 0 4rpx 0 var(--ink);\r\n  pointer-events: none;\r\n}\r\n\r\n \r\n.dlgBox,\r\n.betCard,\r\n.gCard,\r\n.outc,\r\n.ledger,\r\n.debtAfter,\r\n.goalBox,\r\n.recBox,\r\n.recWhy,\r\n.monBox,\r\n.myline,\r\n.achNew,\r\n.kcard {\r\n  background-image: url('/img/ui-paper-512.png') !important;\r\n  background-size: 128rpx 128rpx;\r\n  background-repeat: repeat;\r\n}\r\n\r\n \r\n.rs-spine { display: none; }\r\n\r\n \r\n.outcTier {\r\n  display: flex;\r\n  flex-direction: column;\r\n  gap: 4rpx;\r\n  margin-top: 8rpx;\r\n  padding: 8rpx 12rpx;\r\n  border-left: 4rpx solid var(--gold2);\r\n  background: var(--ink2);\r\n}\r\n.otPass {\r\n  font-size: 24rpx;\r\n  font-weight: 700;\r\n  color: var(--green2);\r\n  letter-spacing: 1rpx;\r\n}\r\n.otGoal {\r\n  font-size: 24rpx;\r\n  color: var(--paper2);\r\n  letter-spacing: 1rpx;\r\n}\r\n\r\n \r\n.dlgTools {\r\n  display: flex;\r\n  align-items: center;\r\n  flex-shrink: 0;\r\n}\r\n.dlgTools .vsw {\r\n  margin-left: 10rpx;\r\n  white-space: nowrap;\r\n}\r\n.dlgTools .vsw.spd {\r\n  border-color: var(--gold2);\r\n  color: var(--gold2);\r\n}\r\n.dlgTools .vsw.log {\r\n  border-color: var(--ink3);\r\n  color: var(--paper2);\r\n}\r\n\r\n \r\n.logMask {\r\n  position: absolute;\r\n  left: 0; right: 0; top: 0; bottom: 0;\r\n  z-index: 60;\r\n  display: flex;\r\n  align-items: center;\r\n  justify-content: center;\r\n  background: rgba(12,10,8,.72);\r\n}\r\n.logPanel {\r\n  width: 620rpx;\r\n  max-height: 72%;\r\n  display: flex;\r\n  flex-direction: column;\r\n  background: var(--ink2);\r\n  border: 3rpx solid var(--gold2);\r\n  padding: 20rpx 24rpx 18rpx;\r\n}\r\n.logHead {\r\n  display: flex;\r\n  align-items: center;\r\n  justify-content: space-between;\r\n  padding-bottom: 12rpx;\r\n  border-bottom: 2rpx solid var(--ink3);\r\n  margin-bottom: 12rpx;\r\n}\r\n.logTi {\r\n  font-size: 28rpx;\r\n  color: var(--gold2);\r\n  letter-spacing: 1rpx;\r\n}\r\n.logClose {\r\n  font-size: 24rpx;\r\n  color: var(--muted);\r\n  padding: 4rpx 10rpx;\r\n  border: 2rpx solid var(--ink3);\r\n}\r\n.logScroll {\r\n  flex: 1;\r\n  min-height: 120rpx;\r\n}\r\n.logLine {\r\n  padding: 10rpx 0 14rpx;\r\n  border-bottom: 1rpx solid var(--ink3);\r\n}\r\n.logWho {\r\n  font-size: 24rpx;\r\n  color: var(--gold2);\r\n  margin-bottom: 4rpx;\r\n}\r\n.logTx {\r\n  font-size: 28rpx;\r\n  line-height: 1.6;\r\n  color: var(--paper);\r\n}\r\n.logEmpty {\r\n  font-size: 24rpx;\r\n  color: var(--muted);\r\n  padding: 30rpx 0;\r\n  text-align: center;\r\n}\r\n\r\n \r\n.endlessBar {\r\n  display: flex;\r\n  align-items: center;\r\n  justify-content: space-between;\r\n  margin: 0 0 20rpx;\r\n  padding: 16rpx 24rpx;\r\n  border: 2rpx solid var(--gold2);\r\n  background: rgba(216, 174, 85, .08);\r\n}\r\n.ebK {\r\n  font-size: 24rpx;\r\n  line-height: 1.35;\r\n  letter-spacing: 1rpx;\r\n  color: var(--gold2);\r\n}\r\n.ebT {\r\n  font-size: 28rpx;\r\n  line-height: 1.35;\r\n  letter-spacing: 1rpx;\r\n  color: var(--paper);\r\n}\r\n.ebB {\r\n  font-size: 24rpx;\r\n  line-height: 1.35;\r\n  letter-spacing: 1rpx;\r\n  color: var(--muted2);\r\n}\r\n \r\n.chainTag { margin-top: 6rpx; color: #f2c94c; letter-spacing: 1rpx; }\r\n\r\n \r\n\r\n \r\nbody.landscape #mp-page .ovl:has(.ledger)>.rs-left>.banner {\r\n  height: auto !important;\r\n  max-height: 168px !important;\r\n  object-fit: contain !important;\r\n  background: var(--ink2) !important;\r\n}\r\n\r\n \r\nbody.landscape #mp-page .ovl:has(.ledger) .outcT {\r\n  font-size: 32px !important;\r\n  line-height: 1.25 !important;\r\n  letter-spacing: 0 !important;\r\n  color: var(--ink) !important;\r\n}\r\nbody.landscape #mp-page .ovl:has(.ledger) .outcK {\r\n  font-size: 16px !important;\r\n  letter-spacing: .06em !important;\r\n}\r\n \r\nbody.landscape #mp-page .ovl:has(.ledger) .outc.bad .outcK {\r\n  color: var(--line) !important;\r\n}\r\nbody.landscape #mp-page .ovl:has(.ledger) .outc .outcD {\r\n  color: var(--line) !important;\r\n  font-size: 16px !important;\r\n}\r\n \r\nbody.landscape #mp-page .ovl:has(.ledger) .outcGain {\r\n  font-size: 30px !important;\r\n  padding: 2px 10px !important;\r\n  background: rgba(23,19,15,.10) !important;\r\n  border-left: 3px solid var(--gold) !important;\r\n  color: var(--ink) !important;\r\n}\r\nbody.landscape #mp-page .ovl:has(.ledger) .outcGain.up {\r\n  color: var(--green) !important;\r\n  border-left-color: var(--green) !important;\r\n}\r\n\r\n \r\nbody.landscape #mp-page .ovl:has(.ledger) .goalBox .gbGap {\r\n  color: var(--red) !important;\r\n  font-weight: 700 !important;\r\n}\r\n\r\n \r\nbody.landscape #mp-page .ovl:has(.ledger) .kcard {\r\n  background: #E7D4AC !important;\r\n  background-image: url(/img/ui-paper-512.png) !important;\r\n  background-size: 128px 128px !important;\r\n  background-repeat: repeat !important;\r\n  border: 1px solid rgba(23,19,15,.55) !important;\r\n  border-image: none !important;\r\n  box-shadow: 0 2px 0 rgba(23,19,15,.35) !important;\r\n  color: var(--ink) !important;\r\n}\r\nbody.landscape #mp-page .ovl:has(.ledger) .kcard .kb {\r\n  color: var(--red) !important;\r\n  font-size: 16px !important;\r\n}\r\nbody.landscape #mp-page .ovl:has(.ledger) .kcard .kt2 {\r\n  color: var(--ink) !important;\r\n  font-size: 18px !important;\r\n}\r\nbody.landscape #mp-page .ovl:has(.ledger) .kcard .kl,\r\nbody.landscape #mp-page .ovl:has(.ledger) .kcard .kf {\r\n  color: var(--line) !important;\r\n  font-size: 16px !important;\r\n}\r\nbody.landscape #mp-page .ovl:has(.ledger) .kcard .kf {\r\n  color: var(--red) !important;\r\n  border-top-color: rgba(23,19,15,.28) !important;\r\n}\r\n\r\n \r\nbody.landscape #mp-page .ovl:has(.ledger) .acts .act {\r\n  background: transparent !important;\r\n  border: 1px solid rgba(23,19,15,.35) !important;\r\n  color: var(--line) !important;\r\n}\r\nbody.landscape #mp-page .ovl:has(.ledger) .acts .actShare {\r\n  background: transparent !important;\r\n  border: 1px solid rgba(184,137,47,.65) !important;\r\n}\r\n\r\n \r\nbody.landscape #mp-page .ovl:has(.ledger) .needle .nd {\r\n  width: 18px !important;\r\n  height: 18px !important;\r\n  margin-right: 4px !important;\r\n  background: none !important;\r\n  transform: none !important;\r\n  opacity: 1 !important;\r\n  image-rendering: pixelated;\r\n}\r\nbody.landscape #mp-page .ovl:has(.ledger) .needle .nd.on {\r\n  opacity: 1 !important;\r\n}\r\nbody.landscape #mp-page .ovl:has(.ledger) .needle .ndTx {\r\n  color: var(--line) !important;\r\n  font-size: 13px !important;\r\n}\r\nbody.landscape #mp-page .ovl:has(.ledger) .needle .ndNum {\r\n  color: var(--ink) !important;\r\n  font-variant-numeric: tabular-nums;\r\n  letter-spacing: .02em;\r\n}\r\n\r\n \r\n.lg {\r\n  position: fixed;\r\n  left: 0; top: 0; right: 0; bottom: 0;\r\n  z-index: 60;\r\n  background: rgba(12, 10, 8, .74);\r\n  display: flex;\r\n  align-items: center;\r\n  justify-content: center;\r\n}\r\n.lgBox {\r\n  position: relative;\r\n  width: 460px;\r\n  max-width: 76vw;\r\n  padding: 20px 24px 34px;\r\n  background: #E7D4AC;\r\n  background-image: url(/img/ui-paper-512.png);\r\n  background-size: 128px 128px;\r\n  border: 2px solid #17130F;\r\n  box-shadow: 6px 6px 0 rgba(0, 0, 0, .45);\r\n  color: #17130F;\r\n}\r\n.lgHd {\r\n  font-size: 13px;\r\n  letter-spacing: .3em;\r\n  color: #8C2F24;\r\n  border-bottom: 1px solid rgba(23, 19, 15, .35);\r\n  padding-bottom: 8px;\r\n  margin-bottom: 8px;\r\n}\r\n.lgRow {\r\n  display: flex;\r\n  justify-content: space-between;\r\n  align-items: baseline;\r\n  font-size: 15px;\r\n  line-height: 1.9;\r\n  opacity: .16;\r\n  transition: opacity .16s ease;\r\n}\r\n.lgRow.on { opacity: 1; }\r\n.lgV { font-variant-numeric: tabular-nums; }\r\n.lgNetL {\r\n  margin-top: 10px;\r\n  padding-top: 8px;\r\n  border-top: 1px dashed rgba(23, 19, 15, .45);\r\n  font-size: 20px;\r\n  font-weight: 700;\r\n}\r\n.lgNetL.on .lgV { color: #2F6B3C; }\r\n.lgSkip {\r\n  position: absolute;\r\n  right: 16px;\r\n  bottom: 10px;\r\n  font-size: 12px;\r\n  color: #5B5249;\r\n  text-decoration: underline;\r\n}\r\n\r\n \r\n.betNote {\r\n  margin: 10px 24px 0;\r\n  padding: 8px 12px;\r\n  font-size: 13px;\r\n  line-height: 1.6;\r\n  color: #8C2F24;\r\n  background: rgba(140, 47, 36, .08);\r\n  border-left: 3px solid #8C2F24;\r\n}\r\n\r\n.skipGate {\r\n  margin: 18px 24px 0;\r\n  padding: 18px 16px 20px;\r\n  background: rgba(231, 212, 172, .92);\r\n  border: 2px solid #17130F;\r\n  box-shadow: 5px 5px 0 rgba(0, 0, 0, .35);\r\n  color: #17130F;\r\n}\r\n.skipGate .sgTx {\r\n  font-size: 20px;\r\n  font-weight: 700;\r\n  letter-spacing: .08em;\r\n  margin-bottom: 8px;\r\n}\r\n.skipGate .sgSub {\r\n  font-size: 13px;\r\n  line-height: 1.7;\r\n  color: #5B5249;\r\n  margin-bottom: 16px;\r\n}\r\n.skipGate .btn { width: 100%; margin-top: 10px; }\r\n\r\n.vPick {\r\n  position: fixed;\r\n  left: 0; top: 0; right: 0; bottom: 0;\r\n  z-index: 70;\r\n  display: flex;\r\n  flex-direction: column;\r\n  align-items: center;\r\n  justify-content: center;\r\n  padding: 20px;\r\n  background: rgba(12, 10, 8, .78);\r\n  color: #17130F;\r\n  box-sizing: border-box;\r\n}\r\n.vPick .vHd {\r\n  font-size: 18px;\r\n  font-weight: 700;\r\n  letter-spacing: .12em;\r\n  color: #E7D4AC;\r\n  margin-bottom: 4px;\r\n}\r\n.vPick .vSub {\r\n  font-size: 12px;\r\n  color: rgba(231, 212, 172, .72);\r\n  margin-bottom: 12px;\r\n}\r\n.vPick .vList {\r\n  width: 100%;\r\n  max-width: 520px;\r\n  max-height: 62vh;\r\n  overflow-y: auto;\r\n  -webkit-overflow-scrolling: touch;\r\n}\r\n.vPick .vItem {\r\n  padding: 12px 14px;\r\n  margin-bottom: 8px;\r\n  background: #E7D4AC;\r\n  background-image: url(/img/ui-paper-512.png);\r\n  background-size: 128px 128px;\r\n  border: 2px solid #17130F;\r\n  box-shadow: 4px 4px 0 rgba(0, 0, 0, .4);\r\n}\r\n.vPick .vTop {\r\n  display: flex;\r\n  align-items: baseline;\r\n  justify-content: space-between;\r\n  margin-bottom: 4px;\r\n}\r\n.vPick .vNm {\r\n  font-size: 16px;\r\n  font-weight: 700;\r\n  letter-spacing: .06em;\r\n}\r\n.vPick .vTag {\r\n  font-size: 11px;\r\n  color: #8C2F24;\r\n  border: 1px solid rgba(140, 47, 36, .55);\r\n  padding: 1px 6px;\r\n  letter-spacing: .1em;\r\n}\r\n.vPick .vTx {\r\n  font-size: 13px;\r\n  line-height: 1.65;\r\n  color: #5B5249;\r\n}\r\n.vPick .btn {\r\n  width: 100%;\r\n  max-width: 520px;\r\n  margin-top: 4px;\r\n}\r\n",
  json: {"navigationStyle":"custom","disableScroll":true},
  conf: null
};
__def("pkgGame/pages/duel/duel", function(module, exports, require){
  var __pageConf = null;
  var Page = function(c){ __pageConf = c; };
  var Component = function(c){ __pageConf = c; };
  const R = require('lib/rules');
const STAGE = require('lib/stage');
const V = require('lib/voice');
const K = require('lib/knowledge');
const C = require('lib/coach');
const P = require('lib/purse');
const S2 = require('lib/shoplines');
const M = require('lib/month');
const DAY = require('lib/day');
const MOMO = require('lib/momo');
const ACH = require('lib/achieve');
const TB = require('lib/teachback');
const TUT = require('lib/tutorial');
const CR = require('lib/credit');
const SFX = require('lib/sfx');
const OPT = require('lib/dlgopt');
const VC = require('lib/vouchers');
const app = getApp();

const GUIDE = [
  '它头上那行字，只说它干了什么——不会告诉你该出哪张牌。这就是要你动脑的地方。',
  '点一张手牌就是出牌：找那张「算的是同一笔账」的。算对了它当场散一半，算错了白花气势；不想出就点右下「结束回合」。',
  '想不出来就点「问墨墨」，花 1 点气势换半句提示。气势留着不打（3 点以上）能攒成蓄势，下回合第一张牌 +50%。'
];

function r2(n) { return Math.round(n * 100) / 100; }

const AVATAR = {
  阿吉: '/img/por-aji.png',
  云掌柜: '/img/por-yun.png',
  小满: '/img/por-hero.png',
  墨墨: '/img/por-momo.png',
  崔管事: '/img/por-cui.png',
  沈砚: '/img/por-shen.png',
  苗管事: '/img/por-miao.png',
  杜伙计: '/img/por-du.png',
  裘管事: '/img/por-qiu.png',
  账房: '/img/por-zhangfang.png',
  霍廷: '/img/por-huiting.png',
  老韩: '/img/por-laohan.png',
  彭叔: '/img/por-peng.png',
  大彭: '/img/por-peng.png',
  朱书吏: '/img/por-zhushuli.png',
  掮客: '/img/por-qianke.png'
};

const HERO_MOOD = {
  calc: '/img/por-xiaoman-calc.png',
  hurt: '/img/por-xiaoman-hurt.png'
};

const PROP_ART = {
  cup: '/img/item-cup.png'     // 缺口杯 · 第一章唯一的实物转折
};

Page({
  data: {
    phase: 'dialog',
    transFx: false,
    night: 1, stageBg: '/img/bg-shop-night.jpg', nightKicker: '第 一 夜', nightTitle: '', goal: '', boss: '',
    dlgName: '云掌柜', dlgAv: '/img/por-yun.png', dlgText: '', dlgDone: false, dlgIdx: 0, dlgList: [],
    dlgArt: '',
    dlgMode: 'open',      /* open=开场 close=收尾（收尾播完才放人走） */
    voiceOn: true,
    voiceAvail: V.available(),
    cb: false,
    textSpeedIdx: OPT.idx(), textSpeedLabel: OPT.label(),
    logOpen: false, dlgLog: [],
    cash: '8,000', cashPct: 100, credPct: 42,
    paused: false,
    debtOn: false, debtTx: '8,000',
    en: 2, enMax: 6, pips: [1, 1, 0, 0, 0, 0],
    foePct: 100, foeNum: '84/84',
    foeSeg: '', foeNmTx: '契魇 · 入股书',
    intentOn: false, intentIc: '', intentSign: '', asked: false, askable: false, combo: 0, charge: false, needleN: 0,
    hurtTx: '', showHurt: true,
    teach: null, teachPick: -1, teachDone: '', teachInline: null,
    achNew: [],
    hand: [], hint: '', busy: false,
    rerollLeft: 0,
    artBad: {},
    tipOn: false, tipTx: '',
    combo: 0, charge: false, needleN: 0,
    chipN: 0, auditOn: false,
    bet: { who: '', pre: '', q: '', opts: [] }, betPick: -1,
    coachOn: false, coachTx: '',
    recon: null, reconNext: '',
    canSkip: false, reconHidden: false, skipOpen: false, skipDone: false,
    voucherList: [], voucherGot: '',
    betNote: '',
    res: null,
    replay: null,
    winGainTx: '', winGainCls: '',
    nightCarry: null,
    debtAfter: null,
    shareCard: null, shareCardOn: false,
    starTicks: [1, 2, 3],
    learnTx: '',
    shop: null, shopSay: null,
    credit: null,
    borrowMode: 0,
    owedOpen: 0,
    eventTag: '',
    eventTx: '',
    sfxVol: 60, volLevel: 6, volTicks: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    ending: null,
    pops: [], logs: [], flash: 0, knowledge: null,
    badIdx: -1,
    danger: 0,
    turnN: 1, turnMax: 4,
    playsLeft: 3,
    endAsk: false,
    endless: false, endlessBest: 0, endlessDead: false,
    guide: 0, guideLines: [], guideStep: 0,
    lastPlayTx: '',
    handCue: false
  },

  _later(fn, ms) {
    const id = setTimeout(() => {
      if (this.dead) return;
      fn();
    }, ms);
    if (!this._ts) this._ts = [];
    this._ts.push(id);
    return id;
  },

  onShow() {
    try {
      const st = wx.getStorageSync('lt-settings-v1') || {};
      this.setData({ cb: !!st.colorblind });
    } catch (e) {}
  },

  onLoad(q) {
    OPT.reset();
    const f = (app.globalData && app.globalData.flags) || {};
    const night = Number((q && q.n) || f.night || 1);
    const endless = ((q && q.mode) === 'endless');
    this._endless = endless;
    this.setData({ endless: endless, endlessBest: Math.max(0, Math.round(Number(f.endlessBest) || 0)) });
    try {
      const st = wx.getStorageSync('lt-settings-v1') || {};
      this.setData({ cb: !!st.colorblind });
    } catch (e) {}
    let seed = Math.max(0, Math.round(Number(f.seed) || 0));
    if (endless) {
      const qs = Math.max(0, Math.round(Number((q && q.s) || 0)));
      seed = qs || R.newSeed();
    } else if (!seed) {
      try { seed = R.newSeed(); } catch (e) { seed = 20261115; }
      try { app.save({ seed: seed }); } catch (e) {}
    }
    let perk = { en0: 0, cash0: 0, draw0: 0, ask0: 0, needle: 0 };
    try { perk = P.perkFor(night); } catch (e) {}
    let dp = { en0: 0, firstHitHalf: false, revealFirst: false };
    try { dp = DAY.perkFor(); } catch (e) {}
    perk.en0 += dp.en0;
    perk.draw0 += Math.max(0, Number(f.dayDraw) || 0);
    const carry = {
      cash: endless ? R.endlessMod.OPEN_CASH : (typeof f.cash === 'number' ? f.cash : 8000),
      cred: typeof f.cred === 'number' ? f.cred : 42,
      savedUsed: !!f.savedUsed,
      revealFirst: !!dp.revealFirst || Number(f.dayReveal) > 0,
      seed: seed,
      cycle: Number(f.cycle) || 1,
      mode: endless ? 'endless' : 'season',
      voucher: (!endless && typeof f.voucher === 'string') ? f.voucher : '',
      perk: perk
    };

    this._askedThisNight = false;
    this._cashFloor = carry.cash;
    {
      const vv = SFX.get();
      this.setData({ sfxVol: vv, volLevel: Math.round(vv / 10) });
    }
    const showHurt = f.showHurt !== false;
    this.setData({ showHurt: showHurt });

    {
      const chObj = R.chapterOf(night);
      const CN = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八'];
      const isStart = R.isChapterStart(night);
      this.setData({
        chKey: isStart && chObj.ch <= 9 ? ('/img/ch' + chObj.ch + '-key.jpg') : '',
        chNo: CN[chObj.ch] || String(chObj.ch),
        chName: chObj.name || ''
      });
      let owedOpen = 0;
      if (night === 7) {
        try { owedOpen = Math.max(0, Number(CR.snapshot().owedTotal) || 0); } catch (e) { owedOpen = 0; }
      }
      this.setData({ owedOpen: owedOpen });
    }

    try {
      const _ch = Math.max(0, Math.min(3, Math.round(Number(wx.getStorageSync('mp:challenge')) || 0)));
      if (_ch > 0) carry.challenge = _ch;
    } catch (e) {}
    this.S = R.newState(night, carry);
    this._teachPick = '';
    this._heroMood = '';
    this.setData({ teachInline: null, teachDone: '', teachPick: -1 });
    let debtOn = false, debtTx = '';
    try {
      if (R.chapterOf(night).ch === 1) {
        const bd = M.board({
          clearedNight: night - 1,
          cash: carry.cash,
          paidTotal: Number(f.rentPaidTotal) || 0
        });
        debtTx = bd.owedTx;
        debtOn = bd.owed > 0;
      }
    } catch (e) { debtOn = false; }
    this.setData({ debtOn: debtOn, debtTx: debtTx });
    this._catOn = !!dp.firstHitHalf;
    this._catUsed = false;
    const N = R.resolveN(night, seed, carry.mode);
    const ev0 = (night === 1 && f.picked) ? R.applyOrder(this.S, f.picked) : [];
    this._orderEv = ev0;

    this.rig = {
      atk: 0, hurt: 0, foeFlash: 0, dead: 0, shake: 0,
      lunge: 0,      /* 它扑过来（0→1，回弹衰减） */
      foeKb: 0,      /* 它被打退（往右推再回位） */
      guard: 0,      /* 主角护体罩（打出不打伤害的牌时） */
      lamp: 0,       /* 提灯被震到（命中时亮一下） */
      pulse: 0,      /* 连环打穿的全身金闪 */
      crack: 0,      /* 破了招，身上裂纹撑多久 */
      foeHit: 0,     /* 换成「挨打」姿势（命中那一下置 1，自己衰减） */
      foeWind: 0,    /* 换成「蓄力」姿势（它动手之前置 1，衰减比 lunge 慢） */
      spark: 0,      /* 破账火光（破了的时候置 1，自己衰减） */
      hitstop: 0     /* 顿帧：命中瞬间把舞台时间冻住几十毫秒 */
    };
    this.shots = [];     /* 飞出去的墨弹 */
    this._frozenT = 0;   /* 顿帧期间舞台停在哪个时刻 */
    this.parts = [];
    this.t0 = Date.now();
    this._nightStart = Date.now();
    this._nightMarked = false;
    this.stage = null;
    this.foeImg = null;
    this.foeImgHit = null;   /* 挨打姿势（没交图时是 null，drawStage 自动用站立图） */
    this.foeImgWind = null;  /* 蓄力姿势（同上；目前只有第 1 夜有图） */
    this.minionImg = null;   /* B32-2：杂兵段立绘（第 9 章第二形态），非第 9 章为 null */
    this.sparkImg = null;    /* 破账火光（单张，仍在用） */
    this.fxImg = null;
    try {
      const w = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
      this.sw = w.windowWidth || 375;
      this.sh = w.windowHeight || 667;
    } catch (e) {
      this.sw = 375; this.sh = 667;
    }
    this.r = this.sw / 750;

    const openList = N.open.map((l, i) => ({ who: l.who, tx: l.tx, vid: 'n' + night + '-open-' + i }));
    let hardN = 0;
    try { hardN = K.hardIds().length; } catch (e) { hardN = 0; }
    if (night > 1 && hardN > 0) {
      const taunt = C.TAUNT[night] || C.TAUNT[2];
      openList.push({ who: '账魇', tx: taunt, vid: 'n' + night + '-taunt' });
    }

    try {
      MOMO.enterNight(night);
      const beat = MOMO.openBeat(night);
      if (beat) openList.push({ who: '墨墨', tx: beat.tx, vid: '' });
    } catch (e) {}

    this._borrowGate = 0;
    this._borrowNight = night;
    try {
      if (R.chapterOf(night).ch === 2 && !CR.borrowedOn(night)) this._borrowGate = 1;
    } catch (e) { this._borrowGate = 0; }

    const _bgNight = (carry.mode === 'endless' && N.tpl) ? N.tpl : night;
    const skimCh = R.chapterOf(_bgNight).ch;
    this.setData({
      night: night,
      skinCh: skimCh,
      stageBg: STAGE.bgOf(_bgNight),
      nightKicker: (carry.mode === 'endless') ? ('第 ' + night + ' 夜') : N.kicker,
      nightTitle: N.title,
      goal: N.goal,
      boss: N.boss,
      voiceOn: V.isOn(),
      dlgList: openList,
      dlgText: '',
      dlgName: N.open[0].who,
      dlgAv: AVATAR[N.open[0].who] || '',
      dlgIdx: 0,
      dlgMode: 'open',
      eventTag: (this.S && this.S.event && this.S.event.tag) || '',
      eventTx: (this.S && this.S.event && this.S.event.tx) || '',
      phase: this._borrowGate ? 'credit' : 'dialog',
      borrowMode: this._borrowGate ? 1 : 0,
      credit: this._borrowGate ? CR.snapshot() : null
    });
  },

  onReady() {
    this.ensureStage();
    STAGE.loadFoeImage(this.S.night, (img, hit, wind) => {
      this.foeImg = img; this.foeImgHit = hit; this.foeImgWind = wind;
    });
    STAGE.loadMinionImage(this.S.night, (img) => { this.minionImg = img; });
    STAGE.loadFxImages((fx) => {
      this.fxImg = fx || {};
      this.sparkImg = this.fxImg.spark || null;
    });
    STAGE.loadScene(this.data.stageBg, (im) => { this.sceneImg = im; });
    const widePath = STAGE.bgWideOf(this.data.night);
    if (widePath && /\blandscape\b/.test(typeof document !== 'undefined' && document.body ? document.body.className : '')) {
      STAGE.loadScene(widePath, (im) => { this.sceneWideImg = im; });
    }
    STAGE.loadArtImages();
    if (wx.enableAlertBeforeUnload) {
      try {
        wx.enableAlertBeforeUnload({ message: '这一夜还没记账。现在退出什么都不扣，但这一夜要从头再打一遍。' });
      } catch (e) {}
    }
    if (this._borrowGate) return;
    this.say(0, true);
  },

  onPause() {
    if (this.data.paused) { this.onResume(); return; }
    this._pauseT = Date.now();
    this.setData({ paused: true });
    clearTimeout(this._raf);
    this._raf = null;
    SFX.play('tap');
  },

  onResume() {
    if (!this.data.paused) return;
    const d = this._pauseT ? Math.max(0, Date.now() - this._pauseT) : 0;
    this._pauseT = 0;
    if (this.t0) this.t0 += d;
    if (this._nightStart) this._nightStart += d;
    this.setData({ paused: false });
    this.loop();
    SFX.play('tap');
  },

  onPauseHome() {
    this._pauseT = 0;
    this.setData({ paused: false });
    try { wx.reLaunch({ url: '/pages/index/index' }); } catch (e) {}
  },

  onUnload() {
    if (this._endless && !this._going && this.S && !this.data.endlessDead) {
      try {
        const f = (app.globalData && app.globalData.flags) || {};
        const PT = (f.playtime && typeof f.playtime === 'object') ? f.playtime : {};
        app.save({ playtime: Object.assign({}, PT, { mode: 'endless', endedBy: 'exit' }) });
      } catch (e) {}
    }
    this.dead = true;
    clearTimeout(this._tipT);
    clearInterval(this.typeTimer);
    clearTimeout(this._raf);
    clearTimeout(this._coachT);
    clearTimeout(this._shopSayT);
    clearTimeout(this._wd);
    if (this._ts && this._ts.length) {
      for (let i = 0; i < this._ts.length; i++) clearTimeout(this._ts[i]);
      this._ts.length = 0;
    }
    V.stop();
  },

  markNight(night, ms, mode) {
    const f = (app.globalData && app.globalData.flags) || {};
    const endless = (mode === 'endless') || (this.S && this.S.mode === 'endless');
    const total = R.lastNight();
    const PT = (f.playtime && typeof f.playtime === 'object') ? f.playtime : {};
    const want = endless
      ? Math.max(total, Math.round(Number(night) || 1))
      : total;
    const arr = Array.isArray(PT.nightMs) ? PT.nightMs.slice(0, want) : [];
    while (arr.length < want) arr.push(0);
    for (let i = 0; i < arr.length; i++) arr[i] = Math.max(0, Math.round(Number(arr[i]) || 0));
    const n = Math.max(1, Math.min(want, Math.round(Number(night) || 1)));
    const v = Math.max(0, Math.round(Number(ms) || 0));
    arr[n - 1] = v;
    let run = 0;
    for (let i = 0; i < arr.length; i++) run += arr[i];
    const prevTotal = Math.max(0, Math.round(Number(PT.totalMs) || 0));
    const out = {
      mode: endless ? 'endless' : ((typeof PT.mode === 'string' && PT.mode) ? PT.mode : 'season'),
      cycle: Math.max(1, Math.round(Number(f.cycle) || 1)),
      runMs: run,
      nightMs: arr,
      totalMs: prevTotal + v,
      endedBy: (typeof PT.endedBy === 'string' && PT.endedBy) ? PT.endedBy : ''
    };
    try { app.save({ playtime: out }); } catch (e) {}
    return out;
  },

  seasonNote() {
    const CN = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八'];
    const total = R.CHAPTERS.length;
    return '第一季共' + (CN[total] || total) + '章，到这里收住。';
  },

  ensureStage() {
    if (this.stage || this.dead) return;
    const q = wx.createSelectorQuery().in(this);
    q.select('#stage').fields({ node: true, size: true }).exec((res) => {
      const it = res && res[0];
      if (!it || !it.node) return;
      if (this.stage || this.dead) return;
      let dpr = 2;
      try {
        const w = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
        dpr = (w && w.pixelRatio) || 2;
      } catch (e) { dpr = 2; }
      this.stage = STAGE.makeStage(it.node, it.size.width, it.size.height, dpr);
      this.loop();
    });
  },

  loop() {
    if (this.dead || !this.stage) return;
    if (this.data && this.data.paused) return;
    const rg = this.rig;

    if (rg.hitstop > 0) {
      rg.hitstop -= 33;
      if (!this._frozenT) this._frozenT = Date.now() - this.t0;
    } else {
      this._frozenT = 0;
    }
    const frozen = this._frozenT > 0;
    const t = frozen ? this._frozenT : Date.now() - this.t0;

    const ps = this.parts;
    if (!frozen) {
      for (let i = ps.length - 1; i >= 0; i--) {
        const p = ps[i];
        const dt = 1 / 30;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += p.g * dt;
        p.vx *= p.drag;
        p.vy *= p.drag;
        p.life -= 1000 / 30;
        if (p.life <= 0) ps.splice(i, 1);
      }
      if (ps.length > 220) ps.splice(0, ps.length - 220);

      for (let i = this.shots.length - 1; i >= 0; i--) {
        const s = this.shots[i];
        s.t += 33;
        if (s.t >= s.max) this.shots.splice(i, 1);
      }
    }

    rg.atk *= 0.86;
    rg.hurt *= 0.90;
    rg.shake *= 0.84;
    rg.lunge *= 0.86;
    rg.foeKb *= 0.88;
    rg.guard *= 0.93;
    rg.lamp *= 0.90;
    rg.pulse *= 0.90;
    rg.crack *= 0.975;
    rg.foeHit *= 0.86;
    rg.foeWind *= 0.94;
    rg.spark *= 0.86;
    if (rg.foeFlash > 0.02) rg.foeFlash *= 0.42; else rg.foeFlash = 0;
    if (rg.dead > 0 && rg.dead < 1) rg.dead = Math.min(1, rg.dead + 0.028);

    STAGE.drawStage(this.stage, {
      t: t,
      age: Date.now() - this.t0,
      night: this.S.night,
      hero: { atk: rg.atk, hurt: rg.hurt, guard: rg.guard },
      foe: {
        ratio: this.S.foeMax ? this.S.foe / this.S.foeMax : 1,
        flash: rg.foeFlash, dead: rg.dead, lunge: rg.lunge, kb: rg.foeKb,
        hit: rg.foeHit
      },
      particles: ps,
      shots: this.shots,
      shake: rg.shake,
      lamp: rg.lamp,
      pulse: rg.pulse,
      crack: rg.crack,
      danger: this._danger || 0,
      foeImg: (this._inMinionSeg && this.minionImg) ? this.minionImg : this.foeImg,
      foeImgHit: this._inMinionSeg ? null : this.foeImgHit,
      foeImgWind: this._inMinionSeg ? null : this.foeImgWind,
      foeWind: rg.foeWind,
      foeHit: rg.foeHit,
      spark: rg.spark,
      sparkImg: this.sparkImg,
      fx: this.fxImg,
      bgImg: this.sceneWideImg || this.sceneImg
    });

    this._raf = this._later(() => this.loop(), 33);
  },

  foeCenter() {
    return STAGE.foePoint(this.S.night, this.foeImg);
  },

  heroCenter() {
    return STAGE.heroPoint();
  },

  fireInk(delay, kind) {
    const h = this.heroCenter();
    const f = this.foeCenter();
    this.shots.push({
      x0: h.x + h.w * 0.22, y0: h.y - 4,
      x1: f.x, y1: f.y,
      t: 0, max: delay || 170,
      kind: kind || 'ink'
    });
  },

  burst(cx, cy, n, cols) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283;
      const sp = 18 + Math.random() * 52;
      this.parts.push({
        x: cx, y: cy,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 14,
        g: 52, drag: 0.96,
        life: 380 + Math.random() * 320, max: 700,
        c: cols[i % cols.length],
        w: i % 4 === 0 ? 2 : 1,
        h: i % 4 === 0 ? 2 : 1
      });
    }
  },

  pop(tx, color, side) {
    const id = Date.now() + '' + Math.floor(Math.random() * 999);
    const it = {
      id: id, tx: tx, c: color || '#ffe9a0',
      cls: side === 'foe' ? 'r' : (side === 'me' ? 'l' : 'c')
    };
    const list = this.data.pops.concat([it]);
    this.setData({ pops: list });
    this._later(() => {
      this.setData({ pops: this.data.pops.filter((p) => p.id !== id) });
    }, 900);
  },

  log(tx, cls) {
    const list = this.data.logs.concat([{ tx: tx, cls: cls || '' }]).slice(-2);
    this.setData({ logs: list });
  },

  vib(ms) {
    try { wx.vibrateShort({ type: ms > 20 ? 'heavy' : 'light' }); } catch (e) {}
  },

  render() {
    const S = this.S;
    const pips = [];
    for (let i = 0; i < S.enMax; i++) pips.push(i < S.en ? 1 : 0);
    const pct = Math.max(0, Math.min(100, (S.hp / S.hpMax) * 100));
    const fpct = Math.max(0, Math.min(100, (S.foe / S.foeMax) * 100));
    let seg = '', nmTx = this.data.boss || '', segPct = fpct, segNum = '';
    const fs = S.foes;
    if (fs) {
      const inMinion = S.foe > fs.minionHp;
      this._inMinionSeg = inMinion;
      seg = inMinion ? '1/2' : '2/2';
      nmTx = inMinion ? fs.minionName : fs.bossName;
      const segMax = inMinion ? fs.minionHp : (S.foeMax - fs.minionHp);
      const segLeft = inMinion ? Math.min(fs.minionHp, S.foe - fs.minionHp) : Math.max(0, S.foe);
      segPct = Math.max(0, Math.min(100, (segLeft / segMax) * 100));
      segNum = Math.max(0, Math.round(segLeft)) + '/' + segMax;
    } else {
      this._inMinionSeg = false;
      segNum = Math.max(0, Math.round(S.foe)) + '/' + S.foeMax;
    }
    const playsMax = S.playsPerTurn || R.PLAYS_PER_TURN || 3;
    const left = Math.max(0, playsMax - (S.plays || 0));
    const hintTx = S.over ? this.data.hint
      : (this.data.endAsk && left > 0
        ? '还剩 ' + left + ' 张没出 —— 再点一次才结束'
        : (left > 0
          ? '还能出 ' + left + ' 张，也可以结束回合'
          : '这一回合的牌打完了，点结束回合'));
    this.setData({
      cash: R.fmt(Math.max(0, S.hp)),
      cashPct: r2(pct),
      credPct: Math.round(Math.max(0, Math.min(100, S.cred))),
      en: S.en, enMax: S.enMax, pips: pips,
      turnN: Math.min(S.turn, S.maxTurn), turnMax: S.maxTurn,
      playsLeft: left,
      hint: hintTx,
      rerollLeft: Math.max(0, S.rerollLeft || 0),
      foePct: r2(fs ? segPct : fpct),
      foeNum: fs ? segNum : (Math.max(0, Math.round(S.foe)) + '/' + S.foeMax),
      foeSeg: seg, foeNmTx: nmTx,
      hand: this.buildHand(),
      combo: S.combo,
      chipN: S.chipStreak || 0,
      auditOn: !!S.audit,
      charge: S.charge,
      needleN: S.needles.length,
      busy: S.over
    });
    this.renderIntent();
  },

  buildHand() {
    const S = this.S;
    const n = S.hand.length;
    if (!n) return [];
    const cw = 200 * this.r;
    const ch = 292 * this.r;
    const W = this.sw;
    const aMax = n > 4 ? 12 : 9;
    const rad = (aMax * Math.PI) / 180;
    const boxW = cw * Math.cos(rad) + ch * 2 * Math.sin(rad);
    const span = (n - 1) / 2;
    let step = Math.min(cw * 0.82, (W - 24 - boxW) / Math.max(1, span * 2));
    step = Math.max(step, 30);
    const out = [];
    for (let i = 0; i < n; i++) {
      const id = S.hand[i];
      const c = R.CARDS[id];
      const k = n === 1 ? 0 : i - (n - 1) / 2;
      const ang = n === 1 ? 0 : k * ((aMax * 2) / (n - 1));
      const x = k * step;
      const y = Math.abs(k) * 2.4;
      const off = c.cost > S.en;
      const _s = String(c.tx).indexOf(' · ');
      const eff = _s < 0 ? String(c.tx) : String(c.tx).slice(0, _s);
      const noteTx = _s < 0 ? '' : String(c.tx).slice(_s + 3);
      let pv = 0;
      try { pv = R.previewHit(S, i).n || 0; } catch (e) { pv = 0; }
      out.push({
        i: i,
        id: id,
        n: c.n,
        seal: c.seal,
        cost: c.cost,
        tx: c.tx,
        e: eff,
        note: noteTx,
        tag: c.lesson,
        pv: pv,
        type: c.t,
        cls: off ? 'off ' : '',
        z: 10 + i,
        st: 'transform:translate(-50%,0) translateX(' + x.toFixed(1) + 'px) translateY(' + y.toFixed(1) + 'px) rotate(' + ang.toFixed(2) + 'deg);z-index:' + (10 + i) + ';'
      });
    }
    return out;
  },

  renderIntent() {
    const S = this.S;
    const t = R.activeTrap(S);
    this._danger = (t && S.foe > 0) ? 1 : 0;
    if (!t || S.foe <= 0) {
      this.setData({ intentOn: false, danger: 0, hurtTx: '' });
      return;
    }
    let hurtTx = '';
    if (this.data.showHurt) {
      try {
        const p = R.previewIncoming(S);
        if (p) {
          const bits = [];
          if (p.cash > 0) bits.push('现金 −' + p.cash + (p.perTurn ? '/回合' : ''));
          if (p.cred > 0) bits.push('信用 −' + p.cred);
          if (!bits.length && p.extra) bits.push(p.extra);
          else if (p.extra) bits.push(p.extra);
          hurtTx = bits.join(' · ');
        }
      } catch (e) { hurtTx = ''; }
    }
    this.setData({
      intentOn: true,
      danger: 1,
      hurtTx: hurtTx,
      intentIc: t.intent.ic || '❓',
      intentSign: t.sign || t.line,
      asked: (S.revealFirst && S.turn === 1) || S.askedTrap === (t.altOf || t.id),
      askable: S.en >= 1
    });
  },

  say(i, auto) {
    const list = this.data.dlgList;
    const l = list[i];
    if (!l) return;
    OPT.add(l.who, l.tx);
    let av = AVATAR[l.who] || '';
    if (l.who === '小满' && this._heroMood && HERO_MOOD[this._heroMood]) {
      av = HERO_MOOD[this._heroMood];
      this._heroMood = '';
    }
    this.setData({
      dlgIdx: i, dlgName: l.who, dlgAv: av, dlgText: '', dlgDone: false,
      dlgArt: PROP_ART[l.art] || ''
    });
    V.play(l.vid).then((sec) => {
      if (this.dead || this.data.dlgIdx !== i) return;
      this.typeLine(l.tx, sec);
    });
  },

  onDlgTap() {
    const list = this.data.dlgList;
    const i = this.data.dlgIdx;
    const cur = list[i];
    if (!cur) return;
    if (!this.data.dlgDone) {
      this.typeTimer && clearInterval(this.typeTimer);
      this.setData({ dlgText: cur.tx, dlgDone: true });
      return;
    }
    if (i + 1 >= list.length) { this.afterDialog(); return; }
    this.say(i + 1);
  },

  afterDialog() {
    if (this.data.dlgMode === 'close') { this.leaveNight(); return; }
    this.goBet();
  },

  goBet() {
    const b = R.betOf(this.S.night, this.S.rng, this.S.seed, this.S.mode);
    if (!b) { this.beginDuel(); return; }
    this.setData({ phase: 'bet', bet: b, betPick: -1 });
    V.play('n' + this.S.night + '-bet');
  },

  onBetPick(e) {
    if (this.data.betPick >= 0) return;
    const i = Number(e.currentTarget.dataset.i);
    const o = this.data.bet.opts[i];
    if (!o) return;
    let picked = o;
    if (this.S && this.S.betGrace && !o.ok) {
      const right = this.data.bet.opts.filter((x) => x.ok)[0];
      if (right) {
        picked = right;
        this.S.betGrace = 0;
        this.setData({ betNote: '改押注 · 账房把这一句替你改回了对的' });
      }
    }
    this._betPicked = picked;
    this.setData({ betPick: picked.i });
    SFX.play('bet');
    try { wx.vibrateShort({ type: 'light' }); } catch (err) {}
    this._later(() => { this.beginDuel(); }, 320);
  },

  typeLine(tx, sec) {
    this.typeTimer && clearInterval(this.typeTimer);
    let n = 0;
    const basePer = sec > 0
      ? Math.max(90, Math.min(300, (sec * 1000) / Math.max(1, tx.length)))
      : 42;
    const per = OPT.period(basePer);
    this.setData({ dlgText: '', dlgDone: false });
    this.typeTimer = setInterval(() => {
      n += 1;
      if (n >= tx.length) {
        clearInterval(this.typeTimer);
        this.setData({ dlgText: tx, dlgDone: true });
        return;
      }
      this.setData({ dlgText: tx.slice(0, n) });
    }, per);
  },

  beginDuel() {
    let hard = [];
    try { hard = K.hardIds(); } catch (e) { hard = []; }
    const ev = R.startDuel(this.S, hard);
    if (this.S.voucher) { try { app.save({ voucher: '' }); } catch (e) {} }
    SFX.play('draw');
    try { K.mark(this.S.activeTrap, 1); } catch (e) {}
    this._pendingTip = '';
    this._pendingCoach = null;
    this.setData({ phase: 'duel', coachOn: false });
    this.ensureStage();
    this.render();
    const f = (app.globalData && app.globalData.flags) || {};
    if (!f.guideDone) this.setData({ guide: 1, guideLines: GUIDE, guideStep: 0 });
    if (!f.guideDone && this.data.night === 1) this.setData({ handCue: true });
    this.runEvents((this._orderEv || []).concat(ev), () => {
      if (!this.S.over) this.setData({ hint: '先看它这一手在干什么' });
      this._later(() => this.sayCoach(this.S.activeTrap, 'see'), 620);
    });
  },

  sayCoach(trapId, when) {
    if (!trapId) return;
    try { if (!TUT.coachEnabled()) return; } catch (e) {}
    if (!this._said) this._said = {};
    const key = trapId + '|' + when;
    if (this._said[key]) return;
    const tx = C.lineOf(trapId, when);
    if (!tx) return;
    if (this.data.guide > 0) { this._pendingCoach = [trapId, when]; return; }
    this._said[key] = 1;
    if (this.data.tipOn && this.data.tipTx) this._pendingTip = this.data.tipTx;
    this.setData({ coachOn: true, coachTx: tx, tipOn: false });
    V.play('c-' + trapId + '-' + when);
    clearTimeout(this._coachT);
    this._coachT = this._later(() => {
      this.setData({ coachOn: false });
      const t = this._pendingTip;
      this._pendingTip = '';
      if (t) this._later(() => this.showTip(t), 380);
    }, 6400);
  },

  nextGuide() {
    if (!this.data.guide) return;
    const n = (this.data.guideStep || 0) + 1;
    if (n < GUIDE.length) { this.setData({ guideStep: n }); return; }
    this.endGuide();
  },

  endGuide() {
    try { app.save({ guideDone: true }); } catch (e) {}
    this.setData({ guide: 0, guideLines: [] });
    const t = this._pendingTip;
    const pc = this._pendingCoach;
    this._pendingCoach = null;
    if (pc) {
      this._later(() => this.sayCoach(pc[0], pc[1]), 620);
    } else {
      this._pendingTip = '';
      if (t) this._later(() => this.showTip(t), 380);
    }
  },

  onGlossary() {
    wx.navigateTo({ url: '/pages/glossary/glossary' });
  },

  onAsk() {
    if (this.S.over || this.busyAnim) return;
    const r = R.askMo(this.S);
    this.render();
    if (!r.ok) {
      this.log(r.tx, 'bad');
      return;
    }
    this.vib(10);
    this._askedThisNight = true;
    this.runEvents(r.ev || [], () => {});
  },

  onCardArtError(e) {
    const i = e && e.currentTarget && e.currentTarget.dataset ? e.currentTarget.dataset.i : -1;
    if (i < 0) return;
    const bad = Object.assign({}, this.data.artBad);
    bad[i] = 1;
    this.setData({ artBad: bad });
  },

  onCard(e) {
    if (this.busyAnim || this.S.over) return;
    const i = Number(e.currentTarget.dataset.i);
    const chk = R.canPlay(this.S, i);
    if (!chk.ok) {
      if (chk.why) {
        this.vib(8);
        this.log(chk.why, 'bad');
        this.setData({ badIdx: i });
        this._later(() => { if (!this.dead) this.setData({ badIdx: -1 }); }, 360);
      }
      return;
    }
    this.busyAnim = true;
    if (this.data.endAsk) this.setData({ endAsk: false });
    if (this.data.handCue) this.setData({ handCue: false });
    const hand = this.data.hand.map((c) => {
      if (c.i !== i) return c;
      return Object.assign({}, c, {
        st: c.st + 'transition:transform .26s cubic-bezier(.3,.9,.3,1),opacity .26s;'
      });
    });
    this.setData({ hand: hand });
    this._later(() => {
      const hand2 = this.data.hand.map((c) => {
        if (c.i !== i) return c;
        return Object.assign({}, c, {
          st: 'transform:translate(-50%,0) translateX(' + (this.sw * 0.22).toFixed(0) + 'px) translateY(-' +
            (this.sh * 0.18).toFixed(0) + 'px) rotate(14deg) scale(.72);opacity:0;transition:all .3s ease-in;z-index:99;'
        });
      });
      this.setData({ hand: hand2 });
      this.rig.atk = 1;
      this._later(() => {
        const r = R.playCard(this.S, i);
        const evP = r.ev || [];
        let _cid = '', _dmg = 0, _broke = false;
        for (let q = 0; q < evP.length; q++) {
          const eq = evP[q];
          if (eq.t === 'cardOut') _cid = eq.id;
          if (eq.t === 'foeHit') _dmg += (eq.n || 0);
          if (eq.t === 'broke' || eq.t === 'brokeTrap') _broke = true;
        }
        const _c = R.CARDS[_cid] || {};
        let _tx = _c.n || '这一手';
        if (_broke) _tx += ' · 算穿了这笔账';
        if (_dmg > 0) _tx += ' · 对面 −' + _dmg;
        else if (_c.block) _tx += ' · 这一手少挨 ' + Math.round(_c.block * 100) + '%';
        else if (_c.draw) _tx += ' · 摸 ' + _c.draw + ' 张';
        this.setData({ lastPlayTx: _tx });
        this._later(() => { if (!this.dead) this.setData({ lastPlayTx: '' }); }, 2600);
        this.render();
        const ev0 = r.ev || [];
        let hasDmg = false;
        for (let n = 0; n < ev0.length; n++) if (ev0[n].t === 'foeHit') hasDmg = true;
        if (!hasDmg) { this.rig.guard = 1; SFX.play('block'); }
        this.runEvents(r.ev, () => {
          this.busyAnim = false;
        });
      }, 240);
    }, 30);
  },

  onReroll() {
    if (this.busyAnim || this.S.over || this.data.phase !== 'duel') return;
    const r = R.reroll(this.S);
    if (!r.ok) {
      const why = r.why === 'played' ? '牌已经出手了，重摸只在第一手之前' : '这一次已经用完了';
      this.setData({ hint: why });
      return;
    }
    try { SFX.play('draw'); } catch (e) {}
    this.render();
    this.setData({ hint: '重摸了一手，还剩 ' + r.left + ' 次' });
  },

  onEndTurn() {
    if (this.busyAnim || this.S.over) return;
    if (!this.data.endAsk && (this.data.playsLeft || 0) > 0) {
      this._endOkAt = Date.now() + 420;
      this.vib(12);
      this.setData({ endAsk: true, handCue: false, hint: '还剩 ' + this.data.playsLeft + ' 张没出 —— 再点一次才结束' });
      return;
    }
    if (this.data.endAsk && Date.now() < (this._endOkAt || 0)) return;
    if (this.data.endAsk) this.setData({ endAsk: false });
    this.busyAnim = true;
    const t = R.activeTrap(this.S);
    this._turnTrap = t ? t.id : '';
    this.setData({ hint: '它要动手了…', tipOn: false });
    this._later(() => {
      const ev = R.endTurn(this.S);
      this.render();
      this.runEvents(ev, () => {
        this.busyAnim = false;
        if (!this.S.over) this.setData({ hint: '它下一手在上面写着——它想干什么' });
      });
    }, 380);
  },

  runEvents(ev, done) {
    let i = 0;
    clearTimeout(this._wd);
    this._wd = this._later(() => { this.busyAnim = false; }, 9000);
    const step = () => {
      if (this.dead) return;
      if (i >= ev.length) {
        clearTimeout(this._wd);
        done && done();
        if (this.S.over && this.data.phase === 'duel') {
          this._later(() => {
            if (this.dead) return;
            if (R.isChapterStart(this.S.night)) this.goTeach();
            else this.goRecon();
          }, 820);
        }
        return;
      }
      const e = ev[i++];
      let wait = 90;
      switch (e.t) {
        case 'sfx':
          SFX.play(e.k);
          break;
        case 'log':
          this.log(e.tx, e.cls);
          wait = 230;
          break;
        case 'foeHit': {
          const fly = e.big ? 190 : 160;
          SFX.play('hit');
          this.fireInk(fly, 'ink');
          this._later(() => {
            if (this.dead) return;
            this.rig.foeFlash = 0.95;
            this.rig.foeHit = 1;
            this.rig.foeKb = e.big ? 1 : 0.72;
            this.rig.shake = e.big ? 6 : 3.5;
            this.rig.lamp = e.big ? 1 : 0.55;
            this.rig.hitstop = e.big ? 60 : 33;
            { const f = this.foeCenter(); this.burst(f.x, f.y, e.big ? 18 : 10, ['#ffe9a0', '#e8b93c', '#fff8e8']); }
            if (e.big) this.vib(24);
          }, fly);
          this.render();
          wait = fly + (e.big ? 250 : 160);
          break;
        }
        case 'playerHit': {
          SFX.play('hit');
          this._heroMood = 'hurt';
          if (this._catOn && !this._catUsed && e.n > 1) {
            this._catUsed = true;
            const back = Math.floor(e.n / 2);
            this.S.hp = Math.min(this.S.hpMax, this.S.hp + back);
            this.pop('墨墨挡了一下 +' + back, '#f2ba7e', 'me');
            this.log('墨墨从柜台上跳下来，把自己塞在你和那张纸中间。它炸了毛，尾巴上的火烧亮了一瞬。这一夜它不会再挡第二次。', 'good');
            this.render();
          }
          if (this._turnTrap) this.sayCoach(this._turnTrap, 'hurt');
          const wind = this.foeImgWind ? 200 : 0;
          if (wind) {
            this.rig.foeWind = 1;
            this._later(() => { if (!this.dead) this.rig.lunge = 1; }, wind);
          } else {
            this.rig.lunge = 1;
          }
          const hit = wind + 150;
          this._later(() => {
            if (this.dead) return;
            this.setData({ flash: 1 });
            this._later(() => this.setData({ flash: 0 }), 150);
            this.rig.shake = e.big ? 8 : 5;
            this.rig.hitstop = e.big ? 66 : 33;
            this.rig.hurt = 1;
            { const h = this.heroCenter(); this.burst(h.x, h.y, e.big ? 14 : 8, ['#ff9a8a', '#c9503f', '#ffd9a0']); }
            if (e.big) this.vib(26);
            this.pop('-' + R.fmt(e.n), '#ff9a8a', 'me');
            this.render();
          }, hit);
          wait = hit + (e.big ? 290 : 190);
          break;
        }
        case 'pop':
          this.pop(e.tx, e.c, e.side);
          wait = 180;
          break;
        case 'tip':
          if (this.data.guide) this._pendingTip = e.tx;
          else this.showTip(e.tx);
          wait = 220;
          break;
        case 'broke':
          this.rig.crack = 1;
          this.rig.spark = 1;
          this.rig.pulse = Math.max(this.rig.pulse, 0.7);
          this.pop('破', '#ffe89a', 'foe');
          wait = 200;
          break;
        case 'brokeTrap':
          this._heroMood = 'calc';
          this._later(() => this.sayCoach(e.id, 'broke'), 900);
          wait = 60;
          break;
        case 'combo':
          if (e.n >= 2) {
            this.setData({ flash: 0.85 });
            this._later(() => this.setData({ flash: 0 }), 220);
            this.rig.shake = 9;
            this.rig.pulse = 1;
            this.rig.lamp = 1;
            this.vib(40);
            this.pop('连环 ×' + e.n, '#f2c94c');
          }
          wait = 260;
          break;
        case 'charge':
          this.pop(e.on ? '蓄势 · 下一张 +50%' : '', '#a8c8e8');
          wait = 200;
          break;
        case 'needle':
          this.vib(18);
          try { K.mark(e.id, 2); } catch (err) {}
          try { MOMO.markBroke(e.id); } catch (err) {}
          this.render();
          wait = 180;
          break;
        case 'knowledge':
          this.setData({ knowledge: { title: e.title, tx: e.tx } });
          this._later(() => this.setData({ knowledge: null }), 4600);
          wait = 200;
          break;
        case 'newTurn':
          this.render();
          try { K.mark(e.trap, 1); } catch (err) {}
          this._later(() => this.sayCoach(e.trap, 'see'), 420);
          wait = 260;
          break;
        case 'win':
          this.winAnim();
          wait = 1100;
          break;
        case 'over':
          wait = 60;
          break;
        case 'sync':
          this.render();
          wait = 40;
          break;
        default:
          wait = 60;
      }
      this._later(step, wait);
    };
    step();
  },

  showTip(tx) {
    if (this.data.coachOn || this.data.guide > 0) { this._pendingTip = tx; return; }
    this.setData({ tipOn: true, tipTx: tx });
    clearTimeout(this._tipT);
    this._tipT = this._later(() => this.setData({ tipOn: false }), 7000);
  },

  winAnim() {
    this.rig.dead = 0.02;
    this.rig.shake = 8;
    this.rig.lamp = 1;
    this.rig.pulse = 0.8;
    this.vib(40);
    for (let n = 0; n < 3; n++) {
      this._later(() => {
        if (this.dead) return;
        const f = this.foeCenter();
        this.burst(f.x, f.y, 18, ['#fff8e8', '#ffe9a0', '#d9c9a6']);
        this.rig.lamp = 1;
        this.rig.shake = Math.max(this.rig.shake, 5);
      }, n * 220);
    }
  },

  goTeach() {
    let q = null;
    try { q = TB.question(this.S.night, this.S.seed); } catch (e) { q = null; }
    if (!q) { this.goRecon(); return; }
    this._teachPick = '';
    this.setData({ phase: 'teach', teach: q, teachPick: -1, teachDone: '' });
  },

  onTeachPick(e) {
    if (this.data.teachPick >= 0 || this.busyAnim) return;
    const i = Number(e.currentTarget.dataset.i);
    const o = this.data.teach && this.data.teach.opts[i];
    if (!o) return;
    this._teachPick = o.tx;
    this.vib(8);
    this.setData({ teachPick: i, teachDone: o.tx });
    this._later(() => { if (!this.dead) this.goRecon(); }, 620);
  },

  goRecon() {
    const recon = R.buildRecon(this.S.night, this._betPicked, this.S.seed, this.S.mode);
    const N = R.resolveN(this.S.night, this.S.seed, this.S.mode);
    this._reconBase = (N.bet && N.bet.base) || '';
    this._reconOk = !!recon.ok;
    this._reconBooked = false;
    this._skipRecon = false;
    const canSkip = !this._endless && this.S.how === 'win' && VC.skipEligible(this.S.night);
    if (!canSkip) this._bookRecon(false);
    let reconNext = '';
    if (recon && !recon.ok) {
      reconNext = C.RECON_NEXT[this.S.night] || C.RECON_NEXT[2];
    }
    let teachInline = null;
    if (!R.isChapterStart(this.S.night) && !this._teachPick) {
      try {
        const q = TB.question(this.S.night, this.S.seed);
        if (q) teachInline = { q: q.q, truth: q.truth };
      } catch (e) { teachInline = null; }
    }
    this.setData({
      phase: 'recon', recon: recon, reconNext: reconNext,
      teachDone: this._teachPick || '', teachInline: teachInline,
      canSkip: canSkip, reconHidden: canSkip, skipOpen: false, skipDone: false,
      voucherGot: '', voucherList: canSkip ? VC.LIST : []
    });
    if (!canSkip) V.play('n' + this.S.night + '-say');
  },

  _bookRecon(skip) {
    if (this._reconBooked) return;
    this._reconBooked = true;
    const base = this._reconBase || '';
    if (!base) return;
    try {
      if (this._reconOk) { if (!skip) K.clearHard(base); }
      else K.addHard(base);
    } catch (e) {}
    try { if (!this._reconOk) MOMO.markWrong(base); } catch (e) {}
  },

  onReconReveal() {
    this.setData({ reconHidden: false });
    V.play('n' + this.S.night + '-say');
  },

  onSkipOpen() {
    this.setData({ skipOpen: true });
  },

  onSkipCancel() {
    this.setData({ skipOpen: false });
  },

  onVoucherPick(e) {
    if (this._skipRecon) return;
    const id = String((e.currentTarget && e.currentTarget.dataset && e.currentTarget.dataset.id) || '');
    if (!VC.has(id)) return;
    const v = VC.get(id);
    try { app.save({ voucherNext: id }); } catch (err) {}
    this._skipRecon = true;
    this._bookRecon(true);
    this.setData({ skipOpen: false, skipDone: true, voucherGot: v ? v.n : '' });
  },

  onSkipDone() {
    this.onReconNext();
  },

  onReconNext() {
    this._bookRecon(!!this._skipRecon);
    const endless = (this.S.mode === 'endless');
    let creditPay = null;
    if (!endless) try {
      const lender = CR.borrowedOn(this.S.night);
      if (lender && lender !== 'skip' && CR.LENDERS[lender]) {
        const d = R.drawerOf(this.S);
        creditPay = CR.payNight(lender, d.finalCash);
        if (creditPay && creditPay.credHit) {
          this.S.cred = Math.max(0, this.S.cred - creditPay.credHit);
        }
      }
    } catch (e) { creditPay = null; }
    const res = R.buildResult(this.S, this._skipRecon ? null : this._betPicked, creditPay ? { creditPay: creditPay } : null);
    let dead = false;
    if (endless) {
      dead = (this.S.how === 'lose');
      if (this.S.how === 'timeout') {
        res.failed = false;
        res.outcome = '撑到天亮';
        res.outcomeNote = '它没被打穿，但抽屉还开着、铺子还开着。这一夜算撑住了。';
      } else if (dead) {
        res.outcome = '抽屉空了';
        res.outcomeNote = '钱见了底，这一轮到这里。撑到第 ' + res.night + ' 夜。';
      }
      this.setData({ endlessDead: dead });
    }
    let nightCarry = null;
    if (!endless && res.how === 'timeout') {
      const left = Math.max(0, Math.round(this.S.foe || 0));
      res.outcome = '这一夜没结完';
      res.outcomeNote = '天亮了，账没对完。它还剩 ' + R.fmt(left) + ' 点没结清——这一夜不算白打，账记在簿子最上面，重开时先翻这一页。';
      res.label = '没接住。但你看清了它还剩多少——这笔账不会自己消。';
      nightCarry = {
        tx: '它还剩 ' + R.fmt(left) + ' 点没结清',
        foot: '重开这一夜，账还在原地；你已经知道该先算哪一笔。'
      };
    }
    SFX.play(res.failed ? 'lose' : 'win');
    SFX.play('settle');
    let learnTx = '';
    try { const st = K.stats(); learnTx = st.done + '/' + st.total; } catch (e) {}
    let debtAfter = null;
    if (!endless) try {
      if (R.chapterOf(this.S.night).ch === 1) {
        const fD = (app.globalData && app.globalData.flags) || {};
        const paidBefore = Number(fD.rentPaidTotal) || 0;
        const before = M.board({ clearedNight: this.S.night - 1, cash: this._cashFloor, paidTotal: paidBefore });
        const thisRent = Math.min(Math.max(0, Number(res.rent) || 0), Math.max(0, Number(res.rentPaid) || 0));
        const pb = Object.assign({}, fD.paidByNight || {});
        pb[this.S.night] = Math.max(0, Number(pb[this.S.night]) || 0, thisRent);
        let paidAfter = 0;
        for (const k in pb) paidAfter += Math.max(0, Number(pb[k]) || 0);
        const after = M.board({ clearedNight: this.S.night, cash: res.cash, paidTotal: paidAfter });
        const moved = Math.round(after.gap - before.gap);
        debtAfter = {
          gapTx: after.gapTx, owedTx: after.owedTx,
          cleared: after.gap >= 0,
          line: after.line,
          moved: Math.abs(moved),
          closer: moved > 0,
          movedTx: moved > 0 ? '这一夜把它推近了 ' + R.fmt(Math.abs(moved)) + ' 文'
            : (moved < 0 ? '这一夜又拉远了 ' + R.fmt(Math.abs(moved)) + ' 文'
              : '这一夜缺口没变——还租不改善它，赚钱才改善')
        };
      }
    } catch (e) { debtAfter = null; }
    const replay = res.failed ? TUT.replayOf(res.night) : null;
    const shareCard = {
      nightTitle: res.nightTitle || ('第 ' + res.night + ' 夜'),
      rank: res.rank, stars: res.stars, failed: !!res.failed,
      betQ: (this.data.recon && this.data.recon.q) || '',
      picked: (this.data.recon && this.data.recon.picked) || '',
      betOk: !!(this.data.recon && this.data.recon.ok),
      net: 0, netSign: '',
      rows: (res.rows || []).filter(function (x) { return x.k !== '抽屉里还剩'; }).slice(0, 6),
      cashTx: R.fmt(res.cash),
      debtTx: debtAfter ? debtAfter.gapTx : '',
      debtMoved: debtAfter ? debtAfter.movedTx : ''
    };
    shareCard.net = Math.abs(Math.round((Number(res.earned) || 0) - (Number(res.spend) || 0)));
    shareCard.netSign = (Number(res.earned) || 0) >= (Number(res.spend) || 0) ? '+' : '−';
    const _winGain = Math.round((res.cash || 0) - (this.S.hp0 || 0));
    const winGainTx = res.failed ? '' : ('抽屉 ' + R.fmt(this.S.hp0 || 0) + ' → ' + R.fmt(res.cash || 0));
    const winGainCls = res.failed ? '' : (_winGain >= 0 ? 'up' : 'dn');
    this.setData({ phase: 'result', res: res, learnTx: learnTx, debtAfter: debtAfter, shareCard: shareCard, replay: replay, winGainTx: winGainTx, winGainCls: winGainCls, nightCarry: nightCarry });
    this._playLedger = function (steps) {
      const rows = steps.slice(0, -1), net = steps[steps.length - 1];
      this._lgRows = rows; this._lgNet = net.v; this._lgKilled = false;
      const seen = (function () { try { return wx.getStorageSync('settleLedgerSeen') === 1; } catch (e) { return false; } })();
      const timers = this._lgTimers = [];
      timers.forEach(clearTimeout); timers.length = 0;
      const paint = function (n, netTx, list) {
        if (this._lgKilled) return;
        this.setData({ lg: { show: true, n: n, net: netTx, rows: list || rows } });
      }.bind(this);
      const finish = function () {
        this.setData({ lg: { show: false, n: rows.length, net: net.v, rows: rows } });
        try { wx.setStorageSync('settleLedgerSeen', 1); } catch (e) {}
      }.bind(this);
      this._lgSkip = function () {
        timers.forEach(clearTimeout); timers.length = 0;
        this.setData({ lg: { show: false, n: rows.length, net: net.v, rows: rows } });
      }.bind(this);
      this.noop = function () {};
      if (seen) { paint(rows.length, net.v); timers.push(setTimeout(finish, 300)); return; }
      paint(0, '');
      rows.forEach(function (r, i) {
        timers.push(setTimeout(function () {
          const target = parseInt(String(r.v).replace(/[^\d]/g, ''), 10) || 0;
          let k = 0;
          const iv = setInterval(function () {
            if (this._lgKilled) { clearInterval(iv); return; }
            k++;
            const f = k >= 4 ? 1 : k / 4;
            const list = rows.map(function (x, j) {
              return { k: x.k, v: (j === i && target) ? String(Math.round(target * f)) : x.v };
            });
            paint(i + 1, '', list);
            if (k >= 4) clearInterval(iv);
          }, 40);
          timers.push(setTimeout(function () { clearInterval(iv); paint(i + 1, '', rows); }, 200));
        }, 240 * (i + 1)));
      });
      timers.push(setTimeout(function () { paint(rows.length, net.v); }, 240 * (rows.length + 1)));
      timers.push(setTimeout(finish, 240 * (rows.length + 1) + 820));
    }.bind(this);
    try {
      const rr = (res.rows || []).filter(function (x) { return x.k !== '抽屉里还剩'; }).slice(0, 4)
        .map(function (x) { return { k: x.k, v: String(x.v) }; });
      if (!rr.length) {
        if (res.earned) rr.push({ k: '本夜收入', v: '+' + R.fmt(res.earned) });
        if (res.spend) rr.push({ k: '本夜支出', v: '−' + R.fmt(res.spend) });
      }
      const betV = Math.max(0, Number((this.data.recon && this.data.recon.bet) || 0));
      const steps = [{ k: '押注', v: betV ? '−' + R.fmt(betV) : '0 文' }].concat(rr);
      const netV = Math.round((Number(res.earned) || 0) - (Number(res.spend) || 0));
      steps.push({ k: '净额', v: (netV >= 0 ? '+' : '−') + R.fmt(Math.abs(netV)) });
      this._playLedger(steps);
    } catch (e) {}
    if (endless) {
      try {
        const f0 = (app.globalData && app.globalData.flags) || {};
        const best = Math.max(0, Math.round(Number(f0.endlessBest) || 0), res.night);
        const patch = { cred: Math.round(this.S.cred), endlessBest: best };
        if (dead) {
          const PT = (f0.playtime && typeof f0.playtime === 'object') ? f0.playtime : {};
          patch.playtime = Object.assign({}, PT, { mode: 'endless', endedBy: 'death' });
        }
        app.save(patch);
        this.setData({ endlessBest: best });
      } catch (e) {}
      return;
    }
    try {
      const f0 = (app.globalData && app.globalData.flags) || {};
      const n = this.S.night;
      const rent = Math.max(0, Number(res.rent) || 0);
      const paidByNight = Object.assign({}, f0.paidByNight || {});
      const padByNight = Object.assign({}, f0.padByNight || {});
      const pad = Math.max(0, Number(padByNight[n]) || 0);
      const thisNight = Math.min(rent, Math.max(0, Number(res.rentPaid) || 0) + pad);
      if (res.failed) {
        app.save({ cred: Math.round(this.S.cred) });
        return;
      }
      paidByNight[n] = Math.max(0, Number(paidByNight[n]) || 0, thisNight);
      let achNew = [];
      let betOkTotal = Math.max(0, Number(f0.betOkTotal) || 0) + ((res.recon && res.recon.ok) ? 1 : 0);
      try {
        const st = K.stats();
        const ids = ACH.fromResult(res, st, {
          betOkTotal: betOkTotal,
          noAsk: !this._askedThisNight,
          cashNeverDown: res.cash >= this._cashFloor,
          credAfter: Math.round(this.S.cred),
          clearedNight: Math.max(n, f0.clearedNight || 0),
          cycle: Number(f0.cycle) || 1
        });
        achNew = ACH.unlock(ids).map(function (x) {
          const a = ACH.byId(x);
          return a ? a.n : x;
        });
      } catch (e) {}
      if (achNew.length) this.setData({ achNew: achNew });
      app.save({
        night: n,
        cash: res.cash,
        cred: Math.round(this.S.cred),
        savedUsed: !!this.S.savedUsed,
        clearedNight: Math.max(n, f0.clearedNight || 0),
        paidByNight: paidByNight,
        betOkTotal: betOkTotal
      });
    } catch (err) {}
  },

  goShop() {
    const res = this.data.res;
    if (!res || res.failed) return;
    const night = this.S.night;
    const f = (app.globalData && app.globalData.flags) || {};
    const s = P.settle(res);
    const paid = Number(f.paidNight || 0) >= night;
    if (!paid) {
      P.add(s.total);
      try { app.save({ paidNight: night }); } catch (e) {}
    }
    const purse = P.get();
    const closing = (R.chapterOf(night).ch === 1 && R.isChapterEnd(night))
      ? this.buildClosing(res, purse) : null;
    const open = S2.FIXED['shop-open'];
    const mon = this.monBoard(night, res ? res.cash : 0);
    this.setData({
      phase: 'shop',
      shop: {
        night: night,
        isLast: R.isChapterEnd(night),
        gain: s,
        paid: paid,
        purse: purse,
        mon: mon,
        cred: this.credBoard(night),
        openLine: open ? open.tx : '',
        openWho: open ? open.who : '',
        list: R.isChapterEnd(night) ? [] : P.shopList(night),
        closing: closing
      }
    });
    V.play('shop-open');
  },

  credBoard(night) {
    if (R.chapterOf(night).ch < 2) return null;
    try {
      const s = CR.snapshot();
      return {
        owedTx: R.fmt(s.owedTotal),
        canTx: R.fmt(s.available),
        line: '这本簿子上，钱是欠出来的，不是攒出来的。'
      };
    } catch (e) { return null; }
  },

  monBoard(night, cash) {
    const f = (app.globalData && app.globalData.flags) || {};
    if (R.chapterOf(night).ch >= 2) return null;
    let mon = null;
    try {
      mon = M.board({ clearedNight: night, cash: cash, paidTotal: Number(f.rentPaidTotal) || 0 });
    } catch (e) { mon = null; }
    return mon;
  },

  buildClosing(res, purse) {
    const need = (res && res.shortfall) || 0;
    const done = need <= 0;
    return {
      cash: res ? res.cash : 0,          /* 交完头期，抽屉里剩的 */
      beforeRent: res ? res.beforeRent : 0, /* 交头期之前手上的 */
      need: need,                        /* 离「交得上且开得了门」还差多少 */
      rent: (res && res.rent) || 0,
      keep: (res && res.keep) || 0,
      keepNote: (res && res.keepNote) || '',
      purse: purse,
      cover: Math.min(need, purse),
      padded: 0,
      lent: 0,
      canLend: done && purse > 0,
      can: !done && purse > 0,
      done: done
    };
  },

  onBuy(e) {
    const id = e.currentTarget.dataset.id;
    if (!id) return;
    const r = P.buy(id, this.S.night);
    if (!r.ok) {
      try { wx.showToast({ title: r.why, icon: 'none' }); } catch (err) {}
      return;
    }
    try { wx.vibrateShort({ type: 'light' }); } catch (err) {}
    const c = this.data.shop;
    this.setData({
      shop: Object.assign({}, c, { purse: r.left, list: P.shopList(this.S.night) })
    });
    const s = r.item;
    if (s) {
      this.setData({ shopSay: { who: s.who, tx: s.line } });
      V.play(S2.itemId(s.id));
      clearTimeout(this._shopSayT);
      this._shopSayT = this._later(() => { this.setData({ shopSay: null }); }, 5200);
    }
  },

  onPatch() {
    const c = this.data.shop && this.data.shop.closing;
    if (!c || !c.can || c.padded > 0) return;
    const cover = Math.min(c.need, c.purse);
    if (cover <= 0) return;
    const r = P.take(cover);
    if (!r.ok) return;
    try { wx.vibrateShort({ type: 'heavy' }); } catch (e) {}

    const res = this.data.res || {};
    const rent = Math.max(0, Number(res.rent) || 0);
    const keep = Math.max(0, Number(res.keep) || 0);
    const beforeRent = Math.max(0, Number(res.beforeRent) || 0) + cover;
    const rentPaid = rent > 0 ? Math.min(rent, beforeRent) : 0;
    const cash = Math.max(0, beforeRent - rent);
    const need = Math.max(0, rent + keep - beforeRent);
    const done = need <= 0;
    const n = this.S.night;

    try {
      const f0 = (app.globalData && app.globalData.flags) || {};
      const paidByNight = Object.assign({}, f0.paidByNight || {});
      const padByNight = Object.assign({}, f0.padByNight || {});
      padByNight[n] = Math.max(0, Number(padByNight[n]) || 0, cover);
      paidByNight[n] = Math.min(rent, Math.max(0, Number(paidByNight[n]) || 0, rentPaid));
      app.save({ cash: cash, paidByNight: paidByNight, padByNight: padByNight });
    } catch (e) {}

    const res2 = Object.assign({}, res, { cash: cash, shortfall: need, rentPaid: rentPaid, beforeRent: beforeRent });
    const s = this.data.shop;
    this.setData({
      res: res2,
      shop: Object.assign({}, s, {
        purse: r.left,
        mon: this.monBoard(n, cash),
        closing: Object.assign({}, c, {
          padded: cover,
          can: false,
          done: done,
          need: need,
          cash: cash,
          beforeRent: beforeRent,
          purse: r.left,
          cover: 0,
          canLend: done && r.left > 0
        })
      })
    });
  },

  onShopDone() { this.playClose(); },

  onCreditDone() {
    try { wx.vibrateShort({ type: 'light' }); } catch (e) {}
    this.setData({ phase: 'result' });
    this.leaveNight();
  },

  onBorrowNight(e) {
    const id = (e && e.currentTarget && e.currentTarget.dataset && e.currentTarget.dataset.id) || '';
    const gate = !!this._borrowGate;
    const night = gate ? this.S.night : this.S.night + 1;
    const r = CR.borrowNight(id, night);
    if (!r.ok) {
      try { wx.showToast({ title: r.why || '额度不够', icon: 'none' }); } catch (e2) {}
      return;
    }
    try { wx.vibrateShort({ type: 'light' }); } catch (e2) {}
    if (gate) {
      this.S.hp += r.added;
      this.S.hp0 += r.added;
      this._applyBorrowPerk(id);
      this._borrowGate = 0;
      this.setData({ phase: 'dialog', borrowMode: 0, credit: CR.snapshot() });
      this.render();
      this.say(0, true);
      return;
    }
    try { wx.showToast({ title: '赊了 ' + r.added + ' 文 · ' + r.who, icon: 'none', duration: 1400 }); } catch (e3) {}
    this.onCreditDone();
  },

  onBorrowSkip() {
    const gate = !!this._borrowGate;
    const night = gate ? this.S.night : this.S.night + 1;
    try { CR.markNight(night, 'skip'); } catch (e) {}
    if (gate) {
      this._borrowGate = 0;
      this.setData({ phase: 'dialog', borrowMode: 0, credit: CR.snapshot() });
      this.say(0, true);
      return;
    }
    this.onCreditDone();
  },

  _applyBorrowPerk(id) {
    const S = this.S;
    if (!S) return;
    const LENDER_TO_GOODS = { bean: 'beans', kiln: 'bowls', xue: 'flag' };
    const gid = LENDER_TO_GOODS[id] || id;
    if (gid === 'beans') S.draw0 = Math.max(0, (S.draw0 || 0)) + 1;        /* 下一夜起手多 1 张牌 */
    else if (gid === 'bowls') S.en = Math.min(S.enMax, S.en + 2);          /* 下一夜气势 +2 */
    else if (gid === 'flag') {
      S.cred = Math.min(100, S.cred + 8);
      S.cred0 = S.cred;                                                    /* 算进「开门时」 */
    }
  },

  onEndingChoice(e) {
    const key = (e && e.currentTarget && e.currentTarget.dataset && e.currentTarget.dataset.key) || '';
    const ch = this.data.ending && this.data.ending.choices;
    if (!ch || !key) return;
    const pick = ch.filter(function (x) { return x.key === key; })[0];
    if (!pick) return;
    try { wx.vibrateShort({ type: 'light' }); } catch (e) {}
    const lines = (this.data.ending.lines || []).concat([pick.text]);
    this.setData({ 'ending.choices': null, 'ending.lines': lines });
    try { app.save({ finale: key }); } catch (e) {}
  },

  onEndingDone() {
    try { wx.vibrateShort({ type: 'light' }); } catch (e) {}
    this.setData({ phase: 'result' });
    this.leaveNight();
  },

  onLend() {
    const s = this.data.shop;
    const c = s && s.closing;
    if (!c || !c.canLend || c.lent > 0) return;
    const r = P.take(c.purse);
    if (!r.ok) return;
    try { wx.vibrateShort({ type: 'light' }); } catch (e) {}
    try { app.save({ lend: c.purse }); } catch (e) {}
    this.setData({
      shop: Object.assign({}, s, {
        purse: r.left,
        closing: Object.assign({}, c, { lent: c.purse, canLend: false })
      })
    });
  },

  speakLenders() {
    const ls = (this.data.credit && this.data.credit.lenders) || [];
    let i = 0;
    const next = () => {
      if (this.dead || i >= ls.length) return;
      const who = ls[i++];
      V.play('credit-' + who.id).then((sec) => {
        if (this.dead || !sec) return;
        this._later(next, Math.round(sec * 1000) + 520);
      });
    };
    next();
  },

  playClose() {
    const N = R.resolveN(this.S.night, this.S.seed, this.S.mode);
    const calm = (N.calm || []).map((l, i) => ({
      who: l.who, tx: l.tx, vid: 'n' + this.S.night + '-calm-' + i
    }));
    const close = (N.close || []).map((l, i) => ({
      who: l.who, tx: l.tx, vid: 'n' + this.S.night + '-close-' + i
    }));
    const all = calm.concat(this.endingLines(), close);
    try {
      if (!R.isChapterEnd(this.S.night)) {
        let brokeN = 0;
        for (let i = 0; i < (this.S.needles || []).length; i++) brokeN += 1;
        const cb = MOMO.closeBeat(this.S.night, brokeN);
        if (cb) all.push({ who: '墨墨', tx: cb.tx, vid: '' });
      }
    } catch (e) {}
    if (!all.length) { this.leaveNight(); return; }
    this.setData({ phase: 'dialog', dlgMode: 'close', dlgList: all });
    this.say(0);
  },

  endingLines() {
    if (!R.isChapterEnd(this.S.night)) return [];
    const c = this.data.shop && this.data.shop.closing;
    if (!c) return [];
    const out = [];
    const fixed = (id) => {
      const f = S2.FIXED[id];
      if (f) out.push({ who: f.who, tx: f.tx, vid: id });
    };
    const num = (tx) => out.push({ who: '云掌柜', tx: tx, vid: '' });

    if (c.done) {
      fixed('shop-done');
      if (c.lent > 0) {
        num('你把 ' + c.lent + ' 文留在了柜上。');
        fixed('shop-lent');
      } else {
        fixed('shop-mine');
      }
      return out;
    }
    if (c.padded > 0) {
      num('你把自己攒的那 ' + c.padded + ' 文也倒进来了。');
      const left = c.need;
      if (left > 0) {
        fixed('shop-gap');
      } else {
        num('补上了。明天进得了货。');
      }
      return out;
    }
    fixed('shop-nopad');
    return out;
  },

  markNightOnce() {
    if (this._nightMarked || !this._nightStart) return;
    this._nightMarked = true;
    try {
      const el = Date.now() - this._nightStart;
      if (el > 0) this.markNight(this.S.night, el, this.S && this.S.mode);
    } catch (e) {}
  },

  leaveNight() {
    if (this._endless) { this.endlessNext(); return; }
    this.markNightOnce();
    try { P.consumeNight(this.S.night); } catch (e) {}
    try { app.save({ dayDraw: 0, dayReveal: 0 }); } catch (e) {}
    try {
      const fv = (app.globalData && app.globalData.flags) || {};
      if (fv.voucherNext) app.save({ voucher: fv.voucherNext, voucherNext: '' });
    } catch (e) {}
    if (wx.disableAlertBeforeUnload) {
      try { wx.disableAlertBeforeUnload(); } catch (e) {}
    }
    const n = this.S.night;
    if (R.isChapterEnd(n) && !this._endless) {
      if (!this._roundClosed) {
        try { P.newRound(); } catch (e) {}
        try { K.clearAllHard(); } catch (e) {}
        this._roundClosed = true;
      }
      if (!this._creditShown) {
        this._creditShown = true;
        const _cur = R.chapterOf(n);
        const _lastCh = R.CHAPTERS[R.CHAPTERS.length - 1].ch;
        if (_cur.ch === 1) {
          const f0 = (app.globalData && app.globalData.flags) || {};
          const lend0 = Math.max(0, Number(f0.lend) || 0);
          const lent0 = Math.max(0, Number(f0.lentTotal) || 0) + lend0;
          try { app.save({ chapterDone: true, lend: 0, lentTotal: lent0 }); } catch (e) {}
          try { CR.begin(); } catch (e) {}
          this.setData({ phase: 'credit', credit: CR.snapshot() });
          V.play('credit-open').then((sec) => {
            if (this.dead) return;
            this._later(() => this.speakLenders(), Math.round((sec || 0) * 1000) + 520);
          });
          return;
        }
        if (_cur.ch >= _lastCh) {
          const CN = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八'];
          const CN2 = ['零', '一', '两', '三', '四', '五', '六', '七', '八', '九'];
          const total = R.CHAPTERS.length;
          const rest = total - _cur.ch;
          const isFinale = (_cur.ch === _lastCh);
          const choices = isFinale ? [
            { key: 'A', label: '接手商会', text: '你成了下一个霍廷。舅舅的名字，还留在名册上。' },
            { key: 'B', label: '公开假账', text: '账摊开了，城乱了一阵。你重建了一本谁都看得懂的账。' },
            { key: 'C', label: '带阿吉走', text: '你带着阿吉和大彭出了城。第二座城的账，还没开始记。' }
          ] : null;
          this.setData({
            phase: 'ending',
            ending: {
              kicker: '第 ' + (CN[_cur.ch] || _cur.ch) + ' 章 · 完',
              title: '第' + (CN[_cur.ch] || _cur.ch) + '章 · ' + _cur.name,
              lines: [
                isFinale ? '账算到最后，剩一个问题：你要做什么样的人。' : '这一章收在这里。',
                isFinale ? '' : (_cur.endLine || '')
              ].filter(function (x) { return !!x; }),
              gainLoss: (!isFinale && _cur.kept && _cur.lost)
                ? { kept: _cur.kept, lost: _cur.lost } : null,
              choices: choices,
              key: '/img/ch' + _cur.ch + '-key.jpg',
              ng: (function () {
                const ff = (app.globalData && app.globalData.flags) || {};
                const cy = Math.max(1, Math.round(Number(ff.cycle) || 1));
                if (cy <= 1) return '';
                const sc = R.cycleMod.scaleOf(cy);
                return '第 ' + cy + ' 周目 · 难度 ×' + sc.toFixed(2);
              })(),
              note: this.seasonNote()
            }
          });
          return;
        }
      }
      const f = (app.globalData && app.globalData.flags) || {};
      const lend = Math.max(0, Number(f.lend) || 0);
      const lentTotal = Math.max(0, Number(f.lentTotal) || 0) + lend;
      if (n < R.lastNight()) {
        try { K.clearAllHard(); } catch (e) {}
        const chapterSave = {
          picked: f.picked || '', chapterDone: true,
          night: n + 1, lend: 0, lentTotal: lentTotal
        };
        if (R.chapterOf(n).ch === 1) chapterSave.cash = 600;
        try { app.save(chapterSave); } catch (e) {}
        const goNext = function () {
          if (R.isChapterStart(n + 1)) {
            wx.redirectTo({ url: '/pkgGame/pages/day/day?n=' + (n + 1) });
          } else {
            wx.redirectTo({ url: '/pkgGame/pages/duel/duel?n=' + (n + 1) });
          }
        };
        if (R.isChapterEnd(n)) {
          this.setData({ transFx: true });
          setTimeout(goNext, 380);
        } else {
          goNext();
        }
        return;
      }
      try { CR.reset(); } catch (e) {}
      try { K.clearAllHard(); } catch (e) {}
      const f2 = (app.globalData && app.globalData.flags) || {};
      const cyc = R.cycleMod.patchForNewCycle(f2);
      cyc.picked = '';
      cyc.chapterDone = true;
      cyc.lentTotal = Math.max(0, Number(f2.lentTotal) || 0) + Math.max(0, Number(f2.lend) || 0);
      cyc.seed = R.newSeed();
      try { app.save(cyc); } catch (e) {}
      try { ACH.unlock(['ng-2']); } catch (e) {}
      wx.redirectTo({ url: '/pkgGame/pages/duel/duel?n=1' });
      return;
    }
    const f = (app.globalData && app.globalData.flags) || {};
    const nextSave = { night: this.S.night + 1, picked: f.picked || '' };
    try { app.save(nextSave); } catch (e) {}
    if (R.isChapterStart(n + 1)) {
      wx.redirectTo({ url: '/pkgGame/pages/day/day?n=' + (n + 1) });
    } else {
      wx.redirectTo({ url: '/pkgGame/pages/duel/duel?n=' + (n + 1) });
    }
  },

  onVoice() {
    const next = !this.data.voiceOn;
    V.setOn(next);
    if (!next) V.stop();
    else if (this.data.phase === 'dialog') this.say(this.data.dlgIdx);
    this.setData({ voiceOn: next });
    try { wx.vibrateShort({ type: 'light' }); } catch (e) {}
  },

  onTextSpeed() {
    const v = OPT.next();
    this.setData({ textSpeedIdx: v.idx, textSpeedLabel: v.label });
    SFX.play('tap');
    if (!this.data.dlgDone && this.data.dlgText) {
      const cur = this.data.dlgList[this.data.dlgIdx];
      if (cur) this.typeLine(cur.tx, 0);
    }
    try { wx.vibrateShort({ type: 'light' }); } catch (e) {}
  },

  onLogToggle() {
    const open = !this.data.logOpen;
    this.setData({ logOpen: open, dlgLog: open ? OPT.all() : [] });
    SFX.play('tap');
  },

  onLogClose() {
    this.setData({ logOpen: false, dlgLog: [] });
  },

  noop() {},

  onSfxVol(e) {
    const n = Number(e.currentTarget.dataset.n) || 0;
    const v = SFX.set(n * 10);
    this.setData({ sfxVol: v, volLevel: Math.round(v / 10) });
    SFX.play('tap');
  },

  onAgain() {
    this.dead = true;
    try { app.save({ seed: R.newSeed() }); } catch (e) {}
    wx.redirectTo({ url: '/pkgGame/pages/duel/duel?n=' + this.S.night });
  },

  endlessNext() {
    const n = this.S.night;
    this.markNightOnce();
    this._going = true;
    wx.redirectTo({ url: '/pkgGame/pages/duel/duel?n=' + (n + 1) + '&mode=endless&s=' + this.S.seed });
  },

  endlessExit() {
    this.markNightOnce();
    try {
      const f = (app.globalData && app.globalData.flags) || {};
      const PT = (f.playtime && typeof f.playtime === 'object') ? f.playtime : {};
      if (!this.data.endlessDead) {
        app.save({ playtime: Object.assign({}, PT, { mode: 'endless', endedBy: 'exit' }) });
      }
    } catch (e) {}
    wx.navigateBack({ delta: 1 });
  },

  onHome() {
    wx.navigateBack({ delta: 1 });
  },

  onTraps() {
    wx.navigateTo({ url: '/pages/traps/traps' });
  },

  onShareCard() { this.setData({ shareCardOn: true }); },
  onShareCardClose() { this.setData({ shareCardOn: false }); },
  skipLedger() {
    this._lgKilled = true;
    const t = this._lgTimers || [];
    t.forEach(clearTimeout);
    this._lgTimers = [];
    const rows = this._lgRows || [], net = this._lgNet || '';
    try { wx.setStorageSync('settleLedgerSeen', 1); } catch (e) {}
    this.setData({ lg: { show: false, n: rows.length, net: net, rows: rows } });
  },
  noop() {}
});

  module.exports = __pageConf;
});

__MP__.pages["pkgGame/pages/day/day"] = {
  wxml: "\n<view class=\"pg\">\n\n  <canvas type=\"2d\" id=\"scene\" class=\"scene\"></canvas>\n  <view class=\"sceneVeil\"></view>\n\n  \n  <view class=\"top\">\n    <view class=\"dayTx\">{{dayTx}}</view>\n    <view class=\"purseBox\">\n      \n      <image class=\"purseIc\" src=\"/img/ui23/chest-coin.png\" mode=\"aspectFit\"></image>\n      <text class=\"purseK\">柜子里</text>\n      <text class=\"purseV\">{{purse}}</text>\n      <text class=\"purseK\">文</text>\n    </view>\n  </view>\n\n  \n  <view class=\"slots\">\n    <view class=\"dots\">\n      <view wx:for=\"{{slotDots}}\" wx:key=\"index\" class=\"dot {{item ? 'on' : 'off'}}\"></view>\n    </view>\n    <view class=\"slotTx {{dark ? 'dark' : ''}}\">{{slotTx}}</view>\n  </view>\n\n  \n  <view class=\"momoBar\" wx:if=\"{{momo}}\" hover-class=\"momoDown\" bindtap=\"onMomoTap\">\n    <view class=\"momoIc\">墨</view>\n    <view class=\"momoTx\">\n      <text class=\"momoK\">墨墨</text>\n      <text class=\"momoAct\">{{momo.act}}</text>\n    </view>\n    <view class=\"momoDot\" wx:if=\"{{momo.hasGift}}\"></view>\n  </view>\n\n  \n  <view class=\"logTx\" wx:if=\"{{logTx}}\">{{logTx}}</view>\n\n  \n  <view class=\"acts\">\n    <view wx:for=\"{{acts}}\" wx:key=\"id\" class=\"act {{item.dis ? 'off' : ''}}\"\n          hover-class=\"{{item.dis ? '' : 'actDown'}}\" bindtap=\"onActTap\" data-id=\"{{item.id}}\">\n      \n      <image class=\"ai\" src=\"/img/ico-{{item.ic}}.png\" mode=\"aspectFit\"></image>\n      <view class=\"an\">{{item.n}}</view>\n      <view class=\"at\">{{item.tag}}</view>\n    </view>\n  </view>\n\n  \n  <view class=\"endBtn {{dark ? 'hot' : ''}}\" hover-class=\"endDown\" bindtap=\"onNight\">\n    <text wx:if=\"{{dark}}\">天 黑 了 · 入 夜</text>\n    <text wx:else>入 夜</text>\n  </view>\n\n  \n  <view class=\"tip\" wx:if=\"{{tip}}\">{{tip}}</view>\n\n  \n  <view class=\"mask\" wx:if=\"{{momoOpen}}\" bindtap=\"onMomoClose\"></view>\n  <view class=\"momoSheet\" wx:if=\"{{momoOpen && momo && momo.gift}}\">\n    <view class=\"msK\">它今天叼回来的</view>\n    <view class=\"msN\">{{momo.gift.n}}</view>\n    <view class=\"msTx\">{{momo.gift.tx}}</view>\n    <view class=\"msNote\">{{momo.gift.note}}</view>\n    <view class=\"msBtn\" bindtap=\"onMomoClose\">放回去</view>\n  </view>\n\n  \n  <view class=\"mask\" wx:if=\"{{detail}}\" bindtap=\"onCloseDetail\"></view>\n  <view class=\"sheet\" wx:if=\"{{detail}}\">\n    <view class=\"shTop\">\n      <view class=\"shN\">{{detail.n}}</view>\n      <view class=\"shTag\">{{detail.tag}}</view>\n    </view>\n\n    <block wx:if=\"{{!detail.pick}}\">\n      <view class=\"shD\">{{detail.d}}</view>\n      <view class=\"shWhy\">{{detail.why}}</view>\n      <view class=\"shBtns\">\n        <view class=\"shBtn ghost\" bindtap=\"onCloseDetail\">再想想</view>\n        <view class=\"shBtn\" bindtap=\"onDo\">就做这个</view>\n      </view>\n    </block>\n\n    <block wx:else>\n      <view class=\"shD\">买下的东西会一直留在铺子里，这一章结束也不搬走。</view>\n      <view class=\"home\">\n        <view wx:for=\"{{homeList}}\" wx:key=\"id\"\n              class=\"hi {{item.got ? 'got' : ''}} {{item.can ? 'can' : 'no'}}\"\n              hover-class=\"{{item.can ? 'hiDown' : ''}}\"\n              bindtap=\"onBuild\" data-id=\"{{item.id}}\">\n          <view class=\"hiTop\">\n            <text class=\"hiN\">{{item.n}}</text>\n            <text class=\"hiP\" wx:if=\"{{!item.got}}\">{{item.price}} 文</text>\n            <text class=\"hiP got\" wx:else>已在铺子里</text>\n          </view>\n          <view class=\"hiEff\">{{item.eff}}</view>\n          <view class=\"hiD\">{{item.d}}</view>\n          <view class=\"hiShort\" wx:if=\"{{!item.got && item.short > 0}}\">还差 {{item.short}} 文</view>\n        </view>\n      </view>\n      <view class=\"shBtns\">\n        <view class=\"shBtn ghost\" bindtap=\"onCloseDetail\">不买了</view>\n      </view>\n    </block>\n  </view>\n\n</view>\n",
  wxss: " \r\n\r\n.pg {\r\n  position: relative;\r\n  width: 100vw;\r\n  height: 100vh;\r\n  overflow: hidden;\r\n  display: flex;\r\n  flex-direction: column;\r\n  background: var(--ink);\r\n  color: var(--paper);\r\n}\r\n\r\n \r\n.scene {\r\n  display: block;\r\n  width: 100%;\r\n  height: 615rpx;       \r\n  flex: none;\r\n}\r\n\r\n \r\n.sceneVeil {\r\n  position: absolute;\r\n  left: 0;\r\n  top: 0;\r\n  width: 100%;\r\n  height: 615rpx;\r\n  pointer-events: none;\r\n  background: linear-gradient(180deg,\r\n    rgba(23,19,15,0.86) 0%,\r\n    rgba(23,19,15,0) 16%,\r\n    rgba(23,19,15,0) 72%,\r\n    rgba(23,19,15,0.92) 100%);\r\n}\r\n\r\n \r\n.top {\r\n  position: absolute;\r\n  left: 0;\r\n  top: 0;\r\n  width: 100%;\r\n  z-index: 3;\r\n  display: flex;\r\n  align-items: baseline;\r\n  justify-content: space-between;\r\n  padding: calc(env(safe-area-inset-top) + 20rpx) 32rpx 0;\r\n}\r\n\r\n.dayTx {\r\n  font-size: 28rpx;\r\n  font-weight: 700;\r\n  letter-spacing: 1rpx;\r\n  color: var(--paper);\r\n}\r\n\r\n.purseBox {\r\n  display: flex;\r\n  align-items: center;    \r\n  padding: 4rpx 14rpx;\r\n  background: rgba(23,19,15,0.62);\r\n  border: 2rpx solid rgba(216,174,85,0.5);\r\n}\r\n\r\n \r\n.purseIc {\r\n  width: 34rpx;\r\n  height: 34rpx;\r\n  margin-right: 8rpx;\r\n  flex: none;\r\n}\r\n\r\n.purseK {\r\n  font-size: 24rpx;\r\n  color: var(--paper2);\r\n  letter-spacing: 1rpx;\r\n}\r\n\r\n.purseV {\r\n  margin: 0 6rpx;\r\n  font-size: 28rpx;\r\n  font-weight: 700;\r\n  color: var(--gold2);\r\n}\r\n\r\n \r\n.slots {\r\n  position: relative;\r\n  z-index: 3;\r\n  display: flex;\r\n  align-items: center;\r\n  padding: 14rpx 32rpx 0;\r\n}\r\n\r\n.dots {\r\n  display: flex;\r\n  align-items: center;\r\n  margin-right: 16rpx;\r\n}\r\n\r\n.dot {\r\n  width: 16rpx;\r\n  height: 16rpx;\r\n  margin-right: 10rpx;\r\n  border: 3rpx solid var(--ink);\r\n}\r\n\r\n.dot.on {\r\n  background: var(--gold2);\r\n  box-shadow: none;\r\n}\r\n\r\n.dot.off {\r\n  background: var(--ink2);\r\n}\r\n\r\n.dot:last-child { margin-right: 0; }\r\n\r\n.slotTx {\r\n  font-size: 24rpx;\r\n  color: var(--paper2);\r\n  letter-spacing: 1rpx;\r\n}\r\n\r\n.slotTx.dark {\r\n  color: var(--gold2);\r\n  font-weight: 700;\r\n}\r\n\r\n \r\n.momoBar {\r\n  position: relative;\r\n  z-index: 3;\r\n  display: flex;\r\n  align-items: center;\r\n  margin: 10rpx 28rpx 0;\r\n  padding: 12rpx 16rpx;\r\n  background: var(--ink2);\r\n  border-left: 5rpx solid var(--muted);\r\n}\r\n\r\n.momoDown {\r\n  background: var(--ink2);\r\n}\r\n\r\n \r\n.momoIc {\r\n  flex: none;\r\n  width: 40rpx;\r\n  height: 40rpx;\r\n  margin-right: 14rpx;\r\n  font-size: 24rpx;\r\n  line-height: 1.35;\r\n  text-align: center;\r\n  color: var(--paper);\r\n  background: var(--red);\r\n}\r\n\r\n.momoTx {\r\n  flex: 1;\r\n  min-width: 0;\r\n}\r\n\r\n.momoK {\r\n  display: inline-block;\r\n  margin-right: 10rpx;\r\n  font-size: 24rpx;\r\n  color: var(--gold2);\r\n  letter-spacing: 1rpx;\r\n}\r\n\r\n.momoAct {\r\n  font-size: 24rpx;\r\n  line-height: 1.6;\r\n  color: var(--paper3);\r\n}\r\n\r\n \r\n.momoDot {\r\n  flex: none;\r\n  width: 10rpx;\r\n  height: 10rpx;\r\n  margin-left: 12rpx;\r\n  background: var(--gold2);\r\n}\r\n\r\n \r\n.momoSheet {\r\n  position: fixed;\r\n  z-index: 40;\r\n  left: 36rpx;\r\n  right: 36rpx;\r\n   \r\n  bottom: 0;\r\n  padding: 30rpx 30rpx 40rpx;\r\n  background: var(--ink2);\r\n  border: 2rpx solid var(--line);\r\n  border-bottom: 0;\r\n}\r\n\r\n.msK {\r\n  font-size: 24rpx;\r\n  color: var(--muted);\r\n  letter-spacing: 1rpx;\r\n}\r\n\r\n.msN {\r\n  margin-top: 12rpx;\r\n  font-size: 32rpx;\r\n  color: var(--paper);\r\n}\r\n\r\n.msTx {\r\n  margin-top: 16rpx;\r\n  font-size: 24rpx;\r\n  line-height: 1.6;\r\n  color: var(--paper2);\r\n}\r\n\r\n \r\n.msNote {\r\n  margin-top: 14rpx;\r\n  padding-top: 14rpx;\r\n  border-top: 2rpx solid var(--ink2);\r\n  font-size: 24rpx;\r\n  line-height: 1.6;\r\n  color: var(--muted);\r\n}\r\n\r\n.msBtn {\r\n  margin-top: 22rpx;\r\n  padding: 16rpx 0;\r\n  text-align: center;\r\n  font-size: 24rpx;\r\n  color: var(--paper);\r\n  background: var(--ink2);\r\n}\r\n\r\n.logTx {\r\n  position: relative;\r\n  z-index: 3;\r\n  padding: 8rpx 32rpx 0;\r\n  font-size: 24rpx;\r\n  line-height: 1.6;\r\n  color: var(--muted);\r\n}\r\n\r\n \r\n.acts {\r\n  position: relative;\r\n  z-index: 3;\r\n  flex: 1;\r\n   \r\n  min-height: 0;\r\n  padding: 16rpx 24rpx 0;\r\n  overflow: hidden;    \r\n}\r\n\r\n.act {\r\n  position: relative;   \r\n  float: left;\r\n  width: 48%;\r\n  margin-right: 4%;\r\n  height: 172rpx;\r\n  margin-bottom: 16rpx;\r\n  padding: 18rpx 20rpx;\r\n  display: flex;\r\n  flex-direction: column;\r\n  justify-content: space-between;\r\n  background: linear-gradient(180deg, var(--ink2) 0%, var(--ink2) 100%);\r\n  border: 4rpx solid var(--ink);\r\n  box-shadow: none;\r\n}\r\n\r\n.act:nth-child(even) { margin-right: 0; }\r\n\r\n \r\n.ai {\r\n  position: absolute;\r\n  right: 16rpx;\r\n  top: 18rpx;\r\n  width: 56rpx;\r\n  height: 56rpx;\r\n  opacity: 0.92;\r\n  pointer-events: none;\r\n}\r\n\r\n.actDown {\r\n  transform: translateY(5rpx);\r\n  box-shadow: none;\r\n  background: var(--ink3);\r\n}\r\n\r\n.act.off {\r\n  opacity: 0.42;\r\n}\r\n\r\n.an {\r\n  font-size: 28rpx;\r\n  font-weight: 700;\r\n  color: var(--paper);\r\n  line-height: 1.35;\r\n}\r\n\r\n.at {\r\n  font-size: 24rpx;\r\n  color: var(--paper3);\r\n  letter-spacing: 1rpx;\r\n}\r\n\r\n \r\n.endBtn {\r\n  position: relative;\r\n  z-index: 3;\r\n  flex: none;\r\n  margin: 6rpx 24rpx calc(env(safe-area-inset-bottom) + 20rpx);\r\n  height: 104rpx;\r\n  display: flex;\r\n  align-items: center;\r\n  justify-content: center;\r\n  font-size: 28rpx;\r\n  font-weight: 700;\r\n  letter-spacing: 1rpx;\r\n  color: var(--paper2);\r\n  background: var(--ink2);\r\n  border: 4rpx solid var(--ink);\r\n  box-shadow: none;\r\n}\r\n\r\n \r\n.endBtn.hot {\r\n  color: var(--ink2);\r\n  background: var(--gold2);\r\n  border-color: var(--ink);\r\n  box-shadow: none;\r\n}\r\n\r\n.endDown {\r\n  transform: translateY(5rpx);\r\n  box-shadow: none;\r\n}\r\n\r\n \r\n.tip {\r\n  position: absolute;\r\n  left: 32rpx;\r\n  right: 32rpx;\r\n  bottom: calc(env(safe-area-inset-bottom) + 132rpx);\r\n  z-index: 6;\r\n  padding: 14rpx 20rpx;\r\n  font-size: 24rpx;\r\n  line-height: 1.6;\r\n  color: var(--paper);\r\n  background: rgba(23,19,15,0.94);\r\n  border-left: 6rpx solid var(--gold2);\r\n  animation: tipIn 0.22s ease-out;\r\n}\r\n\r\n@keyframes tipIn {\r\n  from { opacity: 0; transform: translateY(8rpx); }\r\n  to { opacity: 1; transform: translateY(0); }\r\n}\r\n\r\n \r\n.mask {\r\n  position: fixed;\r\n  left: 0;\r\n  top: 0;\r\n  right: 0;\r\n  bottom: 0;\r\n  z-index: 20;\r\n  background: rgba(23,19,15,0.62);\r\n}\r\n\r\n.sheet {\r\n  position: fixed;\r\n  left: 0;\r\n  right: 0;\r\n  bottom: 0;\r\n  z-index: 21;\r\n  max-height: 78vh;\r\n  overflow-y: auto;\r\n  padding: 28rpx 32rpx calc(env(safe-area-inset-bottom) + 28rpx);\r\n  background: var(--ink2);\r\n  border-top: 6rpx solid var(--gold2);\r\n  box-shadow: none;\r\n  animation: sheetUp 0.2s ease-out;\r\n}\r\n\r\n@keyframes sheetUp {\r\n  from { transform: translateY(40rpx); opacity: 0; }\r\n  to { transform: translateY(0); opacity: 1; }\r\n}\r\n\r\n.shTop {\r\n  display: flex;\r\n  align-items: baseline;\r\n  justify-content: space-between;\r\n  padding-bottom: 16rpx;\r\n  border-bottom: 2rpx solid var(--ink3);\r\n}\r\n\r\n.shN {\r\n  font-size: 32rpx;\r\n  font-weight: 700;\r\n  color: var(--paper);\r\n  letter-spacing: 1rpx;\r\n}\r\n\r\n.shTag {\r\n  font-size: 24rpx;\r\n  color: var(--gold2);\r\n}\r\n\r\n.shD {\r\n  padding-top: 18rpx;\r\n  font-size: 28rpx;\r\n  line-height: 1.6;\r\n  color: var(--paper2);\r\n}\r\n\r\n.shWhy {\r\n  margin-top: 14rpx;\r\n  padding: 12rpx 16rpx;\r\n  font-size: 24rpx;\r\n  line-height: 1.6;\r\n  color: var(--gold2);\r\n  background: rgba(216,174,85,0.10);\r\n  border-left: 5rpx solid var(--gold2);\r\n}\r\n\r\n.shBtns {\r\n  display: flex;\r\n  margin-top: 24rpx;\r\n}\r\n\r\n.shBtn {\r\n  flex: 1;\r\n  height: 92rpx;\r\n  display: flex;\r\n  align-items: center;\r\n  justify-content: center;\r\n  font-size: 28rpx;\r\n  font-weight: 700;\r\n  letter-spacing: 1rpx;\r\n  color: var(--ink2);\r\n  background: var(--gold2);\r\n  border: 4rpx solid var(--ink);\r\n  box-shadow: none;\r\n}\r\n\r\n.shBtn.ghost {\r\n  margin-right: 16rpx;\r\n  color: var(--paper2);\r\n  background: var(--ink2);\r\n}\r\n\r\n.shBtn:active {\r\n  transform: translateY(4rpx);\r\n  box-shadow: none;\r\n}\r\n\r\n \r\n.home {\r\n  padding-top: 16rpx;\r\n}\r\n\r\n.hi {\r\n  margin-bottom: 14rpx;\r\n  padding: 18rpx;\r\n  background: var(--ink2);\r\n  border: 3rpx solid var(--ink2);\r\n}\r\n\r\n.hi.can {\r\n  border-color: var(--gold2);\r\n  box-shadow: none;\r\n}\r\n\r\n.hi.got {\r\n  opacity: 0.55;\r\n}\r\n\r\n.hiDown {\r\n  transform: translateY(4rpx);\r\n}\r\n\r\n.hiTop {\r\n  display: flex;\r\n  align-items: baseline;\r\n  justify-content: space-between;\r\n}\r\n\r\n.hiN {\r\n  font-size: 28rpx;\r\n  font-weight: 700;\r\n  color: var(--paper);\r\n}\r\n\r\n.hiP {\r\n  font-size: 24rpx;\r\n  font-weight: 700;\r\n  color: var(--gold2);\r\n}\r\n\r\n.hiP.got {\r\n  font-size: 24rpx;\r\n  font-weight: 500;\r\n  color: var(--muted);\r\n}\r\n\r\n.hiEff {\r\n  margin-top: 6rpx;\r\n  font-size: 24rpx;\r\n  color: var(--green2);\r\n  line-height: 1.35;\r\n}\r\n\r\n.hiD {\r\n  margin-top: 6rpx;\r\n  font-size: 24rpx;\r\n  line-height: 1.6;\r\n  color: var(--muted);\r\n}\r\n\r\n.hiShort {\r\n  margin-top: 8rpx;\r\n  font-size: 24rpx;\r\n  color: var(--red2);\r\n}\r\n",
  json: {"navigationStyle":"custom","backgroundColor":"#1a1108","disableScroll":true},
  conf: null
};
__def("pkgGame/pages/day/day", function(module, exports, require){
  var __pageConf = null;
  var Page = function(c){ __pageConf = c; };
  var Component = function(c){ __pageConf = c; };
  const DAY = require('lib/day');
const ART = require('lib/dayart');
const P = require('lib/purse');
const V = require('lib/voice');
const MOMO = require('lib/momo');
const R = require('lib/rules');
const app = getApp();

function tagOf(a, opt) {
  opt = opt || {};
  if (a.id === 'open') return '+' + (opt.cash || a.cash) + ' 文 · 进抽屉';
  if (a.id === 'stock') return '−' + a.cost + ' · 下夜多 1 张';
  if (a.id === 'fix') return '买一件家当';
  if (a.id === 'ask') return '下夜不用问就看得见';
  if (a.id === 'sit') return '不给数值';
  return '';
}

Page({
  data: {
    night: 2,
    dayNo: 1,
    dayTx: '第二天',
    slots: 3,
    slotDots: [1, 1, 1],
    slotTx: '清晨 · 还有三个时辰',
    purse: 0,
    acts: [],
    detail: null,       /* 点开哪一件事 */
    homeList: [],       /* 修整铺子里要买的家当 */
    cashGain: 0,
    drawGain: 0,
    revealGain: 0,
    logTx: '',
    dark: false,        /* 天黑了：只剩下入夜 */
    tip: '',
    momo: null,
    momoOpen: false
  },

  _later(fn, ms) {
    const id = setTimeout(() => { if (!this.dead) fn(); }, ms);
    if (!this._ts) this._ts = [];
    this._ts.push(id);
    return id;
  },

  onLoad(q) {
    const night = Number((q && q.n) || 2);
    if (!R.isChapterStart(night)) {
      wx.redirectTo({ url: '/pkgGame/pages/duel/duel?n=' + night });
      return;
    }
    this.st = DAY.begin(night);
    DAY.newDay();
    let momo = null;
    try {
      const seed = (night - 1) * 7717 + 13;
      let st = seed >>> 0;
      const rnd = () => {
        st = (st * 1664525 + 1013904223) >>> 0;
        return st / 4294967296;
      };
      const g = MOMO.giftOf(night - 1, rnd);
      const idle = MOMO.idleAt(0);
      this._gift = g || null;
      momo = { act: idle.act, gift: g, hasGift: !!g.got };
    } catch (e) { this._gift = null; momo = null; }
    this.setData({
      night: night,
      dayNo: this.st.dayNo,
      dayTx: this.dayName(this.st.dayNo),
      slotTx: this.slotTx(),
      momo: momo
    });
    this.refresh();
  },

  onReady() {
    const q = wx.createSelectorQuery().in(this);
    q.select('#scene').fields({ node: true, size: true }).exec((res) => {
      const it = res && res[0];
      if (!it || !it.node) return;
      let dpr = 2;
      try {
        const w = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
        dpr = (w && w.pixelRatio) || 2;
      } catch (e) { dpr = 2; }

      const node = it.node;
      const cssW = it.size.width;
      const cssH = it.size.height;
      const d = Math.max(1, Math.min(3, dpr || 1));
      node.width = Math.round(cssW * d);
      node.height = Math.round(cssH * d);
      const ctx = node.getContext('2d');
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      this.cv = { node: node, ctx: ctx, w: cssW, h: cssH, d: d };

      const wide = cssW / Math.max(1, cssH) > 1.4;
      this.space = wide
        ? { wide: true, DW: ART.WDW, DH: ART.WDH }
        : { wide: false, DW: ART.DW, DH: ART.DH };

      const img = wx.createImage();
      img.onload = () => { this.bg = img; this.loop(); };
      img.onerror = () => { this.bg = null; this.loop(); };
      img.src = wide ? '/img/bg-shop-wide.jpg' : '/img/bg-shop.jpg';

      this.t0 = Date.now();
    });
  },

  onUnload() {
    this.dead = true;
    clearTimeout(this._raf);
    if (this._ts && this._ts.length) {
      for (let i = 0; i < this._ts.length; i++) clearTimeout(this._ts[i]);
      this._ts.length = 0;
    }
    V.stop();
  },

  loop() {
    if (this.dead || !this.cv) return;
    const c = this.cv;
    const g = c.ctx;
    const t = Date.now() - this.t0;

    g.setTransform(c.d, 0, 0, c.d, 0, 0);
    g.clearRect(0, 0, c.w, c.h);

    const sp = this.space || { wide: false, DW: ART.DW, DH: ART.DH };
    const s = Math.max(c.w / sp.DW, c.h / sp.DH);
    const dw = sp.DW * s;
    const dh = sp.DH * s;
    const dx = (c.w - dw) / 2;
    const dy = (c.h - dh) / 2;

    g.save();
    g.translate(dx, dy);
    g.scale(s, s);
    if (this.bg) {
      g.drawImage(this.bg, 0, 0, sp.DW, sp.DH);
    } else {
      g.fillStyle = '#2a1c12';
      g.fillRect(0, 0, sp.DW, sp.DH);
    }
    ART.drawDay(g, sp.DW, sp.DH, {
      t: t,
      home: DAY.load().items,
      wide: sp.wide
    });
    g.restore();

    this._raf = this._later(() => this.loop(), 60);
  },

  dayName(n) {
    return DAY.dayLabel(n);
  },

  slotTx() {
    const left = this.st ? this.st.slots : 0;
    const used = this.st ? this.st.used : 0;
    if (left <= 0) return '天黑了';
    const name = DAY.SLOT_NAME[Math.min(2, used)] || '黄昏';
    return name + ' · 还有' + ['一', '两', '三'][left - 1] + '个时辰';
  },

  refresh() {
    const st = this.st;
    const items = DAY.load().items;
    const chair = items.indexOf('chairs') >= 0;
    const purse = (function () { try { return P.get(); } catch (e) { return 0; } })();

    const acts = DAY.ACTS.map((a) => {
      let dis = false;
      if (st.slots <= 0) dis = true;
      if ((a.id === 'ask' || a.id === 'sit') && st.log.indexOf(a.id) >= 0) dis = true;
      if (a.id === 'stock' && purse < a.cost) dis = true;
      const cash = a.id === 'open' ? Math.round(a.cash * (chair ? 1.5 : 1)) : 0;
      return {
        id: a.id, n: a.n, brief: a.brief, why: a.why,
        ic: a.ic,
        tag: tagOf(a, { cash: cash }),
        dis: dis
      };
    });

    const dots = [];
    for (let i = 0; i < DAY.SLOTS; i++) dots.push(i < st.slots ? 1 : 0);

    this.setData({
      slots: st.slots,
      slotDots: dots,
      slotTx: this.slotTx(),
      purse: purse,
      acts: acts,
      homeList: DAY.HOME.map((h) => ({
        id: h.id, n: h.n, price: h.price, eff: h.eff, d: h.d,
        got: items.indexOf(h.id) >= 0,
        can: items.indexOf(h.id) < 0 && purse >= h.price && st.slots > 0,
        short: Math.max(0, h.price - purse)
      })),
      cashGain: st.cashGain,
      drawGain: st.drawGain,
      revealGain: st.revealGain,
      dark: st.slots <= 0,
      logTx: this.logTx(),
      momo: this.momoNow(st)
    });
  },

  momoNow(st) {
    if (!this._gift && !this.data.momo) return null;
    let idle = null;
    try { idle = MOMO.idleAt(st.used); } catch (e) { idle = null; }
    const g = this._gift || (this.data.momo && this.data.momo.gift) || null;
    return {
      act: idle ? idle.act : '',
      gift: g,
      hasGift: !!(g && g.got)
    };
  },

  onMomoTap() {
    if (!this.data.momo) return;
    try { wx.vibrateShort({ type: 'light' }); } catch (e) {}
    this.setData({ momoOpen: !this.data.momoOpen });
  },

  onMomoClose() { this.setData({ momoOpen: false }); },

  logTx() {
    const st = this.st;
    if (!st || !st.log.length) return '';
    const names = {
      open: '开了门', stock: '挑了豆子', ask: '去街口听了半天', sit: '陪人坐了一会儿'
    };
    const out = st.log.map((id) => {
      if (id.indexOf('fix:') === 0) {
        const h = DAY.HOME.filter((x) => x.id === id.slice(4))[0];
        return '添了' + (h ? h.n : '一件东西');
      }
      return names[id] || id;
    });
    return '今天：' + out.join(' · ');
  },

  onActTap(e) {
    const id = e.currentTarget.dataset.id;
    if (!id) return;
    const s = this.data.acts.filter((a) => a.id === id)[0];
    if (!s) return;
    if (s.dis) {
      try { wx.vibrateShort({ type: 'light' }); } catch (err) {}
      let why = '今天做不了了。';
      if (this.st.slots <= 0) why = '天黑了。';
      else if (id === 'stock') why = '柜子里的钱不够。';
      else if (id === 'ask' || id === 'sit') why = '这件事今天已经做过了。';
      try { wx.showToast({ title: why, icon: 'none' }); } catch (err) {}
      return;
    }
    const a = DAY.ACTS.filter((x) => x.id === id)[0];
    this.setData({
      detail: {
        id: a.id, n: a.n, d: a.d, why: a.why, tag: s.tag,
        isFix: a.id === 'fix'
      }
    });
    try { wx.vibrateShort({ type: 'light' }); } catch (err) {}
  },

  onCloseDetail() { this.setData({ detail: null }); },

  onDo() {
    const d = this.data.detail;
    if (!d) return;
    if (d.isFix) {
      this.setData({ detail: Object.assign({}, d, { isFix: false, pick: true }) });
      return;
    }
    const r = DAY.doAct(this.st, d.id);
    if (!r.ok) {
      try { wx.showToast({ title: r.why, icon: 'none' }); } catch (e) {}
      return;
    }
    if (r.cost > 0) {
      const t = P.take(r.cost);
      if (!t.ok) {
        this.st.slots += 1; this.st.used -= 1; this.st.log.pop();
        try { wx.showToast({ title: '柜子里的钱不够。', icon: 'none' }); } catch (e) {}
        return;
      }
    }
    this.setData({ detail: null });
    this.refresh();
    this.flashAct(r);
  },

  flashAct(r) {
    let tx = '';
    if (r.cash) tx = '抽屉里多了 ' + r.cash + ' 文。';
    else if (r.draw) tx = '豆子挑好了。明晚手上多一张牌。';
    else if (r.reveal) tx = '听到了几句。明晚一摆招，你看得见它算哪一笔。';
    else if (r.rel) tx = '水烧开了。有人坐下来，没说什么。';
    if (tx) this.setData({ tip: tx });
    if (tx) this._later(() => { if (!this.dead) this.setData({ tip: '' }); }, 3200);
    try { wx.vibrateShort({ type: 'medium' }); } catch (e) {}
  },

  onBuild(e) {
    const id = e.currentTarget.dataset.id;
    if (!id) return;
    const h = DAY.HOME.filter((x) => x.id === id)[0];
    if (!h) return;
    if (this.st.slots <= 0) {
      try { wx.showToast({ title: '天黑了。', icon: 'none' }); } catch (err) {}
      return;
    }
    if (DAY.has(id)) {
      try { wx.showToast({ title: '这件已经在铺子里了。', icon: 'none' }); } catch (err) {}
      return;
    }
    const t = P.take(h.price);
    if (!t.ok) {
      try { wx.showToast({ title: '柜子里还差 ' + (h.price - P.get()) + ' 文。', icon: 'none' }); } catch (err) {}
      return;
    }
    const r = DAY.doFix(this.st, id);
    if (!r.ok) {
      try { P.add(h.price); } catch (err) {}
      try { wx.showToast({ title: r.why, icon: 'none' }); } catch (err) {}
      return;
    }
    this.setData({ detail: null, tip: h.n + ' 留在了铺子里。这句话不是今天能算清的。' });
    this.refresh();
    this._later(() => { if (!this.dead) this.setData({ tip: '' }); }, 3600);
    try { wx.vibrateShort({ type: 'heavy' }); } catch (err) {}
  },

  onNight() {
    const st = this.st;
    const f = (app.globalData && app.globalData.flags) || {};
    const cash0 = typeof f.cash === 'number' ? f.cash : 8000;
    const patch = { night: st.night };
    if (st.cashGain > 0) patch.cash = cash0 + st.cashGain;
    if (st.drawGain > 0) patch.dayDraw = Math.max(Number(f.dayDraw) || 0, st.drawGain);
    if (st.revealGain > 0) patch.dayReveal = Math.max(Number(f.dayReveal) || 0, st.revealGain);
    try { app.save(patch); } catch (e) {}

    this.dead = true;
    wx.redirectTo({ url: '/pkgGame/pages/duel/duel?n=' + st.night });
  },

  onVoice() {
    const next = !V.isOn();
    V.setOn(next);
    this.setData({ voiceOn: next });
  }
});

  module.exports = __pageConf;
});

window.__MP__.appWxss = " \r\n\r\n \r\n@font-face {\r\n  font-family: \"FusionPixel\";\r\n  src: url(\"../mp/fonts/fusion-pixel-12px-cn.woff2\") format(\"woff2\"),\r\n       url(\"../mp/fonts/fusion-pixel-12px-cn.ttf\") format(\"truetype\");\r\n  font-weight: normal;\r\n  font-style: normal;\r\n  font-display: swap;\r\n}\r\n\r\npage {\r\n  --ink: #17130F;       \r\n  --ink2: #23272B;      \r\n  --ink3: #3A3F44;      \r\n  --line: #5A6065;      \r\n  --paper: #F2E6CA;     \r\n  --paper2: #E0CBA4;    \r\n  --paper3: #C9C1B2;    \r\n  --gold: #B8892F;      \r\n  --gold2: #D8AE55;     \r\n  --red: #A6382B;       \r\n  --red2: #C25543;\r\n  --green: #4F7365;     \r\n  --green2: #8FB8A2;\r\n  --blue: #82A6B4;      \r\n  --muted: #8D9398;     \r\n  --muted2: #A9AFB4;    \r\n  background: var(--ink);\r\n  color: var(--paper);\r\n  font-family: \"FusionPixel\", \"PingFang SC\", \"Hiragino Sans GB\", \"Microsoft YaHei\", sans-serif;\r\n  -webkit-user-select: none;\r\n  user-select: none;\r\n  font-size: 32rpx;\r\n  line-height: 1.6;\r\n}\r\n\r\nview, text, image, canvas, button {\r\n  box-sizing: border-box;\r\n}\r\n\r\n \r\n.hard {\r\n  border: 4rpx solid var(--ink);\r\n  box-shadow: none;\r\n}\r\n\r\n.btn {\r\n  display: flex;\r\n  align-items: center;\r\n  justify-content: center;\r\n  height: 96rpx;\r\n  padding: 0 48rpx;\r\n  background: var(--gold);\r\n  color: var(--ink);\r\n  font-size: 32rpx;\r\n  font-weight: 700;\r\n  letter-spacing: 2rpx;\r\n  border: 4rpx solid var(--ink);\r\n  box-shadow: none;\r\n  border-radius: 0;\r\n  transition: transform .12s ease-out;\r\n}\r\n.btn.gray {\r\n  background: var(--ink3);\r\n  color: var(--paper3);\r\n  box-shadow: none;\r\n  border-color: var(--ink);\r\n}\r\n.btn.off {\r\n  background: var(--ink3);\r\n  color: var(--muted);\r\n  box-shadow: none;\r\n  opacity: .6;\r\n}\r\n.btn:active, .btn.hover {\r\n  transform: translateY(2px);\r\n  box-shadow: 0 4rpx 0 var(--ink);\r\n}\r\n\r\n \r\n.kicker {\r\n  font-size: 24rpx;\r\n  letter-spacing: 4rpx;\r\n  color: var(--gold2);\r\n  text-align: center;\r\n}\r\n\r\n \r\n.paperbox {\r\n  background: var(--ink2);\r\n  border: 4rpx solid var(--ink);\r\n  box-shadow: none;\r\n  padding: 32rpx;\r\n}\r\n\r\n.scrollhide::-webkit-scrollbar { display: none; }\r\n";

__MP__.req = __req;
__MP__.loadApp = function () { return __req('app'); };
__MP__.loadPage = function (id) { return __req(id); };
window.__MP_READY__ = true;
