import {mountRoommates} from './roommates.js';
import {timber as room} from './dorm-room.js';
import {createNavigation,distance,inRect} from './dorm-navigation.js';
import {mountDormDoors} from './dorm-doors.js';
import {paintDorm,setPose} from './dorm-art.js';
import {timeLabel,period} from './calendar-model.js';

const $=id=>document.getElementById('d-'+id);
const key='ddg.dorm.v1';
const plan={
 bed:['小睡 1 小时',60,30,0,'小睡'],
 desk:['学习 30 分钟',30,-12,18,'自习'],
 warm:['烤火 15 分钟',15,9,0,'烤火'],
 drink:['喝杯热茶',5,12,0,'喝茶'],
 books:['读书 15 分钟',15,-3,6,'读书'],
 table:['坐一会儿',15,5,0,'休息'],
 window:['看看窗外',5,3,0,'看风景'],
 locker:['查看床位',0,0,0,'']
};
function load(){
 let v={},old=false;
 try{
   const current=JSON.parse(localStorage.getItem(key));
   old=!current;
   v=current||JSON.parse(localStorage.getItem('dongdiangu-dorm-four-v1'))?.timber||{}
 }catch{}
 const num=(k,def,max=1e9)=>Number.isInteger(v[k])&&v[k]>=0&&v[k]<=max?v[k]:def;
 return {energy:num('energy',room.energy,100),coins:num('coins',room.coins),xp:num('xp',18),
   lastStudy:old?-1:num('lastStudy',-1),
   journal:Array.isArray(v.journal)?v.journal.filter(s=>typeof s==='string').slice(0,12):[]}
}
const arrows={arrowup:[0,-1],w:[0,-1],arrowdown:[0,1],s:[0,1],arrowleft:[-1,0],a:[-1,0],arrowright:[1,0],d:[1,0]};
const signed=n=>(n>0?'+':'−')+Math.abs(n);
export function mountDorm(state,control,cue){
 const dialog=document.getElementById('dorm'),canvas=$('canvas'),ctx=canvas.getContext('2d');
 const stats=load(),held=new Set(),stick=$('pad'),sprite=document.createElement('canvas');
 const layout=dialog.querySelector('.d-layout'),menu=$('shade'),art=new Image(),spots=room.spots.slice().reverse();
 sprite.width=192;sprite.height=32;
 let nav,player,hovered,selected,path=[],arrival,distanceWalked=0;
 let pad=null,axis=[0,0],toastTimer,nightTimer,night=false,lastDraw=-1,dirty=true;
 const clock=()=>state.dormClock.read();
 const mates=mountRoommates(clock,()=>{stop();choose(null);hovered=null},notify);
 const sky=()=>state.mode==='after'&&state.weather.rain>.15?'rain':state.mode;
 const table=room.spots.find(s=>s.kind==='table');
 function notify(text){
   clearTimeout(toastTimer);
   $('toast').textContent=text;$('toast').hidden=false;
   toastTimer=setTimeout(()=>$('toast').hidden=true,2600)
 }
 function refresh(){
   const {date,minute,day}=clock();
   $('date').textContent=date.month+'月'+date.date+'日 周'+date.weekday;
   $('time').textContent=timeLabel(minute);
   $('weather').textContent='第'+day+'天　'+({rain:'阵雨',snow:'落雪',after:state.weather.sun>.7?'夕照':'雨歇'}[sky()]||period(minute));
   $('energy').textContent=stats.energy+' / 100';
   $('energy-bar').style.width=stats.energy+'%';
   $('level').textContent='Lv. '+(1+Math.floor(stats.xp/60));
   $('xp').textContent=stats.xp%60+' / 60';
   $('xp-bar').style.width=(stats.xp%60/60*100)+'%';
   $('money').textContent=stats.coins.toLocaleString('zh-CN');
   dirty=true
 }
 function resetPad(){
   pad=null;axis=[0,0];stick.firstElementChild.style.transform=''
 }
 function stop(){path=[];arrival=null;held.clear();resetPad();dirty=true}
 function stand(){
   player.pose='stand';player.poseAnchor=null;player.poseLabel='';
   dirty=true
 }
 function choose(spot){
   selected=spot;dirty=true;
   $('act').hidden=!spot;dialog.classList.toggle('choosing',!!spot);
   if(!spot)return;
   const [title,mins,energy,xp]=plan[spot.kind];
   $('furniture').textContent=spot.name;
   const info=[energy?'精力 '+signed(energy):'',xp?'经验 +'+xp:'',mins&&mins<15?mins+' 分钟':''].filter(Boolean);
   $('effect').textContent=info.join('　')||'床位左边 1–3 号，右边 4–6 号。';
   $('do').textContent=title;$('night').hidden=spot.kind!=='bed';
 }
 function enter(){
   if(dialog.open||document.querySelector('dialog[open]')||state.photo)return;
   state.dormClock.prepare();control.cancel();state.player.moving=false;
   nav??=createNavigation(room);
   player={position:[room.spawn[0],room.spawn[1]-24],direction:'up',pose:'stand'};
   distanceWalked=0;lastDraw=-1;hovered=null;night=false;
   layout.inert=false;menu.hidden=true;$('sleep').hidden=true;$('toast').hidden=true;stop();choose(null);
   const api=window.NeepuCharacters100,id=document.getElementById('look').dataset.character;
   const ch=api.CHARACTERS.find(a=>a.id===id)||api.CHARACTERS[0];
   sprite.getContext('2d').putImageData(new ImageData(api.renderSpriteSheet192x32(ch),192,32),0,0);
   const face=$('face').getContext('2d');face.clearRect(0,0,24,34);face.drawImage(document.getElementById('self'),0,0);
   $('name').textContent=document.getElementById('traveler').textContent;
   if(!art.naturalWidth)art.src=dialog.dataset.art;
   mates.enter();refresh();dialog.showModal();canvas.focus({preventScroll:true});cue([392,523,659])
 }
 art.onload=()=>{dirty=true};
 art.onerror=()=>notify('寝室底图未能加载，可出门后重试。');
 function leave(){
   if(!dialog.open||night)return;
   clearTimeout(nightTimer);clearTimeout(toastTimer);
   stop();control.cancel();dialog.close();cue([523,392])
 }
 document.getElementById('go-dorm').onclick=enter;
 document.getElementById('pass-home').onclick=()=>{document.getElementById('pass').close();enter()};
 $('out').onclick=leave;
 dialog.oncancel=e=>{e.preventDefault();back()};
 function back(){
   if(night)return;
   if(!menu.hidden)closeList();
   else if(selected)choose(null);
   else if(player.pose!=='stand')stand();
   else if(path.length)stop();
   else leave()
 }
 function closeList(){layout.inert=false;menu.hidden=true;canvas.focus({preventScroll:true})}
 function list(kind){
   if(night)return;
   stop();choose(null);hovered=null;
   $('heading').textContent={log:'寝室手记',spots:'要去哪儿？',beds:'六人床位'}[kind];
   const box=$('list');box.replaceChildren();box.dataset.kind=kind;
   if(kind==='log'){
     for(const line of stats.journal.length?stats.journal:['还没有记录。去书桌读会儿书吧。']){
       const row=document.createElement('p');row.textContent=line;box.append(row)
     }
   }else{
     for(const group of ['bed','desk','other']){
       if(kind==='beds'&&group!=='bed')continue;
       const row=document.createElement('div');row.className='d-grid';
       for(const s of room.spots.filter(s=>(['bed','desk'].includes(s.kind)?s.kind:'other')===group)){
         const b=document.createElement('button');b.textContent=s.name;b.onclick=()=>{closeList();travel(s.approach,s)};
         row.append(b)
       }
       box.append(row)
     }
   }
   layout.inert=true;menu.hidden=false;box.scrollTop=0;$('dismiss').focus({preventScroll:true})
 }
 $('dismiss').onclick=closeList;
 menu.onclick=e=>{if(e.target===menu)closeList()};
 $('log').onclick=()=>list('log');$('spots').onclick=()=>list('spots');
 $('skip').onclick=()=>{choose(null);canvas.focus()};
 function act(overnight=false){
   if(night||!selected)return;
   const s=selected,[title,minutes,energy,xp,label]=plan[s.kind];
   if(s.kind==='locker'){list('beds');return}
   if(stats.energy+energy<0){notify('精力不够了，先喝茶或睡一会儿吧。');return}
   const before=clock(),bonus=s.kind==='desk'&&stats.lastStudy!==before.day;
   const gain=overnight?100-stats.energy:Math.min(100-stats.energy,energy);
   stats.energy+=gain;stats.xp+=xp;
   if(bonus){stats.coins+=10;stats.lastStudy=before.day}
   if(['bed','desk','table','drink'].includes(s.kind))setPose(room,player,s.kind==='bed'?'sleep':'sit',s,label);
   else player.direction='up';
   state.dormClock.spend(minutes,overnight);
   const effects=[gain?'精力 '+signed(gain):'精力已满',xp?'经验 +'+xp:'',bonus?'今日首学 +10 金币':''].filter(Boolean);
   const msg=overnight?'早上好，精力已恢复。':effects.join(' · ');
   stats.journal.unshift('第 '+before.day+' 天 '+timeLabel(before.minute)+'　'+s.name+' · '+(overnight?'睡到次日 07:00':title)+'　'+effects.join(' · '));
   stats.journal.length=Math.min(12,stats.journal.length);
   let saved=true;
   try{localStorage.setItem(key,JSON.stringify(stats))}catch{saved=false}
   stop();choose(null);mates.stage();refresh();hovered=null;canvas.focus({preventScroll:true});
   const done=()=>notify(saved?msg:msg+'（仅本次有效）');
   if(overnight){
     night=true;$('sleep').hidden=false;$('sleep').textContent='翌日清晨　07:00';
     cue([392,330,262]);
     nightTimer=setTimeout(()=>{night=false;stand();$('sleep').hidden=true;done()},1860)
   }else{cue([523,659]);done()}
 }
 $('do').onclick=()=>act();$('night').onclick=()=>act(true);
 function closest(){
   let target=null,best=79;
   for(const spot of room.spots){
     const d=distance(player.position,spot.approach);
     if(d<best){target=spot;best=d}
   }
   return target
 }
 function use(){
   if(night||!menu.hidden)return;
   if(selected){act();return}
   if(player.pose!=='stand'){stand();return}
   if(path.length){stop();return}
   const s=closest()||table;
   travel(s.approach,s)
 }
 $('use').onclick=use;
 function travel(point,s){
   if(night||!menu.hidden)return;
   stop();stand();choose(null);hovered=null;
   const route=nav.route(player.position,point,s?63:26);
   if(!route?.length){if(s)notify('这边过不去，换条过道试试。');return}
   if(s&&distance(player.position,route.at(-1))<12){if(s.id==='door')leave();else choose(s);return}
   path=route;arrival=s
 }
 function coords(e){
   const r=canvas.getBoundingClientRect(),[x,y,w,h]=room.crop;
   return [x+(e.clientX-r.left)*w/r.width,y+(e.clientY-r.top)*h/r.height]
 }
 function hit(p){
   if(p[1]>=950&&Math.abs(p[0]-room.spawn[0])<84)return {id:'door',approach:room.spawn};
   return spots.find(s=>inRect(p,s.hit))
 }
 canvas.onpointermove=e=>{
   if(e.pointerType==='touch'||night)return;
   const s=hit(coords(e));
   if(s!==hovered){hovered=s;dirty=true;canvas.style.cursor=s?'pointer':'default'}
 };
 canvas.onpointerleave=()=>{hovered=null;dirty=true};
 canvas.onclick=e=>{
   if(!dialog.open||night)return;
   const point=coords(e);
   if(mates.interact(point))return;
   const s=hit(point);
   travel(s?.approach||point,s)
 };
 function manual(){
   path=[];arrival=null;hovered=null;stand();choose(null)
 }
 stick.onpointerdown=e=>{
   if(night||pad!==null||!menu.hidden)return;
   manual();stick.setPointerCapture(e.pointerId);pad=e.pointerId;stick.onpointermove(e)
 };
 stick.onpointermove=e=>{
   if(e.pointerId!==pad)return;
   const r=stick.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2;
   const len=Math.hypot(dx,dy),f=Math.min(1,r.width*.31/(len||1));
   axis=len<7?[0,0]:[dx/len,dy/len];
   stick.firstElementChild.style.transform='translate('+Math.round(dx*f)+'px,'+Math.round(dy*f)+'px)'
 };
 stick.onlostpointercapture=stick.onpointercancel=stick.onpointerup=e=>{if(e.pointerId===pad)resetPad()};
 window.addEventListener('blur',stop);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
 window.addEventListener('keydown',e=>{
   if(!dialog.open||mates.open||e.altKey||e.ctrlKey||e.metaKey)return;
   const k=e.key.toLowerCase();
   e.stopImmediatePropagation();
   if(!['e','j','escape',...Object.keys(arrows)].includes(k))return;
   e.preventDefault();
   if(night||e.repeat)return;
   if(k==='escape'){back();return}
   if(!menu.hidden){if(k==='j')closeList();return}
   if(k==='j'){list('log');return}
   if(k==='e'){use();return}
   manual();held.add(k)
 },true);
 window.addEventListener('keyup',e=>{held.delete(e.key.toLowerCase())},true);
 function move(dt){
   let [dx,dy]=axis;
   const p=player.position,before=p.slice();
   if(held.size||pad!==null){
     for(const k of held){dx+=arrows[k][0];dy+=arrows[k][1]}
     const speed=dt*310/(Math.hypot(dx,dy)||1);
     if(nav.canStand([p[0]+dx*speed,p[1]]))p[0]+=dx*speed;
     if(nav.canStand([p[0],p[1]+dy*speed]))p[1]+=dy*speed;
     if(dy>.35&&Math.abs(p[0]-room.spawn[0])<=64&&p[1]>=room.spawn[1]+4){leave();return false}
   }else if(path.length){
     const t=path[0],length=distance(p,t),amount=length?Math.min(1,dt*448/length):1;
     dx=t[0]-p[0];dy=t[1]-p[1];p[0]+=dx*amount;p[1]+=dy*amount;
     if(amount===1)path.shift();
     if(!path.length){
       const s=arrival;arrival=null;
       if(s?.id==='door'){leave();return false}
       if(s)choose(s)
     }
   }
   const moved=distance(before,p);
   if(moved>.01){
     distanceWalked+=moved;
     player.direction=Math.abs(dx)>Math.abs(dy)?dx>0?'right':'left':dy>0?'down':'up'
   }
   return moved>.01
 }
 function frame(dt,now){
   if(!dialog.open)return false;
   if(mates.open)return true;
   if(!night&&menu.hidden)mates.tick(dt);
   const moving=move(dt);
   if(!dialog.open)return true;
   if(!moving&&!dirty&&now-lastDraw<1/24)return true;
   lastDraw=now;dirty=false;
   const near=player.pose==='stand'?closest():null;
   const label=player.pose==='sleep'?'起床':player.pose==='sit'?'起身':path.length?'停下':near?'互动 · '+(near.id==='tea'?'热茶':near.name):'去公共桌';
   if($('use').textContent!==label)$('use').textContent=label;
   if(art.naturalWidth)paintDorm({ctx,room,player,art,sprite,minute:clock().minute,mode:sky(),now,moving,distanceWalked,
     people:mates.people,destination:path.at(-1),hovered:hovered?.hit?hovered:null,selected});
   return true
 }
 return {frame,checkDoors:mountDormDoors(state,enter)}
}
