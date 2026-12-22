import glob,sys,os
from PIL import Image
d,pat,out=sys.argv[1:4]
f=[x for x in sorted(glob.glob(d+'/[0-9]*.png')) if x.endswith('-dark.png')==(pat=='dark')]
for i in range(0,len(f),7):
    im=[Image.open(x).convert('RGB').resize((390,844)) for x in f[i:i+7]]
    s=Image.new('RGB',(400*len(im),844),'red')
    for j,x in enumerate(im): s.paste(x,(400*j,0))
    s.save(f'{out}-{i//7}.png'); print(f'{out}-{i//7}.png',[os.path.basename(x)[:-4] for x in f[i:i+7]])
