// 门厅、窗带、屋顶按旧地图楼型绘制，在雪景和发光层沿用同一组像素位置。
export function finish({b,c,r,oval,sign,ink,edge,trim,dark,wall,roof,light,snow,glow,base,top,mid,w,h,n,s}){
 const clean=(x,y,a,d)=>c.clearRect(x,y,a,d);
 function pane(x,y,width,height,pitch=13){
   if(width<6||height<4)return;
   if(!glow){r(x-2,y-2,width+4,height+4,dark);r(x-1,y-1,width+2,height+2,ink)}
   for(let i=0;i<width-2;i+=pitch){
     const a=x+i,k=Math.min(pitch-1,width-i-1);
     if(glow){
       if((i*23+y*17)%13<7){r(a+1,y+1,k-2,height-2,'#ffc76bbb');r(a+1,y+4,k-2,1,ink)}
     }else{
       r(a,y,k,height,(i+x+y)%4?'#537984':'#3c606c');r(a,y,k,2,'#324d58');
       r(a+1,y+2,Math.min(3,k-1),height-4,'#a9cac46b');r(a,y+5,k,1,'#2d4853');
       r(a+k-1,y,1,height,'#acc1b9');r(a,y+height-2,k,2,'#3e5763')
     }
   }
 }
 function entry(y=base){
   if(b.noDoor||w<92)return;
   if(!glow){
     r(mid-26,y-30,52,30,dark);r(mid-24,y-28,48,28,ink);
     r(mid-32,y-33,64,6,ink);r(mid-33,y-35,66,4,edge);
     for(let j=0;j<4;j++){r(mid-26-j*2,y+j*2,52+j*4,2,dark);r(mid-26-j*2,y+j*2,52+j*4,1,edge)}
   }
   pane(mid-20,y-26,40,24,10);
   if(!glow)sign(mid,y-52,b.name.split(' / ')[0])
 }
 function face(){
   clean(5,top-2,w-10,h-top+2);
   if(!glow){
     r(6,top-1,w-12,base-top+3,ink);r(8,top,w-16,base-top,wall);
     r(6,top-2,w-12,3,edge);r(8,top+1,w-16,5,'#392a365e');
     r(8,base-6,w-16,6,dark)
   }
 }
 if(s==='tower2'){
   clean(mid-26,top+3,52,base-top-5);
   pane(mid-25,top+4,50,base-top-7,10);
   if(!glow){
     for(let y=base-21;y>top;y-=20)r(mid-25,y,50,2,'#d1d3cf');
     for(let x=-69;x<70;x++){
       const y=36-Math.round(26*Math.sqrt(1-(x/70)**2));
       if(x%10===0)r(mid+x,y,2,40-y,'#d8dadd');
       r(mid+x,y,1,4,ink);r(mid+x,y,1,2,edge)
     }
     for(const x of [mid-92,mid+68]){r(x,23,24,23,dark);r(x+1,23,22,20,edge);r(x+3,28,18,12,'#506c82')}
   }
 }else if(s==='library'){
   face();
   if(!glow){
     r(14,top+5,w-28,base-top-5,'#c5ba99');
     r(18,top+9,w-36,base-top-14,wall);
     r(84,top+10,w-156,base-top-22,'#6e756e');
     for(let x of [17,w-69])for(let y=top+24;y<base-27;y+=27)
       for(let j=0;j<4;j++)r(x+j*12,y,5,20,'#54676a');
     r(80,top+5,w-148,6,edge)
   }
   for(let j=0;j<5;j++){
     const y=top+16+j*30;
     pane(90,y,w-168,23,17);
     if(!glow){r(86,y+24,w-162,5,wall);r(86,y+24,w-162,2,edge)}
   }
   if(!glow){
     for(let x=86;x<w-77;x+=34){r(x,top+12,5,base-top-26,dark);r(x,top+12,3,base-top-26,trim)}
     sign(mid,top-20,'东区图书馆')
   }
 }else if(s==='portico'){
   face();
   if(!glow){
     for(let y=top-140;y<top-5;y+=18){r(19,y,10,16,'#344e54');r(21,y+1,4,12,'#6d9092')}
     oval(mid+5,top-76,22,30,edge);oval(mid+5,top-76,19,26,dark);oval(mid+5,top-76,16,23,'#344752');
     r(12,top,w-24,base-top,wall);r(9,top+6,10,base-top-6,dark)
   }
   pane(22,top+8,w-43,base-top-10,10);
   if(!glow){r(14,base-38,w-24,4,edge);sign(mid,base-56,'图书馆')}
 }else if(s==='gym'||s==='sports'){
   face();
   if(!glow){
     for(let x=13;x<w-12;x+=5){r(x,top+4,1,base-top-4,'#1f1c2e50');r(x+1,top+4,1,base-top-4,'#fff8c028')}
     r(9,base-10,w-18,10,'#938c7c');
     if(s==='gym')for(let y=32;y<top-6;y+=46){r(10,y,w-20,1,'#512b2b');r(10,y+1,w-20,1,'#db795b')}
   }
   pane(20,top+14,w-40,s==='gym'?43:20,12);
   if(s==='gym'){
     pane(34,base-36,124,25,10);
     if(!glow){
       r(26,base-47,140,8,ink);r(27,base-47,138,5,'#c17451');
       r(18,top+59,w-36,3,trim);c.font='bold 24px "KaiTi",serif';c.textAlign='center';
       c.fillStyle='#ffc66d';c.fillText('体  育  馆',mid,base-20);
     }
   }else entry()
 }else if(s==='link'){
   face();pane(10,top+5,w-20,base-top-12,10);
   if(!glow){r(8,top+22,w-16,3,'#364a51');r(8,base-6,w-16,4,'#8a8b7d')}
 }else if(s==='glass'){
   clean(0,0,w,h);
   if(!glow){
     pane(10,15,w-20,h-29,13);
     for(let y=16;y<h-14;y+=18)r(10,y,w-20,2,'#9cafab')
   }
 }else if(s==='meal'){
   face();
   if(!glow){
     for(let y=top+3;y<base-3;y+=4){
       r(9,y,w-18,1,'#f8c5a440');
       for(let x=10+y%8;x<w-12;x+=9)r(x,y,1,4,'#5b332e38')
     }
   }
   for(let j=0;j<n;j++){
     const y=top+9+j*20;
     for(let x=19;x<w-40;x+=43){
       if(j>=n-2&&Math.abs(x+18-mid)<38&&!b.noDoor)continue;
       const span=Math.min(34,w-15-x);
       if(!glow)r(x-2,y-2,span+4,16,'#f6e1bc');
       pane(x,y,span,12,9);
       if(!glow){r(x-1,y+12,span+2,2,edge);r(x+15,y,2,12,trim)}
     }
   }
   entry()
 }else if(s==='activity'){
   if(b.spriteKey.endsWith('-base')&&!glow){
     const y=(top>>1)-14;
     pane(mid-49,y,98,40,11);r(mid-50,y+18,100,2,'#a89b76')
   }
   face();pane(15,top+10,w-30,24,16);entry()
 }else if(s==='round'){
   clean(0,0,w,h);
   if(!glow){
     oval(mid,base-70,mid-9,72,dark);oval(mid,base-77,mid-11,71,wall);
     for(let i=-90;i<92;i+=10){
       const y=base-74+Math.round(68*Math.sqrt(1-(i/(mid-10))**2));
       r(mid+i,y-48,7,42,'#566863');r(mid+i+1,y-48,2,42,'#a9c1b3')
     }
     for(const [y,xr,yr,col] of [[64,mid-8,96,ink],[62,mid-10,95,edge],[61,mid-18,88,roof],[57,mid-27,80,trim],[54,mid-36,71,edge],[51,mid-48,62,wall]])
       oval(mid,base-91-y,xr,yr,col);
     oval(mid,base-149,36,29,'#a5a58e');oval(mid,base-152,31,26,edge)
   }
   entry()
 }else if(s==='tech'&&b.spriteKey==='gym-west'){
   face();
   for(let i=0;i<n;i++)pane(14,top+8+20*i,w-28,14,10);
   if(!glow){
     for(let x=17;x<w-16;x+=15){r(x,top+1,4,base-top-1,'#a57e62');r(x,top+1,2,base-top-1,trim)}
     oval(mid,top,mid-6,30,dark);oval(mid,top-6,mid-7,31,edge);oval(mid,top-8,mid-12,26,snow?'#d8e6ed':'#9a7a66')
   }
   entry()
 }else if(s==='tower'||s==='power'||s==='storage'||s==='white'||s==='research'||s==='industrial'||s==='science'||s==='slots'||s==='high'||s==='ochre'){
   face();
   for(let j=0;j<n;j++){
     const y=top+8+20*j;
     if(!glow){
       r(9,y+14,w-18,2,dark);r(9,y+14,w-18,1,edge);
       if(s==='storage'||s==='high')r(9,y-3,w-18,3,'#b24935')
     }
     const stride=s==='slots'?13:s==='ochre'?22:s==='white'?36:46;
     const cells=Math.max(1,Math.floor((w-24)/stride)),step=(w-24)/cells;
     for(let i=0;i<cells;i++){
       const x=Math.round(14+i*step),wide=Math.round(step)-(s==='slots'?9:s==='ochre'?8:6);
       if(!b.noDoor&&j>=n-2&&x<mid+27&&x+wide>mid-27)continue;
       if(s==='slots'&&!glow){r(x,y-1,6,18,'#31434c');r(x+2,y,2,16,'#748d95')}
       else pane(x,y,wide,13,s==='ochre'?8:11)
     }
   }
   if(s==='research'&&!glow){
     for(let x=24;x<w-18;x+=91){r(x,top+2,9,base-top-6,'#933f31');r(x,top+2,6,base-top-6,'#c66c4d')}
   }
   if(s==='tower'){
     pane(w-68,top+5,55,base-top-12,14);
     if(!glow)for(let x of [w-73,w-38])r(x,top,7,base-top,edge)
   }
   entry()
 }
}
