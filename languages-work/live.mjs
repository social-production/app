// signed out, read only, live site: node live.mjs <out> <lang…>
import {chromium} from 'playwright';import {mkdirSync} from 'node:fs';const [,,out,...ls]=process.argv;mkdirSync(out,{recursive:true});
const B='https://ui-production-333c.up.railway.app';const px=process.env.HTTPS_PROXY;
const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',...(px?{proxy:{server:px}}:{})});
await Promise.all(ls.map(async l=>{const c=await b.newContext({viewport:{width:390,height:844},locale:{en:'en-AU',ru:'ru-RU',es:'es-MX',zh:'zh-CN',fr:'fr-FR',hi:'hi-IN',pt:'pt-BR',id:'id-ID',bn:'bn-BD',ar:'ar-EG'}[l],isMobile:true,hasTouch:true,ignoreHTTPSErrors:false});const p=await c.newPage();const err=[];p.on('pageerror',e=>err.push(e.message));p.on('response',r=>{if(/words\//.test(r.url()))err.push('words '+r.status())});
for(const r of ['/','/about','/map','/assets']){try{await p.goto(B+r,{timeout:45000});await p.waitForTimeout(6000);const s=await p.evaluate(()=>[document.documentElement.lang,document.documentElement.dir,document.documentElement.scrollWidth,document.body.innerText.replace(/\s+/g,' ').slice(0,90)]);console.log(l,r,JSON.stringify(s));await p.screenshot({path:`${out}/${l}${r.replace('/','-')}.png`})}catch(e){console.log(l,r,'FAIL',String(e).slice(0,120))}}
console.log(l,'errors',JSON.stringify([...new Set(err)]))}));await b.close();
