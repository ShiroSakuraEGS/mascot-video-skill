import cv2,numpy as np
R='/home/user/mascot-video-skill/videos/river-civilization/rig/'
h=cv2.imread('u4.png',-1); X0,Y0=880,1080   # hand.jpg 座標原點
def poly(pts):
    m=np.zeros(h.shape[:2],'uint8'); cv2.fillPoly(m,[np.int32([(x+X0,y+Y0) for x,y in pts])],255); return m
save=lambda n,a:cv2.imwrite(R+n+'.webp',a,[cv2.IMWRITE_WEBP_QUALITY,94])
# 杯子＋近側手：去掉遠側手、蒸氣、遠側袖子
cup=h.copy()
rim=[(134,362),(140,345),(170,328),(215,317),(270,311),(330,309),(390,312),(440,319),(466,332),(469,350),(468,392),(464,440),(452,478),(432,512),(405,540),(392,548),(394,565),(380,578),(330,587),(268,588),(262,612),(262,660),(232,690),(228,735),(150,805),(150,900),(-600,1200),(-600,470),(0,470),(134,420)]
m=poly(rim); m=cv2.GaussianBlur(m,(3,3),0)
cup[...,3]=np.minimum(cup[...,3],m)
# 補杯身右側（原本被指甲蓋住）
yy,xx=np.mgrid[0:h.shape[0],0:h.shape[1]]
nail=poly([(436,398),(480,396),(480,440),(470,462),(436,440)])>0
col=cup[Y0+455,X0+430,:3].copy(); print(col)
cup[nail,:3]=(240,142,38)
for a,b in (((469,352),(468,394)),((468,394),(464,440)),((464,440),(452,478)),((452,478),(432,512)),((432,512),(400,545))):
    cv2.line(cup,(a[0]+X0,a[1]+Y0),(b[0]+X0,b[1]+Y0),(20,12,10,255),4,cv2.LINE_AA)
cv2.line(cup,(436+X0,402+Y0),(468+X0,394+Y0),(30,30,30,255),2,cv2.LINE_AA)
save('cupsolo',cup)
# 平板用的手指
def only(n,pts):
    a=h.copy(); q=a[...,:3].astype(int); skin=((q[...,2]>185)&(q[...,2]-q[...,1]>4)&(q[...,0]>170)).astype('uint8')*255; nl=((q[...,0]>150)&(q[...,2]<130)).astype('uint8')*255 if n=='fingersR' else 0*skin; skin=cv2.morphologyEx(cv2.bitwise_and(skin|nl,poly(pts)),cv2.MORPH_CLOSE,np.ones((9,9),'uint8')); skin=cv2.dilate(skin,np.ones((7,7),'uint8')); a[...,3]=np.minimum(a[...,3],cv2.GaussianBlur(cv2.bitwise_and(skin,poly(pts)),(3,3),0)); 
    ys,xs=np.where(a[...,3]>10); print(n,xs.min(),ys.min(),xs.max(),ys.max()); save(n,a[ys.min():ys.max()+1,xs.min():xs.max()+1])
only('fingersR',[(472,300),(500,305),(540,370),(540,430),(500,510),(474,478),(466,446),(446,434),(440,414),(460,400),(474,392)])
only('fingersL',[(120,498),(200,462),(262,470),(272,500),(215,556),(262,562),(268,588),(262,606),(262,665),(228,680),(215,640),(200,560),(150,510)])
# 揮手
u=cv2.imread('/home/user/w/extra/upL.png',-1); u=u[172:]  # 去袖
hsv=u.astype('float32'); 
b,g,r=[hsv[...,i] for i in range(3)]; lum=(b+g+r)/3
sk=lum>110; hsv[sk,0]=np.clip(b[sk]*1.03+3,0,255); hsv[sk,1]=np.clip(g[sk]*.99,0,255); u=hsv.astype('uint8'); u=cv2.rotate(u,cv2.ROTATE_180); save('wave',u); print(u.shape)
c=np.full((1400,2100,3),(168,136,232),'uint8')
def blit(a,x,y):
    H=min(a.shape[0],1400-y);W=min(a.shape[1],2100-x);a=a[:H,:W];al=a[...,3:]/255.;c[y:y+H,x:x+W]=c[y:y+H,x:x+W]*(1-al)+a[...,:3]*al
blit(cup[1080:2400,600:],0,0);blit(u,1000,50);
for i,n in enumerate(('fingersR','fingersL')):blit(cv2.imread(R+n+'.webp',-1),1400+i*250,50)
cv2.imwrite('/tmp/p.jpg',c)
