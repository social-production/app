import fs from 'fs';const [,,c,...x]=process.argv;const T=import.meta.dirname+'/';const k=JSON.parse(fs.readFileSync(T+'keys-all.json'));
const ids=x.length?x.map(Number):[988,989,1678,1674,1658,1646,1666,2924,19,22,553,1607,1608,1609,2632,1612,180,182,1223,2234,1770,2230,147,2061,2970,2319,987,2999,673,677,4,5,6,17,892,908,1597,1599,3466,3467,3468,3469,3470,3482,3487,3513,3573,3592];
const m=new Map();for(const f of fs.readdirSync(T+'tr').filter(f=>new RegExp(`^${c}\\d\\.txt$`).test(f)))for(const l of fs.readFileSync(T+'tr/'+f,'utf8').split('\n')){const r=l.match(/^(\d+)[|#](.*)/);if(r)m.set(+r[1],r[2])}
for(const i of ids)console.log(i,k[i].text.slice(0,230),'\n   =>',m.get(i));
