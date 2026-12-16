// UTC arithmetic on date-only values avoids gaps when local clocks change.
const DAY=86400000;
export const seasonNames=['春','夏','秋','冬'];
export const two=n=>String(n).padStart(2,'0');
export const timeLabel=m=>two(Math.floor(m/60))+':'+two(Math.floor(m)%60);
export function localDay(now=new Date()){
 return Math.floor(Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())/DAY)
}
export function calendarDate(start,day){
 const d=new Date((start+day-1)*DAY),y=d.getUTCFullYear(),m=d.getUTCMonth(),date=d.getUTCDate();
 return {year:y,month:m+1,date,weekday:'日一二三四五六'[d.getUTCDay()],season:Math.floor((m+10)%12/3),
   leading:new Date(Date.UTC(y,m,1)).getUTCDay(),size:new Date(Date.UTC(y,m+1,0)).getUTCDate()}
}
export function modeFor(m){
 return m<330||m>=1200?'night':m<390||m>=1080?'dusk':'day'
}
export function period(m){
 return m<300?'深夜':m<390?'晨光':m<540?'清晨':m<690?'上午':m<780?'正午':m<1080?'午后':m<1200?'黄昏':m<1380?'夜晚':'深夜'
}
export function advance(s,seconds){
 const total=s.minute+seconds*2.4;
 s.day+=Math.floor(total/1440);
 s.minute=total%1440
}
export function paintSeason(canvas,season){
 const c=canvas.getContext('2d');
 const [sky,haze,far,near,leaf,lit,grass]=[
 ['#cb727d','#ffbd96','#b05a66','#7e4753','#f0939d','#ffdac1','#7a9159'],
 ['#487889','#e2bd86','#5a7074','#35505a','#42745a','#99ba61','#51764a'],
 ['#b75a43','#ffa858','#b6523a','#823a39','#ca5723','#ffb73e','#8d5d34'],
 ['#565688','#dbc2cc','#797493','#494061','#9b9bbd','#fff1da','#dbcdd3']
 ][season];
 const b=(x,y,w,h,k)=>{c.fillStyle=k;c.fillRect(x,y,w,h)};
 b(0,0,156,28,sky);b(0,7,156,21,haze);
 for(let y=0;y<3;y++)for(let x=y%2;x<156;x+=2)b(x,6+y,1,1,y===1?haze:sky);
 b(109,3,6,10,'#fff2b9');b(107,5,10,6,'#fff2b9');
 for(const [x,y] of [[53,5],[128,7],[83,10],[95,3]]){b(x,y,12,1,'#ffe5c6');b(x+4,y-1,4,1,'#ffe5c6')}
 for(let i=0;i<156;i+=2){const y=14+Math.floor(2*Math.sin(i*.23)+3*Math.sin(i*.1));b(i,y,2,15,far)}
 // A miniature stone facade for the calendar, independent of the campus canvas.
 b(0,22,156,6,near);b(92,15,37,10,near);b(90,14,40,2,near);b(93,12,34,2,far);
 b(105,9,11,16,near);b(103,10,15,2,near);b(106,8,9,2,near);
 b(110,5,1,4,near);b(111,5,4,2,'#d4504e');
 for(let i=0;i<9;i++)for(const y of [17,21])b(93+i*4,y,2,2,(i+y)%3?'#ffcb7a':far);
 for(let i=0;i<3;i++)b(107+i*3,12,1,5,'#ffe7a0');
 for(const x of [68,79,137,148]){
   const y=x%2?12:16;b(x,y,2,10,near);b(x-5,y-3,12,8,near);
   b(x-4,y-5,10,8,leaf);b(x-6,y-2,14,4,leaf);b(x-2,y-7,6,4,leaf);
   b(x-3,y-6,6,2,lit);b(x-5,y-3,4,2,lit);b(x+2,y,3,1,lit)
 }
 b(0,25,156,3,grass);b(100,25,22,3,haze);
 for(let x=1;x<156;x+=7)b(x,25+x%3,2,1,lit)
}