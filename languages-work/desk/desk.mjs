// the real desktop app in each language, on a throwaway local network
import {writeFileSync,mkdirSync} from 'node:fs';const APP=process.argv[2],out=process.argv[3];mkdirSync(out,{recursive:true});
const D='http://127.0.0.1:4444';const wd=async(m,p,b)=>{const r=await fetch(D+p,{method:m,headers:{'content-type':'application/json'},...(b===undefined?{}:{body:JSON.stringify(b)})});const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(m+p+JSON.stringify(j.value??j).slice(0,300));return j.value};
const s=await wd('POST','/session',{capabilities:{alwaysMatch:{'tauri:options':{application:APP}}}});const S='/session/'+s.sessionId;const js=(b,...a)=>wd('POST',S+'/execute/sync',{script:b,args:a});
const wait=t=>new Promise(r=>setTimeout(r,t));const until=async(w,c,t=60000,...a)=>{const e=Date.now()+t;for(;;){const v=await js(c,...a).catch(()=>0);if(v)return v;if(Date.now()>e)throw new Error('timeout '+w+': '+await js('return document.body.innerText.slice(0,600)').catch(()=>'?'));await wait(400)}};
const shot=async n=>writeFileSync(`${out}/${n}.png`,Buffer.from(await wd('GET',S+'/screenshot'),'base64'));
const go=async p=>wd('POST',S+'/url',{url:(await js('return location.origin'))+p});
const click=(l,sel='button, a, [role=tab]')=>until('btn '+l,`const [l,s]=arguments;const b=[...document.querySelectorAll(s)].find(b=>b.innerText.trim()===l&&b.offsetParent!==null&&!b.disabled);if(b)b.click();return !!b`,60000,l,sel);
const fill=(l,t)=>until('field '+l,`const [l,t]=arguments;const i=[...document.querySelectorAll('label')].find(x=>x.querySelector('.field-label')?.innerText.trim()===l)?.querySelector('input,textarea');if(!i)return false;i.value=t;i.dispatchEvent(new Event('input',{bubbles:true}));return true`,60000,l,t);
const L=['ru','es','zh','fr','hi','pt','id','bn','ar'];
const info=async(l,p)=>console.log(l,p,JSON.stringify(await js(`return [document.documentElement.lang,document.documentElement.dir,self.spWordsFor||null,document.documentElement.scrollWidth<=innerWidth,document.title,document.body.innerText.replace(/\\s+/g,' ').slice(0,60)]`)));
try{
 await wd('POST',S+'/window/rect',{width:1200,height:800}).catch(()=>0);
 await until('shell',`return document.querySelector('.shell[data-signed-in="false"]')`,180000);console.log('app up',await js('return location.href+" "+navigator.language'));
 for(const l of L){await js(`localStorage.setItem('sp_language',arguments[0])`,l);await go('/onboarding');await wait(1800);await info(l,'onboarding');await shot(l+'-0onboarding')}
 await js(`localStorage.setItem('sp_language','en')`);await go('/onboarding');
 await click('Sign up');await fill('Username','desk'+Date.now().toString(36).slice(-5));await click('Next');
 const w=await until('phrase',`const w=[...document.querySelectorAll('ol.grid li')].map(l=>l.innerText.split(/\\s+/).pop());return w.length===24?w:null`);await click("I've written them down");
 for(const n of await js(`return [...document.querySelectorAll('.field-label')].map(l=>Number(l.innerText.match(/Word #(\\d+)/)?.[1])).filter(Boolean)`))await fill('Word #'+n,w[n-1]);
 await click('Next');await click('I agree to the community agreement','label');await click('Create account');await until('signed in',`return document.querySelector('.shell[data-signed-in="true"]')`,240000);console.log('signed up');
 for(const l of L)for(const p of ['/network','/settings','/']){await js(`localStorage.setItem('sp_language',arguments[0])`,l);await go(p);await until('signed in',`return document.querySelector('.shell[data-signed-in="true"]')`,90000).catch(e=>console.log(l,p,'slow'));await wait(2500);await info(l,p);await shot(l+'-'+(p==='/'?'3home':p==='/network'?'1network':'2settings'))}
}catch(e){console.log('FAILED',String(e).slice(0,900));await shot('fail').catch(()=>0)}finally{await wd('DELETE',S).catch(()=>0)}
