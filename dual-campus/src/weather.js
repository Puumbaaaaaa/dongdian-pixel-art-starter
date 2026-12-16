import {hash,water,grid,cols,isWalkable,passages} from './world.js';

const clamp=t=>Math.max(0,Math.min(1,t));
function ramp(a,b,x){const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
const TAU=Math.PI*2, stone='B144_stone_main';
const indoors=(x,y)=>passages.some(l=>x>=l.x&&x<l.x+l.w&&y>=l.top&&y<l.y+l.h);
const palettes=[
 ['#87272a','#cf3531','#ff653d','#ffb55d'],
 ['#26335b','#236095','#44abbe','#abf6df'],
 ['#694125','#d98429','#ffbd39','#fff1a2'],
 ['#40335e','#74549b','#bc8dc0','#ffe4de']
];
export function umbrella(c,x,y,f,id=0){
 if(f<.04)return;
 const [rim,dark,mid,bright]=palettes[id%4];
 c.save();c.translate(x,y);
 c.fillStyle='#412e36';c.fillRect(6,-31,2,18);
 c.fillStyle='#ffb866';c.fillRect(6,-29,1,16);
 c.translate(Math.round(6-6*f),-26); c.scale(.18+.82*f,1);
 const row=(color,l,t,w,h)=>{c.fillStyle=color;c.fillRect(l,t,w,h)};
 row('#32253d',0,-14,2,4);row(rim,-4,-11,9,1);
 for(const [i,r] of [4,8,11,13,15,16,17,18,18,19].entries()){
   row(rim,-r,i-10,2*r+1,1);row(dark,1-r,i-10,2*r-1,1);
   row(mid,1-r,i-10,r+Math.floor(i*.65),1);
   row(dark,Math.floor(-i*.78),i-10,1,1);
   row(bright,2-r,i-10,Math.max(1,Math.round((r-2)*.4)),1)
 }
 for(let j=-18;j<18;j+=9){row(rim,j,0,8,1);row(dark,j+1,-1,6,1)}
 row('#fff6d9',-12,-6,3,1);row('#fff6d9',-9,-8,3,1);row('#fff6d9',-15,-2,1,1);
 c.restore()
}
function ring(c,x,y,r,opacity){
 if(opacity<=.01)return;
 c.save();c.globalAlpha=opacity;
 c.beginPath();c.ellipse(x,y,r,r*.33,0,0,TAU);
 c.strokeStyle='#365074';c.lineWidth=1.5;c.stroke();
 c.translate(0,-1);c.beginPath();c.ellipse(x,y-1,r,r*.33,0,0,Math.PI*1.65);
 c.strokeStyle='#fffadd';c.lineWidth=1;c.stroke();c.restore()
}
const silhouettes=new WeakMap();
function silhouette(img){
 if(!silhouettes.has(img)){
   const a=document.createElement('canvas');a.width=img.width;a.height=img.height;
   const c=a.getContext('2d');c.drawImage(img,0,0);c.globalCompositeOperation='source-in';
   c.fillStyle='#222543';c.fillRect(0,0,a.width,a.height);
   silhouettes.set(img,a)
 }
 return silhouettes.get(img)
}
function halo(c,x,y,r,alpha){
 const g=c.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,'#ffedaf');g.addColorStop(.23,'#ffae51a8');g.addColorStop(1,'#ff6c1000');
 c.save();c.globalCompositeOperation='screen';c.globalAlpha=alpha;c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.restore()
}
// Authored pools in world coordinates. Scan lines double as the footprint collision mask.
function pool(x,y,rx,ry){
 const seed=hash(x,y),rows=[];
 for(let j=-ry;j<=ry;j++){
   const n=Math.sqrt(1-(j/ry)**2),wiggle=Math.sin(j*.43+seed)*.09+Math.sin(j*.16)*.13;
   const mid=x+Math.round(rx*wiggle)+hash(seed,j)%5-2;
   const a=Math.round(rx*n*(.87+.11*Math.sin(seed+j*.32)));
   const b=Math.round(rx*n*(.86+.14*Math.cos(seed+j*.48)));
   rows.push([mid-a,mid+b])
 }
 return {x,y,rx,ry,rows,seed}
}
const front=[
 [4519,1981,83,21],[4461,1996,33,7],[4594,1971,28,9],[4628,1966,9,3],
 [4547,2025,53,11],[4503,2033,27,6],[4441,1940,46,8],[4609,1948,22,4],
 [4438,2061,29,9],[4604,2081,37,10],[4525,2089,15,3],[4481,2008,8,2],
 [4480,1957,16,3],[4557,2062,9,2],[4614,2013,18,5],[4430,1984,9,3]
].map(p=>pool(...p));
const hits=(p,x,y)=>{
 const row=p.rows[Math.round(y)-p.y+p.ry];return !!row&&x>=row[0]&&x<=row[1]
};
function buildPools(){
 const all=[...front];
 for(let j=2;j<grid.length/cols;j+=3)for(let i=2;i<cols;i+=5){
   const h=hash(i,j),x=i*16+h%45,y=j*16+(h>>>12)%32;
   if(h%5<2||Math.abs(x-4528)<185&&y>=1880&&y<2115)continue;
   const rx=9+(h>>>19)%25,ry=3+(h>>>7)%7;
   if([[0,0],[-rx,0],[rx,0],[0,-ry],[0,ry]].every(([u,v])=>{
     const a=x+u,b=y+v,t=grid[(b>>4)*cols+(a>>4)];
     return t>=1&&t<=4&&isWalkable(a,b)&&!indoors(a,b)
   }))all.push(pool(x,y,rx,ry))
 }
 return all
}
export function weather(state,packs){
 const pools=buildPools(),waves=[];
 const wx={active:false,t:0,rain:0,sun:0,canopy:0,wet:false,step:false,waves,elapsed:0};
 let stride=0,ox,oy,w,h,near=[],lastMode,clock=0;
 const inView=(x,y,r)=>x>=ox-r&&y>=oy-r&&x<=ox+w+r&&y<=oy+h+r;
 function update(dt,distance,left,top,width,height){
   ox=left;oy=top;w=width;h=height;
   const m=state.mode,p=state.player;
   if(lastMode!==m){waves.length=0;stride=0;lastMode=m}
   wx.active=m==='rain'||m==='after';
   if(!wx.active){wx.rain=wx.sun=wx.canopy=0;wx.step=wx.wet=false;return}
   clock+=dt;wx.t=clock;
   if(m==='after'&&!wx.paused&&!document.hidden&&!document.querySelector('dialog[open]:not(#pond)'))wx.elapsed=Math.min(22,wx.elapsed+dt);
   const e=m==='rain'?0:wx.elapsed;
   wx.rain=1-ramp(2.6,8.5,e);
   wx.sun=ramp(6.5,20,e);
   wx.canopy=1-ramp(6.8,7.28,e);
   near=pools.filter(q=>inView(q.x,q.y,q.rx*1.3));
   for(let i=waves.length-1;i>=0;i--)if((waves[i].age+=dt)>.79)waves.splice(i,1);
   const wet=!state.passage&&near.some(q=>hits(q,p.x,p.y));
   stride+=distance;
   wx.step=wet&&distance>0&&(!wx.wet||stride>=(p.running?17:13));
   if(wx.step){
     stride=0;
     waves.push({x:Math.round(p.x)+(Math.floor(p.walkPhase)%2?3:-3),y:Math.round(p.y),age:0,fast:p.running})
   }
   wx.wet=wet;
 }
 function puddle(c,q){
   const {t,sun,rain}=wx,{x,y,rx,ry,rows,seed}=q;
   const building=packs[stone],mirror=Math.abs(x-4528)<170&&y>=1928&&y<2105;
   const light=4460+Math.round((y-1940)*.77+14*Math.sin(.29*t));
   for(let i=0;i<rows.length;i++){
     const [a,b]=rows[i],v=y-ry+i,len=b-a+1;
     const shift=Math.sin(t*2+v*.9+seed)+Math.cos(v*.44+t*2.6);
     let wake=0;
     for(const wave of waves){
       const d=Math.abs(v-wave.y)*2;
       if(Math.abs(x-wave.x)<rx+18&&d<22)wake+=Math.sin(d*.78-wave.age*27)*(1-wave.age/.8)*(1-d/22)*4
     }
     c.globalAlpha=.66;c.fillStyle='#465675';c.fillRect(a,v,len,2);
     c.globalAlpha=.68;c.fillStyle=shift>.5?'#92b9c3':'#85a6b9';c.fillRect(a,v,len,1);
     if(mirror){
       const sy=Math.round(191-(v-1920)*1.45+shift*(.37+rain*2.2)+wake);
       if(sy>=0&&sy<192){
         const sx=a-4336+Math.round(shift*(.4+rain*1.2)+wake);
         c.globalAlpha=.7;c.drawImage(building.body,sx,sy,len,1,a,v,len,1);
         const lit=Math.min(len,Math.floor(12+clamp((wx.elapsed-7)/10)*402-sx));
         if(lit>0){c.globalAlpha=.1+sun*.82;c.drawImage(building.glow,sx,sy,lit,1,a,v,lit,1)}
       }
     }
     const edge=hash(seed,v)%7;
     c.globalAlpha=.5;c.fillStyle='#deffff';c.fillRect(a,v,1+edge,1);
     if(edge<3)c.fillRect(b-edge-2,v,edge+3,1);
     if(edge%2===0){
       c.globalAlpha=.18+.18*Math.sin(t*2+i);c.fillRect(a+Math.floor(len*.23),v,Math.floor(len*.48),1)
     }
     if(sun>.01){
       const center=mirror?light:x+Math.round(Math.sin(seed)*rx*.3);
       const spread=Math.round((.7+shift*.28)*Math.min(rx,37));
       const u=Math.max(a,center-spread+edge),end=Math.min(b,center+spread+edge);
       if(end>u){
         c.globalAlpha=sun*(.35+.17*Math.sin(i*3+t*2));c.fillStyle='#ffae55';c.fillRect(u,v,end-u,1);
         const size=Math.floor((end-u)*(.27+.24*Math.cos(i*6+t*3+seed)));
         c.globalAlpha=sun*(.67+.31*Math.cos(t*3+i));c.fillStyle='#fff5ae';c.fillRect(u+Math.floor((end-u-size)*edge/7),v,size,1)
       }
     }
   }
   c.globalAlpha=1;
   for(let i=0;i<Math.ceil(rx/12);i++){
     const a=hash(seed,i),phase=(t*1.85+a%55/55)%1;
     const u=x+((a>>>9)%101-50)*rx*.014,v=y+(a%49-24)*ry*.022;
     if(rain>.04||i===0&&a%4===0)ring(c,u,v,phase*7,(1-phase)*(rain*.75+.12))
   }
 }
 function ground(c){
   const {sun,rain,t}=wx;
   c.save();c.translate(-ox,-oy);
   for(const q of near)puddle(c,q);
   // Lake highlights stay attached to the shoreline when the camera moves.
   for(let j=Math.floor(oy/7);j<=(oy+h)/7;j++){
     for(let i=Math.floor(ox/32);i<=(ox+w)/32;i++){
       const s=hash(i,j),x=i*32+s%29,y=j*7+s%6;
       if(!water(x,y)||!water(x+9,y)||!water(x-8,y)||!water(x,y+7)||!water(x,y-7))continue;
       const f=(1+Math.sin(t*2.7+s))*.5;
       const sheen=Math.pow(.5+.5*Math.cos((x-y*.42)/43+Math.sin(t*.28)*.23),4)*sun;
       c.fillStyle=sheen>.3?'#ffdf80':'#d2f4ef';c.globalAlpha=.14+sheen*.75*f;
       c.fillRect(x-6,y,5+Math.round(9*f),1);c.fillRect(x-3,y+2,4,1);
       c.globalAlpha=1;
       if(s%3===0)ring(c,x,y,7*f,rain*.6*(1-f))
     }
   }
   for(const {x,y,age,fast} of waves){
     const p=age/.79;ring(c,x,y,2+p*(fast?25:17),1-p);
     if(p>.2)ring(c,x,y,1+(p-.2)*12,.8*(1-p));
     c.fillStyle='#e6ffff';c.globalAlpha=1-p;
     if(p<.48)for(let k=-3;k<=3;k++)if(k){
       const f=p*2.1;c.fillRect(Math.round(x+k*(1+f*5)),Math.round(y-(fast?14:8)*f*(1-f)*4+Math.abs(k)),2,2)
     }
   }
   c.restore()
 }
 function shadow(c,img,ax,ay,x,y,tree=false){
   if(wx.sun<.015)return;
   const wind=tree?Math.sin(clock*1.4+x*.03)*.027:0;
   c.save();c.translate(x,y);
   c.transform(1,0,-.68-wx.sun*.75-wind,-.26-.13*wx.sun,0,0);
   c.globalAlpha=(tree?.27:.38)*wx.sun;
   c.drawImage(silhouette(img),-ax,-ay);c.restore()
 }
 function foliage(c,img,x,y,tr){
   const f=Math.sin(tr.x*.036+tr.y*.013+clock*1.85)+.5*Math.sin(clock*3.1+tr.y);
   const wind=(1.38+.8*wx.rain)*f,step=Math.ceil(img.height/5);
   for(let j=0;j<img.height;j+=step){
     const hh=Math.min(step,img.height-j),offset=Math.round(wind*(1-j/img.height)**2);
     c.drawImage(img,0,j,img.width,hh,x+offset,y+j,img.width,hh)
   }
 }
 function facade(c,b,pack,x,y){
   const {sun,t,rain}=wx;
   c.save();c.translate(x,y);
   if(b.spriteKey!==stone){
     c.globalAlpha=.07+.38*sun;c.drawImage(pack.glow,0,0);c.restore();return
   }
   const sweep=clamp((wx.elapsed-7)/10);
   const front=12+sweep*402;
   c.globalCompositeOperation='screen';
   c.globalAlpha=.12;c.drawImage(pack.glow,0,0);
   if(sun>0){
     const reach=Math.floor(front);
     c.globalAlpha=.57*ramp(0,.3,sun);c.drawImage(pack.glow,0,0,reach,192,0,0,reach,192);
     const windows=[42,64,86,108,130,172,192,212,254,276,298,320,342];
     for(const [i,u] of windows.entries()){
       const central=i>=5&&i<=7, v=central?90:98;
       const glint=Math.exp(-(((u-front)/29)**2))*.87+
         (.26+.17*Math.sin(t*1.17+u*.05))*sun;
       const phase=Math.min(1,glint)*ramp(u-29,u+6,front);
       halo(c,u,v+10,central?37:26,phase);
       c.globalAlpha=phase;c.fillStyle='#ffce68';
       for(const off of [-5,1]){
         c.fillRect(u+off,v,4,central?25:18);
         c.fillStyle='#fff2a7';c.fillRect(u+off,v+2,2,central?15:10)
       }
       if(phase>.48){
         c.fillStyle='#fff3ba';c.fillRect(u-11,v+5,22,1);c.fillRect(u-4,v+2,1,7)
       }
     }
     c.globalAlpha=sun*.82;c.fillStyle='#ffe29c';
     for(const [u,v,len] of [[26,84,116],[144,66,18],[167,46,48],[222,66,17],[244,84,112],[161,128,62],[160,166,46],[159,173,38],[157,181,49],[155,187,41]]){
       c.fillRect(u,v,len,1)
     }
     for(const x of [151,233])halo(c,x,156,22,.56*sun)
   }
   c.restore()
 }
 function sky(c,visible){
   const {sun,rain,t}=wx;
   c.save();
   c.globalCompositeOperation='multiply';c.fillStyle=rain>.3?'#819abc':'#929cc0';c.globalAlpha=.8-.27*sun;c.fillRect(0,0,w,h);
   c.globalCompositeOperation='source-over';c.fillStyle='#536c93';c.globalAlpha=.06+.12*rain;c.fillRect(0,0,w,h);
   if(sun>.001){
     // Broad gaps and narrow streaks follow a world-anchored diagonal, with a slow cloud drift.
     const k=1.24,drift=Math.sin(t*.23)*22,base=4485-ox-(1820-oy)*k+drift;
     const v=c.createLinearGradient(base-310,0,base-310+620/(1+k*k),-620*k/(1+k*k));
     const stops=[[0,'#9f7978'],[.18,'#c67d68'],[.36,'#ffbe62'],[.59,'#ffc86a'],[.75,'#df8c57'],[1,'#977e83']];
     for(const [f,col] of stops)v.addColorStop(f,col);
     c.globalCompositeOperation='overlay';c.globalAlpha=.77*sun;c.fillStyle=v;c.fillRect(0,0,w,h);
     c.globalCompositeOperation='screen';
     const wash=c.createRadialGradient(0,0,8,0,0,Math.max(w*.86,h));
     wash.addColorStop(0,'#fff3ad');wash.addColorStop(.46,'#ffac4f80');wash.addColorStop(1,'#ff715000');
     c.globalAlpha=.4*sun;c.fillStyle=wash;c.fillRect(0,0,w,h);
     for(let i=Math.floor((-base-k*h)/510)-1;i<(w-base)/510+1;i++){
       for(const [d,b,a] of [[-144,47,.085],[-74,18,.086],[-54,116,.18],[78,29,.09],[115,8,.074],[166,67,.065]]){
         const start=base+d+i*510+Math.sin(d+t*.4)*5;
         const g=c.createLinearGradient(start,0,start+b/(1+k*k),-b*k/(1+k*k));
         g.addColorStop(0,'#ffbe5c00');g.addColorStop(.18,'#ffe091');g.addColorStop(.65,'#ffda7a');g.addColorStop(1,'#ffc95a00');
         c.fillStyle=g;c.globalAlpha=sun*a;c.fillRect(Math.max(0,start),0,Math.min(w,k*h+b+2),h)
       }
     }
     c.globalCompositeOperation='source-over';
     for(let i=0;i<w*h/6100;i++){
       const a=hash(i,127),x=(a%2901+t*9-ox%w+w+Math.sin(t+a)*5)%w,y=((a>>>7)%1747-oy%h+h*2-t*3%h+Math.sin(t*.7+i)*6)%h;
       c.fillStyle='#fff7ad';c.globalAlpha=sun*(.46+.44*Math.sin(t*2+i));c.fillRect(x|0,y|0,i%3?1:2,1)
     }
   }
   c.globalCompositeOperation='source-over';
   if(sun>.55){
     // Small swifts bank over the plaza after the rain.
     for(let i=0;i<4;i++){
       const flight=(t+i*.34)%32, x=Math.round(3750+flight*44-ox),y=Math.round(1830-flight*6+Math.sin(t*.95+i)*7+i*9-oy);
       if(x<0||x>w||y<0||y>h)continue;
       const wing=Math.round(Math.sin(t*12+i)*2);
       c.globalAlpha=.77*ramp(.55,.83,sun);c.fillStyle='#413145';
       c.fillRect(x-1,y,3,2);c.fillRect(x-3,y+Math.sign(wing),2,1);c.fillRect(x+2,y+Math.sign(wing),2,1);
       c.fillRect(x-5,y+wing,2,1);c.fillRect(x+4,y+wing,2,1)
     }
   }
   if(rain>0){
     c.save();
     for(const lane of visible){
       c.beginPath();c.rect(0,0,w,h);
       c.rect(lane.x-ox,lane.top-oy-30,lane.w,lane.y+lane.h-lane.top+30);
       c.clip('evenodd')
     }
     c.strokeStyle='#d6f4ff';c.lineWidth=1;
     for(let j=0;j<3;j++){
       c.globalAlpha=(.24+j*.13)*Math.sqrt(rain);c.beginPath();
       for(let i=0;i<Math.min(850,w*h/2950)*rain;i++){
         const a=hash(i,47+j),v=t*(193+j*88+a%31);
         const x=Math.floor((a%65536+v*.22-ox%w+w)%w),y=Math.floor(((a>>>12)+v-oy%h+h)%h);
         c.moveTo(x,y);c.lineTo(x+1+j,y+5+j*4)
       }
       c.stroke()
     }
     c.restore()
   }
   // Runoff outlasts the shower at the two outer cornices.
   c.fillStyle='#d8efff';
   if(inView(4528,1860,230)){
     for(const [i,x] of [4356,4370,4479,4578,4687,4701].entries()){
       const a=(t*.87+i*.39)%1,opacity=1-ramp(7,19,state.mode==='rain'?0:wx.elapsed);
       c.globalAlpha=.85*opacity;
       if(a<.65)c.fillRect(x-ox,1814-oy+Math.round(118*(a/.65)**2),1,1+Math.floor(a*10));
       else ring(c,x-ox,1933-oy,(a-.65)*20,opacity*(1-a)*2.5)
     }
   }
   c.restore()
 }
 // 场景和脚步共用真实水洼轮廓，干地无波纹。
 function stir(x,y){
   if(!wx.active||!near.some(q=>hits(q,x,y)))return false;
   if(waves.length<32)waves.push({x:Math.round(x),y:Math.round(y),age:0,fast:false});
   return true
 }
 return Object.assign(wx,{update,ground,shadow,sky,facade,foliage,stir})
}

