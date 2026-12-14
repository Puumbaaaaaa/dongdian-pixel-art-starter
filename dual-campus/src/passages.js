import {passages} from './world.js';

export function visiblePassages({x,y}){
 const here=passages.find(p=>x>=p.x&&x<p.x+p.w&&y>=p.top&&y<p.y+p.h);
 if(!here)return [];
 const cross=passages.find(p=>p.cross);
 if(y<cross.y-36||y>cross.y+cross.h+36||x<8844||x>=cross.x+cross.w)
   return passages.filter(p=>p.name===here.name);
 // 接近交叉口时同时显示横廊和相邻的纵向分支，保持转向线索。
 return passages.filter(p=>!p.cross&&p.y<=cross.y+cross.h+6&&p.y+p.h>=cross.y&&
   x>=p.x-66&&x<p.x+p.w+66).concat(cross)
}

// 仅在廊内揭开这一段顶盖。地砖、墙裙、灯和柱脚都按世界坐标绘制。
export function floorView(c,p,camX,camY,visible){
 const x=p.x-camX,y=p.top-camY-30,w=p.w,h=p.y+p.h-p.top+30;
 const r=(u,v,a,b,k)=>{c.fillStyle=k;c.fillRect(x+u,y+v,a,b)};
 c.save();c.beginPath();c.rect(x,y,w,h);c.clip();
 // 保留相交的地面，横廊的墙裙在支路口断开。
 if(p.cross)for(const branch of visible){
   if(branch===p)continue;
   c.beginPath();c.rect(x,y,w,h);
   const u=branch.x-camX;
   if(branch.y<p.y)c.rect(u,y,branch.w,Math.min(30,branch.y+branch.h-p.y+30));
   if(branch.y+branch.h>p.y+p.h)c.rect(u,y+h-6,branch.w,6);
   c.clip('evenodd')
 }
 r(0,0,w,h,'#645b60');
 for(let j=0;j<h;j+=12)for(let i=0;i<w;i+=14){
   r(i,j,13,11,((i+j)%3)?'#ad9c89':'#b8a793');
   r(i,j,13,1,'#d8c3a6');r(i,j,1,11,'#c8b9aa')
 }
 const across=w>h;
 for(const s of [0,1]){
   const a=s?w-5:0,b=s?h-5:0;
   if(across){
     r(0,b,w,5,'#413d4a');r(0,b+1,w,2,'#daae76');
     for(let i=16;i<w;i+=44){r(i,b,9,5,'#615452');r(i+2,b+1,5,3,'#ffe5a3')}
   }else{
     r(a,0,5,h,'#413d4a');r(a+1,0,2,h,'#d7b885');r(s?w-11:5,0,6,h,'#37274644');
     for(let j=28;j<h;j+=48){r(a,j,5,12,'#544657');r(a+1,j+2,3,6,'#ffdf93')}
   }
 }
 const shade=c.createLinearGradient(x,y,x+(across?0:w),y+(across?h:0));
 for(const [t,k] of [[0,'#192039c9'],[.22,'#19162c62'],[.55,'#25183126'],[1,'#241839ac']])shade.addColorStop(t,k);
 if(!p.court)r(0,0,w,h,shade);
 else{
   r(5,0,w-10,23,'#816756');r(5,0,w-10,4,'#ead0a7');
   for(let i=10;i<w-15;i+=16){r(i,6,10,14,'#353543');r(i+1,8,8,8,'#6d929d');r(i+4,7,1,12,'#384751')}
   r(4,23,w-8,9,'#34293755')
 }
 r(0,0,w,6,'#312e4077');
 // 三教横廊的两侧岔口在地面标出，按方向键可转进各院。
 if(p.cross){
   for(const q of passages){
     if(q.court||q===p||q.x+q.w<p.x||q.x>=p.x+w||q.y>p.y+p.h+6||q.y+q.h<p.y)continue;
     const u=q.x+q.w/2-p.x;
     for(const sign of [-1,1]){
       if(sign===1?q.y+q.h<=p.y+p.h:q.y>=p.y)continue;
       const v=sign===1?h-12:32;
       for(let i=0;i<6;i++)r(u-i,v-sign*i,i*2+1,1,'#ffde95');
       r(u-1,v-sign*8-2,3,5,'#ffde95')
     }
   }
 }
 if(p.posts)for(const u of p.posts){
   r(u-6,h-15,12,15,'#383543');r(u-5,h-14,10,10,'#a3907e');r(u-4,h-14,7,9,'#eddfbc');
   r(u-4,h-17,8,5,'#ffefc9');r(u-5,h-5,10,2,'#deccac')
 }
 c.restore()
}

export function drawGallery(b){
 const out={},w=b.w,h=b.h,foot=h-13,porch=b.style==='porch',link=b.owner==='teach3';
 for(const k of ['body','winter','glow','shadow']){
   const canvas=out[k]=document.createElement('canvas');canvas.width=w;canvas.height=h;
   const c=canvas.getContext('2d'),r=(x,y,a,d,col)=>{c.fillStyle=col;c.fillRect(x,y,a,d)};
   const base=foot-39,top=base-(porch?9:40),ink='#373443',cap=k==='winter'?'#f6fbff':link?'#ebc495':'#f2e7d1';
   if(k==='shadow'){r(8,foot-38,w-16,40,'#2720345f');continue}
   if(k!=='glow'){
     r(5,5,w-10,base-4,ink);r(7,7,w-14,top-7,k==='winter'?'#dce8f2':link?'#615966':'#696874');
     for(let j=10;j<top-2;j+=5)r(8,j,w-16,1,'#2a233436');
     r(6,6,w-12,2,cap);r(7,6,2,top-5,cap);r(6,top,w-12,base-top,link?'#a88668':'#beb3a2');
     r(5,top-2,w-10,3,cap);r(6,base-4,w-12,3,cap);
     r(8,base,w-16,6,'#282334');r(8,base+6,w-16,5,'#4036479c')
   }
   if(!porch)for(let j=0;j<2;j++)for(let x=11;x<w-17;x+=10){
     const y=top+4+j*16;
     if(k==='glow'){if((x+j)%3)r(x,y,7,11,'#ffca76b3');continue}
     r(x-1,y-1,10,14,ink);r(x,y,8,12,link?'#47717e':'#607584');r(x,y,2,12,'#9fbac2');
     r(x,y+4,8,1,ink);r(x+8,y-1,1,14,cap);r(x,y+12,9,1,cap)
   }
   for(const u of b.posts){
     const x=u+8;
     if(k==='glow'){r(x-2,base+7,4,4,'#ffcd7c');continue}
     r(x-5,base,10,39,ink);r(x-4,base+2,8,35,'#927d72');r(x-3,base+3,5,34,cap);
     r(x-6,foot-5,12,5,'#534651');r(x-5,foot-6,10,3,cap);r(x-5,base,10,3,cap);
     r(x-2,base+6,4,6,'#684945');r(x-1,base+7,2,4,'#ffe499')
   }
 }
 return out
}

export function doorways(b,pack){
 for(const {cx,width} of b.openings){
   const x=cx-b.x-width/2,base=b.h-13;
   for(const k of ['body','winter','glow','shadow']){
     const c=pack[k].getContext('2d'),r=(u,v,w,h,col)=>{c.fillStyle=col;c.fillRect(x+u,base+v,w,h)};
     c.clearRect(x,base-40,width,53);
     if(k==='shadow')continue;
     if(k!=='glow'){
       r(0,-40,width,41,'#332b3b');
       for(let j=0;j<7;j++)r(10-j,-21+j*3,width-20+j*2,3,['#60555c','#70626a','#837373','#a08d7d','#ae9881','#bea78f','#d1ba9c'][j]);
       r(-5,-45,width+10,6,'#6d5145');r(-5,-46,width+10,3,k==='winter'?'#fff':'#edc99d');
       for(const u of [-4,width-2]){
         r(u,-39,6,40,'#785f55');r(u,-38,3,37,'#ebcead');r(u-1,-4,8,4,'#443945')
       }
     }
     for(const u of [4,width-7])r(u,-33,3,6,'#ffd475')
   }
 }
}
