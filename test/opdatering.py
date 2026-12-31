# Viser appen den nye udgave rigtigt?
import http.server, threading, functools, json, os
from playwright.sync_api import sync_playwright
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','app')
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8808),functools.partial(H,directory=R)); threading.Thread(target=srv.serve_forever,daemon=True).start()
def ok(n,c): print('ok  ' if c else 'FEJL',n); assert c,n
with sync_playwright() as p:
    b=p.chromium.launch()
    def aabn(ver,kode=10,udg='let',sig='aa'):
        c=b.new_context(viewport={'width':390,'height':844}); c.route('**/*.workers.dev/**',lambda r:r.abort()); c.route('**/version.json',lambda r:r.fulfill(status=200 if ver else 404,content_type='text/plain',headers={'access-control-allow-origin':'*'},body=json.dumps(ver) if ver else 'x'))
        c.add_init_script("window.FupAndroid={status:()=>JSON.stringify({udgave:'%s',kode:%d,signatur:'%s',notis:true,besked:true,link:true,opkald:true,fjern:[],log:[]}),aabn(){},laes(){},lyt(){},link:u=>window.u=u}"%(udg,kode,sig)); g=c.new_page(); g.goto('http://127.0.0.1:8808/'); g.wait_for_timeout(500); return g
    g=aabn({'kode':12,'signatur':'aa','url':'https://ond.side/x.apk','nyt':['Hjælperen','<img src=x onerror=alert(1)>']}); ok('viser ny udgave',g.is_visible('#ny') and 'Hjælperen' in g.inner_text('#ny')); ok('nyheder er kun tekst',g.locator('#ny img').count()==0); g.click('#hentny'); ok('henter altid fra den faste adresse',g.evaluate('u')=='https://github.com/Kronborg1980/Er-det-fup-/raw/hent/er-det-fup-let.apk'); ok('siger Opdater','Opdater' in g.inner_text('#ny ol') and 'Afinstaller' not in g.inner_text('#ny')); g.screenshot(path='/tmp/skud/ny.png')
    g=aabn({'kode':12,'signatur':'bb','nyt':[]}); g.click('#hentny'); ok('anden nøgle: afinstaller først','Afinstaller' in g.inner_text('#ny'))
    ok('samme udgave: intet vist',not aabn({'kode':10}).is_visible('#ny')); ok('ældre udgave: intet vist',not aabn({'kode':9}).is_visible('#ny')); ok('intet net: intet vist',not aabn(None).is_visible('#ny')); ok('fuld udgave: Play Butik klarer det',not aabn({'kode':99},udg='fuld').is_visible('#ny')); b.close()
