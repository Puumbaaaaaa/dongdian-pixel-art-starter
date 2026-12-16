import assert from 'node:assert/strict';
import fs from 'node:fs';
import {timber} from './src/dorm-room.js';
import {createNavigation,distance,inRect} from './src/dorm-navigation.js';
import {setPose} from './src/dorm-art.js';
const nav=createNavigation(timber),{spots,spawn}=timber,start=[spawn[0],spawn[1]-24];
assert(nav.canStand(start)&&nav.canStand(spawn));
assert(!nav.canStand([709,710]));
assert.equal(spots.length,18);
assert.equal(new Set(spots.map(s=>s.id)).size,18);
const png=fs.readFileSync(new URL(timber.image,import.meta.url));
assert.equal(png.readUInt32BE(0),0x89504e47);
assert.equal(spots.filter(s=>s.kind==='bed').length,6);
assert.equal(spots.filter(s=>s.kind==='desk').length,6);
assert.equal(spots.toReversed().find(s=>inRect([775,663],s.hit)).id,'tea');
const positions=[start];
for(const spot of spots){
 const route=nav.route(start,spot.approach,63);
 assert(route?.length,spot.id);
 const pt=route.at(-1);
 assert(nav.canStand(pt)&&distance(pt,spot.approach)<=63,spot.id);
 positions.push(pt);
 if(['bed','desk','table','drink'].includes(spot.kind)){
   const p={position:[...pt]};setPose(timber,p,spot.kind==='bed'?'sleep':'sit',spot);
   assert.deepEqual(p.position,pt);assert(p.poseAnchor.every(Number.isFinite));
   assert(inRect(p.poseAnchor,spot.hit)||spot.kind==='drink',spot.id)
 }
}
for(const p of positions){
 for(const q of [spawn,...positions.slice(1)]){
   const path=nav.route(p,q,63);
   assert(path?.length&&path.every(nav.canStand)&&distance(path.at(-1),q)<.01)
 }
}
console.log('325 暖木 18 个互动点、角色姿势、茶杯命中及 361 条路线检查通过。')
