import http.server, threading, os, shutil
from playwright.sync_api import sync_playwright
E=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','udvidelse'); T='/tmp/udv'; shutil.rmtree(T,ignore_errors=True); shutil.copytree(E,T)
# kun i testen: lad mail-delen køre på en prøveside
p=T+'/side.js'; s=open(p).read(); s=s.replace("document.documentElement.dataset.fupTest)","location.host==='mail.proeve.dk')"); open(p,'w').write(s)
S={'butik.proeve.dk':'<h1>Butik</h1><a id=f href="http://nordea-login.top/x">Log på din netbank</a><br><a id=n href="http://nordea-login.top/y" target=_blank>ny fane</a><br><a id=o href="http://garnhuset-eksempel.dk/">Garnhuset</a><br><a id=s href="http://andenside.dk/">www.danskebank.dk</a><br><a id=i href="http://butik.proeve.dk/to">Næste</a><a id=d href="http://butik.proeve.dk/AnyDesk.exe?h=1" download>Hent</a>',
'mail.proeve.dk':'<div class=adn><span class=gD email="service@netflix-konto.click" name="Netflix">Netflix</span><div class=a3s>Din betaling blev afvist. Opdater dine betalingsoplysninger inden 48 timer. <a href="http://netflix-konto.click/l">Opdater</a></div></div><div class=adn><span class=gD email="lone@skolen.dk" name="Lone">Lone</span><div class=a3s id=ok>Husk madpakke i morgen. Venlig hilsen Lone</div></div>',
'min-side.weebly.com':'<form><input type=password id=pw></form>'}
class H(http.server.BaseHTTPRequestHandler):
    def log_message(s,*a): pass
    def do_GET(s):
        h=s.headers.get('host','').split(':')[0]; exe='.exe' in s.path; b=(b'MZ'*50000) if exe else ('<!DOCTYPE html><meta charset=utf-8>'+S.get(h,f'<h1 id=naaet>{h}{s.path}</h1>')).encode() if s.path!='/to' else b'<h1 id=naaet>to</h1>'
        s.send_response(200); s.send_header('content-type','application/octet-stream' if exe else 'text/html'); s.send_header('content-length',str(len(b))); s.end_headers(); s.wfile.write(b)
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8803),H); threading.Thread(target=srv.serve_forever,daemon=True).start()
ok=lambda n,c:print('ok  ' if c else 'FEJL',n)
with sync_playwright() as p:
    c=p.chromium.launch_persistent_context('/tmp/udvprofil',channel='chromium',headless=True,args=[f'--disable-extensions-except={T}',f'--load-extension={T}','--host-resolver-rules=MAP * 127.0.0.1:8803','--no-proxy-server'],viewport={'width':900,'height':760})
    sw=c.service_workers[0] if c.service_workers else c.wait_for_event('serviceworker'); g=c.new_page(); g.wait_for_timeout(600)
    g.goto('http://butik.proeve.dk/'); g.click('#o'); g.wait_for_selector('#naaet'); ok('almindeligt link åbner normalt','garnhuset' in g.url)
    g.goto('http://butik.proeve.dk/'); g.click('#i'); g.wait_for_selector('#naaet'); ok('link på samme side virker',g.url.endswith('/to'))
    g.goto('http://butik.proeve.dk/'); g.click('#f'); g.wait_for_timeout(500); ok('klik på falsk Nordea bliver stoppet','butik' in g.url); g.screenshot(path='/tmp/skud/u1.png')
    g.goto('http://butik.proeve.dk/'); n=len(c.pages); g.click('#n'); g.wait_for_timeout(500); ok('ny fane bliver også stoppet',len(c.pages)==n)
    g.goto('http://butik.proeve.dk/'); g.click('#s'); g.wait_for_timeout(500); ok('link, der lyver om adressen, bliver stoppet','butik' in g.url)
    try: g.goto('http://nordea-login.top/direkte')
    except Exception: pass
    g.wait_for_timeout(900); ok('adresse skrevet direkte bliver stoppet','stop.html' in g.url); print('    ',g.inner_text('main').replace('\n',' | ')[:330]); g.screenshot(path='/tmp/skud/u2.png')
    ok('knap til den rigtige Nordea',g.get_attribute('#k a','href')=='https://www.nordea.dk/')
    g.click('.lille'); g.click('.lille'); g.wait_for_selector('#naaet',timeout=5000); ok('man kan åbne alligevel efter to tryk','nordea-login.top/direkte' in g.url)
    g.goto('http://min-side.weebly.com/'); g.wait_for_timeout(200); g.click('#pw'); g.wait_for_timeout(500); ok('kodeord på mistænkelig side giver stop',g.evaluate("document.activeElement.id")!='pw')
    g.goto('http://mail.proeve.dk/'); g.wait_for_timeout(1000); t=g.inner_text('body'); ok('falsk mail får rød advarsel i indbakken',t.count('Stop! Mailen ligner fup.')==1); g.screenshot(path='/tmp/skud/u3.png')
    g.goto('http://butik.proeve.dk/'); sw.evaluate("()=>{self.log=[];chrome.downloads.onCreated.addListener(d=>self.log.push([d.url,d.finalUrl,d.filename,d.state]))}"); g.click('#d'); g.wait_for_timeout(1500); print('    log',sw.evaluate('self.log'));
    if not sw.evaluate('self.log'): sw.evaluate("()=>chrome.downloads.download({url:'http://butik.proeve.dk/AnyDesk.exe'}).catch(e=>self.log.push(String(e)))"); g.wait_for_timeout(2000); print('    log2',sw.evaluate('self.log'),[x.url for x in c.pages])
    w=[x for x in c.pages if 'hent=1' in x.url]; ok('AnyDesk bliver stoppet med spørgsmål',bool(w)); 
    if w: print('    ',w[0].inner_text('main').replace('\n',' | ')[:260])
    c.close()
