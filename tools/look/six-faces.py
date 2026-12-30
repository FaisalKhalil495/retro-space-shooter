# six.py <picture> <out>: where each of the six is, and how they look at radio and conversation size
import sys
from PIL import Image, ImageChops
A=Image.open(sys.argv[1]).convert('RGB'); w,h=A.width//3,A.height//2; print(A.size)
bg=A.getpixel((4,4)); cells=[A.crop((c*w,r*h,c*w+w,r*h+h)) for r in range(2) for c in range(3)]
boxes=[]
for q in cells:
    d=ImageChops.difference(q,Image.new('RGB',q.size,bg)).convert('L').point(lambda v:255 if v>40 else 0); boxes.append(d.getbbox())
print(boxes)
W=Image.new('RGB',(6*300,300+190),(12,14,24))
for i,(q,b) in enumerate(zip(cells,boxes)):
    W.paste(q.crop((b[0],b[1],b[2],b[3])).resize((int(300*(b[2]-b[0])/(b[3]-b[1])),300),1).crop((0,0,298,300)),(i*300,0))
    cx=(b[0]+b[2])//2+15; H=q.crop((cx-125,b[1]-8,cx+125,b[1]+242)); W.paste(H.resize((171,171),1),(i*300+20,310))
W.save(sys.argv[2])
