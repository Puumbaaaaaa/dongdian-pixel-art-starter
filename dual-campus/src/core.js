import {BUILDING_INSTANCES,passages} from './plan.js';
import {localLake} from './water.js';

export const WORLD_COLS=156,WORLD_ROWS=128,WORLD_W=2496,WORLD_H=2048;
export const TENNIS_COURT_RECT={x:96,y:704,w:144,h:240},BASKETBALL_COURT_RECT={x:288,y:704,w:224,h:240};
export const lakeSdf=(x,y)=>localLake(x-304,y-464);
export const BRIDGE_INSTANCE={x:1600,y:848,w:112,h:64};
export const isOnBridgeDeck=(x,y)=>x>=1588&&x<=1724&&y>=870&&y<=889;
export const inPassage=(x,y)=>y>=1560&&y<=1740&&passages.some(p=>Math.abs(p.x-x)<=15);
const points=[
 ['stone-plaza','石头楼',1072,997,-65],['teach2','第二教学楼',1072,376,-90],
 ['xin-garden','芯园',1656,880,-8],['teach1','第一教学楼',1072,1792,-90],
 ['library','西区图书馆',2160,950,-90],['computer','计算机楼',1952,1352,-70],
 ['sports','西区球场',264,855,-32],['chem','化学楼',320,1340,-70],
 ['info','信息中心',1760,584,-80]
];
export const LANDMARKS=Object.fromEntries(points.map(([id,label,x,y,camOffsetY])=>[id,{id,label,spawn:{x,y},camOffsetY}]));
export function getZoneIdAt(x,y){
 if(x>=1460&&x<1920&&y>=650&&y<1100)return 'xin-garden';
 let d=Infinity,id='';
 for(const [key,,a,b,offset] of points){
  const r=(x-a)**2+(y-b-offset)**2;
  if(r<d){d=r;id=key}
 }
 return id
}
export const getZoneLabelAt=(x,y)=>LANDMARKS[getZoneIdAt(x,y)].label;

export const BEDS=[];
const trees=[],props=[];
function tree(x,y,t='elm'){trees.push({kind:'tree_'+t,x,y})}
const offsets={bench:[-14,-6,28,8],streetlamp:[-4,-4,8,6],planter:[-16,-8,32,10],bikerack:[-22,-6,44,10],sculpture:[-12,-10,24,14],noticeboard:[-18,-6,36,8],trashbin:[-5,-5,10,7]};
function prop(kind,x,y){props.push({kind,x,y,light:kind==='streetlamp',col:offsets[kind]})}
function pair(kind,offset,y,x=1072){for(const side of [-1,1])prop(kind,x+side*offset,y)}
function bed(x,y,w,h){BEDS.push({x,y,w,h})}
function plaza(cx,y,r){
 const short=y>=1300&&y<1400;
 pair('streetlamp',y===1776?98:r*.6|0,y,cx);if(!short)pair('streetlamp',r,y+106,cx);
 pair('planter',r-28,y+12,cx);if(!short)pair('bench',r-24,y+98,cx);
 prop('noticeboard',cx-r,y+52);prop('bikerack',cx+r,y+58);
}
pair('streetlamp',108,948);prop('noticeboard',916,970);prop('bikerack',1220,968);pair('bench',147,1024);plaza(1072,1776,234);plaza(2160,918,174);plaza(1952,1330,158);
plaza(320,1312,188);
for(const s of [-1,1]){
 bed(1072+s*184-34,906,68,20);
 bed(1072+s*84-30,1038,60,19)
}
prop('sculpture',924,1110);prop('bench',1220,1110);
for(const s of [-1,1]){
 const X=d=>1072+s*d;
 for(const y of [1144,1256]){
   bed(X(123)-38,y,80,30);
   prop('streetlamp',X(160),y+12)
 }
 prop('bench',X(90),1310);
 for(const y of [814,910,976])tree(X(252),y,y===910?'pine':'elm');
 for(const y of [756,834,936])tree(X(328),y,'poplar');
 for(const y of [354,494]){
   bed(X(182)-62,y,124,38);tree(X(180),y+20,'pine');
   prop('streetlamp',X(90),y+15)
 }
 prop('bench',X(130),449);prop('planter',X(226),441);
 prop('streetlamp',X(64),1360);prop('streetlamp',X(86),1512);
 for(const y of [160,254,340,430,518])tree(X(322),y,y%4?'elm':'pine');
 for(const y of [1620,1710,1800,1890,1990])tree(X(322),y,y%4?'poplar':'elm');
}
prop('noticeboard',820,508);prop('bikerack',1320,510);
for(const [x,y] of [[1550,862],[1752,862],[1656,1090],[1463,900],[1860,942],[2010,1050],[2240,1050],[1750,1156],[580,982],[258,977],[516,680],[66,680]])prop('streetlamp',x,y);
for(const [x,y] of [[1494,912],[1800,915],[1572,1082],[1720,1082],[2064,1052],[132,981],[445,981]])prop('bench',x,y);
for(const [x,y] of [[1484,804],[1500,722],[1794,708],[1860,768],[1462,996],[1532,1074],[1800,1056],[1858,1000],[1432,708],[1410,982]])tree(x,y,'willow');
for(let x=44;x<2450;x+=116) {
 if(Math.abs(x-1214)<32||Math.abs(x-930)<32||x<548||x>1720||Math.abs(x-1072)<90||Math.abs(x-624)<90||Math.abs(x-1520)<96||Math.abs(x-1920)<64)continue;
 tree(x,1360,x%8?'elm':'poplar');tree(x,1558,'poplar');
 prop('streetlamp',x+24,1382);
}
for(const x of [1976,2328,1816,2088])tree(x,x<1400?1346:x<1900?1188:x===2088?1210:804,'pine');
pair('streetlamp',115,560,1760);pair('bench',168,574,1760);
for(const [a,b,x1,y1] of [[0,0,550,548],[0,1540,558,2048],[1540,1536,2496,2048],[1510,0,2496,290],[2090,290,2496,556],[0,30,2496,98],[2358,688,2496,1360],[0,1044,108,1320],[2140,1150,2420,1340],[1570,1160,1784,1330],[0,681,64,985]]){
 let seed=a*85+b+71;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let y=b+42;y<y1;y+=47)for(let x=a+28;x<x1-10;x+=48){
   if(rand()<.28)continue;
   if(y<570||x>2290&&y>1030&&y<1160||x>560&&x<660||x>=1450&&x<1560||x>254&&x<355&&y>1520)continue;
   tree(x+Math.floor(rand()*22),y+Math.floor(rand()*17),['pine','poplar','elm','elm'][Math.floor(rand()*4)])
 }
}
export const TREE_PLACEMENTS=trees,PROP_PLACEMENTS=props;
export function buildWestCoreGrid(){
 const grid=new Uint8Array(WORLD_COLS*WORLD_ROWS);
 function fill(x,y,w,h,t=1){for(let j=y;j<y+h;j++)grid.fill(t,j*WORLD_COLS+x,j*WORLD_COLS+x+w)}
 function frame(x,y,w,h){fill(x,y,w,h,2);fill(x+1,y+1,w-2,h-2)}
 fill(42,35,50,3,3);frame(49,15,36,20);
 fill(94,24,37,13,3);frame(96,25,28,12);
 fill(53,48,28,13);frame(52,59,30,24);fill(54,56,26,10);
 fill(64,81,6,47,3);
 for(const x of [39,91])fill(x,53,4,35,3);
 fill(31,64,21,3,3);fill(41,77,12,3,3);fill(81,77,12,3,3);
 // 西区中轴两侧步道绕过主楼，留出二教前广场。
 fill(52,44,30,2,3);
 fill(52,46,2,14,3);fill(80,46,2,14,3);
 fill(81,54,49,2,3);fill(93,66,30,3,3);
 fill(112,52,7,8,1);frame(123,49,24,17);
 fill(119,55,3,35,3);fill(94,69,62,3,3);
 frame(111,78,22,13);frame(4,76,32,14);
 fill(3,42,32,21,3);fill(0,63,43,3,3);
 fill(15,42,3,34,3);fill(19,82,3,46,3);
 frame(49,105,36,16);
 for(const x of [57,74])fill(x,94,3,17,3);
 for(const x of [36,92]){
  fill(x,0,5,128,3);fill(x+1,0,3,128,4)
 }
 for(const y of [36,87]){
   fill(0,y,156,8,3);fill(0,y+1,156,5,4)
 }
 // 芯园沿岸走步道，南北车道在横向干道转弯。
 fill(92,43,5,25,0);
 fill(90,43,2,26,3);fill(117,43,3,26,3);
 fill(90,54,27,2,3);fill(90,67,30,2,3);
 fill(93,68,3,19,3);
 // 横纵车道交接处保持沥青连续。
 fill(37,0,3,128,4);fill(93,0,3,42,4);fill(93,88,3,40,4);
 fill(119,42,3,30,4);
 fill(93,69,63,3,4);fill(93,72,3,16,4);

 return grid
}
