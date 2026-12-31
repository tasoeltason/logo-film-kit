// node src/capture.mjs stills 1.2,2.0 outdir | node src/capture.mjs range from to outdir [step]
import http from 'http';import fs from 'fs';import path from 'path';import{chromium}from'playwright-core';
const [mode,...a]=process.argv.slice(2),root=process.cwd();
const mt={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.woff2':'font/woff2'};
const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));if(!f.startsWith(root)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':mt[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)}).listen(0,'127.0.0.1');
await new Promise(r=>srv.on('listening',r));
const b=await chromium.launch({channel:'chrome',headless:true}),p=await b.newPage({viewport:{width:1920,height:1080}});
p.on('pageerror',e=>console.log('PAGE',e.message));p.on('console',m=>m.type()==='error'&&!/404/.test(m.text())&&console.log('CON',m.text()));
await p.goto(`http://127.0.0.1:${srv.address().port}/index.html`);await p.waitForFunction('window.ready',null,{timeout:15000});
const snap=async(t,f)=>{await p.evaluate(t=>window.draw(t),t);await p.screenshot({path:f,type:'jpeg',quality:97})};
if(mode==='stills'){fs.mkdirSync(a[1],{recursive:true});for(const t of a[0].split(','))await snap(+t,`${a[1]}/s_${(+t).toFixed(2).padStart(5,'0')}.jpg`)}
else{fs.mkdirSync(a[2],{recursive:true});const n=+(a[3]||1);for(let f=+a[0];f<+a[1];f+=n)await snap(f/60+1e-4,`${a[2]}/f_${String(f/n).padStart(5,'0')}.jpg`)}
await b.close();srv.close();
