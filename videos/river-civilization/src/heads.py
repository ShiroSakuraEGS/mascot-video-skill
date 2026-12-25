import cv2,numpy as np
E=cv2.imread('u1.png',-1)
rows=[(220,884),(1025,1688),(1830,2494)]
names=['normal','happy','wink','surprised','pout','closed']
def f(c): a=c[...,3:]/255.; return (c[...,:3]*a+120*(1-a)).astype('float32')
crops={}
ref=None
for i,n in enumerate(names):
    y0,y1=rows[i//2];x0=0 if i%2==0 else 736
    c=E[y0:y1,x0:x0+736]
    G=cv2.cvtColor(f(c)/255,cv2.COLOR_BGR2GRAY)
    if ref is None: ref=G;crops[n]=c;continue
    T=ref[20:330,60:690]          # 頭髮上半（不含臉）
    pad=cv2.copyMakeBorder(G,20,20,20,20,cv2.BORDER_REPLICATE)
    r=cv2.matchTemplate(pad,T,cv2.TM_CCOEFF_NORMED);_,v,_,p=cv2.minMaxLoc(r)
    dx,dy=p[0]-20-60,p[1]-20-20
    crops[n]=cv2.warpAffine(c,np.float32([[1,0,-dx],[0,1,-dy]]),(736,664)); print(n,round(v,4),dx,dy)
for n,c in crops.items(): cv2.imwrite(f'h_{n}.png',c)
d=[np.abs(f(crops[n])-f(crops['normal'])).max(2) for n in names[1:]]
cv2.imwrite('/tmp/d.jpg',np.hstack([cv2.resize(x,None,fx=.55,fy=.55) for x in d]))
