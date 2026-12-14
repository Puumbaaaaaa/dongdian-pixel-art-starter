import {BEDS,WORLD_COLS,WORLD_ROWS} from './core.js';

const canvas=(w,h)=>{let a=document.createElement('canvas');a.width=w;a.height=h;return a};
export function academic(key){
 const tech=key==='sports-center',w=tech?336:384,h=tech?160:242;
 const pack={};
 for(const type of ['body','winter','glow','shadow']){
   const img=pack[type]=canvas(w,h),c=img.getContext('2d'),snow=type==='winter',glow=type==='glow';
   function rect(x,y,a,b,col){c.fillStyle=col;c.fillRect(x,y,a,b)}
   const ink='#393745',base=tech?'#cbd1bc':'#d8ddc9',rim=snow?'#f6faff':'#f3f0d9',shadow=tech?'#879389':'#8a9889';
   if(type==='shadow'){rect(18,h-78,w-18,76,'#18224861');continue}
   function section(x,y,width,bottom,n,center){
     const left=15+Math.round((width-30)%21/2),r=bottom-y-n*25-12;
     if(!glow){
       rect(x-1,y-2,width+2,bottom-y+4,ink);rect(x,y,width,bottom-y,shadow);
       rect(x+2,y+2,width-4,r-5,snow?'#c8dced':'#575e68');
       for(let i=0;i<r-6;i+=5)rect(x+3,y+3+i,width-6,1,snow?'#daecf7':'#646975');
       for(let i=26;i<width-20;i+=48){
         rect(x+i,y+11,14,8,'#35425450');rect(x+i-3,y+8,13,7,'#353746');rect(x+i-2,y+7,11,5,snow?'#f6faff':'#939396')
       }
       rect(x,y,width,2,rim);rect(x,y,2,r,rim);rect(x+width-3,y,2,r,rim);
       rect(x,y+r,width,bottom-y-r,base);rect(x,y+r,width,6,'#4e404b70');
       rect(x-2,y+r-4,width+4,5,ink);rect(x-2,y+r-5,width+4,3,rim);
       rect(x+1,bottom-5,width-2,6,'#69616a');
     }
     for(let j=0;j<n;j++){
       const v=bottom-24-j*25;
       if(!glow){rect(x,v+18,width,2,shadow);rect(x,v+17,width,1,rim)}
       for(let t=x+left-6;t<x+width-14;t+=21){
         if(center&&j===0&&Math.abs(t+6-w/2)<23)continue;
         if(glow){if((t*37+j*13)%5<3)rect(t,v,12,14,'#ffb956bb');continue}
         rect(t-2,v-2,16,19,shadow);rect(t-1,v-1,14,16,ink);rect(t,v,12,14,j%2?'#617081':'#566578');
         rect(t,v,12,3,'#394555');rect(t,v+4,12,1,ink);rect(t+5,v,1,14,ink);rect(t+1,v+6,1,7,'#8e9faa');
         rect(t-2,v+14,16,2,rim);rect(t-1,v+16,14,1,shadow)
       }
     }
     if(!glow)for(const k of [x+2,x+width-6]){rect(k,y+r,5,bottom-y-r,shadow);rect(k,y+r,3,bottom-y-r,rim)}
   }
   section(10,22,w-20,h-17,tech?3:6,false);section(w/2-44,6,88,h-10,tech?3:6,true);
   if(tech){
     c.clearRect(w/2-39,36,78,h-69);
     if(!glow){
       rect(w/2-39,36,78,h-69,'#283b46');
       for(let j=0;j<4;j++)for(let i=0;i<7;i++){
         rect(w/2-37+i*11,38+j*22,9,20,(i+j)%3?'#325563':'#4b717a');
         rect(w/2-37+i*11,39+j*22,2,18,'#76969b')
       }
     }
   }
   if(!glow){
     rect(w/2-23,h-36,46,25,ink);rect(w/2-17,h-32,34,21,'#405063');
     for(let i=-16;i<=16;i+=8)rect(w/2+i,h-32,2,21,'#272e3a');
     rect(w/2-29,h-40,58,6,shadow);rect(w/2-29,h-41,58,3,rim);
     for(let i=0;i<4;i++){rect(w/2-24-i*2,h-12+i*3,48+i*4,3,shadow);rect(w/2-24-i*2,h-12+i*3,48+i*4,1,rim)}
   }else rect(w/2-17,h-32,34,21,'#ffd588bb');
 }
 return pack
}

// 按 48960780/f 和 48960784/f 分开处理高主楼与低门厅，四层贴图同步。
export function teachingHalls(first,second){
 for(const k of ['body','winter','glow','shadow']){
   const src=first[k],w=src.width,out=first[k]=canvas(w,src.height+72),c=out.getContext('2d');
   c.drawImage(src,0,0,w,112,0,0,w,112);
   for(let j=0;j<3;j++)c.drawImage(src,0,112,w,24,0,112+j*24,w,24);
   c.drawImage(src,0,112,w,src.height-112,0,184,w,src.height-112);
   if(k==='body'||k==='winter'){
     c.textAlign='center';c.font='bold 20px "Microsoft YaHei",sans-serif';
     for(const [j,t] of [...'东北电力大学'].entries()){
       const x=w/2+(j-2.5)*29;
       c.fillStyle='#50444a';c.fillRect(x-1,19,3,10);c.fillText(t,x+1,24);
       c.fillStyle='#ca3d32';c.fillText(t,x,22)
     }
   }
   const old=second[k],h=old.height,base=second[k]=canvas(old.width,h),d=base.getContext('2d');
   d.drawImage(old,0,158,old.width,h-158,0,158,old.width,h-158);
   if(k==='shadow')continue;
   if(k!=='glow'){
     const r=(x,y,a,b,col)=>{d.fillStyle=col;d.fillRect(x,y,a,b)};
     r(16,52,416,108,'#514f5a');r(18,54,412,101,k==='winter'?'#d3e1e8':'#928880');
     for(let y=59;y<152;y+=6)r(20,y,408,1,'#30273744');
     r(16,52,416,4,'#eae2d5');r(16,154,416,4,'#faf1db');
     for(let i=0;i<69;i++){
       const a=18+(i*.64|0);
       r(224-a,85+i,a*2,1,'#33495c');r(227-a,85+i,a*2-6,1,i%12<2?'#a9babe':'#567789');
       for(let j=-2;j<=2;j++)r(224+Math.round(a*j/3),85+i,2,1,'#b4c3c4')
     }
   }else d.clearRect(0,0,old.width,159);
 }
}

export function enrich(c,grid,snow,hash){
 const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
 const white=snow?'#edf8ff':'#fff2d5',curb=snow?'#92aabe':'#746861';
 for(let j=1;j<WORLD_ROWS-1;j++)for(let i=1;i<WORLD_COLS-1;i++){
   const k=j*WORLD_COLS+i,t=grid[k],x=i*16,y=j*16;
   if(t===4){
     if(grid[k-1]!==4){rect(x,y,2,16,'#343749');rect(x-2,y,2,16,white)}
     if(grid[k+1]!==4)rect(x+14,y,2,16,'#343749');
     if(grid[k-WORLD_COLS]!==4){rect(x,y,16,2,'#343749');rect(x,y-2,16,2,white)}
     if(grid[k+WORLD_COLS]!==4)rect(x,y+14,16,2,'#343749');
   }else if(!t){
     if(grid[k-1])rect(x,y,2,16,'#24354650');
     if(grid[k-WORLD_COLS])rect(x,y,16,3,'#24354640');
     if(snow)continue;
     let r=hash(i,j);
     if(r%6===0)for(let q=0;q<5;q++){
       const a=x+(hash(q,r)%14),b=y+(hash(r,q)%13);
       rect(a,b,1,3,'#45643c');rect(a+1,b+1,2,1,'#95b457');
       if(q===0){rect(a-1,b,3,1,r%2?'#f4cfae':'#ffe581');rect(a,b-1,1,1,'#fef4c0')}
     }
   }
 }
 for(const y of [592,1408]){
   for(let x=8;x<2496;x+=48)rect(x,y+39,19,2,'#e8d59787');
   for(const x of [264,692,1072,1412,1928,2160])for(let i=0;i<7;i++)rect(x-28,y+6+i*10,56,5,'#f7eed6bb')
 }
 // 三合院航拍中是方形铺地和一圈浅石边带，中心留空。
 rect(977,976,190,254,white);rect(980,979,184,248,curb);
 for(let j=0;j<20;j++)for(let i=0;i<15;i++){
   const x=982+i*12,y=981+j*12;
   rect(x,y,12,12,snow?'#d4e2ea':['#b8aa99','#bbae9e','#b4a798','#baaa99'][hash(i,j)%4]);
   rect(x,y,12,1,'#796a622e');rect(x,y,1,12,'#fff7e12b')
 }
 rect(1054,1083,36,36,white);rect(1055,1084,34,34,snow?'#dae5f0':'#c9bdab');
 rect(1071,1084,1,34,'#81756477');rect(1055,1100,34,1,'#81756477');
 for(const {x,y,w,h} of BEDS){
   rect(x+3,y+4,w,h,'#18224850');rect(x,y,w,h,curb);rect(x+1,y,w-2,h-4,white);
   rect(x+4,y+3,w-8,h-10,snow?'#a5bacf':'#314934');
   for(let i=6;i<w-8;i+=4)for(let j=2;j<h-10;j+=4){
     let v=hash(x+i,y+j),a=x+i,b=y+j-v%4;
     rect(a,b,5,5,snow?'#c5d8ea':'#54733c');rect(a,b,4,2,snow?'#f6fdff':'#88a74d');
     if(!snow&&v%3){rect(a,b,3,2,['#ea9b58','#f67572','#ffbdad','#fae291'][v%4]);rect(a+1,b-1,1,2,white)}
   }
 }
}
