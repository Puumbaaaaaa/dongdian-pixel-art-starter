import {boothArt,watchmen} from './gatehouse.js';
import {gardenArt,gardenGlints,xinShore} from './garden-art.js';
import {xiRise,xiView,behindXi} from './garden-plan.js';
import {interfaceLayer,blossoms} from './valley.js';
// 云上东电 v2 · 双校区正交漫游，原始渲染器来自 dongdian-pixel-art-starter 1f0adfa
import {TILE_PX,DEFAULT_ZOOM,computeZoom} from './coords.js';
import {WORLD_COLS,WORLD_ROWS,TENNIS_COURT_RECT,BASKETBALL_COURT_RECT,buildWestCoreGrid} from './core.js';
import {DX,DY,WORLD_W,WORLD_H,BUILDING_INSTANCES,LANDMARKS,TREE_PLACEMENTS,PROP_PLACEMENTS,isWalkable,getZoneIdAt,getZoneLabelAt,regions,regionAt} from './world.js';
import {TREES} from './catalog.js';
import {terrain} from './landscape.js';
import {gateArt} from './gates.js';
import {fences} from './fences.js';
import {garden} from './pond.js';
import {weather,umbrella} from './weather.js';
import {photoWalk} from './photo.js';
import {music} from './music.js';
import {controls} from './controls.js';
import {campusLife} from './campus-life.js';
import {activities} from './activities.js';
import {architecture,stoneWing,extension} from './architecture.js';
import {localLake as lakeSdf} from './water.js';
import {academic,teachingHalls,enrich} from './scenery.js';
import {visiblePassages,floorView,drawGallery,doorways} from './passages.js';
import {mountDorm} from './dorm.js';
import {setupMap,avatars} from './overview.js';
import {buildTileSet,buildStreetProps} from './tiles_props.js';

const grid=buildWestCoreGrid();

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load ' + src));
    img.src = src;
  });
}

function hash(x, y) {
  let h = Math.imul(x | 0, 1597334677) ^ Math.imul(y | 0, 3812015801);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  return ((h ^ (h >>> 13)) >>> 0);
}

async function loadFourLayerBuilding(prefix) {
  const [body, winter, shadow, glow] = await Promise.all([
    loadImage(`./assets/sprites/${prefix}.png`),
    loadImage(`./assets/sprites/${prefix}_winter.png`),
    loadImage(`./assets/sprites/${prefix}_shadow.png`),
    loadImage(`./assets/sprites/${prefix}_glow.png`),
  ]);
  return { body, winter, shadow, glow };
}

// =========================================================================
// PRECOMPUTED XIN GARDEN LAKE SHORE FOAM & GLINT CELLS (Zero per-frame SDF!)
// =========================================================================
function precomputeLakeAnimationCells() {
  const foamCells = [];
  const glintCells = [];
  for (let y = 216; y < 402; y += 2) {
    for (let x = 1156; x < 1550; x += 2) {
      const d = lakeSdf(x, y);
      if (d < -0.6 && d > -2.8) {
        foamCells.push({ x, y, phase: (x + y) % 6 });
      } else if (d < -9 && (x % 8 === 0) && (y % 6 === 0)) {
        const h = hash(x >> 3, y >> 2);
        if ((h & 15) === 0) {
          glintCells.push({ x, y, len: 3 + (h & 3), phase: h & 31 });
        }
      }
    }
  }
  return { foamCells, glintCells };
}

// =========================================================================
// CHEF RPG PIXEL-ART BLUE HARD-SURFACE TENNIS COURTS (west of Basketball!)
// =========================================================================
function drawTennisCourts(gctx, isWinter) {
  const { x, y, w, h } = TENNIS_COURT_RECT;
  gctx.fillStyle = isWinter ? '#b6c9d8' : '#4a5a64';
  gctx.fillRect(x - 4, y - 4, w + 8, h + 8);
  gctx.fillStyle = isWinter ? '#dce9f3' : '#7a8a92';
  gctx.fillRect(x - 3, y - 3, w + 6, h + 6);

  // Outer cool teal-slate surround
  gctx.fillStyle = isWinter ? '#adc6d8' : '#3a6e7c';
  gctx.fillRect(x, y, w, h);

  // 2 side-by-side sky-blue tournament hard courts
  const courtW = 58;
  const courtH = h - 28;
  const courtY = y + 14;
  for (const cx0 of [x + 10, x + 76]) {
    gctx.fillStyle = isWinter ? '#96b9d4' : '#3e7bb4';
    gctx.fillRect(cx0, courtY, courtW, courtH);
    gctx.fillStyle = isWinter ? '#a8c8e0' : '#4d8bc4';
    gctx.fillRect(cx0 + 2, courtY + 2, courtW - 4, courtH - 4);

    // Crisp white tennis court markings (doubles sidelines, singles alleys, service boxes)
    gctx.strokeStyle = isWinter ? 'rgba(244,250,255,0.75)' : 'rgba(248,246,238,0.9)';
    gctx.lineWidth = 1;
    gctx.strokeRect(cx0 + 2.5, courtY + 2.5, courtW - 5, courtH - 5);
    gctx.strokeRect(cx0 + 9.5, courtY + 2.5, courtW - 19, courtH - 5);
    const midY = courtY + Math.round(courtH / 2);
    const midX = cx0 + Math.round(courtW / 2) + 0.5;
    // Service lines
    gctx.beginPath();
    gctx.moveTo(cx0 + 9, midY - 46.5); gctx.lineTo(cx0 + courtW - 9, midY - 46.5);
    gctx.moveTo(cx0 + 9, midY + 46.5); gctx.lineTo(cx0 + courtW - 9, midY + 46.5);
    gctx.moveTo(midX, midY - 46); gctx.lineTo(midX, midY + 46);
    gctx.stroke();

    // Raised crisp tennis net + dark net shadow across center
    gctx.fillStyle = 'rgba(24, 38, 62, 0.42)';
    gctx.fillRect(cx0 - 2, midY + 1, courtW + 4, 3);
    gctx.fillStyle = '#364252';
    gctx.fillRect(cx0 - 3, midY - 2, 3, 5);
    gctx.fillRect(cx0 + courtW, midY - 2, 3, 5);
    gctx.fillStyle = '#eef4f8';
    gctx.fillRect(cx0 - 1, midY - 1, courtW + 2, 2);
  }

  gctx.fillStyle = isWinter ? '#e6f1fa' : '#4a575c';
  for (let fx = x - 3; fx <= x + w + 2; fx += 16) {
    gctx.fillRect(fx, y - 4, 2, 4);
    gctx.fillRect(fx, y + h + 1, 2, 4);
  }
}

// =========================================================================
// CHEF RPG PIXEL-ART OUTDOOR BASKETBALL COURTS (matching ortho & -1111!)
// =========================================================================
function drawBasketballCourts(gctx, isWinter) {
  const { x, y, w, h } = BASKETBALL_COURT_RECT;
  // Perimeter dark concrete apron & low chain-link fence shadow
  gctx.fillStyle = isWinter ? '#b6c9d8' : '#536260';
  gctx.fillRect(x - 4, y - 4, w + 8, h + 8);
  gctx.fillStyle = isWinter ? '#dce9f3' : '#7b8a82';
  gctx.fillRect(x - 3, y - 3, w + 6, h + 6);

  // Outer emerald-slate acrylic surround
  gctx.fillStyle = isWinter ? '#b8d0de' : '#3a7a6c';
  gctx.fillRect(x, y, w, h);

  // Two side-by-side full terracotta-red basketball courts
  const courtW = 92;
  const courtH = h - 24;
  const courtXs = [x + 12, x + 120];
  const courtY = y + 12;

  for (const cx0 of courtXs) {
    // Sunlit terracotta red court floor with subtle weathered tone bands
    gctx.fillStyle = isWinter ? '#c8a6a4' : '#b85a4a';
    gctx.fillRect(cx0, courtY, courtW, courtH);
    gctx.fillStyle = isWinter ? '#d5b8b6' : '#c66854';
    gctx.fillRect(cx0 + 2, courtY + 2, courtW - 4, courtH - 4);
    if (!isWinter) {
      gctx.fillStyle = 'rgba(255, 224, 178, 0.08)';
      gctx.fillRect(cx0 + 2, courtY + 2, courtW - 4, courtH / 2);
    }

    // Painted teal-green keys at north & south ends
    const keyW = 30;
    const keyH = 38;
    const keyX = cx0 + Math.round((courtW - keyW) / 2);
    gctx.fillStyle = isWinter ? '#9ebbc9' : '#3e7c72';
    gctx.fillRect(keyX, courtY + 2, keyW, keyH);
    gctx.fillRect(keyX, courtY + courtH - keyH - 2, keyW, keyH);

    // Crisp 1px chalk-white court lines
    const lineCol = isWinter ? 'rgba(244,250,255,0.72)' : 'rgba(248,242,226,0.88)';
    gctx.strokeStyle = lineCol;
    gctx.lineWidth = 1;
    gctx.strokeRect(cx0 + 2.5, courtY + 2.5, courtW - 5, courtH - 5);
    // Half-court line & center circle
    const midY = courtY + Math.round(courtH / 2) + 0.5;
    const midX = cx0 + Math.round(courtW / 2);
    gctx.beginPath();
    gctx.moveTo(cx0 + 2, midY);
    gctx.lineTo(cx0 + courtW - 2, midY);
    gctx.stroke();
    gctx.beginPath();
    gctx.arc(midX, midY, 13, 0, Math.PI * 2);
    gctx.stroke();
    // Free-throw keys & 3-point arcs
    gctx.strokeRect(keyX + 0.5, courtY + 2.5, keyW, keyH);
    gctx.strokeRect(keyX + 0.5, courtY + courtH - keyH - 2.5, keyW, keyH);
    gctx.beginPath();
    gctx.arc(midX, courtY + 12, 34, 0.15 * Math.PI, 0.85 * Math.PI);
    gctx.stroke();
    gctx.beginPath();
    gctx.arc(midX, courtY + courtH - 12, 34, 1.15 * Math.PI, 1.85 * Math.PI);
    gctx.stroke();

    // Pixel basketball stanchions & backboards at north & south baselines
    for (const hy of [courtY + 2, courtY + courtH - 5]) {
      gctx.fillStyle = '#384052';
      gctx.fillRect(midX - 1, hy - 3, 3, 6);
      gctx.fillStyle = '#edf2f7';
      gctx.fillRect(midX - 7, hy, 14, 3);
      gctx.fillStyle = '#d95b38';
      gctx.fillRect(midX - 2, hy + (hy < midY ? 3 : -2), 4, 2);
    }
  }

  // Perimeter chain-link fence posts (north/south/east/west with clean east walkway entrance gap!)
  gctx.fillStyle = isWinter ? '#e6f1fa' : '#4a575c';
  for (let fx = x - 3; fx <= x + w + 2; fx += 16) {
    gctx.fillRect(fx, y - 4, 2, 4);
    gctx.fillRect(fx, y + h + 1, 2, 4);
  }
  for (let fy = y; fy <= y + h; fy += 16) {
    gctx.fillRect(x - 4, fy, 3, 2);
    if (fy < y + 96 || fy > y + 144) gctx.fillRect(x + w + 1, fy, 3, 2);
  }
}

// =========================================================================
// MAIN ENGINE BOOT
// =========================================================================
async function boot() {
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const lightCanvas = document.createElement('canvas');
  const lightCtx = lightCanvas.getContext('2d');

  // 原有四层贴图与程序像素建筑共用遮挡、积雪和夜间光照。
  const [
    b144Pack,
    wingWestPack,
    wingEastPack,
    teach2Pack,
    teach1Pack,
    libraryPack,
    computerPack,
  ] = await Promise.all([
    loadFourLayerBuilding('B144_stone_main'),
    loadFourLayerBuilding('stone_wing_west'),
    loadFourLayerBuilding('stone_wing_east'),
    loadFourLayerBuilding('teach2_main'),
    loadFourLayerBuilding('teach1_main'),
    loadFourLayerBuilding('west_library'),
    loadFourLayerBuilding('computer_bldg'),
  ]);

  const buildingPacks = {
    B144_stone_main: b144Pack,
    stone_wing_west: wingWestPack,
    stone_wing_east: wingEastPack,
    teach2_main: teach2Pack,
    teach1_main: teach1Pack,
    west_library: libraryPack,
    computer_bldg: computerPack,
    chemistry: academic('chemistry'),
    'sports-center':academic('sports-center'),
  };
  stoneWing(wingWestPack,false);stoneWing(wingEastPack,true);
  const treeImages={summer:{},winter:{}},treeMetaResp=TREES;
  await Promise.all(Object.entries(TREES).map(async ([k,t])=>{
    const [a,b]=await Promise.all([loadImage('./assets/sprites/'+t.file),loadImage('./assets/sprites/winter_'+t.file)]);
    treeImages.summer[k]=a;treeImages.winter[k]=b
  }));
  for(const b of BUILDING_INSTANCES){
    if(buildingPacks[b.spriteKey])continue;
    const pack=buildingPacks[b.spriteKey]=b.art==='gatehouse'?boothArt(b):b.art?gardenArt(b):b.posts?drawGallery(b):b.style==='gate'?gateArt(b):b.source?extension(b,buildingPacks[b.source]):architecture(b);
    if(b.openings)doorways(b,pack)
  }
  teachingHalls(teach1Pack,teach2Pack);
  // 只读每栋楼的透明度。遮挡提示不改动立面、阴影和发光层。
  const opacity=new Map();
  for(const [key,p] of Object.entries(buildingPacks)){
    const s=document.createElement('canvas');s.width=p.body.width;s.height=p.body.height;
    const c=s.getContext('2d');c.drawImage(p.body,0,0);
    const data=c.getImageData(0,0,s.width,s.height).data;
    const alpha=new Uint8Array(s.width*s.height);
    for(let i=0;i<alpha.length;i++)alpha[i]=data[4*i+3];
    opacity.set(key,alpha)
  }
  const tileSets = { summer: buildTileSet(false), winter: buildTileSet(true) };
  const propSets = { summer: buildStreetProps(false), winter: buildStreetProps(true) };
  const playerSprites = avatars();
  const animateCampus=campusLife();
  const {cue,ambience,splash}=music();
  const { foamCells, glintCells } = precomputeLakeAnimationCells();

  // Pre-bake static West Core terrain layer (summer & winter) at 1x1 pixel craft
  function bakeGround(isWinter) {
    const gc = document.createElement('canvas');
    gc.width = WORLD_COLS*16;
    gc.height = WORLD_ROWS*16;
    const gctx = gc.getContext('2d');
    gctx.imageSmoothingEnabled = false;
    const ts = isWinter ? tileSets.winter : tileSets.summer;

    for (let r = 0; r < WORLD_ROWS; r++) {
      for (let c = 0; c < WORLD_COLS; c++) {
        const t = grid[r * WORLD_COLS + c];
        const x = c * TILE_PX;
        const y = r * TILE_PX;
        const v = hash(c, r);
        if (t === 0) gctx.drawImage(ts.lawn[v & 3], x, y);
        else if (t === 1) gctx.drawImage(ts.plaza[v & 7], x, y);
        else if (t === 2) gctx.drawImage(ts.plazaBorder, x, y);
        else if (t === 3) gctx.drawImage(ts.cobble[v & 1], x, y);
        else if (t === 4) gctx.drawImage(ts.asphalt[v & 1], x, y);
      }
    }

    // Large-scale organic sunlight & weathering patina across Stone Plaza & Teach 2 Plaza
    if (!isWinter) {
      const patinaSpots = [
        [930, 970], [1072, 1112], [1205, 920], [980, 1210], [1230, 1260],
        [920, 380], [1072, 430], [1195, 390], [1005, 495], [1140, 495],
      ];
      patinaSpots.forEach(([px0, py0], i) => {
        const grad = gctx.createRadialGradient(px0, py0, 14, px0, py0, 108);
        grad.addColorStop(0, i % 2 === 0 ? 'rgba(255, 234, 185, 0.14)' : 'rgba(92, 88, 108, 0.09)');
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        gctx.fillStyle = grad;
        gctx.fillRect(px0 - 108, py0 - 108, 216, 216);
      });
    }

    // West Campus Sports Complex: Blue Hard-Surface Tennis Courts + Red/Green Outdoor Basketball Courts!
    drawTennisCourts(gctx, isWinter);
    drawBasketballCourts(gctx, isWinter);

    enrich(gctx,grid,isWinter,hash);
    gctx.save();
    gctx.translate(304,464);
    // 岸线和倒影预绘到芯园北湖，亭园地面由 gardenFloor 绘制。
    for (let y = 212; y < 402; y++) {
      for (let x = 1152; x < 1554; x++) {
        const d = lakeSdf(x, y);
        if (d > 10) continue;
        if (d >= 0) {
          const along = Math.floor((x * 0.7 + y * 0.7) / 8);
          const joint = ((x + y) % 8 === 0) && d < 7;
          if (d < 2.2) gctx.fillStyle = isWinter ? '#97b2c4' : '#4a6b66';
          else if (d < 5.5) gctx.fillStyle = joint ? '#5b5b5e' : (isWinter ? '#d5e4ef' : ((along & 1) ? '#b8ac94' : '#a89c86'));
          else if (d < 8.0) gctx.fillStyle = isWinter ? '#eef5fb' : '#d7ccb5';
          else gctx.fillStyle = ((hash(x, y) & 3) === 0) ? (isWinter ? '#dce9f3' : '#567c4d') : (isWinter ? '#b6c9d8' : '#466845');
          gctx.fillRect(x, y, 1, 1);
        } else {
          const depth = -d;
          const h = hash(x >> 1, y >> 1);
          if (depth < 7) {
            gctx.fillStyle = isWinter ? '#90b8ce' : ((h & 7) === 0 ? '#55a89d' : '#439691');
          } else if (depth < 18) {
            gctx.fillStyle = isWinter ? '#6f9cb7' : ((h & 7) === 0 ? '#318086' : '#2a747d');
          } else if (depth < 34) {
            gctx.fillStyle = isWinter ? '#56819f' : '#1f5e6e';
          } else {
            gctx.fillStyle = isWinter ? '#436c8a' : '#16485a';
          }
          gctx.fillRect(x, y, 1, 1);
        }
      }
    }

    if (!isWinter) {
      const submerged = [
        [1246, 314, 12, 7], [1428, 286, 11, 6], [1310, 260, 10, 6],

      ];
      for (const [sx, sy, rw, rh] of submerged) {
        gctx.fillStyle = 'rgba(20, 68, 74, 0.55)';
        for(let i=0;i<rw;i+=3){const v=hash(sx+i,sy);gctx.fillRect(sx+i,sy+v%rh,3,2);gctx.fillRect(sx+i+1,sy+v%rh+2,2,1)}
        gctx.fillStyle = 'rgba(72, 148, 138, 0.42)';
        for(let i=0;i<rw;i+=3)gctx.fillRect(sx+i,sy+hash(sx+i,sy)%rh,2,1);
      }
    } else {
      // Soft frozen diagonal ice-sheen ribbons across winter lake (eliminates harsh pure-white barcode glints!)
      gctx.fillStyle = 'rgba(226, 242, 255, 0.08)';
      for (let i = 0; i < 4; i++) {
        gctx.beginPath();
        gctx.moveTo(1235 + i * 56, 252 + (i & 1) * 20);
        gctx.lineTo(1240 + (i%2)*10 + i * 56, 252 + (i & 1) * 20);
        gctx.lineTo(1194 + (i%2)*10 + i * 56, 355);
        gctx.lineTo(1189 + i * 56, 355);
        gctx.closePath();
        gctx.fill();
      }
    }

    xinShore(gctx,isWinter,lakeSdf);
    gctx.restore();
    return gc;
  }

  const groundLayers = { summer: bakeGround(false), winter: bakeGround(true) };

  const initialLm = LANDMARKS['stone-plaza'];
  const state = {
    mode: 'after',
    zoom: innerWidth>=850&&innerHeight>=680 ? DEFAULT_ZOOM : 1,
    showGrid: false,
    activeLandmark: initialLm.id,
    player: {
      x: initialLm.spawn.x,
      y: initialLm.spawn.y,
      dir: 'down',
      walkPhase: 0,
      moving: false,
      target: null,
    },
    cam: { x: initialLm.spawn.x, y: initialLm.spawn.y + initialLm.camOffsetY },
    keys: new Set(),
  };

  const wx=weather(state,buildingPacks);
  state.weather=wx;
  const control=controls(state);
  const trip=garden(state,canvas,cue,splash,control,jumpToLandmark,resize);
  const photos=photoWalk(state,canvas,jumpToLandmark,cue);
  function setWeather(m){
    if(!['day','dusk','night','snow','rain','after'].includes(m))return;
    state.mode=m;wx.elapsed=0;wx.paused=false;syncHud()
  }
  function jumpToLandmark(id) {
    const lm = LANDMARKS[id];
    if (!lm) return;
    state.activeLandmark = id;
    state.player.x = lm.spawn.x;
    state.player.y = lm.spawn.y;
    state.player.target = null;
    state.player.dir = 'down';
    state.cam.x = lm.spawn.x;
    state.cam.y = lm.spawn.y + lm.camOffsetY;
    trip.resetPosition();
    syncHud();
  }

  window.__dongdianV2 = {
    state,

    landmarks: LANDMARKS,
    setMode:setWeather,
    setZoom(z) {
      state.zoom = computeZoom(z, null);
      resize();
      syncHud();
    },
    jumpToLandmark,
    isWalkable,
  };

  const surface=terrain(tileSets,groundLayers);
  const miniAtlas=setupMap(state,surface,buildingPacks,treeImages,treeMetaResp,propSets,jumpToLandmark);
  const dorm=mountDorm(state,control,cue);
  const ui=interfaceLayer(state,miniAtlas,control);
  const updateActivity=activities(state,playerSprites,cue,jumpToLandmark);
  const motes = Array.from({ length: 1700 }, (_, i) => {
    const h = hash(i * 23, 911);
    return { x: h % WORLD_W, y: (h >>> 8) % WORLD_H, vx: 6 + (h % 6), vy: -1.5, phase: i * 0.7 };
  });
  const flakes = Array.from({ length: 8500 }, (_, i) => {
    const h = hash(i * 37, 503);
    const layer = i < 3900 ? 0 : i < 6000 ? 1 : 2;
    return {
      x: h % WORLD_W,
      y: (h >>> 8) % WORLD_H,
      vx: -(10 + layer * 8 + (h % 6)),
      vy: 18 + layer * 14 + ((h >>> 4) % 10),
      size: layer === 2 ? 2 : 1,
      phase: i * 0.4,
    };
  });

  let viewW = 480;
  let viewH = 300;

  function resize() {
    const z = trip.zoom();
    viewW = Math.max(1, Math.ceil(window.innerWidth / z));
    viewH = Math.max(1, Math.ceil(window.innerHeight / z));
    canvas.width = viewW;
    canvas.height = viewH;
    canvas.style.width = `${viewW * z}px`;
    canvas.style.height = `${viewH * z}px`;
    ctx.imageSmoothingEnabled = false;
    lightCanvas.width = viewW;
    lightCanvas.height = viewH;
  }

  window.addEventListener('resize', resize);
  resize();

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if(document.querySelector('dialog[open]')||e.target.tagName==='INPUT')return;
    if(k==='shift')state.keys.add(k);
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
      state.keys.add(k);
      state.player.target = null;
      e.preventDefault();
    } else if (k === '+' || k === '=') {
      state.zoom = computeZoom(state.zoom, 'in');
      resize(); syncHud();
    } else if (k === '-') {
      state.zoom = computeZoom(state.zoom, 'out');
      resize(); syncHud();
    }
  });
  window.addEventListener('keyup', (e) => state.keys.delete(e.key.toLowerCase()));


  canvas.addEventListener('pointerdown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const lx = (e.clientX - rect.left) / state.zoom;
    const ly = (e.clientY - rect.top) / state.zoom;
    const wx = state.cam.x - viewW / 2 + lx;
    const wy = state.cam.y - viewH / 2 + ly;
    if(trip.click(wx,wy))return;
    control.click({
      x: Math.max(16, Math.min(WORLD_W - 16, wx)),
      y: Math.max(16, Math.min(WORLD_H - 16, wy)),
    });
  });

  const zoneEl = document.getElementById('hud-zone');
  const zoomLabelEl = document.getElementById('hud-zoom-val');


  function syncHud() {
    document.querySelectorAll('[data-mode]').forEach((btn) => {
      const isAct = btn.dataset.mode === state.mode;
      btn.classList.toggle('active', isAct);
      btn.setAttribute('aria-pressed', String(isAct));
    });
    document.querySelectorAll('[data-landmark]').forEach((btn) => {
      const isAct = btn.dataset.landmark === state.activeLandmark;
      btn.classList.toggle('active', isAct);
      btn.setAttribute('aria-pressed', String(isAct));
    });
    if (zoomLabelEl) zoomLabelEl.textContent = `${state.zoom}×`;
    const gridBtn = document.getElementById('btn-grid');
    if (gridBtn) {
      gridBtn.classList.toggle('active', state.showGrid);
      gridBtn.setAttribute('aria-pressed', String(state.showGrid));
    }
  }

  document.querySelectorAll('[data-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setWeather(btn.dataset.mode);
    });
  });

  document.getElementById('btn-zoom-out')?.addEventListener('click', () => {
    state.zoom = computeZoom(state.zoom, 'out');
    resize(); syncHud();
  });
  document.getElementById('btn-zoom-in')?.addEventListener('click', () => {
    state.zoom = computeZoom(state.zoom, 'in');
    resize(); syncHud();
  });
  document.getElementById('btn-grid')?.addEventListener('click', () => {
    state.showGrid = !state.showGrid;
    syncHud();
  });
  syncHud();


  const LOTUS_PADS = [
    [1258, 308, true], [1292, 336, false], [1348, 286, true], [1406, 324, false], [1448, 298, true],


  ];
  const SHORE_REEDS = [
    [1218, 284], [1224, 292], [1474, 272], [1482, 278],
    [1216, 548], [1222, 554], [1486, 552], [1492, 544],
  ];

  // Zero-SDF 60fps animated lake surface using precomputed shoreline foam & glint lists!
  function drawAnimatedLake(tSec, isWinter, camX0, camY0) {
    if (camX0 + viewW < 1150 || camX0 > 1560 || camY0 + viewH < 210 || camY0 > 402) return;

    const frame = Math.floor(tSec * 3.5) % 5;
    const drift = frame <= 2 ? frame : 4 - frame;
    const isNightish = state.mode === 'night' || state.mode === 'dusk';

    // 1. Soft broken shoreline foam / winter shore frost
    ctx.fillStyle = isWinter ? 'rgba(232, 246, 255, 0.58)' : '#c6f4ea';
    for (let i = 0; i < foamCells.length; i++) {
      const c = foamCells[i];
      const sx = c.x - camX0;
      const sy = c.y - camY0;
      if (sx < -2 || sy < -2 || sx > viewW || sy > viewH) continue;
      if (((c.phase + drift * 2) % 6) < 4) {
        ctx.fillRect(sx, sy, 2, 1);
      }
    }

    // 2. Sparse gentle water glints (soft frost sparkle in winter — ZERO harsh white barcode stacks!)
    ctx.fillStyle = isWinter
      ? 'rgba(220, 240, 255, 0.42)'
      : isNightish
        ? 'rgba(255, 212, 128, 0.72)'
        : '#e4fcf5';
    const shimmerTick = Math.floor(tSec * 2.2);
    for (let i = 0; i < glintCells.length; i++) {
      const g = glintCells[i];
      if (((g.phase + shimmerTick) & 3) !== 0) continue;
      const sx = g.x - camX0;
      const sy = g.y - camY0;
      if (sx < -6 || sy < -2 || sx > viewW || sy > viewH) continue;
      ctx.fillRect(sx, sy, isWinter ? 2 : g.len, 1);
    }

    if (!isWinter) {
      for (const [px0, py0, bloom] of LOTUS_PADS) {
        const sx = Math.round(px0 - camX0 + Math.sin(tSec * 1.4 + px0) * 0.8);
        const sy = Math.round(py0 - camY0);
        if (sx < -8 || sy < -8 || sx > viewW + 8 || sy > viewH + 8) continue;
        ctx.fillStyle = '#1b4744';
        ctx.fillRect(sx - 3, sy, 7, 3);
        ctx.fillStyle = '#488a50';
        ctx.fillRect(sx - 3, sy - 2, 6, 3);
        ctx.fillStyle = '#7bb864';
        ctx.fillRect(sx - 2, sy - 2, 3, 1);
        if (bloom) {
          ctx.fillStyle = '#f7b8cc';
          ctx.fillRect(sx - 1, sy - 3, 3, 2);
          ctx.fillStyle = '#fff0a8';
          ctx.fillRect(sx, sy - 3, 1, 1);
        }
      }
      for (const [rx, ry] of SHORE_REEDS) {
        const sx = Math.round(rx - camX0);
        const sy = Math.round(ry - camY0);
        if (sx < -8 || sy < -12 || sx > viewW + 8 || sy > viewH + 12) continue;
        const sw = Math.round(Math.sin(tSec * 2.2 + rx) * 0.6);
        ctx.fillStyle = '#366040';
        ctx.fillRect(sx, sy - 6, 1, 7);
        ctx.fillRect(sx + sw, sy - 9, 1, 4);
        ctx.fillStyle = '#7a4932';
        ctx.fillRect(sx + sw, sy - 8, 2, 3);
      }
    }
  }

  let lastNow = performance.now();

  function frame(now) {
    requestAnimationFrame(frame);
    const frameSeconds = Math.max(0, (now - lastNow) / 1000);
    const dt = Math.min(0.05, frameSeconds);
    lastNow = now;
    if(dorm.frame(dt,now/1000))return;
    const tSec = now / 1000;
    const isWinter = state.mode === 'snow';

    // 1. Update player movement
    if(updateActivity(Math.min(.15,frameSeconds)))return;
    const prevY=state.player.y;
    const distance=control.update(dt);
    trip.step(dt);
    dorm.checkDoors();

    for(const [x,y,notes] of [[4528,3394,[523,659,784]],[8614,3380,[392,523,659]]]){
      if(Math.abs(state.player.x-x)<170&&prevY>=y&&state.player.y<y)cue(notes)
    }
    // Sync active landmark pill & zone label seamlessly as player walks across districts!
    const curZoneId = getZoneIdAt(state.player.x, state.player.y);
    if (curZoneId !== state.activeLandmark) {
      state.activeLandmark = curZoneId;
      syncHud();
    }
    const visible=visiblePassages(state.player);
    const passage=visible.findLast(p=>state.player.x>=p.x&&state.player.x<p.x+p.w&&
      state.player.y>=p.top&&state.player.y<p.y+p.h);
    state.passage=passage?.name??null;

    const curZoneLabel = state.passage||LANDMARKS[curZoneId].label;
    if (zoneEl && zoneEl.textContent !== curZoneLabel) {
      zoneEl.textContent = curZoneLabel;
      document.querySelector('#campus').textContent='东电谷 · '+(curZoneId==='outer-street'?'校外':regions[regionAt(state.player.x)][4]);
    }

    // Smooth camera follow using current district's architectural framing offset
    const feature=curZoneId==='stone-plaza'&&['rain','after'].includes(state.mode);
    // 跨越横路时，取景从南岸平滑过渡到亭园内，不在路心突然回拉。
    const gardenFrame = curZoneId==='ting'||curZoneId==='xin-garden';
    const offset = gardenFrame ? -16-70*Math.max(0,Math.min(1,(state.player.y-1884)/212)) : LANDMARKS[curZoneId]?.camOffsetY ?? -48;
    // 从连接路两端走过来时，镜头随距离逐渐移到花园中央。
    const focus=curZoneId==='link'? -39-37*Math.max(0,1-Math.abs(state.player.x-LANDMARKS.link.spawn.x)/260):offset;
    const camOffsetY = feature ? -Math.min(viewH*.32,Math.max(65,324-viewH/2)) : Math.max(-viewH*.24,focus);
    const framing=trip.camera();
    const desiredCamX = framing?.x??state.player.x;
    const desiredCamY = framing?.y??(state.player.y+camOffsetY);
    if(!state.framed){state.cam.y=desiredCamY;state.framed=true}
    state.cam.x += (desiredCamX - state.cam.x) * Math.min(1, dt * 8);
    state.cam.y += (desiredCamY - state.cam.y) * Math.min(1, dt * 8);
    state.cam.x = Math.max(viewW / 2, Math.min(WORLD_W - viewW / 2, state.cam.x));
    state.cam.y = Math.max(viewH / 2, Math.min(WORLD_H - viewH / 2, state.cam.y));
    if (viewW >= WORLD_W) state.cam.x = WORLD_W / 2;
    if (viewH >= WORLD_H) state.cam.y = WORLD_H / 2;

    const camX0 = Math.round(state.cam.x - viewW / 2);
    const camY0 = Math.round(state.cam.y - viewH / 2);

    wx.update(Math.min(.15,frameSeconds),distance,camX0,camY0,viewW,viewH);
    ambience(distance,state.mode,curZoneId,state.passage,state.player.running,wx);
    photos.update();ui(tSec);
    // 2. Render Ground Layer + Animated Xin Garden Lake
    ctx.fillStyle = isWinter ? '#b6c9d8' : '#3a5746';
    ctx.fillRect(0, 0, viewW, viewH);
    surface.paint(ctx,camX0,camY0,viewW,viewH,isWinter);
    drawAnimatedLake(tSec, isWinter, camX0-DX-304, camY0-DY-464);

    trip.lake(ctx,camX0,camY0);
    gardenGlints(ctx,camX0,camY0,tSec,isWinter);
    if(wx.active)wx.ground(ctx);
    if (state.showGrid&&!state.photo) {
      ctx.strokeStyle = 'rgba(255, 240, 175, 0.25)';
      ctx.lineWidth = 1;
      const gx0 = Math.max(0, Math.floor(camX0 / TILE_PX) * TILE_PX);
      const gx1 = Math.min(WORLD_W, camX0 + viewW + TILE_PX);
      const gy0 = Math.max(0, Math.floor(camY0 / TILE_PX) * TILE_PX);
      const gy1 = Math.min(WORLD_H, camY0 + viewH + TILE_PX);
      for (let x = gx0; x <= gx1; x += TILE_PX) {
        const sx = x - camX0 + 0.5;
        ctx.beginPath(); ctx.moveTo(sx, gy0 - camY0); ctx.lineTo(sx, gy1 - camY0); ctx.stroke();
      }
      for (let y = gy0; y <= gy1; y += TILE_PX) {
        const sy = y - camY0 + 0.5;
        ctx.beginPath(); ctx.moveTo(gx0 - camX0, sy); ctx.lineTo(gx1 - camX0, sy); ctx.stroke();
      }
    }

    if(!state.photo)control.draw(ctx,camX0,camY0,tSec);

    const gardenView=xiView(state.player);
    function retreat(b){
      if(!gardenView||!behindXi(b))return 0;
      return Math.round((2146-b.y)*gardenView)
    }
    // 3. Independent Cast Shadow Layer
    for (const b of BUILDING_INSTANCES) {
      const pack = buildingPacks[b.spriteKey];
      const sx = b.x - camX0;
      const sy = b.y - camY0;
      if (sx > viewW + 40 || sy > viewH + 40 || sx + pack.shadow.width < -40 || sy + pack.shadow.height < -40) continue;
      const cut=retreat(b);
      if(cut)ctx.drawImage(pack.shadow,0,cut,pack.shadow.width,pack.shadow.height-cut,sx,sy+cut,pack.shadow.width,pack.shadow.height-cut);
      else ctx.drawImage(pack.shadow, sx, sy);
    }
    ctx.fillStyle = 'rgba(26, 36, 74, 0.34)';
    for (const tr of TREE_PLACEMENTS) {
      const sx = Math.round(tr.x - camX0);
      const sy = Math.round(tr.y - camY0);
      if (sx < -220 || sy < -85 || sx > viewW + 48 || sy > viewH + 20) continue;
      if(wx.sun){
        const m=treeMetaResp[tr.kind];
        wx.shadow(ctx,treeImages.summer[tr.kind],m.ax,m.ay,sx,sy,true)
      }
      ctx.beginPath();
      ctx.ellipse(sx + 6, sy + 2, 22, 9, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. Strict Y-Sorted Drawables (uses b.sortY so front walkable steps never occlude player!)
    const drawables = [];
    fences(drawables,ctx,camX0,camY0,viewW,viewH,isWinter);
    let covered=false;
    const inside=[];
    function layerAt(x,y){
      return visible.some(l=>x>=l.x&&x<l.x+l.w&&y>=l.top&&y<l.y+l.h) ? inside : drawables;
    }
    animateCampus(layerAt,ctx,state,dt,tSec,camX0,camY0,viewW,viewH);
    watchmen(layerAt,ctx,state,tSec,camX0,camY0,viewW,viewH);

    for (const b of BUILDING_INSTANCES) {
      const pack = buildingPacks[b.spriteKey];
      const img = isWinter ? pack.winter : pack.body;
      const sx = b.x - camX0;
      const sy = b.y - camY0;
      if (sx > viewW + 40 || sy > viewH + 40 || sx + img.width < -40 || sy + img.height < -40) continue;
      drawables.push({
        sortY: b.sortY,
        draw() {
          const cut=retreat(b);
          if(cut){ctx.save();ctx.beginPath();ctx.rect(sx,sy+cut,img.width,img.height);ctx.clip()}
          const u=Math.round(state.player.x-b.x),v=Math.round(state.player.y-b.y-15);
          const occludes=state.player.y<b.sortY&&u>=0&&v>=cut&&u<img.width&&v<img.height&&opacity.get(b.spriteKey)[v*img.width+u]>170;
          const fade=b.art&&b.art!=='rail'&&occludes;
          if(fade){ctx.save();ctx.globalAlpha=.28}
          ctx.drawImage(img,sx,sy);
          if(fade)ctx.restore();
          if(wx.active&&!fade)wx.facade(ctx,b,pack,sx,sy);
          if(cut){
            ctx.restore();
            ctx.fillStyle=isWinter?'#e3eff8':'#cbbfa8';ctx.fillRect(sx+4,sy+cut,img.width-8,2);
            ctx.fillStyle='#514d56';ctx.fillRect(sx+4,sy+cut+2,img.width-8,2)
          }
          if(occludes&&!b.art)covered=true;
        },
      });
    }

    const curTrees = isWinter ? treeImages.winter : treeImages.summer;
    for (const tr of TREE_PLACEMENTS) {
      const img = curTrees[tr.kind];
      const meta = treeMetaResp[tr.kind];
      if (!img || !meta) continue;
      const sx = Math.round(tr.x - meta.ax - camX0);
      const sy = Math.round(tr.y - meta.ay - camY0);
      if (sx > viewW + 32 || sy > viewH + 32 || sx + img.width < -32 || sy + img.height < -32) continue;
      const swayX = Math.round(Math.sin(tSec * 1.8 + tr.x * 0.05) * 0.65);
      drawables.push({
        sortY: tr.y,
        draw() {
          if(Math.abs(state.player.x-tr.x)<25&&state.player.y<tr.y&&state.player.y>tr.y-meta.ay)ctx.globalAlpha=.23;
          if(wx.active)wx.foliage(ctx,img,sx,sy,tr);
          else ctx.drawImage(img, sx + swayX, sy);
          ctx.globalAlpha=1;
        },
      });
    }

    const curProps = isWinter ? propSets.winter : propSets.summer;
    for (const pr of PROP_PLACEMENTS) {
      const pArt = curProps[pr.kind];
      if (!pArt) continue;
      if(wx.sun&&pr.light&&Math.abs(pr.x-state.cam.x)<viewW/2+110&&Math.abs(pr.y-state.cam.y)<viewH/2+60)wx.shadow(ctx,pArt.canvas,pArt.ax,pArt.ay,pr.x-camX0,pr.y-camY0);
      const sx = Math.round(pr.x - pArt.ax - camX0);
      const sy = Math.round(pr.y - pArt.ay - camY0);
      if (sx > viewW + 32 || sy > viewH + 32 || sx + pArt.canvas.width < -32 || sy + pArt.canvas.height < -32) continue;
      drawables.push({
        sortY: pr.y,
        draw() {
          ctx.drawImage(pArt.canvas, sx, sy);
        },
      });
    }

    blossoms(ctx,camX0,camY0,wx);
    trip.layer(ctx,layerAt,camX0,camY0);
    const bridgeLift = xiRise(state.player.x,state.player.y);
    layerAt(state.player.x,state.player.y).push({
      sortY: state.player.y,
      draw() {
        if(trip.sitting(ctx,playerSprites,camX0,camY0))return;
        const frames = playerSprites[state.player.dir];
        const fIdx = state.player.moving ? (Math.floor(state.player.walkPhase) & 3) : 0;
        const x=Math.round(state.player.x-camX0),y=Math.round(state.player.y-bridgeLift-camY0);
        const lift=state.player.running&&(fIdx&1)?2:0;
        if(wx.sun&&!passage)wx.shadow(ctx,frames[fIdx],12,30,x,y);
        ctx.drawImage(frames[fIdx],x-12,y-30-lift);
        if(wx.canopy&&!passage&&!state.lake.playing)umbrella(ctx,x,y-lift,wx.canopy);
        if(!state.lake.playing&&!state.photo&&!document.body.classList.contains('clear')){
          const sy=y-(wx.canopy&&!passage?49:38)-lift;
          ctx.fillStyle='#482e2b';ctx.fillRect(x-5,sy,11,4);ctx.fillRect(x-3,sy+4,7,2);ctx.fillRect(x-1,sy+6,3,2);
          ctx.fillStyle='#ffdf70';ctx.fillRect(x-4,sy+1,9,2);ctx.fillRect(x-2,sy+3,5,2);ctx.fillRect(x,sy+5,1,1)
        }
      },
    });

    drawables.sort((a, b) => a.sortY - b.sortY);
    for (const item of drawables) item.draw();
    for(const lane of visible)floorView(ctx,lane,camX0,camY0,visible);
    if(!state.photo&&visible.length&&state.player.target){
      ctx.save();ctx.beginPath();
      for(const l of visible)ctx.rect(l.x-camX0,l.top-camY0,l.w,l.y+l.h-l.top);
      ctx.clip();control.draw(ctx,camX0,camY0,tSec);ctx.restore()
    }
    inside.sort((a,b)=>a.sortY-b.sortY);
    for(const item of inside)item.draw();
    state.covered=covered&&!passage;
    if(state.covered&&!state.photo){
      const x=Math.round(state.player.x-camX0),y=Math.round(state.player.y-camY0);
      ctx.fillStyle='#332132';ctx.fillRect(x-6,y-10,13,5);ctx.fillRect(x-4,y-5,9,3);ctx.fillRect(x-2,y-2,5,2);
      ctx.fillStyle='#ffe69a';ctx.fillRect(x-4,y-9,9,3);ctx.fillRect(x-2,y-6,5,2);ctx.fillRect(x,y-4,1,2)
    }

    if(!state.photo)control.feedback(ctx,camX0,camY0);
    // 5. Atmosphere & Eastward Filmic Lighting Layer
    if(wx.active)wx.sky(ctx,visible);
    else if (state.mode === 'day') {
      // Explicit source-over reset prevents state leak after switching back from dusk/night!
      lightCtx.globalCompositeOperation = 'source-over';
      lightCtx.clearRect(0, 0, viewW, viewH);
      lightCtx.fillStyle = '#ffffff';
      lightCtx.fillRect(0, 0, viewW, viewH);
      for (let i = 0; i < 38; i++) {
        const cx = ((tSec * 12 + i * 310) % (WORLD_W + 260)) - 130 - camX0;
        const cy = 120 + (i % 11) * 340 + Math.sin(tSec * 0.25 + i) * 28 - camY0;
        if (cx < -140 || cx > viewW + 140 || cy < -140 || cy > viewH + 140) continue;
        const g = lightCtx.createRadialGradient(cx, cy, 20, cx, cy, 128);
        g.addColorStop(0, 'rgba(198, 208, 232, 0.52)');
        g.addColorStop(1, 'rgba(255, 255, 255, 0)');
        lightCtx.fillStyle = g;
        lightCtx.fillRect(cx - 128, cy - 128, 256, 256);
      }
      ctx.save();
      ctx.globalCompositeOperation = 'multiply';
      ctx.drawImage(lightCanvas, 0, 0);
      ctx.restore();

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const sunGrad = ctx.createRadialGradient(viewW * 0.12, viewH * 0.08, 10, viewW * 0.12, viewH * 0.08, viewW * 0.72);
      sunGrad.addColorStop(0, 'rgba(255, 226, 158, 0.16)');
      sunGrad.addColorStop(0.6, 'rgba(255, 206, 128, 0.05)');
      sunGrad.addColorStop(1, 'rgba(255, 200, 120, 0)');
      ctx.fillStyle = sunGrad;
      ctx.fillRect(0, 0, viewW, viewH);

      for (const m of motes) {
        m.x = (m.x + m.vx * dt + WORLD_W) % WORLD_W;
        m.y = (m.y + (m.vy + Math.sin(tSec * 1.5 + m.phase) * 2.5) * dt + WORLD_H) % WORLD_H;
        const sx = Math.round(m.x - camX0);
        const sy = Math.round(m.y - camY0);
        if (sx < 0 || sy < 0 || sx >= viewW || sy >= viewH) continue;
        const alpha = 0.28 + 0.35 * Math.sin(tSec * 2.2 + m.phase);
        ctx.fillStyle = `rgba(255, 240, 188, ${alpha.toFixed(2)})`;
        ctx.fillRect(sx, sy, 1, 1);
      }
      ctx.restore();
    } else if (state.mode === 'dusk' || state.mode === 'night') {
      const isNight = state.mode === 'night';
      lightCtx.globalCompositeOperation = 'source-over';
      lightCtx.fillStyle = isNight ? '#353e72' : '#c8927c';
      lightCtx.fillRect(0, 0, viewW, viewH);

      lightCtx.globalCompositeOperation = 'lighter';
      const punchLight = (wx, wy, rad, col) => {
        const sx = wx - camX0;
        const sy = wy - camY0;
        if (sx < -rad || sy < -rad || sx > viewW + rad || sy > viewH + rad) return;
        const g = lightCtx.createRadialGradient(sx, sy, 4, sx, sy, rad);
        g.addColorStop(0, col);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        lightCtx.fillStyle = g;
        lightCtx.fillRect(sx - rad, sy - rad, rad * 2, rad * 2);
      };

      for (const pr of PROP_PLACEMENTS) {
        if (!pr.light) continue;
        punchLight(pr.x, pr.y - 10, isNight ? 84 : 58, isNight ? 'rgba(255, 182, 74, 0.96)' : 'rgba(255, 200, 118, 0.58)');
      }
      for (const b of BUILDING_INSTANCES) {
        for (const pl of b.porchLights) {
          punchLight(pl.x, pl.y, isNight ? pl.r : Math.round(pl.r * 0.72), isNight ? 'rgba(255, 192, 86, 0.92)' : 'rgba(255, 206, 126, 0.54)');
        }
      }
      for(const lane of visible){
        const across=lane.w>lane.y+lane.h-lane.top+30;
        const length=across?lane.w:lane.y+lane.h-lane.top;
        for(let t=18;t<length;t+=64){
          punchLight(lane.x+(across?t:lane.w/2),lane.top+(across?8:t)-12,56,
            isNight?'rgba(255,195,104,.60)':'rgba(255,190,120,.25)')
        }
      }
      punchLight(state.player.x, state.player.y - 6, isNight ? 46 : 24, isNight ? 'rgba(255, 216, 152, 0.52)' : 'rgba(255, 214, 140, 0.16)');

      ctx.save();
      ctx.globalCompositeOperation = 'multiply';
      ctx.drawImage(lightCanvas, 0, 0);
      ctx.restore();

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = isNight ? 1.0 : 0.68;
      for(const passage of visible){
        ctx.beginPath();ctx.rect(0,0,viewW,viewH);
        ctx.rect(passage.x-camX0,passage.top-camY0-30,passage.w,passage.y+passage.h-passage.top+30);
        ctx.clip('evenodd')
      }
      for (const b of BUILDING_INSTANCES) {
        const pack = buildingPacks[b.spriteKey];
        const sx = b.x - camX0;
        const sy = b.y - camY0;
        if (sx > viewW + 40 || sy > viewH + 40 || sx + pack.glow.width < -40 || sy + pack.glow.height < -40) continue;
        if(!retreat(b))ctx.drawImage(pack.glow, sx, sy);
      }

      for (const pr of PROP_PLACEMENTS) {
        if (!pr.light) continue;
        const sx = Math.round(pr.x - camX0);
        const sy = Math.round(pr.y - 36 - camY0);
        if (sx < -42 || sy < -42 || sx > viewW + 42 || sy > viewH + 42) continue;
        const g = ctx.createRadialGradient(sx, sy, 2, sx, sy, isNight ? 34 : 22);
        g.addColorStop(0, isNight ? 'rgba(255, 234, 152, 0.92)' : 'rgba(255, 226, 148, 0.52)');
        g.addColorStop(0.45, isNight ? 'rgba(255, 178, 72, 0.34)' : 'rgba(255, 186, 92, 0.18)');
        g.addColorStop(1, 'rgba(255, 165, 65, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(sx - 34, sy - 34, 68, 68);
      }
      ctx.restore();
    } else if (state.mode === 'snow') {
      // Crisp winter atmosphere + cozy Eastward warm lantern halos on snow-covered pavilion & streetlamps!
      ctx.fillStyle = 'rgba(206, 224, 245, 0.14)';
      ctx.fillRect(0, 0, viewW, viewH);

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      // Warm palace lantern glow spilling onto snowy Xin Garden pavilion terrace
      const pav = BUILDING_INSTANCES.find((b) => b.id === 'xin_pavilion');
      if (pav) {
        const sx = pav.x - camX0;
        const sy = pav.y - camY0;
        if (sx < viewW + 40 && sx + 96 > -40 && sy < viewH + 40 && sy + 112 > -40) {
          ctx.globalAlpha = 0.62;
          ctx.drawImage(buildingPacks.xin_pavilion.glow, sx, sy);
        }
      }
      // Subtle warm golden halos around snow-frosted twin-globe streetlamps
      ctx.globalAlpha = 1.0;
      for (const pr of PROP_PLACEMENTS) {
        if (!pr.light) continue;
        const sx = Math.round(pr.x - camX0);
        const sy = Math.round(pr.y - 36 - camY0);
        if (sx < -24 || sy < -24 || sx > viewW + 24 || sy > viewH + 24) continue;
        const g = ctx.createRadialGradient(sx, sy, 1, sx, sy, 20);
        g.addColorStop(0, 'rgba(255, 226, 152, 0.45)');
        g.addColorStop(1, 'rgba(255, 192, 98, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(sx - 20, sy - 20, 40, 40);
      }
      ctx.restore();

      for (const f of flakes) {
        f.x = (f.x + (f.vx + Math.sin(tSec * 1.6 + f.phase) * 5) * dt + WORLD_W) % WORLD_W;
        f.y = (f.y + f.vy * dt + WORLD_H) % WORLD_H;
        const sx = Math.round(f.x - camX0);
        const sy = Math.round(f.y - camY0);
        if (sx < 0 || sy < 0 || sx >= viewW || sy >= viewH) continue;
        ctx.fillStyle = f.size === 2 ? 'rgba(255,255,255,0.92)' : 'rgba(236,246,255,0.74)';
        ctx.fillRect(sx, sy, f.size, f.size);
      }
    }
    trip.top(ctx,camX0,camY0,dt);
    if(state.photo)photos.capture();
  }

  requestAnimationFrame(frame);
}

boot().catch((err) => {
  console.error('Boot error:', err);
  const el = document.getElementById('hud-zone');
  if (el) el.textContent = '加载失败: ' + err.message;
});
