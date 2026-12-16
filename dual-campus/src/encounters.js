import {clearLine} from './navigation.js';
import {drawFriend} from './buddies-art.js';

// 每条小径都是往返路径。走到尽头就回转，不把末点直接连回起点。
export const walks={
 cat:[[[4583,1960],[4568,1987],[4560,2029],[4584,2034],[4570,2055],[4539,2052]]],
 dog:[[[3390,3028],[3415,3048],[3470,3053],[3490,3043]],[[3382,3002],[3350,2996],[3305,2992],[3269,3011]]],
 squirrel:[[[5036,1892],[5027,1881],[4995,1883],[4950,1894],[4934,1883]],[[5058,2096],[5031,2092],[5012,2076],[5040,2084]]]
};
const speed={cat:24,dog:42,squirrel:54};
const rest={cat:3.5,dog:1.7,squirrel:2.1};
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const face=(x,y)=>Math.abs(x)>Math.abs(y)?(x>0?'right':'left'):(y>0?'down':'up');
function routeIndex(id,day){
 return id==='squirrel'?(day%3===0?1:0):id==='dog'?(day-1)%2:0
}
function place(id,day){
 const route=routeIndex(id,day),points=walks[id][route],i=id==='cat'?0:(day-1)%2;
 const [x,y]=points[i];
 return {id,route,x,y,target:i+1,sign:1,dir:'down',pose:'rest',wait:rest[id]*.59,
   attention:0,alert:false,avoid:0,cool:0,step:0,walk:-1,wet:0,visits:0}
}
export function encounters(state,canvas){
 const list=state.animals=Object.keys(walks).map(id=>place(id,state.campusDay||1));
 let clock=0;
 function wave(a){
   if(a.id!=='cat'||a.wet>0||!state.weather.active)return;
   if(state.weather.stir?.(a.x,a.y))a.wet=.65
 }
 function respond(a,to){
   if(a.cool>0||a.avoid>0)return;
   a.pose='look';a.walk=-1;a.attention=1.45;a.cool=2.1;a.alert=true;
   a.dir=face(to.x-a.x,to.y-a.y);
   if(a.id==='cat')wave(a)
 }
 function touch(x,y){
   const a=list.find(o=>Math.abs(x-o.x)<=17&&Math.abs(y-o.y+10)<=15);
   if(!a)return false;
   if(distance(a,state.player)<115&&clearLine(a,state.player))respond(a,state.player);
   else respond(a,{x:x+6,y:y+24});
   return true
 }
 function avoid(a,p,path){
   // 从当前线段的两个端点中选离脚步更远的一个，不能斜穿花坛。
   const prev=a.target-a.sign,forward=path[a.target],back=path[prev];
   if(Math.hypot(p.x-back[0],p.y-back[1])>Math.hypot(p.x-forward[0],p.y-forward[1])){
     a.target=prev;a.sign=-a.sign
   }
   a.avoid=.75;a.wait=0;a.attention=0;a.cool=2.1;a.alert=true
 }
 function step(dt){
   if(dt<=0)return;
   clock+=dt;
   const p=state.player,d=state.campusDay||1;
   for(const a of list){
     if(routeIndex(a.id,d)!==a.route){
       // 换日只在新旧地点都离开镜头时换园，停在湖边看它不会突然消失。
       const next=place(a.id,d);
       const outside=o=>Math.abs(state.cam.x-o.x)>canvas.width/2+110||Math.abs(state.cam.y-o.y)>canvas.height/2+115;
       if(outside(a)&&outside(next))Object.assign(a,next)
     }
     const path=walks[a.id][a.route],delta=distance(a,p);
     for(const k of ['attention','avoid','cool','wet'])a[k]=Math.max(0,a[k]-dt);
     if(delta>89)a.alert=false;
     if(delta<19&&p.moving&&a.cool<=0)avoid(a,p,path);
     else if(delta<51&&!a.alert&&a.cool<=0&&clearLine(a,p))respond(a,p);
     if(a.attention>0)continue;
     if(a.pose==='look')a.wait=.22;
     if(a.wait>0){
       a.wait-=dt;a.pose='rest';a.walk=-1;
       if(a.id==='cat'&&state.weather.rain>.35&&a.x===path[0][0]&&a.y===path[0][1])a.wait=Math.max(.15,a.wait);
       continue
     }
     const [x,y]=path[a.target],dx=x-a.x,dy=y-a.y,len=Math.hypot(dx,dy);
     a.pose='walk';a.dir=face(dx,dy);
     const stride=Math.min(len,dt*speed[a.id]*(a.avoid>0?2.05:1)*(a.id==='dog'&&a.sign>0?1.45:1));
     if(len>0){a.x+=dx*stride/len;a.y+=dy*stride/len}
     a.step+=stride/(a.id==='squirrel'?4:5);a.walk=a.step;
     if(stride>0)wave(a);
     if(stride===len){
       a.x=x;a.y=y;
       const end=a.target===0||a.target===path.length-1;
       if(end)a.sign*=-1;
       if(a.id==='cat'&&state.weather.rain>.35)a.sign=a.target===0?1:-1;
       a.visits++;a.target+=a.sign;
       const linger=end||a.id!=='dog'&&a.visits%3!==1;
       if(!a.avoid&&linger){
         a.wait=rest[a.id]*(.68+.14*((a.visits*7+d)%5));
         a.pose='rest';a.walk=-1;
         if(end||a.id==='squirrel')a.dir='down'
       }
     }
   }
 }
 function layer(c,layerAt,ox,oy){
   for(const a of list){
     const x=Math.round(a.x-ox),y=Math.round(a.y-oy);
     if(x< -36||y< -16||x>canvas.width+36||y>canvas.height+42)continue;
     layerAt(a.x,a.y).push({sortY:a.y,draw(){
       drawFriend(c,a.id,x,y,a.dir,a.walk,clock,a.pose==='rest'&&a.dir==='down',a.attention)
     }})
   }
 }
 return {step,touch,layer}
}