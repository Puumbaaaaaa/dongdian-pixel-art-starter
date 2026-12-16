import {ripple} from './pond-art.js';

import {water,LANDMARKS,inXinGarden} from './world.js';
const TAU=Math.PI*2,round=Math.round,sin=Math.sin,cos=Math.cos;
const labels=['汽水罐','矿泉水瓶','牛奶盒','纸杯','零食袋','果汁瓶'];
// 从芯园南岸往北抛网。水面右侧会被临水厅屋檐遮挡，左侧避开石峰。
const shore=LANDMARKS['xin-garden'].spawn;
export const marks=[[5041,1772],[5087,1753],[5132,1770],[5137,1819],[5092,1835],[5047,1816]];
export const castable=(x,y)=>inXinGarden(x,y)&&water(x,y)&&x>=5028&&x<=5154&&y>=1734&&y<=1860;
const hues=['#f9473c','#4abbec','#ffb32c','#effff9','#c680e9','#a9dc42'];
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const $=id=>document.getElementById(id);
function px(c,x,y,w,h,k){c.fillStyle=k;c.fillRect(round(x),round(y),w,h)}
function object(c,x,y,i,t){
 const dark='#342e44',white='#fff8d6',color=hues[i];
 c.save();c.translate(round(x),round(y));c.rotate([-.6,.82,-.25,.34,-.77,-1.05][i]+sin(t*1.9+i)*.11);
 const b=(x,y,w,h,k)=>px(c,x,y,w,h,k);
 if(i===1||i===5){
   b(-3,-10,6,7,dark);b(-4,-6,8,13,dark);b(-5,-4,10,10,dark);
   b(-2,-9,4,4,'#e9faf5');b(-3,-10,6,3,i===1?'#2368c7':'#f76939');
   b(-3,-5,6,11,'#a3d9df');b(-4,-4,8,9,'#c7edf2');b(-4,-3,8,6,color);
   b(-3,-1,6,2,i===1?'#296cb4':'#488150');b(-3,-4,2,6,white);b(1,4,2,1,'#5d849d')
 }else if(i===0){
   b(-5,-6,10,13,dark);b(-4,-7,8,15,dark);b(-4,-5,8,11,color);b(-3,-4,2,8,'#ff966a');
   b(-4,-6,8,2,white);b(-4,5,8,2,'#bfc8c0');b(-1,-6,3,1,dark);
   b(-4,0,4,2,white);b(-1,-1,4,2,white)
 }else if(i===3){
   b(-5,-5,10,9,dark);b(-4,3,8,5,dark);b(-7,-7,14,4,dark);b(-5,-9,10,4,dark);
   b(-4,-4,8,7,white);b(-3,2,6,5,white);b(-4,-2,8,6,'#d67732');b(-1,-1,3,3,'#ffdb95');
   b(-6,-6,12,2,white);b(-4,-8,8,2,white)
 }else{
   b(-6,-6,12,13,dark);b(-5,-5,10,11,color);
   if(i===2){
     b(-5,-8,9,4,dark);b(-4,-9,8,2,dark);b(-4,-7,7,3,white);b(2,-5,3,11,'#d87e35');
     b(-4,0,6,6,white);b(-3,1,3,2,'#6094ab')
   }else{
     for(const v of [-7,6]){b(-7,v,14,3,dark);b(-6,v+1,12,1,white)}
     b(-4,-3,7,6,'#80489c');b(-2,-2,4,5,'#ffda65');b(-1,-1,2,1,white)
   }
   b(-4,-4,2,4,white)
 }
 c.restore()
}
function line(c,x,y,u,v,col,w=1){
 const n=Math.max(1,Math.ceil(Math.max(Math.abs(x-u),Math.abs(y-v))));
 for(let i=0;i<=n;i++)px(c,x+(u-x)*i/n,y+(v-y)*i/n,w,w,col)
}
function net(c,x,y,ax,ay,u){
 const r=13;
 // A bow in the rope relaxes as the net comes back.
 const bend=sin(u*Math.PI)*13;
 for(let i=0;i<=12;i++){
   const s=i/13,e=(i+1)/13;
   line(c,ax+(x-ax)*s,ay+(y-ay)*s+bend*sin(s*Math.PI),ax+(x-ax)*e,ay+(y-ay)*e+bend*sin(e*Math.PI),'#382839',2);
   line(c,ax+(x-ax)*s,ay+(y-ay)*s+bend*sin(s*Math.PI),ax+(x-ax)*e,ay+(y-ay)*e+bend*sin(e*Math.PI),'#fbd27e')
 }
 c.save();c.translate(round(x),round(y));
 for(let i=-3;i<=3;i++){
   const d=Math.sqrt(10-i*i);line(c,i*4,-2*d,i*3,2*d+3,'#ade5edb0');
   line(c,-4*d,i*2,4*d,i*2,'#ffffff80')
 }
 c.beginPath();c.ellipse(0,0,r,8,0,0,TAU);c.strokeStyle='#403046';c.lineWidth=3;c.stroke();c.strokeStyle='#ffd67c';c.lineWidth=1.5;c.stroke();
 c.restore()
}
export function netGame(state,cue,save,splash){
 const view=$('pond'),cursor={x:marks[0][0],y:marks[0][1]},keys=new Set();
 const items=marks.map(([x,y],i)=>({x,y,i}));
 let flight=null,t=0,notice=0,flash=0,burst=null,ready=0,lock=null;
 let prevX=0,prevY=0;
 const clean=()=>state.lake.mask===63;
 const remaining=()=>items.filter(a=>!(state.lake.mask&(1<<a.i)));
 const stats=()=>{
   $('tally').textContent=(6-remaining().length)+' / 6';
   for(let j=0;j<6;j++)$('pips').children[j].classList.toggle('lit',!!(state.lake.mask&(1<<j)));
 };
 function say(s,time=1.6){$('net-msg').textContent=s;notice=time}
 function start(){
   t=0;ready=.28;flight=burst=null;flash=0;keys.clear();
   lock=remaining()[0];Object.assign(cursor,lock);
   stats();say('点水面漂浮物抛网，收网时也能捞到沿途的物品。',3)
 }
 function update(dt){
   t+=dt;
   for(const a of items){
     const [x,y]=marks[a.i];a.x=x+sin(t*.83+a.i*2.3)*7+cos(t*.3)*2;
     a.y=y+cos(t*.87+a.i*1.7)*5+sin(t*2+a.i)
   }
   if(!view.open)return;
   ready-=dt;notice-=dt;flash-=dt;
   if(burst&&(burst.age+=dt)>.8)burst=null;
   if(lock)Object.assign(cursor,lock);
   const axis=(a,b)=>Number(keys.has(a)||keys.has(b));
   const dx=axis('d','arrowright')-axis('a','arrowleft'),dy=axis('s','arrowdown')-axis('w','arrowup');
   if(dx||dy){
     lock=null;
     const x=cursor.x+dx*dt*106,y=cursor.y+dy*dt*106;
     if(castable(x,cursor.y))cursor.x=x;
     if(castable(cursor.x,y))cursor.y=y
   }
   if(flight){
     const f=flight;f.age+=dt;
     if(f.age>=.38&&!f.landed){
       f.landed=true;burst={x:f.x,y:f.y,age:0};splash()
     }
     if(f.age>=.38){
       const u=Math.min(1,(f.age-.38)/.6),v=u*u;
       f.px=f.x+(f.ax-f.x)*v;f.py=f.y+(f.ay-f.y)*v;
       for(const a of remaining()){
         if(Math.hypot(f.px-a.x,f.py-a.y)<19&&!f.caught.includes(a.i)){
           f.caught.push(a.i);cue([523+f.caught.length*88])
         }
       }
       if(u>=1){
         flight=null;
         if(!f.caught.length)say('差一点，瞄准浮起来的瓶子或纸盒。');
         else{
           for(const i of f.caught)state.lake.mask|=1<<i;
           save();stats();flash=.48;
           cue(clean()?[523,659,784,1046,1318]:[784,988]);
           say(clean()?'水面清了，去岸边歇一会吧。':f.caught.map(i=>labels[i]).join('、')+'  +'+f.caught.length);
           if(clean()){$('pond-win').hidden=false}
         }
         lock=remaining()[0]||null
       }
     }
   }
   if(notice<=0&&!clean())say('点按抛网　·　方向键瞄准　·　R 切换目标　·　空格抛网',30)
 }
 function cast(x,y){
   if(!view.open||flight||ready>0||clean())return;
   const close=remaining().filter(a=>dist(a,{x,y})<20).sort((a,b)=>dist(a,{x,y})-dist(b,{x,y}))[0];
   if(!close&&!castable(x,y)){say('站在南岸，朝湖里的漂浮物抛网。');return}
   const target=close||{x,y},d=target.x>shore.x?1:-1;
   flight={x:target.x,y:target.y,d,ax:shore.x+d*9,ay:shore.y-16,age:0,caught:[]};say('收网中…',1);cue([392])
 }
 function drawWater(c){
   if(state.mode==='snow'&&!view.open)return;
   for(const a of remaining()){
     if(flight?.caught.includes(a.i))continue;
     const {x,y,i}=a;
     c.save();c.translate(round(x),round(y));
     px(c,-8,5,16,3,'#12344988');px(c,-5,8,9,1,'#9ee6d3');
     if(view.open){
       const f=(t*.7+.15*i)%1;
       ripple(c,0,1,13+f*8,.85*(1-f));
       if(!flight){px(c,-1,-15+sin(t*4+i),3,2,'#fff8bc');px(c,0,-13+sin(t*4+i),1,1,'#fff8bc')}
     }
     object(c,0,0,i,t);c.restore()
   }
 }
 function drawCast(c){
   if(!view.open)return;
   if(burst){
     const {x,y,age}=burst;const k=age/.8;
     ripple(c,x,y,9+k*29,1-k);ripple(c,x,y,k*20,.9-k);
     if(k<.55)for(let i=0;i<10;i++){
       const a=i*TAU/10;px(c,x+cos(a)*k*45,y+sin(a)*k*25-13*sin(k*5.7),2,2,'#c9ffff')
     }
   }
   if(!flight&&!clean()){
     c.save();c.translate(round(cursor.x),round(cursor.y));
     const r=14+round(sin(t*4));
     for(const d of [-1,1])for(const e of [-1,1]){
       px(c,d*r,e*r,-d*6,e*2,'#ffdc66');px(c,d*r,e*r,d*2,-e*6,'#fff5c7')
     }
     c.restore()
   }
   if(flight){
     const f=flight,u=Math.min(1,f.age/.38);
     const x=f.px??f.ax+(f.x-f.ax)*u,y=f.py??f.ay+(f.y-f.ay)*u-25*sin(u*Math.PI);
     const d=f.d;
     const extension=f.age<.38?sin(u*2.4):.65-.62*(f.age-.38)/.6;
     const ax=shore.x+d*(9+round(extension*4)),ay=shore.y-15-round(6*extension);
     line(c,shore.x+d*6,shore.y-13,ax,ay,'#352336',4);
     line(c,shore.x+d*6,shore.y-13,ax,ay,'#bd7355',2);
     net(c,x,y,ax,ay,Math.min(f.age,1));
     px(c,ax-1,ay-1,4,4,'#472a36');px(c,ax-1,ay-1,3,3,'#ffc58e');
     f.caught.forEach((i,j)=>object(c,x+4*j,y-3,i,t))
   }
   if(flash>0){
     for(let i=0;i<12;i++){
       const a=i*TAU/12,r=34*(1-flash/.48);
       px(c,shore.x+cos(a)*r,shore.y-18+sin(a)*r*.7,2,2,i%2?'#fff7c0':'#ffbb46')
     }
   }
 }
 function coords(e){
   const a=$('game-canvas'),b=a.getBoundingClientRect();
   return {x:prevX+(e.clientX-b.left)*a.width/b.width,y:prevY+(e.clientY-b.top)*a.height/b.height}
 }
 view.addEventListener('pointerdown',e=>{
   if(e.target!==view||e.button!==0)return;
   e.preventDefault();const p=coords(e);cast(p.x,p.y)
 });
 view.addEventListener('pointermove',e=>{
   if(e.target!==view||e.pointerType==='touch')return;
   const p=coords(e);if(!castable(p.x,p.y))return;
   lock=null;Object.assign(cursor,p)
 });
 window.addEventListener('blur',()=>keys.clear());
 return {disturbance:()=>burst,start,update,drawCast,drawWater,setOrigin(x,y){prevX=x;prevY=y},
   press(k,repeat){
     if(k===' '&&!repeat)cast(cursor.x,cursor.y);
     else if(k==='r'&&!repeat){const a=remaining();lock=a[(a.indexOf(lock)+1)%a.length]}
     else keys.add(k)
   },release(k){keys.delete(k)}}
}
