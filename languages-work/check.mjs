// node check.mjs <code> [part…] : problems in tr/<code>N.txt against src/N.txt
import fs from 'fs';const T=import.meta.dirname+'/';const [,,code,...only]=process.argv;
const F={zh:1,id:1,ar:6}[code]??2;const keys=JSON.parse(fs.readFileSync(T+'keys-all.json'));
const slots=s=>[...new Set(s.match(/\{\w+\}/g)??[])].sort().join();let bad=0,done=0,todo=0;const say=x=>{bad++;console.log(x)};
for(const f of fs.readdirSync(T+'src').filter(f=>/^\d+\.txt$/.test(f)).sort()){const n=f.replace('.txt','');if(only.length&&!only.includes(n))continue;
const want=fs.readFileSync(T+'src/'+f,'utf8').split('\n').map(l=>l.match(/^(\d+)([|#])/)).filter(Boolean);const p=`${T}tr/${code}${n}.txt`;if(!fs.existsSync(p)){say('no file '+p);todo+=want.length;continue}
const got=new Map();for(const r of fs.readFileSync(p,'utf8').split('\n').filter(Boolean)){const m=r.match(/^(\d+)([|#])(.+)$/);if(!m){say(`${n}: not a line: ${r}`);continue}if(got.has(m[1]))say(`${n}: twice ${m[1]}`);got.set(m[1],m)}
for(const [,i,k] of want){todo++;const g=got.get(i);if(!g){say(`${n}: missing ${i}`);continue}done++;const e=keys[+i];if(g[2]!==k){say(`${n}: ${i} needs ${k}`);continue}
const fs_=k==='#'?g[3].split('||'):[g[3]];if(k==='#'&&fs_.length!==F)say(`${n}: ${i} has ${fs_.length} forms, needs ${F}`);
fs_.forEach((t,j)=>{const free=code==='ar'&&j<3&&k==='#';const w=slots(e.text),h=slots(t);if(w!==h&&!(free&&w.split(',').filter(x=>x!=='{n}').join()===h))say(`${n}: ${i} slots ${w} vs ${h}: ${t}`);if(/ \[\w[^\]]*\]$/.test(t)&&/\[/.test(e.text))say(`${n}: ${i} drop the [hint]`);if(e.text.length<=16&&t.length>e.text.length*2.2+4)say(`${n}: ${i} LONG "${e.text}" -> "${t}"`);if(/^\s|\s$/.test(t)!==/^\s|\s$/.test(e.text))say(`${n}: ${i} edge spaces`)})}
for(const i of got.keys())if(!want.some(w=>w[1]===i))say(`${n}: unknown ${i}`)}
console.log(`${code}: ${done}/${todo} done, ${bad} to look at`);
