import {timber} from './dorm-room.js';
import {setPose} from './dorm-art.js';
const $=id=>document.getElementById(id);
const slot='ddg.325.roommates.v1';
const traits=[
 ['摄影迷','拍照','窗边的光真好',[
   '下午我在石头楼前蹲了十分钟。有个学长看我半天，问我是不是把眼镜掉水里了。',
   '我在拍倒影啊。好不容易等到水面静了，一只麻雀跳进去洗澡了。',
   '后来挑照片，最好看的还真是那只麻雀。']],
 ['爱热闹','逛夜市','谁在哼歌？',[
   '咱屋是不是有人会唱歌？昨晚我在楼道听见了，还挺好听。',
   '我一推门，五个人一起低头看手机。你们是不是商量好了？',
   '行，今晚我先唱。跑调了你可得跟上啊。']],
 ['慢性子','听琴','再躺五分钟',[
   '我定了三个闹钟。第一个叫我翻个身，第二个提醒我还有一次机会。',
   '第三个？第三个响的时候，你已经在喊我名字了。',
   '你明早要是听见我说“醒了”，别信。得等我坐起来。']],
 ['爱钻研','拼电路','笔又滚哪儿了',[
   '我把那支老断墨的笔拆开了。你猜怎么着？里面的弹簧装反了。',
   '写是能写了，可桌上还剩一截弹簧……',
   '破案了。那截是从我自动铅笔里掉出来的。']],
 ['健谈','找旧物','听我说个事儿',[
   '我在旧课本里翻出一张纸条，上面就写了四个字，别睡，看我。',
   '我把书翻了个遍，想知道到底让谁看谁。',
   '结果书背后贴了张小镜子。你说这人上课得多困啊。']]
];
function el(tag,cls,txt){
 const a=document.createElement(tag);a.className=cls;if(txt!==undefined)a.textContent=txt;return a
}
function action(label,fn,cls=''){
 const b=el('button',cls,label);b.type='button';b.onclick=fn;return b
}
function initCrew(){
 const names=['小满','阿遥','小川','林舟','栗子'];
 return names.map((name,i)=>({name,look:[15,59,32,81,24][i],trait:i,met:false,line:0}))
}
function load(){
  let x;
  try{x=JSON.parse(localStorage.getItem(slot))||JSON.parse(localStorage.getItem('ddg.325.walk.v1'))}catch{}
  const crew=initCrew();
  if(Array.isArray(x?.crew)&&x.crew.length===5)x.crew.forEach((p,i)=>{
    if(!p||typeof p.name!=='string'||!Number.isInteger(p.trait)||!traits[p.trait]||!Number.isInteger(p.look)||p.look<0||p.look>=100)return;
    crew[i]={name:p.name.trim().slice(0,6)||crew[i].name,look:p.look,trait:p.trait,met:!!p.met,line:[0,1,2].includes(p.line)?p.line:0}
  });
  return {crew}
}
const face=(api,ch)=>{const c=el('canvas','tr-face');c.width=48;c.height=68;api.renderPortrait(c,ch);return c};
export function mountRoommates(clock,pause,notify){
 const api=window.NeepuCharacters100,roster=api.CHARACTERS,save=load();
 const modal=$('tr-panel'),content=$('tr-body'),title=$('tr-title');
 const notes=$('d-canvas').parentNode;
 const stageBox=el('div','tr-stage');notes.append(stageBox);stageBox.append($('d-canvas'));
 const labels=Array.from({length:5},()=>{const b=el('span','tr-label');stageBox.append(b);return b});
 const balloon=el('span','tr-line');stageBox.append(balloon);
 const day=()=>clock().day;
 const homeOf=i=>[1,2,4,5,6][i];
 let actors=[],sprites=[],elapsed=0;
 function store(){
   try{localStorage.setItem(slot,JSON.stringify(save))}catch{notify('浏览器未能保存室友设置。')}
 }
 function close(){modal.close()}
 modal.oncancel=e=>{e.preventDefault();close()};
 $('tr-back').onclick=close;
 modal.onclick=e=>{if(e.target===modal)close()};
 function panel(label,kind=''){
   pause();
   content.replaceChildren();modal.dataset.kind=kind;title.textContent=label;
   if(!modal.open)modal.showModal();
   modal.querySelector('section').scrollTop=0;return content
 }
 modal.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&!e.isComposing){e.preventDefault();close()}
 });
 function sheet(look){
   const c=document.createElement('canvas');c.width=192;c.height=32;
   c.getContext('2d').putImageData(new ImageData(api.renderSpriteSheet192x32(roster[look]),192,32),0,0);
   return c
 }
 const bedAt=n=>timber.spots.find(s=>s.id==='bed-'+n);
 function stage(){
   sprites=save.crew.map(p=>sheet(p.look));
   const late=clock().minute<370||clock().minute>=1380;
   actors=save.crew.map((p,i)=>{
     const n=homeOf(i),left=n<4,actor={direction:left?'right':'left',position:[left?555:893,575],pose:'stand',i,n};
     const role=(i+day()-1)%5;
     if(late||role===4)setPose(timber,actor,'sleep',bedAt(n));
     else if(role===1||role===2){
       actor.pose='sit';actor.poseSide='center';actor.direction=role===1?'right':'left';
       actor.poseAnchor=[role===1?612:835,role===1?653:720]
     }else if(role===0)setPose(timber,actor,'sit',timber.spots.find(s=>s.id==='desk-'+n));
     else{actor.position=[707,536];actor.direction='down'}
     return actor
   });
 }
 function roommates(){
   const root=panel('325 · 室友','crew');
   save.crew.forEach((p,i)=>{
     const row=el('div','tr-row'),b=action('',()=>talk(i),'tr-person');
     b.append(face(api,roster[p.look]),el('span','',p.name),el('small','',traits[p.trait][0]));
     row.append(b,action('改',()=>editor(i)));root.append(row)
   });
   if(!save.crew.some(p=>p.met))root.append(action('随机换一组',()=>{
     const pool=['圆圆','阿行','筱禾','阿屿','林夏','小北','大齐','小满','李想','安安'];
     save.crew=initCrew().map((p,i)=>({...p,name:pool.splice(Math.floor(Math.random()*pool.length),1)[0],look:Math.floor(Math.random()*100),trait:(i+1+day())%5}));
     stage();store();roommates()
   }))
 }
 function editor(i){
   const root=panel('编辑室友','edit'),copy={...save.crew[i]},line=el('div','tr-looks'),portrait=el('div');
   function change(n){copy.look=(copy.look+n+100)%100;portrait.replaceChildren(face(api,roster[copy.look]))}
   change(0);line.append(action('◀',()=>change(-1)),portrait,action('▶',()=>change(1)));
   const name=el('input');name.maxLength=6;name.value=copy.name;name.setAttribute('aria-label','室友名字');
   const trait=el('select');trait.setAttribute('aria-label','性格和爱好');
   traits.forEach(([a,b],k)=>trait.add(new Option(a+' · '+b,k)));trait.value=copy.trait;
   root.append(line,name,trait,action('保存',()=>{
     copy.name=name.value.trim()||copy.name;if(copy.trait!==Number(trait.value))copy.line=0;copy.trait=Number(trait.value);save.crew[i]=copy;store();stage();roommates()
   },'tr-choice'))
 }
 function talk(i){
   const p=save.crew[i],[style,,,lines]=traits[p.trait];
   const root=panel(p.name+' · '+style,'talk'),row=el('div','tr-say');
   row.append(face(api,roster[p.look]),el('p','',lines[p.line]));
   const more=p.line<lines.length-1;
   p.met=true;p.line=(p.line+1)%lines.length;store();
   root.append(row);
   if(more)root.append(action('然后呢？',()=>talk(i),'tr-choice'));
   root.append(action('聊完了',close,'tr-choice'))
 }
 $('tr-crew').onclick=roommates;
 function enter(){elapsed=0;stage()}
 const anchor=a=>a.poseAnchor||a.position;
 // Keep all five sprites in the depth sort. Only a shared seat requires a change of pose.
 function makeRoom(a,player,dt){
   const [px,py]=anchor(player);
   if(a.poseAnchor&&player.poseAnchor&&a.poseAnchor[0]===px&&a.poseAnchor[1]===py){
     const spot=timber.spots.find(s=>s.id===(a.pose==='sit'?'desk-':'bed-')+a.n);
     const [x,rowY]=spot.approach,y=Math.max(530,rowY);
     a.resting=a.poseAnchor;a.restPose=a.pose;a.restDirection=a.direction;
     a.poseAnchor=null;a.pose='stand';a.position=[x,y];a.baseSpot=[x,y];a.direction=x<723?'right':'left'
   }else if(a.resting&&!player.poseAnchor&&Math.hypot(px-a.position[0],py-a.position[1])>72){
     a.poseAnchor=a.resting;a.resting=null;a.baseSpot=null;a.shift=0;a.side=0;a.pose=a.restPose;a.direction=a.restDirection
   }
   if(a.pose!=='stand')return;
   // A passing roommate steps to the side without changing the player's route.
   const [x,base]=a.baseSpot||a.position;
   const across=Math.abs(px-x);
   const beside=py-base;
   const near=across<90&&Math.abs(beside)<58;
   if(!near)a.side=0;
   else if(!a.side)a.side=beside<0?1:-1;
   const amount=Math.min(1,Math.max(0,(90-across)/48));
   const target=a.side*amount*(a.resting?14:28);
   const shift=a.shift||0,step=Math.min(dt,.08)*280;
   a.shift=shift+Math.max(-step,Math.min(step,target-shift));
   a.position=[x,base+Math.round(a.shift)]
 }
 let lastTime;
 function people(ctx,draw,player,sprite,moving,steps,t){
   const group=actors.map(a=>({a,s:sprites[a.i]}));
   const pacing=actors.find(a=>a.pose==='stand'&&!a.resting);
   if(pacing){
     const phase=elapsed%18,walk=phase<3||phase>=9&&phase<12;
     const j=phase<9?Math.min(1,phase/3):1-Math.min(1,(phase-9)/3);
     pacing.position=[Math.round(632+j*159),539];
     pacing.direction=walk?(phase<9?'right':'left'):'down';pacing.walking=walk
   }
   const dt=lastTime===undefined?1/30:Math.max(0,t-lastTime);
   lastTime=t;
   for(const a of actors)makeRoom(a,player,dt);
   const labelAt=(node,x,y,text)=>{
     node.hidden=false;
     const where=(x-255)/936*100+'%',height=(y-129)/910*100+'%';
     if(node.style.left!==where)node.style.left=where;
     if(node.style.top!==height)node.style.top=height;
     if(node.textContent!==text)node.textContent=text
   };
   group.push({a:player,s:sprite});
   group.sort((a,b)=>anchor(a.a)[1]-anchor(b.a)[1]);
   const active=actors[Math.floor(elapsed/6)%5];
   for(const {a,s} of group){
     const [x,y]=anchor(a),mine=a===player;
     if(!mine)labels[a.i].hidden=a.pose==='sleep';
     
     draw(a,s,mine?moving:a.walking,mine?steps:elapsed*64,t+(a.i||0)*.39);
     if(!mine&&a.pose!=='sleep'){
       const top=a.pose==='sit'?y-76:y-86;
       labelAt(labels[a.i],x,top-2,save.crew[a.i].name)
     }
   }
   balloon.hidden=true;
   const late=clock().minute>=1380||clock().minute<370;
   if(elapsed%6<3.8&&player.pose==='stand'&&!moving){
     const [x,y]=anchor(active),who=save.crew[active.i];
     const text=late?['睡了没？','睡了。','睡了还说话？','嘘，明早八点。','谁的闹钟响了？'][active.i]:traits[who.trait][2];
     if(late||active.pose!=='sleep')labelAt(balloon,Math.min(1040,Math.max(409,x)),active.pose==='sleep'?y-48:y-97,text)
   }
 }
 function interact([x,y]){
   const a=actors.findLast(a=>{
     const [ax,ay]=a.poseAnchor||a.position;
     return a.pose!=='sleep'&&Math.abs(ax-x)<36&&y>ay-95&&y<ay-7
   });
   if(!a)return false;
   talk(a.i);return true
 }
 return {enter,stage,interact,people,tick(dt){elapsed+=dt},get open(){return modal.open}}
}