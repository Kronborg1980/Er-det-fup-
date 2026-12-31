import http.server, threading, functools, sys, os
from playwright.sync_api import sync_playwright
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','app'); UD='/tmp/skud'; os.makedirs(UD,exist_ok=True)
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',8801),functools.partial(H,directory=R)); threading.Thread(target=s.serve_forever,daemon=True).start()
U='http://127.0.0.1:8801/'
with sync_playwright() as p:
    b=p.chromium.launch(); c=b.new_context(viewport={'width':390,'height':844},device_scale_factor=1.5); c.route('**/*.workers.dev/**',lambda r:r.fulfill(status=404,body='')); g=c.new_page(); fejl=[]
    g.on('pageerror',lambda e:fejl.append(str(e))); g.on('console',lambda m:fejl.append(m.text) if m.type=='error' and '404' not in m.text and 'CORS' not in m.text and 'ERR_FAILED' not in m.text else None)
    g.goto(U); g.wait_for_timeout(700); g.screenshot(path=UD+'/1hjem.png',full_page=True)
    g.click('[data-til=besked]'); g.wait_for_timeout(200); g.screenshot(path=UD+'/2besked.png',full_page=True)
    for i,(n) in enumerate(['netflix','bank','told','aegte']):
        g.goto(U+'#besked'); g.wait_for_timeout(200); g.click(f'[data-eks="{i}"]'); g.wait_for_timeout(300); print(n,'→',g.inner_text('#dom h1'),'|',[a.get_attribute('href') for a in g.query_selector_all('#sted a')]); g.screenshot(path=f'{UD}/3{n}.png',full_page=True)
    g.goto(U+'#opkald'); g.wait_for_timeout(200); g.select_option('#hvem','Nordea'); g.fill('#nr','12 34 56 78'); g.check('#b-mitid'); g.screenshot(path=UD+'/4opkald.png',full_page=True); g.click('#tjekopkald'); g.wait_for_timeout(300); print('opkald →',g.inner_text('#dom h1')); g.screenshot(path=UD+'/5opkaldsvar.png',full_page=True)
    g.click('[data-til=meld]'); g.wait_for_timeout(200); g.check('#h-kode'); g.click('#send'); g.wait_for_timeout(100); print('meld →',g.inner_text('#kvit')); g.screenshot(path=UD+'/6meld.png',full_page=True)
    g.goto(U+'#hjaelp'); g.wait_for_timeout(200); g.check('#s-kode'); g.wait_for_timeout(500); g.screenshot(path=UD+'/7hjaelp.png',full_page=True)
    g.goto(U+'#find'); g.wait_for_timeout(200); g.fill('#soeg','skat'); g.wait_for_timeout(100); g.screenshot(path=UD+'/8find.png',full_page=True)
    for w in (320,360,720):
        g.set_viewport_size({'width':w,'height':800})
        for v in ['hjem','besked','opkald','hjaelp','find']:
            g.goto(U+'#'+v); g.wait_for_timeout(60); o=g.evaluate('document.documentElement.scrollWidth-innerWidth'); 
            if o>0: print('BRED',w,v,o)
    print('fejl:',fejl); b.close()
