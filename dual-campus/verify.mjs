import assert from 'node:assert/strict';
import fs from 'node:fs';
import {WORLD_W,WORLD_H,DX,DY,BUILDING_INSTANCES as buildings,LANDMARKS,TREE_PLACEMENTS as trees,isWalkable,getZoneIdAt} from './src/world.js';
import {NAMES} from './src/catalog.js';
import {visiblePassages} from './src/passages.js';
import {findRoute,followRoute} from './src/navigation.js';
import {lanes,groups} from './src/campus-life.js';
import {lane} from './src/link-plan.js';
for(const [x,y,d] of lanes)for(let i=0;i<=Math.abs(d);i++)
 assert(isWalkable(x+(d>0?i:0),y+(d<0?i:0)),'行人穿墙 '+x+','+y);
for(const [x,y] of groups)assert(isWalkable(x,y)&&isWalkable(x+25,y),'聊天点 '+x+','+y);
// 三教正门到横廊的直线穿过实体墙，必须绕门进入。
for(const [a,b] of [[[9354,2054],[9144,1814]],[[4246,2740],[4246,2500]],[[3850,3500],[3850,3240]],[[8033,1950],[7682,2020]]]){
 const from={x:a[0],y:a[1]},end={x:b[0],y:b[1]};
 const path=findRoute(from,end);
 assert(path.length,'无路 '+a+' 到 '+b);
 for(let i=0;i<5000&&path.length;i++){
   followRoute(from,path,2);
   assert(isWalkable(from.x,from.y),'寻路穿越障碍 '+JSON.stringify(from))
 }
 assert.deepEqual(from,end)
}
assert.deepEqual(findRoute({x:9354,y:2054},{x:9200,y:1950}),[]);
for(const [x,y,u,v] of [[9072,2730,9118,2861],[5216,1608,4805,1529],[9072,2730,9298,2993],[4528,2816,4594,2523]]){
 for(const speed of [118,235]){
   const p={x,y},goal={x:u,y:v},path=findRoute(p,goal);
   while(path.length)assert(followRoute(p,path,speed/60),'贴角中断 '+JSON.stringify(p));
   assert.deepEqual(p,goal)
 }
}

globalThis.window={};
await import('./src/characters-100.js');
const people=window.NeepuCharacters100.CHARACTERS;
assert.equal(new Set(people.map(p=>p.id)).size,100);
for(const g of ['male','female'])assert.equal(people.filter(p=>p.gender===g).length,50);
const files=fs.readdirSync(new URL('./assets/sprites/',import.meta.url));
for(let i=1;i<=33;i++){
 const stem='tree_'+String(i).padStart(2,'0')+'_';
 const f=files.find(s=>s.startsWith(stem)&&s.endsWith('.png'));
 assert(f&&files.includes('winter_'+f),stem);
}
for(const id of Object.keys(NAMES))assert(buildings.some(b=>b.owner===id||b.id==='neepu-'+id),id);
assert.equal(Object.keys(NAMES).length,52);
for(const x of [4370,4686]){
 assert(!isWalkable(x,2110),'配楼内侧不应再是空地');
 assert(isWalkable(x,1976),'主楼和配楼间要能通行');
}
for(const [i,b] of buildings.entries())for(const a of buildings.slice(0,i)){
 for(const r of a.colliders)for(const s of b.colliders){
   assert(!(s.x<r.x+r.w&&r.x<s.x+s.w&&s.y<r.y+r.h&&r.y<s.y+s.h),a.id+' overlaps '+b.id);
 }
}
const places=Object.values(LANDMARKS);
console.log(Object.keys(NAMES).length,'原图建筑 /',buildings.length,'楼体与构件 /',trees.length,'棵树 /',people.length,'人物');
const step=4,width=WORLD_W/step,count=width*WORLD_H/step;
const status=new Uint8Array(count),queue=new Int32Array(count);
const index=({x,y})=>Math.round(y/step)*width+Math.round(x/step);
let head=0,tail=0;
function visit(i){
 if(status[i]!==0)return;
 if(isWalkable(i%width*step,Math.floor(i/width)*step)){
   status[i]=1;queue[tail++]=i
 }else status[i]=2
}
visit(index(LANDMARKS.teach3.spawn));
while(head<tail){
 const i=queue[head++];visit(i-1);visit(i+1);visit(i-width);visit(i+width)
}
assert.deepEqual(places.filter(p=>!isWalkable(p.spawn.x,p.spawn.y)||status[index(p.spawn)]!==1).map(p=>p.label),[]);
console.log('由三教出发，4 像素四向步行可达',places.length,'处，遍历',tail,'个可行走点');
function lineCheck(x,y,dx,dy,n){
 for(let i=0;i<=n;i++,x+=dx,y+=dy)assert(isWalkable(x,y),'阻塞 '+x+','+y)
}
for(const x of [4386,4670])assert(!isWalkable(x,2680),'一教主体不应开洞');
assert(!isWalkable(3846,1444)&&!isWalkable(5956,1758));
for(const x of [4193,4774,8849])assert(!isWalkable(x,x===8849?1894:2675),'柱子不能穿过');
lineCheck(8884,1500,0,1,510);
for(const x of [4246,4798])lineCheck(x,2500,0,1,340);
lineCheck(4380,1336,1,0,296);
assert(!isWalkable(4528,1112)&&isWalkable(4360,1112)&&isWalkable(4680,1112),'二教双院');
lineCheck(8626,1780,0,1,190);
lineCheck(8626,1776,1,0,68);
lineCheck(9054,1734,1,0,44);
lineCheck(9359,1784,-1,0,64);
lineCheck(9531,1750,1,0,66);
for(const [x,y] of [[8626,1690],[9054,1670],[9359,1680],[9531,1660]])assert(!isWalkable(x,y));
lineCheck(8510,1970,1,0,116);
for(const [x,y] of [[9054,1700],[9359,1784],[9531,1732]])lineCheck(x,y,0,1,2054-y);
for(const x of [9144,9418])lineCheck(x,1530,0,1,284);
lineCheck(8884,1814,1,0,672);
for(let x=8884;x<=9556;x++)assert(visiblePassages({x,y:1814}).some(p=>p.cross));
for(const x of [9054,9359,9531])assert(visiblePassages({x,y:1814}).some(p=>!p.cross&&p.x<x&&x<p.x+p.w));
assert(visiblePassages({x:9132,y:1710}).length>0);
assert.equal(visiblePassages({x:9000,y:1570}).length,0);
lineCheck(9072,2726,1,0,120);
for(const [x,y] of [[9201,2726],[9132,1840],[9000,1910],[3652,2180],[2960,1948]])assert(!isWalkable(x,y),'穿墙 '+x+','+y);
assert(isWalkable(9132,1710),'三教 B、C 座之间是地面');
lineCheck(6260,2148,1,0,143);
lineCheck(7046,2508,1,0,162);
for(const side of [-1,1]){
 const path=lane(side);
 for(let d=0;d<=path.length;d++){
   const p=path.at(d);
   assert(isWalkable(p.x,p.y),'环路行人受阻 '+p.x+','+p.y)
 }
}
lineCheck(2100,2236,1,0,322);
lineCheck(2422,2236,0,-1,652);
lineCheck(2422,1584,1,0,260);
// 封住画面上的正门后，门外整条街都不应再通往学校或田径场。
function exteriorCheck(){
 const seen=new Uint8Array(count);
 let front=0,end=0;
 function stepTo(i){
   if(seen[i])return;
   const x=i%width*step,y=Math.floor(i/width)*step;
   seen[i]=2;
   if((y===3380&&Math.abs(x-4528)<=54)||(y===3356&&Math.abs(x-8614)<=164))return;
   if(isWalkable(x,y)){seen[i]=1;queue[end++]=i}
 }
 stepTo(index(LANDMARKS['west-south'].spawn));
 while(front<end){
   const i=queue[front++],x=i%width*step,y=Math.floor(i/width)*step;
   assert(y>=(x<6700?3380:3356),'校外绕行进入校园 '+x+','+y);
   stepTo(i-1);stepTo(i+1);stepTo(i-width);stepTo(i+width)
 }
 assert.equal(seen[index(LANDMARKS['east-south'].spawn)],1,'校外路未连通');
}
exteriorCheck();
assert.equal(getZoneIdAt(3850,3398),'outer-street');
assert.equal(getZoneIdAt(8614,3518),'outer-street');
assert.equal(getZoneIdAt(4528,3444),'west-south');
lineCheck(2610,3536,1,0,7550);
lineCheck(7970,1950,1,0,67);
lineCheck(4528,3100,0,1,430);
for(const x of [8511,8717])lineCheck(x,3220,0,1,248);
assert(!isWalkable(4422,3380));
assert(!isWalkable(8614,3360));
assert(!isWalkable(2980,2748));
assert(!isWalkable(3332,3325));
assert(!isWalkable(7354,1948));
assert(!isWalkable(7650,1480));
lineCheck(3340,2732,0,1,60);
lineCheck(2678,3036,1,0,78);
lineCheck(3940,3036,1,0,66);
assert(!isWalkable(3850,3326));
for(const x of [3850,4058,4188,5096,6100])assert(!isWalkable(x,3380));
for(const x of [7200,8050,8300,9000,9700])assert(!isWalkable(x,3356));
for(const x of [8048,8350])assert(!isWalkable(x,1950));
lineCheck(8198,1677,0,1,64);
lineCheck(8198,2394,0,1,58);
assert(!isWalkable(8014,1800));
assert(!isWalkable(9320,2312));
assert(isWalkable(DX+1308,DY+1704));
console.log('封门绕行、校外通街、两处南门、田径场四个校内入口、东区球场南北入口及连廊通过');
