'use strict';
// Run after changing a startup file: node scripts/update-shell.cjs
// For each release, also bump CACHE_NAME in sw.js and app.js's ?v= in index.html.
// CI can verify the pinned complete release with node scripts/update-shell.cjs --check.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const vista=fs.readFileSync(path.join(root,'v4/vista.js'),'utf8'),scene=/V='(\w+)'/.exec(vista)[1],atlas=/ATLAS='(\w+)'/.exec(vista)[1];
const version=f=>/V='(\w+)'/.exec(fs.readFileSync(path.join(root,f),'utf8'))[1],heaven=version('v4/heaven.js'),wild=version('v4/wild.js'),bolt=version('v4/bolt.js'),objects=version('v4/icons3d.js'),type=/V=(\w+)/.exec(fs.readFileSync(path.join(root,'v4/type.css'),'utf8'))[1];
const paths=['index.html',
  ...[...html.matchAll(/<link rel="stylesheet" href="\.\/([^"]+)"/g)].map(m=>m[1]),
  ...[...html.matchAll(/<script defer src="\.\/([^"]+)"/g)].map(m=>m[1]),
  ...['day','night','overcast','storm'].map(key=>'images/scene/plate-'+key+'.webp'),
  ...['serif-core','serif-more','figures','num'].map(key=>'fonts/'+key+'.woff2?v='+type),
  ...['atlas','spin-sun','spin-moon','spin-mug','spin-sunset','coins'].map(key=>'images/ui3d/'+key+'.webp?v='+objects),
  // The index of real places, the photographed skies and the offline scene; photos of places are kept by v4/vista.js.
  'images/scene/index.json?v='+atlas,'images/scene/home.webp','images/scene/m/Q10904046.webp',
  ...['clear','fair','cloud','gray','storm','gold','glow','dusk'].map(key=>'images/scene/sky/'+key+'.webp?v='+scene),
  // Real stars, the moon and the list of films and calls.
  'images/scene/stars.json?v='+heaven,'images/scene/moon.webp?v='+heaven,'wild/index.json?v='+wild,'images/scene/bolts.webp?v='+bolt,
  // The pictures behind the weather on each calendar block carry the version of the script that draws them.
  'images/scene/cells.webp?v='+/v4\/board-wx\.js\?v=(\d+)/.exec(html)[1],
  'manifest.json','icons/icon-192x192.png','icons/icon-512x512.png','icons/icon-apple.png'];
const entries=paths.map(asset=>({path:asset,sha256:crypto.createHash('sha256').update(fs.readFileSync(path.join(root,asset.split('?')[0]))).digest('hex')}));
const sw=path.join(root,'sw.js'),source=fs.readFileSync(sw,'utf8');
const ledger=/const CORE_SHELL = \[[\s\S]*?\];/;
if(!ledger.test(source))throw Error('Missing startup release manifest in sw.js');
const next=source.replace(ledger,'const CORE_SHELL = '+JSON.stringify(entries,null,2)+';');
if(process.argv.includes('--check')){
  if(next!==source)throw Error('Startup files changed: run node scripts/update-shell.cjs before deployment.');
}else if(next!==source){fs.writeFileSync(sw,next);}
console.log('Complete startup release verified: '+entries.length+' files');
