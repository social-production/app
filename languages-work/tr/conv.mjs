// node conv.mjs <code> <repo> : tr/<code>*.txt → ui/src/lib/i18n/<code>/partN.ts + <code>.ts
import fs from 'fs';const [,,code,repo,cats='one,other']=process.argv;const T='/tmp/claude-0/-home-user-app/52cbd661-e4f8-51a9-b0f7-9c0d46148c96/scratchpad/work/';
const keys=JSON.parse(fs.readFileSync(T+'keys-all.json'));const C=cats.split(',');const seen=new Map();const bad=[];
const rows=fs.readdirSync(T+'tr').filter(f=>new RegExp(`^${code}\\d*\\.txt$`).test(f)).sort().flatMap(f=>fs.readFileSync(T+'tr/'+f,'utf8').split('\n').filter(Boolean));
for(const r of rows){const m=r.match(/^(\d+)([|#])(.*)$/s);if(!m){bad.push('? '+r);continue}const k=keys[+m[1]];if(!k){bad.push('no key '+r);continue}
if(!!k.one!==(m[2]==='#'))bad.push('kind '+r);
if(m[2]==='#'){const f=m[3].split('||');if(f.length!==C.length)bad.push('forms '+r);seen.set(+m[1],[k.text,Object.fromEntries(C.map((c,i)=>[c,f[i]]))])}else seen.set(+m[1],[k.text,m[3]])}
const miss=keys.map((k,i)=>i).filter(i=>!seen.has(i));
const skip=/^(noopener noreferrer|min\(80%, 1200px\))$/;
const dir=`${repo}/ui/src/lib/i18n/${code}`;fs.rmSync(dir,{recursive:true,force:true});fs.mkdirSync(dir,{recursive:true});
const q=s=>JSON.stringify(s);const all=[...seen.entries()].sort((a,b)=>a[0]-b[0]).map(e=>e[1]).filter(e=>!skip.test(e[0]));const uniq=[...new Map(all)];
const parts=[];const per=130;for(let i=0;i<uniq.length;i+=per){const n=parts.length+1;parts.push(n);
fs.writeFileSync(`${dir}/part${n}.ts`,`import type { Entry } from '../languages.ts';\n\nexport const part${n}: Record<string, Entry> = {\n${uniq.slice(i,i+per).map(([k,v])=>`  ${q(k)}: ${typeof v==='string'?q(v):`{ ${Object.entries(v).map(([c,x])=>`${c}: ${q(x)}`).join(', ')} }`},`).join('\n')}\n};\n`)}
fs.writeFileSync(`${repo}/ui/src/lib/i18n/${code}.ts`,`import type { Entry } from './languages.ts';\n${parts.map(n=>`import { part${n} } from './${code}/part${n}.ts';`).join('\n')}\n\n/** Machine translation (ADR 0166); a native speaker's check is welcome. Words: docs/GLOSSARY.md. */\nexport const ${code}: Record<string, Entry> = {\n${parts.map(n=>`  ...part${n},`).join('\n')}\n};\n`);
console.log(code,uniq.length,'entries',parts.length,'files; missing',miss.length,miss.slice(0,60).join(' '));bad.forEach(b=>console.log('BAD',b));
