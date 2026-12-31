# Prøver hjælperen i appen: uden server, med server, tale, kodeord
import http.server, threading, functools, json, os
from playwright.sync_api import sync_playwright
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','app'); UD='/tmp/skud'; os.makedirs(UD,exist_ok=True)
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8806),functools.partial(H,directory=R)); threading.Thread(target=srv.serve_forever,daemon=True).start(); U='http://127.0.0.1:8806/'
def ok(n,c):
    print('ok  ' if c else 'FEJL',n); assert c,n
with sync_playwright() as p:
    b=p.chromium.launch(); c=b.new_context(viewport={'width':390,'height':844},device_scale_factor=1.5); sendt=[]; svar={'nu':None}
    def rute(r):
        if svar['nu'] is None: return r.abort()
        if '/spoerg' not in r.request.url: sendt.append(r.request.url); return r.fulfill(status=200,content_type='application/json',headers={'access-control-allow-origin':'*'},body='[]')
        if r.request.method=='OPTIONS': return r.fulfill(status=200,headers={'access-control-allow-origin':'*','access-control-allow-headers':'content-type'})
        sendt.append(r.request.post_data); r.fulfill(status=200,content_type='application/json',headers={'access-control-allow-origin':'*'},body=json.dumps(svar['nu']))
    c.route('**/*.workers.dev/**',rute); g=c.new_page(); fejl=[]; g.on('pageerror',lambda e:fejl.append(str(e)))
    vent=lambda n:g.wait_for_function(f"document.querySelectorAll('#samtale .b1:not(#taenker)').length=={n}&&!document.getElementById('taenker')")
    sidst=lambda:g.locator('#samtale .b1').last
    g.goto(U); g.wait_for_timeout(500); g.screenshot(path=UD+'/h0.png',full_page=True); g.click('[data-hjaelper=ny]'); g.wait_for_timeout(400); g.screenshot(path=UD+'/h1.png')
    g.click('#valgene button:nth-child(3)'); vent(2); ok('uden server svarer reglerne','kode' in sidst().inner_text()); g.click('#valgene button:has-text("Ja")'); vent(3); ok('ja til kode giver rød','farlig' in sidst().get_attribute('class')); g.wait_for_timeout(500); g.screenshot(path=UD+'/h2.png')
    g.click('#valgene button:has-text("jeg gav en kode")'); vent(4); ok('skaden er sket: bank og MitID','33 98 00 10' in sidst().inner_text().replace('\u00a0',' ') and 'banks nummer' in sidst().inner_text()); g.wait_for_timeout(500); g.screenshot(path=UD+'/h3.png',full_page=True)
    svar['nu']={'svar':'<img src=x onerror=alert(1)> Læg på nu. Har du givet dem noget?','niveau':'farlig','handling':'laeg_paa','valg':['Nej','<b>Ja</b>']}
    g.goto(U+'#besked'); g.reload(); g.fill('#tekst','Nordea: bekræft din kode 4711 her https://nordea-login.example/hemmelig?id=77 cpr 010203-1234'); g.click('#tjek'); g.wait_for_timeout(400); g.click('[data-hjaelper=sag]'); g.wait_for_timeout(300); g.fill('#sig','Hvad skal jeg gøre? min pinkode er 9988'); g.press('#sig','Enter'); vent(2)
    ok('AI-svar vises som tekst, ikke kode',g.locator('#samtale img').count()==0 and '<img' in sidst().inner_text()); ok('rigtigt nummer som knap','70 33 33 33' in sidst().inner_text().replace('\u00a0',' ')); ok('hemmeligheder sendes ikke',any('samtale' in x for x in sendt) and not any(h in x for x in sendt for h in ('9988','4711','010203','example/hemmelig')))
    print('     sendt:',[x[:60] for x in sendt if 'tjek' in x],[json.loads(x)['sag']['tekst'] for x in sendt if 'samtale' in x],[json.loads(x)['samtale'][-1]['t'] for x in sendt if 'samtale' in x]); (0); g.wait_for_timeout(400); g.screenshot(path=UD+'/h4.png')
    g.click('#tilbage'); g.wait_for_timeout(200); ok('tilbage går til svaret',g.url.endswith('#svar'))
    g.goto(U+'#kodeord'); g.wait_for_timeout(300); g.fill('#ordet','Pandekage'); g.click('#gemord'); ok('ordet er skjult','Pandekage' not in g.inner_text('section.vis')); g.click('#seord'); ok('og kan vises','Pandekage' in g.inner_text('section.vis')); g.screenshot(path=UD+'/h5.png',full_page=True)
    g.goto(U+'#besked'); g.wait_for_timeout(200); g.fill('#tekst','Hej mor, jeg har tabt min telefon. Det her er mit nye nummer. Skriv til mig på WhatsApp'); g.click('#tjek'); g.wait_for_timeout(300); ok('"hej mor" minder om kodeordet',g.is_visible('#kodekort')); g.screenshot(path=UD+'/h6.png')
    g.goto(U+'#opkald'); g.wait_for_timeout(200); g.select_option('#hvem','familie'); g.click('#tjekopkald'); g.wait_for_timeout(300); ok('opkald fra "familien" minder om kodeordet',g.is_visible('#kodekort'))
    for w in (320,360): 
        g.set_viewport_size({'width':w,'height':780})
        for v in ('','#kodeord'): g.goto(U+v); g.wait_for_timeout(150); assert g.evaluate('document.documentElement.scrollWidth<=innerWidth'),(w,v)
        g.goto(U); g.wait_for_timeout(100); g.click('[data-hjaelper=ny]'); g.wait_for_timeout(150); assert g.evaluate('document.documentElement.scrollWidth<=innerWidth'),(w,'hjaelper')
    ok('ingen fejl '+str(fejl),not fejl); b.close()
