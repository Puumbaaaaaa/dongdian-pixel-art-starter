import {plaza,axis,slope,streetWidth,west,east,leftGate,rightGate,booths} from './link-plan.js';

// 以像素为单位一次性画好铺装，小地图、缩放和每个地形分块共用这张底图。
const floors=new Map(),top=plaza.y-466,W=east-west,H=932;
const {x:cx,y:cy,r:outer,bed}=plaza,TAU=Math.PI*2;
const mod=(v,n)=>v-Math.floor(v/n)*n;
function bake(snow,hash){
 const canvas=document.createElement('canvas');
 canvas.width=W;canvas.height=H;
 const g=canvas.getContext('2d'),img=g.createImageData(W,H),buf=img.data;
 function paint(i,rgb,shade=0,alpha=255){
  buf[i]=(rgb>>16)+shade;buf[i+1]=(rgb>>8&255)+shade;buf[i+2]=(rgb&255)+shade;buf[i+3]=alpha
 }
 const stone=snow?0xcedde4:0xe5e3db,side=snow?0x98adbf:0xb2aba0;
 const meadow=[],leaves=[];
 for(let x=west;x<east;x++){
  const dx=x-cx,mid=axis(x),scale=Math.sqrt(1+slope(x)**2),half=streetWidth(x);
  const grove=x>=leftGate&&x<rightGate;
  const lineX=(x-leftGate)/(rightGate-leftGate);
  for(let y=top;y<top+H;y++){
   const dy=y-cy,v=(y-mid)/scale,across=Math.abs(v),rad=Math.sqrt(dx*dx+dy*dy);
   const rim=rad-outer,strip=across-half;
   // 白色通道在圆弧两端渐宽，侧石沿同一外轮廓连续铺设。
   const join=Math.max(0,1-Math.abs(rim-strip)/24);
   const edge=Math.min(rim,strip)-6*join*join;
   const i=((y-top)*W+x-west)*4;
   if(edge>8){
    if(!grove||across>235)continue;
    // 与路缘使用同一距离场，尤其是圆环的两个近乎垂直的侧面。
    if(edge>10&&edge<33){
     const h=hash(x,y);
     const width=21+4*Math.sin(.114*x+.031*y)+3*Math.cos(.053*y-.022*x)+((h>>>14)%4);
     if(edge<width&&h%4===0)meadow.push({x,y,h,edge})
    }
    const seed=hash(x>>1,y>>1),fade=Math.min(1,(235-across)/38,Math.max(0,lineX*18),Math.max(0,(1-lineX)*18));
    const m=(seed&7)-3+((hash(x,y)>>>7)%4)+Math.floor(3*Math.sin(x*.037+y*.078)+2*Math.cos(y*.1-x*.041));
    const shade=(edge<11?-23:edge<14?-10:across>166?-8:0)+((hash(x>>3,y>>3)&7)-4);
    paint(i,snow?0xd0e0e5:0x7d9a51,shade+m,Math.round(255*fade));continue
   }
   const a=Math.atan2(dy,dx)/TAU;
   const u=Math.abs(dx)>252?(dx>0?1:-1)*(294+(Math.abs(dx)-252)*1.04):dx*.85749+dy*.5145;
   if(edge>=0){
    const t=mod(rim<strip?a*64:u/14,1);
    // 独立的花岗岩路缘石，亮面、竖面、接缝和贴草一侧的阴影。
    const grain=hash(x,y),face=snow?0xe6f0f5:0xc8bca8;
    const tone=(grain&7)-3+((hash(Math.floor(rim<strip?a*64:u/14),36)&7)-3);
    const color=edge>7?0x45523d:edge>6?0x736f5e:edge>5?side:t<.075?0x797872:
     edge<1?0x8a8984:edge<2||t<.135?(snow?0xffffff:0xf7ebcf):face;
    paint(i,color,tone);
    continue
   }
   if(rad<bed)continue;
   if(!snow&&edge< -2&&edge> -18&&hash(x,y)%371===0)leaves.push([x,y]);
   // 圆环放射铺砖，直道按纵轴分缝。保持亮灰白色和细的伸缩缝。
   const ring=rad<outer-1,thin=rad>108?40:rad>82?32:24;
   const s=ring?rad-bed:across,t=ring?a*thin:u/38;
   const band=ring?22:half/2;
   const joint=mod(s,band),seam=mod(t+(Math.floor(s/band)%2)*.5,1);
   const h=hash(Math.floor(s/band)+(ring?50:0),Math.floor(t)+100);
   let tone=(h%9)-4+(hash(x,y)%7)-3+(hash(x>>1,y>>1)%4)-2;
   if(seam<.029)tone-=14;
   if(joint<.96)tone-=19;
   else if(joint<1.9)tone+=8;
   if(!ring&&across<.65)tone-=17;
   if(rad>outer-4&&rad<outer-1)tone-=14;
   if(edge> -2)tone-=10;
   if(rad<bed+5)tone-=29;
   if(hash(x>>1,y)%241===2)tone-=17;
   if(edge> -5)tone-=6;
   paint(i,stone,tone)
  }
 }
 g.putImageData(img,0,0);
 const b=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(Math.round(x),Math.round(y),w,h)};
 const oval=(x,y,rx,ry,color)=>{
  for(let v=-ry;v<=ry;v++){
   const span=Math.round(rx*Math.sqrt(1-(v/ry)**2));
   b(x-span,y+v,span*2+1,1,color)
  }
 };
 g.translate(-west,-top);
 // 草地上的小簇草叶，临路一带稍密。
 for(let j=0;j<2200;j++){
  const h=hash(j,25),x=leftGate+10+h%644,y=Math.round(axis(x))+(h>>>10)%432-216;
  if(Math.abs(y-axis(x))<68||Math.hypot(x-cx,y-cy)<outer+8)continue;
  b(x,y,2,1,snow?'#f4fcff':'#506d3f');b(x-1,y-1,2,1,snow?'#e6f1ff':'#a5b957');
  if(!snow&&j%12===0)b(x,y-2,2,2,j%5?'#f9ecac':'#f2bb79')
 }

 // 草叶由远到近逐层叠放，前排略微探过石沿。
 meadow.sort((a,b)=>a.y-b.y);
 for(const {x,y,h,edge} of meadow){
  const n=(h>>>12)%5,side=(h&32)?1:-1;
  const tones=snow?['#88a2ae','#afc5ce','#d1e4e6','#f9ffff']:['#375536','#56793b','#86a841','#bbca64'];
  const tuft=3+(h>>>17)%4;
  b(x-1,y,3,1,tones[0]);b(x,y-2,2,3,tones[1]);
  b(x,y-tuft,1,tuft-1,tones[n<2?1:2]);b(x-side,y-3,1,2,tones[1]);
  b(x+side,y-tuft-1,1,2,tones[n>2?3:2]);b(x-2*side,y-4,1,2,tones[n<3?2:3]);
  if(!snow&&n===4&&(h>>>7)%8===0){
   b(x-1,y-tuft-1,3,1,'#fff1b5');b(x,y-tuft-2,1,3,'#ffd871');b(x,y-tuft-1,1,1,'#d48943')
  }
 }
 for(const [x,y] of leaves){
  const h=hash(y,x);
  b(x,y,3,1,'#79684454');b(x,y-1,2,1,h%2?'#be954c':'#adad56');
  b(x+(h%3),y-2,1,1,h%2?'#e3bb72':'#c3bd57')
 }
 for(const booth of booths){
  const x0=booth.cx-43;
  for(let x=x0;x<x0+86;x++){
   const end=Math.round(axis(x)-streetWidth(x)*Math.sqrt(1+slope(x)**2));
   for(let y=booth.cy-22;y<end;y++){
    const seam=(x-x0+(Math.floor(y/7)%2)*7)%14===0||y%7===0;
    b(x,y,1,1,seam?(snow?'#a5bac6':'#8d877c'):snow?'#d3e3ed':y%7===1?'#e5d7bd':'#c7bda6')
   }
  }
 }
 // 碎石铺边，花池向右下投下分层的阴影。
 oval(cx+6,cy+5,bed+4,bed+3,'#4d424716');
 oval(cx+5,cy+4,bed+3,bed+3,'#4339472e');
 // 花池的石沿略高于道路，圆周切块，靠近人物一侧露出立面。
 oval(cx+3,cy+3,bed+3,bed+2,'#44454f36');
 oval(cx,cy+2,bed,bed,'#595762');
 oval(cx,cy,bed-1,bed-1,snow?'#9aacbd':'#aba392');
 oval(cx,cy-5,bed,bed,'#807e79');
 oval(cx,cy-6,bed-1,bed-1,snow?'#f7ffff':'#fff8df');
 oval(cx,cy-6,bed-3,bed-3,snow?'#e3f1f7':'#e2d8bb');
 for(let j=0;j<32;j++){
  const a=j*TAU/32;
  for(let r=bed-7;r<bed;r++)b(cx+r*Math.cos(a),cy-6+r*Math.sin(a),1,1,snow?'#b0c5cf':'#a69e8d');
  if(Math.sin(a)>.1)b(cx+(bed-1)*Math.cos(a),cy-5+(bed-1)*Math.sin(a),1,7,'#6e6b67')
 }
 for(let i=0;i<480;i++){
  const a=(hash(i,52)%1024)*TAU/1024;
  const r=bed-2-(hash(i,982)%5);
  b(cx+Math.cos(a)*r,cy-6+Math.sin(a)*r,1,1,i%3?'#fffef646':'#7965453d')
 }
 oval(cx,cy-6,bed-7,bed-7,'#58594a');
 oval(cx,cy-6,bed-9,bed-9,snow?'#c0d2dc':'#58733e');
 function shrub(x,y,r,n){
  oval(x+1,y+2,r+1,Math.floor(r*.63),'#25392e98');
  oval(x,y-1,r,Math.floor(r*.76),snow?'#748998':'#294b39');
  oval(x-1,y-3,r-1,Math.floor(r*.72),snow?'#b9cfda':n%2?'#517537':'#3e6a43');
  for(let i=0;i<r*3;i++){
   const h=hash(i,n+44),a=(h&63)*TAU/64,d=Math.sqrt((h>>>7)%100/100)*(r-1);
   const u=x+Math.sin(a)*d,v=y-5+Math.cos(a)*d*.68;
   b(u,v,3,2,snow?(i%3?'#dfedf2':'#ffffff'):i%4?'#729243':'#a4b958');
   if(!snow&&n%4!==0&&i%9===1){
    b(u,v-1,3,2,n%3===1?'#d94656':n%3===2?'#eb9957':'#ffcdce');b(u+1,v-2,1,2,'#fff1a5')
   }
  }
 }
 for(let i=0;i<20;i++){
  const a=i*TAU/20;
  shrub(cx+37*Math.cos(a),cy-5+37*Math.sin(a),8+hash(i,40)%3,i+1)
 }
 for(const [j,x,y,r] of [[4,-21,2,9],[7,18,-12,11],[8,20,13,10],[10,-15,16,7],[2,3,20,7]])shrub(cx+x,cy+y-6,r,j);
 // 朝阳的叶尖、花芯和朝下的背光叶，同树素材保持一像素的明暗纹理。
 for(let i=0;i<940;i++){
  const h=hash(i,739),a=(h%359)*TAU/359,r=18+((h>>>10)%269)*.1;
  const u=Math.round(cx+r*Math.cos(a)),v=Math.round(cy-7+r*Math.sin(a));
  const col=snow?['#f9ffff','#aac0cf','#e4eef7','#839bab']:['#ced66d','#96b64f','#44753a','#234833'];
  b(u,v,1,1,col[(h>>>6)%4]);
  if(i%4===0){
   const k=i%3;
   b(u,v-1,2,1,col[k]);b(u-1,v,2,1,col[k+1]);
  }
 }
 if(!snow){
  const petals=[['#a92f4b','#ec5a65','#ffb095'],['#ac4a33','#ff8d46','#ffe09a'],['#a04d74','#fa8bab','#ffecdb']];
  for(let i=0;i<18;i++){
   const a=i*TAU/18,colors=petals[(i>>1)%3];
   for(let j=0;j<4;j++){
    const h=hash(i*27,j+86),r=30+(h%12),t=a+.22*j/4;
    const u=cx+r*Math.cos(t),v=cy-8+r*Math.sin(t);
    b(u-1,v,3,2,colors[0]);b(u-2,v,5,1,colors[1]);b(u-1,v-1,3,2,colors[1]);
    b(u-1,v-2,1,2,colors[2]);b(u+1,v-1,1,1,colors[2]);b(u,v,1,1,'#ffe791')
   }
  }
 }
 return canvas
}
export function paintLink(c,snow,visible,hash){
 if(!visible(west-70,top,W+140,H))return;
 if(!floors.has(snow))floors.set(snow,bake(snow,hash));
 c.drawImage(floors.get(snow),west,top);
 // 两端的人行横道与步道同向，横穿各自校区的南北路。
 for(const [x,y] of [[6272,2148],[7168,2508]]){
  for(let i=0;i<7;i++){
   c.fillStyle=snow?'#f8ffff':'#fff7dc';c.fillRect(x+3+i*9,y-27,5,54)
  }
 }
}