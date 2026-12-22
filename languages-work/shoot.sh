# shoot.sh <lang>  (builds the lang worktree and photographs it)
S=/tmp/claude-0/s/913259675012/scratchpad; cd $S/lang; (cd ui && VITE_SP_GATEWAYS=http://localhost:8080 npx vite build 2>&1 | grep -iE "error|✔")
(cd ui && exec ../node_modules/.bin/vite preview --port ${2:-4174} --strictPort) >/dev/null 2>&1 & P=$!; sleep 3
CHROMIUM_PATH=/opt/pw-browsers/chromium timeout 560 node $S/shoot.mjs http://localhost:${2:-4174} $1 $S/shots-$1; kill $P
cd $S/shots-$1 && python3 -I - <<'P'
import glob
from PIL import Image
f=sorted(glob.glob('[0-9]*.png'))
for i in range(0,len(f),6):
    im=[Image.open(x).convert('RGB').resize((390,844)) for x in f[i:i+6]]
    s=Image.new('RGB',(400*len(im),844),'white')
    for j,x in enumerate(im): s.paste(x,(400*j,0))
    s.save(f'sheet{i//6}.png')
print(len(f))
P
