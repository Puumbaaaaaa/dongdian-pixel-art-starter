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
   for(const f of fs.readdirSync('assets/sprites').filter(f=>f.endsWith('.png')))images['./assets/sprites/'+f]=data('image/png',fs.readFileSync('assets/sprites/'+f));
   src='const png='+JSON.stringify(images)+';\n'+src.replace('img.src = src;', 'img.src = png[src];')
 }
 imports['campus/'+file]=data('text/javascript',src);
}
const html=text('index.html').replace('<script type="module" src="./src/game.js"></script>','<script type="importmap">'+JSON.stringify({imports})+'</script><script type="module">import "campus/game.js"</script>');
fs.writeFileSync('play.html',html);
