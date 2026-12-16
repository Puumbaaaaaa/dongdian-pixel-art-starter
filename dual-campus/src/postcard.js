// Export the exact clean shot. The border, stamp and lettering live outside the playfield.
export function postcard(photo){
 const out=document.createElement('canvas'),w=1440,b=44,h=Math.round(photo.height*(w-b*2)/photo.width);
 out.width=w;out.height=h+266;
 const c=out.getContext('2d');c.imageSmoothingEnabled=false;
 function box(x,y,width,height,color){c.fillStyle=color;c.fillRect(x,y,width,height)}
 function label(text,x,y,size,color,font='Microsoft YaHei'){
   c.font='bold '+size+'px "'+font+'",sans-serif';c.fillStyle=color;c.fillText(text,x,y)
 }
 const paper='#fff2cb',ink='#303f3b',rust='#bc553d',cyan='#33736e';
 box(0,0,w,out.height,paper);
 for(let i=0;i<w;i+=64){
   box(i,0,27,9,rust);box(i+32,0,27,9,cyan);
   box(i,out.height-9,27,9,cyan);box(i+32,out.height-9,27,9,rust)
 }
 box(b-5,b-5,w-b*2+10,h+10,ink);c.drawImage(photo,b,b,w-b*2,h);
 c.translate(b,h+b);
 label('东 电 谷',0,90,53,ink,'SimSun');
 box(230,50,3,44,'#e1b679');
 label('芯园',264,89,40,cyan,'SimSun');
 label('今天，我看见鱼又游回了荷叶间。',2,151,28,'#775541','KaiTi');
 // The lakeside bench on a perforated portrait stamp.
 const x=1216,y=29;
 box(x-4,y-4,144,158,cyan);
 for(let i=0;i<=140;i+=14){for(const v of [y-6,y+149])box(x+i-5,v,7,7,paper)}
 for(let i=0;i<=144;i+=14){for(const u of [x-6,x+135])box(u,y+i+2,7,7,paper)}
 box(x+6,y+6,124,138,paper);box(x+12,y+12,112,97,'#9ed3bf');
 box(x+12,y+88,112,21,'#62a692');box(x+87,y+24,21,21,'#fff0a4');
 c.save();c.translate(x+68,y+100);c.scale(4,4);box(-10,-8,20,2,ink);box(-8,-10,16,2,ink);box(-9,-6,3,5,ink);box(6,-6,3,5,ink);c.restore();
 label('芯 园',x+40,y+136,21,ink);
 c.save();c.translate(1121,102);c.rotate(-.14);c.strokeStyle=rust;c.lineWidth=3;
 for(const r of [62,70]){c.beginPath();c.arc(0,0,r,0,2*Math.PI);c.stroke()}
 c.textAlign='center';label('芯  园',0,-20,21,rust);label('净湖留念',0,17,24,rust);label('06 / 06',0,45,16,rust,'Consolas');
 for(const y of [-10,24])box(-58,y,116,2,rust);
 c.restore();
 for(let j=0;j<3;j++){
   c.beginPath();c.strokeStyle=rust;c.lineWidth=3;
   for(let i=0;i<216;i++)c.lineTo(836+i,78+j*21+Math.sin(i*.064)*8);c.stroke()
 }
 return out.toDataURL('image/png')
}
