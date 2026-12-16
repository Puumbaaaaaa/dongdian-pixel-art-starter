import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const text=p=>fs.readFileSync(p,'utf8');
const data=(mime,b)=>'data:'+mime+';base64,'+Buffer.from(b).toString('base64');
const imports={};
for(const file of fs.readdirSync('src').filter(f=>f.endsWith('.js'))){
 let src=text('src/'+file).replaceAll("from './","from 'campus/");
 if(file==='game.js'){
   const images={};
   for(const f of fs.readdirSync('assets/sprites').filter(f=>f.endsWith('.png')&&!f.startsWith('xin_bridge')))images['./assets/sprites/'+f]=data('image/png',fs.readFileSync('assets/sprites/'+f));
   src='const png='+JSON.stringify(images)+';\n'+src.replace('img.src = src;', 'img.src = png[src];')
 }
 imports['campus/'+file]=data('text/javascript',src);
}
const theme=text('valley.css').replace('./assets/fusion-pixel.woff2',data('font/woff2',fs.readFileSync('assets/fusion-pixel.woff2')));
const html=text('index.html')
 .replace('<link rel="stylesheet" href="./dorm.css">',()=>'<style>'+text('dorm.css')+'</style>')
 .replace('data-art="./assets/timber.png"',()=> 'data-art="'+data('image/png',fs.readFileSync('assets/timber.png'))+'"')
 .replace('<link rel="stylesheet" href="./valley.css">',()=>'<style>'+theme+'</style>').replace('<script type="module" src="./src/game.js"></script>','<script type="importmap">'+JSON.stringify({imports})+'</script><script type="module">import "campus/game.js"</script>');
fs.writeFileSync('play.html',html);
