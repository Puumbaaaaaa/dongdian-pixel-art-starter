import assert from 'node:assert/strict';
import {mountRoommates} from './src/roommates.js';
import {timber} from './src/dorm-room.js';
import {setPose} from './src/dorm-art.js';
import {createNavigation} from './src/dorm-navigation.js';
const node=()=>({style:{},append(){},addEventListener(){},getContext(){return {putImageData(){}}}});
globalThis.window={NeepuCharacters100:{CHARACTERS:[],renderSpriteSheet192x32(){}}};
globalThis.document={getElementById:()=>({parentNode:node(),...node()}),createElement:node};
globalThis.ImageData=class {};
let minute=900,day=1;
const team=mountRoommates(()=>({minute,day}),()=>{},()=>{});
const nav=createNavigation(timber);
const anchor=p=>p.poseAnchor||p.position;
let count=0;
function frame(player){
 const drawn=[];
 team.tick(1/30);
 team.people({},p=>drawn.push(p),player,{},false,0,count/30);
 assert.equal(drawn.length,6,'player and five roommates should be drawn at '+anchor(player));
 assert.deepEqual(drawn.map(p=>anchor(p)[1]),drawn.map(p=>anchor(p)[1]).sort((x,y)=>x-y));
 const others=drawn.filter(p=>p!==player);
 assert.equal(new Set(others.map(p=>p.i)).size,5);
 for(const a of others){
   if(a.pose==='stand')assert(nav.canStand(a.position),'blocked position '+a.position);
   if(player.poseAnchor)assert.notDeepEqual(anchor(a),anchor(player));
 }
 count++;return others;
}
const stand=position=>({position,pose:'stand'});
team.enter();
for(let x=557;x<887;x+=3)frame(stand([x,539]));
for(let x=886;x>=557;x-=3)frame(stand([x,524]));
for(const x of [568,875])for(let y=569;y<844;y+=4)frame(stand([x,y]));
for(day=1;day<=5;day++)for(minute of [900,1400]){
 team.stage();
 for(const s of timber.spots.filter(s=>s.kind==='bed'||s.kind==='desk')){
   const p=stand(s.approach.slice());setPose(timber,p,s.kind==='bed'?'sleep':'sit',s);
   frame(p);frame(stand(s.approach.slice()))
 }
}
console.log(count+' frames: five roommates, player, draw order, occupied beds and chairs OK');