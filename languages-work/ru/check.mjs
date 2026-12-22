// node check.mjs : ru/ru1..3.txt against todo.json
import fs from 'fs';const T=import.meta.dirname+'/';const keys=JSON.parse(fs.readFileSync(T+'../keys-all.json'));const todo=JSON.parse(fs.readFileSync(T+'todo.json'));const got=new Map();let bad=0;const say=x=>{bad++;console.log(x)};
const S=s=>[...new Set(s.match(/\{\w*\}/g)??[])].sort().join();
for(const f of fs.readdirSync(T).filter(f=>/^ru\d\.txt$/.test(f)))for(const r of fs.readFileSync(T+f,'utf8').split('\n').filter(Boolean)){const m=r.match(/^(\d+)([|#])(.+)$/);if(!m){say('not a line: '+r);continue}got.set(+m[1],m)}
let d=0;for(const i of todo){const g=got.get(i),e=keys[i];if(!g){say('missing '+i);continue}d++;const p=e.one!=null;if((g[2]==='#')!==p){say(i+' needs '+(p?'#':'|'));continue}
const F=p?g[3].split('||'):[g[3]];if(p&&F.length!==3)say(i+' has '+F.length+' forms, needs 3');for(const t of F){if(S(t)!==S(e.text))say(`${i} slots ${S(e.text)} vs ${S(t)}`);if(/ \[\w+\]$/.test(t))say(i+' drop the [hint]');if(e.text.length<=16&&t.length>e.text.length*2.2+4)say(`${i} LONG "${e.text}" -> "${t}"`)}}
console.log(`ru: ${d}/${todo.length} done, ${bad} to look at`);
