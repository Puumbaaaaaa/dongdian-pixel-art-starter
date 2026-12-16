import {inXinGarden} from './world.js';
import {campusDays} from './campus-days.js';
const $=id=>document.getElementById(id);
const caption=(id,str)=>{const el=$(id);if(el.textContent!==str)el.textContent=str};
export function interfaceLayer(state,atlas,control){
 const tools=$('tools'),drawer=$('drawer'),radar=$('radar'),c=radar.getContext('2d');
 const w=radar.width,h=radar.height;
 let last=-1,key='';
 const days=campusDays(state,control,menu);
 function menu(open){
   if(open){days.fold();control.cancel();tools.scrollTop=0}
   tools.hidden=!open;drawer.setAttribute('aria-expanded',String(open))
 }
 function clean(){
   days.fold();menu(false);control.cancel();
   $('restore').hidden=!document.body.classList.toggle('clear')
 }
 $('walk-short').onclick=()=>{menu(false);$('lake-action').click()};
 drawer.onclick=()=>menu(tools.hidden);
 $('fold').onclick=()=>menu(false);
 $('hide').onclick=$('restore').onclick=clean;
 document.addEventListener('pointerdown',e=>{
   if(!tools.hidden&&!e.target.closest('#tools,#drawer')){
     menu(false);if(e.target.id==='game-canvas')e.stopPropagation()
   }
 },true);
 tools.addEventListener('click',e=>{
   if(e.target.closest('#games,#shoot,#journal'))menu(false)
 });
 window.addEventListener('keydown',e=>{
   if(e.ctrlKey||e.metaKey||e.altKey||document.querySelector('dialog[open]'))return;
   const k=e.key.toLowerCase();
   if(k==='escape'&&!e.repeat){
     e.preventDefault();
     if(days.expanded()){days.fold();return}
     if(document.body.classList.contains('clear'))clean();
     else{menu(tools.hidden);(tools.hidden?drawer:$('fold')).focus()}
   }else if(k==='h'&&!e.repeat)clean();
   else if(['p','e','f','m'].includes(k))menu(false)
 },true);
 function draw(p){
   const x=Math.round(p.x/3),y=Math.round(p.y/3),z=x+','+y+p.dir;
   if(key===z)return;key=z;
   c.fillStyle='#203932';c.fillRect(0,0,w,h);
   c.drawImage(atlas,x-w,y-h,w*2,h*2,0,0,w,h);
   c.fillStyle='#30213825';c.fillRect(0,0,w,h);
   c.save();c.translate(w/2,h/2);
   c.rotate(({up:0,left:-1,down:2,right:1})[p.dir]*Math.PI/2);
   c.beginPath();c.moveTo(0,-7);c.lineTo(5,5);c.lineTo(0,3);c.lineTo(-5,5);c.closePath();
   c.lineJoin='round';c.lineWidth=4;c.strokeStyle='#491d34';c.stroke();c.lineWidth=2;c.strokeStyle='#fff1c6';c.stroke();
   c.fillStyle='#ee573f';c.fill();c.restore()
 }
 return t=>{
   if(t-last<.09)return;last=t;
   if(document.querySelector('dialog[open]'))menu(false);
   const {player:p}=state;
   days.update(t);
   draw(p);
   $('lake-action').hidden=!state.lake.sitting&&!state.lake.traveling&&!state.lake.nearBench&&!inXinGarden(p.x,p.y);
   $('walk-short').hidden=!$('lake-action').hidden;
   caption('walk-short',$('lake-label').textContent);
 }
}
// Each stem is anchored in one of the stone building's two raised flowerbeds.
export function blossoms(c,ox,oy,wx){
 if(!wx.active||ox>4780||oy>1955||ox+c.canvas.width<4270||oy+c.canvas.height<1915)return;
 const s=wx.sun,t=wx.t;
 for(const side of [-1,1])for(let i=0;i<14;i++){
   const n=(i*17+side*5+97)%23;
   const open=Math.min(1,Math.max(0,(s-n*.018)*1.7));
   const x=4528+side*(157+4*i)-ox,y=1940-oy-n%4;
   const h=3+Math.floor(open*(4+n%5)),dx=Math.round(Math.sin(t*1.7+i*.42)*open);
   const dot=(x,y,w,h,k)=>{c.fillStyle=k;c.fillRect(x,y,w,h)};
   dot(x,y-h+2,1,h,'#35583a');dot(x+dx,y-h,1,3,'#658c38');
   dot(x-2,y-3,2,2,'#6c963d');dot(x+1,y-4,2,1,'#aec556');
   const u=x+dx,v=y-h;
   if(open<.4){dot(u-1,v,2,2,'#94ab4e');continue}
   const tone=['#ff9980','#ffca55','#ffedbd','#e89abc'][n%4];
   dot(u-1,v-1,3,2,tone);
   if(open>.76){dot(u-2,v,5,1,tone);dot(u-1,v+1,3,1,tone);dot(u,v-2,1,1,'#fff2c8')}
   dot(u,v,1,1,'#ffde6a')
 }
}