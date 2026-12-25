import json
ph=lambda *p:''.join(f'<|phoneme_start|>{x}<|phoneme_end|>' for x in p)
L=lambda i,face,text,say,**k:{'id':i,'face':face,'text':text,'say':say,**k}
S=[
 {'id':'cafe','from':'cafeA','to':'cafeB','hold':.3,'lines':[
  L('a1','happy',['早安，我是翠鳥河川活動速報的','虛擬速報員，翠羽姐姐。'],'[happy]早安！我是翠鸟河川活动速报的虚拟速报员，翠羽姐姐。',swap=[[1.0,'normal']],gap=.35),
  L('a2','wink',['今天想跟你聊一件小事：','河流和我們的生活。'],'[relaxed]今天想跟你聊一件小事：河流和我们的生活。',swap=[[1.1,'normal']])]},
 {'id':'map','character':False,'hold':.3,'lines':[
  L('b1','normal',['很多最早的文明','都在大河旁邊長出來，'],'[relaxed]很多最早的文明，都在大河旁边长出来，',gap=.15),
  L('b2','normal',['像尼羅河、兩河流域、','印度河和黃河。'],'像尼罗河、两河流域、印度河和黄河。',gap=.4),
  L('b3','happy',['因為有水，才能種田；'],'因为有水，才能种田；',gap=.2),
  L('b4','normal',['有了糧食，人才能定居，','慢慢形成城市。'],'有了粮食，人才能定居，慢慢形成城市。')]},
 {'id':'egypt','character':False,'hold':.3,'lines':[
  L('c1','normal',['古埃及人會觀察尼羅河每年漲水，','決定什麼時候播種。'],'古埃及人会观察尼罗河每年涨水，决定什么时候播种。',gap=.35),
  L('c2','happy',['河流就像一本','很早的季節月曆。'],'[happy]河流就像一本很早的季节月历。')]},
 {'id':'port','character':False,'hold':.2,'lines':[
  L('d1','happy',['台灣也有這樣的故事。'],'[happy]台湾也有这样的故事。',gap=.35),
  L('d2','normal',['以前淡水河上船隻往來，','大稻埕因為碼頭熱鬧起來。'],'以前淡水河上船只往来，大稻'+ph('cheng2')+'因为码头热闹起来。')]},
 {'id':'field','character':False,'hold':.35,'lines':[
  L('d3','normal',['人們挖水圳','把河水引到田裡，'],'人们挖水'+ph('zun4')+'把河水引到田里，',gap=.15),
  L('d4','normal',['像台北的瑠公圳、','南部的嘉南大圳，'],'像台北的'+ph('liu2')+'公'+ph('zun4')+'、南部的嘉南大'+ph('zun4')+'，',gap=.2),
  L('d5','happy',['養出一片片稻田。'],'养出一片片稻田。')]},
 {'id':'modern','character':False,'hold':.35,'lines':[
  L('e1','normal',['到了現在，','我們喝的水、吃的米、'],'到了现在，我们喝的水、吃的米、',gap=.12),
  L('e2','happy',['週末散步的河濱公園，','都還和河流連在一起。'],'周末散步的河滨公园，都还和河流连在一起。',gap=.4),
  L('e3','closed',['只是太習慣了，','常常沒注意到它。'],'[relaxed]只是太习惯了，常常没注意到它。')]},
 {'id':'site','from':'padA','to':'padB','hold':.4,'lines':[
  L('f1','normal',['如果想帶孩子認識家附近的河，','我先飛去幫你看過了。'],'[happy]如果想带孩子认识家附近的河，我先飞去帮你看过了。',swap=[[2.6,'wink']],gap=.35),
  L('f2','normal',['翠鳥整理了','開放報名的河川活動，'],'翠鸟整理了开放报名的河川活动，',gap=.2),
  L('f3','happy',['什麼時候、在哪裡、','要不要費用，都寫清楚了。'],'什么时候、在哪里、要不要费用，都写清楚了。',swap=[[1.6,'normal']])]},
 {'id':'end','from':'waveA','to':'waveB','hold':3,'lines':[
  L('g1','normal',['你家附近有一條','什麼樣的河呢？'],'[happy]你家附近有一条什么样的河呢？',gap=.3),
  L('g2','wink',['留言告訴我。'],'[happy]留言告诉我。',gap=.35),
  L('g3','happy',['河面見！'],'[excited]河面见！',swap=[[1.6,'normal']])]},
]
P={'title':'河流和我們的生活','speaker':'翠羽姐姐','rig':'','width':1080,'height':1920,'fps':30,'scenery':False,'images':{'cafe':'rig/cafe.jpg','site':'site.webp','river':'river.webp','logo':'logo.webp'},
 'voice':{'id':'1593f893ae4943448d0123ed72b28524','model':'s3-pro-free','speed':1.0},
 'music':{'file':'music.mp3','end':79.9,'gain':.85},
 'theme':{'font':'Chiron Hei HK','pixelFont':'Silkscreen','fontCss':'https://fonts.googleapis.com/css2?family=Chiron+Hei+HK:wght@500;700&family=Silkscreen&display=block',
  'colors':{'ink':'#0B3B52','panel':'#FFF8EC','muted':'#4C6470','soft':'#CDEFFF','accent':'#17BEBB','accent2':'#8FE3CF','particle':'#FFF3D6','pattern':'#ffffff'},
  'background':['#CDEFFF','#8FE3CF'],'pattern':'none','particles':'none','transition':'fade'},
 'scenes':S}
json.dump(P,open('/home/user/mascot-video-skill/videos/river-civilization/project.json','w'),ensure_ascii=False,indent=1)
