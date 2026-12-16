// 芯园北湖的睡莲、游鱼和蜻蜓，均按世界坐标绘制。
import {hash,water} from './world.js';
const round=Math.round, sin=Math.sin, cos=Math.cos, TAU=Math.PI*2;
function box(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(round(x),round(y),w,h)}
function oval(c,x,y,rx,ry,color){
 c.fillStyle=color;
 for(let dy=-ry;dy<=ry;dy++){
   const half=round(rx*Math.sqrt(1-dy*dy/((ry+.3)*(ry+.3))));
   c.fillRect(round(x)-half,round(y)+dy,half*2+1,1)
 }
}
export function ripple(c,x,y,r,alpha){
 if(alpha<=0)return;
 c.save();c.globalAlpha*=alpha;
 for(let i=0;i<34;i++){
   const a=i*TAU/34;
   if(i===6||i===7||i===23)continue;
   box(c,x+r*cos(a),y+.47*r*sin(a),r<10?1:2,1,i<17?'#fff3bf':'#9dece3')
 }
 c.restore()
}
const fur='#ed8131',ink='#532c32',stripe='#b84a20',light='#ffbd59',milk='#fff0c8';
export function cat(c,x,y,dir,phase,t,sit=false,notice=0){
 const moving=phase>=0,side=!sit&&(dir==='right'||dir==='left'),back=dir==='up';
 const beat=moving?Math.floor(phase)%4:0,face=side?4:0;
 c.save();c.translate(round(x),round(y));if(dir==='left')c.scale(-1,1);
 const b=(x,y,w,h,col)=>box(c,x,y,w,h,col);
 oval(c,0,0,9,2,'#2120355a');
 const tail=sin(t*(notice?6.1:3.4))*(notice?3:2);
 for(let i=0;i<10;i++){
   const u=sit?(dir==='down'?4+i*.63:-5-i*.74):side?-7-i*.68:-3-i*.48;
   const v=sit?-3+sin(i*.38)*1.5+i*.05:-6-i*.92+Math.max(0,i-6)*.7;
   b(u-1,v+tail*i/10-1,4,4,ink);b(u,v+tail*i/10,2,2,i>7?milk:i%4<2?fur:stripe)
 }
 const bounce=moving&&beat%2?1:0;
 for(const [i,u] of (side?[-6,2,-4,5]:[-4,2]).entries()){
   const step=moving?[1,0,-1,0][(beat+i%2*2)%4]:0;
   const h=moving&&(i+beat)%4===0?2:0,d=u+step;
   b(d,-5,4,6-h,ink);b(d+1,-4,2,4-h,fur);b(d+1,-1-h,2,1,milk)
 }
 c.translate(0,-bounce);
 const bx=side?-7:-5;
 b(bx,-10,side?15:11,8,ink);b(bx+1,-10,side?13:9,7,fur);
 b(bx+2,-10,side?9:7,2,light);
 if(side){b(-5,-10,2,4,stripe);b(-2,-10,2,3,stripe);b(2,-6,4,3,milk)}
 if(!side&&!back)b(-2,-8,5,6,milk);
 c.translate(sit?0:face,sit?-2:0);
 b(-4,-9,9,2,'#ad3631');b(0,-8,2,2,'#ffdb68');
 c.translate(0,notice>0?Math.round(2*Math.sin(notice*4.3)):!moving&&sin(t*2)>.6?-1:0);
 for(const u of [-6,3]){
   if(notice>.35&&u===3)b(u+2,-20,2,3,ink);
   b(u,-18,4,6,ink);b(u+1,-19,2,2,ink);b(u+1,-17,2,4,light);b(u+1,-16,2,2,'#f18865')
 }
 b(-6,-15,13,7,ink);b(-7,-13,15,4,ink);b(-4,-16,9,9,ink);
 b(-5,-14,11,6,fur);b(-6,-13,13,4,light);b(-4,-15,9,3,light);
 for(const u of [-3,0,3])b(u,-15,1,u===0?3:2,stripe);
 if(!back){
   const blink=t%4.1<.12||notice>.55&&notice<1.05;
   b(-3+(side?2:0),-10,7,2,milk);b(-1+(side?2:0),-11,3,1,milk);
   for(const u of side?[-1,4]:[-4,3]){
     b(u,blink?-11:-12,2,blink?1:2,ink);if(!blink)b(u,-12,1,1,'#fff');
   }
   b(side?3:0,-10,1,1,stripe)
 }else b(-2,-10,5,2,fur);
 c.restore()
}
function pad(c,x,y,r,k,t,bloom){
 const bob=sin(t*1.7+k)*.7;y+=bob;
 oval(c,x+1,y+2,r+1,Math.ceil(r*.52),'#123e518f');
 oval(c,x,y,r,Math.ceil(r*.5),'#205d51');
 oval(c,x,y-1,r-1,Math.ceil(r*.45),k%3?'#529457':'#92b953');
 box(c,x-r*.6,y-r*.41,r,1,k%3?'#9cc955':'#cce475');
 box(c,x-2,y-1,4,1,'#427c53');
 if(!bloom)return;
 const v=y-5,side=k%2?-1:1;
 oval(c,x,v+3,7,2,'#244a4d8a');
 for(let j=-2;j<=2;j++){
   const u=x+j*2,h=6-Math.abs(j)*2;
   box(c,u-1,v+2-h,3,h+1,'#c53e69');
   box(c,u-1,v+1-h,3,h,j===0?'#fff5dd':'#ff93ab');
   box(c,u-side,v+1-h,2,1,'#ffe7d7')
 }
 box(c,x-2,v,5,3,'#ffdf75');box(c,x-1,v,2,1,'#fffeea')
}
const gardens=[[5009,1777,8],[5069,1736,6],[5153,1744,6],[5046,1851,5],[5141,1851,7]];
function lilies(c,t,done){
 gardens.forEach(([x,y,n],i)=>{
   for(let j=0;j<n;j++){
     const a=hash(i,j+7),u=x+(a%51)-25,v=y+((a>>>9)%23)-11;
     if(water(u-10,v-5)&&water(u+10,v+5))pad(c,u,v,4+a%6,i*10+j,t,j===0||done&&j===3)
   }
 })
}
function carp(c,x,y,angle,t,id){
 const colors=['#f68630','#fff0bf','#ec532f','#e6b050'];
 const body=colors[id%4],tail=sin(t*6+id)*2;
 c.save();c.translate(round(x),round(y));c.scale(1,.72);c.rotate(angle);
 oval(c,1,3,12,4,'#152d494f');
 box(c,-12,tail-2,6,5,body);box(c,-13,tail-3,3,2,'#ffe5bc');box(c,-13,tail+2,3,2,'#ffe5bc');
 for(const j of [-1,1])box(c,-1,j*4-1,4,3,'#ffba71');
 oval(c,0,0,9,3,body);oval(c,2,0,6,4,body);
 oval(c,-2,0,3,3,id%4===1?'#ef632b':'#fff2ce');
 box(c,4,-3,2,5,id%4===1?'#ed663a':'#ffd381');box(c,6,-2,2,1,'#352839');
 box(c,1,-2,3,1,'#fff4bd');c.restore()
}
export function life(c,t,progress,winter,disturbance){
 if(winter)return;
 c.save();
 const v=1798;
 const g=c.createRadialGradient(5112,v,0,5112,v,169);
 g.addColorStop(0,'#155877');g.addColorStop(.58,'#128980');g.addColorStop(1,'#60ceb200');
 c.fillStyle=g;c.globalAlpha=.4+progress*.32;
 c.beginPath();c.ellipse(5112,v,136,59,0,0,TAU);c.fill();
 for(let j=0;j<215;j++){
   const a=hash(618,j+123),x=5112+a%311-155,y=v+(a>>>10)%133-66;
   if(!water(x,y-9)||!water(x+9,y+9)||!water(x-8,y))continue;
   c.globalAlpha=.05+.15*(.5+.5*sin(a+t*1.8));
   box(c,x+sin(t*.87+a)*4,y,3+a%9,1,j%3?'#a3fff7':'#f8ffbe')
 }
 for(let j=0;j<2+Math.floor(progress*4);j++){
   const s=t*(.32+j*.026)+j*2.77+5,dx=44+7*j,dy=18+j*4;
   let x=5080+cos(s)*dx,y=v+sin(s*2+j)*dy;
   if(disturbance){
     const u=x-disturbance.x,q=y-disturbance.y,d=Math.hypot(u,q);
     if(d<64){const k=15*(1-d/64)*sin(Math.PI*disturbance.age/.8)/Math.max(d,1);x+=k*u;y+=k*q}
   }
   if(!water(x-14,y-7)||!water(x+14,y+7))continue;
   c.globalAlpha=.5+progress*.35;
   carp(c,x,y,Math.atan2(2*dy*cos(s*2+j),-dx*sin(s)),t,j+1)
 }
 c.globalAlpha=1;lilies(c,t,progress===1);
 for(let i=0;i<4;i++){
   const x=5088+cos(t*.34+i*2.1)*88,y=v+sin(t*.88+i*9)*31;
   box(c,x-2,y+7,6,1,'#25445270');
   box(c,x-2,y,6,1,'#ce4d38');box(c,x-3,y-1,2,2,'#502d38');
   box(c,x-1,y-2,2,sin(t*33+i)>0?5:3,'#fff3b5')
 }
 c.restore()
}
export function duskMotes(c,t,alpha){
 if(alpha<=0)return;
 c.save();c.globalCompositeOperation='screen';
 for(let j=0;j<71;j++){
   const h=hash(j,113),x=5112+(h%389)-194+12*sin(t*.55+j*8),y=1797+((h>>>10)%166)-83+sin(j+t*.8)*7;
   const k=.5+.5*sin(j+2.3*t);
   c.globalAlpha=k*alpha;
   box(c,x-4,y-4,9,9,'#ffc20a16');box(c,x-2,y-2,5,5,'#ffd72233');box(c,x,y,2,2,'#fff681')
 }
 c.restore()
}
