# 云上东电 · 原版斜 15° 纯 HTML5 Canvas 2D 引擎交接说明

## 1. 当前已完成状态（切片 1 已交付并全部跑绿）

- **工作仓库**：`C:\Users\Dasha\.gemini\antigravity\scratch\dongdian-v2`（远端 `https://github.com/Puumbaaaaaa/dongdian-pixel-art-starter.git`）
- **在线预览**：`http://127.0.0.1:8890/campus2d.html`（启动命令：`node tools/serve.cjs`）
- **测试命令**：`node --test tests/campus2d-slice1.test.mjs tests/v2-seams.test.mjs`（当前 `7/7 pass`）
- **已落盘核心文件（零 Phaser、零外部依赖、零 `_wip/` 引用）**：
  - `assets/map-v19/`：`campus.json`、`terrain.png`、`surface-detail-mask.png`（原版 `-1111` 只读斜 15° 全校数据）
  - `src/campus_world.js`：`createCampusWorld(campusJson)` — `15840×8400` 世界、52 栋斜交建筑多边形碰撞、7 处可穿行门洞、19 个 POI、东西两区 400m 跑道与 9 组球场（`dongdian-v2` 配色）
  - `src/terrain_baker.js`：`createTerrainField(...)` — `512×512` 懒烘焙地表（橄榄绿草皮、8 变体斜交做旧花岗岩、柏油+平滑路缘、*Sea of Stars* 4 档翡翠水岸、`<300` 假水渍过滤、`[1,2,3]` 整数缩放）
  - `src/campus2d_engine.js` & `campus2d.html` — 纯 Canvas 2D 主循环、LRU 36 块缓存、`16×32` 主角漫步与墙面滑动、地标快捷跳转
  - `docs/specs/canvas2d-full-campus-slice1.md` — 切片 1 正式规格
  - `tests/campus2d-slice1.test.mjs` — 切片 1 自动化单测

## 2. 严守硬约束（所有协作者与后续 Agent 必读）

1. **严禁改动原版斜 15° 几何与碰撞**：52 栋建筑多边形、7 处可穿行门洞、东西两区开放跑道均以 `assets/map-v19/campus.json` 为唯一真值。
2. **严禁引入 Phaser 3、外部 CDN 或非整数缩放**：仅用原生 HTML5 Canvas 2D + ES Modules，`ctx.imageSmoothingEnabled = false`，缩放严格锁定 `[1, 2, 3]`。
3. **画风严格遵守 `docs/ART_STYLE_HANDOFF.md`**：复古橄榄绿（禁用荧光绿）、暖阳冷蓝紫投影 `rgba(24, 34, 72, 0.44)`、*Eastward* 夜晚暗场 `#353e72` + 暖金灯池 `#ffb64a`、冬季覆雪 `#f4faff / #cee0f4`。
4. **原有 `src/world_west_core.js`、`src/game.js`、`tests/v2-seams.test.mjs` 保持零改动**。

## 3. 并行拆分任务（文件零冲突，可同时交给 DeepSeek v4.1 Flash 与 MiniMax M4）

### 任务 A（推荐交 DeepSeek v4.1 Flash）：52 栋斜 15° 2.5D 像素楼宇渲染器
- **只新建**：`src/campus_buildings_25d.js`、`tests/campus2d-slice2-buildings.test.mjs`
- **接口契约**：
  - `export function drawBuildings25D(ctx, world, camX0, camY0, viewW, viewH, mode)`（`mode`: `'day' | 'dusk' | 'night' | 'winter'`）
  - `export function drawBuildingGlow(ctx, world, camX0, camY0, viewW, viewH)`（夜景 `lighter` 暖金夜窗层）
- **要点**：仅绘制视口内可见建筑；按 `b.floors` 挤出 2.5D 高度，区分顶面屋顶、受光立面、背光立面、规则玻璃窗与女儿墙；绘东南冷蓝紫投影；`winter` 屋顶覆雪；7 处 `world.openings` 保持底部通透。

### 任务 B（推荐交 MiniMax M4）：Eastward 四态光影层 + 校园树群与路灯道具
- **只新建**：`src/campus_atmosphere.js`、`src/campus_props_trees.js`
- **接口契约**：
  - `export function createAtmosphereSystem(worldW, worldH)` → 返回 `{ update(dt), renderOverlay(ctx, camX0, camY0, viewW, viewH, mode, lightSources) }`
  - `export function buildCampusTreesAndLamps(world, terrain)` → 返回 `{ trees, lamps, drawVisible(ctx, camX0, camY0, viewW, viewH, mode, playerY) }`
- **要点**：`day` 飘动云影+暖阳柔洗+浮尘；`dusk`/`night` 离屏 `multiply` 暗场并在路灯/门厅处挖暖金光池；`winter` 三层飘雪；树与路灯避开水体、跑道、球场与建筑内部。

## 4. 集成步骤（两路完成后合入 `src/campus2d_engine.js`）

1. 在 `campus2d_engine.js` 去掉切片 1 的建筑底座占位绘制，改为按 Y 轴调用 `drawBuildings25D` 与 `trees.drawVisible`；
2. 顶栏加入 `☀️ 午后 / 🌇 黄昏 / 🌃 夜晚 / ❄️ 大雪` 按钮，帧尾叠加 `atmosphere.renderOverlay` + `drawBuildingGlow`；
3. 跑通 `node --test tests/campus2d-slice1.test.mjs tests/campus2d-slice2-buildings.test.mjs tests/v2-seams.test.mjs`。
