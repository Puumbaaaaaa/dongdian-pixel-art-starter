import {gardenPools,xi,ting,xiRise} from './garden-plan.js';

// 原生像素作画。建筑在启动时烘焙为四层，池岸和倒影一季只生成一次。
const R=Math.round,ink='#242536',beam='#432d2d',ivory='#f3ebd5';
function seed(x,y){let n=Math.imul(x,13007)^Math.imul(y,867511);n=Math.imul(n^(n>>>9),19408603);return (n^(n>>>16))>>>0}
function sheet(w,h){let a=document.createElement('canvas');a.width=w;a.height=h;return a}
function pen(c,snow){
 const b=(x,y,w,h,k)=>{c.fillStyle=k;c.fillRect(R(x),R(y),R(w),R(h))};
 function line(x,y,l,m,k,d=1){
  const n=Math.max(1,Math.abs(R(l-x)),Math.abs(R(m-y)));
  for(let i=0;i<=n;i++)b(x+(l-x)*i/n,y+(m-y)*i/n,d,d,k)
 }
 function oval(x,y,u,v,k){
  for(let i=-v;i<=v;i++){const j=R(u*Math.sqrt(1-i*i/((v+.25)*(v+.25))));b(x-j,y+i,2*j+1,1,k)}
 }
 function bush(x,y,n,pink=false){
  oval(x,y,n,4,'#162a3266');
  for(let i=0;i<2*n;i++){
   let h=seed(i+R(x),R(y)),u=h%(n*2)-n,j=(h>>>9)%7+2,v=y-j-1+(u*u/n/n)*3;
   oval(x+u,v,4,3,snow?'#688391':'#234839');
   oval(x+u-1,v-2,4,3,snow?'#b8d5df':['#3d713d','#518246','#628640'][h%3]);
   b(x+u-3,v-4,4,2,snow?'#f5ffff':h%4?'#92af59':'#cad575');
   if(pink&&h%3===1&&!snow){b(x+u,v-3,4,3,'#d75b71');b(x+u+1,v-4,2,2,'#ffb5aa');b(x+u+1,v-2,1,1,'#fff6b8')}
  }
 }
 // 逐列画翘起的檐口、瓦陇、滴水与脊饰。宽坡用在厅堂，攒尖顶用在小亭。
 function roof(x,y,w,h,peak=false,steep=1){
  let a=w/2,top=peak?2:Math.floor(a*.63),tile=snow?'#ebf5f8':'#82858c';
  for(let j=-a;j<=a;j++){
   const u=Math.abs(j),f=u/a,edge=R(y-((peak?14:10)*steep)*f**5),
    v=Math.max(0,(u-top)/(a-top)),rise=R(y-h+h*v*(peak?1.6-.6*v:1)-v**4*(peak?13:9)*steep);
   const depth=Math.max(1,edge-rise);
   b(x+j,rise-1,1,depth+7,ink);b(x+j,rise,1,depth,snow?'#cfdee8':u>top?'#343541':'#393c48');
   let t=Math.floor(j/(peak?.5+.5*depth/h:1));
   b(x+j,rise+1,1,Math.max(1,depth-2),snow?['#e5f3ff','#d6e8f4','#cae2ef','#eaf4ff'][Math.abs(t)%4]:
    ['#30313f','#494958','#565965','#3f4453'][Math.abs(t)%4]);
   for(let i=edge-4;i>rise+1;i-=5)b(x+j,i,1,1,snow?'#abc1d2':(j%4===0?'#242736':'#30334099'));
   b(x+j,edge,1,1,tile);b(x+j,edge+2,1,1,'#525060');
   b(x+j,edge+4,1,2,j%4===0?'#1f2130':'#373545');
   if(j%4===0){b(x+j,edge+1,2,2,'#1c2031');b(x+j,edge+1,1,1,'#99938a')}
   if(u>top-1){b(x+j,rise-2,1,3,'#252738');b(x+j,rise-2,1,1,tile)}
  }
  for(const s of [-1,1]){
   const u=x+s*(a-1),v=R(y-(peak?14:10)*steep);
   for(let i=0;i<9;i++){b(u+s*i,v-i-R(i*i*.06),2,4,ink);b(u+s*i,v-i-R(i*i*.06),2,1,tile)}
   b(u+4*s,v-8,2,3,tile);
   if(!peak){line(x+s*top,y-h,x+s*(top+6),y-h-4,ink,3);b(x+s*(top+6),y-h-5,2,2,tile)}
   else for(let i=0;i<h;i++){
    let dx=R((a*.56)*(i/h)**1.65);
    b(x+dx*s,y-h+i,3,1,ink);b(x+dx*s,y-h+i-1,1,1,tile)
   }
  }
  b(x-top,y-h-3,top*2+1,5,ink);b(x-top,y-h-3,top*2+1,1,tile);b(x-top,y-h-1,top*2,1,'#5c6170');
  if(peak){b(x-3,y-h-10,7,8,ink);b(x-1,y-h-16,3,7,ink);oval(x,y-h-9,4,3,'#3c404c');b(x-2,y-h-11,4,2,'#c4b58b')}
 }
 function tileCap(x,y,w){
  b(x,y-7,w,10,'#242936');b(x,y-8,w,2,snow?'#f7ffff':'#636675');
  b(x,y+3,w,4,'#38334455');
  for(let i=1;i<w;i+=4){b(x+i,y-5,2,6,snow?'#b7cedb':'#515763');b(x+i-1,y+1,3,2,'#181d29');b(x+i,y+1,1,1,'#b5b6b5')}
  for(let i=0;i<4;i++){b(x-i,y-7-i*2,3,3,ink);b(x+w+i-2,y-7-i*2,3,3,ink)}
 }
 function lattice(x,y,w,h,paper=false){
  b(x-2,y-2,w+4,h+4,'#9d9183');b(x-1,y-1,w+2,h+2,ink);b(x,y,w,h,paper?'#ae9676':'#425b4c');
  for(let i=0;i<w;i++)for(let j=0;j<h;j++){
   if((i-j)%8===0||(i+j)%8===0)b(x+i,y+j,1,1,paper?'#412e31':'#1f2631');
   else if((i+j)%8===1)b(x+i,y+j,1,1,paper?'#d5bc90':'#87907a')
  }
  b(x-2,y+h+1,w+4,1,'#f0dfbd')
 }
 function lamp(x,y,glow=false){
  if(!glow){b(x-1,y-9,2,10,ink);b(x-3,y,7,15,'#50212a');b(x,y+14,1,5,'#b53e28');oval(x,y+7,5,6,'#a93323')}
  oval(x,y+7,4,5,glow?'#ff8339aa':'#e05b2d');b(x-2,y+3,4,8,glow?'#ffbf6aee':'#f79746');b(x-1,y+4,1,6,'#ffeb95')
 }
 function wall(x,y,w,h,windows=true){
  b(x,y-h,w,h,'#afa99e');b(x,y-h+4,w,h-6,snow?'#e3e8eb':'#edead8');
  b(x,y-6,w,6,'#838287');b(x,y-6,w,1,'#d7d1bb');b(x,y-1,w,2,'#364243');
  for(let i=1;i<w;i+=11)b(x+i,y-5,1,4,'#626371');
  if(windows)for(let i=14;i<w-25;i+=42)lattice(x+i,y-27,18,15);
  tileCap(x,y-h,w)
 }
 function post(x,y,h){
  b(x-3,y-h,7,h,ink);b(x-2,y-h,4,h-2,'#523333');b(x-2,y-h,1,h-4,'#996042');
  b(x-5,y-4,11,5,'#494756');b(x-4,y-4,8,3,'#acaaa0');
  b(x-6,y-h+3,13,4,beam);b(x-5,y-h+4,11,1,'#bc8862')
 }
 function rail(x,y,w){
  b(x,y-11,w,11,'#302832');
  for(let i=2;i<w-4;i+=7){b(x+i,y-9,5,6,'#887360');b(x+i,y-8,4,4,'#282532');b(x+i+1,y-7,2,2,'#bba18b')}
  b(x-1,y-13,w+2,3,'#603f37');b(x-1,y-13,w+2,1,snow?'#f1fcff':'#ad7b57')
 }
 function terrace(x,y,w){
  b(x-w/2-2,y-6,w+4,8,'#46414a');b(x-w/2,y-5,w,6,'#8e8983');
  for(let i=0;i<w;i+=13)b(x-w/2+i,y-6,1,7,'#676570');
  b(x-w/2-3,y-8,w+6,3,snow?'#faffff':'#e5d7bb')
 }
 function pav(x,y,w,h){
  terrace(x,y,w);let m=w/2-6;
  b(x-m,y-h,w-12,h-9,'#302931');b(x-m+4,y-h+6,w-20,h-20,'#58654c');
  for(let i=-m+5;i<m-4;i+=9)b(x+i,y-h+5,1,h-19,'#252932');
  b(x-m,y-h,w-12,9,beam);rail(x-m,y-8,m-11);rail(x+12,y-8,m-12);
  for(let dx of [-m,-11,11,m])post(x+dx,y-6,h-6);
  lamp(x,y-h+9);
  roof(x,y-h,w+24,R(w*.47),true);
 }
 function stone(x,y,w,h,v){
  // 皱、漏、透。岩面凿出偏心孔洞，石峰间留下负空间。
  const shade=snow?['#475362','#6c8290','#a4b8be','#ccdee6','#f6ffff']:['#514a4e','#7d736b','#aaa18e','#cfc4aa','#f2e6cb'];
  for(let i=0;i<h;i++){
   const k=i/h,off=R(Math.sin(k*8+v)*w*.115),width=R(w*(.48-.095*Math.sin(k*13+v))*Math.min(1,.22+(1-k)*5));
   const l=x-width+off+seed(v,i>>2)%3,a=x+width+off-seed(i>>2,v)%3;
   b(l,y-i,a-l+1,1,shade[0]);
   for(let j=l+1;j<a-1;j++){
    const d=(j-l)/(a-l),r=seed(j>>1,(y-i)>>1);
    let z=d<.18?3:d<.57?2:1;
    if(Math.sin(j*.51+Math.sin(i*.2)+v)>.63)z--;
    if(r%7===1)z++;if(i<3)z--;if(k>.82)z++;if(k>.94)z=4;
    b(j,y-i,1,1,shade[Math.min(4,Math.max(0,z))])
   }
  }
  if(h>23){
   for(let i=0;i<2;i++){
    let u=x+(i?1:-1)*R(w/6),j=y-R(h*(.3+.34*i)),m=R(w/8);
    oval(u,j+1,m+1,4,shade[3]);oval(u,j,m+1,4,shade[1]);oval(u+1,j,m,3,'#343637');b(u+1,j-4,2,3,shade[0])
   }
  }
 }
 function rocks(x,y,w,h,v){
  oval(x,y,w/2,6,'#11293266');bush(x-w*.27,y-4,10);
  const ridges=[[.29,.5,1,.49,.27],[.48,.82,.49,.63,.32],[.29,.48,.58,1,.38],[.4,.86,.61,.43,.31],[.44,1,.49,.65,.35]];
  for(let i=0;i<5;i++){
   const u=x+w*(i-2)*.155;
   stone(R(u),y-5+i%2*3,R(w*(i===2?.29:.22)),R(h*ridges[v%5][i]),v+i)
  }
  bush(x+w*.31,y,9,true);bush(x-w*.31,y,6);
  for(let i=0;i<6;i++)stone(x-11+i*5,y+1,7,3+seed(v,i)%7,v+1)
 }
 return {b,line,oval,bush,roof,tileCap,lattice,lamp,wall,post,rail,terrace,pav,stone,rocks}
}
const baked=new Map();
export function gardenArt(p){
 if(baked.has(p.id))return baked.get(p.id);
 const {w,h,art}=p;
 const pack={};
 for(let key of ['body','winter','glow','shadow']){
  let canvas=pack[key]=sheet(w,h),c=canvas.getContext('2d');
  c.translate(w/2,h-8);c.imageSmoothingEnabled=false;
  let snow=key==='winter';
  const {b,line,oval,bush,roof,tileCap,lattice,lamp,wall,post,rail,terrace,pav,stone,rocks}=pen(c,snow);
  const lanterns={hall:[[-59,-40],[51,-40]],gallery:[[-80,-23],[0,-31],[80,-23]],waterside:[[0,-29]],pavilion:[[0,-36]],high:[[0,-45]],half:[[0,-22]]};
  if(key==='shadow'){
   if(art!=='rail'&&art!=='lions')oval(2,-1,w/2-6,6,'#1c283855');
   continue
  }
  if(key==='glow'){
   for(const [u,v] of lanterns[art]||[])lamp(u,v,true);
   if(art==='hall')for(let u=-60;u<=60;u+=20)if(u)for(let j=0;j<4;j++)b(u-6+4*j,-33,2,14,'#ffbd644d');
   continue
  }
  switch(art){
   case 'hall':{
    terrace(0,0,158);b(-77,-49,154,41,'#211e28');
    for(let u=-60;u<=60;u+=20)if(u){
     lattice(u-7,-36,14,19,true);b(u-8,-16,17,6,beam)
    }
    for(let u of [-73,-49,-24,-12,12,24,49,73])post(u,-6,45);
    rail(-74,-8,51);rail(23,-8,51);
    for(let i=0;i<4;i++){b(-19-i,-6+i*3,38+i*2,3,'#878076');b(-19-i,-6+i*3,38+i*2,1,'#f3e5cb')}
    for(let j of [-1,1]){b(71*j-5,-11,11,10,'#834531');bush(71*j,-11,7,true)}
    roof(0,-49,178,39,false,1.45);break
   }
   case 'gardenwall':
    wall(-118,0,236,29,false);
    for(const u of [-102,-69,47,82])lattice(u,-22,16,12);
    b(-37,-45,74,44,'#d6d3bd');b(-26,-34,52,34,'#353036');
    lattice(-18,-30,36,23,true);roof(0,-33,88,19);
    for(let i of [-99,-77,-41,51,90,108])bush(i,1,11,i%2);break;
   case 'gallery':
    terrace(0,0,240);
    for(let j=-2;j<=2;j++){
     let x=j*48,z=-34+Math.abs(j)*5;
     b(x-24,z,48,-z-8,'#393438');b(x-22,z+5,44,-z-15,'#799370');
     for(let i=-20;i<=20;i+=6)b(x+i,z+7,2,-z-16,'#494344');
     b(x-24,z-2,48,7,beam);rail(x-24,-7,48);post(x-23,-6,-z-4)
    }
    post(118,-6,22);
    for(let x=-120;x<120;x++){
     let roofline=-37+R(16*(1-Math.cos(x*.026))*.5);
     b(x,roofline-17,1,21,ink);b(x,roofline-16,1,15,snow?'#d6e5ee':['#3d414e','#666a71','#41434e'][Math.abs(x)%3]);
     for(let j=4;j<17;j+=4)b(x,roofline-j,1,1,snow?'#bdd1de':'#272c3a88');
     b(x,roofline-18,1,2,snow?'white':'#797d82');b(x,roofline,1,1,'#a1a1a0');b(x,roofline+2,1,2,x%3?'#474654':ink)
    }
    break;
   case 'waterside':
    terrace(0,0,106);wall(-49,-8,98,34,false);
    for(let i of [-32,32])lattice(i-10,-34,20,17);
    b(-12,-38,24,30,'#302433');post(-12,-8,32);post(12,-8,32);
    roof(0,-41,108,27);bush(-48,0,10);break;
   case 'pavilion':rocks(-23,-2,58,31,2);pav(4,0,68,45);break;
   case 'high':
    pav(0,-21,48,33);rocks(0,0,78,29,7);break;
   case 'half':
    terrace(0,0,68);wall(-29,-7,58,30,false);b(-20,-28,40,21,beam);lattice(-15,-26,30,15,true);
    post(-25,-6,29);post(25,-6,29);rail(-27,-6,54);roof(0,-34,78,19);bush(30,0,10,true);break;
   case 'moon':{
    wall(-130,0,260,41,false);
    for(let i of [-112,-74,55,93])lattice(i,-30,20,16);
    wall(-54,0,108,48,false);wall(-39,0,78,56,false);wall(-24,0,48,65,false);
    // 透空圆门，门后行人和道路由原有深度排序绘制。
    oval(0,-20,21,21,'#bab3a9');oval(0,-21,20,20,'#4b4144');
    for(let i=-18;i<=18;i++){
     let dx=R(Math.sqrt(335-i*i));
     c.clearRect(-dx,i-20,dx*2+1,1)
    }
    c.clearRect(-10,-5,21,8);b(-12,-1,25,2,'#958a75');
    b(-13,-60,27,16,'#433940');b(-12,-59,25,14,ivory);
    // 老照片中匾额为右起「亭園」，以 11 像素点阵绘制。
    const rows=[[1023,513,557,639,557,597,639,621,597,513,1023],[32,1022,0,504,264,504,0,1023,513,252,32,96]];
    rows.forEach((glyph,g)=>glyph.forEach((bits,y)=>{for(let i=0;i<10;i++)if(bits&(1<<i))b(-11+g*12+9-i,-58+y,1,1,'#953c3e')}));
    for(let i of [-114,-93,-49,-32,33,51,84,105,121])bush(i,1,10,i%2);
    break
   }
   case 'rocks': rocks(0,0,w-12,h-19,p.variant);break;
   case 'lions':
    for(let s of [-1,1]){
     c.save();c.translate(s*73,0);c.scale(-s,1);
     b(-9,-8,18,9,'#575559');b(-8,-7,16,6,'#aba18d');b(-10,-11,20,4,'#70685f');b(-9,-11,19,2,ivory);
     oval(-2,-17,7,7,'#555051');oval(-2,-18,6,6,'#aca08b');oval(-4,-15,4,3,'#ded3bb');
     b(1,-19,5,8,'#867c71');b(2,-18,2,6,'#ece1ca');
     for(const [u,v] of [[-4,-28],[1,-30],[6,-28],[-5,-24],[6,-24],[-4,-20]]){
      oval(u,v,3,3,'#49444b');oval(u,v-1,2,2,'#b9b09e');b(u-1,v-2,2,1,ivory)
     }
     oval(2,-25,6,5,'#cdc3ac');b(1,-26,2,2,ink);b(5,-26,2,2,ink);b(3,-24,3,2,'#78685b');
     b(1,-22,6,1,ink);oval(7,-14,3,3,'#7a746c');b(6,-16,3,2,ivory);c.restore()
    }break;
   case 'rail': bridge(c,snow,true);break;
  }
  if(['hall','gallery','waterside','half'].includes(art))for(const [x,y] of lanterns[art])lamp(x,y)
 }
 baked.set(p.id,pack);return pack
}
function bridge(c,snow,front){
 const {b}=pen(c,snow);
 for(let i=-72;i<=72;i++){
  const u=Math.abs(i),z=-xiRise(3724+i,2100),y=z+(front?-4:-11);
  if(!front){
   const arc=u<40?R(41*Math.sqrt(1-(u/40)**2)):0;
   b(i,z-10,1,21,snow?'#e5f3ff':i%9?'#c6b8a3':'#887f74');
   for(let j=0;j<3;j++)b(i,z-10+j*8,1,1,'#fff9da99');
   for(let k=z+10;k<=31-arc;k++){
    const seam=(i+72+(Math.floor(k/5)%2)*7)%14===0||k%5===0;
    b(i,k,1,1,seam?'#8a8581':'#b5aca1')
   }
   if(u<40){b(i,31-arc,1,4,'#4b4951');b(i,28-arc,1,3,ivory)}
  }
  b(i,y-3,1,4,'#695e59');b(i,y-4,1,2,'#ebdfc7');
  if(i%12===0){b(i-2,y-15,5,13,'#847d76');b(i-1,y-15,3,12,'#eee5d0');b(i-2,y-16,5,2,'#fff4e1')}
  b(i,y-12,1,2,'#857873');b(i,y-14,1,2,snow?'#ffffff':'#e7dfcb')
 }
}
// 静态倒影随岸线裁切，细波在单独的动态层里移动。
const floors=new Map();
function buildFloor(p,snow,parts){
 const west=p===xi,x0=west?3432:4948,y0=west?1974:1921,W=west?589:350,H=west?169:176;
 const canvas=sheet(W,H),c=canvas.getContext('2d');c.translate(-x0,-y0);
 const {b,oval,bush,stone}=pen(c,snow);
 const path=(x,y,width)=>{
  oval(x,y,width,6,snow?'#e0edf3':'#aeaa91');
  b(x-width+3,y-2,width*2-6,3,snow?'#f7faff':'#dfd4b9');
  b(x-3,y+2,7,1,'#84786988')
 };
 // 植物带和石径
 for(let j=0;j<H;j++){
  let s=Math.floor(17*(1-j/H)**8+15*(j/H)**8+2*Math.sin(j*.19));
  b(x0+6+s,y0+j,W-12-2*s,1,snow?'#d0e1e7':j<26?'#60854d':'#799557')
 }
 for(let i=0;i<W*4;i++){
  const a=seed(x0+i,y0);b(x0+15+a%(W-30),y0+2+(a>>>11)%(H-4),2+(a&1),1,snow?'#fbffff':'#425f3d55')
 }
 if(west){
  for(let j=3450;j<4006;j+=12){
   path(j,R(2101+8*Math.sin((j-3724)*.03)),9);path(j,1984,9)
  }
  for(let x of [3461,3989])for(let y=1990;y<2106;y+=8)path(x+R(5*Math.cos(y*.1)),y,9);
  for(let x of [3495,3520,3556,3595,3616,3644,3820,3840,3866,3937,3959])bush(x,2117+(x%8),14,true);
  for(let x=3460;x<=3998;x+=18)bush(x,2140,12,x%4);
 }else{
  // 月门两侧沿路收边，中间留出对着石阶的入口。
  for(const x of [4983,5001,5016,5032,5048,5132,5147,5164,5180,5196])bush(x,1936+seed(x,8)%4,8,seed(x,2)%4===0);
  for(let y=1924;y<=2096;y+=8)path(5088,y,10);
  for(let i=0;i<80;i++){
   const a=Math.PI*2*i/80;path(R(5089+115*Math.cos(a)),R(2049+44*Math.sin(a)),9)
  }
  for(const x of [4977,4996,5029,5053,5129,5152,5181,5209,5233,5252,5267])bush(x,2085+R(6*Math.cos(x)),12,true);
  for(const x of [4972,4995,5027,5049,5127,5153,5174,5191,5227,5250,5269])bush(x,2005+R(4*Math.cos(x)),13);
 }
 const mirror=sheet(W,H),g=mirror.getContext('2d');g.imageSmoothingEnabled=false;
 for(const m of parts){
  if(!m.art||m.cx<x0||m.cx>x0+W||m.cy<y0||m.cy>y0+H||m.art==='rail')continue;
  const pic=gardenArt(m)[snow?'winter':'body'];
  g.save();g.translate(m.x-x0,m.cy-y0-2);g.scale(1,-.65);g.drawImage(pic,0,m.y-m.cy);g.restore()
 }
 const bank=snow?['#f2ffff','#829aaa','#aec7da','#93b6cc','#85a8c1','#7499b2']:['#c3b598','#445659','#70a79a','#468d83','#377978','#295f66'];
 for(let x=p.x;x<=p.end;x++){
  const a=p.top[x-p.x],d=p.base[x-p.x];
  for(let j=a-4;j<=d+4;j++){
   const dist=Math.min(j-a,d-j,x-p.x,p.end-x),v=seed(x>>1,j);
   b(x,j,1,1,bank[dist< -1?0:dist<1?1:dist<4?2:dist<9?3:dist<17?4:5]);
   if(dist>7&&v%49===1)b(x,j,1,1,'#beeada55')
  }
  if(!snow){
   c.globalAlpha=.36;
   for(let j=a+1;j<d;j+=2){
    const t=R(2*Math.sin(j*.6)+Math.sin(j*.13+x*.04));
    c.drawImage(mirror,x-x0+t,j-y0,1,2,x,j,1,2)
   }
   c.globalAlpha=1
  }
  if(x%8===2&&(!west||Math.abs(x-3724)>70)){
   stone(x,a,12,5+seed(x,1)%6,x);stone(x,d+3,12,5+seed(x,2)%6,x+1)
  }
 }
 for(let i=0;i<(west?14:4);i++){
  let x=p.x+13+seed(i,422)%(p.end-p.x-26);
  for(let j=0;j<7;j++){
   const u=x+R(12*Math.cos(j*5)),y=(j%2?p.top[u-p.x]+12:p.base[u-p.x]-10)+seed(j+i,x)%6;
   if(snow||y<=p.top[u-p.x]+5||y>=p.base[u-p.x]-4||west&&Math.abs(u-3724)<66)continue;
   oval(u,y+1,5,3,'#1c5553');oval(u,y-1,4,2,j%2?'#6ca453':'#759742');b(u-2,y-2,3,1,'#b2cd69');
   if(j===2){oval(u,y-4,3,2,'#f497a0');b(u-1,y-7,2,4,'#ffe4d8');b(u-1,y-4,2,1,'#ffd07a')}
  }
 }
 if(west){
  oval(3724,2112,47,13,'#142f4366');c.save();c.translate(3724,2100);bridge(c,snow,false);c.restore()
 }
 return {x:x0,y:y0,canvas}
}
export function gardenFloor(c,snow,parts,visible){
 for(const p of gardenPools){
  const k=p.id+snow;
  if(!visible(p.x-60,p.top[0]-110,p.end-p.x+190,240))continue;
  if(!floors.has(k))floors.set(k,buildFloor(p,snow,parts));
  const {canvas,x,y}=floors.get(k);c.drawImage(canvas,x,y)
 }
}
export function gardenGlints(c,ox,oy,t,snow){
 if(snow)return;
 for(let p of gardenPools){
  if(p.end<ox||p.x>ox+c.canvas.width||p.top[0]<oy-110||p.top[0]>oy+c.canvas.height+110)continue;
  c.save();c.translate(-ox,-oy);
  for(let i=0;i<p.top.length;i+=3){
   let x=p.x+i,y=p.top[i]+6+seed(i,7)%Math.max(1,p.base[i]-p.top[i]-13);
   if(y>=p.base[i]-4||p===xi&&Math.abs(x-3724)<78&&y>2052)continue;
   const light=Math.sin(i*56+t*1.7);if(light<.15)continue;
   c.fillStyle=light>.88?'#effed399':'#b2e9dd4d';
   c.fillRect(x+R(Math.sin(i+t)*2),y,2+R(5*light),1)
  }
  c.restore()
 }
}

// 芯园池岸用与水面相同的隐式轮廓。南岸正中留一小段平整石阶。
export function xinShore(c,snow,sdf){
 const {stone,bush,oval,b,line}=pen(c,snow);
 for(let n=0;n<120;n++){
  const a=n*Math.PI/60,dx=Math.cos(a)*2,dy=Math.sin(a),m=310;
  if(dy>0&&Math.abs(dx)<.36)continue;
  let lo=15,hi=99;
  for(let k=0;k<8;k++){
   const t=(lo+hi)/2;
   if(sdf(1352+t*dx,m+t*dy)<3)lo=t;else hi=t
  }
  const u=R(1352+lo*dx),v=R(m+lo*dy),h=seed(n,43);
  if(v<241||v>391||Math.abs(sdf(u,v)-3)>4)continue;
  if(n%19>13&&n%4!==0)continue;
  const z=h%8;
  if(n%15===0)bush(u+dx*4,v+dy*5,8,h%3===1);
  oval(u,v+2,6,2,'#13273e70');
  stone(u,v+2,8+z,4+(h>>>9)%8+(n%22===4?5:0),h%12);
  if(z===2&&!snow){
   for(let k=-4;k<5;k++)line(u,v+1,u+k,v-6-seed(k,n)%10,k%2?'#587342':'#9bb045');
   b(u,v-10,2,6,'#d1ab5c')
  }
 }
 // 湖岸石阶只到水边，横路保持与两侧一致的石砖铺装。
 for(const y of [397,432])for(let x=1168;x<1568;x+=16){
  if(y===397&&x>=1328&&x<1376||y===432&&x>=1312&&x<1344)continue;
  b(x,y,16,3,snow?'#8e9ead':'#5e635a');b(x,y,15,2,snow?'#ecf5fe':'#b8ae96');
  b(x,y,15,1,snow?'#ffffff':'#d3c9b1')
 }
 const paving=snow?['#b1bdc8','#dfeaf0','#ffffff']:['#746f6b','#b4aa91','#deceb4'];
 for(let i=0;i<3;i++){
  const w=19+i*4,y=387+i*4;
  b(1352-w,y,2*w,5,paving[0]);b(1352-w,y,2*w,3,paving[1]);b(1352-w,y,2*w,1,paving[2]);
  for(let x=1352-w+10;x<1352+w-2;x+=12)b(x,y,1,3,paving[0])
 }
}
