import assert from 'node:assert/strict';
import {LANDMARKS,PROP_PLACEMENTS,isWalkable,water} from './src/world.js';
import {castable,marks} from './src/pond-net.js';
import {findRoute,followRoute} from './src/navigation.js';
const home=LANDMARKS['stone-plaza'].spawn,shore=LANDMARKS['xin-garden'].spawn;
const seats=PROP_PLACEMENTS.filter(a=>a.kind==='bench'&&a.x>=4896&&a.x<=5360&&a.y>=1712&&a.y<=2128);
assert.equal(seats.length,4);
assert.deepEqual(shore,{x:5112,y:1884});
assert(!water(5112,1904)&&isWalkable(5112,1904));
assert(!castable(5112,2000));
assert(isWalkable(4560,2029));
function check(a,b){
 for(const rate of [20,24,60,144]){
   const p={...a},route=findRoute(a,b);
   assert(route.length>0);
   for(let i=0;i<rate*20&&route.length;i++){
     assert(followRoute(p,route,118/rate));assert(isWalkable(p.x,p.y))
   }
   assert.equal(p.x,b.x);assert.equal(p.y,b.y)
 }
}
check(home,shore);
for(const {x,y} of seats){
 check(shore,{x,y:y+10});check({x,y:y+10},shore)
}
assert.equal(marks.length,6);
for(const [x,y] of marks){
 for(let i=-9;i<=9;i++)for(let j=-6;j<=6;j++){
  assert(castable(x+i,y+j),'目标不可捞取 '+[x+i,y+j]);
  assert(x+i>=5025&&x+i<=5150&&(x+i>=5030||y+j<=1815),'目标被遮挡');
  for(const u of [-7,7])for(const v of [-7,7])assert(water(x+i+u,y+j+v),'目标超出水面');
 }
}
console.log('石头楼、芯园南岸和四处长椅往返通过 20/24/60/144 Hz 步进。六件漂浮物均在北湖抛网范围内。');
