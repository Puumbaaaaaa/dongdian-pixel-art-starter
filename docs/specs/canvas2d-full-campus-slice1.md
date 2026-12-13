# 原版斜 15° 全校纯 HTML5 Canvas 2D 引擎 · 切片 1（地表 + 跑道球场 + 湖泊 + 碰撞 + 主角漫步）

## 背景与问题

原版 `-1111`（`map-v19`）拥有完整的东电斜 15° 全校高精度骨架（`15840×8400` 世界像素 = `990×525` 格，52 栋真实斜交建筑轮廓、7 处穿行门洞、东西两区 400m 跑道、9 组球场与人工湖），但运行在笨重的 Phaser 3 打包脚本（2 MB `campus.js`）及多层补丁之上，美术色调不统一；而 `dongdian-v2` 拥有轻快的纯 HTML5 Canvas 2D 引擎与 *Chef RPG × Eastward × Sea of Stars* 顶级独立像素画风，但此前只做了简化的正交小地图。

本切片先在 `dongdian-v2` 仓库内建立 **纯 HTML5 Canvas 2D 驱动的原版斜 15° 全校地表与漫步闭环**，零 Phaser 依赖，严格 1:1 继承原版 `-1111` 地图框架、建筑占位碰撞、7 处门洞与跑道/球场几何，并全部用 `dongdian-v2` 美术母版重绘地表贴图（切片 2 再叠加 52 栋斜交 2.5D 精绘楼宇与树群，切片 3 再叠加四态光影）。

## 目标

- 将原版 `-1111` 的只读地图几何与底图数据（`campus.json`、`terrain.png`、`surface-detail-mask.png`）引入 `dongdian-v2/assets/map-v19/`，不修改也不拷贝任何 `_wip/` 文件。
- 实现纯函数与数据结构模块 `src/campus_world.js`：解析 `campus.json` 的 `990×525`（`15840×8400 px`）世界尺寸、52 栋建筑多边形轮廓、7 处可穿行门洞、19 个地标 POI、东西两区 400m 田径场与 9 组室外球场多边形，提供点在多边形内判定与严格复现原版占位（含 7 处门洞扣空、跑道/球场开放可走）的 `isWalkable(wx, wy)` 碰撞接口。
- 实现 `src/terrain_baker.js`：纯 Canvas 2D 的 `512×512` 懒加载分块地表烘焙器，读取 `terrain.png` + `surface-detail-mask.png` 并做全图连通域降噪（滤除 `< 300` 纹素路边假水渍与碎砖噪点）和双遍平滑轮廓，用 **`dongdian-v2` 独立像素画风**重绘全校地面：
  - 复古橄榄绿柔和草坪（`#5b8350 / #4e7648 / #6e945a`）+ 大尺度阳光/旧化斑驳；
  - *Chef RPG* 8 变体做旧花岗岩广场地砖（`#d7ceba / #cbc2ae / #b6ad9a`）；
  - 深灰做旧校园柏油路 + 圆润连续花岗岩路缘；
  - *Sea of Stars* 1×1 像素级青石苔藓堤岸 + 4 档翡翠水深分层（`#439691 → #2a747d → #1f5e6e → #16485a`）+ 实时破浪白线与水面微光；
  - 东西两区 400m 塑胶跑道（清晰分道线 + 内外路缘 + 草地足球场）与 9 组网球/篮球/排球场（统一 *Chef RPG* 配色与加粗标线）；
  - 52 栋建筑底座轮廓以清晰的浅暖石台 + 淡灰建筑占位底影标出（留待切片 2 立起 2.5D 精绘建筑）。
- 实现纯 HTML5 Canvas 2D 运行入口 `campus2d.html` + `src/campus2d_engine.js`（可通过 `http://127.0.0.1:8890/campus2d.html` 直接访问，保留原 `index.html` 演示不变）：支持 `16×32` 主角 `WASD`/方向键/点击漫步、整数倍像素缩放（`1× / 2× / 3×`，`image-rendering: pixelated`）、全校 19 个地标 POI 快捷跳转与全图分块缓存（LRU 淘汰防止内存膨胀）。

## 非目标

- **本切片（切片 1）不画 52 栋 2.5D 立体建筑立面、全校树木与街景道具**（按用户 `Q3=B` 指令，留到切片 1 验收通过后的切片 2）。
- **本切片不做黄昏/夜晚/大雪四态光影与飘雪粒子**（留到切片 3）。
- **不引入 Phaser 3 或任何第三方运行时依赖**，100% 原生 HTML5 Canvas 2D + ES Modules。
- **不修改 `src/world_west_core.js`、`src/game.js` 及原有 `tests/v2-seams.test.mjs`**，确保原仓库基线测试持续全绿。

## 用户可见行为

- 打开 `http://127.0.0.1:8890/campus2d.html`，默认以 `2×` 整数倍清晰像素缩放出生在原版出生点 `(5840, 4416)`。
- 操控 `16×32` 主角在斜 15° 原版全校道路、花岗岩广场、草坪、东西两区 400m 跑道与球场上自由漫步；撞到 52 栋建筑实墙或湖泊水面会被阻挡，但穿过 **7 处原版建筑门洞**（如东区图书馆贯通门洞、一教东西柱廊等）畅通无阻。
- 点击底部地标快捷条可瞬移到西区西门、石头楼/图书馆、东西操场、苏园人工湖等全校位置，右侧按钮或 `+/-` 键在 `1× / 2× / 3×` 之间无模糊切换。

## 验收标准

- [ ] **原版斜 15° 全校数据与碰撞完整度**：`src/campus_world.js` 正确载入 `assets/map-v19/campus.json`，世界尺寸严格为 `15840×8400`；52 栋建筑多边形主体内部（避开门洞）均为不可通行；全部 7 处 `openArchitecture.openings` 中心点均为可通行（`isWalkable === true`）；原版出生点 `(5840, 4416)` 与全部 19 个 POI 均在世界边界内。
- [ ] **纯 Canvas 2D 地表分类与运动场几何正确性**：`src/terrain_baker.js` 暴露的纯函数可正确分类草地/花岗岩广场/柏油路/水体，连通域过滤清除 `< 300` 纹素假水渍；东西两区田径场（2 处）与球场组（9 组）全部返回非零有效像素，且缩放倍率严格限制在 `[1, 2, 3]` 整数集合。
- [ ] **实机浏览器零报错运行**：运行 `node --test tests/campus2d-slice1.test.mjs` 与原有 `tests/v2-seams.test.mjs` 全部通过；在 `http://127.0.0.1:8890/campus2d.html` 实机打开后零控制台错误、零 404 资源请求，可流畅漫步、穿行门洞、跳转地标与切换整数缩放。

## 涉及模块与 seam

- **模块 / 文件**：
  - `assets/map-v19/`（只读复制原版 `campus.json`、`terrain.png`、`surface-detail-mask.png`）
  - `src/campus_world.js`（纯函数世界模型：建筑多边形、7 处门洞、POI、2 处跑道、9 组球场、空间索引与 `isWalkable`）
  - `src/terrain_baker.js`（纯像素/分块地表烘焙器：`dongdian-v2` 调色盘、8 变体做旧花岗岩、橄榄绿草皮、平滑路缘、翡翠水岸、跑道与球场绘制）
  - `src/campus2d_engine.js` & `campus2d.html`（纯 HTML5 Canvas 2D 渲染循环、LRU 分块缓存、主角漫步、相机、整数缩放与极简 HUD）
  - `tests/campus2d-slice1.test.mjs`（切片 1 自动化 seam 单测）
- **测试 seam（公开接口）**：
  - `src/campus_world.js`：`createCampusWorld(campusJson)`, `world.isWalkable(wx, wy)`, `world.isInsideOpening(wx, wy)`, `world.hitBuilding(wx, wy)`, `world.sampleSportsPixel(wx, wy)`, `world.sampleCourtPixel(wx, wy)`
  - `src/terrain_baker.js`：`CAMPUS2D_PALETTE`, `ALLOWED_CAMPUS_ZOOMS`, `computeCampusZoom(cur, dir)`, `filterSmallWaterComponents(grid, w, h, minArea)`, `createTerrainField(terrainRgba, detailRgba, w, h)`
- **覆盖边界**：
  - 上述 seam 覆盖原版 52 栋楼占位与 7 门洞穿行、水体降噪、跑道/球场几何、整数缩放与坐标边界；
  - 覆盖不到视觉画风还原度、滚动流畅度与交互手感，须在 `http://127.0.0.1:8890/campus2d.html` 启动实机可视化核验。

## 技术约束与风险

- **15840×8400 超大世界性能**：禁止一次性整图烘焙（15840×8400 RGBA ≈ 532 MB 会直接 OOM）；必须采用 **`512×512` 视口懒烘焙 + LRU 缓存（上限 ~32 块 ≈ 32 MB）**，单帧仅增量烘焙 1~2 块以维持 60 fps。
- **水体碰撞同步**：`isWalkable` 需同时参考建筑多边形（扣 7 处门洞）与 `terrain.png` 净化后的真实水体掩码，确保玩家不能走入人工湖，同时保留草坪/道路/跑道/球场全部可通行。
- **回滚方式**：全部为独立新增文件（`campus2d.html`、`src/campus_*.js`、`src/terrain_baker.js`、`assets/map-v19/`、`tests/campus2d-slice1.test.mjs`），原 `dongdian-v2` 基线零改动，可一键删除回滚。

## 未决问题

无（`Q1=B, Q2=A, Q3=B` 已全部定案）。
