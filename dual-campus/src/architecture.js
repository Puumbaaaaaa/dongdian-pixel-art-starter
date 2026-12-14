import {profiles} from './survey.js';
import {finish} from './facades.js';
// 原图 3/4 视角立面与屋顶。用原生像素重排每个窗跨，材质分为本体、雪、影、发光。
function sheet(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
export function extension(b,original){
 const specs={
  teach1_main:[23,46,80,150,22],
  teach2_main:[24,53,102,222,19],
  computer_bldg:[14,40,74,168,22],
  west_library:[82,22,72,196,11]
 };
 const [sx,sy,ledge,bottom,step]=specs[b.source],out={},w=b.w,h=b.h;
 const front=h-13-bottom+ledge;
 for(const key of ['body','winter','glow','shadow']){
   const canvas=out[key]=sheet(w,h),c=canvas.getContext('2d'),src=original[key];
   const r=(x,y,a,d,k)=>{c.fillStyle=k;c.fillRect(x,y,a,d)};
   if(key==='shadow'){r(13,h-25,w-13,22,'#22253057');continue}
   if(key!=='glow'){
     r(6,11,w-12,h-22,'#403744');r(7,12,w-14,front-10,key==='winter'?'#dde9ef':'#5c5c66');
     for(let j=17;j<front;j+=10)r(8,j,w-16,1,'#26213132');
     for(let i=16;i<w-10;i+=19)r(i,15,1,front-15,'#26213135');
     const cap=key==='winter'?'#f4f9ff':'#e7d9bf';
     r(7,12,w-14,3,cap);r(7,12,3,front-12,cap);r(w-10,12,3,front-12,'#938673');
     r(9,15,w-18,6,'#332c3d61')
   }
   for(let x=8;x<w-8;x+=step){
     const width=Math.min(step,w-8-x);
     c.drawImage(src,sx,ledge-4,width,bottom-ledge+4,x,front-4,width,bottom-ledge+4)
   }
   if(key!=='glow')for(const x of [7,w-11]){
     r(x,front-1,4,bottom-ledge+1,'#897a69');r(x,front,2,bottom-ledge,'#e0d3bc')
   }
 }
 return out
}
export function enlargeWing(pack,east){
 // 沿屋脊两旁补五个完整窗跨，屋脊和侧门各保留一次。
 for(const key of Object.keys(pack)){
  const src=pack[key],dst=sheet(263,336),ctx=dst.getContext('2d');
  const left=east?64:48,right=left+16;
  let tx=0;
  for(const [sx,w] of [[0,left],...Array(east?3:2).fill([left-27,27]),[left,16],
                       ...Array(east?2:3).fill([right,27]),[right,128-right]]){
   let ty=0;
   for(const [sy,h] of [[0,59],[29,30],[39,30],[59,114],[140,33],[170,3],[173,67]]){
    ctx.drawImage(src,sx,sy,w,h,tx,ty,w,h);ty+=h
   }
   tx+=w
  }
  // 校友会照片和 12 月 8 日俯拍里，中段横跨两侧屋面，入口朝向院心。
  if(key!=='shadow'){
    const r=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h)};
    const x=east?24:8,cap=key==='winter'?'#f4fbff':'#b9b3a7';
    ctx.clearRect(x,51,231,80);
    if(key!=='glow'){
      r(x,51,231,80,'#453e41');r(x+1,52,229,51,key==='winter'?'#d5e0ea':'#777576');
      for(let j=0;j<8;j++)r(x+2,54+j*6,226,1,'#39313c36');
      for(let j=0;j<2;j++)r(x+j*227,52,3,51,cap);
      r(x,51,231,3,cap);r(x+3,54,225,4,'#24213666');r(x+1,105,229,25,'#817a70');
      r(x-1,102,233,3,cap);r(x,105,231,4,'#382f39aa');r(x+2,131,229,10,'#241d2c70');
      for(let i=0;i<5;i++)r(x+2,109+i*4,227,1,'#504a4644');
      r(x,128,231,2,cap);
      r(east?12:238,70,13,60,'#443d42');r(east?13:239,72,11,34,cap);
      r(east?14:240,76,9,28,'#83786e');r(east?14:240,112,9,14,'#382f32')
    }
    for(let i=0;i<8;i++){
      const u=x+12+i*27;
      if(key==='glow'){if(i%3)r(u,111,14,13,'#ffce87a8');continue}
      r(u-1,109,17,18,'#4d4242');r(u,110,15,15,'#272733');r(u+1,111,13,13,'#48535c');
      r(u+2,112,2,11,'#788186');r(u+7,111,1,14,'#26232e');r(u,115,15,1,'#282934');r(u-1,125,17,1,cap)
    }
  }
  pack[key]=dst
 }
}
const bricks=[
 ['#ad6650','#854837','#e3bb87','#554744','#e8c794'],
 ['#c5895f','#956348','#eed1a4','#5d5b61','#e4b882'],
 ['#c79863','#885d3d','#edc68c','#618573','#ffe1ae'],
 ['#d8c9ac','#8b6b53','#ffe3b6','#ad9983','#e6c599']
];
const schemes={
 granite:['#736c61','#47434a','#b9a98f','#665a51','#cab493'],
 tower2:['#e3dfd2','#7d7c80','#f9f1dc','#73707a','#f3e8d7'],
 art:['#9f7250','#654b40','#c0916c','#85746a','#ad8364'],
 teach3:['#c49c73','#80664d','#f2daac','#a28d7d','#d9bb90'],
 wing:['#bd9670','#795a45','#e9c396','#948172','#efcb9c'],
 white:['#dddcca','#88958b','#f7efd8','#c1beaa','#e6e4ca'],
 science:['#e0dac6','#89786b','#f9f1ce','#b7a791','#e9bf91'],
 high:['#d2b193','#995c4b','#ffe2c3','#c9beb1','#c77f58'],
 tech:['#d6d8cd','#877565','#f7e8c4','#984e35','#c08762'],
 research:['#dedeca','#978271','#f0e7d0','#afa894','#b66547'],
 slots:['#d4d8c3','#76736a','#ebe6cd','#9fa794','#cdd1b8'],
 round:['#e2ddc4','#909483','#ffefcb','#c9c6ae','#eee7cf'],
 storage:['#b2593c','#794337','#efdebb','#547568','#e2c895'],
 ochre:['#bf9c68','#886949','#ecd39a','#aa996e','#d3b983'],
 activity:['#c4a16e','#8d7350','#f4da9e','#b4a17a','#dabb82'],
 boat:['#e3dec7','#706055','#efe4cd','#61786d','#c7cca8'],
 portico:['#ece2c0','#9e8c6f','#fff4d7','#cbbc97','#f3e5be'],
 meal:['#bd694d','#844439','#f0ca93','#beac95','#d7a47c'],
 clinic:['#e4d8ba','#a39a84','#fff6d4','#617474','#c5c796'],
 hotel:['#b85b40','#783b38','#f8c281','#45645d','#e4b988'],
 gym:['#a04934','#602e2c','#d7835b','#8b392e','#c57250'],
 library:['#dfd7b7','#998d6d','#fff4cd','#d4c9a5','#ede1bc'],
 lab:['#d3c5a6','#96836a','#fceccb','#6b7a72','#c7b79d'],
 tower:['#a4b8ac','#62767c','#e2ebcb','#637481','#c3d5bd'],
 power:['#d8dfd1','#8b9a93','#f5f0d4','#b4b395','#dde4d1'],
 sports:['#b9c7b0','#737e75','#fff1c1','#96a093','#d0dcc5'],
 museum:['#ceb090','#886455','#ffe2b0','#465659','#d8b488'],
 gate:['#a25438','#743b33','#f6be79','#385365','#dfa66b'],
 link:['#c89d6a','#80543e','#e1ca97','#555868','#edc68e']
};
export function architecture(b){
 const {w,h,floors:n,style:s}=b;
 const pack={};
 const [baseColor,dark,trim,roof,light]=schemes[s]||bricks[b.tone??(s==='industrial'?3:1)];
 const wall=profiles[b.owner]?.wall||baseColor;
 const ink='#342e3b',glass='#36475c',isLib=s==='library',isGym=s==='gym',isTeach=s==='teach3',isDorm=s==='dorm';
 const side=8,end=w-8,base=h-13,top=base-(n*(isLib?32:isTeach?31:isGym?34:20)+15);
 const mid=w>>1,port=isLib?122:isTeach?101:w>450?66:w>216?44:27;
 for(const key of ['body','winter','shadow','glow']){
   const img=pack[key]=sheet(w,h),c=img.getContext('2d');
   const snow=key==='winter',glow=key==='glow',edge=snow?'#f6fbff':trim;
   const r=(x,y,width,height,col)=>{c.fillStyle=col;c.fillRect(x|0,y|0,width|0,height|0)};
   const line=(x,y,x1,y1,col,width=1)=>{const l=Math.max(Math.abs(x-x1),Math.abs(y-y1),1);for(let i=0;i<=l;i++)r(x+(x1-x)*i/l,y+(y1-y)*i/l,width,width,col)};
   const oval=(x,y,rx,ry,col)=>{for(let i=-ry;i<=ry;i++){let d=Math.round(rx*Math.sqrt(1-i*i/(ry*ry)));r(x-d,y+i,2*d+1,1,col)}};
   function sign(x,y,msg){
     if(!msg||msg.length*10>w-18)return;
     const l=msg.length*10+12;
     r(x-l/2-1,y-1,l+2,17,ink);r(x-l/2,y,l,15,s==='hotel'||s==='meal'?'#893f30':'#244659');
     r(x-l/2,y,l,1,'#ddb278');r(x-l/2,y+14,l,1,'#c09253');
     c.font='bold 10px "Microsoft YaHei",sans-serif';c.textAlign='center';c.fillStyle='#fff0bd';c.fillText(msg,x,y+11)
   }
   function tileRoof(x,y,width,depth,col){
     r(x-1,y-1,width+2,depth+2,ink);r(x,y,width,depth,snow?'#cedfec':col);
     for(let i=0;i<depth-1;i+=5){
       r(x,y+i,width,1,snow?'#deedf4':'#ffffff18');
       r(x,y+i+1,width,1,'#211a321b');
       for(let j=(i%10?7:1);j<width;j+=16)r(x+j,y+i,1,4,'#2c203326')
     }
     r(x,y,width,3,edge);r(x+1,y+2,2,depth-2,light);r(x+width-4,y+2,4,depth-2,dark);
     r(x+4,y+3,width-8,4,'#21243a66');r(x+4,y+7,3,depth-8,'#21243a4c');
     r(x-2,y+depth-5,width+4,6,ink);r(x-2,y+depth-6,width+4,3,edge);r(x-2,y+depth-3,width+4,2,dark)
   }
   function windowBay(x,y,width,height,id,lit=false){
     if(glow){
       if(lit||(id*13+Math.floor(x/11)*31+Math.floor(y/5))%7<4){
         r(x+1,y+2,width-2,height-3,'#ffad4dcc');r(x+2,y+3,width-4,height-6,'#ffe18788');
         c.clearRect(x+(width>>1),y,1,height);c.clearRect(x,y+5,width,1)
       }
       return
     }
     r(x-2,y-2,width+4,height+5,dark);r(x-1,y-1,width+2,height+2,trim);
     r(x,y,width,height,ink);r(x+1,y+1,width-2,height-2,glass);
     r(x+1,y+2,width-2,height-5,id%4?'#577188':'#425872');
     r(x+2,y+2,width-4,2,'#37495c');r(x+1,y+5,width-2,1,'#26364e');
     r(x+1,y+6,width-2,1,'#7e9697');r(x+(width>>1),y+1,1,height-2,'#2b3445');
     if(id%3){r(x+2,y+7,2,height-9,'#90a2a8');r(x+4,y+6,1,3,'#abb2aa')}
     if(id%6===0)r(x+width-5,y+6,3,height-8,'#ccaf80');
     r(x-2,y+height+1,width+4,2,edge);r(x-1,y+height+3,width+3,1,'#36253599')
   }
   if(key==='shadow'){
     if(!b.bridge){r(15,base-12,w-16,23,'#17244d61');r(w-8,top+12,8,base-top-24,'#14274938')}
     else r(0,base-20,w,26,'#18234166');
     continue
   }
   if(!glow){
     r(side-2,top-2,w-12,base-top+4,ink);r(side,top,w-16,base-top,wall);
     for(let i=top;i<base;i+=4){
       r(side,i,w-16,1,'#38263412');
       for(let j=side+2+(i%8?0:7);j<end-2;j+=14)r(j,i,1,4,'#51303b15')
     }
     r(side,top,w-16,9,'#34243370');r(side,base-7,w-16,7,'#70635b');r(side,base-7,w-16,2,trim);
     tileRoof(8,14,w-16,top-13,roof);
     // 49727463/b 全景里，三教长条玻璃顶被几处屋面接缝分开。
     if(b.owner==='teach3'){
       for(let x=34;x<w-28;x+=83){
         r(x,24,1,top-48,'#443e3933');r(x+1,24,1,top-48,'#f2ecdc3b')
       }
       if(isTeach){
         for(const [x,width] of [[30,168],[221,242],[484,179],[685,147]]){
           const y=top-76;
           r(x+4,y+9,width+5,53,'#29233056');r(x-3,y-2,width+6,51,ink);
           r(x-2,y-1,width+4,48,snow?'#eff9ff':'#c7b69f');
           for(let i=0;i<width;i++){
             const d=Math.min(7,i>>1,(width-i)>>1);
             r(x+i,y+21-d,1,2*d+8,'#2e505b');
             r(x+i,y+21-d,1,d+2,'#547987')
           }
           for(let j=0;j<14;j++){
             r(x+14-j,y+1+j,width-28+j*2,1,snow?'#abc6d4':'#476678');
             r(x+j,y+36+j/2,width-j*2,1,'#314654')
           }
           for(let i=16;i<width-9;i+=12){
             r(x+i,y+1,1,41,'#203540');r(x+i+1,y+1,1,40,'#8bafbc');
             if(i%36===4)r(x+i+2,y+4,3,15,'#b1e1ea38')
           }
           for(const j of [9,21,33])r(x+4,y+j,width-8,1,'#93acb3');
           r(x+1,y+21,width-2,2,edge);r(x,y+44,width,2,light)
         }
       }
       for(const x of [26,w-52]){
         const y=x===26?32:isTeach?49:top-43;
         r(x+5,y+5,19,13,'#2d263650');r(x,y,18,12,ink);r(x+1,y,16,10,snow?'#fff':'#afaaa1');
         r(x+2,y+2,14,7,'#464652');for(let j=1;j<7;j+=2)r(x+3,y+j+1,12,1,'#73737a');
         r(x+8,y+12,3,5,dark);r(x+8,y+16,13,2,trim)
       }
     }
     if(['industrial','lab','shop','clinic'].includes(s)){
       for(let x=30;x<w-37;x+=82){
         if(Math.abs(x-mid)<port+22||top<53)continue;
         const y=21+((x*19+7)%Math.max(1,top-53));
         r(x+5,y+6,23,13,'#1a203963');r(x,y,22,13,ink);r(x+1,y+1,20,10,'#767a79');r(x+2,y+1,17,7,snow?'#fffaf4':'#a09d8f');
         for(let k=0;k<4;k++)r(x+4+k*3,y+2,1,5,'#4a515b')
       }
     }
     if(isGym||s==='sports'||s==='gate'||s==='museum'){
       const ridge=14+(top-14)*.44|0;
       r(8,ridge,w-16,top-ridge-6,'#27183132');
       for(let x=15;x<w-8;x+=9){r(x,17,2,top-23,'#28172c42');r(x-1,17,1,top-23,'#ffffff36')}
       for(let i=0;i<4;i++)r(8,ridge+i,w-16,1,[ink,edge,roof,dark][i]);
       for(let j=0;j<11;j++){
         r(7,16+j,11-j,1,ink);r(w-18+j,16+j,11-j,1,ink)
       }
     }
     // 长条屋顶用分组采光井和检修走道打断连续屋面。
     if((s==='industrial'||s==='lab')&&top>160){
       const num=isGym?7:2,step=(w-42)/num;
       for(let j=0;j<Math.floor((top-38)/104);j++){
         const y=38+j*104;
         for(let i=0;i<num;i++){
           const x=26+step*i,wide=step-13;
           r(x+3,y+6,wide+3,54,'#231d335e');r(x-2,y-2,wide+4,56,dark);
           r(x,y,wide,50,ink);
           for(let t=2;t<wide-10;t+=11){
             r(x+t,y+2,10,46,snow?'#acc1cb':'#537180');
             r(x+t,y+2,3,46,snow?'#e8f6ff':'#829da3')
           }
           for(let k=1;k<=49;k+=16)r(x,y+k,wide,2,'#333c50');
           r(x-2,y-3,wide+4,3,edge);r(x-2,y+50,wide+4,3,light)
         }
       }
     }
     if(isLib){
       // 西侧门厅与东侧低翼在独立图层。
       const y=top*.49|0;
       oval(mid+74,y,61,34,dark);oval(mid+74,y-4,59,32,edge);
       oval(mid+74,y-4,56,30,'#385869');oval(mid+74,y-7,53,27,'#548197');
       for(let i=-48;i<50;i+=8){let a=27*Math.sqrt(1-(i/54)**2)|0;r(mid+74+i,y-7-a,1,2*a,'#a4bcb4')}
       for(let i=-24;i<26;i+=8){let a=53*Math.sqrt(1-(i/27)**2)|0;r(mid+74-a,y-7+i,2*a,1,'#c2d2c1')}
     }else if(!b.noDoor&&top>45&&['lab','clinic','office','hotel','industrial'].includes(s)){
       tileRoof(mid-port+4,4,2*port-8,Math.max(28,top-6),s==='meal'?'#775445':roof);
     }
   }
   const pitch=(base-top-11)/n;
   let count=Math.max(2,Math.floor((w-30)/(isGym?33:isDorm?18:isTeach||isLib?31:23)));
   const spacing=(w-30)/count,winW=Math.min(19,Math.floor(spacing)-8);
   for(let j=0;j<n;j++){
     let y=Math.round(base-6-(n-j)*pitch);
     if(!glow){
       r(9,y-2,w-18,2,dark);r(9,y-4,w-18,2,trim);
       if(isDorm)r(10,y,w-20,1,light)
     }
     for(let i=0;i<count;i++){
       const x=Math.floor(15+(i+.5)*spacing);
       if(!b.noDoor&&Math.abs(x-mid)<port+2)continue;
       if(isLib&&x<168)continue;
       windowBay(x-(winW>>1),y+2,winW,Math.floor(pitch)-7,i+j*6+b.x);
       if(!glow&&isTeach){
         const v=(i*31+j*13+b.x)%17;
         if(v%4===0)r(x-8,y+3,16,3+v%8,'#d3c6a9bb');
         if(v===5||v===8){
           r(x+1,y+18,13,9,'#29223766');r(x,y+17,12,8,ink);
           r(x+1,y+17,10,7,'#d9cfb9');r(x+2,y+18,5,5,'#6e7175');r(x+9,y+19,1,3,dark)
         }
       }
       if(!glow&&i%3===0&&i>0){
         r(x-spacing/2-2,y-3,4,pitch+1,dark);r(x-spacing/2-2,y-3,2,pitch+1,trim)
       }
     }
   }
   if(!b.noDoor){
     const a=mid-port,v=top-5;
     if(!glow){
       r(a-3,v,port*2+6,base-v+1,dark);r(a,v,port*2,base-v,light);
       r(a-1,v,port*2+2,4,edge);r(a,v+4,port*2,4,'#3f384454')
     }
     const lanes=Math.max(2,Math.floor((port*2-14)/17)),gap=(port*2-16)/lanes;
     if(!isTeach&&!isLib&&!isGym)for(let j=0;j<lanes;j++)for(let y=v+12;y<base-45;y+=20){
       windowBay(a+10+j*gap,y,gap-4,16,j+y,isTeach&&j%3===0)
     }
     const doors=Math.max(2,Math.min(8,Math.floor((port*2-14)/13))),dw=doors*12;
     if(!glow){r(mid-dw/2-6,base-30,dw+12,30,ink);r(mid-dw/2-4,base-28,dw+8,27,dark)}
     for(let j=0;j<doors;j++)windowBay(mid-dw/2+j*12,base-25,10,23,j,true);
     if(!glow){
       for(let q of [a-2,mid+port-6]){
         r(q,v+3,8,base-v,dark);r(q,v+3,5,base-v,trim);r(q+1,v+4,1,base-v-4,edge)
       }
       for(let j=0;j<5;j++){
         r(mid-port+6-j*2,base+j*2,2*port-12+j*4,2,dark);
         r(mid-port+6-j*2,base+j*2,2*port-12+j*4,1,edge)
       }
       r(a-5,base-35,2*port+10,9,ink);r(a-4,base-34,2*port+8,5,roof);r(a-4,base-36,2*port+8,3,edge);
       if(!isTeach&&!isLib&&!isGym)sign(mid,base-51,b.name.split(' / ')[0])
     }
     if(isTeach||isLib||isGym){
       const left=a+14,right=mid+port-14,bays=isLib?9:isGym?5:7;
       const y0=v+11,y1=base-50,stride=(right-left)/bays;
       if(!glow){
         r(left-5,y0-5,right-left+10,y1-y0+6,dark);
         r(left-2,y0-2,right-left+4,y1-y0+4,ink)
       }
       for(let i=0;i<bays;i++){
         const x=Math.round(left+i*stride),span=Math.round(left+(i+1)*stride)-x;
         if(glow){
           for(let y=y0+1,j=0;y<y1;y+=26,j++)if((i+j)%4!==0)
             r(x+2,y,span-3,Math.min(22,y1-y),'#ffd592a0');
           continue
         }
         for(let y=y0;y<y1;y++){
           const ref=(y-y0+i*14)%97;
           const col=ref<10?'#789fa4':ref<14?'#93b4b1':ref<53?'#4e7888':'#3b6276';
           r(x+1,y,span-2,1,col);r(x+3,y,2,1,'#ebffff33');r(x+span-4,y,2,1,'#12264266')
         }
         for(let y=y0;y<y1;y+=26){
           r(x,y,span,3,ink);r(x,y+3,span,1,'#9eafac');r(x+1,y+8,span-1,1,'#263f50')
         }
         r(x-1,y0,2,y1-y0,edge);r(x+1,y0,1,y1-y0,dark);
         if(isLib&&i%2===0){r(x-5,y0,10,y1-y0,dark);r(x-5,y0,7,y1-y0,trim);r(x-4,y0,2,y1-y0,edge)}
       }
       if(!glow){
         for(let x of [a-5,mid+port-8]){
           r(x,v,13,base-v,dark);r(x,v,10,base-v,wall);r(x+1,v,3,base-v,trim);
           for(let y=v;y<base-10;y+=12){r(x,y,12,1,dark);r(x,y+1,11,1,edge)}
           r(x-3,base-9,19,9,dark);r(x-3,base-10,19,3,trim)
         }
         for(let q of [-1,1]){
           const x=q<0?a+9:mid+50;
           r(x,base-28,port-59,27,ink);r(x+3,base-26,port-65,25,'#4d5a61');
           for(let j=0;j<port-61;j+=12)r(x+j,base-28,3,27,dark)
         }
         r(a-12,v-6,port*2+24,10,ink);r(a-11,v-8,port*2+22,8,wall);r(a-11,v-8,port*2+22,3,edge);
         r(a-9,base-60,port*2+18,23,ink);
         r(a-8,base-60,port*2+16,21,isLib?'#614336':'#224155');
         r(a-8,base-60,port*2+16,1,'#f3d095');r(a-8,base-39,port*2+16,1,'#c89f71');
         c.font='bold 14px "Microsoft YaHei",sans-serif';c.textAlign='center';
         c.fillStyle='#ffe1a0';c.fillText(Array.from(b.name).join(' '),mid,base-(isTeach?48:44));
         for(const x of [mid-59,mid+54]){r(x,base-26,6,25,trim);r(x,base-26,2,25,edge)}
       }
     }
   }else if(!glow&&b.name&&!b.name.includes('公寓')&&!b.bridge)sign(mid,base-30,b.name);
   finish({b,c,r,oval,sign,ink,edge,trim,dark,wall,roof,light,snow,glow,base,top,mid,w,h,n,s});
   if(b.court&&!glow){
     const {x,y,w:a,h:d}=b.court;
     r(x-2,y-2,a+4,d+4,edge);r(x,y,a,d,ink);r(x+3,y+3,a-6,d-6,dark);
     for(let v=y+6;v<y+d-20;v+=16)for(let u=x+8;u<x+a-12;u+=13){
       r(u,v,8,11,ink);r(u+1,v+1,6,8,'#476471');r(u,v+11,9,1,trim)
     }
     r(x+3,y+d-16,a-6,13,'#574d4c');r(x+4,y+d-13,a-8,10,'#938676')
   }
   if(!glow&&s==='teach3'){
     for(let x of [20,w-32]){r(x,18,12,top-27,'#302a382b');r(x,18,2,top-28,edge)}
     r(14,top-14,w-28,3,'#3a384c66');r(14,top-17,w-28,3,edge)
   }
   if(!glow&&!b.bridge&&!isGym&&!b.noDoor)for(let x=17;x<w-16;x+=8){
     if(Math.abs(x-mid)<port+9||((x+3)%101)<14)continue;
     const y=base-3;
     oval(x,y,6,4,'#2b3b34');oval(x,y-3,5,4,snow?'#c2d1d3':'#486039');oval(x-1,y-4,4,2,snow?'#f2f8ff':'#758545')
   }
 }
 return pack
}
