// 东、西正门。尺寸按两张 720 云下视图估算，立面使用学校正门照片校准。
import {hash} from './world.js';

function tools(c){
 const r=(x,y,w,h,k)=>{c.fillStyle=k;c.fillRect(Math.round(x),Math.round(y),w,h)};
 function oval(x,y,a,b,k){
   for(let j=-b;j<=b;j++){let d=Math.round(a*Math.sqrt(1-j*j/(b*b)));r(x-d,y+j,2*d+1,1,k)}
 }
 function line(x,y,u,v,k,n=1){
   const len=Math.max(1,Math.abs(x-u),Math.abs(y-v));
   for(let i=0;i<=len;i++)r(x+(u-x)*i/len,y+(v-y)*i/len,n,n,k)
 }
 function dots(x,y,w,h,n,light,dark){
   for(let i=0;i<n;i++){const d=hash(i+362,x+y);r(x+d%w,y+(d>>>8)%h,1+(d%9===0),1,i%2?light:dark)}
 }
 return {r,oval,line,dots}
}

export function gateStreets(c,snow,visible){
 const {r,line,dots}=tools(c);
 const white=snow?'#d7e2ea':'#efe8d9',gold=snow?'#d5c59d':'#eab951';
 function arrow(x,y,s){
   r(x-1,y-7,3,15,white);
   for(let i=0;i<=7;i++){const a=Math.floor(i*.65);r(x-a,y+s*(11-i),a*2+1,1,white)}
 }
 // 校外人行道和两校区共用的沿街道路。
 if(visible(2576,3408,7642,208)){
   const paving=snow?'#d4e3ed':'#b4aca0';
   r(2576,3408,7642,208,paving);
   for(let x=2576;x<10218;x+=160){
     if(!visible(x,3408,160,208))continue;
     const len=Math.min(160,10218-x);
     for(let j=0;j<208;j+=10)if(j<80||j>=180){
       r(x,3408+j,len,1,'#50455355');
       for(let i=j%20;i<len;i+=20)r(x+i,3409+j,1,9,'#4a41544a')
     }
     for(const y of [3483,3584]){
       r(x,y,len,5,'#676373');r(x,y,len,2,white);
       for(let i=0;i<len;i+=16)r(x+i,y,1,3,'#7a7170')
     }
     r(x,3488,len,96,snow?'#9cabb6':'#555966');
     for(let i=0;i<160;i+=40)if(i+17<len)for(const y of [3511,3559])r(x+i,y,17,1,white);
     for(const y of [3533,3537])r(x,y,len,1,gold);
     for(const y of [3490,3580])r(x,y,len,2,'#ece5d4');
     dots(x,3488,len,96,460,'#fff8e51b','#19203626');
     if(len>140){
       r(x+110,3489,18,5,'#303541');
       for(let k=1;k<18;k+=3)r(x+110+k,3490,1,3,'#797c7e')
     }
   }
 }
 for(const east of [true,false]){
   const x=east?8614:4528,y=3406;
   if(!visible(x-350,y-430,700,650))continue;
   c.save();c.translate(x,y);
   const asphalt=snow?'#9daebd':'#686870',w=east?166:195;
   r(-w,-214,2*w,260,asphalt);
   r(-w,-214,2,193,white);r(w-2,-214,2,193,white);
   if(east){
     for(let j=0;j<98;j++){
       const n=75-Math.round(Math.pow(Math.max(j-76,0)/22,2)*20);
       r(-n-2,-216+j,n*2+4,1,white);r(-n,-216+j,n*2,1,snow?'#d4e0e9':'#708e42')
     }
     dots(-70,-213,140,90,1300,'#fffa9d42','#1e431a4a');
     r(-59,-119,118,2,white);
     for(const s of [-1,1]){
       const v=127*s;
       r(v,-201,1,182,gold);
       for(const i of [-18,18])for(const j of [-174,-37])arrow(v+i,j,i<0?1:-1);
       for(let i=0;i<12;i++)r(v-17+i*3,-69,3,3,i%2?'#39363d':gold);
       r(v-2,-75,5,15,'#333445');r(v-1,-75,3,12,'#eac064');
       for(let j=0;j<4;j++)r(v-1,-84+j*3,2,3,j%2?'#fff5d9':'#d75b46')
     }
   }else{
     for(const s of [-1,1]){
       r(s*76,-344,2,150,white);
       for(let j=0;j<6;j++)r(s*2,-335+j*22,1,13,gold);
       arrow(s*37,-252,-s)
     }
     r(-345,-202,690,71,asphalt);
     for(let s of [-1,1]){
       r(s<0?-345:45,-203,300,2,white);
       r(s*2,-170,1,149,gold);arrow(s*27,-172,-s)
     }
   }
   const a=east?233:167,h=81;
   r(-a,-6,2*a,h+16,asphalt);
   for(const s of [-1,1])for(let i=0;i<11;i++)r((a+20)*s-19,h+6+i*8,38,4,white);
   c.save();c.beginPath();c.rect(-a,0,2*a,h+1);c.clip();
   for(let i=-a-h;i<a+h;i+=24){
     line(i,0,i+h,h,gold,1);line(i,0,i-h,h,gold,1)
   }
   for(const j of [0,h-1])r(-a,j,2*a,2,gold);
   for(const i of [-a,a-2])r(i,0,2,h,gold);
   c.restore();
   dots(-w,-212,w*2,268,2450,'#fff8e514','#1920361c');
   c.restore()
 }
}

export function gateArt(b){
 const out={},id=b.spriteKey;
 for(const layer of ['body','winter','glow','shadow']){
   const el=out[layer]=document.createElement('canvas');el.width=b.w;el.height=b.h;
   const c=el.getContext('2d'),{r,oval,line,dots}=tools(c),snow=layer==='winter',glow=layer==='glow';
   const edge='#47434a',cap=snow?'#fbffff':'#f0ece3',dark='#383e47';
   function title(x,y,size,spacing,ink){
     c.textAlign='center';c.font='bold '+size+'px KaiTi,STKaiti,"Microsoft YaHei",serif';
     [...'东北电力大学'].forEach((ch,i)=>{
       const dx=Math.round(x+(i-2.5)*spacing);
       c.fillStyle='#fffdf0';c.fillText(ch,dx+1,y+1);c.fillStyle=ink;c.fillText(ch,dx,y)
     })
   }
   function stonework(x,y,w,h,shade,unit=13){
     r(x-1,y-1,w+2,h+2,edge);r(x,y,w,h,shade);
     for(let i=unit;i<w;i+=unit)r(x+i,y,1,h,'#53475938');
     for(let i=10;i<h;i+=10)r(x,y+i,w,1,'#53475938');
     dots(x,y,w,h,Math.floor(w*h/26),'#fff9f332','#3d2b3524');
     r(x,y,1,h,cap);r(x+w-3,y,3,h,'#42394055');r(x,y,w,2,cap);r(x,y+h-3,w,3,'#3f354450')
   }
   function glass(x,y,w,h){
     if(glow){r(x+1,y+1,w-2,h-2,'#ffa84999');return}
     r(x,y,w,h,dark);r(x+1,y+2,w-3,h-4,'#354958');
     for(let j=0;j<h-4;j++)r(x+1,y+j+2,w-3,1,(j%19<6)?'#7496a277':'#54778455');
     r(x+2,y+3,1,h-5,'#95acb6');r(x+1,y+Math.floor(h*.6),w-2,2,dark);
     r(x-1,y+h,w+2,1,cap)
   }
   function roof(x,y,w,h){
     stonework(x,y,w,h,snow?'#dae8f0':'#bcb5af');
     r(x+3,y+3,w-6,h-6,snow?'#c1d3df':'#625e61');r(x+6,y+7,w-9,h-10,snow?'#e1edf5':'#827e7c');
     for(let i=9;i<h-5;i+=7)r(x+6,y+i,w-10,1,'#4a414055');
     dots(x+7,y+7,w-12,h-12,w,'#fff4d635','#38324151');r(x,y+h-3,w,3,cap)
   }
   function lamp(x,y){
     if(!glow){
       oval(x,y,6,2,'#18273f66');r(x-2,y-57,5,56,'#53515a');r(x-1,y-57,2,55,'#f0e2c0');
       r(x-3,y-10,7,9,'#716354');r(x-2,y-9,3,8,'#dcc7a0');
       r(x-5,y-52,11,6,'#ad8957');r(x-5,y-51,10,2,'#ffdfa1');
       for(const s of [-1,1]){line(x,y-46,x+s*10,y-53,'#897356',2);line(x+s*10,y-53,x+s*10,y-57,'#f2d6a0',2)}
     }
     for(const [dx,dy] of [[-11,-57],[11,-57],[0,-65],[-5,-61],[5,-61]]){
       if(glow){
         const a=c.createRadialGradient(x+dx,y+dy,0,x+dx,y+dy,13);
         a.addColorStop(0,'#ffd379dd');a.addColorStop(1,'#ff992600');r(x+dx-13,y+dy-13,26,26,a)
       }else{
         oval(x+dx,y+dy,4,5,'#69646a');oval(x+dx,y+dy,3,4,'#c5c9c8');oval(x+dx-1,y+dy-1,2,3,'#fffef2')
       }
     }
   }
   function shrub(x,y,a,d,kind){
     const palette=snow?['#658693','#a6bcc7','#eaf5fa','#fff']:kind===1?['#564616','#8b822d','#bec643','#e5db67']:kind===2?['#472437','#6b3038','#93443b','#bf6260']:['#1c4034','#315932','#558539','#8eac48'];
     oval(x+2,y+3,a+1,d,'#1a2d35a3');oval(x,y,a,d,palette[0]);oval(x-1,y-2,a-1,d-1,palette[1]);
     for(let i=0;i<a*d;i++){
       const h=hash(i+451,x+y),u=h%(2*a)-a,v=(h>>>9)%(2*d)-d;
       if(u*u/(a*a)+v*v/(d*d)<.86)r(x+u-1,y+v-2,1+h%3,1+(h%2),palette[Math.max(0,Math.min(3,h%3-(v>1?1:-1)))])
     }
   }
   if(id==='east-tablet'){
     if(layer==='shadow'){oval(98,119,93,21,'#1b203953');continue}
     lamp(44,90);lamp(148,90);
     if(glow){r(36,91,120,33,'#ffe5bc2c');continue}
     for(let i=0;i<62;i++){
       const x=Math.max(0,i-51),inset=Math.round(x*x/12);
       r(5+inset,74+i,182-2*inset,1,i<60?'#d7d1c2':'#817976');
       if(i>=2&&i<58)r(7+inset,74+i,178-2*inset,1,snow?'#cad8dc':'#557137')
     }
     for(let i=0;i<13;i++)shrub(17+13*i,75+hash(29,i)%4,11,8,0);
     for(let i=0;i<25;i++){
       const x=8+7*i;
       r(x,68,1,22,'#454a4e');r(x+1,68,1,21,'#c7c8ca');line(x,72,x+7,87,'#484951');line(x,86,x+7,72,'#e1e0d6')
     }
     for(const s of [-1,1]){
       shrub(96+s*71,91,13,11,2);shrub(96+s*78,105,12,12,1);
       const x=96+s*85;r(x-1,60,3,37,dark);r(x-4,59,9,16,'#564333');r(x-3,60,7,14,'#f3b530');
       for(let i=0;i<4;i++)r(x-1,61+i*3,2,2,'#523c31')
     }
     // 低矮的天然长石，左高右低，石面留出黑色校名、竖款和朱印。
     const top=[[0,8],[2,6],[11,6],[26,3],[37,1],[59,2],[67,2],[87,7],[110,6],[122,5],[125,7]];
     for(let i=1;i<top.length;i++){
       const [u,v]=top[i-1],[a,d]=top[i];
       for(let j=u;j<a;j++){
         const x=j+34,y=83+Math.round(v+(d-v)*(j-u)/(a-u))+(hash(j,10)%6===1?1:0);
         r(x,y,1,126-y,edge);r(x,y+1,1,123-y,cap);r(x,y+5,1,117-y,'#ccc9c3');
         r(x,y+5,1,2,'#ebe7df');r(x,118,1,5,'#b6afa7')
       }
     }
     dots(36,91,121,30,610,'#fffdfa55','#53465520');
     title(92,114,17,16.5,'#161520');
     c.fillStyle='#181622b0';
     [...'东北电力大学'].forEach((letter,i)=>c.fillText(letter,Math.round(92+(i-2.5)*16.5),114));
     // 照片中的落款只保留墨迹和印章轮廓。
     for(const [i,j,u,v] of [[0,1,4,0],[3,1,2,4],[1,6,0,8],[4,6,2,9],[2,11,0,15],[1,13,4,14],[1,16,5,16]])line(142+i,100+j,142+u,100+v,'#323039');
     r(150,104,4,5,'#a33e34');r(151,105,2,2,'#e89988');
     for(let i=0;i<19;i++){shrub(15+i*9,124+hash(i,3)%3,9,5,0);if(!snow)r(11+i*9,123+i%5,2,2,i%3?'#cb4950':'#f3895a')}
     for(const x of [4,184]){r(x,124,5,13,dark);r(x,126,5,2,'#ffc745');r(x,132,5,2,'#ffc745')}
   }else if(id==='west-house'||id==='east-house'){
     const left=id==='west-house';
     if(layer==='shadow'){r(3,138,143,54,'#1f20386b');continue}
     if(left){
       if(!glow){
         stonework(2,121,100,61,'#c1a482');roof(1,78,103,44);
         stonework(87,48,57,137,'#ceb18e',14);roof(86,6,59,43);
         for(let j=0;j<3;j++)r(87,50+9*j,57,3,cap);
         for(let j=0;j<9;j++){const y=82+11*j;r(94,y,5,6,'#766658');r(94,y+2,5,4,'#dfcdb3');r(94,y+5,5,1,cap)}
         r(65,131,22,50,'#312f36');r(66,133,20,6,'#7b736c');
         for(let x=68;x<86;x+=5){r(x,154,2,26,'#adb3ae');r(x,155,2,4,'#4b6a7a')}
       }
       for(let x=6;x<64;x+=10)glass(x,128,6,48);
       glass(130,75,12,105);
       if(!glow)for(let i=0;i<6;i++)line(131,79+i*16,140,91+i*16,'#bb9e60')
     }else{
       if(!glow){
         stonework(2,57,142,127,'#b99c7f',12);roof(1,13,144,45);
         for(const j of [63,101,141])r(2,j,141,3,cap);
         r(3,105,24,78,'#3c4147');r(4,107,22,17,'#84746b');r(4,123,22,2,'#efe8df');
         for(let x=7;x<26;x+=5)r(x,155,2,28,'#a2a5a6');
         oval(30,83,13,13,cap);oval(30,83,12,12,dark);oval(30,83,10,10,'#3b5662');
         r(29,72,2,22,dark);r(19,82,22,2,dark);r(24,76,1,5,'#8a9da0');
         for(let i=0;i<4;i++)for(let j=0;j<6;j++)r(31+5*i,124+7*j,2,3,'#745848')
       }
       for(let x=55;x<140;x+=12)glass(x,67,7,111)
     }
     if(!glow){
       const u=left?67:5;
       for(let q=0;q<5;q++){r(u+q*4,159,3,4,'#354342');r(u+q*4,160,2,1,'#8de9ac')}
       for(const x of [28,57,85,115]){oval(x,188,3,2,'#473d42');r(x-2,184,4,4,'#aba4a1');r(x-2,184,3,2,cap)}
     }
   }else if(id==='west-portal'){
     if(layer==='shadow'){r(10,142,580,48,'#24233854');r(89,151,427,30,'#1d1b3149');continue}
     const gray='#c4c1c0';
     function pier(x,y,w){
       const l=x-w/2;
       if(glow){r(l+9,y+29,w-18,27,'#ffd086a0');r(l+6,156,w-12,17,'#ffbc6233');return}
       stonework(l-2,169,w+4,10,'#ada49b');
       stonework(l,y+21,w,149-y,gray,9);
       stonework(l+2,y+4,w-4,52,'#c6c4c2',10);
       for(let j=0;j<5;j++)r(l+j,y+4-j,w-2*j,1,snow?cap:'#d8d5d0');
       r(l+5,y+1,w-10,18,snow?cap:'#e1ded9');
       r(l+4,y+22,w-7,3,'#7d7776');
       r(x-7,y+26,14,29,'#918e8d');
       for(let i=-1;i<=1;i++){r(x+4*i-1,y+26,3,28,'#d9d7d5');r(x+4*i-1,y+26,1,27,cap)}
       r(x-8,y+66,16,99-y,'#777372');
       for(let j=y+68;j<163;j+=5)for(let i=-7;i<=4;i+=5){
         const k=hash(i,j)%4;
         r(x+i,j,4,5,['#b1ada6','#c8c6ba','#a09e98','#d8cfc3'][k]);r(x+i,j,3,1,cap)
       }
     }
     for(const s of [-1,1]){
       const a=s<0?19:488;
       if(!glow){
         stonework(a,120,93,56,gray);roof(a,68,94,52);
         stonework(s<0?114:416,74,69,40,'#aca8a5');
         for(let x=134;x<166;x+=6)glass(298+s*x,77,5,20);
       // 校门两边的窄拱下是铁栅，行人走中央门洞。
       for(const d of [87,148]){
         const span=d===87?13:36,x=300+s*d-Math.floor(span/2);
         r(x,148,span,28,'#272d3e66');
         for(let i=0;i<span;i+=4){r(x+i,147,2,30,'#323642');r(x+i,147,1,29,'#929b9a')}
         for(const y of [150,169,175])r(x,y,span,2,'#2e3742')
       }
         for(const off of [59,76])stonework(295+s*off,76,10,101,'#aba49c',6);
       }
       for(let i=0;i<5;i++)glass(a+11+i*16,127,7,37);
       pier(300+s*283,57,26);pier(300+s*182,25,32);
     }
     if(!glow){
       stonework(198,41,204,65,gray,17);
       r(204,45,192,26,dark);
       for(let i=0;i<24;i++){
         const u=204+8*i;r(u,46,7,24,i%3?'#526572':'#809096');r(u+1,46,1,24,cap);
         r(u+3,48,2,21,'#ffffff27')
       }
       r(202,70,195,5,cap);r(202,75,195,2,'#807a75');
       r(201,78,198,23,'#d5d1ca');r(201,102,198,2,cap);r(201,106,198,4,'#685f5d');
       for(let i=0;i<12;i++)r(206+i*17,79,1,21,'#8a7e7b59');
       title(300,97,18,29,'#443c3a')
     }else{
       r(200,72,200,3,'#ffdf97cc');r(200,77,200,24,'#ffce823b');r(200,101,200,3,'#ffebafbd')
     }
     pier(188,4,36);pier(412,4,36)
     for(const s of [-1,1])lamp(300+s*118,184);
   }
 }
 return out
}
