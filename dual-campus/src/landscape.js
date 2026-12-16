import {paintLink} from './link-art.js';
import {gardenFloor} from './garden-art.js';
import {gardenParts} from './garden-plan.js';
import {cols,rows,grid,DX,DY,fields,ponds,ornaments,crossings,barriers,inside,hash,WORLD_W,WORLD_H} from './world.js';
import {gateStreets} from './gates.js';
const stripe='#fff1cc';
function drawField(c,f,snow){
 const {x,y,w,h,cols,rows,type}=f;
 const r=(x,y,w,h,k)=>{c.fillStyle=k;c.fillRect(x,y,w,h)};
 const oval=(x,y,a,b,k,outline=false)=>{c.beginPath();c.ellipse(x,y,a,b,0,0,Math.PI*2);if(outline){c.strokeStyle=k;c.stroke()}else{c.fillStyle=k;c.fill()}};
 c.save();c.lineWidth=1.5;c.strokeStyle='#ffefd8';
 if(type==='track'){
   const vertical=h>w,ww=Math.max(w,h),hh=Math.min(w,h);
   c.translate(x+w/2,y+h/2);if(vertical)c.rotate(Math.PI/2);
   r(-ww/2,-hh/2,ww,hh,'#7296a1');
   for(let i=0;i<9;i++){
     const a=ww/2-8-i*9,b=hh/2-8-i*9;
     c.beginPath();c.roundRect(-a,-b,a*2,b*2,b);
     c.fillStyle=i===8?(snow?'#cfdfdc':'#65894b'):(vertical?['#527eaf','#5072ad']:['#4985a1','#4e8da9'])[i%2];c.fill();c.stroke()
   }
   const sw=Math.min(ww/2-152,ww/2-185),sh=hh/2-135;
   for(let i=0;i<14;i++)r(-sw+i*sw/7,-sh,sw/7+1,2*sh,i%2?'#ffffff10':'#1e452216');
   c.strokeRect(-sw,-sh,sw*2,sh*2);r(-1,-sh,2,sh*2,stripe);
   oval(0,0,46,46,stripe,true);oval(0,0,3,3,stripe);
   for(const k of [-1,1]){
     c.strokeRect(k*sw,-sh*.62,-k*73,sh*1.24);c.strokeRect(k*sw,-55,-k*29,110);
     r(k*sw-1,-28,k*18,56,'#ffffff33');c.strokeRect(k*sw,-28,k*18,56);
     for(let j=-26;j<28;j+=5)r(k*sw,j,k*18,1,'#fff9')
   }
   for(let i=0;i<8;i++)r(62,-hh/2+8+i*9,2,9,stripe)
 }else if(type==='ice'){
   r(x,y,w,h,'#648d98');r(x+5,y+5,w-10,h-10,'#9dc6cc');
   for(let i=0;i<60;i++)r(x+hash(x,i)%(w-45),y+6+hash(i,y)%(h-14),26,2,'#d8f4f8aa')
 }else{
   r(x,y,w,h,'#426c67');
   for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
     const a=x+w*i/cols+5,b=y+h*j/rows+5,u=w/cols-10,v=h/rows-10,ten=type==='tennis';
     const color=ten?'#467ead':type==='volley'?'#c27050':'#558361';
     r(a,b,u,v,color);r(a,b,u,5,'#ffffff22');c.strokeRect(a+6,b+10,u-12,v-20);
     r(a+6,b+v/2,u-12,1,stripe);
     if(type==='basket'){
       oval(a+u/2,b+v/2,15,15,stripe,true);
       for(const side of [0,1]){
         const k=side?-1:1,by=b+(side?v-10:10);
         r(a+u/2-12,by,24,28*k,'#b35c3c');c.strokeRect(a+u/2-12,by,24,28*k);
         oval(a+u/2,by+28*k,12,12,stripe,true);r(a+u/2-9,by+5*k,18,3, stripe);oval(a+u/2,by+9*k,4,4,'#be402c',true)
       }
     }else{
       c.strokeRect(a+14,b+v*.22,u-28,v*.56);r(a+u/2,b+v*.22,1,v*.56,stripe);
       r(a+2,b+v/2-4,u-4,6,'#1d344683');r(a+1,b+v/2-5,u-2,2,stripe);
       for(const p of [a+2,a+u-4])r(p,b+v/2-8,3,10,'#2d3844')
     }
   }
 }
 c.restore();if(snow)r(x,y,w,h,'#e5f4ff75')
}
function details(c,snow,l,t,w,h){
 const visible=(x,y,a,b)=>x<l+w&&y<t+h&&x+a>l&&y+b>t;
 function r(x,y,a,b,k){c.fillStyle=k;c.fillRect(x|0,y|0,a|0,b|0)}
 // 路面细节只在分块生成时绘制，颜色和位置不随相机滚动改变。
 for(let y=t;y<t+h;y+=16)for(let x=l;x<l+w;x+=16){
   const k=(y>>4)*cols+(x>>4),z=grid[k],seed=hash(x+31,y+91);
   if(z===4&&grid[k-1]===4&&grid[k+1]===4&&seed%109===0){
     for(let j=-5;j<=5;j++){
       const a=Math.round(Math.sqrt(30-j*j));
       r(x+8-a,y+j+8,2*a+1,1,'#3a3943');r(x+9-a,y+j+8,2*a-1,1,j%2?'#61626a':'#73727a')
     }
     r(x+6,y+3,5,1,snow?'#eff6ff':'#aaa29b')
   }
   if(!snow&&(z===1||z===3)&&seed%37===0){
     for(let j=0;j<3;j++){
       const a=x+2+(seed>>j*5&7),b=y+2+(seed>>(j+1)*4&7);
       r(a,b+1,4,2,'#72442b47');r(a,b,3,2,j?'#ad763e':'#c29843');r(a+2,b-1,2,1,'#f5d17e')
     }
   }
 }
 for(const f of fields)if(visible(f.x,f.y,f.w,f.h))drawField(c,f,snow);
 for(const o of ornaments){
   const {type,x,y,w:a,h:b}=o;if(!visible(x-a,y-b,a*2+20,b*2+20))continue;
   if(type==='parking'){
     r(x,y,a,b,snow?'#acbdc7':'#757884');
     for(let i=0;i<a-34;i+=30){r(x+i,y+3,1,b*.7,'#f8f0bc');r(x+i,y+3,30,1,'#ece4bf');
       if(hash(i,x)%3===1){r(x+i+6,y+8,19,38,'#323243');r(x+i+7,y+9,17,35,['#a34c39','#c9c2ab','#41617a'][hash(i,y)%3]);r(x+i+8,y+16,15,7,'#364855');r(x+i+8,y+32,15,5,'#374c5c');r(x+i+9,y+23,12,8,'#fffeea44')}
     }
   }else if(type==='stands'){
     r(x,y,a,b,'#9293a5');
     for(let j=6;j<b-12;j+=12)for(let i=8;i<a-6;i+=8){r(x+i,y+j,7,8,'#384663');r(x+i,y+j,6,6,j%108<38?'#e4ad5b':'#567cba')}
   }else if(type==='grandstand'){
     r(x,y,a,b,'#495969');r(x,y+b-16,a,14,'#cbd4c7');
     for(let i=2;i<a-4;i+=5)for(let j=0;j<b-18;j+=4)r(x+i,y+j,4,3,snow?'#e2eaf0':i%160<36?'#ecad56':'#b65c47');
     for(let i=4;i<a-8;i+=36)r(x+i,y+b-14,10,12,'#2c383f')
   }else if(type==='stairs'){
     for(let i=0;i<10;i++){r(x+i*16,y,16,b,'#d6c9b3');r(x+i*16,y,2,b,'#94887f');r(x+i*16+2,y,2,b,stripe)}
     for(const j of [0,b])r(x,y+j,a,8,'#8e7d65')
   }else if(type==='flowers'){
     r(x+4,y+6,a,b,'#39293847');r(x,y,a,b,'#524137');
     r(x+1,y+1,a-2,b-3,snow?'#edf6fb':'#f8deae');r(x+4,y+4,a-8,b-9,snow?'#acbccb':'#385336');
     r(x,y+b-4,a,3,'#996f55');
     for(let j=5;j<b-6;j+=4)for(let i=5;i<a-6;i+=3){
       const z=hash(i+x,j+y),px=x+i,py=y+j-z%4;
       r(px,py,3,5,snow?'#d7e7ef':z%2?'#618b3c':'#8a9c46');
       r(px,py,2,2,snow?'#fafcff':['#ffb47a','#d65d63','#fcdd79','#fff9da','#ffb8bb'][z%5])
     }
   }else if(type==='triangle'){
     for(let d=0;d<b;d++){
       const u=x+Math.round(d*.95),v=a-Math.round(d*1.64);
       r(u-4,y+d,v+8,1,'#937759');
       r(u-2,y+d,v+4,1,snow?'#fafafa':'#eed7a3');
       if(d<4||b-d<5)continue;
       r(u,y+d,v,1,snow?'#c9d8db':d<10||d>b-12?'#445f3b':'#719551');
       if(snow)continue;
       for(let i=0;i<v;i+=5){
         const z=hash(i+u,d);
         if(i<10||i>v-10||d<14||b-d<16){
           r(u+i,y+d,4,1,z%15===1?'#ffdd78':z%3?'#506e3f':'#779444')
         }else if(z%11===0){
           r(u+i,y+d,2,2,z%8?'#588444':'#bfd279');
           if(z%13===0)r(u+i,y+d-1,2,1,'#fff5ae')
         }
       }
       for(const offset of [75+Math.round(d*1.5),512-Math.round(.63*d)]){
         if(x+offset<u+7||x+offset+24>u+v)continue;
         r(x+offset,y+d,22,1,'#ae946d');r(x+offset+2,y+d,18,1,d%8?'#e5ce9e':'#c1a778')
       }
     }
   }else if(type==='fan'){
     c.save();c.translate(x,y);
     c.beginPath();c.arc(0,0,423,-Math.PI/2,Math.PI/2);c.closePath();
     c.fillStyle=snow?'#e6ebea':'#dbcaa8';c.fill();c.strokeStyle='#8b7a68';c.lineWidth=3;c.stroke();
     for(let j=0;j<5;j++)for(let i=0;i<10;i++){
       const u=i*Math.PI/10-Math.PI/2+.032,v=u+Math.PI/10-.064,rr=52+j*77;
       c.beginPath();c.arc(0,0,rr+46,u,v);c.arc(0,0,rr,v,u,true);c.closePath();
       c.fillStyle=snow?'#cedee2':(i+j)%2?'#487e53':'#5f944e';c.fill();c.strokeStyle='#c8b88e';c.lineWidth=4;c.stroke()
     }
     c.restore()
   }
 }
 for(const {x,y} of crossings)if(visible(x-48,y-46,96,92))for(let j=-3;j<=3;j++)r(x-26,y+j*9,52,5,'#fff2dcaa');
 for(const {x,y,w:a,h:b,hedge,stone,mesh,wall} of barriers){
   if(wall){if(w===WORLD_W)r(x,y-3,a,b+6,'#473f36');continue}
   if(mesh){if(w===WORLD_W)r(x,y,a,b,'#162f37');continue}
   if(stone||!visible(x-10,y-24,a+18,b+30))continue;
   if(hedge){
     for(let j=Math.max(y,Math.floor((t-18)/8)*8);j<Math.min(y+b,t+h+16);j+=8){
       r(x-6,j,18,10,'#354435');r(x-5,j-5,14,10,snow?'#d1e0e8':'#627c3d');r(x-5,j-4,4,8,snow?'white':'#93a555')
     }
   }else{
     r(x,y-7,a,b,'#34434d');r(x,y-12,a,b,'#839391');
     for(let j=0;j<Math.max(a,b);j+=27){let u=x+(a>b?j:0),v=y+(b>a?j:0);r(u,v-18,4,20,'#394655');r(u,v-18,2,17,'#a7b3ae')}
   }
 }
 paintLink(c,snow,visible,hash);
 gateStreets(c,snow,visible);
 gardenFloor(c,snow,gardenParts,visible);
 for(const p of ponds){
   const {x,y,rx,ry}=p;if(!visible(x-rx-10,y-ry-10,rx*2+20,ry*2+20))continue;
   for(const [i,k] of [ [9,'#827864'],[7,'#d3c19c'],[3,'#365853'],[0,'#5dada1'],[-8,'#387f81'],[-18,'#25636f'],[-34,'#1c515e'] ]){
     for(let q=-ry-i;q<=ry+i;q++){
       if(Math.abs(q)>ry+i)continue;
       let a=Math.floor((rx+i)*Math.sqrt(1-(q/(ry+i))**2));
       r(x-a,y+q,a*2,1,snow&&i<4?'#9fbfd5':k)
     }
   }
   for(let j=0;j<70;j++){
     const u=hash(x,j)%100/60-.83,v=hash(y,j*5)%100/60-.83;
     if(u*u+v*v>.72)continue;
     const px=x+u*rx,py=y+v*ry;r(px,py,5,1,'#9ccfc7');
     if(!snow&&j%3===0){r(px-2,py-2,6,3,'#619b53');r(px,py-3,3,2,'#ffc2aa')}
   }
 }
}
export function terrain(tileSets,west){
 const chunks=new Map(),S=512;
 function get(i,j,snow){
   const key=i+':'+j+':'+snow;
   if(chunks.has(key)){let a=chunks.get(key);chunks.delete(key);chunks.set(key,a);return a}
   const a=document.createElement('canvas');a.width=a.height=S;const c=a.getContext('2d');c.imageSmoothingEnabled=false;
   const l=i*S,t=j*S,ts=snow?tileSets.winter:tileSets.summer;
   c.translate(-l,-t);
   for(let y=t;y<t+S;y+=16)for(let x=l;x<l+S;x+=16){
     const k=(y>>4)*cols+(x>>4),v=hash(x,y),z=grid[k];
     c.drawImage(z===1?ts.plaza[v%8]:z===2?ts.plazaBorder:z===3?ts.cobble[v%2]:z===4?ts.asphalt[v%2]:ts.lawn[v%4],x,y);
     if(!inside(x,y)){c.fillStyle='#19353166';c.fillRect(x,y,16,16)}
     if(z===4){
       c.fillStyle='#eee4cc';
       if(grid[k-1]!==4)c.fillRect(x,y,2,16);if(grid[k+1]!==4)c.fillRect(x+14,y,2,16);
       if(grid[k-cols]!==4)c.fillRect(x,y,16,2);if(grid[k+cols]!==4)c.fillRect(x,y+14,16,2)
     }else if(!snow&&!z&&v%11===1){c.fillStyle='#ffdf86';c.fillRect(x+3,y+8,2,2);c.fillStyle='#95bc64';c.fillRect(x+7,y+9,2,3)}
   }
   drawCore(c,snow?west.winter:west.summer);
   details(c,snow,l,t,S,S);
   if(chunks.size>=32)chunks.delete(chunks.keys().next().value);chunks.set(key,a);return a
 }
 return {paint(ctx,x,y,w,h,snow){
  for(let j=Math.max(0,y>>9);j<=Math.min((WORLD_H-1)>>9,(y+h)>>9);j++)
   for(let i=Math.max(0,x>>9);i<=Math.min((WORLD_W-1)>>9,(x+w)>>9);i++)ctx.drawImage(get(i,j,snow),i*S-x,j*S-y)
 },atlas(c){
   const colors=['#698f51','#d4c2a5','#aa947c','#929293','#575b6a'];
   for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
     c.fillStyle=inside(i*16,j*16)?colors[grid[j*cols+i]]:'#344e41';c.fillRect(i*16,j*16,16,16)
   }
   drawCore(c,west.summer);
   details(c,false,0,0,WORLD_W,WORLD_H)
 }}
}
function drawCore(c,img){
 for(const [x,y,w,h] of [[576,0,1280,576],[0,576,2448,464],[560,1040,1776,371],[576,1411,985,637]]){
   c.drawImage(img,x,y,w,h,DX+x,DY+y,w,h)
 }
}
