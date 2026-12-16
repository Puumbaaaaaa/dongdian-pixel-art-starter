import assert from 'node:assert/strict';
import {walks,encounters} from './src/encounters.js';
import {isWalkable} from './src/world.js';
import {clearLine} from './src/navigation.js';

const point=([x,y])=>({x,y});
for(const routes of Object.values(walks)){
 for(const path of routes)for(let i=1;i<path.length;i++)
  assert(clearLine(point(path[i-1]),point(path[i])),'小径穿过障碍物');
}
for(const hz of [30,60]){
 let splashes=0;
 const state={campusDay:1,weather:{active:true,rain:.9,stir(){splashes++;return true}},
   player:{x:4528,y:2021,moving:false},cam:{x:4528,y:1956}};
 const scene=encounters(state,{width:680,height:420});
 const [cat,dog,squirrel]=state.animals;
 const tick=()=>scene.step(1/hz);
 function advance(seconds){
  for(let i=0;i<seconds*hz;i++){
   const before=state.animals.map(a=>[a.x,a.y]);
   tick();
   state.animals.forEach((a,k)=>{
    assert(isWalkable(a.x,a.y),a.id+' 走出了道路');
    assert(Math.hypot(a.x-before[k][0],a.y-before[k][1])*hz<=126,a.id+' 步幅过大');
   })
  }
 }
 advance(6);
 assert.deepEqual([cat.x,cat.y],walks.cat[0][0]);
 state.weather.rain=0;advance(120);
 assert(splashes>0);
 for(const a of state.animals){
  assert(a.visits>=walks[a.id][a.route].length);
  assert(scene.touch(a.x,a.y-9));
  assert.equal(a.pose,'look');
 }
 assert(!scene.touch(0,0));
 advance(3);
 assert(state.animals.every(a=>a.attention===0));
 state.player={x:dog.x,y:dog.y,moving:true};
 tick();assert(dog.avoid>0);
 state.player={x:200,y:200,moving:false};
 state.cam={x:dog.x,y:dog.y};state.campusDay=2;tick();
 assert.equal(dog.route,0);
 state.cam={x:squirrel.x,y:squirrel.y};tick();
 assert.equal(dog.route,1);
 advance(30);
 state.campusDay=3;tick();assert.equal(squirrel.route,0);
 state.cam=point(walks.squirrel[1][0]);tick();assert.equal(squirrel.route,0);
 state.cam={x:3724,y:2100};tick();
 assert.equal(squirrel.route,1);assert.equal(dog.route,0);
 advance(30);
 state.weather.rain=1;advance(25);
 assert.deepEqual([cat.x,cat.y],walks.cat[0][0]);
}
console.log('30 和 60 帧下，五条小径、避雨、走停、看人、避让、换日与镜头内连续性均通过。');
