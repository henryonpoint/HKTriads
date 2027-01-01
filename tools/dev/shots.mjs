// node tools/dev/shots.mjs <outdir> <quality> name:x,y,z,tx,ty,tz[,rain[,fov]] ...
import {createRequire} from 'module';const {chromium}=createRequire('/')('playwright');const [,,out,q,...L]=process.argv
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:1280,height:720}});
p.on('console',m=>{const t=m.text();if(!/vite|GPU stall|GL Driver/.test(t))console.log(t.slice(0,1500))});p.on('pageerror',e=>{console.log('ERR',e.message,e.stack?.slice(0,300));process.exit(1)});await p.goto('http://localhost:5173/?q='+q);await p.waitForFunction('window.ready',null,{timeout:110000})
for(const s of L){const[n,a]=s.split(':');const t=Date.now();console.log(n,await p.evaluate(a=>shot(...a),a.split(',').map(Number)),Date.now()-t,'ms');await p.screenshot({path:`${out}/${n}.png`})}await b.close()
