import {BUILDING_INSTANCES,LANDMARKS} from './world.js';

// 只认有正门的实体。11、12 公寓地图落点在院门，实际楼门在西侧，两处都可进。
const doors=[];
for(const b of BUILDING_INSTANCES){
  if(b.noDoor||!/^(dorm|research)\d+$/.test(b.owner))continue;
  const place=LANDMARKS[b.owner],x=b.x+b.w/2,y=b.y+b.h-13;
  doors.push({place,x,y});
  if(Math.abs(place.spawn.x-x)>48)doors.push({place,x:place.spawn.x,y});
}

function atDoor({x,y}){
  for(const d of doors){
    if(y<d.y||y>d.y+60)continue;
    if((x-d.x)**2+(y-d.y-18)**2<=42**2)return d.place;
  }
  return null;
}

export function mountDormDoors(state,enter){
  const style=document.createElement('style');
  style.textContent=`
    #super #dorm-enter{border-color:var(--brass);color:var(--text);min-height:44px}
    #dorm-enter span{color:var(--gold);border-right:1px solid var(--line);padding-right:8px}
    body:has(dialog[open]) #dorm-enter{display:none}
    @media(pointer:coarse){#super #dorm-enter kbd{display:none}}
    @media(max-width:700px),(max-height:540px){
      #super #dorm-enter{gap:6px;padding:6px 10px;margin-right:max(0px,env(safe-area-inset-right) - var(--gap))}
      body:has(#dorm-enter:not([hidden])) #campus-hint{display:none}
    }
    @media(max-width:600px){#super #dorm-enter{margin-bottom:9px}}
  `;
  document.head.append(style);
  const button=document.createElement('button');
  button.id='dorm-enter';
  button.type='button';
  button.hidden=true;
  button.setAttribute('aria-keyshortcuts','E');
  const label=document.createElement('span'),key=document.createElement('kbd');
  key.textContent='E';
  button.append(label,'进寝室',key);
  document.getElementById('events').append(button);

  let shown=null;
  function update(){
    let place=atDoor(state.player);
    if(place&&(state.photo||state.lake?.sitting||state.lake?.playing||
      document.querySelector('dialog[open],body.clear,body.month-open,body.light-open,#tools:not([hidden])')))place=null;
    if(place===shown)return;
    shown=place;
    button.hidden=!place;
    if(place)label.textContent=place.label;
  }
  function activate(e){
    const previous=shown;
    update(); // 地图跳转、开弹窗和输入可能在同一帧发生，不能使用过期的门口。
    if(!shown||(e.type==='click'&&shown!==previous))return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const place=shown;
    shown=null;
    button.hidden=true;
    enter(place);
  }
  button.addEventListener('click',activate);
  window.addEventListener('keydown',e=>{
    if(e.key.toLowerCase()!=='e'||e.defaultPrevented||e.repeat||e.isComposing||e.altKey||e.ctrlKey||e.metaKey)return;
    if(e.target.isContentEditable||/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName))return;
    activate(e);
  },true);
  return update;
}
