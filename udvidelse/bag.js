/* Kører i baggrunden: tjekker hver side, før den åbner, og hver fil, der hentes. Intet gemmes eller sendes, ud over 5 tegn af et fingeraftryk til den fælles liste. */
importScripts('konfig.js', 'kendte.js', 'motor.js', 'ord.js');
const API = (globalThis.FupKonfig.api || '').replace(/\/$/, ''), husk = new Map();
const sha = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');
const lov = async () => (await chrome.storage.session.get('lov')).lov || [];
async function faelles(dom) { // spørg den fælles liste, højst hvert 10. minut pr. side
  if (!API || !dom) return null; const g = husk.get(dom); if (g && Date.now() - g.t < 6e5) return g.s;
  try { const h = await sha('side:' + dom), r = await (await fetch(`${API}/tjek?p=${h.slice(0, 5)}`, { signal: AbortSignal.timeout(2500) })).json(), s = r.find(x => x.h === h) || null; if (husk.size > 2000) husk.clear(); husk.set(dom, { t: Date.now(), s }); return s; } catch { return null; }
}
async function doem(url) {
  const x = Fup.link(url), s = x.firma || x.niveau === 'kendt' ? null : await faelles(x.dom);
  if (s?.status === 'farlig') { x.niveau = 'farlig'; x.grunde.unshift({ p: 99, t: 'Andre har meldt siden. ' + s.hvorfor }); } else if (s?.status === 'pas' && x.niveau === 'ukendt') { x.niveau = 'pas'; x.grunde.unshift({ p: 50, t: s.hvorfor }); } else if (s?.status === 'aegte' && x.niveau === 'pas') x.niveau = 'ukendt';
  x.sted = x.udgiver ? Fup.sted(x.udgiver) : null; return x;
}
async function stop(tabId, url) { await chrome.storage.session.set({ ['stop' + tabId]: url }); chrome.tabs.update(tabId, { url: chrome.runtime.getURL('stop.html') + '?t=' + tabId }).catch(() => { }); }
chrome.webNavigation.onBeforeNavigate.addListener(async d => {
  if (d.frameId !== 0 || !/^https?:/.test(d.url)) return; const x = Fup.link(d.url); if ((await lov()).includes(x.dom)) return;
  if (x.niveau === 'farlig') return stop(d.tabId, d.url); const y = await doem(d.url); if (y.niveau === 'farlig') stop(d.tabId, d.url);
});
chrome.downloads.onCreated.addListener(async d => { // programmer til fjernstyring og programmer fra mistænkelige sider
  const n = (d.filename || d.finalUrl || d.url || '').toLowerCase(), x = Fup.link(d.referrer || d.finalUrl || d.url || ''), fjern = FupKendte.fjernNavne.some(f => n.includes(f.replace(/ /g, ''))) || x.fjern;
  if (!fjern && !(/\.(exe|msi|scr|bat|cmd|vbs|js|jar|dmg|pkg|iso|apk)(\?|$)/.test(n) && ['farlig', 'pas'].includes(x.niveau))) return;
  const [t] = await chrome.tabs.query({ active: true, lastFocusedWindow: true }); try { await chrome.downloads.pause(d.id); } catch { }
  await chrome.storage.session.set({ hent: { id: d.id, fjern } }); chrome.windows.create({ url: 'stop.html?hent=1', type: 'popup', width: 620, height: 760 });
});
chrome.runtime.onMessage.addListener((m, fra, svar) => {
  (async () => {
    if (m.k === 'link') { const x = await doem(m.url); if ((await lov()).includes(x.dom)) x.niveau = 'ukendt'; return x; }
    if (m.k === 'mail') return Fup.besked(m.tekst, { fra: m.fra, html: m.html });
    const egen = fra.url?.startsWith(chrome.runtime.getURL('')); if (!egen) return null; // resten må kun udvidelsens egne sider
    if (m.k === 'stoppet') { const url = (await chrome.storage.session.get('stop' + m.t))['stop' + m.t]; return url ? { url, ...(await doem(url)) } : null; }
    if (m.k === 'lov') { const l = await lov(); l.push(m.dom); await chrome.storage.session.set({ lov: l.slice(-200) }); return true; }
    if (m.k === 'hent') { const { hent } = await chrome.storage.session.get('hent'); if (!hent) return null; if (m.svar === 'nej') { try { await chrome.downloads.cancel(hent.id); await chrome.downloads.erase({ id: hent.id }); } catch { } } if (m.svar === 'ja') { try { await chrome.downloads.resume(hent.id); } catch { } } return hent; }
  })().then(svar, () => svar(null)); return true;
});
