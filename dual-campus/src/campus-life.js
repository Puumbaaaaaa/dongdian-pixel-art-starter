import {lane} from './link-plan.js';
import {umbrella} from './weather.js';
import {passages,isWalkable,hash} from './world.js';

// 轴向小路使用同一份脚底碰撞。正值水平，负值向南。每次折返前有短暂停留。
export const lanes=[
 [8930,2048,730],[9022,2072,525],[8884,1650,-461],[9290,2125,95,'cat'],
 [8840,1462,1170,'bike'],[8860,1478,1040],[9220,829,590],[8440,3164,1230,'bike'],
 [7510,2510,880,'bike'],[7890,3532,1720,'bike'],[8502,3501,542],
 [8260,1358,169],[8470,1358,188],[8698,1358,135],[9000,2962,242],[9446,2962,330],
 [7690,1680,-580,'run'],[7430,1990,510,'run'],[2970,3020,730,'run'],
 [4110,2432,714,'bike'],[2645,1584,1370,'bike'],[4400,3502,620,'bike'],
 [4450,1980,-274],[4600,1970,-280],[4436,2223,156,'cat'],[4528,2778,-442],
 [4280,1420,484],[4240,2820,566],[4990,1904,230],[5540,1980,174],
 [714,2234,1530,'bike'],[1100,2214,740],[740,1458,44,'cat'],[1586,1870,88],
 [4246,2500,-246],[4798,2500,-253],[4528,3330,-174],[8717,3220,-236],
 [4394,1947,262],[4428,2001,178],[4512,1896,-105,'door']
];
export const groups=[
 [9238,2084,'沿着中间的门洞走，就到横廊啦。'],[9480,2068,'下课去三食堂？'],
 [4460,2140,'拍张照吧，主楼刚好在背后。'],[4558,1448,'下一节课在一教。'],
 [4458,2844,'从边上的柱廊能穿过去。'],[9466,2990,'西边台阶上去就是门厅。'],
 [8600,1370,'今天有刚出锅的饺子！'],[9470,1350,'走，去操场跑两圈。'],
 [4448,3442,'进门沿中轴走，就能看到石头楼。'],[8870,2040,'往北走，桥下能通。'],
 [4916,1958,'穿过月洞门是亭园，路对面能钓鱼。']
];
export function campusLife(){
 const api=window.NeepuCharacters100,frames=new Map();
 const passers=[-1,1].map((side,i)=>{
   const route=lane(side);
   return {route,pos:route.length*(i?.57:.26),dir:side,speed:i?43:49,steps:0}
 });
 const walkers=lanes.map(([x,y,span,type],i)=>{
   const length=Math.abs(span),pos=length*(.12+(hash(i,38)%75)/100);
   return {x,y,length,pos:type==='door'?87:pos,vertical:span<0,dir:type==='door'||i%2?-1:1,wait:0,steps:0,type,
     speed:type==='bike'?119:type==='cat'?23:type==='run'?100:36+hash(i,77)%22}
 });
 function sprite(id,dir,phase){
   const key=id+dir+phase;
   if(!frames.has(key)){
     const el=document.createElement('canvas');el.width=24;el.height=34;
     api.drawInGameSprite(el.getContext('2d'),12,30,api.CHARACTERS[id%100],dir,false,phase,'');
     frames.set(key,el)
   }
   return frames.get(key)
 }
 function person(c,id,dir,phase){
   c.fillStyle='#2d263655';c.fillRect(-7,-2,15,4);
   c.drawImage(sprite(id,dir,phase),-12,-30)
 }
 function cycle(c,id,d,s){
   c.scale(d,1);
   const line=(x,y,u,v,k)=>{c.fillStyle=k;const n=Math.max(Math.abs(x-u),Math.abs(y-v),1);for(let i=0;i<=n;i++)c.fillRect(Math.round(x+(u-x)*i/n),Math.round(y+(v-y)*i/n),2,2)};
   c.fillStyle='#22193256';c.fillRect(-17,-1,35,3);
   for(const x of [-11,11]){
     for(let j=0;j<4;j++){const a=s/6+j*Math.PI/2;line(x,-7,x+Math.round(5*Math.cos(a)),-7+Math.round(5*Math.sin(a)),'#c9c5bb')}
     for(let i=0;i<34;i++){const a=i*Math.PI/17;c.fillStyle='#302a37';c.fillRect(x+Math.round(6*Math.cos(a)),-7+Math.round(6*Math.sin(a)),2,2)}
   }
   for(const [x,y,u,v] of [[-11,-7,-4,-14],[-4,-14,0,-7],[-11,-7,0,-7],[0,-7,7,-14],[7,-14,-4,-14],[11,-7,6,-18]])line(x,y,u,v,'#376a6a');
   line(5,-18,9,-18,'#302739');
   c.drawImage(sprite(id,'right',0),0,0,24,24,-15,-37,24,24);
   line(-2,-18,6,-17,'#56435b');
   const x=Math.round(4*Math.cos(s/4)),y=-7+Math.round(3*Math.sin(s/4));
   line(-3,-14,x+3,-12,'#403146');line(x+3,-12,x,y,'#403146');line(x-1,y,x+2,y,'#d9c8aa')
 }
 function cat(c,d,t,step){
   c.scale(d,1);
   const r=(x,y,w,h,k)=>{c.fillStyle=k;c.fillRect(x,y,w,h)};
   r(-10,-1,20,3,'#2d23394a');
   const dark='#703a2c',fur='#d68742';
   r(-7,-9,14,8,dark);r(-6,-9,12,6,fur);r(-7,-8,2,3,dark);r(-3,-8,1,3,dark);
   r(-10,-9,5,2,fur);r(-11,-14,2,7,fur);r(-12,-16+Math.round(Math.sin(t*3)),3,3,'#fff2ce');
   r(2,-14,8,10,dark);r(3,-12,7,7,fur);r(5,-14,3,2,'#e7b169');r(7,-10,2,2,'#302835');r(7,-7,4,3,'#fff3ce');
   for(const a of [-5,4])r(a+(step%2?a<0?-1:1:0),-3,3,3,'#fff3ce')
 }
 return function animate(layerAt,c,state,dt,time,ox,oy,width,height){
   const p=state.player,night=state.mode==='night';
   const wx=state.weather;
   function cover(x,y,id){
     if(!wx.active||passages.some(l=>x>=l.x&&x<l.x+l.w&&y>=l.top&&y<l.y+l.h))return;
     const f=state.mode==='rain'?1:Math.min(1,Math.max(0,(7.35+(id%6)*.36-wx.elapsed)*2));
     if(f)umbrella(c,0,0,f,1+id%3)
   }
   function place(x,y,draw){
     const u=Math.round(x-ox),v=Math.round(y-oy);
     if(u< -80||u>width+80||v< -10||v>height+75)return;
     layerAt(x,y).push({sortY:y,draw(){
       c.save();c.translate(u,v);
       if(Math.abs(x-p.x)<17&&Math.abs(y-p.y)<22)c.globalAlpha=.4;
       draw();c.restore()
     }})
   }
   walkers.forEach((a,i)=>{
     if(night&&i%3===1||state.lake.playing&&i===28)return;
     if(a.type==='door'&&wx.rain>.3){
       if(a.pos<.1){a.wait=.65;a.dir=1}
       else {a.dir=-1;a.wait=0}
     }
     if(a.wait>0)a.wait-=dt;
     else{
       const delta=dt*a.speed*(a.type?1:1+.36*wx.rain);
       a.pos+=a.dir*delta;a.steps+=delta;
       if(a.pos>=a.length||a.pos<=0){
         a.pos=Math.max(0,Math.min(a.length,a.pos));a.dir*=-1;
         a.wait=a.type==='cat'?3:a.type==='bike'?0:.5+i%4*.45+(i===38?wx.rain*4:0)
       }
     }
     const x=a.x+(a.vertical?0:a.pos),y=a.y+(a.vertical?a.pos:0);
     place(x,y,()=>{
       const frame=a.wait>0?0:Math.floor(a.steps/10)%4;
       if(a.type==='cat')return cat(c,a.dir,time,frame);
       if(a.type==='bike')return cycle(c,i+10,a.dir,a.steps);
       const dir=a.vertical?a.dir>0?'down':'up':a.dir>0?'right':'left';
       if(wx.sun)wx.shadow(c,sprite(i*17+3,dir,frame),12,30,0,0);
       person(c,i*17+3,dir,frame);
       if(a.type!=='door'||a.pos>11)cover(x,y,i)
     })
   });
   // 连接路上的同学分别沿两边绕行，和玩家共用同一处花园。
   passers.forEach((a,i)=>{
     if(night&&i)return;
     const d=dt*a.speed*(1+.24*wx.rain);
     a.pos+=a.dir*d;a.steps+=d;
     if(a.pos<0||a.pos>a.route.length){
       a.pos=Math.min(a.route.length,Math.max(0,a.pos));a.dir*=-1
     }
     const {x,y,slope}=a.route.at(a.pos);
     place(x,y,()=>{
       const dir=Math.abs(slope)>1?(slope*a.dir>0?'down':'up'):(a.dir>0?'right':'left');
       const id=28+i*16,frame=Math.floor(a.steps/10)%4;
       if(wx.sun)wx.shadow(c,sprite(id,dir,frame),12,30,0,0);
       person(c,id,dir,frame);cover(x,y,id)
     })
   });
   groups.forEach(([x,y,text],i)=>{
     if(night&&i%2)return;
     const near=Math.hypot(p.x-x-12,p.y-y)<69;
     for(let j=0;j<2;j++)place(x+j*25,y,()=>{
       person(c,50+i*9+j*35,j?'left':'right',0);
       cover(x+j*25,y,i+j);
       if(wx.canopy)c.translate(0,-10);
       if(state.photo||state.lake.playing||j||state.passage||document.body.classList.contains('clear'))return;
       if(near){
         c.font='bold 12px "Microsoft YaHei",sans-serif';c.textAlign='center';
         const lines=[''];
         for(const ch of i===2&&wx.active?(wx.rain>.1?'雨小点儿了再走吧。':'快看，窗子里的晚霞！'):text){
           const last=lines.length-1;
           if(c.measureText(lines[last]+ch).width>width-24)lines.push(ch);
           else lines[last]+=ch
         }
         const w=Math.ceil(Math.max(...lines.map(s=>c.measureText(s).width)))+12;
         const extra=(lines.length-1)*15;
         const center=Math.round(Math.max(w/2+4,Math.min(width-w/2-4,x-ox+12))-(x-ox));
         c.fillStyle='#493125';c.fillRect(center-(w>>1)-2,-59-extra,w+4,23+extra);
         c.fillStyle='#fff0c8';c.fillRect(center-(w>>1),-57-extra,w,19+extra);c.fillRect(4,-38,5,4);
         c.fillStyle='#543520';lines.forEach((line,i)=>c.fillText(line,center,-43-extra+i*15))
       }else if((time+i*3)%9<2){
         c.fillStyle='#493125';c.fillRect(-4,-45,17,10);c.fillStyle='#fff2cd';c.fillRect(-3,-44,15,8);c.fillRect(0,-36,3,2);
         c.fillStyle='#69473b';for(let n=0;n<3;n++)c.fillRect(n*4,-41,2,2)
       }
     })
   });
   if(!night)for(const [x,y] of [[9322,2107],[9337,2116],[4564,2156],[5140,1940],[8538,1404],[8650,3478]]){
     if(!isWalkable(x,y))continue;
     const hop=Math.max(0,Math.sin(time*4+x)*3)|0;
     place(x,y,()=>{
       c.fillStyle='#35263655';c.fillRect(-5,0,10,2);c.translate(0,-hop);
       c.fillStyle='#40384a';c.fillRect(-5,-5,8,5);c.fillRect(1,-8,4,6);
       c.fillStyle='#acb3bc';c.fillRect(-4,-5,6,3);c.fillStyle='#e1a451';c.fillRect(5,-7,2,2)
     })
   }
 }
}
