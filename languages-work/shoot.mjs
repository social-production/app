// node shoot.mjs <base> <lang> <outDir> — signed in as dev founder one, phone width, all main screens, with an overflow report
import { readFileSync, mkdirSync } from 'node:fs';
const [,, base, lang, out] = process.argv; mkdirSync(out,{recursive:true});
process.argv[2]=base; const L = await import('/tmp/claude-0/s/913259675012/scratchpad/e2e/lib.mjs');
const {founders}=await import('/tmp/claude-0/s/913259675012/scratchpad/e2e/event-flow.mjs');
const one=founders()[0]; const p=await L.device({hasTouch:true,isMobile:true,viewport:{width:390,height:844}});
await L.phraseSignIn(p, one.phrase.split(' ')).catch(()=>L.phraseSignIn(p, one.phrase.split(' ')));
await p.evaluate(l=>localStorage.setItem('sp_language',l),lang);
p.on('pageerror',e=>console.log('PAGEERROR',e.message));
const items=(await(await fetch('http://localhost:8080/index/projects')).json()).items;
const kind=i=>i.mode==='event'?'events':i.mode==='help_request'||i.mode==='help'?'help-requests':i.mode==='thread'?'threads':i.mode==='post'?'posts':'projects';const uniq=[...new Map(items.map(i=>[i.mode,i])).values()];console.log(uniq.map(i=>i.mode).join());
const things=uniq.map(i=>`/${kind(i)}/${encodeURIComponent(i.id)}`).slice(0,6);
const routes=process.env.ROUTES?process.env.ROUTES.split(',').flatMap(r=>r==='T'?things:[r]):['/','/calendar','/messages','/notifications','/assets','/assets/guide','/network','/settings','/map','/create/project','/create/event','/create/help-request','/create/thread','/create/community','/search','/people','/feedback','/about','/invites','/profile',...things];
const check=()=>p.evaluate(()=>{const W=innerWidth,r=[];for(const e of document.querySelectorAll('button,a,h1,h2,h3,label,span,strong,b,p,input')){if(!e.offsetParent)continue;const txt=(e.innerText||e.placeholder||'').trim();if(!txt)continue;const q=e.getBoundingClientRect();if(!q.width||q.bottom<0||e.closest('.left-rail,.right-rail,[data-own-swipe]'))continue;const cs=getComputedStyle(e);
 let clip=e.scrollWidth>e.clientWidth+2&&cs.overflowX!=='visible'&&!e.classList.contains('sr-only')&&!e.closest('.scroll')&&cs.overflowX!=='auto'&&cs.overflowX!=='scroll';let sc=false;for(let a=e.parentElement;a;a=a.parentElement){const o=getComputedStyle(a).overflowX;if(o==='auto'||o==='scroll'){sc=true;break}}
 if(clip||(!sc&&(q.right>W+2||q.left<-2)))r.push(`${clip?'CLIP':'OUT'} ${e.tagName}.${String(e.className).slice(0,30)} "${txt.slice(0,40)}" ${Math.round(q.left)}..${Math.round(q.right)}`)}return{r:[...new Set(r)].slice(0,8),sw:document.documentElement.scrollWidth}});
let n=0;const words=await(async()=>{const r=await fetch(base+'/_app/immutable/words/'+lang+'.js');if(!r.ok)return{};const w={};new Function('self','globalThis',await r.text())(w,w);return w.spWords??{}})();const seen=new Set();
const english=async(name)=>{const T=await p.evaluate(()=>{const o=[];const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);while(w.nextNode()){const e=w.currentNode.parentElement;if(!e||/SCRIPT|STYLE/.test(e.tagName))continue;for(const x of w.currentNode.data.split('·'))if(x.trim())o.push(x.trim())}for(const e of document.querySelectorAll('[aria-label],[title],[placeholder]'))for(const a of['aria-label','title','placeholder'])if(e.getAttribute(a))o.push(e.getAttribute(a).trim());return o});
for(const x of T){const v=words[x];if(((v&&v!==x)||(/^[A-Z][a-z]+( [a-z]+){2,}/.test(x)&&lang!=='x'))&&!seen.has(x)&&!Object.values(words).includes(x)){seen.add(x);console.log('ENGLISH',name,'|',x.slice(0,90))}}};
const snap=async(name)=>{await english(name);const f=`${out}/${String(n++).padStart(2,'0')}-${name}`;await p.screenshot({path:f+'.png'});const o=await check();if(o.r.length||o.sw>390)console.log(name,o.sw,o.r.join('\n   '))};
for(const r of routes){await p.goto(base+r);await L.signedIn(p).catch(()=>console.log('not signed in',r));await p.waitForTimeout(2500);for(let i=0;i<24&&await p.locator('.skeleton,[class*=skeleton]').count();i++)await p.waitForTimeout(1000);const name=r.replace(/[^a-z]+/gi,'_').slice(0,20)||'home';await snap(name);
 if(things.includes(r)){const tabs=p.locator('[role=tab]');for(let i=1;i<Math.min(await tabs.count(),6);i++){await tabs.nth(i).click().catch(()=>{});await p.waitForTimeout(1800);await snap(name+'_tab'+i)}}
 if(r==='/settings'){const s=p.locator('main button, main summary, main a').filter({hasNot:p.locator('input')});}
}
await p.context().newPage; console.log('done',n);process.exit();
