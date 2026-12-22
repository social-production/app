// every key in a repo → JSON lines {text,one,file}
const r=process.argv[2];const {scanAll}=await import(r+'/scripts/strings/scan.mjs');const {outsideTexts}=await import(r+'/scripts/strings/outside.mjs');
const m=new Map();for(const s of scanAll(r))for(const k of s.keys)if(!m.has(k.text))m.set(k.text,{text:k.text,one:k.one,f:s.file});
for(const e of outsideTexts(r))if(!m.has(e.text))m.set(e.text,{text:e.text,one:e.plural?e.one:undefined,f:'~'+[...e.files][0]});
for(const v of m.values())console.log(JSON.stringify(v));
