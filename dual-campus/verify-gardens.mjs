import assert from 'node:assert/strict';
import {isWalkable,water,grid,cols,getZoneIdAt,LANDMARKS,BUILDING_INSTANCES as B} from './src/world.js';
import {xiRise} from './src/garden-plan.js';
import {findRoute,followRoute} from './src/navigation.js';
const pt=(x,y)=>({x,y});
const go=(a,b)=>{
 let p={...a},path=findRoute(p,b);
 const where=JSON.stringify([a,b]);
 assert(path.length,'不可达 '+where);
 for(let i=0;path.length&&i<6000;i++){
  assert(followRoute(p,path,2),'遇阻 '+where);
  assert(isWalkable(p.x,p.y),where)
 }
 assert.deepEqual(p,b)
};
const spawn=id=>LANDMARKS[id].spawn;
for(const [side,inner,outer] of [['west',4370,4184],['east',4686,4872]]){
 const [box]=B.find(b=>b.id==='neepu-stone-'+side).colliders;
 assert.equal(box.w,171);assert.equal(box.h,191);
 assert(!isWalkable(inner,2110));assert(isWalkable(outer,2110));
 assert(isWalkable(inner,2015));assert(isWalkable(inner,2244))
}
for(let i=3627;i<3820;i++){
 assert(isWalkable(i,2100),'桥上阻塞 '+i);
 assert(Math.abs(xiRise(i,2100)-xiRise(i+1,2100))<=1)
}
assert(water(3724,2072)&&water(3724,2122));
assert(water(5112,1798)&&water(5088,2046));
assert(!water(5530,1486));assert.notEqual(getZoneIdAt(5530,1548),'ting');
assert.equal(getZoneIdAt(5112,1884),'xin-garden');
assert.equal(getZoneIdAt(5088,1920),'ting');
assert.equal(getZoneIdAt(5088,2096),'ting');
assert(B.filter(p=>p.id==='ting-wall').length===1);
assert(B.filter(p=>p.id.startsWith('ting-')).every(p=>p.cy>1920&&p.cy<2100));
// 原桥两侧有两道独立的隐形栏杆，仅从路心横穿不足以测出。
for(let y=1888;y<1920;y++)for(let x=4896;x<5360;x++){
 assert.equal(grid[(y>>4)*cols+(x>>4)],3,'路面中断 '+x+','+y);
 assert(isWalkable(x,y),'路面被阻挡 '+x+','+y)
}
for(let x=5079;x<=5097;x++)for(let y=1884;y<=2012;y++)
 assert(isWalkable(x,y),'南岸至月洞门阻塞 '+x+','+y);
assert(!isWalkable(5028,2000)&&!isWalkable(5138,2000));
go(pt(4896,1904),pt(5359,1904));
go(pt(5359,1904),pt(4896,1904));
go(spawn('xin-garden'),pt(5088,2010));
go(spawn('ting'),spawn('xin-garden'));go(spawn('xin-garden'),spawn('ting'));
go(pt(3632,2100),pt(3816,2100));
go(pt(5529,1441),pt(5529,1390));
for(const id of ['xiyuan','ting','xin-garden']){
 go(spawn('stone-plaza'),spawn(id));go(spawn(id),spawn('stone-plaza'))
}
go(spawn('ting'),pt(5088,1932));
go(spawn('xin-garden'),pt(5258,1888));go(spawn('xin-garden'),pt(4940,1886));
console.log('两厢让出的空地、犀园石桥、两园之间整条路面、亭园门洞、石头楼往返三园、芯园厅前与岸边步道均通过。')
