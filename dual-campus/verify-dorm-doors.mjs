import assert from 'node:assert/strict';
import {BUILDING_INSTANCES,LANDMARKS,isWalkable} from './src/world.js';
import {mountDormDoors} from './src/dorm-doors.js';

// Use the real campus geometry and input handlers without requiring a browser dependency.
class Element extends EventTarget {
  append(...children){this.children=children}
  setAttribute(name,value){this[name]=value}
}
const events=new Element();
let overlay='';
globalThis.window=new EventTarget();
globalThis.document={
  head:new Element(),
  createElement:()=>new Element(),
  getElementById:id=>id==='events'?events:null,
  querySelector:s=>overlay&&s.split(',').includes(overlay)
};
const state={player:{},lake:{},activeLandmark:'dorm1'},visits=[];
const update=mountDormDoors(state,place=>visits.push(place));
const [button]=events.children;
const move=p=>{Object.assign(state.player,p);update()};
const key=(props={})=>window.dispatchEvent(Object.assign(new Event('keydown',{cancelable:true}),{key:'e'},props));
const click=()=>button.dispatchEvent(new Event('click',{cancelable:true}));
let otherKeys=0;
window.addEventListener('keydown',()=>otherKeys++,true);

const ids=new Set([1,3,4,5,6,7,8,9,10,11,12,13,14,15,16].map(n=>'dorm'+n).concat('research1','research2','research3'));
for(const place of Object.values(LANDMARKS)){
  move(place.spawn);
  if(!ids.has(place.id)){
    assert(button.hidden&&key(),place.label+' must not consume E');
    continue;
  }
  assert(isWalkable(place.spawn.x,place.spawn.y),place.label);
  assert(!button.hidden&&button.children[0].textContent===place.label,place.label);
  const before=otherKeys;
  assert(!key({key:'E'})&&otherKeys===before,'E priority at '+place.label);
  assert.equal(visits.at(-1),place);
  assert(button.hidden);

  const b=BUILDING_INSTANCES.find(b=>b.owner===place.id&&!b.noDoor);
  const x=b.x+b.w/2,y=b.sortY+10;
  assert(isWalkable(x,y),place.label+' front door');
  move({x,y});
  assert(!button.hidden&&!click());
  assert.equal(visits.at(-1),place);
  for(const p of [{x:x+78,y},{x,y:y-20},{x,y:y+82}]){
    move(p);
    assert(button.hidden&&click(),place.label+' outside entrance');
  }
}
assert.equal(visits.length,ids.size*2);
move(LANDMARKS.dorm1.spawn);
for(const props of [{repeat:true},{ctrlKey:true},{altKey:true},{metaKey:true},{isComposing:true},{key:'f'}])assert(key(props));
window.tagName='INPUT';assert(key());delete window.tagName;
for(const selector of ['dialog[open]','body.clear','body.month-open','body.light-open','#tools:not([hidden])']){
  overlay=selector;
  assert(key()&&button.hidden&&click(),selector);
  overlay='';update();
}
state.photo=true;update();
assert(button.hidden&&key()&&click());
state.photo=false;update();
Object.assign(state.player,LANDMARKS.dorm12.spawn);
assert(click(),'ignore stale button after teleport');
assert.equal(visits.length,ids.size*2);
assert(!key());
assert.equal(visits.at(-1),LANDMARKS.dorm12);
console.log('Dorm doors OK: 18 front doors, 18 map arrivals, other landmarks, overlays and input priority');
