// 场景共用人物画帧。挑战期间暂停校园移动，结束时保留场地坐标。
import {inXinGarden} from './world.js';
const $=id=>document.getElementById(id);
const fishTypes=[['锦鲤','#e9753e',31],['银鲫','#c4e1e4',12],['青鱼','#568c99',24],['金鱼','#ffb23f',7]];
function painter(c){
 c.imageSmoothingEnabled=false;
 const box=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h)};
 const dot=(x,y,a,b,color)=>{
   for(let j=-b;j<=b;j++){let dx=Math.round(a*Math.sqrt(1-j*j/(b*b)));box(x-dx,y+j,2*dx+1,1,color)}
 };
 const label=(msg,x,y,size,col,align='left')=>{
   c.textAlign=align;c.font='bold '+size+'px "Microsoft YaHei",sans-serif';c.fillStyle=col;c.fillText(msg,x,y)
 };
 const line=(x,y,u,v,col)=>{
   const d=Math.max(Math.abs(x-u),Math.abs(y-v),1);
   for(let j=0;j<=d;j++)box(x+(u-x)*j/d,y+(v-y)*j/d,1,1,col)
 };
 function trees(y,offset){
   for(let j=0;j<18;j++){
     const x=j*26-30-offset%26,h=10+(j*7)%9;
     box(x-2,y-h,4,h,'#674839');
     dot(x,y-h-5,15,13,'#2a564e');dot(x-2,y-h-8,13,12,'#528044');dot(x-4,y-h-13,9,7,'#87ad4d');
     dot(x+3,y-h-13,4,4,'#a3ba53')
   }
 }
 function fish(x,y,col){
   for(let i=0;i<6;i++)box(x-18+i,y-6+i,1,13-2*i,col);
   dot(x,y,12,6,'#283f4a');dot(x,y-1,11,5,col);dot(x+2,y+2,7,2,'#fff0cb');
   box(x+6,y-3,2,2,'#272d44');box(x-6,y-3,5,2,'#ffe0aa')
 }
 function pond(time,bite,player,caught,cast=1){
   box(0,0,360,160,'#f7d798');trees(41,0);
   for(let j=0;j<6;j++)box(0,35+j*22,360,23,['#75b8a6','#589f98','#408e8c','#28767b','#226272','#245462'][j]);
   for(let i=0;i<135;i++){
     const x=(i*73+time*(i%4+1)*2)%368-8,y=39+(i*17%118);
     box(x,y,3+i%10,1,i%3?'#e3ffda55':'#19586a88')
   }
   for(let j=0;j<3;j++){
     const x=(time*17+j*124)%405-26,y=76+j*31+3*Math.sin(time+j);
     dot(x,y,10,3,'#184d5977');box(x-13,y-2,4,5,'#184d5977')
   }
   for(let i=0;i<11;i++){
     const x=i%2?295+i*7:98+i*16,y=i%2?55+i*3:138+6*Math.sin(i);
     dot(x,y+2,10,4,'#19585b');dot(x,y,10,4,'#709840');box(x-6,y-3,9,1,'#b1ce61');
     if(i%3===0){dot(x,y-3,5,2,'#ff94a6');box(x-1,y-6,3,4,'#fff3d7')}
   }
   box(0,106,114,19,'#19334477');box(0,90,112,21,'#633930');
   for(let i=0;i<9;i++){box(i*12,81,11,24,i%2?'#c88649':'#d79e59');box(i*12,81,2,24,'#f2c27a');box(i*12+4,84,2,2,'#725143')}
   for(let i of [8,101]){box(i,101,8,17,'#6e432f');box(i,101,8,4,'#f6c679')}
   c.drawImage(player,72,61);
   const bob=93+Math.round(2*Math.sin(time*4))+(bite?7:0);
   const angle=-1.74+1.24*cast,tipX=86+70*Math.cos(angle),tipY=78+70*Math.sin(angle);
   line(86,78,tipX,tipY,'#562b27');line(86,77,tipX,tipY-1,'#f4c574');
   if(cast<1){
     const x=tipX+5+cast*61,y=tipY+22+cast*28-24*Math.sin(Math.PI*cast);
     line(tipX,tipY,x,y,'#fff6cc');box(x-2,y,4,6,'#fff7cf');box(x-2,y,4,3,'#db4834');return
   }
   line(tipX,tipY,214,bob,'#fff6cc');
   for(let j=0;j<3;j++){
     const a=(time*(bite?26:10)+j*8)%24;
     box(214-a,bob+a*.19,5,1,'#acf5eb');box(209+a,bob+a*.19,5,1,'#acf5eb')
   }
   box(212,bob-10,5,8,'#fcf6d8');box(212,bob-11,5,4,'#c64229');box(211,bob-4,7,3,'#773637');
   if(bite){dot(214,65,10,11,'#fff6d3');label('!',214,71,17,'#973620','center')}
   if(caught)fish(212,70+3*Math.sin(time*5),caught[1])
 }
 function track(distance,t,frames){
   const scroll=Math.min(815,Math.max(0,Math.round(distance*10)-58));
   box(0,0,360,160,'#a0d4d4');trees(45,scroll*.25);
   box(0,45,360,24,'#627c53');box(0,66,360,96,'#3e6e91');
   for(let x=-scroll%40;x<361;x+=40){
     box(x,35,2,26,'#2f5152');box(x,35,40,2,'#395b5e');
     for(let j=0;j<38;j+=4)box(x+j,37,1,20,'#38545699')
   }
   for(let i=0;i<3;i++){box(0,68+i*31,360,30,i===1?'#b45b46':'#ae513f');box(0,66+i*31,360,2,'#f1e6c9')}
   for(let i=0;i<=10;i++){
     const x=56+i*100-scroll;
     if(x<-26||x>360)continue;
     box(x,68,2,92,'#f6e3c5');box(x-5,46,32,16,'#2a4e5d');label(i*10+'m',x+11,58,10,'#fff4d1','center');
     if(i===10)for(let y=0;y<18;y++)for(let k=0;k<2;k++)box(x+k*5,68+y*5,5,5,(y+k)%2?'#303344':'#f5e9c4')
   }
   for(const [i,d] of [Math.min(100,t*6.35),distance,Math.min(100,t*7.05)].entries()){
     const x=56+d*10-scroll,y=93+i*31;
     dot(x,y,10,2,'#502a3599');
     const sprites=i===1?frames.right:frames.rivals[i/2];
     c.drawImage(sprites[Math.floor(d*1.6)%4],Math.round(x)-12,y-30);
     if(i===1){box(x-4,y-34,9,2,'#fff780');box(x-2,y-32,5,2,'#fff780');box(x,y-30,1,1,'#fff780')}
   }
   box(8,6,344,21,'#193a41e6');box(67,15,211,4,'#406666');box(67,15,Math.floor(distance*2.11),4,'#f4c35f');
   label(Math.floor(distance)+' m',17,21,12,'#fff5cf');label(t.toFixed(2)+' s',342,21,12,'#fff5cf','right')
 }
 return {pond,track,box,label}
}
export function activities(state,frames,cue,jump){
 const modal=$('club'),near=$('nearby'),scene=painter($('recess').getContext('2d'));
 const left=$('left'),right=$('right'),msg=$('progress');
 const back=$('return-trip');
 let origin=null;
 back.onclick=()=>{
   if(!origin)return;
   Object.assign(state.player,origin.player);Object.assign(state.cam,origin.cam);
   modal.close()
 };
 let game='',phase='',time=0,elapsed=0,wait=0,caught=null,distance=0,last='',speed=0,best=0,local='',redraw=false;
 function status(value,text){phase=value;modal.dataset.phase=value;msg.textContent=text}
 function readBest(){
   try{best=Number(localStorage.getItem('ddv-best-'+game))||0}catch{best=0}
   $('best').textContent=best?(game==='fish'?'最长 '+best+' cm':'最快 '+best.toFixed(2)+' s'):'暂无纪录'
 }
 function finish(text,value){
   if(value&&(!best||(game==='fish'?value>best:value<best))){
     best=value;
     try{localStorage.setItem('ddv-best-'+game,String(best))}catch{}
     $('best').textContent=(game==='fish'?'最长 '+best+' cm':'最快 '+best.toFixed(2)+' s')
   }
   status('over',text);left.textContent='再玩一次';right.hidden=false;right.textContent='回到校园';
   left.focus({preventScroll:true});
   left.classList.remove('lit');right.classList.remove('lit');
   cue(value?[523,659,784,1046]:[440,330])
 }
 function init(){
   elapsed=0;caught=null;last='';speed=0;distance=0;readBest();
   right.hidden=game==='fish';
   left.textContent=game==='fish'?'抛竿 · 空格':'左脚 · A';
   right.textContent='右脚 · D';
   status('ready',game==='fish'?'等浮漂下沉、出现叹号时收竿':'交替按 A 和 D 加速，黄标是你')
 }
 function open(kind){
   state.keys.clear();state.player.target=null;state.player.moving=false;
   if(!modal.open)modal.showModal();
   game=kind;$('choices').hidden=!!kind;$('round').hidden=!kind;
   $('clubtitle').textContent=kind?(kind==='fish'?'芯园 · 湖畔垂钓':(state.player.x<6648?'西区':'东区')+'田径场 · 百米冲刺'):'课间十分钟';
   if(kind){init();redraw=true;near.hidden=true;local='';left.focus({preventScroll:true})}
   else for(const btn of document.querySelectorAll('[data-game]')){
     const c=btn.querySelector('canvas').getContext('2d');
     c.save();c.scale(.5,.56);
     const art=painter(c);
     if(btn.dataset.game==='fish')art.pond(0,true,frames.right[0],null);
     else art.track(18,2.5,frames);
     c.restore()
   }
 }
 function play(side){
   if(phase==='over'){if(side==='right')modal.close();else init();return}
   if(game==='fish'){
     if(phase==='ready'){
       wait=1.7+Math.random()*2.6;elapsed=0;left.textContent='收竿 · 空格';status('wait','浮漂还在水面，等一等…');cue([392,523])
     }else if(phase==='wait')finish('提竿早了，鱼还没咬钩。');
     else if(phase==='bite'){
       caught=fishTypes[Math.floor(Math.random()*fishTypes.length)];
       const size=caught[2]+Math.round(Math.random()*14+(1.25-elapsed)*6);
       finish('钓到'+caught[0]+'！  '+size+' cm',size)
     }
   }else if(side!==last){
     last=side;speed=Math.min(10.8,speed+2.6);
     status('running',side==='left'?'下一步，按右脚 D':'下一步，按左脚 A');
     left.classList.toggle('lit',side==='right');right.classList.toggle('lit',side==='left')
   }
 }
 left.onclick=()=>play('left');right.onclick=()=>play('right');
 $('games').onclick=()=>open('');near.onclick=()=>open(local);$('leave').onclick=()=>modal.close();
 window.addEventListener('resize',()=>{if(modal.open)redraw=true});
 modal.onclose=()=>{state.keys.clear();game='';phase='';left.classList.remove('lit');right.classList.remove('lit');origin=null;back.hidden=true};
 for(const button of document.querySelectorAll('[data-game]'))button.onclick=()=>{
   const k=button.dataset.game;
   if(local!==k){
     const {x,y,dir}=state.player;
     origin={player:{x,y,dir},cam:{...state.cam}};
     back.hidden=false;
     jump(k==='fish'?'xin-garden':x<6648?'west-track':'east-track')
   }
   open(k)
 };
 window.addEventListener('keydown',e=>{
   const k=e.key.toLowerCase();
   if(!modal.open){
     if(!state.lake?.sitting&&local&&k==='e'&&!e.repeat&&!document.querySelector('dialog[open]'))open(local);
     return
   }
   e.stopImmediatePropagation();
   if(!game||k==='escape'||k==='tab'||k==='enter'||phase==='over')return;
   if(!['a','d','arrowleft','arrowright',' '].includes(k))return;
   e.preventDefault();if(e.repeat)return;
   if(game==='fish'){if(k===' ')play('left')}
   else if(k!==' ')play(k==='a'||k==='arrowleft'?'left':'right')
 },true);
 return dt=>{
   if(!modal.open){
     const {x,y}=state.player;
     const fishing=inXinGarden(x,y);
     const running=(x>7356&&x<8012&&y>1484&&y<2428)||(x>2708&&x<3972&&y>2752&&y<3324);
     const kind=fishing?'fish':running?'run':'';
     if(local!==kind){local=kind;near.hidden=!local;near.textContent=(fishing?'芯园垂钓':'百米冲刺')+(matchMedia('(pointer:coarse)').matches?'':' · E')}
     near.hidden=!local||state.lake.sitting;
     return false
   }
   if(!game){const pause=!redraw;redraw=false;return pause}
   if(document.hidden)dt=0;
   time+=dt;
   if(game==='fish'){
     elapsed+=dt;
     if(phase==='wait'&&elapsed>=wait){elapsed=0;status('bite','咬钩了！快收竿！');cue([784,1046]);left.classList.add('lit')}
     if(phase==='bite'&&elapsed>1.25)finish('鱼游走了，下次快一点。');
     const cast=phase==='ready'?0:phase==='wait'?Math.min(1,elapsed/.45):1;
     scene.pond(time,phase==='bite',frames.right[0],caught,cast)
   }else{
     if(phase==='running'){
       // 每秒减速 8 m/s²。按实际移动时间积分，避免低帧率时滑行更远。
       const rolling=Math.min(dt,speed/8),step=rolling*(speed-4*rolling);
       if(distance+step>=100){
         elapsed+=(speed-Math.sqrt(Math.max(0,speed*speed-16*(100-distance))))/8;
         distance=100
       }else{elapsed+=dt;distance+=step}
       speed=Math.max(0,speed-8*dt);
       if(distance>=100)finish('冲线！第 '+(1+Number(elapsed>100/6.35)+Number(elapsed>100/7.05))+' 名 · '+elapsed.toFixed(2)+' 秒',elapsed);
       else if(elapsed>30)finish('时间到！跑了 '+Math.floor(distance)+' 米')
     }
     scene.track(distance,elapsed,frames)
   }
   if(redraw){redraw=false;return false}
   return true
 }
}
