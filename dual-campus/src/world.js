import {plaza,axis,lamps,booths,inLink,avenueTrees,onBed,paving} from './link-plan.js';
import {gardenParts,gardenWater,inXinGarden,inTingGarden} from './garden-plan.js';
export {inXinGarden,inTingGarden};
import {profiles} from './survey.js';
import {rect} from './projection.js';
import * as core from './core.js';
import {BUILDING_INSTANCES as original} from './plan.js';
import {NAMES} from './catalog.js';
export const WORLD_W=10752,WORLD_H=4096,DX=3456,DY=1024;
export const regions={living:[0,224,2426,2152,'生活区'],west:[2426,624,4222,3080,'老校区'],east:[6648,0,4104,3704,'新校区']};
export const regionAt=x=>x<2426?'living':x<6648?'west':'east';
const shift=p=>({...p,x:p.x+DX,y:p.y+DY});
export const BUILDING_INSTANCES=original.map(b=>({...shift(b),colliders:b.colliders.map(shift),porchLights:b.porchLights.map(shift),sortY:b.sortY+DY}));
BUILDING_INSTANCES.push(...gardenParts);
export const PROP_PLACEMENTS=core.PROP_PLACEMENTS.map(shift),TREE_PLACEMENTS=[],LANDMARKS={},surfaces=[],fields=[],ponds=[],ornaments=[],barriers=[],crossings=[];
export function hash(a,b){let h=Math.imul(a,1597334677)^Math.imul(b,3812015801);h=Math.imul(h^h>>>15,2246822519);return (h^h>>>13)>>>0}
function point(id,label,x,y,camOffsetY=-65,major=true){LANDMARKS[id]={id,label,spawn:{x,y},camOffsetY,major,region:regionAt(x)}}
for(const p of Object.values(core.LANDMARKS))point(p.id,p.label,p.spawn.x+DX,p.spawn.y+DY,p.camOffsetY);
point('court','石头楼三合院',4528,2196,-92);
point('wing-w','西配楼',4280,2290,-120,false);point('wing-e','东配楼',4776,2290,-120,false);
function ground(x,y,w,h,t=1){surfaces.push({x,y,w,h,t})}
function road(x,y,w,h){ground(x-16,y-16,w+32,h+32,3);ground(x,y,w,h,4)}
function lamp(x,y){PROP_PLACEMENTS.push({kind:'streetlamp',x,y,light:true,col:[-4,-4,8,6]})}
function prop(kind,x,y){PROP_PLACEMENTS.push({kind,x,y,col:kind==='bikerack'?[-22,-6,44,10]:[-15,-5,30,8]})}
function tree(x,y,kind){TREE_PLACEMENTS.push({x,y,kind})}
function field(type,x,y,w,h,cols=1,rows=1){fields.push({type,x,y,w,h,cols,rows})}
function garden(type,x,y,w,h){ornaments.push({type,x,y,w,h})}
function flowers(x,y,w,h=22){
 garden('flowers',x,y,w,h);
 barriers.push({x,y,w,h,stone:true})
}
function pool(x,y,rx,ry){ponds.push({x,y,rx,ry})}
function block(id,x,y,w,h,style,floors=4,label='',opts={}){
 const owner=opts.owner||id,name=label||NAMES[owner]||'';
 const b={id:'neepu-'+id,spriteKey:id,owner,name,x,y,w,h,style,floors,...opts};
 const foot=y+h-8,dep=opts.depth||Math.max(50,h-floors*19-28);
 b.sortY=opts.bridge?foot+45:foot-5;
 b.colliders=opts.bridge?[]:[{x:x+8,y:foot-dep,w:w-16,h:dep-5}];
 b.porchLights=opts.noDoor?[]:[{x:x+w/2,y:foot-18,r:72}];
 BUILDING_INSTANCES.push(b);
 return b
}
// 轮廓表里的深度指地面投影，屋顶随楼层向屏幕上方抬升。
// 同一栋楼分成几个矩形体，内院、楼间缝和架空连廊保留为可走地面。
function body(id,box,style,n,label,options={}){
 const [x,y,w,d]=box,owner=options.owner||id;
 const floors=n||profiles[owner]?.n||3;
 const height=floors*(style==='library'?32:style==='teach3'?31:style==='gym'?34:20)+28;
 return block(id,x-8,y-height,w+16,d+height+13,style,floors,label,{depth:d+5,owner,...options})
}
function destination(b,major=false,dx=0,dy=32,label=b.name.split(' / ')[0],key=b.owner){
 const bottom=b.y+b.h-13,mid=b.x+b.w/2;
 ground(b.x-4,bottom-4,b.w+8,dy+44);
 point(key,label,Math.round(mid+dx),bottom+dy,-Math.min(155,Math.round((b.h-18)*.39)),major);
 if(b.w>=195)for(const x of [b.x+25,b.x+b.w-25])lamp(x,bottom+26);
 if(b.w>=295){prop('bench',b.x+62,bottom+42);prop('planter',b.x+b.w-66,bottom+42)}
}
function part(owner,key,box,style,n,options={}){
 return body(owner+'-'+key,box,style,n,'',{owner,noDoor:true,...options})
}
// 生活区是阶梯形边界，四列楼排随原图逐级退让。16 公寓开口朝东。
for(const n of [13,9,8,7,4,3,5,6,10,1,14,15]){
 const id='dorm'+n;
 destination(body(id,rect(id),'dorm',3,n+' 公寓',{tone:[0,3,0,1,3,0,2,0,1,3,3,1,2,3,3,0][n]}),[13,1].includes(n))
}
part('dorm16','top',[224,1024,306,94],'dorm',3,{tone:3});
part('dorm16','side',[213,1118,105,223],'dorm',3,{tone:3});
destination(body('dorm16',[203,1341,310,98],'dorm',3,'16 公寓',{tone:3}),true);
part('canteen4','back',[1120,770,164,76],'meal',2);
destination(body('canteen4',[1120,846,244,246],'meal',3,'第四食堂'),true);
part('canteen2','back',[1460,1576,100,59],'meal',2);
destination(body('canteen2',[1460,1635,290,202],'meal',3,'第二食堂'),true);
for(const [id,x,w] of [['kuaikeda',1290,302],['shop',1608,218],['living-south',1844,267]])
 destination(body(id,[x,2032,w,117],'shop',id==='shop'?1:2,id==='living-south'?'生活区南楼':NAMES[id],{noDoor:id==='living-south'}),id==='kuaikeda',0,24);
road(501,392,36,585);road(1038,402,42,864);road(1296,1152,52,837);
road(380,1472,1010,46);road(1388,1248,42,668);road(1388,1898,436,44);
for(const y of [558,788,1000,1250,1686,1918])ground(474,y,y>1400?835:606,31,3);
ground(1104,1140,266,102,3);garden('parking',1120,1152,167,85);
road(376,2208,2088,58);road(2392,1552,72,714);road(2392,1552,1070,64);
point('living-entry','生活区东口',2160,2236,-40);
for(let y=572;y<1260;y+=121){tree(552,y,13);lamp(1096,y)}
// 老校区沿二教、三座石头楼、一教轴线。电动大楼双院，东院为采光带。
// 石头楼后翼止于东西干道。二教两院之间保留中脊，前部是低门厅。
part('stone-main','rear',[4466,1734,124,94],'granite',2);
for(const [side,outer,link,width,second] of [['west',4104,4188,116,4168],['east',4844,4752,92,4730]]){
 part('teach1',side+'-gallery',[link,2612,width,68],'gallery',2,{bridge:true});
 part('teach1',side,[outer,2558,84,286],'extension',3,{source:'teach1_main'});
 part('teach2',side,[second,962,158,340],'extension',5,{source:'teach2_main'});
 ground(link,2520,width,282,1)
}
part('teach2','back',[4326,962,404,102],'tower2',11);
part('teach2','spine',[4452,1064,130,116],'glass',1);
part('teach2','porch',[4416,1308,224,52],'porch',1,{bridge:true});
part('chemistry','north',[3630,2144,108,68],'lab',6);
part('chemistry','west',[3520,2238,74,54],'lab',6);
part('chemistry','east',[3958,2238,78,54],'lab',6);
part('computer','return',[5204,2138,86,218],'extension',3,{source:'computer_bldg'});
part('computer','end',[5160,2290,44,66],'extension',3,{source:'computer_bldg'});
part('computer','east',[5526,2286,38,70],'extension',3,{source:'computer_bldg'});
part('library-west','back',[5462,1658,306,118],'extension',4,{source:'west_library'});
part('electric','rear',[2788,910,893,118],'power',6);
part('electric','west',[2806,1028,134,341],'power',6);
part('electric','mid',[3213,1028,106,341],'power',6);
part('electric','east',[3560,1028,116,130],'power',6);
part('electric','cross',[3319,1158,357,105],'power',6);
destination(body('electric',[2796,1369,616,125],'power',6,'电动大楼'),true);
body('electric-glass',[3319,1028,241,130],'glass',1,'',{owner:'electric',noDoor:true});
destination(body('hv-center',[3754,924,280,106],'lab',3,'油页岩研究中心'));
destination(body('training',[3754,1122,280,153],'industrial',3,'工程训练中心'));
part('gym-west','back',[2785,1690,432,110],'tech',5);
part('gym-west','annex',[2940,1880,82,126],'tech',3);
destination(body('gym-west',[2785,1800,134,203],'tech',8,'科技楼'),true);
part('practice','w',[2752,2150,135,144],'storage',3);
part('practice','e',[3150,2150,127,144],'storage',3);
destination(body('practice',[2752,2294,525,126],'storage',3,'储能大楼'));
road(2656,896,60,2456);road(2672,2032,660,52);road(2672,2452,804,60);
road(3330,1552,60,995);road(3392,1552,660,64);
ground(3404,1376,264,161,3);garden('parking',3452,1400,174,96);
// 校园平面图有标注，旧游戏的 52 条建筑记录没有单列这两处。
destination(body('mechanical',[3692,1378,320,126],'lab',4,'机械楼'));
part('transmission','north',[5888,1390,312,82],'industrial',3);
part('transmission','side',[5888,1472,128,450],'industrial',3);
destination(body('transmission',[5888,1922,320,90],'industrial',3,'输变电运行试验中心'));
point('xiyuan','犀园',3724,2100,-48);
// 回廊后的乔木隔开球场，南侧两端留出走上拱桥的路。
for(const [x,v,k] of [[3476,1992,6],[3526,1991,3],[3560,1991,13],[3621,1991,10],[3659,1993,3],[3692,1992,6],[3751,1991,4],[3812,1992,3],[3851,1992,10],[3934,1991,6],[3969,1993,3]])tree(x,v,k);
for(const x of [3464,3989])tree(x,2024,1);
tree(3942,2123,6);tree(3870,2125,1);
for(const p of PROP_PLACEMENTS)if(p.x>=3470&&p.x<=3980&&p.y>=1990&&p.y<2010)p.y=1982;
field('track',2712,2752,1256,572);
field('basket',2712,2528,582,202,5,1);field('tennis',3312,2528,648,202,5,1);
garden('grandstand',2920,3314,836,48);
point('west-track','西区田径场',3358,3020,-24);point('west-gate','西区西门',2648,1584,-28);
road(4048,3072,56,205);ground(4480,2928,96,436,3);road(4052,3204,2210,68);
point('west-south','西区南门',4528,3444,-85);
ground(4176,3200,704,272,3);ground(4240,3264,576,205,1);
ground(4452,3060,152,326,4);
const mainGate=block('west-portal',4228,3220,600,196,'gate',1,'西区南门',{noDoor:true});
mainGate.colliders=[];mainGate.sortY=3398;
for(const side of [-1,1]){
 for(const [offset,w,d] of [[248,98,64],[182,32,50],[112,36,53],[76,10,36],[59,10,36]]){
   const x=4528+side*offset;
   mainGate.colliders.push({x:x-w/2,y:3398-d,w,h:d});
   mainGate.porchLights.push({x,y:3388,r:offset===248?79:46})
 }
 lamp(4528+side*312,3418);
 for(const q of [219,264,318])tree(4528+side*q,3324,6);
 for(const y of [2996,3080,3164]){
   tree(4528+side*146,y,6);lamp(4528+side*86,y);
   flowers(4528+side*108-11,y-53,22,66)
 }
 for(const q of [216,275,323])tree(4528+side*q,3452,13)
}
for(const dx of [-69,0,69])mainGate.porchLights.push({x:4528+dx,y:3309,r:85});
// 研一、研二平行，研三东端向南折。学术中心和两幢附楼在原图属于一个编号。
for(const n of [2,1]){
 const id='research'+n;
 destination(body(id,rect(id),'research',6,'研'+['','一','二'][n]+'公寓'),n===1)
}
destination(body('research3',[5835,970,442,103],'research',6,'研三公寓'));
part('research3','leg',[6182,1073,95,196],'research',6);
destination(body('west-office',[5730,2190,234,133],'hotel',3,'专家招待所'));
destination(body('west-east-center',[6036,2408,145,244],'slots',5,'东阶教学楼'),true);
destination(body('south-office',[5562,2561,234,242],'round',2,'学术中心'),true);
for(const [i,name] of [[1,'校医院'],[2,'校医院南楼']]){
 const id='clinic'+i;
 destination(body(id,rect('south-office',i),'clinic',2,name,{owner:'south-office'}),i===1,0,26,name,id)
}
road(6272,856,56,2490);road(5808,1308,55,855);road(5808,2112,464,72);
road(5990,2220,34,574);road(5530,2838,672,34);
ground(5776,892,42,856,3);ground(5336,1326,608,55,3);
// 亭园的入口、花木及绕池小径随月洞门一起迁至横路以南。
for(const [x,y,k] of [[4967,2016,6],[5291,2036,1],[5177,2091,7],[4976,2085,9]])tree(x,y,k);
lamp(5043,2009);point('ting','亭园',5088,2096,-86);
// 两条既有校内道路之间，白色步道在花园前分流。
point('west-east','西区东门',6300,2148,-28);
point('link','校区连接路',plaza.x,plaza.y+76,-76);
for(const p of lamps)lamp(p.x,p.y);
BUILDING_INSTANCES.push(...booths);
for(const b of booths)point(b.id,b.name,b.cx,b.cy+84,-68,false);
for(const {x,y,kind} of avenueTrees(hash))tree(x,y,kind);
// 东校区北侧。11号楼为两座相向的C，12号楼南侧有连体过厅。
destination(body('hotel',rect('hotel'),'hotel',3,'东电宾馆'));
destination(body('sciencepark',[8320,342,446,128],'science',3,'国家大学科技园'),true);
part('sciencepark','leg',[8654,470,112,146],'science',3);
destination(body('sports-training',rect('sports-training'),'sports',2,'体育教学训练中心'),true);
destination(body('student-service',rect('student-service'),'tower',9,'学生生活指导中心'));
part('canteen3','back',[8354,967,320,53],'activity',2);
part('canteen3','base',[8354,1020,380,235],'activity',2);
destination(body('canteen3',[8430,1255,264,75],'activity',2,'第三食堂'),true);
destination(body('dragonboat',rect('dragonboat'),'boat',1,'龙舟训练馆'));
function dormCourt(n){
 const id='dorm'+n,[x,y,w,h]=rect(id);
 ground(x-38,y-42,w+76,h+118,3);ground(x+84,y+82,w-168,h-164,0);
 const split=n===11?280:215,second=n===11?382:320,slot=n===11?222:354;
 ground(x+split,y,second-split,244,1);ground(x+slot,y+205,100,h-125,1);
 for(const [k,xx,yy,width,depth] of [
   ['nw',0,0,split,82],['ne',second,0,w-second,82],
   ['west',0,82,85,h-164],['east',w-85,82,85,h-164]
 ])part(id,k,[x+xx,y+yy,width,depth],'ochre',6);
 body(id,[x,y+h-82,slot,82],'ochre',6,n+' 公寓');
 part(id,'front',[x+slot+100,y+h-82,w-slot-100,82],'ochre',6);
 if(n===12)part(id,'hall',[x+slot,y+h-62,100,42],'ochre',4,{bridge:true});
 for(const off of [138,209,493,581])tree(x+off,y+202,off%2?3:9);
 for(const off of [55,w-62])lamp(x+off,y+h+32);
 point(id,n+' 公寓',x+slot+50,y+h+40,-132)
}
dormCourt(11);dormCourt(12);
road(8822,236,82,1288);road(8912,822,1184,60);road(10104,362,72,2820);
road(7280,434,1032,52);road(8222,450,62,1006);road(7280,1432,2864,80);
point('north','东区北门',8860,260,-12);
field('tennis',7632,518,540,226,5,1);field('tennis',7632,756,212,440,2,2);field('basket',7856,756,316,440,3,2);
point('east-court','东区北球场',7956,946,-25);
field('track',7360,1492,644,930);field('ice',8052,1510,292,162);
field('basket',8052,1700,292,586,3,3);field('volley',8052,2294,292,118,3,1);
point('east-track','东区田径场',7682,2020,-70);point('ice','冰场',8196,1638,-42,false);
// 围网和碰撞共用分段。东区从东侧进出，西区南边靠外墙，东区球场单独围合，南北开门。
for(const [x,y,w,h] of [
 [7352,1480,660,4],[7352,1480,4,952],[7352,2428,660,4],[8012,1480,4,417],[8012,2004,4,428],
 [2704,2748,578,4],[3398,2748,574,4],[2704,2748,4,232],[2704,3092,4,236],
 [3972,2748,4,232],[3972,3092,4,236],[2704,3324,1272,4],
 [8046,1692,4,730],[8348,1692,4,730],
 [8046,1692,105,4],[8247,1692,105,4],[8046,2418,97,4],[8255,2418,97,4]
])barriers.push({x,y,w,h,mesh:true});
ground(8000,1480,48,1000,3);
ground(8144,2416,112,64,3);
point('east-field-entry','东区田径场入口',8033,1950,-8,false);
point('west-field-entry','西区田径场北入口',3340,2754,-18,false);
garden('stands',7290,1632,58,622);
road(7168,1496,66,1070);road(7168,2472,1360,60);
point('east-entry','东区西侧连接口',7198,2510,-40);
part('gym','north',[7320,2548,488,32],'gym',2);
destination(body('gym',[7232,2580,1043,513],'gym',3,'综合体育馆'),true);
road(8398,1424,78,1750);road(8420,3136,1700,62);
ground(8320,3184,608,346,3);ground(8368,3200,494,300,1);
for(const x of [8500,8720])ground(x,3210,32,278,3);
// v26 三教不用旧测绘外包框。六块有效地面来自 Blender 导出的环。
ground(8500,1536,1576,640,1);
const [ax,ay,aw,ad]=rect('teach3',1);
part('teach3','art-north',[ax,ay,aw,278],'art',6);
part('teach3','art-neck',[ax+114,ay+278,aw-114,166],'art',6);
body('teach3-a',[ax,ay+444,aw,ad-444],'art',6,'三教 A 座',{owner:'teach3'});
for(let i=2;i<=5;i++){
 const name='BCDE'[i-2],box=rect('teach3',i);if(i!==5)box[3]=1790-box[1];
 body('teach3-'+name,box,'wing',6,name+' 座',{owner:'teach3',noDoor:true})
}
body('teach3-main',[8930,1834,849,168],'teach3',6,'第三教学楼',{owner:'teach3'});
part('teach3','link',[8844,1840,86,59],'gallery',2,{bridge:true});
ground(8852,1428,68,1020,3);
point('teach3','第三教学楼',9354,2054,-109);point('arcade','三教连廊',8884,2001,-58);
point('west-gallery','一教西柱廊',4246,2720,-60,false);
point('east-gallery','一教东柱廊',4798,2720,-60,false);
for(const x of [8964,9154,9582,9730])lamp(x,2030);
for(const x of [8982,9184,9434,9602])flowers(x,2020,x===8982?38:x===9434?60:100);
for(const x of [9016,9152,9554])prop('bench',x,2094);
for(const x of [9210,9414]){flowers(x,2100,84);lamp(x+42,2088)}
for(const x of [9168,9556])tree(x,2025,3);
for(const x of [9010,9582])tree(x,2118,9);
prop('bikerack',8950,2112);
body('teach4',[9612,2180,376,110],'white',4,'第四教学楼');
part('teach4','east',[9890,2290,74,100],'white',4);
body('museum',[9628,2290,118,200],'white',4,'',{noDoor:true});
point('teach4','第四教学楼',9820,2330,-86);
point('museum','文武校史馆（四教内）',9790,2412,-76,false);
part('east-lab','north',[10202,2246,360,48],'high',4);
part('east-lab','mid',[10238,2294,290,62],'high',4);
destination(body('east-lab',[10290,2356,180,70],'high',4,'高电压实验中心'),true);
ground(10210,2140,380,322,3);
// 图书馆主楼、东侧低翼和西侧门厅。长台阶从西往东逐步升高。
part('library-east','wing',[9745,2770,298,89],'white',3);
body('library-east',rect('libraryMain'),'library',5,'东区图书馆',{noDoor:true});
const libraryEntry=part('library-east','entry',[9150,2646,76,168],'portico',4);
libraryEntry.colliders=[{x:9198,y:2646,w:28,h:168},{x:9150,y:2646,w:48,h:28},{x:9150,y:2778,w:48,h:36}];
ground(8990,2500,1096,626,1);garden('stairs',8994,2666,167,138);
point('east-library','东区图书馆',9072,2730,-44);
point('east-library-front','东图南侧广场',9486,2966,-166,false);
for(const x of [9260,9420,9800,10000])lamp(x,2960);
for(const x of [9286,9814])flowers(x,2936,118);
for(const y of [2574,2850,3016]){tree(9104,y,3);prop('bench',9024,y)}
for(const x of [9020,9124])for(const y of [2652,2820])lamp(x,y);
ground(8784,2070,824,442,1);garden('triangle',8908,2146,678,314);
pool(9320,2312,46,74);
garden('fan',8512,2680,448,448);point('suyuan','苏园',8660,2680,-34);
point('triangle','苏园水景',9172,2350,-36,false);
for(const x of [8912,9024,9162,9510,9584])tree(x,2128,7);
for(let i=0;i<7;i++)for(let j=0;j<4;j++){
 const a=-1.4+i*.46,r=155+j*77;
 tree(Math.round(8512+Math.cos(a)*r),Math.round(2680+Math.sin(a)*r),[7,9,11,31,14][(i+j)%5])
}
for(let x=8652;x<=9828;x+=82)for(let y=3028;y<=3335;y+=72)tree(x,y,[7,9,11,22,31][hash(x,y)%5]);
// 按南门全景下视图分开门房、路面和题字岛，给两条车道各留 74 像素。
for(const s of [-1,1]){
 const x=s<0?8304:8778;
 const house=block(s<0?'west-house':'east-house',x,3190,146,194,'gate',1,'',{noDoor:true});
 house.colliders=[{x:x+2,y:3308,w:142,h:67}];
 house.porchLights.push({x:x+73,y:3351,r:83});
 for(const q of [186,232,277,324])for(const y of [3224,3295])tree(8614+s*q,y,q===232?11:13);
 for(const y of [3194,3240])tree(8614+s*56,y,6)
}
tree(8614,3236,4);
const stone=block('east-tablet',8518,3266,192,142,'gate',1,'东区南门',{noDoor:true});
stone.colliders=[{x:8524,y:3320,w:180,h:80}];
stone.porchLights=[{x:8564,y:3321,r:80},{x:8664,y:3321,r:80},{x:8614,y:3377,r:94}];
point('east-south','东区南门',8614,3440,-94);
ground(8448,3184,332,320,4);
// 临街校界接上门房。旧图西区一个主通道，东区两股车道。
for(const [x,y,end] of [[2576,3380,4228],[4828,3380,6392],[7056,3356,8306],[8922,3356,10218]])
 barriers.push({x,y:y-4,w:end-x,h:8,wall:true});
for(const s of [-1,1])barriers.push({x:4528+s*175-121,y:3376,w:242,h:8,stone:true});
ground(2576,3408,7642,208,3);
ground(2576,3488,7642,96,4);
point('outer-street','校门外大街',6648,3536,-30,false);
for(let x=2632;x<10192;x+=80){
 if(Math.abs(x-4528)<365||Math.abs(x-8614)<342)continue;
 if((x-2632)%320===0)lamp(x,3458);else tree(x,3458,[6,4,13,3][hash(x,3458)%4])
}
for(const [x,y] of [[8864,1466],[8442,2500],[8438,3164],[10144,2496],[2680,1584],[5936,2146]])crossings.push({x,y});

export const cols=WORLD_W/16,rows=WORLD_H/16,grid=new Uint8Array(cols*rows);
const west=core.buildWestCoreGrid();
for(let j=0;j<128;j++)for(let i=0;i<156;i++){
 if((j<36&&(i<36||i>=116))||(j>=88&&(i<36||i>97)))continue;
 grid[(DY/16+j)*cols+DX/16+i]=west[156*j+i]
}
function fill(x,y,w,h,t){
 for(let j=Math.round(y/16);j<Math.round((y+h)/16);j++)
 grid.fill(t,j*cols+Math.round(x/16),j*cols+Math.round((x+w)/16))
}
for(const s of surfaces)fill(s.x,s.y,s.w,s.h,s.t);
for(const s of surfaces)if(s.t===4)fill(s.x,s.y,s.w,s.h,4);
for(const f of fields)fill(f.x-12,f.y-12,f.w+24,f.h+24,3);
for(const b of BUILDING_INSTANCES){
 if(b.style&&b.style!=='gate'&&!b.bridge)fill(b.x,b.y+b.h-50,b.w,66,1);
}
// 水洼和地图使用这份路面索引，细部石沿由像素级轮廓绘制。
for(let x=6336;x<7168;x+=16)for(let y=2096;y<2560;y+=16){
 if(paving(x+8,y+8))grid[(y>>4)*cols+(x>>4)]=1
}
const tile=(x,y)=>grid[(y>>4)*cols+(x>>4)];
// 保留分区的折线边界，狭长连接段只允许从门口穿过。
export const inside=(x,y)=>x>28&&x<WORLD_W-40&&(
 (x>=2576&&x<10218&&y>=3408&&y<3616)||
 (x<2192&&y<2312&&((x>400&&y>2170)||(x>1770&&x<=2192&&y>1958)||(x>134&&x<=1770&&y>(x<540?920:x<1100?326:x<1400?652:1510))))||
 (x>=2192&&x<2392&&y>2200&&y<2276)||
 (x>=2388&&x<2580&&y>1540&&y<2276&&(x<2474||y<1624))||
 (x>=2576&&x<6392&&y>775&&y<3432)||
 inLink(x,y)||
 (x>=7056&&x<10218&&y>114&&y<3544&&(x>7240||y>1208))||
 (x>=10212&&x<10608&&y>2120&&y<2490));
const limits=[[2188,2200,2276],[2578,1540,1624],[6394,2104,2200],[7057,2460,2566]];
for(const [x,a,b] of limits)for(const [y,h] of [[x===2188?1958:x===2578?776:x===6394?776:1210, a-(x===2188?1958:x===2578?776:x===6394?776:1210)],[b,(x===2188?2312:x===7057?3356:3380)-b]])barriers.push({x:x-4,y,w:8,h,hedge:true});
export function water(x,y){
 if(gardenWater(x,y))return true;
 if(core.lakeSdf(x-DX,y-DY)<6)return true;
 return ponds.some(p=>Math.abs(x-p.x)<p.rx+6&&((x-p.x)/(p.rx+5))**2+((y-p.y)/(p.ry+4))**2<1)
}
// 旧版 v17 开口按底图坐标转正，在 v26 楼脚处分割实体。通道不覆盖树、花坛和柱子的碰撞。
export const passages=[];
function passage(name,x,y,w,h,top=y,extras={}){
 passages.push({name,x,y,w,h,top,...extras});
}
function pierce(key,cx,width,start,end=Infinity){
 const b=BUILDING_INSTANCES.find(a=>a.spriteKey===key);
 const left=cx-width/2,right=cx+width/2;
 if(end===Infinity)(b.openings??=[]).push({cx,width});
 else b.court={x:left-b.x,y:start-b.y-135,w:width,h:end-start};
 b.colliders=b.colliders.flatMap(r=>{
   const a=Math.max(left,r.x),z=Math.min(right,r.x+r.w);
   if(z<=a||r.y>=end||r.y+r.h<=start)return [r];
   const pieces=[];
   if(a>r.x)pieces.push({...r,w:a-r.x});
   if(z<r.x+r.w)pieces.push({...r,x:z,w:r.x+r.w-z});
   if(start>r.y)pieces.push({x:a,y:r.y,w:z-a,h:start-r.y});
   if(end<r.y+r.h)pieces.push({x:a,y:end,w:z-a,h:r.y+r.h-end});
   return pieces
 });
}
for(const [k,x,start,width] of [['B',9054,1695,58],['C',9359,1778,52],['D',9531,1726,52]]){
 pierce('teach3-'+k,x,width,start);
 pierce('teach3-main',x,width,1834);
 passage('三教 '+k+' 院贯通廊',x-width/2,start,width,2002-start);
}
pierce('teach3-art-north',8626,52,1765);
passage('三教 A 院贯通廊',8600,1765,52,145);
// 用户平面图中三教各座内部的小院。保留北墙，通廊南端或楼间路进出。
for(const [k,x,y,w,end] of [['A',8600,1712,108,1814],['B',9025,1695,82,1784],['C',9276,1706,96,1790],['D',9505,1700,110,1788]]){
 const name='三教 '+k+' 院贯通廊';
 pierce('teach3-'+(k==='A'?'art-north':k),x+w/2,w,y,end);
 passage(name,x,y,w,end-y,y,{court:true})
}
passage('三教横廊',8880,1790,899,44,1790,{cross:true});
passage('三教 B、C 座之间',9122,1630,46,160,1618);
passage('三教 C、D 座之间',9372,1630,95,160,1618);
passage('东图西门厅',9150,2674,48,104);
for(const b of BUILDING_INSTANCES.filter(b=>b.style==='gallery'||b.style==='porch')){
 const x=b.x+8,y=b.y+b.h-13,w=b.w-16;
 b.posts=b.style==='porch'?[8,42,w-42,w-8]:[5,22,w-22,w-5];
 b.colliders=b.posts.map(u=>({x:x+u-4,y:y-9,w:8,h:9}));
 b.sortY=y;
 if(b.owner==='teach3')passage('三教 A 座连廊',x,1840,w,59,1760,{posts:b.posts});
 if(b.owner==='teach1')passage(x<4528?'一教西柱廊':'一教东柱廊',x,2612,w,68,b.y+8,{posts:b.posts});
 if(b.owner==='teach2')passage('二教门廊',x,1328,w,23);
}
const map=new Map();
function add(b){
 for(let i=(b.x-8)>>6;i<=(b.x+b.w+8)>>6;i++)for(let j=(b.y-8)>>6;j<=(b.y+b.h+8)>>6;j++){
   const k=i+256*j;if(!map.has(k))map.set(k,[]);map.get(k).push(b)
 }
}
for(const b of [...BUILDING_INSTANCES.flatMap(b=>b.colliders),...barriers,...core.BEDS.map(shift)])add(b);
for(let i=PROP_PLACEMENTS.length-1;i>=0;i--){
 const p=PROP_PLACEMENTS[i],[a,b,w,h]=p.col;
 if(BUILDING_INSTANCES.some(hall=>hall.colliders.some(q=>p.x+a<q.x+q.w&&p.x+a+w>q.x&&p.y+b<q.y+q.h&&p.y+b+h>q.y))){
   PROP_PLACEMENTS.splice(i,1);continue
 }
 add({x:p.x+a,y:p.y+b,w,h})
}
export function isWalkable(x,y){
 if(!inside(x,y)||onBed(x,y)||water(x,y))return false;
 const near=map.get((x>>6)+(y>>6)*256);
 return !near||!near.some(r=>x+5>r.x&&x-5<r.x+r.w&&y+3>r.y&&y-3<r.y+r.h)
}
const pinned=Object.values(LANDMARKS);
const oldSpecies={tree_pine:[29,30,33,28],tree_elm:[3,4,6,12,10],tree_poplar:[13,8,15,20],tree_willow:[1,2,1]};
for(const p of core.TREE_PLACEMENTS){
 const {x,y}=shift(p),a=oldSpecies[p.kind];
 if(y>DY+1520&&(x<DX+580||x>DX+2330))continue;
 if(p.x===820||p.x===1324){
  if(p.y>=987)continue;
  tree(x,y,p.y===814?3:p.y===910?9:4)
 }else tree(x,y,a[hash(x,y)%a.length])
}
const varieties=[3,4,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,22,23,24,25,26,28,29,30,31,32,33];
for(let y=32;y<WORLD_H;y+=58)for(let x=20;x<WORLD_W;x+=55){
 const h=hash(x,y),u=x+h%24,v=y+(h>>8&31);
 const border=!inside(u,v)||u<45||u>WORLD_W-55;
 if(!border&&h%100>33)continue;
 if(u>DX&&u<DX+2496&&v>DY+580&&v<DY+2048)continue;
 if((u>=2144&&u<2604&&v>=1520&&v<2290)||(u>=6370&&u<7080&&Math.abs(v-axis(u))<325))continue;
 if(tile(u,v)||tile(u+23,v)||tile(u-23,v)||tile(u,v+16)||tile(u,v-14))continue;
 if(u>8390&&u<10070&&v>1380&&v<3320)continue;
 if(u>6910&&u<8390&&v>1420&&v<2430)continue;
 if(BUILDING_INSTANCES.some(b=>b.w&&u>b.x-16&&u<b.x+b.w+16&&v>b.y-6&&v<b.y+b.h+24))continue;
 if(ornaments.some(b=>u>b.x-12&&u<b.x+b.w+12&&v>b.y-12&&v<b.y+b.h+20))continue;
 tree(u,v,border?[3,29,30,33,4][h%5]:varieties[(h>>>8)%varieties.length])
}
const kept=[];
for(const t of TREE_PLACEMENTS){
 const {x,y}=t;
 if(y>2480&&y<2830&&[4246,4798].some(cx=>Math.abs(x-cx)<54))continue;
 if(x>8280&&x<8948&&y>3174&&y<3544&&((Math.abs(x-8614)<175&&y>3255)||y>=3300))continue;
 if((tile(x,y)===4&&!(Math.abs(x-8614)<66&&y>=3190&&y<=3240))||water(x,y)||pinned.some(p=>Math.abs(x-p.spawn.x)<28&&Math.abs(y-p.spawn.y)<35))continue;
 if(x>DX+890&&x<DX+1250&&y>DY+1450&&y<DY+1850)continue;
 if(inside(x,y)&&!isWalkable(x,y)&&!core.BEDS.some(b=>x>=b.x+DX&&x<=b.x+b.w+DX&&y>=b.y+DY&&y<=b.y+b.h+DY))continue;
 if(kept.some(q=>Math.abs(x-q.x)<31&&Math.abs(y-q.y)<28))continue;
 kept.push(t);add({x:x-6,y:y-5,w:12,h:7})
}
// 花坛内部已经整体不可走，主树无需重复注册树干碰撞。
kept.push({x:plaza.x,y:plaza.y-1,kind:3});
TREE_PLACEMENTS.splice(0,TREE_PLACEMENTS.length,...kept);
export function getZoneIdAt(x,y){
 if(x>=2576&&x<10218&&y>=(x<6392?3384:3360)){
   if(y<3488&&Math.abs(x-4528)<300)return 'west-south';
   if(y<3488&&Math.abs(x-8614)<310)return 'east-south';
   return 'outer-street'
 }
 if(x>=3430&&x<=4020&&y>=1982&&y<2144)return 'xiyuan';
 if(inLink(x,y)){
  for(const b of booths)if(Math.abs(x-b.cx)<=55&&y>=b.cy-44&&y<=b.cy+92)return b.id;
  return 'link'
 }
 if(inXinGarden(x,y))return 'xin-garden';
 if(inTingGarden(x,y))return 'ting';
 let id='stone-plaza',d=Infinity;
 for(const p of pinned){
   if(p.id==='outer-street')continue;
   const r=(x-p.spawn.x)**2+(y-p.spawn.y)**2;
   if(r<d){id=p.id;d=r}
 }
 return id
}
export const getZoneLabelAt=(x,y)=>LANDMARKS[getZoneIdAt(x,y)].label;
