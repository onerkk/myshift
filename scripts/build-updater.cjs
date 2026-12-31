'use strict';
// Generate a single-file bootstrap: upload update.html once from a phone.
const fs=require('node:fs'),path=require('node:path');const root=path.resolve(__dirname,'..');
let html=fs.readFileSync(path.join(root,'update/index.html'),'utf8');
// The fonts are the site's own files; opened anywhere else the page simply uses the phone's.
const css=(fs.readFileSync(path.join(root,'v4/type.css'),'utf8')+fs.readFileSync(path.join(root,'update/update.css'),'utf8')).replaceAll('url(../','url(./'),zip=fs.readFileSync(path.join(root,'update/vendor/jszip.min.js'),'utf8'),js=['update/scene.js','update/update.js'].map(f=>fs.readFileSync(path.join(root,f),'utf8')).join('\n');
html=html.replace('<html lang="zh-Hant">','<html lang="zh-Hant" data-site-root="./">').replace(/(?:<link rel="stylesheet"[^>]+>)+/,()=>'<style>'+css+'</style>').replace(/<script defer src="[^"]+"><\/script>/g,'').replace('href="../admin/"','href="./admin/index.html"').replace('href="../"','href="./"').replace('</body>',()=>'<script>'+zip.replace(/<\/script/gi,'<\\/script')+'</script><script>'+js.replace(/<\/script/gi,'<\\/script')+'</script></body>');
const out=path.join(root,'update.html');if(process.argv.includes('--check')){if(!fs.existsSync(out)||fs.readFileSync(out,'utf8')!==html)throw Error('Run node scripts/build-updater.cjs');}else fs.writeFileSync(out,html);console.log('Single-file updater verified');
