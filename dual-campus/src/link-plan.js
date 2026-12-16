// 以校区原有的两处入口校准航拍图。距离单位为世界像素。
// 铺装、树阵、碰撞、雨后积水与行人的路线都沿同一条轴线。
export const plaza={x:6726,y:2328,r:144,bed:56};
export const west=6336,east=7168,leftGate=6394,rightGate=7057;
export const inLink=(x,y)=>x>=leftGate-2&&x<=rightGate&&Math.abs(y-axis(x))<=254;
export function axis(x){
 const dx=x-plaza.x,q=Math.abs(dx);
 // 中段是直道，最后一段缓转接进两校区原有的东西向入口。
 return plaza.y+Math.sign(dx)*(q<=252?q*.6:q>=348?180:180-(348-q)**2/320)
}
export function slope(x){
 return Math.max(0,Math.min(.6,(348-Math.abs(x-plaza.x))/160))
}
export function streetWidth(x){
 return 39+8*Math.max(0,Math.min(1,(326-Math.abs(x-plaza.x))/80))
}
export function onBed(x,y){
 const dx=x-plaza.x,dy=y-plaza.y;
 // 包含石沿和角色脚底的余量。
 return Math.abs(dx)<=plaza.bed+5&&dx*dx+dy*dy<=(plaza.bed+5)**2
}
export function paving(x,y){
 if(x<west||x>=east||Math.abs(y-plaza.y)>250)return false;
 const d=(x-plaza.x)**2+(y-plaza.y)**2;
 return d>plaza.bed**2&&(d<=plaza.r**2||Math.abs(y-axis(x))<=streetWidth(x)*Math.sqrt(1+slope(x)**2))
}
// 门卫室沿北侧绿篱的缺口布置，值班位位于门廊内。
export const booths=[[6443,2084,false],[7010,2406,true]].map(([cx,cy,east])=>{
 const id=east?'link-watch-east':'link-watch-west';
 const seat={x:cx+(east?-17:17),y:cy+13};
 return {id,spriteKey:id,east,cx,cy,seat,name:(east?'新校区':'老校区')+'门卫室',
   x:cx-50,y:cy-86,w:100,h:110,sortY:cy+1,art:'gatehouse',
   porchLights:[{x:cx,y:cy-26,r:72},{x:seat.x,y:seat.y-7,r:36}],
   colliders:[{x:cx-39,y:cy-40,w:78,h:40},{x:seat.x-9,y:seat.y-5,w:18,h:7}]}
});
export const lamps=[];
const cs=1/Math.sqrt(1.36),sn=.6*cs;
function fromLocal(u,v){
 return {x:Math.round(plaza.x+u*cs-v*sn),y:Math.round(plaza.y+u*sn+v*cs)}
}
for(const s of [-1,1]){
 for(const t of [-1,1]){
  lamps.push(fromLocal(113*s,102*t));
  if(t<0)continue;
  const x=plaza.x+s*272;
  lamps.push({x,y:Math.round(axis(x))+t*61})
 }
}
export function avenueTrees(hash){
 const out=[];
 // 树影可扫过路边，主树冠与中央花池留出间隙。沿斜路种植，排间错开半个株距。
 for(let row=-7;row<=7;row++){
  if(!row)continue;
  for(let col=-13;col<=13;col++){
   const k=hash(col+174,row+81),u=col*39+((row&1)?20:0)+(k%9)-4;
   const v=Math.sign(row)*(39+Math.abs(row)*34)+((k>>>8)%9)-4;
   const {x,y}=fromLocal(u,v);
   if(x<6411||x>7041||Math.abs(y-axis(x))>316)continue;
   const a=y-axis(x);
   if(Math.abs(a)<(a<0?68:104))continue;
   if(Math.hypot(x-plaza.x,y-plaza.y)<(y<plaza.y?168:196))continue;
   if(booths.some(b=>Math.abs(x-b.cx)<68&&y>b.cy-62&&y<b.cy+102))continue;
   if(lamps.some(p=>Math.hypot(x-p.x,y-p.y)<33))continue;
   const kinds=Math.abs(row)<5?[29,29,28,33,28,29,33,29]:[30,29,3,33,28,29,28,33];
   out.push({x,y,kind:kinds[(k>>>12)%kinds.length]})
  }
 }
 for(const [x,y,kind] of [[6356,2050,29],[6360,1974,33],[6364,2254,28],[6358,2334,3],[7091,2404,33],[7127,2410,28],[7099,2643,3],[7133,2679,29],[7137,2340,29],[7102,2311,28]])out.push({x,y,kind});
 return out
}
// 两侧校区的行人从不同方向绕过花园。使用弧长插值，绕行时脚步不变快。
export function lane(side){
 const points=[];
 for(let x=6324;x<=7180;x+=4){
  const u=x-plaza.x;
  const shift=Math.max(0,1-(u/146)**2);
  const y=axis(x)+side*(12+83*shift**2);
  const last=points.at(-1),d=last?last.d+Math.hypot(x-last.x,y-last.y):0;
  points.push({x,y,d})
 }
 const length=points.at(-1).d;
 return {length,points,at(d){
  let l=0,h=points.length-1;
  while(h-l>1){const i=(h+l)>>1;if(d<points[i].d)h=i;else l=i}
  const a=points[l],b=points[h],q=(d-a.d)/(b.d-a.d);
  return {x:a.x+(b.x-a.x)*q,y:a.y+(b.y-a.y)*q,slope:(b.y-a.y)/(b.x-a.x)}
 }}
}
