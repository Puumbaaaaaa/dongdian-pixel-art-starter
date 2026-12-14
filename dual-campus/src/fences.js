import {barriers} from './world.js';
const panels=barriers.filter(b=>b.mesh||b.wall);
const cache=new Map();
// 南北向边线把网片向场外展开数像素，脚下的深色基座才是碰撞边缘。
function panel(b,snow){
 const key=[b.x,b.y,b.w,b.h,snow].join('/');
 if(cache.has(key))return cache.get(key);
 const vertical=b.w<b.h,L=Math.max(b.w,b.h),dir=b.x===7352||b.x===2704?-1:1;
 const height=34,a=document.createElement('canvas');
 a.width=b.w+36;a.height=b.h+54;
 const c=a.getContext('2d');c.translate(17,45);
 const r=(x,y,w,h,k)=>{c.fillStyle=k;c.fillRect(Math.floor(x),Math.floor(y),w,h)};
 const ink='#193137',lit=snow?'#f6ffff':'#7ca69b';
 const sections=Math.max(1,Math.round(L/42));
 if(vertical){
   r(0,0,4,L,ink);r(1,0,2,L,'#467168');
   for(let i=0;i<=L;i++)for(let j=1;j<=height;j+=2){
     const x=1+Math.round(j*dir*.42);
     r(x,i-j,1,2,i%9<=1||(i-2*j+90)%9<=1?'#173838cc':'#325f5555')
   }
   for(const v of [8,32]){
     const x=1+Math.round(v*dir*.42);r(x-1,-v,3,L,ink);r(x,-v,1,L,lit)
   }
 }else{
   r(0,2,L,5,'#222b3f59');r(0,-height,L,height,'#20524444');
   for(let j=0;j<height;j++)for(let i=j%8;i<L;i+=8){
     r(i,-j,1,1,'#183a39dc');r(i+7-2*(j%8),-j,1,1,'#244b46bc')
   }
   for(const j of [0,8,32]){r(0,-j,L,4,ink);r(0,-j,L,1,lit);r(0,1-j,L,1,'#39635b')}
 }
 for(let i=0;i<=sections;i++){
   const p=Math.round(i*L/sections),x=vertical?1:p,y=vertical?p:0,entry=i===0||i===sections;
   for(let j=0;j<37;j++){
     const off=vertical?Math.round(j*dir*.42):0;
     r(x+off-2,y-j,entry?7:5,1,ink);r(x+off-1,y-j,2,1,entry?'#d6a455':'#639185')
   }
   const q=x+(vertical?dir*15:0);
   r(q-3,y-39,8,4,ink);r(q-2,y-39,6,2,entry?'#ffe4a7':lit);
   r(x-4,y-2,10,6,'#3f4c49');r(x-4,y-2,10,2,'#b6b9a3')
 }
 cache.set(key,a);return a
}
// 校园外墙和场内围网使用不同材质。外墙的石柱和铁栏共用地面碰撞线。
function streetWall(b,snow){
 const key='wall/'+b.x+'/'+snow;
 if(cache.has(key))return cache.get(key);
 const a=document.createElement('canvas'),c=a.getContext('2d');
 a.width=b.w+36;a.height=62;c.translate(17,45);
 const r=(x,y,w,h,k)=>{c.fillStyle=k;c.fillRect(x,y,w,h)};
 const east=b.x>7000,edge='#423c42',light=snow?'#f7fbff':east?'#fae1b7':'#e4e1d6';
 const face=east?'#bd9770':'#aaa7a1',shade=east?'#886450':'#727078';
 const n=Math.round(b.w/58),at=i=>Math.round(i*b.w/n);
 r(0,5,b.w,9,'#231e3544');
 r(0,-6,b.w,14,edge);r(0,-5,b.w,11,shade);r(0,-4,b.w,6,face);
 r(0,-5,b.w,2,light);r(0,3,b.w,1,edge);
 for(let i=0;i<b.w;i+=12)r(i,-3,1,6,shade);
 for(let i=0;i<n;i++){
   const x=at(i),w=at(i+1)-x;
   r(x,-26,w,19,'#18383635');
   for(let j=8;j<w-5;j+=5){
     r(x+j,-29,2,23,'#212f38');r(x+j,-28,1,21,'#59716b');
     r(x+j-1,-28,3,2,'#26353c');r(x+j,-30,1,2,light)
   }
   for(const y of [-25,-11]){r(x,y,w,3,'#23333b');r(x,y,w,1,'#779087')}
 }
 for(let i=0;i<=n;i++){
   const x=at(i);
   r(x-6,-36,13,44,edge);r(x-5,-35,11,41,face);
   r(x-5,-32,2,38,light);r(x+3,-32,3,38,shade);
   for(let y=-28;y<6;y+=7)r(x-5,y,11,1,shade);
   r(x-7,-37,15,6,edge);r(x-7,-39,15,4,light);r(x-6,-35,13,2,face);
   r(x-7,0,15,8,edge);r(x-6,1,13,5,shade);r(x-6,1,13,2,light)
 }
 cache.set(key,a);return a
}
export function fences(queue,ctx,x,y,w,h,snow){
 for(const b of panels){
   const u=b.x-x-17,v=b.y-y-45;
   if(u>w||v>h||u+b.w+36<0||v+b.h+54<0)continue;
   queue.push({sortY:b.y+(b.wall?8:2),draw:()=>ctx.drawImage(b.wall?streetWall(b,snow):panel(b,snow),u,v)})
 }
}
