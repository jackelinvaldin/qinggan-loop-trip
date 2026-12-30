# 青甘小环线方案A

2027 年 1 月 11 日至 16 日，三个人、两位驾驶员，合肥往返西宁的冬季自驾行程。一张可以拖动、缩放的卡通三维沙盘，加上逐日行程、航班酒店租车信息、预算、注意事项、意外情况的应对办法和准备清单。

![沙盘](青甘小环线沙盘_方案A.jpg)

## 怎么看

下载 `index.html`，用浏览器打开就行，不用联网。

- 点日期看当天路线；点景点看时间、海拔、门票；点道路看路名、里程、路况。
- 遇到意外，点“意外”页里的方案B 或方案C，沙盘路线、日期条和计划表会一起换掉。共 52 种情况，每种两个方案；方案A 是原来的行程，随时能点回去。
- 沙盘上字太多，点右上角的“显示”，高速出入口、站点、路名、地名可以分开关掉，也可以一键全部隐藏。
- 手机上点沙盘右上角的“横屏看”，沙盘铺满整个屏幕，行程从右边拉出来看。
- 沙盘画到张掖、武威和贵德，共 79 个地标。橙、绿等彩色地名是会路过或停下的，深色小字是这次不去的，点开能看离路线多远。
- 高速公路是粗黑边，中间是实线，上高速、下高速的地方立了牌子；普通公路是细白边，中间是虚线。
- 带星的景点建议下车专门玩，其余路过看看就行。床的图标是当晚住的地方，点开看酒店。
- 山画高了，雪山拔得更多，路线跟着地形起伏；哪里高哪里低，顺序和真实一致。地标位置是示意，不能当导航用。
- 路况抄自青海省交通运输厅 2026 年 12 月 29 日的公告，不会自动更新，出发当天要再查。

## 改内容

| 文件 | 内容 |
|---|---|
| `src/data.js` | 行程、航班酒店租车、地标、预算、注意事项、意外情况 |
| `src/detail.js` | 道路路况、景点详情 |
| `src/plans.js` | 方案B、方案C：备选路线的道路、每天的日程、52 种情况各换成什么 |
| `src/scene.js` | 三维沙盘、缩放 |
| `src/ui.js`、`src/page.html` | 面板、标注、样式 |
| `src/land.js` | 地标脚下的地面：整平、染色，雪山和丹霞在地形上的形状 |
| `src/models.js` | 地标模型 |
| `src/geo.json` | 地形、贴图、路线坐标、高速区段 |

改完重新生成 `index.html`（要装 Python 的 `fonttools` 和 `brotli`，以及 npm 包 `@fontsource-variable/chiron-goround-tc`）：

```
npm install --no-save @fontsource-variable/chiron-goround-tc
python build.py src/geo.json src/vendor.js node_modules/@fontsource-variable/chiron-goround-tc
```

`tools/` 里是下载地形和路线、生成 `geo.json`、取路线和高速出入口（`routes.py`）、统一地形高度（`height.py`）、打包 three.js 用的脚本，平时用不到。

## 用到的数据和软件

- 路线：OSRM，地图数据 © OpenStreetMap 贡献者（ODbL）
- 地形：AWS Terrain Tiles（Mapzen terrarium）
- three.js（MIT）
- Chiron GoRound 字体（SIL Open Font License 1.1）
