import {cat} from './pond-art.js';
export function px(c,x,y,w,h,k){c.fillStyle=k;c.fillRect(Math.round(x),Math.round(y),w,h)}
const sin=Math.sin,ink='#412735',white='#fff1cc',nut='#99462e',cream='#ffe7a9';
export function drawFriend(c,id,x,y,dir='down',walk=-1,t=0,sit=true,notice=0){
 if(id==='cat'){cat(c,x,y,dir,walk,t,sit,notice);return}
 if(!id)return;
 const dog=id==='dog',side=!sit&&(dir==='left'||dir==='right'),up=dir==='up';
 const r=(x,y,w,h,k)=>px(c,x,y,w,h,k);
 const step=walk<0?-1:Math.floor(walk)%4,hop=step<0?0:step%2?(dog?1:3):0;
 const fur=dog?'#efa64e':'#c55b2c',light=dog?'#ffd783':'#f38c3d';
 c.save();c.translate(Math.round(x),Math.round(y));if(dir==='left')c.scale(-1,1);
 r(-8,0,17,2,'#28223760');r(-6,-1,13,2,'#28223753');
 // Tail curves around the body. A squirrel's tail has a wide hooked tip.
 c.translate(0,-hop);
 const wag=sin(t*(notice>0?15:dog?7:2.8));
 if(dog){
   for(let i=0;i<9;i++){
     const x=(side?-6:4)+(side?-1:1)*(i*.85+wag*i*.22),v=-5-i*(.79+.27*wag);
     r(x-2,v-1,5,4,ink);r(x-1,v,3,2,i>5?white:fur)
   }
 }else{
   c.save();c.translate(side?-4:3,0);if(side)c.scale(-1,1);
   const w=Math.round(wag*1.4);
   r(1,-12,9,11,ink);r(5,-19,8,15,ink);r(3+w,-22,9,11,ink);r(1+w,-20,6,7,ink);
   r(2,-11,7,9,nut);r(5,-17,7,12,fur);r(4+w,-21,7,8,light);r(2+w,-19,5,5,light);
   r(5+w,-20,5,2,cream);r(3+w,-19,2,4,cream);r(7,-14,2,9,nut);r(6+w,-18,3,3,fur);
   r(4+w,-16,3,2,nut);c.restore()
 }
 const bx=side?-7:dog?-5:-4,bw=side?14:dog?11:9;
 for(const [j,u] of (side?[-6,1,-3,5]:[-4,2]).entries()){
   const dx=step<0?0:[-1,1,2,0][(step+2*(j%2))%4],lift=step<0?0:(step+j)%3?0:2;
   r(u+dx,-5,4,6-lift,ink);r(u+dx+1,-4,2,4-lift,fur);r(u+dx+1,-1-lift,2,1,white)
 }
 // 小狗在打招呼时抬一只前爪。松鼠收起前爪，抱着果实啃两口。
 if(dog&&notice>.38&&!up){
   const x=side?7:4;
   r(x,-7,5,5,ink);r(x+1,-6,3,3,white)
 }
 r(bx,-10,bw,8,ink);r(bx+1,-9,bw-2,6,fur);r(bx+1,-9,bw-3,2,light);
 if(!up){r(side?1:-2,-8,5,6,white);if(!dog){r(-4,-6,3,2,nut);r(2,-6,3,2,nut);r(-1,-6,3,3,'#dc8d41')}}
 if(!dog&&!up&&notice>0){
   const v=-7+Math.round(Math.sin(13*notice)),u=side?6:0;
   r(u-3,v,7,6,ink);r(u-2,v+1,5,5,'#e99538');r(u-3,v,7,2,'#754325');r(u-5,v+2,3,2,white);r(u+3,v+2,3,2,white)
 }
 c.translate(side?5:0,(sit?-1:0)+(step<0&&sin(t*2.4)>.6?1:0)+(notice&&!dog?Math.round(Math.sin(13*notice)):0));
 if(dog){
   r(-5,-10,11,3,'#176773');r(-4,-10,8,2,'#4bd4bd');r(-1,-7,3,2,'#ffce45');
   for(const a of [-8,5]){
     const dy=notice>0?1+Math.round(Math.sin(t*15)):step<0?0:step%2;
     r(a,-16-dy,5,8,ink);r(a+1,-15-dy,3,6,'#984427');r(a+1,-15-dy,3,2,'#c46a29')
   }
 }else{
   for(const a of [-5,2]){
     r(a,-19,4,5,ink);r(a+1,-20,2,2,ink);r(a+1,-18,2,4,'#faab74')
   }
 }
 r(-6,-16,13,7,ink);r(-4,-18,9,10,ink);r(-5,-15,11,6,light);r(-4,-17,9,4,fur);
 r(-3,-17,7,2,light);
 if(up){r(-4,-15,9,5,fur);r(-2,-16,5,2,light)}
 else{
   const m=side?2:0;
   r(-4+m,-12,9,4,ink);r(-3+m,-12,7,3,white);r(-2+m,-13,5,2,white);
   if(dog)r(-1+m,-16,3,4,cream);
   else{r(-1+m,-17,2,4,nut);r(-3+m,-16,1,3,cream);r(2+m,-16,1,3,cream)}
   const blink=t%4.2<.12||notice>.72&&notice<.91;
   for(const u of side?[-1,4]:[-4,3]){
     r(u,blink?-13:-14,2,blink?1:3,ink);if(!blink)r(u,-14,1,1,'white')
   }
   r(m-1,-12,3,2,ink);r(m,-10,1,1,ink);
   if(dog&&(notice>0||walk>0||sin(t)>.2)){r(m-1,-10,3,3,ink);r(m,-10,2,2,'#ff7970')}
 }
 c.restore()
}
