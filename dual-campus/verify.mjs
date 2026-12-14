import assert from 'node:assert/strict';
import fs from 'node:fs';
import {WORLD_W,WORLD_H,DX,DY,BUILDING_INSTANCES as buildings,LANDMARKS,TREE_PLACEMENTS as trees,isWalkable} from './src/world.js';
import {NAMES} from './src/catalog.js';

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
for(const x of [930,1214])lineCheck(DX+x,DY+1512,0,1,318);
lineCheck(8884,1500,0,1,510);
lineCheck(6260,2148,1,0,428);
lineCheck(6688,2148,0,1,358);
lineCheck(6688,2506,1,0,504);
lineCheck(2100,2236,1,0,322);
lineCheck(2422,2236,0,-1,652);
lineCheck(2422,1584,1,0,260);
lineCheck(7970,1950,1,0,90);
lineCheck(4528,3100,0,1,252);
for(const x of [8511,8717])lineCheck(x,3220,0,1,248);
assert(!isWalkable(4422,3240));
assert(!isWalkable(8614,3360));
assert(!isWalkable(2980,2748));
assert(!isWalkable(3332,3325));
assert(!isWalkable(7354,1948));
assert(!isWalkable(7650,1480));
lineCheck(3340,2732,0,1,60);
lineCheck(2678,3036,1,0,78);
lineCheck(3940,3036,1,0,66);
lineCheck(3850,3296,0,1,58);
assert(!isWalkable(8014,1800));
assert(!isWalkable(9320,2312));
assert(isWalkable(DX+1308,DY+1704));
console.log('一教双通道、三教连廊、两段连接路、两处南门、五个田径场入口与围栏、水面、一教墙边均通过');
