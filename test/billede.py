import http.server, threading, functools, os, time
from playwright.sync_api import sync_playwright
from PIL import Image, ImageFilter, ImageEnhance, ImageDraw
import random
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','app'); UD='/tmp/skud'
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8802),functools.partial(H,directory=R)); threading.Thread(target=srv.serve_forever,daemon=True).start()
SMS=lambda bg,fg,bob,fra,t:f'<body style="margin:0;background:{bg};color:{fg};font:17px/1.35 Roboto,Arial"><div style="padding:14px 18px;font-size:20px">&#8592; {fra}</div><div style="padding:30px 18px;font-size:13px;text-align:center;opacity:.7">torsdag 31. dec. 11.42</div><div style="margin:0 60px 0 16px;background:{bob};border-radius:20px;padding:12px 16px">{t}</div></body>'
MAIL=lambda emne,navn,mail,t:f'<body style="margin:0;background:#fff;color:#1f1f1f;font:16px/1.5 Arial"><div style="padding:18px"><div style="font-size:23px;margin-bottom:18px">{emne}</div><div style="font-weight:700">{navn}</div><div style="color:#555;font-size:14px">{mail}</div><hr style="border:0;border-top:1px solid #ddd;margin:16px 0">{t}</div></body>'
T=[('sms lys','farlig',SMS('#fff','#111','#e8eaed','Nordea','Nordea: Din konto er midlertidigt spærret. Bekræft dine oplysninger inden 24 timer her: https://nordea-sikkerhed.top/login')),
('sms mørk','farlig',SMS('#111','#eee','#2c2f33','PostNord','PostNord: Din pakke er tilbageholdt. Betal gebyret på 19,00 kr. for ny levering: https://postnord-levering.info/dk')),
('mail netflix','farlig',MAIL('Din konto er sat på pause','Netflix','service@netflix-konto.click','<p>Kære kunde</p><p>Vi kunne ikke trække din betaling. Opdater dine betalingsoplysninger inden 48 timer, ellers bliver dit abonnement lukket.</p><p style="background:#e50914;color:#fff;padding:12px 20px;display:inline-block">Opdater nu</p>')),
('mail bank','farlig',MAIL('Mistænkelig aktivitet','Danske Bank Sikkerhed','danskebank.support@gmail.com','<p>Hej.</p><p>Vi har stoppet en overførsel på 9.800 kr. Ring til din rådgiver på 12 34 56 78 med det samme.</p><p>Venlig hilsen<br>Danske Bank</p>')),
('ægte sms','ukendt',SMS('#fff','#111','#e8eaed','Tandlægen','Husk din tid hos tandlægen i morgen kl. 10.15. Kan du ikke komme, så ring på 12 34 56 78. Hilsen Tandlægerne')),
('ægte mail','ukendt',MAIL('Din tid er bekræftet','Salon Saks','info@salonsaks-hjoerring.dk','<p>Hej Birgit</p><p>Du har tid til klip tirsdag d. 12. januar kl. 13.00. Afbud senest dagen før.</p><p>Venlig hilsen<br>Salon Saks</p>'))]
def foto(f,ud):
    im=Image.open(f).convert('RGB'); w,h=im.size; h=min(h,int(w*1.25)); im=im.crop((0,0,w,h)); bg=Image.new('RGB',(w+260,h+260),(70,60,52)); bg.paste(im,(130,130)); W,HH=bg.size
    bg=bg.rotate(2.2,resample=Image.BICUBIC,fillcolor=(70,60,52)); q=(18,30,0,HH,W,HH-40,W-46,0); bg=bg.transform((W,HH),Image.QUAD,q,Image.BICUBIC)
    g=Image.linear_gradient('L').resize((W,HH)).rotate(90,expand=False); sk=Image.new('RGB',(W,HH),(25,22,30)); bg=Image.composite(bg,Image.blend(bg,sk,.45),g); bg=bg.filter(ImageFilter.GaussianBlur(1.1)); px=bg.load(); random.seed(4)
    for _ in range(W*HH//6):
        x,y=random.randrange(W),random.randrange(HH); d=random.randint(-26,26); px[x,y]=tuple(max(0,min(255,c+d)) for c in px[x,y])
    bg.save(ud,quality=72)
with sync_playwright() as p:
    b=p.chromium.launch(); m=b.new_context(viewport={'width':412,'height':620},device_scale_factor=2.6).new_page(); fil=[]
    for i,(n,f,h) in enumerate(T): m.set_content(h); m.wait_for_timeout(80); a=f'{UD}/ind{i}.png'; m.screenshot(path=a); foto(a,f'{UD}/ind{i}f.jpg'); fil+= [(n,f,a),(n+' (foto)',f,f'{UD}/ind{i}f.jpg')]
    k=b.new_context(viewport={'width':390,'height':844}); k.route('**/*.workers.dev/**',lambda r:r.abort()); g=k.new_page(); g.on('pageerror',lambda e:print('FEJL',e)); g.on('console',lambda m:print('console',m.text) if m.type=='error' else None); ok=0; ud=[]
    for n,f,a in fil:
        g.goto('http://127.0.0.1:8802/#besked'); g.wait_for_timeout(150); t=time.time(); g.set_input_files('#fgalleri',a); g.wait_for_function("location.hash=='#svar'||document.getElementById('besked-info')",timeout=60000); c=g.evaluate("document.getElementById('dom').className.replace('led ','')"); txt=g.evaluate("document.getElementById('tekst').value"); h=c==f; ok+=h
        print('ok  ' if h else 'FEJL',n,'→',c,f'{time.time()-t:.1f}s'); 
        if not h or 'foto' in n and n.startswith('mail n'): print('     ',repr(txt)[:420])
    print(ok,'af',len(fil)); b.close()
