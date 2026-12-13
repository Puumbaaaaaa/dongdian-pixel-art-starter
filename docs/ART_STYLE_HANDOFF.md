# 美术风格与引擎交接指南（ART_STYLE_HANDOFF）

本指南专为接手修改**校园地图布局与楼宇造型**的协作者编写。你可以放心推翻或重构 `src/world_west_core.js` 中的道路、广场、湖泊与建筑摆位，只要遵守下面这几条**画风与技术契约**，整套画面的独立像素质感、光影氛围和昼夜大雪四态就会 100% 保持一致。

---

## 一、画风核心 DNA（为什么这套画面质感好）

本项目的美术质感来自 4 个不可妥协的底层设计：

1. **三款独立像素标杆的融合配方**
   - **建筑与街景（*Chef RPG*）**：严格平视正交 3/4 视角（建筑基线水平、无透视斜角畸变），每栋重点建筑为独立精绘精灵，配合高密度校园街景道具（双球路灯、花坛、木长椅、公告栏、单车架、垃圾桶、树池）消除“空旷导览图感”。
   - **昼夜光影（*Eastward / 风来之国*）**：
     - 午后：柔和飘动云影（`multiply`）+ 左上暖金阳光柔洗（`lighter`）+ 空气浮尘光点；
     - 黄昏 / 夜晚：全屏冷蓝紫暗场（`#353e72` / `#c8927c`，`multiply`）被路灯与门厅挖出暖金色光池，再叠加每栋楼独立的 `_glow.png` 暖金夜窗与路灯核心光晕（`lighter`）；
     - 大雪：建筑/树木/路面统一切换至冬季覆雪贴图，叠加柔和冰面斜光与暖色灯笼/路灯光晕 + 三层飘雪。
   - **自然与水体（*Sea of Stars / 星之海*）**：拒绝 16px 锯齿方块水面，采用 **1×1 像素级有向距离场（SDF）**预烘焙弯曲青石苔藓堤岸 + 4 档翠玉水深分层 + 水下卵石 + 预计算动态破浪白线、睡莲与摇曳芦苇。
2. **告别平铺重复感**：广场采用 8 种做旧花岗岩地砖变体 + 大尺度径向阳光/旧化斑驳层（`bakeGround`）；草地无拼缝方格块，采用 1px 细碎草叶与微苔点。
3. **严格整数倍像素缩放**：仅允许 `2× / 3× / 4×` 整数缩放 + `image-rendering: pixelated` + `ctx.imageSmoothingEnabled = false`，确保每个像素刀切般锐利。
4. **建筑朝向多样性**：支持正面横置建筑（如主石头楼、一教、二教、图书馆）与**竖向侧朝建筑**（如围合广场的东/西配楼 `stone_wing_west` / `stone_wing_east`），便于搭建真实三合院/围合式校园组团。

---

## 二、统一四层建筑精灵契约（换楼宇造型必看）

每栋建筑在 `assets/sprites/` 下对应 **4 张同尺寸 PNG + 1 个 `.meta.json`**（宽、高均为 `16px` 整倍数，1 格 = `16px` = `2m`）：

| 文件名 | 用途 | 渲染层 |
|---|---|---|
| `<id>.png` | 春夏晴日建筑本体（严格透明背景，零 `#FF00FF` 品红残留） | Y-sort 主层 |
| `<id>_winter.png` | 冬季大雪覆雪版（屋顶/女儿墙/雨棚/灌木顶积雪 + 墙体微冷色） | Y-sort 主层（雪态切换） |
| `<id>_shadow.png` | 独立冷蓝紫东南向投影（`rgba(24, 34, 72, 0.44)`） | 独立地面阴影层（人物脚下） |
| `<id>_glow.png` | 独立夜窗/玻璃幕墙/门灯暖金发光层（纯透明底 + 暖橙黄柔光） | 夜景 `lighter` 加色发光层 |
| `<id>.meta.json` | 画布像素尺寸、基线 `baseline_y_px`、发光与积雪像素统计 | 自动化测试与元信息 |

### 新增 / 替换一栋楼的标准 3 步流程

1. **准备原画**：手绘或 AI 生成严格正交 top-down 3/4 视角的建筑原画，置于纯品红（`#FF00FF`）背景上，**不要带地面砖、不要带天空、不要带外投影**，保存到 `assets/raw/<id>_raw.jpg`（或 `.png`）。
   - 推荐画风关键词：`strict flat orthographic top-down 3/4 indie RPG pixel-art building sprite, Chef RPG and Eastward style, crisp pixel clusters, soft dark colored outlines, warm top-left sunlight and cool indigo-slate shadows, isolated on solid flat pure magenta #FF00FF background, no ground, no shadow, no text`
2. **一键量化出四层 PNG**：
   使用 `tools/process_building_sprite.py` 或参考 `tools/process_ring_landmarks.py` 中的 `strip_magenta_and_defringe` → `crop_and_place_on_grid` → `build_winter_layer` → `build_cast_shadow` → `build_window_glow_layer`：
   ```bash
   python tools/process_building_sprite.py single assets/raw/<id>_raw.jpg assets/sprites <id> <目标像素宽_16倍数> modern_glass 0.36
   ```
   > 提示：生成后务必打开 `<id>.png`、`<id>_winter.png`、`<id>_glow.png` 目视检查，确认屋顶阴影没有误进 `_glow.png`，并跑 `node --test tests/v2-seams.test.mjs` 验证 `magentaCount === 0`。
3. **挂入地图与渲染器**：
   - 在 `src/game.js` 的 `boot()` 中加一行 `loadFourLayerBuilding('<id>')` 并注册进 `buildingPacks`；
   - 在 `src/world_west_core.js` 的 `BUILDING_INSTANCES` 中添加实例（`x`、`y` 为 `16` 的倍数，`roofRects` 会自动按硬约束内收 `0.5m = 4px` 生成墙脚碰撞盒；`sortY` 设在可通行台阶上沿，确保玩家走上台阶不会被门厅遮挡）。

---

## 三、如何重构整张校园地图（保留画风，只改布局）

你只需要专注修改 **[src/world_west_core.js](../src/world_west_core.js)**（纯数据与碰撞模块，零 DOM 依赖）：

1. **调整地图尺寸**：修改 `WORLD_COLS` / `WORLD_ROWS`（`1 格 = 16px = 2m`）。
2. **重绘路网与广场**：修改 `buildWestCoreGrid()` 中的格网类型：
   - `0` = 无缝草坪 / 冬雪草地
   - `1` = 8 变体做旧花岗岩广场地砖
   - `2` = 深灰花岗岩广场镶边
   - `3` = 青石板步行道
   - `4` = 深灰校园柏油主干道
3. **重绘湖泊 / 水系**：修改 `lakeSdf(wx, wy)`（`< 0` 为水体，`0..10` 为自动生成的 1×1 弯曲青石苔藓堤岸）；若新增跨水桥梁，参考 `BRIDGE_INSTANCE` 同时定义 `deckRect`（覆写水面通行）与 `balustradeColliders`（南北桥栏碰撞）。
4. **重排楼宇、树林、街景道具与地标传送点**：
   - `BUILDING_INSTANCES`：所有建筑坐标、墙脚碰撞盒与门厅夜灯光池；
   - `TREE_PLACEMENTS`：支持 `tree_elm`（榆树）、`tree_poplar`（白杨）、`tree_pine`（松树）、`tree_willow`（垂柳），均自带冬雪变体；
   - `PROP_PLACEMENTS`：支持 `streetlamp`（`light: true` 自动在黄昏/夜晚/大雪产生暖金光晕）、`planter`、`bench`、`noticeboard`、`bikerack`、`trashbin`、`sculpture`；
   - `LANDMARKS`：底部地标快捷跳转点与理想构图相机偏移 `camOffsetY`。

---

## 四、画风调色速查表（改动地砖或自绘道具时参考）

| 材质 / 氛围 | 推荐色值 |
|---|---|
| 午后草地主调 | `#5b8350` / `#4e7648` / `#6e945a`（偏复古橄榄绿，切忌荧光绿） |
| 做旧花岗岩广场 | `#d7ceba` / `#cbc2ae` / `#b6ad9a` + 细缝 `#8d8882` |
| 青石板步道 | `#8c919b` / `#787e89` + 暖微差 `#99989a` |
| *Sea of Stars* 翡翠水深 4 档 | `#439691`（浅滩）→ `#2a747d` → `#1f5e6e` → `#16485a`（深水） |
| 建筑独立冷投影 | `rgba(24, 34, 72, 0.44)` |
| *Eastward* 夜晚暗场 / 暖金灯池 | 暗场 `#353e72`（`multiply`）+ 暖金光池 `rgba(255, 182, 74, 0.96)` |
| 冬季大雪覆雪 | 亮面 `#f4faff` / 暗面冰蓝 `#cee0f4` |

---

## 五、版权与协作边界
- 本仓库**不包含**任何 Esri/Maxar 卫星底图或抖音街景抽帧，所有运行时素材均为独立像素精灵与程序化地砖，可安全推送至 GitHub 协作库。
- 每次改完地图或替换建筑后，请运行 `node --test tests/v2-seams.test.mjs`，确保所有建筑对齐 16px 格线、墙脚碰撞内收 4px、精灵零品红残留且所有地标出生点可正常步行。
