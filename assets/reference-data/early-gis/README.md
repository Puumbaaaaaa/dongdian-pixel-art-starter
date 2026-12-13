# v0.5 GIS 几何源

`neepu-campus-v0.5.geojson` 是校园结构几何的唯一编辑入口，可直接拖入 QGIS。

- 坐标单位：米。
- X 轴向东/屏幕向右；Y 轴向北/屏幕向上。
- 建筑碰撞使用 `building-footprint` 地面轮廓；楼高、屋顶和立面不得反向改变该轮廓。
- 校外道路使用中心线及 `widthMetres`；检测时按道路半宽再加 1 米建筑净距。
- 校内道路使用分区配准的 `road-centerline` 与 `widthMetres`；广场使用 `paved-area` 面图层。`第二教学楼前广场` 是必须保留的独立对象。
- 围栏只允许出现在有来源依据的位置；大门以 `gate` 点及 `endpointsMetres` 记录净开口。
- `confidence=review` 的建筑仍需逐栋核对名称或分体关系。

推荐在 QGIS 中按 `layer` 字段分类显示。编辑后依次运行：

1. `python scripts/build-gis-v05.py`
2. `node scripts/build-runtime.cjs`
3. `python scripts/verify-gis-v05.py`
4. `node scripts/verify.cjs`

当前坐标来自已保存的校园图、可见卫星参考和高德比例尺，并非地籍或实测坐标。要继续提高精度，应补录均匀分布在三个校区的可靠控制点，再在 QGIS 中重绘地面轮廓和道路边缘。

首次补建道路面的脚本是 `scripts/add-internal-paving-v05.py`。它从用户给出的官方平面图中提取中性灰道路连通域，再分别用生活区、西区、东区控制点配准到米制参考面；这些道路面标为 `confidence=provisional`，后续可在 QGIS 逐段替换。
