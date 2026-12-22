// node callshots.mjs <base> <out>: one chat, a call per language pair, photographed on both phones
import {mkdirSync} from 'node:fs';import {BASE,device,signUp,messageFromProfile,errors} from './lib.mjs';
const out=process.argv[3];mkdirSync(out,{recursive:true});const st=Date.now().toString(36).slice(-4);
const [ann,bob]=[await device(),await device()];await signUp(ann,'ann'+st);await signUp(bob,'bob'+st);
await bob.goto(BASE+'/settings');const k=bob.locator('#settings-account .key');await k.waitFor({timeout:60000});const key=(await k.innerText()).trim();
await ann.goto(BASE+'/profile/'+key);await messageFromProfile(ann,'bob'+st,'hello '+st);const chat=ann.url();
for(let i=0;i<20;i++){await bob.goto(BASE+'/messages');await bob.waitForTimeout(3000);if(await bob.locator('.conversation-row').count())break}
console.log('chat ready');
const lang=async(p,l,u)=>{await p.evaluate(l=>localStorage.setItem('sp_language',l),l);await p.goto(u);await p.waitForTimeout(3500)};
const scr=p=>p.locator('.call-screen');const T=async(p)=>(await scr(p).innerText().catch(()=>'')).replace(/\s*\n\s*/g,' | ');
const over=p=>p.evaluate(()=>{const r=[];for(const e of document.querySelectorAll('.call-screen *,.call-pill *,.chat-panel .call-line *')){const q=e.getBoundingClientRect();if(q.width&&(q.left<-1||q.right>innerWidth+1))r.push(e.className+':'+(e.textContent||'').trim().slice(0,30))}return r});
for(const [a,b] of [['es','ar'],['zh','fr'],['hi','pt'],['id','bn'],['ar','ru']]){try{
 await lang(ann,a,chat);await lang(bob,b,BASE+'/');
 const call=ann.locator('header button:has(path[d*="6.6"]), .chat-header button').filter({has:ann.locator('svg')});
 const btn=ann.locator('button[data-call], button.call-button').first();let c=btn;if(!await btn.count()){c=ann.locator('.chat-actions button, header button').nth(-1)}
 if(process.env.LIST){console.log(await ann.evaluate(()=>[...document.querySelectorAll('button')].filter(b=>b.offsetParent).map(b=>b.className+'|'+(b.ariaLabel||b.innerText)).join('\n')));process.exit()}
 c=ann.locator(process.env.CALL).first();await c.click();await scr(bob).waitFor({timeout:40000});await ann.waitForTimeout(1200);
 const s=async n=>{for(const [p,l,w] of [[ann,a,'ann'],[bob,b,'bob']]){await p.screenshot({path:`${out}/${l}-${w}-${n}.png`});const o=await over(p);if(o.length)console.log(l,n,'OUT',o)}};
 await s('1ring');console.log(a,await T(ann),'##',b,await T(bob));
 await bob.locator('.call-screen button.accept').click();await ann.waitForFunction(()=>/\d\d:\d\d/.test(document.querySelector('.call-status')?.textContent||''),null,{timeout:40000});await ann.waitForTimeout(2200);
 await s('2active');console.log(a,await T(ann),'##',b,await T(bob));
 await scr(ann).locator('.icon-plain').first().click();await ann.locator('.call-pill').waitFor();await ann.waitForTimeout(400);await ann.screenshot({path:`${out}/${a}-ann-3pill.png`});console.log(a,'pill',(await ann.locator('.call-pill').innerText()).replace(/\n/g,' | '));
 await ann.locator('.call-pill').click();await ann.waitForTimeout(300);await scr(ann).locator('button.decline').click();await ann.waitForTimeout(900);await s('4ended');console.log(a,await T(ann),'##',b,await T(bob));
 await ann.waitForTimeout(6000);await bob.goto(chat);await bob.waitForTimeout(6000);await s('5lines');console.log(a,await ann.locator('.call-line').last().innerText(),'##',b,await bob.locator('.call-line').last().innerText().catch(()=>'-'));
}catch(e){console.log(a,b,'FAILED',String(e).slice(0,200));await ann.screenshot({path:`${out}/fail-${a}.png`})}}
console.log('errors',errors);process.exit();
