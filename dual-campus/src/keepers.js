// 两位值班员分别保留起身和落座的进度。原点是凳脚，不随动作漂移。
const poses=[{rise:0,last:0},{rise:0,last:0}];
function ease(x){
 x=Math.min(1,Math.max(0,x));
 return x*x*(3-2*x)
}
export function drawKeeper(c,east,t,near,snow,rain){
 const pose=poses[east?1:0],dt=Math.min(.09,Math.max(0,t-pose.last));
 pose.last=t;
 pose.rise=Math.max(0,Math.min(1,pose.rise+dt*(near?1.6:-1.2)));
 const r=pose.rise,stand=ease((r-.15)/.68),greet=ease((r-.64)/.36);
 const clock=t+(east?1.9:0),round=Math.round,sin=Math.sin;
 const b=(x,y,w,h,k)=>{c.fillStyle=k;c.fillRect(round(x),round(y),w,h)};
 const ink='#242439',navy=east?'#35455e':'#304365',light=east?'#637890':'#526d91';
 const gold='#edbc54',skin='#f3c098',shade='#be7b64',hair='#c3c1b9',white='#fff0db';
 const bar=(x,y,u,v,w,k)=>{
   const n=Math.max(1,Math.abs(u-x),Math.abs(v-y));
   for(let i=0;i<=n;i++)b(x+(u-x)*i/n,y+(v-y)*i/n,w,w,k)
 };
 c.save();
 b(-9,-2,18,3,'#1a1f375c');b(-7,1,14,1,'#18203a37');
 for(const x of [-7,5]){
   b(x,-6,3,6,'#49343b');b(x,-5,1,4,'#a16545')
 }
 b(-8,-8,17,3,ink);b(-7,-8,15,2,'#ac663c');b(-7,-8,14,1,snow?'#e4e6df':'#e7a960');
 // 脚尖留在地面，膝盖先收拢，上身稍前倾，再伸直。
 const hip=-8-round(4*stand),lean=round(1.4*sin(Math.PI*r));
 const neck=hip-8+lean,head=neck-8+(!near&&sin(clock*2.3)>.81?1:0);
 for(const d of [-1,1]){
   const x=d*(4-round(stand));
   b(x-2,hip,5,-hip,ink);b(x-1,hip,3,-hip-2,navy);
   b(x-1,hip,1,-hip-3,light);b(x-2,hip,4,2,stand<.6?light:navy);
   b(x-2,-2,5,3,ink);b(x-1,-2,3,1,'#596074')
 }
 b(-5,neck,11,hip-neck+2,ink);
 b(-4,neck,9,hip-neck,navy);
 b(-4,neck+1,1,hip-neck-2,light);b(-1,neck,3,2,'#ddd9cd');
 b(0,neck+2,1,hip-neck-2,ink);b(0,hip,2,1,gold);
 for(const d of [-1,1]){
   b(d*4-1,neck,3,2,ink);b(d*4,neck,1,1,gold);
   b(d*3-1,neck+3,3,1,light)
 }
 if(snow){b(-5,neck,11,2,east?'#94785c':'#942f3d');b(-3,neck+1,2,4,east?'#ba9063':'#bd4950')}
 // 灰鬓、耳朵和颧骨，眼镜框以外留一像素眉梢。
 b(-5,head-4,11,13,ink);b(-6,head-2,13,9,ink);
 b(-5,head-2,11,9,shade);b(-4,head-2,9,9,skin);b(-3,head+7,7,1,shade);
 for(const d of [-1,1]){
   b(d*6,head+3,1,3,shade);b(d*5,head,1,4,hair);
   b(d*3-1,head,3,1,'#835853');b(d*4,head+4,1,1,'#d88973')
 }
 b(0,head+4,1,1,shade);b(-1,head+6,3,1,'#744347');
 const blink=clock%3.85<.12;
 if(east){
   b(-5,head-4,11,4,'#88858c');b(-4,head-5,9,3,ink);b(-4,head-4,9,3,hair);
   b(-3,head-4,6,1,white);b(-5,head-2,3,2,hair);b(3,head-2,2,2,hair);
   b(-5,head+1,11,1,'#46394a');
   for(const x of [-4,1]){
     b(x,head+1,4,4,'#473947');b(x+1,head+2,2,2,'#ffe1bd');b(x+1,head+2,1,1,'#faffff')
   }
 }else{
   b(-6,head-4,13,4,ink);b(-4,head-5,9,1,ink);
   b(-5,head-4,11,3,navy);b(-4,head-4,7,1,light);b(-6,head-1,13,1,'#17182b');
   b(-1,head-3,3,1,gold);b(0,head-2,1,1,gold);
   b(-2,head+5,5,1,hair);b(-2,head+5,2,1,white)
 }
 for(const x of [-2,2]){
   if(blink||greet>.8)b(x-(x>0?0:1),head+3,2,1,ink);
   else b(x,head+2,1,2,ink)
 }
 // 近侧的手分别端茶或捏报，另一只手在有人走近时抬起招呼。
 const sip=east&&!near?ease((sin(clock*1.15)-.42)*2):0;
 const handY=hip-2-round(5*sip)+round(3*stand);
 const arm=(d,x,y)=>{
   const u=d*6,v=neck+2;
   bar(u-2,v-2,x-2,y-2,5,ink);bar(u-1,v-1,x-1,y-1,3,navy);
   b(u-1,v-1,3,1,light);
   if(d<0){b(u-1,v,3,2,'#b33b36');b(u,v,1,1,gold)}
   b(x-1,y-1,3,3,shade);b(x-1,y-1,2,2,skin)
 };
 if(east){
   const x=4-round(sip*2)+round(3*stand);
   arm(1,x,handY);
   b(x-3,handY-4,6,5,ink);b(x-2,handY-3,4,4,'#dce4da');
   b(x-2,handY-3,4,1,'#754534');b(x-2,handY-1,4,1,'#6291ab');
   b(x+1,handY,2,2,skin);
   if(snow||rain>.15){
     b(x,handY-7+round(sin(clock*4)),1,2,'#f6f7f7af');
     b(x-1,handY-9+round(sin(clock*4)),1,2,'#f6f7f78c')
   }
 }else{
   const fold=round(ease(r*3)*5),x=-6,w=13-2*fold;
   arm(-1,-6,handY);
   b(x-1,handY-5,w+2,8,ink);b(x,handY-4,w,6,'#e9ddc3');
   b(x,handY-4,w,1,'#9f4f44');
   for(let i=1;i<w-1;i+=6){
     b(x+i,handY-2,Math.min(4,w-i),1,'#655f64');
     b(x+i,handY,Math.min(3,w-i),1,'#948c86')
   }
   if(!fold)b(0,handY-4,1,6,'#b3a998');
   b(x-1,handY,2,2,skin)
 }
 const d=east?-1:1;
 const wristX=d*round(6+greet*(4+sin(8*t))),wristY=round(handY+greet*(neck-4-handY));
 arm(d,wristX,wristY);
 if(greet>.6){b(wristX-1,wristY-3,3,3,skin);b(wristX-2*d,wristY-1,1,2,shade)}
 c.restore()
}