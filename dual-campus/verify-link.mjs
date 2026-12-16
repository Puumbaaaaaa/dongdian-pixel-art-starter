import assert from 'node:assert/strict';
import {LANDMARKS,isWalkable,getZoneIdAt,TREE_PLACEMENTS} from './src/world.js';
import {clearLine,findRoute,followRoute} from './src/navigation.js';
import {booths,west,east,leftGate,rightGate,axis,paving,plaza,onBed,lane} from './src/link-plan.js';

const old=LANDMARKS['west-east'].spawn,arrival=LANDMARKS['east-entry'].spawn;
const stop=LANDMARKS.link.spawn;
const ring=(a,r=(plaza.r+plaza.bed)/2)=>({x:plaza.x+r*Math.cos(a),y:plaza.y+r*Math.sin(a)});
function check(x,y){
 assert(isWalkable(x,y),'不可走 '+[x,y]);
 if(x>=west&&x<east)assert(paving(x,y),'离开白色步道 '+[x,y]);
}
function walk(a,b){
 const path=findRoute(a,b);
 assert(path.length,'无路 '+JSON.stringify([a,b]));
 let prev=a;
 for(const p of path){
  const n=Math.ceil(Math.hypot(p.x-prev.x,p.y-prev.y)*2);
  for(let j=1;j<=n;j++)check(prev.x+(p.x-prev.x)*j/n,prev.y+(p.y-prev.y)*j/n);
  prev=p
 }
 for(const hz of [20,24,60,144])for(const speed of [118,235]){
  const route=path.slice(),p={...a};
  for(let i=0;route.length&&i<hz*20;i++){
   assert(followRoute(p,route,speed/hz),'寻路中断 '+[p.x,p.y]);
   check(p.x,p.y)
  }
  assert.deepEqual(p,b)
 }
}

check(stop.x,stop.y);
for(const x of [leftGate,rightGate])for(let y=-28;y<=28;y++)check(x,axis(x)+y);
assert(onBed(plaza.x,plaza.y));
assert(!isWalkable(plaza.x,plaza.y));
assert(!clearLine(ring(0),ring(Math.PI)));
assert.deepEqual(findRoute(stop,{x:plaza.x,y:plaza.y}),[]);
for(let i=0;i<720;i++){
 const a=i*Math.PI/360,p=ring(a),b=ring(a,plaza.bed-1);
 check(p.x,p.y);
 assert(!isWalkable(b.x,b.y),'可穿越花坛')
}
for(const side of [-1,1]){
 const route=lane(side);
 for(let j=0;j<route.length;j+=.5){
  const {x,y}=route.at(j);check(x,y)
 }
 const round=ring(side*Math.PI/2);
 walk(old,round);walk(round,arrival);
 walk(arrival,round);walk(round,old)
}
for(const [a,b] of [[old,arrival],[arrival,old],[old,stop],[stop,old],[arrival,stop],[stop,arrival]])walk(a,b);

// 门卫室和座位都不能穿过，白路两面能靠近值班位。
assert.equal(booths.length,2);
assert.equal(TREE_PLACEMENTS.filter(p=>onBed(p.x,p.y)).length,1);
for(const house of booths){
 const {cx,cy,seat}=house;
 const spot=LANDMARKS[house.id].spawn;check(spot.x,spot.y);
 assert.equal(getZoneIdAt(spot.x,spot.y),house.id);
 walk(stop,spot);walk(spot,stop);
 assert(!isWalkable(cx,cy-12)&&!isWalkable(seat.x,seat.y));
 const front={x:seat.x,y:seat.y+18},road={x:seat.x,y:axis(seat.x)};
 assert(isWalkable(front.x,front.y)&&clearLine(front,road));
 assert(findRoute(road,front).length&&findRoute(front,road).length)
}

// 指定步道之外的落脚点时，仍可进入两边的树间草坪并返回。
for(const side of [-1,1]){
 const x=plaza.x-200,grass={x,y:axis(x)+side*60},road={x,y:axis(x)};
 assert(!paving(grass.x,grass.y));
 assert(isWalkable(grass.x,grass.y));
 assert(findRoute(road,grass).length&&findRoute(grass,road).length)
}
console.log('新老校区双向步行与跑步通过 20/24/60/144 Hz，入口、两侧环路、花坛碰撞、两处门卫室、林间草坪和行人线路均通过。');
