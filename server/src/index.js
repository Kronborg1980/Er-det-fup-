/* Er det fup? – fælles database (Cloudflare Worker + D1).
   Privatliv: appen spørger kun med de første 5 tegn af et fingeraftryk (SHA-256), så serveren ikke kan se, hvad du tjekker.
   Mailadresser og telefonnumre gemmes kun som fingeraftryk. Der findes ingen liste, man kan bladre i. */
import '../../app/kendte.js'; import '../../app/motor.js';
import { afgoer, vaegt, HAENDELSER } from './regler.js';
import { hjaelp } from './hjaelper.js';
const Fup = globalThis.Fup, DAG = 864e5;
const SKEMA = [
  `CREATE TABLE IF NOT EXISTS maal (h TEXT PRIMARY KEY, p TEXT NOT NULL, type TEXT NOT NULL, vis TEXT, bevis INTEGER DEFAULT 0, beskyttet INTEGER DEFAULT 0, udefra INTEGER DEFAULT 0, laast TEXT, status TEXT DEFAULT 'ukendt', hvorfor TEXT, tjek INTEGER DEFAULT 0, tid INTEGER)`,
  `CREATE INDEX IF NOT EXISTS maal_p ON maal(p)`,
  `CREATE TABLE IF NOT EXISTS stemme (h TEXT, enhed TEXT, gruppe TEXT, haendelse TEXT, tid INTEGER, PRIMARY KEY (h, enhed))`,
  `CREATE TABLE IF NOT EXISTS bruger (enhed TEXT PRIMARY KEY, foerst INTEGER, ret INTEGER DEFAULT 0, forkert INTEGER DEFAULT 0, dag INTEGER, antal INTEGER DEFAULT 0)`
];
let klar; const skema = db => klar ||= db.batch(SKEMA.map(s => db.prepare(s))).catch(e => { klar = null; throw e; });
const enc = new TextEncoder(), hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
export const sha = async s => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
async function hmac(noegle, s) { const k = await crypto.subtle.importKey('raw', enc.encode(noegle), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); return hex(await crypto.subtle.sign('HMAC', k, enc.encode(s))).slice(0, 32); }
const svar = (d, s = 200, h = {}) => new Response(JSON.stringify(d), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type,authorization', 'access-control-allow-methods': 'GET,POST,OPTIONS', 'x-content-type-options': 'nosniff', 'cache-control': 'no-store', ...h } });
const fejl = (t, s = 400) => svar({ fejl: t }, s);
const net = ip => ip.includes(':') ? ip.split(':').slice(0, 3).join(':') : ip.split('.').slice(0, 3).join('.');

async function regnUd(db, h, type) {
  const m = await db.prepare('SELECT * FROM maal WHERE h=?').bind(h).first(); if (!m) return null; const nu = Date.now();
  const { results } = await db.prepare('SELECT s.haendelse, s.gruppe, s.tid, b.foerst, b.ret, b.forkert FROM stemme s LEFT JOIN bruger b ON b.enhed=s.enhed WHERE s.h=? AND s.tid>? ORDER BY s.tid DESC LIMIT 2000').bind(h, nu - 180 * DAG).all();
  const r = afgoer(results.map(s => ({ ...s, vaegt: vaegt({ alder: (nu - (s.foerst || nu)) / DAG, ret: s.ret, forkert: s.forkert }) })), { beskyttet: !!m.beskyttet, bevis: m.bevis, udefra: !!m.udefra, laast: m.laast }, nu);
  // Telefonnumre kan forfalskes, så et nummer kan aldrig stemmes "farligt". Det kan tilhøre en uskyldig.
  if (type === 'nummer' && r.status === 'farlig' && !m.laast) { r.status = 'pas'; r.hvorfor = 'Flere har meldt opkald fra nummeret. Men numre kan forfalskes, så ejeren kan være uskyldig.'; }
  await db.prepare('UPDATE maal SET status=?, hvorfor=?, tjek=?, tid=? WHERE h=?').bind(r.status, r.hvorfor || '', r.tjek ? 1 : 0, nu, h).run(); return r;
}

async function rapport(req, env) {
  const len = +(req.headers.get('content-length') || 0); if (len > 2000) return fejl('For stor', 413);
  let d; try { d = await req.json(); } catch { return fejl('Ugyldig'); }
  const { type, haendelse } = d, enhedRaa = String(d.enhed || ''); let v = String(d.vaerdi || '').trim().toLowerCase().slice(0, 300);
  if (!HAENDELSER[haendelse] || !/^[a-f0-9-]{20,40}$/i.test(enhedRaa)) return fejl('Ugyldig');
  let h, vis = null, bevis = 0, beskyttet = false;
  if (type === 'side') { const x = Fup.link(v); if (x.ugyldig || !x.dom || !x.dom.includes('.')) return fejl('Ugyldig adresse'); v = Fup.domaene(new URL(x.url).hostname); vis = v; bevis = x.point; beskyttet = Fup.beskyttet(v); h = await sha('side:' + v); }
  else if (type === 'mail') { // appen har allerede lavet fingeraftrykket; serveren får kun det og domænet
    if (!/^[a-f0-9]{64}$/.test(v)) return fejl('Ugyldig'); const dom = String(d.dom || '').toLowerCase(); if (!/^[a-z0-9.-]{3,120}$/.test(dom)) return fejl('Ugyldig'); h = v; const x = Fup.link('https://' + dom); bevis = Math.max(x.point, Math.min(40, +d.bevis || 0)); beskyttet = Fup.beskyttet(dom) && !globalThis.FupKendte.gratisMail.includes(dom); }
  else if (type === 'nummer') { if (!/^[a-f0-9]{64}$/.test(v)) return fejl('Ugyldig'); h = v; bevis = 30; for (const b of globalThis.FupKendte.brands) for (const t of b.t || []) if (await sha('nummer:' + t) === v) beskyttet = true; }
  else return fejl('Ugyldig type');
  if (HAENDELSER[haendelse] === 'ingen') return svar({ ok: true, status: 'ukendt', besked: 'Dårlig service er ikke svindel, så den tæller ikke med. Klag til firmaet eller Forbrugerklagenævnet.' });

  const db = env.DB; await skema(db); const nu = Date.now(), dag = Math.floor(nu / DAG), salt = env.SALT; if (!salt) return fejl('Serveren mangler SALT', 500);
  const ip = req.headers.get('cf-connecting-ip') || '0.0.0.0', enhed = await hmac(salt, 'e' + enhedRaa), gruppe = await hmac(salt, 'g' + net(ip) + h), taeller = await hmac(salt, 'ip' + net(ip));
  for (const [id, max] of [[enhed, 15], [taeller, 60]]) { const b = await db.prepare('SELECT dag, antal FROM bruger WHERE enhed=?').bind(id).first(); if (b && b.dag === dag && b.antal >= max) return fejl('Du har meldt mange i dag. Prøv igen i morgen.', 429); }
  const op = id => db.prepare('INSERT INTO bruger (enhed, foerst, dag, antal) VALUES (?1, ?2, ?3, 1) ON CONFLICT(enhed) DO UPDATE SET antal = CASE WHEN dag = ?3 THEN antal + 1 ELSE 1 END, dag = ?3').bind(id, nu, dag);
  await db.batch([op(enhed), op(taeller),
    db.prepare('INSERT INTO maal (h, p, type, vis, bevis, beskyttet, tid) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7) ON CONFLICT(h) DO UPDATE SET bevis = MAX(bevis, ?5), beskyttet = ?6, vis = COALESCE(vis, ?4)').bind(h, h.slice(0, 5), type, vis, bevis, beskyttet ? 1 : 0, nu),
    db.prepare('INSERT INTO stemme (h, enhed, gruppe, haendelse, tid) VALUES (?, ?, ?, ?, ?) ON CONFLICT(h, enhed) DO UPDATE SET haendelse = excluded.haendelse, tid = excluded.tid').bind(h, enhed, gruppe, haendelse, nu)]);
  const r = await regnUd(db, h, type); return svar({ ok: true, status: r.status, besked: r.hvorfor });
}

/* Hjælperen. Der gemmes kun et tal for, hvor mange gange den er brugt i dag, så den gratis kvote ikke bliver tømt af én. */
const HJEM = ['https://kronborg1980.github.io', 'https://appassets.androidplatform.net'];
async function spoerg(req, env) {
  const o = req.headers.get('origin') || ''; if (!(env.TILLADTE ? env.TILLADTE.split(',') : HJEM).includes(o)) return fejl('Ingen adgang', 403);
  const tekst = await req.text(); if (tekst.length > 12000) return fejl('For stor', 413); let d; try { d = JSON.parse(tekst); } catch { return fejl('Ugyldig'); }
  if (!/^[a-f0-9-]{20,40}$/i.test(String(d.enhed || ''))) return fejl('Ugyldig'); const salt = env.SALT; if (!salt) return fejl('Serveren mangler SALT', 500);
  await skema(env.DB); const nu = Date.now(), dag = Math.floor(nu / DAG), ip = req.headers.get('cf-connecting-ip') || '0.0.0.0'; let ai = env.AI;
  for (const [id, max] of [[await hmac(salt, 'ai-e' + d.enhed), 60], [await hmac(salt, 'ai-ip' + net(ip)), 150], ['ai-alle', +env.AI_MAX || 450]]) {
    const b = await env.DB.prepare('INSERT INTO bruger (enhed, foerst, dag, antal) VALUES (?1, ?2, ?3, 1) ON CONFLICT(enhed) DO UPDATE SET antal = CASE WHEN dag = ?3 THEN antal + 1 ELSE 1 END, dag = ?3 RETURNING antal').bind(id, nu, dag).first(); if (b.antal > max) ai = null; // for mange: svar med de faste regler i stedet
  }
  const r = await hjaelp(d, ai); return r ? svar(r) : fejl('Skriv noget først');
}

async function admin(req, env, url) {
  const n = (req.headers.get('authorization') || '').replace(/^Bearer /, ''); if (!env.ADMIN_KEY || env.ADMIN_KEY.length < 16 || (await sha(n)) !== (await sha(env.ADMIN_KEY))) return fejl('Ingen adgang', 401);
  await skema(env.DB);
  if (url.pathname === '/admin/koe') return svar((await env.DB.prepare(`SELECT m.h, m.type, m.vis, m.bevis, m.status, m.hvorfor, m.beskyttet, COUNT(s.enhed) AS stemmer FROM maal m LEFT JOIN stemme s ON s.h=m.h WHERE m.tjek=1 AND m.laast IS NULL GROUP BY m.h ORDER BY stemmer DESC LIMIT 100`).all()).results);
  if (url.pathname === '/admin/afgoer' && req.method === 'POST') {
    const { h, dom, afgoerelse } = await req.json(); if (!['farlig', 'aegte', 'spam', null].includes(afgoerelse)) return fejl('Ugyldig'); const id = h || await sha('side:' + Fup.domaene(String(dom)));
    if (!h) await env.DB.prepare('INSERT OR IGNORE INTO maal (h, p, type, vis, tid) VALUES (?, ?, ?, ?, ?)').bind(id, id.slice(0, 5), 'side', Fup.domaene(String(dom)), Date.now()).run();
    await env.DB.prepare('UPDATE maal SET laast=? WHERE h=?').bind(afgoerelse, id).run();
    if (afgoerelse) { const farlige = Object.keys(HAENDELSER).filter(k => HAENDELSER[k] === 'farlig').map(k => `'${k}'`).join(','), ret = afgoerelse === 'farlig' ? 'IN' : 'NOT IN';
      await env.DB.batch([env.DB.prepare(`UPDATE bruger SET ret=ret+1 WHERE enhed IN (SELECT enhed FROM stemme WHERE h=? AND haendelse ${ret} (${farlige}))`).bind(id), env.DB.prepare(`UPDATE bruger SET forkert=forkert+1 WHERE enhed IN (SELECT enhed FROM stemme WHERE h=? AND haendelse ${ret === 'IN' ? 'NOT IN' : 'IN'} (${farlige}))`).bind(id)]); }
    return svar(await regnUd(env.DB, id));
  }
  return fejl('Findes ikke', 404);
}

async function hentListe(env) { // phishunt.io er gratis og frit at bruge (CC0)
  await skema(env.DB); const r = await fetch('https://phishunt.io/feed.txt', { headers: { 'user-agent': 'er-det-fup/0.1' } }); if (!r.ok) return 0;
  const set = new Set(); for (const l of (await r.text()).split('\n').slice(0, 5000)) { const x = Fup.link(l.trim()); if (l.trim() && x.dom && x.dom.includes('.') && !x.ugyldig && !Fup.beskyttet(x.dom)) set.add(x.dom); }
  if (!set.size) return 0; const nu = Date.now(), st = [];
  for (const d of [...set].slice(0, 1500)) { const h = await sha('side:' + d); st.push(env.DB.prepare(`INSERT INTO maal (h, p, type, vis, bevis, udefra, status, hvorfor, tid) VALUES (?1, ?2, 'side', ?3, ?4, 1, 'pas', 'Står på en international liste over svindelsider.', ?5) ON CONFLICT(h) DO UPDATE SET udefra=1, tid=?5, status=CASE WHEN status='ukendt' THEN 'pas' ELSE status END`).bind(h, h.slice(0, 5), d, Fup.link(d).point, nu)); }
  for (let i = 0; i < st.length; i += 50) await env.DB.batch(st.slice(i, i + 50));
  await env.DB.prepare(`UPDATE maal SET udefra=0, status=CASE WHEN status='pas' THEN 'ukendt' ELSE status END WHERE udefra=1 AND tid<?`).bind(nu - 7 * DAG).run(); // glem gamle
  return set.size;
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url); if (req.method === 'OPTIONS') return svar({});
    try {
      if (url.pathname === '/tjek' && req.method === 'GET') {
        const p = (url.searchParams.get('p') || '').toLowerCase().split(',').filter(x => /^[a-f0-9]{5}$/.test(x)).slice(0, 20); if (!p.length) return fejl('Mangler p');
        await skema(env.DB); const { results } = await env.DB.prepare(`SELECT h, status, hvorfor FROM maal WHERE p IN (${p.map(() => '?').join(',')}) AND status NOT IN ('ukendt','kendt') LIMIT 200`).bind(...p).all(); return svar(results, 200, { 'cache-control': 'public, max-age=300' });
      }
      if (url.pathname === '/rapport' && req.method === 'POST') return await rapport(req, env);
      if (url.pathname === '/spoerg' && req.method === 'POST') return await spoerg(req, env);
      if (url.pathname.startsWith('/admin/')) return await admin(req, env, url);
      return url.pathname === '/' ? svar({ navn: 'Er det fup?', version: Fup.version }) : fejl('Findes ikke', 404);
    } catch (e) { console.error(e); return fejl('Noget gik galt', 500); }
  },
  async scheduled(_, env, ctx) { ctx.waitUntil(hentListe(env)); }
};
