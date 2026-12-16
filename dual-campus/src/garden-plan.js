// 老校区局部。池岸绘制、倒影和通行共用同一张逐列高度表。
// 岸线是为俯视像素视角取舍的手绘控制点，保留原校园主路。
function pond(id,x0,knots){
 const top=[],base=[],last=knots.at(-1)[0];
 for(let i=1;i<knots.length;i++){
  const [a,b,d]=knots[i-1],[u,v,w]=knots[i];
  for(let x=a;x<=u;x++){
   const t=(x-a)/(u-a);
   top[x]=Math.round(b+(v-b)*t+Math.sin(x*.14)*1.6+Math.cos(x*.29));
   base[x]=Math.round(d+(w-d)*t+Math.cos(x*.116)*1.8+Math.sin(x*.23));
  }
 }
 return {id,x:x0,end:x0+last,top,base}
}
export const xi=pond('xi',3472,[
 [0,2053,2053],[9,2037,2065],[36,2023,2078],[74,2021,2085],[124,2016,2080],
 [150,2022,2073],[182,2014,2077],[199,2017,2087],[213,2023,2122],[237,2016,2130],
 [266,2018,2132],[291,2020,2123],[304,2012,2086],[324,2011,2072],[359,2018,2079],
 [399,2024,2083],[431,2027,2072],[462,2033,2080],[492,2043,2073],[504,2057,2057]]);
// 东西横路的中心线为 y=1904。北边的芯园大湖和南边的亭园小池互不连通。
export const inXinGarden=(x,y)=>x>=4896&&x<5360&&y>=1712&&y<1904;
export const inTingGarden=(x,y)=>x>=4896&&x<5360&&y>=1904&&y<2128;
export const ting=pond('ting',5012,[
 [0,2051,2051],[7,2037,2058],[23,2030,2064],[38,2028,2073],[64,2020,2070],
 [83,2019,2074],[110,2027,2072],[136,2037,2066],[153,2048,2048]]);
export const gardenPools=[xi,ting];
export const onXiBridge=(x,y)=>x>=3652&&x<=3796&&y>=2090&&y<=2110;
export function xiRise(x,y){
 if(!onXiBridge(x,y))return 0;
 return Math.round(21*Math.max(0,1-(Math.max(0,Math.abs(x-3724)-18)/52)))
}
export function gardenWater(x,y){
 if(y<1995||y>2140)return false;
 const p=x<ting.x-3?xi:ting;
 if(x<p.x-3||x>p.end+3||onXiBridge(x,y))return false;
 const k=Math.min(p.end-p.x,Math.max(0,Math.round(x-p.x)));
 return y>=p.top[k]-3&&y<=p.base[k]+3
}
export const gardenParts=[];
// 原点是当地地坪中心，屋顶向上延伸，脚底排序只看地坪。
function part(id,name,art,cx,cy,w,h,boxes=[],lights=[],variant=0){
 const b={id,spriteKey:id,name,art,cx,cy,w,h,variant,
   x:cx-w/2,y:cy-h+8,sortY:cy,
   colliders:boxes.map(([a,b,w,h])=>({x:cx+a,y:cy+b,w,h})),
   porchLights:lights.map(([a,b,r])=>({x:cx+a,y:cy+b,r}))};
 gardenParts.push(b);return b
}
part('xi-west','犀园·水榭','waterside',3550,2025,132,112,[[-51,-26,102,26]],[[0,-19,68]]);
part('xi-walk','犀园·曲廊','gallery',3717,2016,260,100,[[-116,-16,239,16]],[[0,-19,54]]);
part('xi-pav','犀园·湖亭','pavilion',3886,2030,120,119,[[-34,-22,68,22]],[[0,-24,61]]);
part('xi-rock','犀园·叠石','rocks',3951,2047,84,74,[[-25,-15,50,16]],[],1);
part('xi-lions','犀园·桥头石狮','lions',3724,2089,180,47,[[-80,-9,14,9],[66,-9,14,9]]);
part('xi-rail','犀园·石拱桥','rail',3724,2112,152,54);
part('ting-wall','亭园·月洞门','moon',5088,2000,268,109,[[-130,-7,110,7],[20,-7,91,7]],[[0,-44,85]]);
part('ting-high','亭园·山上四角亭','high',5241,2014,102,135,[[-30,-25,60,25]],[[0,-50,61]]);
part('ting-half','亭园·半亭','half',5189,2029,102,78,[[-36,-15,72,15]],[[0,-23,46]]);
part('ting-stones','亭园·湖石','rocks',5008,2041,84,74,[[-25,-13,50,14]],[],2);
part('ting-bank','亭园·花石','rocks',5188,2066,68,60,[[-19,-12,38,12]],[],3);
// 北湖临水厅与湖石，横路以南不再摆放芯园部件。
part('xin_pavilion','芯园·临水厅','hall',5258,1876,202,128,[[-76,-32,150,32]],[[0,-22,80],[58,-16,49]]);
part('xin-wall','芯园·小院','gardenwall',5104,1729,250,74,[[-119,-6,238,6]]);
part('xin-rock-w','芯园·西岸石峰','rocks',4987,1870,114,86,[[-34,-18,71,18]],[],4);
part('xin-rock-n','芯园·北岸叠石','rocks',5198,1755,104,66,[[-31,-13,60,13]],[],1);
part('xin-rock-l','芯园·石径','rocks',4984,1753,80,59,[[-22,-12,46,12]],[],2);
// 在犀园范围内只收起挡住视线的化学楼上半层，楼脚、外观素材和碰撞不随镜头变化。
export function behindXi(b){
 return b.spriteKey==='chemistry'||b.spriteKey.startsWith('chemistry-')
}
export function xiView({x,y}){
 return Math.max(0,Math.min(1,(x-3370)/90,(4078-x)/90,(y-1896)/78,(2200-y)/62))
}
