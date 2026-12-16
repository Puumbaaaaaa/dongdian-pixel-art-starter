import {calendarDate,localDay,modeFor,period,timeLabel,advance,paintSeason,seasonNames} from './calendar-model.js';
import {studentCard} from './student-card.js';
const $=id=>document.getElementById(id);
const say=(id,s)=>{if($(id).textContent!==s)$(id).textContent=s};
const key='ddg.days.v1',times={day:720,rain:940,dusk:1120,night:1260,snow:540};
const inRange=(n,min,max)=>Number.isFinite(n)&&n>=min&&n<=max;
const clipTime=e=>1082-(22-e)*2.4;
function load(){
 let v={};
 try{v=JSON.parse(localStorage.getItem(key))||{}}catch{}
 return {
   start:Number.isInteger(v.start)&&inRange(v.start,0,100000)?v.start:localDay(),
   day:Number.isInteger(v.day)&&inRange(v.day,1,9999999)?v.day:1,
   minute:inRange(v.minute,0,1439.99999)?v.minute:clipTime(0),
   auto:v.auto!==false,mode:['after','day','dusk','night','rain','snow'].includes(v.mode)?v.mode:'after',
   progress:inRange(v.progress,0,22)?v.progress:0,held:v.held===true,
   pace:[.7,1,1.2].includes(v.pace)?v.pace:1,volume:inRange(v.volume,0,100)?v.volume:90
 }
}
export function campusDays(state,control,menu){
 const s=load(),wx=state.weather,range=$('hours'),hint=$('campus-hint');
 const light=$('light-panel'),month=$('month-panel'),time=$('sky-toggle'),date=$('date-tab');
 const lamps=document.querySelectorAll('.time-flow'),speeds=document.querySelectorAll('[data-pace]');
 let lastTip='',shownAt=-100;
 let current=null,last=0,lastSave=0,lastDay=0,mark='',phase='',place='',icon='',lastClip=-1,expiry=0,offer='';
 const setMode=m=>window.__dongdianV2.setMode(m);
 function save(){
   s.mode=state.mode;s.progress=wx.elapsed;s.held=!!wx.paused;
   try{localStorage.setItem(key,JSON.stringify(s));$('save-warning').hidden=true}
   catch{$('save-warning').hidden=false}
 }
 // Called after the game has finished binding its weather controls.
 function restore(){
   if(s.mode!=='after')setMode(s.mode);
   wx.elapsed=s.progress;wx.paused=s.held;
   lastClip=s.mode==='after'?wx.elapsed:-1;
   state.pace=s.pace;
   $('loudness').value=s.volume;
   say('loudness-text',s.volume+'%');paceStyle()
 }
 function fold(){
   current=null;light.hidden=month.hidden=true;
   time.setAttribute('aria-expanded','false');date.setAttribute('aria-expanded','false');
   document.body.classList.remove('light-open','month-open');
   
 }
 function toggle(panel){
   const closing=panel===current;
   fold();menu(false);
   if(closing)return;
   control.cancel();hint.hidden=true;current=panel;panel.hidden=false;panel.scrollTop=0;
   (panel===light?time:date).setAttribute('aria-expanded','true');
   document.body.classList.add(panel===light?'light-open':'month-open');
   paint()
 }
 time.onclick=()=>toggle(light);date.onclick=()=>toggle(month);$('open-light').onclick=()=>toggle(light);
 for(const b of document.querySelectorAll('[data-dismiss]'))b.onclick=fold;
 document.addEventListener('pointerdown',e=>{
   if(current&&!e.target.closest('.fly,#sky-toggle,#date-tab')){
     fold();if(e.target.id==='game-canvas')e.stopPropagation()
   }
 },true);
 const foldAll=()=>{fold();menu(false)};
 studentCard(state,control,foldAll);
 // Indoor time advances only on actions. Preserve the campus clock and weather controls.
 state.dormClock={
   read:()=>({day:s.day,minute:s.minute,date:calendarDate(s.start,s.day)}),
   prepare:foldAll,
   spend(minutes,overnight=false){
     if(overnight){s.day++;pick('day',420,true);return}
     const total=s.minute+minutes,minute=total%1440;
     s.day+=Math.floor(total/1440);
     const fixedWeather=!s.auto&&['rain','snow'].includes(state.mode);
     pick(fixedWeather?state.mode:modeFor(minute),minute,s.auto)
   }
 };
 window.addEventListener('keydown',e=>{
   if(e.target===range&&e.key==='Escape'){fold();time.focus();e.preventDefault();return}
   if(current&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&e.target.tagName!=='INPUT'&&['w','a','s','d','arrowleft','arrowright','arrowup','arrowdown','m','f','p','e','h'].includes(e.key.toLowerCase()))fold()
 },true);
 $('preferences').ontoggle=()=>{
   if($('preferences').open&&$('tools').scrollHeight>$('tools').clientHeight)$('tools').scrollTop=$('tools').scrollHeight
 };
 const paceStyle=()=>{for(const b of speeds)b.setAttribute('aria-pressed',String(+b.dataset.pace===s.pace))};
 for(const b of speeds)b.onclick=()=>{state.pace=s.pace=+b.dataset.pace;paceStyle();save()};
 $('loudness').addEventListener('input',e=>{s.volume=+e.target.value;say('loudness-text',s.volume+'%')});
 $('loudness').addEventListener('change',save);
 function pick(m,minute,auto){
   if(state.mode!==m)setMode(m);
   s.minute=minute;s.mode=m;s.auto=auto;lastClip=m==='after'?wx.elapsed:-1;
   paint();save()
 }
 function followClock(){
   if(state.mode==='after'&&s.minute>=1082&&s.minute<1125)return;
   const m=modeFor(s.minute);
   if(m!==state.mode){setMode(m);s.mode=m;lastClip=-1}
 }
 function toggleFlow(){
   if(state.mode==='after'&&wx.elapsed<22){
     wx.paused=!wx.paused;s.auto=!wx.paused
   }else{
     s.auto=!s.auto;
     if(s.auto){wx.paused=false;followClock()}
   }
   paint();save()
 }
 for(const b of lamps)b.onclick=toggleFlow;
 range.oninput=()=>{
   const m=+range.value;pick(modeFor(m),m,false)
 };
 range.onchange=()=>range.blur();
 light.querySelector('nav').addEventListener('click',e=>{
   const m=e.target.closest('[data-mode]')?.dataset.mode;
   if(!m)return;
   pick(m,m==='after'?clipTime(0):times[m],m==='after')
 });
 function clipChange(){
   s.minute=clipTime(wx.elapsed);s.auto=!wx.paused;lastClip=wx.elapsed;s.mode='after';paint();save()
 }
 $('freeze').addEventListener('click',clipChange);
 $('gold').addEventListener('click',clipChange);
 $('moment').addEventListener('input',clipChange);
 $('next-day').onclick=()=>{s.day+=1;paint();save()};
 function calendar(){
   const d=calendarDate(s.start,s.day),season=seasonNames[d.season],grid=$('month-grid');
   lastDay=s.day;state.campusDay=s.day;
   say('date-label',d.month+'月'+d.date+'日');say('dow','周'+d.weekday);
   say('season',season);say('day-count','第'+s.day+'天');
   date.dataset.season=d.season;
   date.setAttribute('aria-label','校园日历，'+d.month+'月'+d.date+'日，周'+d.weekday+'，'+season+'季，第'+s.day+'天');
   say('month-title',d.year+'年 '+d.month+'月　·　第'+s.day+'天');
   say('month-mood',['春日','盛夏','金秋','冬日'][d.season]+'东电');
   paintSeason($('season-art'),d.season);
   grid.replaceChildren();
   for(const ch of '日一二三四五六'){
     const head=document.createElement('small');head.textContent=ch;grid.append(head)
   }
   for(let k=1;k<=d.size;k++){
     const item=document.createElement('span');item.textContent=k;
     if(k===1)item.style.gridColumnStart=String(d.leading+1);
     if(k===d.date)item.setAttribute('aria-current','date');
     grid.append(item)
   }
 }
 function localLine(){
   const id=state.activeLandmark,mode=state.mode;
   if(mode==='snow')return id==='xin-garden'?'芯园结冰了。等雪化了，再一起捞漂浮物。':'下雪了，去石头楼前留一张冬日合影吧。';
   if(state.passage&&wx.rain>.15)return '雨落在廊檐上。走出去听听，声音有些不同。';
   if(id==='ting')return '穿过月洞门，横路对面就是芯园。';
   if(id==='xin-garden'){
     if(wx.rain>.1)return '听，雨点正敲在芯园的水面上。';
     if(state.lake.mask===63)return '湖水清了。去长椅上拍张明信片吧。';
     if(mode==='night'||mode==='dusk')return '晚风吹过芯园，岸边还可以钓鱼。';
     return '湖面上有漂浮物，去南岸石阶看看。'
   }
   if(id.includes('track'))return '跑道就在脚下。来一场百米冲刺吧。';
   if(id==='stone-plaza'&&mode==='after'){
     if(wx.sun>.7)return '雨停了。石头楼的窗光落进了水里。';
     if(wx.rain>.15)return '雨落在石阶上，檐下正好避一避。';
     return '云缝透出光了。看看窗下的花坛。'
   }
   if(mode==='rain')return '下雨了。沿着连廊走，听听檐下的雨。';
   if(mode==='night')return '校园亮灯了，去芯园看看夜色吧。';
   if(mode==='dusk'||wx.sun>.7)return '天边还有一抹金色。石头楼前正适合拍照。';
   if(s.minute<540)return '清晨的校园很安静，沿着林荫路散散步吧。';
   return ['春风正好，去芯园看一看睡莲吧。','午后有些热，去树荫下歇一歇吧。','秋光正好，听听树梢的动静。','今天适合在石头楼前晒晒太阳。'][calendarDate(s.start,s.day).season]
 }
 function paint(){
   if(s.day!==lastDay)calendar();
   const m=state.mode,after=m==='after',stamp=timeLabel(s.minute);
   const phaseName=after?(wx.rain>.15?'阵雨':wx.sun>.7?'夕照':'雨歇'):m==='rain'?'阵雨':m==='snow'?'大雪':period(s.minute);
   const sky=after?(wx.rain>.15?'rain':wx.sun>.7?'dusk':'after'):m;
   if(icon!==sky){
     icon=sky;$('sky').replaceChildren(document.querySelector('[data-mode="'+sky+'"] svg').cloneNode(true))
   }
   say('clock',stamp);say('sky-text',phaseName);say('daytime',stamp+' · '+phaseName);
   if(+range.value!==Math.floor(s.minute))range.value=Math.floor(s.minute);
   range.setAttribute('aria-valuetext',stamp);
   const running=after&&wx.elapsed<22?!wx.paused:s.auto;
   for(const b of lamps){
     const text=running?'Ⅱ 暂停走时':'▶ 自动走时';
     if(b.textContent!==text){b.textContent=text;b.setAttribute('aria-pressed',String(running))}
   }
   say('clock-note',running?'自动走时 · 游戏内一天约 10 分钟':'已定格 · 拖动上方滑杆可切换时段');
   const line=localLine();say('daily-line',line);
   const newPlace=state.passage||state.activeLandmark;
   const tag=m+'|'+phaseName+'|'+s.day;
   if(tag!==phase||newPlace!==place){
     const greet=phase!==''&&(tag!==phase||line!==lastTip||last-shownAt>40);
     if(greet&&(!after||phaseName!=='雨歇'||newPlace!==place)){
       offer=line;mark=last
     }else{offer=''}
     place=newPlace;phase=tag;
     hint.hidden=true
   }
 }
 function cues(t){
   const blocked=current||!$('tools').hidden||document.querySelector('dialog[open]')||state.photo||state.lake.sitting||document.body.classList.contains('clear');
   const busy=blocked||state.player.moving||state.player.target||!$('lake-note').hidden;
   if(busy||t>expiry)hint.hidden=true;
   if(offer&&t-mark>9)offer='';
   if(!busy&&offer&&t>mark+.55&&innerHeight>445){
     hint.textContent=offer;lastTip=offer;shownAt=t;hint.hidden=false;expiry=t+3.8;offer=''
   }
 }
 function update(t){
   const delta=last?Math.min(t-last,.45):0;last=t;
   const paused=document.hidden||!!document.querySelector('dialog[open]');
   if(paused&&current)fold();
   if(s.mode!==state.mode){
     s.mode=state.mode;s.auto=state.mode==='after';lastClip=-1;
     if(!s.auto)s.minute=times[s.mode]
   }
   if(state.mode==='after'&&(wx.elapsed!==lastClip||wx.elapsed<22)){
     s.minute=clipTime(wx.elapsed);lastClip=wx.elapsed;
     if(wx.elapsed<22)s.auto=!wx.paused
   }else if(!paused&&s.auto){
     advance(s,delta);followClock()
   }
   const changedDay=s.day!==lastDay;
   paint();cues(t);
   if(changedDay||t-lastSave>=8){lastSave=t;save()}
 }
 document.addEventListener('visibilitychange',()=>{last=0;if(document.hidden)save()});
 window.addEventListener('pagehide',save);
 queueMicrotask(restore);
 return {update,fold,expanded:()=>!!current}
}