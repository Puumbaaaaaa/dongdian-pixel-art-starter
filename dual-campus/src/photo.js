import {postcard} from './postcard.js';
const $=id=>document.getElementById(id);
const walks=[
 ['石楼听雨','石头楼 · 阵雨','stone-plaza','rain',0],
 ['金窗倒影','石头楼 · 夕照','stone-plaza','after',18],
 ['湖畔晚晴','芯园 · 夕照','xin-garden','after',22]
];
export function photoWalk(state,canvas,jump,cue){
 const wx=state.weather,album=$('album'),slider=$('moment'),pause=$('freeze');
 const phase=()=>wx.elapsed<4?'檐下雨':wx.elapsed<8?'雨渐歇':wx.elapsed<12?'云隙光':wx.elapsed<17?'窗含金':'落日暖';
 const key='ddg.sunshower.prints.v1';
 let prints={},stored=true;
 try{prints=JSON.parse(localStorage.getItem(key))||{}}catch{stored=false}
 function update(){
   const after=state.mode==='after';
   $('sequence').hidden=!after;
   if(!after)return;
   if(Math.abs(Number(slider.value)-wx.elapsed)>.049)slider.value=wx.elapsed;
   const text=phase(),end=wx.elapsed>=22,mark=end?'↻':wx.paused?'▶':'Ⅱ';
   if($('phase').textContent!==text)$('phase').textContent=text;
   if(pause.textContent!==mark){
     pause.textContent=mark;pause.setAttribute('aria-label',end?'重播天气':wx.paused?'继续天气':'暂停天气')
   }
 }
 slider.oninput=()=>{wx.elapsed=+slider.value;wx.paused=true};
 slider.onchange=()=>slider.blur();
 pause.onclick=()=>{if(wx.elapsed>=22){wx.elapsed=0;wx.paused=false}else wx.paused=!wx.paused};
 $('gold').onclick=()=>{wx.elapsed=22;wx.paused=false;slider.value=22};
 function open(){
   const slots=$('prints');slots.replaceChildren();
   let count=0;
   for(const [i,[name,tip,zone,mode,second]] of walks.entries()){
     const b=document.createElement('button'),img=document.createElement('div'),hint=document.createElement('small');
     b.className='paper';hint.textContent=tip;
     if(typeof prints[i]==='string'&&prints[i].startsWith('data:image/png;base64,')){
       img.style.backgroundImage='url('+prints[i]+')';count++
     }else img.textContent='＋';
     b.append(img,name,hint);b.onclick=()=>{
       album.close();jump(zone);window.__dongdianV2.setMode(mode);wx.elapsed=second;slider.value=second
     };
     slots.append(b)
   }
   $('albumNote').textContent='已拍 '+count+' / 3　点卡片前往取景，按 P 拍照。'+(stored?'缩略图保存在本机浏览器。':'缩略图仅本次有效。')+'原图请单独保存。';
   state.keys.clear();album.showModal()
 }
 function shoot(){
   if(!document.querySelector('dialog[open]'))state.photo=true
 }
 $('shoot').onclick=shoot;$('journal').onclick=open;
 $('closeAlbum').onclick=()=>album.close();
 album.onclick=e=>{if(e.target===album)album.close()};
 window.addEventListener('keydown',e=>{
   if(album.open){e.stopImmediatePropagation();return}
   if(e.key.toLowerCase()==='p'&&!e.repeat&&!e.ctrlKey&&!e.metaKey)shoot()
 },true);
 function capture(){
   state.photo=false;
   const zone=state.activeLandmark;
   const label=$('hud-zone').textContent+' · '+(state.mode==='after'?phase():document.querySelector('button[data-mode].active').ariaLabel);
   const dst=document.createElement('canvas'),z=state.zoom;
   dst.width=canvas.width*z;dst.height=canvas.height*z;
   const c=dst.getContext('2d');c.imageSmoothingEnabled=false;c.drawImage(canvas,0,0,dst.width,dst.height);
   const uri=dst.toDataURL('image/png');
   $('print').src=$('savePhoto').href=uri;$('savePhoto').download='东电谷-'+label+'.png';
   const card=$('saveCard'),earned=state.activeLandmark==='xin-garden'&&state.lake.mask===63&&state.lake.sitting;
   card.hidden=!earned;
   if(earned)card.href=postcard(dst);
   $('proof').hidden=false;$('caption').textContent=earned?'芯园 · 净湖留念':label;
   const id=walks.findIndex(([, ,loc,mode])=>loc===zone&&(mode==='rain'?wx.rain>.35:wx.sun>.73));
   if(id>=0){
     dst.width=240;dst.height=135;
     const k=Math.max(240/canvas.width,135/canvas.height);
     c.drawImage(canvas,(240-canvas.width*k)/2,(135-canvas.height*k)/2,canvas.width*k,canvas.height*k);
     prints[id]=dst.toDataURL();
     try{localStorage.setItem(key,JSON.stringify(prints))}catch{stored=false}
   }
   cue([659,988]);open()
 }
 return {update,capture}
}

