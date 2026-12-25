import cv2,numpy as np,json,os
W,H=1472,2630; R='/home/user/mascot-video-skill/videos/river-civilization/rig/'
rd=lambda f:cv2.imread(f,-1)
pre=lambda a:np.dstack([a[...,:3]*(a[...,3:]/255.),a[...,3]]).astype('float32')
def un(p): a=np.clip(p[...,3:],0,255); return np.dstack([np.clip(p[...,:3]*255/np.maximum(a,1),0,255),a]).round().astype('uint8')
def over(b,t): return t+b*(1-t[...,3:]/255.)
def save(n,a,q=92): cv2.imwrite(R+n+'.webp',a,[cv2.IMWRITE_WEBP_QUALITY,q])
hair=rd('u2.png'); names=['normal','happy','wink','surprised','pout','closed']
heads={n:rd(f'h_{n}.png') for n in names}
def g(a): p=pre(a); return cv2.cvtColor(np.clip(p[...,:3]+200*(1-p[...,3:]/255.),0,255).astype('uint8'),cv2.COLOR_BGR2GRAY)
s=cv2.SIFT_create(6000); hk,hd=s.detectAndCompute(g(hair),(hair[...,3]>200).astype('uint8')*255)
P=[];Q=[]
for n in names:
    k,d=s.detectAndCompute(g(heads[n]),(heads[n][...,3]>200).astype('uint8')*255)
    for a,b in cv2.BFMatcher().knnMatch(d,hd,k=2):
        if a.distance<.8*b.distance: P.append(k[a.queryIdx].pt);Q.append(hk[a.trainIdx].pt)
A,inl=cv2.estimateAffinePartial2D(np.float32(P),np.float32(Q),ransacReprojThreshold=9,maxIters=20000)
print(len(P),inl.sum(),A.round(3).tolist())
under=pre(hair); ymask=np.clip((np.arange(H)-1000)/40.,0,1)[:,None,None]; under=under*ymask   # 只留髮尾
# 底部淡出，接到高解析髮尾
def big(c):
    p=pre(c); f=np.clip((655-np.arange(664))/45.,0,1)[:,None,None]; p=p*f
    return np.clip(cv2.warpAffine(p,A,(W,H),flags=cv2.INTER_CUBIC),0,255)
B={n:big(heads[n]) for n in names}
box=(0,60,1100,1260)
for n in names:
    o=un(over(under,B[n]))[box[1]:box[3],box[0]:box[2]]; save('head-'+n,o)
# 部位貼片：柔邊遮罩
def patch(n,src,cx,cy,rx,ry,f=.28):
    yy,xx=np.mgrid[0:664,0:736]; r=np.sqrt(((xx-cx)/rx)**2+((yy-cy)/ry)**2); m=np.clip((1-r)/f,0,1)[...,None]
    p=np.clip(cv2.warpAffine(pre(heads[src])*m,A,(W,H),flags=cv2.INTER_CUBIC),0,255); save(n,un(p)[box[1]:box[3],box[0]:box[2]],95)
patch('m-o','surprised',414,512,36,34)
patch('m-open','happy',411,517,48,37)
patch('m-close','normal',412,511,48,34)
# 閉眼貼片：兩眼
yy,xx=np.mgrid[0:664,0:736]; m=np.zeros((664,736))
for cx,cy,rx,ry in ((345,385,75,44),(515,405,60,44)):
    r=np.sqrt(((xx-cx)/rx)**2+((yy-cy)/ry)**2); m=np.maximum(m,np.clip((1-r)/.25,0,1))
p=np.clip(cv2.warpAffine(pre(heads['closed'])*m[...,None],A,(W,H),flags=cv2.INTER_CUBIC),0,255); save('blink',un(p)[box[1]:box[3],box[0]:box[2]],95)
save('body',rd('u5.png'))
save('hands',rd('u4.png'))
bg=cv2.imread('u6.jpeg'); cv2.imwrite(R+'cafe.jpg',bg,[cv2.IMWRITE_JPEG_QUALITY,90])
np.save('A.npy',A); print(sum(os.path.getsize(R+f) for f in os.listdir(R))/1e6)
