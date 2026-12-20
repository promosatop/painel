import numpy as np, os
from PIL import Image
x0,y1=606000,7774200
X0,X1,Y0,Y1=651000,660800,7740800,7748100
W=(X1-X0)//2; H=(Y1-Y0)//2
M=np.zeros((H,W,3),np.uint8)
for lv in (16,8,4,2):
  P=f'/home/user/painel/assets/maquete3d/cbers/{lv}/'; sz=512*lv
  for ix in range((X0-x0)//sz,(X1-x0)//sz+1):
    for iy in range((y1-Y1)//sz,(y1-Y0)//sz+1):
      f=f'{P}{iy}_{ix}.webp'
      if not os.path.exists(f): continue
      t=Image.open(f).convert('RGBA'); f2=lv//2
      t=np.asarray(t.resize((512*f2,512*f2),Image.BILINEAR))
      px=(x0+ix*sz-X0)//2; py=(Y1-(y1-iy*sz))//2
      a0,b0=max(0,px),max(0,py); a1,b1=min(W,px+512*f2),min(H,py+512*f2)
      if a1<=a0 or b1<=b0: continue
      sub=t[b0-py:b1-py,a0-px:a1-px]; m=(sub[...,3]>0)&(sub[...,:3].sum(2)>0)
      M[b0:b1,a0:a1][m]=sub[...,:3][m]
Image.fromarray(M).save('/tmp/cor/cbers2_sede.png')
print(M.shape,(M.sum(2)==0).mean())
