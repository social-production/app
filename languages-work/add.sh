# add.sh <code…>: write the catalogues of finished languages into lang/, list them, check
S=$(cd "$(dirname "$0")" && pwd); cd $S
for c in "$@"; do
 case $c in zh|id) f=other;; ar) f=zero,one,two,few,many,other;; *) f=one,other;; esac
 node check.mjs $c | grep -v ' LONG ' | tail -4
 node tr/conv.mjs $c $S/lang $f
 python3 -I - $c $S/lang <<'P'
import sys,re
c,r=sys.argv[1:]
L={'fr':('Français','fr-FR'),'hi':('हिन्दी','hi-IN'),'pt':('Português','pt-BR'),'id':('Bahasa Indonesia','id-ID'),'bn':('বাংলা','bn'),'ar':('العربية','ar')}
order=['ru','es','zh','fr','hi','pt','id','bn','ar']
p=r+'/ui/src/lib/i18n/languages.ts'; s=open(p,encoding='utf8').read()
if c in L and f"value: '{c}'" not in s:
    line=f"  {{ value: '{c}', label: '{L[c][0]}', locale: '{L[c][1]}'{', rtl: true' if c=='ar' else ''} }},\n"
    have=[x for x in order[:order.index(c)] if f"value: '{x}'" in s][-1]
    s=re.sub(rf"(  \{{ value: '{have}'.*\n)",lambda m:m[1]+line,s); open(p,'w',encoding='utf8').write(s)
p=r+'/ui/src/app.html'; h=open(p,encoding='utf8').read()
codes=[x for x in order if f"value: '{x}'" in s]
h=re.sub(r'var words = \{[^}]*\}','var words = { '+', '.join(x+': 1' for x in codes)+' }',h); open(p,'w',encoding='utf8').write(h)
P
 (cd lang; npx prettier --config ui/.prettierrc --write "ui/src/lib/i18n/$c*" "ui/src/lib/i18n/$c/*" >/dev/null)
done
cd lang; node scripts/strings.mjs | grep -v ru:; node scripts/strings.mjs --check
