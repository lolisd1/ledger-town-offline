# 音效授权与来源（mp/pkgGame/assets/audio）

## 结论

本目录 8 个音效全部来自 **Kenney RPG Audio**，授权 **CC0 1.0（公有领域）**，
可商用、可修改、可不署名。原始授权全文见同目录 `LICENSE-kenney-cc0.txt`。

- 素材包：Kenney · *RPG Audio*（RPG sounds by Kenney Vleugels, www.kenney.nl）
- 包主页：<https://kenney.nl/assets/rpg-audio>
- 授权：CC0 1.0 — <http://creativecommons.org/publicdomain/zero/1.0/>
- 本地归档：`tools/audio-src/kenney.zip`（原始包，含 `license.txt`）
- 入库日期：2026-12-02

## 逐条对照（新名 ← 原始文件名）

| 用途 | 文件 | 原始文件（Kenney） | 时长档 | 体积 |
|---|---|---|---|---|
| 铜钱 | `coin.wav` | `OGG/handleCoins.ogg` | 短 | 81 KB |
| 翻页 | `page.wav` | `OGG/bookFlip3.ogg` | 短 | 22 KB |
| 盖章 | `stamp.wav` | `OGG/chop.ogg` | 短 | 23 KB |
| 算盘 | `abacus.wav` | `OGG/handleCoins2.ogg` | 短 | 32 KB |
| 连账 | `chain.wav` | `OGG/metalLatch.ogg` | 短 | 25 KB |
| 坏账 | `baddebt.wav` | `OGG/doorClose_2.ogg` | 短 | 59 KB |
| 按钮 | `button.wav` | `OGG/metalClick.ogg` | 短 | 43 KB |
| 章末 | `chapter.wav` | `OGG/bookClose.ogg` | 短 | 22 KB |

合计 308 KB。

## 处理说明（只做格式统一，不做音色改写）

原包为 44.1 kHz / OGG（小程序 iOS 不支持 ogg），统一转成：

- 采样率 48000 Hz、单声道、16 bit PCM（与 `mp/sfx/` 既有音效同一规格）
- 峰值归一化到 **−3 dBFS**（`ffmpeg volumedetect` 实测后 `volume=<gain>dB`）
- 不裁剪、不加混响、不做 EQ，保留原始音色

复现命令：

```bash
ffmpeg -i handleCoins.ogg -af "volume=-3dB" -ar 48000 -ac 1 -c:a pcm_s16le coin.wav
```

## 接线状态

**已落盘，未接线。** 现有战斗音效由 `mp/lib/sfx.js` 统一管理（`tap/break/hit/block/draw/bet/win/lose/settle`
九个事件 → `/sfx/*.wav`），本目录是叙事/界面用的**音色库**，事件绑定留给音频线在
`sfx.js` 或页面里按下列建议接入：

| 建议事件 | 文件 |
|---|---|
| 首次点击 / 通用按钮 | `button.wav` |
| 下注、进出铜钱 | `coin.wav` |
| 抽牌、翻账页 | `page.wav` |
| 结算盖章、成交 | `stamp.wav` |
| 拨算盘、逐项过账 | `abacus.wav` |
| 连账 / 连击 | `chain.wav` |
| 坏账 / 掉信誉 | `baddebt.wav` |
| 章末、合账 | `chapter.wav` |

> 按项目既有约定「素材线选定前不接线」：本文件只登记素材与授权，不改 `mp/lib/*` 的播放映射，
> 避免与门禁的 `licensed=4 / wired=4` 断言冲突。
