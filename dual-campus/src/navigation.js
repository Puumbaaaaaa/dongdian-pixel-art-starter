import {isWalkable,WORLD_W,WORLD_H} from './world.js';

const step=8,cols=WORLD_W/step,rows=WORLD_H/step;
const grid=new Int8Array(cols*rows);
const index=(x,y)=>y*cols+x;
const point=i=>({x:i%cols*step,y:Math.floor(i/cols)*step});
function open(i){
 if(!grid[i])grid[i]=isWalkable(i%cols*step,Math.floor(i/cols)*step)?1:-1;
 return grid[i]>0
}
export function clearLine(a,b){
 const n=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y));
 let u=a.x,v=a.y;
 for(let i=1;i<=n;i++){
   const x=i===n?b.x:a.x+(b.x-a.x)*i/n,y=i===n?b.y:a.y+(b.y-a.y)*i/n;
   // 同时检测这小段扫过矩形的另两个角，让不同帧率下的脚底都不擦墙。
   if(!isWalkable(x,y)||(x!==u&&y!==v&&(!isWalkable(x,v)||!isWalkable(u,y))))return false;
   u=x;v=y
 }
 return true
}
function anchor(p){
 const x=Math.round(p.x/step),y=Math.round(p.y/step);
 let best,dist=Infinity;
 for(let j=y-1;j<=y+1;j++)for(let i=x-1;i<=x+1;i++){
   const id=index(i,j),a=point(id),d=Math.hypot(p.x-a.x,p.y-a.y);
   if(d<dist&&open(id)&&clearLine(p,a)){best=id;dist=d}
 }
 return best
}
function push(heap,t){
 let i=heap.length;
 while(i){
   const j=(i-1)>>1;
   if(heap[j].f<=t.f)break;
   heap[i]=heap[j];i=j
 }
 heap[i]=t
}
function pop(heap){
 const first=heap[0],last=heap.pop();
 if(heap.length){
   let i=0;
   while(2*i+1<heap.length){
     let j=2*i+1;
     if(j+1<heap.length&&heap[j+1].f<heap[j].f)j++;
     if(last.f<=heap[j].f)break;
     heap[i]=heap[j];i=j
   }
   heap[i]=last
 }
 return first
}
// 路线仅在点击时计算。长距离绕行分帧处理，换目标可直接丢弃旧搜索。
export function* search(start,end){
 if(!isWalkable(start.x,start.y)||!isWalkable(end.x,end.y))return [];
 if(clearLine(start,end))return [end];
 // 从终点向玩家搜索，点击封闭内院只需遍历院内节点。
 const source=anchor(end),goal=anchor(start);
 if(source==null||goal==null)return [];
 const goalPoint=point(goal),heap=[],best=new Map();
 function offer(id,g,parent){
   if(best.has(id)&&best.get(id).g<=g)return;
   const p=point(id),dx=Math.abs(p.x-goalPoint.x)/step,dy=Math.abs(p.y-goalPoint.y)/step;
   const entry={id,g,parent,f:g+10*Math.max(dx,dy)+4*Math.min(dx,dy)};
   best.set(id,entry);push(heap,entry)
 }
 offer(source,0,null);
 let count=0;
 while(heap.length&&count<110000){
   const item=pop(heap);
   if(best.get(item.id)!==item)continue;
   if(item.id===goal){
     const raw=[];
     for(let a=item;a;a=a.parent)raw.push(point(a.id));
     raw.reverse();raw.unshift(end);
     const path=[];
     let prev=start;
     // 直线可走才略去中间节点，严禁抄近路切墙角。
     for(let i=raw.length-1;i>=0;){
       let j=i;
       while(j>0&&i-j<32&&clearLine(prev,raw[j-1]))j--;
       if(!clearLine(prev,raw[j]))return [];
       prev=raw[j];path.push(prev);i=j-1
       if(path.length%8===0)yield;
     }
     return path
   }
   if(++count%450===0)yield;
   const a=item.id;
   for(const dx of [-1,0,1])for(const dy of [-cols,0,cols]){
     const id=a+dx+dy;
     if(id===a||!open(id))continue;
     if(dx&&dy&&(!open(a+dx)||!open(a+dy)))continue;
     offer(id,item.g+(dx&&dy?14:10),item)
   }
 }
 return []
}
export function findRoute(start,end){
 const work=search(start,end);
 let result;
 do{result=work.next()}while(!result.done);
 return result.value
}
export function followRoute(p,path,amount){
 while(amount>0&&path.length){
   const goal=path[0],dx=goal.x-p.x,dy=goal.y-p.y,d=Math.hypot(dx,dy);
   const t=Math.min(1,amount/(d||1));
   const x=d<=amount?goal.x:p.x+dx*t,y=d<=amount?goal.y:p.y+dy*t;
   if(!isWalkable(x,y)){path.length=0;return false}
   p.x=x;p.y=y;
   if(d<=amount)path.shift();
   amount-=d
 }
 return true
}
