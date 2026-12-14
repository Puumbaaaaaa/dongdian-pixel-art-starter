// node compare.mjs 旧版native-campus-map.png 正交版全图.png
import fs from 'node:fs';
import {rings} from './src/survey.js';
import {NAMES} from './src/catalog.js';
import {BUILDING_INSTANCES as buildings} from './src/world.js';
const image=p=>'data:image/png;base64,'+fs.readFileSync(p).toString('base64');
const [old,current]=process.argv.slice(2).map(image);
const first=['stone-main','stone-west','stone-east','teach1','teach2','teach3','library-east','gym','teach4','dorm11','dorm12','electric'];
const extra={mechanical:['机械楼',680,827],transmission:['输变电运行试验中心',1042,749]};
const keys=[...new Set([...first,...Object.keys(NAMES),...Object.keys(extra)])];
function box(points,f){
 const xs=points.map(r=>r[0]),ys=points.map(r=>r[1]),x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y;
 return [(x+w/2)*f,(y+h/2)*f,Math.max(w,1.22*h,530)*f]
}
const entries=keys.map(id=>{
 const bodies=buildings.filter(b=>b.owner===id||b.id==='neepu-'+id);
 const a=extra[id]?[(extra[id][1]-60)*4,(extra[id][2]-240)*4,495]:box(rings[id].flat(),.5);
 a[1]-=32;
 const b=box(bodies.flatMap(b=>b.colliders.flatMap(r=>[[r.x,b.y],[r.x+r.w,r.y+r.h]])),1/3);
 if(id==='stone-main'){a[2]=850;a[1]+=122;b[2]=402;b[1]+=62}
 return {name:NAMES[id]||extra[id][0],id,a,b}
});
const html=`<!doctype html><html lang="zh-CN"><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>东电谷 · 楼栋对照</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#192d2c;color:#faf2da;font:16px/1.6 'Microsoft YaHei',sans-serif}main{margin:auto;width:min(1480px,96%);padding:clamp(12px,3vw,40px) 0}header,nav{display:flex;gap:10px;align-items:center;flex-wrap:wrap}header{justify-content:space-between;border-bottom:1px solid #64766a;padding-bottom:16px}h1{margin:0;font-size:24px;letter-spacing:2px}select,button{font:inherit;border-radius:4px;padding:6px 13px;background:#fff0c7;color:#3b3929;border:2px solid #795232;cursor:pointer}select{max-width:65vw}button:hover{background:#edbc7f}span{font-variant-numeric:tabular-nums;color:#ffcd87}section{display:grid;grid-template-columns:1fr 1fr;gap:18px}h2{font-size:17px;margin:20px 0 8px}canvas{display:block;width:100%;border:2px solid #ccb681;image-rendering:pixelated}p{color:#b4c8bb;font-size:14px}input{accent-color:#eab168;vertical-align:middle}a{color:#ffcf93} @media(max-width:820px){section{grid-template-columns:1fr;gap:0}nav{gap:4px}button,select{font-size:14px;padding:5px}h1{font-size:18px}}
</style><main><header><h1>东电谷 · 楼栋对照</h1><nav><span id="num"></span><button id="prev" aria-label="上一栋">←</button><select aria-label="楼名" id="pick"></select><button id="next" aria-label="下一栋">→</button></nav><label>取景范围 <input type="range" min="105" max="330" value="156" id="range"></label></header>
<section><div><h2>旧游戏 · 原视角</h2><canvas width="864" height="660" id="before"></canvas></div><div><h2>双校区版 · 正交视角</h2><canvas width="864" height="660" id="after"></canvas></div></section>
<p id="note">载入中…</p><p>左右方向键切换楼栋。两侧按各自楼体自动取景，便于核对轮廓、开口与相邻楼栋，画面比例会变化。左图取自本地旧版游戏的全图导出，个别图层和运行时细节可能有差异。右图取自新版游戏内地图。</p>
</main><script>
const entries=${JSON.stringify(entries)},$=s=>document.getElementById(s),sel=$('pick'),a=new Image(),b=new Image();
a.src="${old}";b.src="${current}";
entries.forEach((e,i)=>sel.add(new Option(e.name,i)));
const notes={teach3:'三教保留六块楼体与架空连廊，A 座西侧留出凹口。',teach4:'校史馆并入四教楼翼。',museum:'校史馆是四教内的功能区。',electric:'电动大楼保留内院和东侧屋顶采光带。','stone-main':'石头楼主楼采用同学的正交素材，左右配楼加宽并向内靠拢。','library-east':'东图保留西侧台阶门厅、主楼天窗、南面窗列与东侧低翼。',dorm11:'十一公寓由两个相向的楼体组成。',dorm12:'十二公寓南侧有连接段，北侧开口偏西。',gym:'体育馆采用暗红色屋面和连续玻璃带。','south-office':'学术中心、校医院和南侧附楼沿用旧版同一条建筑记录。'};
Object.assign(notes,{teach1:'两侧低连廊可以穿行，主楼前留出入口。',teach2:'主楼在后，两院之间有玻璃中脊，前侧是低门厅。',teach3:'三教 A 座连廊、各院通道和楼后横廊可步行。',mechanical:'学校平面图补录。旧游戏没有单独列出机械楼，左侧显示相应位置。',transmission:'学校平面图补录。旧游戏没有单列此楼，左侧显示相应位置。'});
function draw(canvas,img,[x,y,size]){
 const c=canvas.getContext('2d'),w=size*Number($('range').value)/100,h=w*canvas.height/canvas.width;
 c.fillStyle='#283e36';c.fillRect(0,0,canvas.width,canvas.height);c.imageSmoothingEnabled=false;
 c.drawImage(img,x-w/2,y-h/2,w,h,0,0,canvas.width,canvas.height)
}
function render(){
 const e=entries[sel.selectedIndex];
 $('num').textContent=String(sel.selectedIndex+1).padStart(2,'0')+' / '+entries.length;
 draw($('before'),a,e.a);draw($('after'),b,e.b);
 $('note').textContent=e.name+'　'+(notes[e.id]||'楼面按原图正交重绘，屋顶与门窗细节作了简化。')
}
function step(k){sel.selectedIndex=(sel.selectedIndex+k+entries.length)%entries.length;render()}
Promise.all([a.decode(),b.decode()]).then(()=>{render();sel.onchange=render;$('range').oninput=render;$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);
window.onkeydown=e=>{if(e.target.tagName==='INPUT'||e.target.tagName==='SELECT')return;if(e.key==='ArrowLeft')step(-1);if(e.key==='ArrowRight')step(1)};document.body.dataset.ready='1'})
</script></html>`;
fs.writeFileSync(new URL('./compare.html',import.meta.url),html);
