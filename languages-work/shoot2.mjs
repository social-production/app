// node shoot2.mjs <base> <out> <lang…>: signed in once, every main screen per language, light (dark too with DARK=1)
import { mkdirSync } from 'node:fs';
const [,, base, out, ...langs] = process.argv; const L = await import('./t2/lib.mjs'); const {founders}=await import('./t2/event-flow.mjs');
const p0=await L.device(); const words24=founders()[Number(process.env.WHO??0)].phrase.split(' '); await L.phraseSignIn(p0, words24).catch(()=>L.phraseSignIn(p0, words24)); const ctx=p0.context();
const items=(await(await fetch('http://localhost:8080/index/projects')).json()).items;
const kind=i=>i.mode==='event'?'events':i.mode==='help_request'||i.mode==='help'?'help-requests':i.mode==='thread'?'threads':i.mode==='post'?'posts':'projects';
const uniq=[...new Map(items.map(i=>[kind(i)+(i.phase??''),i])).values()].filter((x,i,a)=>a.filter(y=>kind(y)===kind(x)).indexOf(x)<2);
const things=uniq.map(i=>`/${kind(i)}/${encodeURIComponent(i.id)}`).slice(0,8);
const base_=['/','/calendar','/messages','/notifications','/assets','/assets/guide','/network','/settings','/map','/create/project','/create/event','/create/help-request','/create/thread','/create/post','/create/community','/search','/people','/feedback','/about','/invites','/profile','/platform','MENU','LANG'];
const routes=process.env.ROUTES?process.env.ROUTES.split(',').flatMap(r=>r==='T'?things:[r]):[...base_,...things];
const check=(pg)=>pg.evaluate(()=>{const W=innerWidth,r=[];for(const e of document.querySelectorAll('button,a,h1,h2,h3,label,span,strong,b,p,input')){if(!e.offsetParent)continue;const txt=(e.innerText||e.placeholder||'').trim();if(!txt)continue;const q=e.getBoundingClientRect();if(!q.width||q.bottom<0||e.closest('.left-rail,.right-rail,[data-own-swipe]'))continue;const cs=getComputedStyle(e);
 let clip=e.scrollWidth>e.clientWidth+2&&cs.overflowX!=='visible'&&!e.classList.contains('sr-only')&&!e.closest('.scroll')&&cs.overflowX!=='auto'&&cs.overflowX!=='scroll';let sc=false;for(let a=e.parentElement;a;a=a.parentElement){const o=getComputedStyle(a).overflowX;if(o==='auto'||o==='scroll'){sc=true;break}}
 if(clip||(!sc&&(q.right>W+2||q.left<-2)))r.push(`${clip?'CLIP':'OUT'} ${e.tagName}.${String(e.className).slice(0,30)} "${txt.slice(0,40)}" ${Math.round(q.left)}..${Math.round(q.right)}`)}for(const e of document.querySelectorAll('input[placeholder],textarea[placeholder]')){if(!e.offsetParent||e.value||e.tagName==='TEXTAREA')continue;const cs=getComputedStyle(e);const c=document.createElement('canvas').getContext('2d');c.font=cs.font;const w=c.measureText(e.placeholder).width,room=e.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight);if(w>room+1)r.push(`HINT cut "${e.placeholder}" ${Math.round(w)}>${Math.round(room)}`)}return{r:[...new Set(r)].slice(0,8),sw:document.documentElement.scrollWidth}});

for(const lang of langs){const dir=`${out}/${lang}`;mkdirSync(dir,{recursive:true});await p0.evaluate(l=>{localStorage.setItem('sp_language',l);for(const k of Object.keys(localStorage))if(/^(project-page:|rail-cache-)/.test(k))localStorage.removeItem(k)},lang);
const words=await(async()=>{const r=await fetch(base+'/_app/immutable/words/'+lang+'.js');const w={};new Function('self','globalThis',await r.text())(w,w);return w.spWords??{}})().catch(()=>({}));const said=new Set(Object.values(words).filter(x=>typeof x==='string'));const seen=new Set();
const english=async(pg,name)=>{const T=await pg.evaluate(()=>{const o=[];const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);while(w.nextNode()){const e=w.currentNode.parentElement;if(!e||/SCRIPT|STYLE/.test(e.tagName))continue;for(const x of w.currentNode.data.split('·'))if(x.trim())o.push(x.trim())}for(const e of document.querySelectorAll('[aria-label],[title],[placeholder]'))for(const a of['aria-label','title','placeholder'])if(e.getAttribute(a))o.push(e.getAttribute(a).trim());return o});
for(const x of T){const v=words[x];if(((v&&v!==x)||(/^[A-Z][a-z]+( [a-z]+){2,}/.test(x)&&lang!=='x'))&&!seen.has(x)&&!said.has(x)){seen.add(x);console.log(lang,'ENGLISH',name,'|',x.slice(0,90))}}};
const snap=async(pg,i,name)=>{await english(pg,name);const f=`${dir}/${String(i).padStart(2,'0')}-${name}`;await pg.screenshot({path:f+'.png'});if(process.env.DARK){await pg.emulateMedia({colorScheme:'dark'});await pg.waitForTimeout(500);await pg.screenshot({path:f+'-dark.png'});await pg.emulateMedia({colorScheme:'light'})}const o=await check(pg);if(o.r.length||o.sw>(process.env.WIDE?1280:390))console.log(lang,name,o.sw,o.r.join('\n   '))};
let q=0;await Promise.all([0,1,2,3].map(async()=>{const pg=await ctx.newPage();if(process.env.WIDE)await pg.setViewportSize({width:1280,height:800});pg.on('pageerror',e=>console.log(lang,'PAGEERROR',e.message));
while(q<routes.length){const i=q++;const r=routes[i];try{
await pg.goto(base+(r[0]==='/'?r:r==='LANG'?'/settings':'/'));await L.signedIn(pg).catch(()=>console.log('not signed in',r));await pg.waitForTimeout(1500);for(let k=0;k<15&&await pg.locator('.skeleton,[class*=skeleton],.boot,[aria-busy=true]').count();k++)await pg.waitForTimeout(700);
const name=r.replace(/[^a-z]+/gi,'_').slice(0,20)||'home';
if(r==='MENU'){await pg.locator('nav button, .bottom-nav button, .mobile-nav button').last().click();await pg.waitForTimeout(900)}
if(r==='LANG'){await pg.mouse.wheel(0,900);await pg.waitForTimeout(500)}
await snap(pg,i,name);
if(things.includes(r)){const tabs=pg.locator('[role=tab]');const c=Math.min(await tabs.count(),6);for(let t=1;t<c;t++){await tabs.nth(t).click().catch(()=>{});await pg.waitForTimeout(1300);await snap(pg,i,name+'_tab'+t)}}
}catch(e){console.log(lang,r,'FAILED',String(e).slice(0,150))}}await pg.close()}));console.log(lang,'done')}
process.exit();
