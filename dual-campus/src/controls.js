import {isWalkable} from './world.js';
import {search,followRoute} from './navigation.js';

export function controls(state){
 const p=state.player,k=state.keys,pad=document.getElementById('stick'),knob=pad.firstElementChild;
 let pointer=null,analogX=0,analogY=0,fast=false,pending=null,route=[],denied=null;
 function release(){
   pointer=null;analogX=analogY=0;fast=false;
   knob.style.transform='';pad.classList.remove('running')
 }
 function move(e){
   if(e.pointerId!==pointer)return;
   const r=pad.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;
   const length=Math.hypot(x,y),scale=Math.min(1,32/(length||1));
   knob.style.transform='translate('+Math.round(x*scale)+'px,'+Math.round(y*scale)+'px)';
   analogX=length<8?0:x/length;analogY=length<8?0:y/length;
   fast=length>36;pad.classList.toggle('running',fast)
 }
 pad.onpointerdown=e=>{
   if(pointer!==null)return;
   pointer=e.pointerId;pad.setPointerCapture(pointer);p.target=null;denied=null;move(e)
 };
 pad.onpointermove=move;
 pad.onpointerup=pad.onlostpointercapture=pad.onpointercancel=e=>{if(pointer===e.pointerId)release()};
 function cancel(){release();p.target=null;k.clear();pending=null;route=[];denied=null}
 window.addEventListener('blur',cancel);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel()});
 document.addEventListener('click',e=>{if(e.target.closest('#map,#look,#games,#nearby,#hide'))cancel()},true);
 function click(end){
   if(pointer!==null)return;
   p.target=end;route=[];denied=null;
   pending=search({x:p.x,y:p.y},end)
 }
 function update(dt){
   let vx=Number(k.has('d')||k.has('arrowright'))-Number(k.has('a')||k.has('arrowleft'));
   let vy=Number(k.has('s')||k.has('arrowdown'))-Number(k.has('w')||k.has('arrowup'));
   if(document.querySelector('dialog[open]')){cancel();vx=vy=0}
   else if(pointer!==null){vx=analogX;vy=analogY}
   const run=fast||k.has('shift'),dist=(run?235:118*(state.pace??1))*dt;
   const x=p.x,y=p.y,len=Math.hypot(vx,vy);
   if(len){
     p.target=null;pending=null;route.length=0;
     const steps=Math.ceil(dist/2)||1,dx=vx*dist/len/steps,dy=vy*dist/len/steps;
     for(let i=0;i<steps;i++){
       if(isWalkable(p.x+dx,p.y))p.x+=dx;
       if(isWalkable(p.x,p.y+dy))p.y+=dy
     }
   }else if(!p.target){pending=null;route.length=0}
   else{
     if(pending){
       const next=pending.next();
       if(next.done){pending=null;route=next.value}
     }
     if(!pending){
       if(!route.length||!followRoute(p,route,dist))denied={...p.target,until:performance.now()+650};
       if(!route.length)p.target=null
     }
   }
   const dx=p.x-x,dy=p.y-y,d=Math.hypot(dx,dy);
   p.moving=d>.001;p.running=p.moving&&run;
   if(p.moving){
     p.dir=Math.abs(dx)>Math.abs(dy)?dx<0?'left':'right':dy<0?'up':'down';
     p.walkPhase=(p.walkPhase+d/(run?18:14))%4
   }else p.walkPhase=0;
   return d
 }
 function draw(c,ox,oy,t){
   if(!p.target)return;
   c.save();c.translate(-ox,-oy);
   let last=p;
   for(const next of route){
     const dx=next.x-last.x,dy=next.y-last.y,n=Math.hypot(dx,dy);
     for(let s=9;s<n;s+=13){
       const x=Math.round(last.x+s*dx/n),y=Math.round(last.y+s*dy/n);
       c.fillStyle='#59402fc4';c.fillRect(x-2,y-2,5,5);c.fillStyle='#ffe38b';c.fillRect(x-1,y-1,3,3)
     }
     last=next
   }
   const a=Math.round(p.target.x),b=Math.round(p.target.y),r=5+Math.round(Math.sin(t*7));
   c.strokeStyle='#ffe591';c.lineWidth=2;c.strokeRect(a-r,b-r,r*2,r*2);c.restore()
 }
 function feedback(c,ox,oy){
   if(!denied||performance.now()>denied.until)return;
   const x=Math.round(denied.x-ox),y=Math.round(denied.y-oy);
   for(let i=-5;i<=5;i++)for(const s of [-1,1]){
     c.fillStyle='#5b2824';c.fillRect(x+i-2,y+i*s-2,5,5);
     c.fillStyle='#ffb276';c.fillRect(x+i-1,y+i*s-1,3,3)
   }
 }
 return {update,draw,feedback,click,cancel}
}
