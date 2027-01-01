// node tools/dev/view.mjs <out.png> "<query>" [w] [h]   (needs `npm run dev` on :5173)
import {createRequire} from 'module';const {chromium}=createRequire('/')('playwright');const [,,out,q,w=1400,h=800]=process.argv
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:+w,height:+h}})
p.on('console',m=>{if(m.type()!='debug'&&!/GPU stall|GL Driver/.test(m.text()))console.log(m.text())});p.on('pageerror',e=>{console.log('ERR',e.message);process.exit(1)});await p.goto('http://localhost:5173/tools/dev/viewer.html?'+q);await p.waitForFunction('window.ready',null,{timeout:60000});await p.screenshot({path:out});await b.close()
