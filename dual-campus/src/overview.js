import {behindXi} from './garden-plan.js';
import {LANDMARKS,regions,WORLD_W,WORLD_H,BUILDING_INSTANCES,TREE_PLACEMENTS,PROP_PLACEMENTS,regionAt} from './world.js';
import {} from './characters-100.js';
const $=id=>document.getElementById(id);
export function avatars(){
 const api=window.NeepuCharacters100,all=api.CHARACTERS,saved=api.loadSavedProfile();
 let current=saved?.char||all[0],frames={};
 function make(p){
  current=p;
  for(const dir of ['down','right','left','up']){
    frames[dir]=[0,1,2,3].map(k=>{
      const el=document.createElement('canvas');el.width=24;el.height=34;
      const c=el.getContext('2d');
      c.fillStyle='#211f384f';c.fillRect(6,29,12,3);c.fillRect(4,30,16,1);
      api.drawInGameSprite(c,12,30,p,dir,false,k,'');return el
    })
  }
  frames.rivals=[all[13],all[72]].map((r,i)=>[0,1,2,3].map(k=>{
    const el=document.createElement('canvas');el.width=24;el.height=34;
    api.drawInGameSprite(el.getContext('2d'),12,30,r.id===p.id?all[i+29]:r,'right',false,k,'');
    return el
  }));
  const portrait=$('self');portrait.width=24;portrait.height=34;
  portrait.getContext('2d').drawImage(frames.down[0],0,0);
  $('traveler').textContent=saved?.nickname||'东电旅人';
  $('look').title=p.id+'  '+p.title;
  $('look').dataset.character=p.id;
  $('chosen').textContent=p.id+' · '+p.title
 }
 make(current);
 function show(g){
   $('people').replaceChildren();
   for(const p of all.filter(p=>p.gender===g)){
     const b=document.createElement('button'),v=document.createElement('canvas');
     v.width=24;v.height=34;api.drawInGameSprite(v.getContext('2d'),12,30,p,'down',false,0,'');
     b.append(v,p.id);b.title=p.title+' · '+p.dept;b.dataset.id=p.id;
     b.classList.toggle('active',p===current);b.onclick=()=>{make(p);api.saveProfile(saved?.nickname||'东电旅人',p.gender,p.id);$('closet').close()};
     $('people').append(b)
   }
   for(const bt of document.querySelectorAll('[data-sex]'))bt.classList.toggle('on',bt.dataset.sex===g)
 }
 $('look').onclick=()=>{show(current.gender);$('closet').showModal();$('people').scrollTop=0};
 for(const bt of document.querySelectorAll('[data-sex]'))bt.onclick=()=>show(bt.dataset.sex);
 $('exit').onclick=()=>$('closet').close();
 return frames
}
export function setupMap(state,ground,buildings,trees,meta,props,jump){
 const dialog=$('atlas'),canvas=$('overview'),ctx=canvas.getContext('2d'),list=$('places'),wrap=canvas.parentElement;
 const all={all:[0,0,WORLD_W,WORLD_H,'全校'],...regions};
 // 两张分区图都显示完整圆环，校区边界和地标归属保持原样。
 all.west=[...regions.west];all.west[2]=7232-all.west[0];
 all.east=[...regions.east];all.east[0]=6272;all.east[2]=WORLD_W-6272;
 const atlas=document.createElement('canvas');atlas.width=WORLD_W/3;atlas.height=Math.ceil(WORLD_H/3);
 const g=atlas.getContext('2d');g.scale(1/3,1/3);ground.atlas(g);
 const items=[];
 for(const b of BUILDING_INSTANCES){
  if(behindXi(b)){
    const img=buildings[b.spriteKey].body,cut=2146-b.y;
    items.push([b.sortY,img,b.x,2146,cut]);continue
  }
  g.drawImage(buildings[b.spriteKey].shadow,b.x,b.y);
  items.push([b.sortY,buildings[b.spriteKey].body,b.x,b.y]);
 }
 for(const t of TREE_PLACEMENTS){
  const m=meta[t.kind];items.push([t.y,trees.summer[t.kind],t.x-m.ax,t.y-m.ay])
 }
 for(const t of PROP_PLACEMENTS){
  const m=props.summer[t.kind];items.push([t.y,m.canvas,t.x-m.ax,t.y-m.ay])
 }
 items.sort((a,b)=>a[0]-b[0]).forEach(([,img,x,y,cut])=>cut?g.drawImage(img,0,cut,img.width,img.height-cut,x,y,img.width,img.height-cut):g.drawImage(img,x,y));
 let region='all';
 const pts=Object.values(LANDMARKS);
 const names={teach1:'一教',teach2:'二教',teach3:'三教',teach4:'四教',canteen3:'三食堂 大学生活动中心',canteen4:'四食堂',canteen2:'二食堂',library:'西图 老图','east-library':'东图 新图',court:'三合院',kuaikeda:'快递站',arcade:'三教通道', 'student-service':'学生生活指导中心'};
 Object.assign(names,{
   'wing-w':'西石头楼 西石楼','wing-e':'东石头楼 东石楼','court':'三合院 石头楼群','arcade':'三教通道 三教架空连廊',
   'west-gallery':'第一教学楼 一教西连廊','east-gallery':'第一教学楼 一教东连廊',
   'west-south':'老校区大门 老校区校门','east-south':'新校区大门 新校区校门',
   'west-field-entry':'西区体育场入口 老校区体育场','east-field-entry':'东区体育场入口 新校区体育场',
   'link-watch-west':'西区门卫室 老校区门房 门卫大爷','link-watch-east':'东区门卫室 新校区门房 门卫大爷',
   link:'新老校区交接处 新老校区交界处 新老校区连接路 圆环 环形广场 中心花园 白色步道 圆形花坛',
   'xin-garden':'芯园钓鱼 垂钓 大湖 临水厅 净湖',ting:'月洞门 小池 凉亭','west-track':'百米跑 冲刺','east-track':'百米跑 冲刺'
 });
 const digits='零一二三四五六七八九';
 const norm=s=>s.toLowerCase().replace(/\s+/g,'').replace(/寝室|宿舍|舍/g,'公寓');
 function matches(p,q){
   const num=Number(p.id.match(/^dorm(\d+)$/)?.[1]);
   const alt=num?(num>=10?'十':'')+(digits[num%10]||'').replace('零','')+'公寓':'';
   if(num&&/^\d+(公寓)?$/.test(q))return num===parseInt(q);
   if(num&&q.endsWith('公寓')&&q!=='公寓')return alt===q;
   return norm([p.label,p.id,alt,names[p.id]].join('|')).includes(q)
 }
 function choose(id){jump(id);dialog.close()}
 function arrangeLabels(){
   if(!dialog.open)return;
   const tags=[...wrap.querySelectorAll('button')],box=wrap.getBoundingClientRect();
   const placed=[];
   tags.sort((a,b)=>Number(b.classList.contains('active'))-Number(a.classList.contains('active')));
   for(const tag of tags){
     tag.classList.add('compact');
     tag.style.display='';tag.style.transform='';tag.style.marginTop='';
     const r=tag.getBoundingClientRect();
     const dx=Math.max(0,box.left-r.left)-Math.max(0,r.right-box.right);
     const dy=Math.min(0,box.bottom-r.bottom);
     tag.style.transform='translate(calc(-50% + '+dx+'px),'+dy+'px)';
     const q=tag.getBoundingClientRect();
     if(placed.some(a=>q.left<a.right+4&&q.right>a.left-4&&q.top<a.bottom+4&&q.bottom>a.top-4))tag.style.display='none';
     else placed.push(q)
   }
 }
 window.addEventListener('resize',arrangeLabels);
 function refresh(){
   const [x,y,w,h]=all[region],query=norm($('query').value);
   const spots=pts.filter(p=>(region==='all'||p.region===region||p.id==='link'&&region!=='living')&&(!query||matches(p,query)));
   const drawn=[];
   list.replaceChildren();wrap.querySelectorAll('button').forEach(b=>b.remove());
   for(const p of spots){
     const b=document.createElement('button');
     b.textContent=p.label;b.dataset.landmark=p.id;b.onclick=()=>choose(p.id);
     b.classList.toggle('active',state.activeLandmark===p.id);
     list.append(b);
     if((query&&spots.length<6)||(region==='all'?['canteen4','stone-plaza','west-track','dorm11','teach3','gym','east-library'].includes(p.id):p.major)){
       const u=(p.spawn.x-x)/w,v=(p.spawn.y-y)/h;
       if(drawn.some(([a,b,n])=>Math.abs(u-a)<(p.label.length+n+3)*.0075&&Math.abs(v-b)<(region==='all' ? .074 : .046)))continue;
       drawn.push([u,v,p.label.length]);
       const tag=document.createElement('button');tag.textContent=p.label;
       tag.classList.toggle('active',state.activeLandmark===p.id);
       tag.style.left=Math.max(8,Math.min(92,(p.spawn.x-x)*100/w))+'%';
       tag.style.top=Math.min(92,(p.spawn.y-y)*100/h)+'%';tag.onclick=()=>choose(p.id);
       wrap.append(tag)
     }
   }
   if(!spots.length)list.textContent='未找到地标，试试简短的楼名。'
   arrangeLabels()
 }
 function select(key){
   region=key;
   const [x,y,w,h]=all[key];
   for(const b of document.querySelectorAll('[data-region]'))b.classList.toggle('on',b.dataset.region===key);
   canvas.width=Math.ceil(w/3);canvas.height=Math.ceil(h/3);
   ctx.drawImage(atlas,x/3,y/3,w/3,h/3,0,0,canvas.width,canvas.height);
   // 箭头朝向可通行的场内一侧。
   for(const [u,v,angle] of [[8014,1950,2],[3340,2748,1],[2704,3036,0],[3972,3036,2],[8198,1692,1],[8198,2418,3]]){
     ctx.save();ctx.translate((u-x)/3,(v-y)/3);ctx.rotate(angle*Math.PI/2);
     if(key==='all')ctx.scale(1.65,1.65);
     ctx.beginPath();ctx.arc(0,0,12,0,Math.PI*2);ctx.fillStyle='#ffdc78';ctx.fill();
     ctx.strokeStyle='#3b3329';ctx.lineWidth=3;ctx.stroke();
     ctx.beginPath();ctx.moveTo(-3,-7);ctx.lineTo(5,0);ctx.lineTo(-3,7);ctx.stroke();ctx.restore()
   }
   wrap.style.setProperty('--ratio',w/h);wrap.dataset.focus=key;
   $('here').style.left=(state.player.x-x)/w*100+'%';$('here').style.top=(state.player.y-y)/h*100+'%';
   $('here').hidden=key!=='all'&&key!==regionAt(state.player.x)&&!(state.activeLandmark==='link'&&key!=='living');
   $('query').value='';refresh();list.scrollTop=0
 }
 for(const b of document.querySelectorAll('[data-region]'))b.onclick=()=>select(b.dataset.region);
 $('query').oninput=()=>{refresh();list.scrollTop=0};
 const open=()=>{select('all');dialog.showModal();arrangeLabels()};
 for(const id of ['look','map'])$(id).addEventListener('click',()=>{state.keys.clear();state.player.target=null});
 $('map').onclick=open;$('close').onclick=()=>dialog.close();
 for(const el of [dialog,$('closet')])el.onclick=e=>{if(e.target===el)el.close()};
 window.addEventListener('keydown',e=>{
   if(document.querySelector('dialog[open]:not(#atlas):not(#closet)'))return;
   if(e.target.tagName==='INPUT'){e.stopImmediatePropagation();return}
   if(e.key.toLowerCase()==='m'&&!e.repeat&&!$('closet').open){
     if(dialog.open)dialog.close();else $('map').click()
   }
   if(dialog.open||$('closet').open)e.stopImmediatePropagation()
 },true)
 return atlas;
}
