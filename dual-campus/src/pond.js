import {PROP_PLACEMENTS,LANDMARKS,inXinGarden} from './world.js';
import {encounters} from './encounters.js';
import {life,duskMotes} from './pond-art.js';
import {umbrella} from './weather.js';
import {netGame} from './pond-net.js';
const $=id=>document.getElementById(id);
const shore=LANDMARKS['xin-garden'].spawn;
const benches=PROP_PLACEMENTS.filter(a=>a.kind==='bench'&&a.x>=4896&&a.x<=5360&&a.y>=1712&&a.y<=2128);
const dist=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y);
const key='ddg.pond.v2';
export function garden(state,canvas,cue,splash,control,jump,resize){
 const p=state.player,dialog=$('pond'),act=$('lake-action');
 let saved={};
 try{saved=JSON.parse(localStorage.getItem(key))||{}}catch{}
 const q=state.lake={mask:Number.isInteger(saved.mask)?saved.mask&63:0,playing:false,sitting:false,nearBench:false};
 const animals=encounters(state,canvas);
 let time=0,goal=null,memo='',seated=null,stored=true;
 const clean=()=>q.mask===63;
 const nearBench=()=>benches.find(b=>dist(b,p)<28);
 function save(){try{localStorage.setItem(key,JSON.stringify({...saved,mask:q.mask}))}catch{stored=false}}
 const net=netGame(state,cue,save,splash);
 function say(note){
   const el=$('lake-note');el.textContent=note;
   el.hidden=false;clearTimeout(say.timer);say.timer=setTimeout(()=>el.hidden=true,2600)
 }
 function stand(){seated=null;q.sitting=false}
 function rest(b){
   control.cancel();seated=b;q.sitting=true;goal=null;p.dir='down';
   cue([523,659,784]);say(clean()&&inXinGarden(b.x,b.y)?'点「拍照」做一张芯园明信片。移动就能起身。':'移动就能起身。')
 }
 function travel(to,b=null){
   control.cancel();goal={to,b};control.click(to)
 }
 function goSit(){
   const b=benches.filter(a=>inXinGarden(a.x,a.y)).sort((a,b)=>dist(a,p)-dist(b,p))[0];
   travel({x:b.x,y:b.y+10},b)
 }
 function finish(){
   if(!q.playing)return;
   q.playing=false;dialog.close();document.body.classList.remove('fishing-net');control.cancel();
   resize()
 }
 function start(){
   if(state.mode==='snow'){say('湖面结冰了，换到雨后再来吧。');return}
   if(clean()||q.playing)return;
   control.cancel();q.playing=true;goal=null;
   p.x=shore.x;p.y=shore.y;p.dir='up';
   $('pond-win').hidden=true;document.body.classList.add('fishing-net');
   dialog.showModal();resize();net.start()
 }
 function action(){
   if(document.querySelector('dialog[open]'))return;
   if(seated){stand();return}
   if(goal){goal=null;control.cancel();return}
   const bench=nearBench();
   if(bench){rest(bench);return}
   if(!inXinGarden(p.x,p.y)){jump('xin-garden');return}
   if(clean()){goSit();return}
   if(dist(p,shore)<6){start();return}
   travel({...shore})
 }
 function controls(){
   q.traveling=!!goal;q.nearBench=!!nearBench();
   const inGarden=inXinGarden(p.x,p.y);
   const distLake=dist(p,shore), count=q.mask.toString(2).split('1').length-1;
   let msg=goal?'停步':
     seated?'起身':
     q.nearBench?'坐一会儿':
     !inGarden?'前往芯园':
     clean()?'去湖边坐坐':
     distLake<6?(state.mode==='snow'?'湖面结冰':'捞浮物　'+count+'/6'):'去芯园';
   if(msg!==memo){memo=msg;$('lake-label').textContent=msg}
   $('again').hidden=!clean()||!!goal||!inGarden||!!seated;
 }
 act.onclick=action;
 $('again').onclick=()=>{
   if(state.mode==='snow'){say('换到雨后再来吧。');return}
   q.mask=0;save();cue([659,784]);
   if(dist(p,shore)<6)start();else travel({...shore})
 };
 $('net-leave').onclick=()=>{finish();if(clean())say('芯园已清理完，可以去湖边坐坐了。')};
 $('pond-seat').onclick=()=>{finish();goSit()};
 $('pond-stay').onclick=finish;
 dialog.oncancel=e=>{e.preventDefault();finish()};
 window.addEventListener('keydown',e=>{
   const k=e.key.toLowerCase();
   if(q.playing){
     if(k==='tab')return;
     if(k==='enter'&&e.target.tagName==='BUTTON')return;
     e.preventDefault();e.stopImmediatePropagation();
     if(k==='escape'){finish();return}
     net.press(k,e.repeat);return
   }
   if(e.target.tagName==='INPUT'||document.querySelector('dialog[open]'))return;
   if(k==='f'&&!e.repeat){e.preventDefault();action()}
 },true);
 window.addEventListener('keyup',e=>net.release(e.key.toLowerCase()),true);
 function click(x,y){
   if(q.playing||animals.touch(x,y))return true;
   // 雨后仍能拨动主楼倒影，不需要任务或对话。
   if(Math.abs(x-4519)<83&&Math.abs(y-1981)<23&&state.weather.stir(x,y))return true;
   if(seated){stand();return true}
   const b=benches.find(a=>Math.abs(x-a.x)<19&&Math.abs(y-a.y+6)<11);
   if(b){travel({x:b.x,y:b.y+10},b);return true}
   goal=null;return false
 }
 function step(dt){
   time+=dt;
   if(!document.hidden&&!document.querySelector('dialog[open]'))animals.step(dt);
   if(seated&&p.moving)stand();
   if(goal&&p.target!==goal.to){
     const g=goal;goal=null;
     if(!p.target&&dist(g.to,p)<1.5){
       if(g.b)rest(g.b);
       else{cue([659,784]);say(clean()?'去岸边歇一歇吧。':'湖里有漂浮物，按 F 试试捞网。')}
     }
   }
   net.update(dt);controls();
   if(clean()&&q.playing&&!stored)$('net-msg').textContent='本次已清理，浏览器未保存进度。'
 }
 function layer(c,layerAt,ox,oy){
   if(!q.playing)animals.layer(c,layerAt,ox,oy)
 }
 function sitting(c,frames,ox,oy){
   if(!seated)return false;
   const x=Math.round(seated.x-ox),y=Math.round(seated.y-oy);
   // Knees over the edge, heels swing independently of the torso.
   c.drawImage(frames.down[0],0,0,24,22,x-12,y-27,24,22);
   for(let j=0;j<2;j++){
     const v=Math.round(Math.sin(time*3+j*Math.PI));
     c.drawImage(frames.down[0],j*12,22,12,7,x-12+j*12,y-5,12,7+v)
   }
   if(state.weather.canopy)umbrella(c,x,y+1,state.weather.canopy)
   return true
 }
 function lake(c,ox,oy){
   net.setOrigin(ox,oy);
   if(ox>5330||ox+canvas.width<4890||oy>1910||oy+canvas.height<1700)return;
   c.save();c.translate(-ox,-oy);
   const count=q.mask.toString(2).split('1').length-1;
   life(c,time,count/6,state.mode==='snow',net.disturbance());net.drawWater(c);c.restore()
 }
 function top(c,ox,oy){
   c.save();c.translate(-ox,-oy);
   if(clean()&&state.mode!=='snow'){
     duskMotes(c,time,state.mode==='after'?state.weather.sun:state.mode==='night'||state.mode==='dusk'?1:0)
   }
   net.drawCast(c);c.restore()
 }
 function resetPosition(){
   goal=null;stand()
 }
 return {step,layer,click,lake,top,sitting,resetPosition,
   zoom:()=>q.playing?Math.max(.72,Math.min(4,innerWidth/376,(innerHeight-72)/218)):state.zoom,
   camera:()=>q.playing?{x:shore.x-15,y:shore.y-72}:seated?{x:seated.x+(shore.x-seated.x)*.55,y:seated.y-55}:null}
}
