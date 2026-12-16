import {booths} from './link-plan.js';
import {drawKeeper} from './keepers.js';

// 交接处的小门房。屋顶、门窗分格和人物按本作像素比例设计。
const glyphs=[
 ['010011111','001000001','000000001','100000001','100000001','100000001','100000001','100000001','100000011'],
 ['111111110','000100010','000100010','000100010','000100110','000100000','000100000','000100000','111111111'],
 ['000010000','111111111','100000001','011111110','001000100','011111110','000010000','011111110','000010000','111111111']
];
function frame(b,layer){
 const canvas=document.createElement('canvas');canvas.width=b.w;canvas.height=b.h;
 const c=canvas.getContext('2d'),snow=layer==='winter',east=b.east;
 const edge='#293141',cream=snow?'#ecf4f6':'#f7e8c8';
 const r=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
 const door=east?66:13,windowX=east?15:38;
 if(layer==='shadow'){
  for(let i=0;i<42;i++)r(13+(i>>2),52+i,77,1,'#1a253949');
  r(8,86,86,3,'#34303d4f');return canvas
 }
 if(layer==='glow'){
  for(let i=0;i<3;i++)r(windowX+1+16*i,51,14,18,i%2?'#ffb74ea8':'#ffb45383');
  r(door+3,51,13,16,'#ffb2589c');r(42,39,16,1,'#ffe8b3');
  r(34,26,32,10,'#f8d17f32');return canvas
 }
 // 石材基脚、浅色墙砖，门扇在两端左右对调。
 r(9,34,82,53,edge);r(11,37,78,45,cream);r(11,35,78,11,'#726157');
 for(let j=0;j<10;j++){
  r(11,44+j*4,78,1,'#c5bba9');
  for(let i=12+(j&1)*4;i<87;i+=8)r(i,45+j*4,1,3,'#d8ccbb')
 }
 r(11,39,78,9,'#4437435f');r(10,77,80,8,'#5c6270');r(10,77,80,1,'#a7a99e');
 for(let i=12;i<89;i+=9){r(i,79,1,5,'#393f4c');r(i+1,79,1,5,'#88888a')}
 function pane(x,y,w,h){
  r(x-1,y-2,w+2,h+4,'#626372');r(x,y,w,h,'#202d43');r(x+1,y+1,w-2,h-2,'#406378');
  r(x+1,y+1,w-2,6,'#578097');r(x+1,y+8,w-2,h-10,'#344d61');
  for(let k=0;k<h-3;k++){
   const u=w-3-(k>>1);
   if(u>0){r(x+u,y+1+k,2,1,'#b7dee333');if(u>3)r(x+u-3,y+1+k,1,1,'#99d7d955')}
  }
  r(x,y+6,w,1,'#859693');r(x,y+7,w,1,edge);r(x+1,y+1,1,h-2,'#c0d6ca67');
 }
 r(windowX-3,47,53,26,edge);
 for(let i=0;i<3;i++)pane(windowX+16*i,49,15,21);
 r(windowX-3,71,53,1,'#fdf8e5');r(windowX-3,73,53,2,'#4e404654');
 r(door-1,46,21,39,edge);r(door,47,19,37,'#a4aea8');pane(door+2,49,15,19);
 r(door+2,71,15,11,'#62757c');r(door+3,72,12,8,'#88938c');
 r(door+16,67,3,6,'#383745');r(door+17,67,1,5,'#f1d99b');
 r(door-3,85,25,4,'#6b6a6b');r(door-3,85,25,2,cream);
 // 窗台上的登记册、茶杯和小盆栽。
 const u=windowX+(east?36:7);
 r(u-3,66,7,5,'#743e32');r(u-4,65,9,2,'#c77551');r(u,59,1,6,'#386743');
 for(let k=0;k<5;k++){r(u+(k%2?-3:1),57+k,3,2,k%2?'#659047':'#9bb662')}
 r(windowX+19,68,9,3,'#774f43');r(windowX+18,68,11,1,'#ffeecc');
 r(windowX+29,65,3,6,'#e4e7d1');r(windowX+29,65,3,1,'#b53639');
 // 金属折边屋面，冬天在檐沟和上缘积雪。
 const dark=east?'#233f57':'#20414d',light=east?'#537c9b':'#448789';
 r(4,27,92,13,edge);r(5,28,90,10,dark);r(7,38,86,2,'#aeaaa2');
 for(let j=0;j<20;j++){
  const x=12-Math.floor(j*.52);
  r(x,6+j,100-2*x,1,edge);
  for(let i=x+2;i<98-x;i++){
   const k=Math.round(42*(i-50)/(50-x)+90)%6;
   const color=k===0?dark:k===1?(east?'#90a8b4':'#74b3ad'):light;
   r(i,6+j,1,1,snow?(k===0?'#a1bbc8':k===1?'#fbfdff':'#dce6ee'):color)
  }
 }
 r(12,5,76,2,edge);r(14,5,72,1,snow?'#fff':cream);r(2,25,96,3,edge);
 r(3,25,94,1,snow?'#fcfeff':'#95acae');r(5,28,90,1,light);
 if(snow)for(let i=3;i<95;i+=3)r(i,24,3,2+(i%5===0?2:1),'#ebf6ff');
 for(const x of [8,88]){
  r(x,39,4,45,'#46505b');r(x,40,2,42,'#91a2a4');
  r(x-1,41,6,3,'#452e30');r(x,41,4,2,'#fce4a7')
 }
 r(30,24,40,17,edge);r(31,25,38,15,'#cfb68a');r(32,26,36,13,east?'#284566':'#2c5055');
 glyphs.forEach((glyph,g)=>glyph.forEach((row,j)=>{
  for(let i=0;i<row.length;i++)if(row[i]==='1')r(34+g*11+i,28+j,1,1,'#fff5cc')
 }));
 // 门外两个收边花盆。
 for(const x of [11,89]){
  r(x-5,83,10,6,edge);r(x-4,84,8,4,'#995338');r(x-6,81,12,3,'#734234');r(x-5,81,10,1,'#eeaa78');
  for(let i=0;i<6;i++){
   r(x-6+2*i,77-(i%3),2,4+(i%3),snow?'#95a3aa':'#345838');
   r(x-6+2*i,75-(i%3),3,3,snow?'#eff6ff':i%2?'#709a46':'#528343');
   if(!snow&&i%2)r(x-5+2*i,75-(i%3),2,2,'#f28c6d')
  }
 }
 return canvas
}
export function boothArt(b){
 return Object.fromEntries(['body','winter','glow','shadow'].map(layer=>[layer,frame(b,layer)]))
}
export function watchmen(layerAt,c,state,t,ox,oy,w,h){
 const p=state.player;
 for(const b of booths){
  const {x,y}=b.seat,u=x-ox,v=y-oy;
  if(u< -32||v< -12||u>w+32||v>h+46)continue;
  const near=p.y>b.cy&&Math.hypot(x-p.x,y-p.y)<72;
  layerAt(x,y).push({sortY:y,draw(){
   c.save();c.translate(u,v);
   drawKeeper(c,b.east,t,near,state.mode==='snow',state.weather.rain);
   c.restore()
  }})
 }
}