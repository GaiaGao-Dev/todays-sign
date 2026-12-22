import sys
from PIL import Image
pre=sys.argv[1]; fs=sys.argv[2].split(','); h=int(sys.argv[3]) if len(sys.argv)>3 else 1100; out=sys.argv[4] if len(sys.argv)>4 else '/tmp/style/row.jpg'
t=[Image.open('/home/claude/ts-live/out/style/shots/%s-%s.png'%(pre,f)).convert('RGB') for f in fs]
t=[x.resize((int(x.width*h/x.height),h),Image.LANCZOS) for x in t]
s=Image.new('RGB',(sum(x.width for x in t)+8*(len(t)-1),h),(120,120,120)); x=0
for i in t: s.paste(i,(x,0)); x+=i.width+8
s.save(out,quality=92); print(s.size)
