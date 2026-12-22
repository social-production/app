// node review.mjs <repo> codes… → docs/TRANSLATION_REVIEW.md
import fs from 'fs';const S='/tmp/claude-0/-home-user-app/52cbd661-e4f8-51a9-b0f7-9c0d46148c96/scratchpad/work/';const [,,repo,...codes]=process.argv;
const keys=JSON.parse(fs.readFileSync(S+'keys-all.json'));
const ids={
'Account and recovery':[988,989,1678,1674,1658,1646,1666,2924,19,22],
'Voting and decisions':[553,1607,1608,1609,2632,1612],
'Money':[180,182,1223,2234,1770,2230,147],
'Privacy and safety':[2061,2970,2319,987,2999,673,677]};
const G=Object.entries(ids).map(([g,l])=>[g,l]);let n=0;
const names={es:'Spanish',zh:'Mandarin (Simplified Chinese)',fr:'French',hi:'Hindi',pt:'Portuguese (Brazil)',id:'Indonesian',bn:'Bengali',ar:'Arabic'};
const cell=s=>s.replace(/\|/g,'\\|');
let o=`# The translations that matter most

Every language except English and Russian was translated by machine (ADR 0166), using the words
agreed in [GLOSSARY.md](GLOSSARY.md). No native speaker has checked them; the owner
decided on 23 Dec 2026 that they may go live without that. These ${G.flatMap(g=>g[1]).length} strings matter most: a mistake in them could cost someone their account, their money,
their vote or their privacy. If you speak one of these languages, corrections are welcome: start here.

To correct one, edit \`ui/src/lib/i18n/<code>/\` (search for the English), keep every \`{slot}\`
exactly as it is, run \`node scripts/strings.mjs --check\`, and correct it here too.

`;
for(const c of codes){const m=new Map();for(const f of fs.readdirSync(S+'tr').filter(f=>new RegExp(`^${c}\\d\\.txt$`).test(f)))for(const r of fs.readFileSync(S+'tr/'+f,'utf8').split('\n')){const x=r.match(/^(\d+)\|(.*)$/);if(x)m.set(+x[1],x[2])}
o+=`## ${names[c]} (\`${c}\`)\n\n`;for(const [g,l] of G){o+=`### ${g}\n\n| English | Translation |\n| --- | --- |\n`;for(const i of l){if(!m.has(i))throw c+i;o+=`| ${cell(keys[i].text)} | ${cell(m.get(i))} |\n`}o+='\n'}}
fs.writeFileSync(repo+'/docs/TRANSLATION_REVIEW.md',o.trimEnd()+'\n');
