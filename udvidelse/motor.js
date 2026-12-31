/* Er det fup? – motoren. Ren JavaScript uden afhængigheder; bruges af appen, browser-udvidelsen og serveren.
   Fup.link(url)       vurderer et link
   Fup.besked(tekst)   vurderer en sms, mail (også .eml med tekniske linjer) eller et enkelt link
   Fup.opkald({...})   vurderer et telefonopkald
   Svar: {niveau:'farlig'|'pas'|'ukendt'|'kendt'|'spam', point, grunde:[{p,t}], firma, ...}
   Intet svar betyder "sikker". Motoren kan kun finde tegn på fup, ikke bevise at noget er ægte. */
(() => {
  const K = globalThis.FupKendte;
  const FARLIG = 60, PAS = 25;
  const saet = a => new Set(a);
  const S = { to: saet(K.toLeds), gratis: saet(K.gratis), kort: saet(K.forkortere), tld: saet(K.farligeTld), fjern: saet(K.fjern), mail: saet(K.gratisMail), besk: saet(K.beskyttede) };
  const ejer = new Map(); for (const b of K.brands) for (const d of b.d) ejer.set(d, b);
  const LOKKE = ['login', 'log-ind', 'logind', 'signin', 'verify', 'verific', 'verif', 'bekraeft', 'bekræft', 'opdater', 'update', 'betaling', 'betal', 'payment', 'pakke', 'parcel', 'tracking', 'levering', 'delivery', 'toldgebyr', 'gebyr', 'refusion', 'refund', 'tilbagebetaling', 'konto', 'account', 'secure', 'sikker', 'sikkerhed', 'security', 'unlock', 'suspend', 'spaer', 'support', 'kundeservice', 'wallet', 'bonus', 'gevinst', 'vinder', 'identitet', 'identifikation', 'faktura', 'invoice', 'netbank', 'dk-'];

  // ---------- tekst-hjælpere ----------
  const ENS = { 'а': 'a', 'е': 'e', 'о': 'o', 'р': 'p', 'с': 'c', 'х': 'x', 'у': 'y', 'і': 'i', 'ј': 'j', 'ѕ': 's', 'ԁ': 'd', 'ո': 'n', 'ν': 'v', 'ο': 'o', 'α': 'a', 'ε': 'e', 'ι': 'i', 'κ': 'k', 'т': 't', 'м': 'm', 'н': 'h', 'к': 'k', 'в': 'b', 'ӏ': 'l', 'ı': 'i', 'ɑ': 'a', 'ɡ': 'g', 'ḷ': 'l' };
  const enklere = s => [...s].map(c => ENS[c] || c).join('').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const tal2bog = s => s.replace(/0/g, 'o').replace(/[1|!]/g, 'l').replace(/3/g, 'e').replace(/5/g, 's').replace(/4/g, 'a').replace(/7/g, 't').replace(/vv/g, 'w').replace(/rn/g, 'm');
  function afstand(a, b, max = 2) { // Damerau-Levenshtein
    if (Math.abs(a.length - b.length) > max) return 9;
    let p2, p = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const c = [i];
      for (let j = 1; j <= b.length; j++) {
        c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) c[j] = Math.min(c[j], p2[j - 2] + 1);
      }
      p2 = p; p = c;
    }
    return p[b.length];
  }
  const puny = l => { // punycode -> tekst
    if (!l.startsWith('xn--')) return l;
    try {
      const inn = l.slice(4), d = inn.lastIndexOf('-'), ud = d > 0 ? [...inn.slice(0, d)] : []; let n = 128, i = 0, bias = 72, x = d > 0 ? d + 1 : 0;
      while (x < inn.length) {
        const gl = i; let w = 1;
        for (let k = 36; ; k += 36) { const c = inn.charCodeAt(x++), g = c > 96 ? c - 97 : c - 22, t = k <= bias ? 1 : k >= bias + 26 ? 26 : k - bias; i += g * w; if (g < t) break; w *= 36 - t; if (x > inn.length) return l; }
        const len = ud.length + 1; let dl = gl === 0 ? Math.floor(i / 700) : (i - gl) >> 1; dl += Math.floor(dl / len); let k = 0; for (; dl > 455; k += 36) dl = Math.floor(dl / 35);
        bias = k + Math.floor(36 * dl / (dl + 38)); n += Math.floor(i / len); i %= len; ud.splice(i++, 0, String.fromCodePoint(n));
      }
      return ud.join('');
    } catch { return l; }
  };

  // ---------- domæner ----------
  function domaene(host) {
    const l = host.toLowerCase().replace(/\.$/, '').split('.');
    if (l.length < 2 || /^[\d.]+$/.test(host)) return host.toLowerCase();
    for (let i = 0; i < l.length - 1; i++) if (S.gratis.has(l.slice(i).join('.'))) return l.slice(Math.max(0, i - 1)).join('.');
    const to = l.slice(-2).join('.');
    return l.length > 2 && (S.to.has(to) || /^(co|com|net|org|ac|gov|edu)\.[a-z]{2}$/.test(to)) ? l.slice(-3).join('.') : to;
  }
  function kendtFirma(host) {
    const l = host.toLowerCase().split('.');
    for (let i = 0; i < l.length; i++) { const b = ejer.get(l.slice(i).join('.')); if (b) return b; }
    const d = domaene(host).split('.')[0]; return K.brands.find(b => b.alleTld === d) || null;
  }
  const beskyttet = host => { const l = host.toLowerCase().split('.'); return !!kendtFirma(host) || l.some((_, i) => S.besk.has(l.slice(i).join('.'))); };

  // ---------- resultat ----------
  function samler() {
    const g = [], set = new Set(); let sum = 0, haard = false;
    return {
      g, add(p, t, o = {}) { if (set.has(t)) return; set.add(t); g.push({ p, t }); sum += p; if (o.haard) haard = true; },
      get sum() { return Math.max(0, Math.min(100, sum)); }, get haard() { return haard; },
      slut(mere = {}) { const p = haard ? Math.max(75, this.sum) : this.sum; return { niveau: p >= FARLIG ? 'farlig' : p >= PAS ? 'pas' : 'ukendt', point: Math.min(100, p), grunde: g.sort((a, b) => b.p - a.p), ...mere }; }
    };
  }

  // ---------- det rigtige sted ----------
  function sted(navn) { const b = K.brands.find(b => b.n === navn); if (!b) return null; const s = K.steder[navn] || {}; return { n: b.n, type: b.type, url: s.url || 'https://www.' + b.d[0] + '/', login: s.login || null, kontakt: s.kontakt || null, app: s.app || null, ring: b.ring || null, dom: b.d[0] }; }
  const alleSteder = () => K.brands.filter(b => b.d[0]).map(b => sted(b.n));
  const EMNER = [[/\btold(en|afgift|gebyr)?\b/i, 'Toldstyrelsen'], [/\b(skat|årsopgørelse|restskat|forskudsopgørelse)\b/i, 'Skattestyrelsen'], [/\b(pakke|forsendelse|levering)\w*/i, 'PostNord'], [/\bnetbank|bankkonto\b/i, null], [/\bsundhedskort|sygesikring/i, 'Borger.dk']];

  // ---------- links ----------
  function link(raa, dybde = 0) {
    const r = samler(); let s = String(raa || '').trim().replace(/^<|>$/g, '');
    if (/^(javascript|data|vbscript):/i.test(s)) { r.add(80, 'Linket kører skjult kode i stedet for at åbne en side.', { haard: true }); return r.slut({ url: s, host: '' }); }
    if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(s)) s = 'https://' + s;
    let u; try { u = new URL(s); } catch { return { ...r.slut({ url: s, host: '' }), ugyldig: true }; }
    if (!/^https?:$/.test(u.protocol)) return r.slut({ url: s, host: u.host });
    const host = u.hostname.toLowerCase(), vis = host.split('.').map(puny).join('.'), dom = domaene(host), firma = kendtFirma(host), ud = { url: u.href, host: vis, dom, firma: firma && firma.n };
    if (u.username) r.add(55, `Linket er lavet, så det ligner én side, men det åbner i virkeligheden ${vis}.`);
    const maal = [...u.searchParams.values()].find(v => /^https?:\/\//i.test(v));
    if (maal && dybde < 2 && (firma || S.besk.has(dom))) { let h; try { h = new URL(maal).hostname; } catch { } if (h && domaene(h) !== dom) { const x = link(maal, dybde + 1); if (x.point >= PAS) r.add(x.point, `Linket sender dig videre til ${x.host}.`); } }
    if (S.fjern.has(dom) || S.fjern.has(host)) { r.add(30, 'Siden giver et program, der lader andre styre din computer eller telefon. Har nogen bedt dig hente det, så læg på.'); return r.slut({ ...ud, fjern: true }); }
    if (firma || beskyttet(host)) { const x = r.slut(ud); if (x.point < PAS) x.niveau = 'kendt'; return x; }

    if (/^(\d{1,3}\.){3}\d{1,3}$/.test(host) || host.startsWith('[')) r.add(40, 'Adressen er kun tal. Rigtige firmaer bruger et navn.');
    const labels = vis.split('.'), sldFuld = puny(dom.split('.')[0]), tld = labels.at(-1), gratis = [...S.gratis].find(g => host.endsWith('.' + g));
    const latin = /[a-z]/i.test(vis.replace(/\.[^.]+$/, '')), fremmed = /[\u0370-\u03ff\u0400-\u04ff\u0530-\u058f]/.test(vis);
    if (fremmed && latin) r.add(65, 'Adressen blander fremmede bogstaver ind, så den ligner en anden side.', { haard: true });
    const risiko = S.tld.has(tld), sti = decodeURIComponentSikker(u.pathname + u.search).toLowerCase();

    // Udgiver siden sig for et kendt firma?
    const navn = enklere(vis.replace(/\.[^.]+$/, '')), sld = enklere(sldFuld), dele = navn.split(/[.\-_]/).filter(Boolean), sldDele = sld.split('-').filter(Boolean);
    let ligner = null;
    for (const b of K.brands) {
      for (const k of b.k) {
        const kk = enklere(k), flad = kk.replace(/-/g, '');
        let p = 0, hvordan = '';
        if (kk.includes('-') ? ('-' + navn.replace(/\./g, '-') + '-').includes('-' + kk + '-') : dele.includes(kk)) { p = 50; hvordan = 'navn'; }
        else if (!b.hel && flad.length >= (kk.includes('-') ? 8 : 6) && navn.replace(/[.-]/g, '').includes(flad)) { p = 45; hvordan = 'navn'; }
        else {
          for (const o of [sld, ...sldDele, ...dele]) {
            if (b.hel || o.length < 5 || flad.length < (kk.includes('-') ? 8 : 6)) continue;
            const n2 = tal2bog(o); if (n2 !== o && (n2 === flad || (flad.length >= 6 && n2.includes(flad)))) { p = 65; hvordan = 'stavning'; break; }
            if (o[0] === flad[0] && afstand(o, flad, 1) === 1 && !Fup.erOrd(o)) { p = 48; hvordan = 'stavning'; break; }
          }
        }
        if (p && tld === 'dk' && !gratis) p -= flad.length < 7 || hvordan === 'stavning' ? 22 : 18; // .dk-ejere er registreret med navn hos Punktum dk
        if (p && (!ligner || p > ligner.p)) ligner = { b, p, hvordan };
      }
    }
    if (ligner) r.add(ligner.p, ligner.hvordan === 'stavning' ? `Adressen er næsten stavet som ${ligner.b.n}, men ikke helt.` : `Adressen bruger navnet ${ligner.b.n}, men det er ikke en af de sider, vi kender fra ${ligner.b.n}.`);
    else { const b = K.brands.find(b => !b.hel && b.k.some(k => k.length >= 6 && new RegExp('[/._-]' + k).test(u.pathname.toLowerCase()))); if (b) { ligner = { b, p: 20 }; r.add(risiko || gratis ? 30 : 20, `Linket nævner ${b.n}, men fører til en helt anden side.`); } }

    const lok = [...new Set(LOKKE.filter(o => navn.includes(o)))].length, lokSti = LOKKE.filter(o => sti.includes(o)).length;
    if (lok) r.add(Math.min(24, lok * 12) + (risiko || gratis ? 6 : 0), 'Adressen bruger ord som "login", "betaling" eller "pakke" for at lokke.');
    else if (lokSti && (risiko || gratis || ligner)) r.add(10, 'Linket bruger lokkeord som "login" eller "betaling".');
    if (risiko) r.add(20, `Adressen ender på .${tld}. Den slags bruges meget til svindel.`);
    if (gratis) r.add(ligner || lok ? 22 : K.mildt.includes(gratis) ? 8 : 25, 'Siden ligger på et gratis sted, hvor alle kan lave en side på få minutter.');
    if (S.kort.has(dom)) r.add(28, 'Det er et forkortet link. Man kan ikke se, hvor det fører hen.');
    if ((sldFuld.match(/-/g) || []).length >= 3) r.add(14, 'Adressen er lang og fuld af bindestreger.');
    if (labels.length >= 5 && !gratis) r.add(14, 'Adressen har mange led, så den rigtige side bliver gemt.');
    if (labels.slice(0, -2).some((l, i) => i < labels.length - 2 && ['dk', 'com'].includes(l))) r.add(28, 'Adressen er bygget, så den ligner en anden side i starten.');
    if (/[bcdfghjklmnpqrstvwxz]{6,}/.test(sld) || (/\d/.test(sld) && /^[a-z0-9]{10,}$/.test(sld) && (sld.match(/\d/g).length >= 3))) r.add(14, 'Navnet ligner tilfældige bogstaver og tal.');
    if (/\.(apk|exe|scr|msi|bat|cmd|vbs|iso|lnk|dmg|pkg|jar|hta|ps1)$/i.test(u.pathname)) r.add(32, 'Linket henter et program ned på din maskine.');
    if (u.protocol === 'http:' && /^http:/i.test(raa)) r.add(6, 'Siden er uden kryptering (http).');
    return r.slut({ ...ud, udgiver: ligner && ligner.b.n });
  }
  const decodeURIComponentSikker = s => { try { return decodeURIComponent(s); } catch { return s; } };

  // ---------- telefonnumre ----------
  const rensNr = s => String(s || '').replace(/[^\d+]/g, '').replace(/^00/, '+').replace(/^\+45(?=\d{8}$)/, '').replace(/^45(?=\d{8}$)/, '');
  const visNr = s => /^\d{8}$/.test(s) ? s.replace(/(..)(?=.)/g, '$1 ').trim() : s;
  function findNumre(t) {
    const ud = new Map();
    for (const m of t.matchAll(/(?<![\w./:=#-])(\+|00)?\d(?:[ .\-]?\d){5,13}(?![\w/=]|-\d)/g)) {
      const raa = m[0], n = rensNr(raa), foer = t.slice(Math.max(0, m.index - 22), m.index).toLowerCase();
      if (/(cvr|cpr|konto|reg|ordre|sag|faktura|kundenr|kunde|ref|pakke|track|id)[^\n]{0,14}$/.test(foer)) continue;
      if (/^\d{8}$/.test(n) ? /^[2-9]|^12345678$/.test(n) : /^\+\d{8,14}$/.test(n)) ud.set(n, raa.trim());
    }
    return [...ud.keys()];
  }
  function tjekNummer(raa, b) {
    const n = rensNr(raa); if (!n) return null;
    if (b && b.t && b.t.includes(n)) return { n, svar: 'ens', t: `Nummeret ${visNr(n)} er ${b.n}s rigtige nummer. Men svindlere kan få det til at se ud, som om de ringer derfra. Det beviser altså ingenting.` };
    if (/^\+/.test(n)) return { n, svar: 'udland', t: `Nummeret ${n} er udenlandsk.${b ? ` ${b.n} ringer ikke til danske kunder fra udlandet.` : ''}` };
    if (b && b.t) return { n, svar: 'andet', t: `Nummeret ${visNr(n)} er ikke et af de numre, vi kender fra ${b.n}. Deres nummer er ${b.ring}.` };
    return { n, svar: 'ukendt', t: b ? `Vi har ikke et bekræftet nummer på ${b.n}. Find det selv på deres egen hjemmeside eller på dit kort.` : `Vi kan ikke se, hvem ${visNr(n)} er.` };
  }

  // ---------- stavning ----------
  const VIGTIGE = ['konto', 'kontoen', 'betaling', 'betalingen', 'betalingskort', 'spærret', 'spærres', 'bekræft', 'bekræfte', 'bekræftelse', 'levering', 'leveringen', 'gebyr', 'gebyret', 'oplysninger', 'oplysningerne', 'adgangskode', 'sikkerhed', 'sikkerhedsmæssige', 'opdater', 'opdatere', 'opdatering', 'påkrævet', 'nødvendigt', 'modtaget', 'modtage', 'forsendelse', 'refusion', 'tilbagebetaling', 'venligst', 'hurtigst', 'muligt', 'midlertidigt', 'begrænset', 'følgende', 'telefon', 'telefonnummer', 'kundeservice', 'abonnement', 'udløbet', 'udløber', 'automatisk', 'identitet', 'transaktion', 'overførsel', 'mistænkelig', 'mistænkelige', 'aktivitet', 'hjemmeside', 'faktura', 'rådgiver', 'bankrådgiver', 'personlige', 'information', 'afsender', 'modtager', 'adresse', 'pakke', 'pakken', 'tillykke', 'gevinst', 'udvalgt', 'verificere', 'verificer', 'verifikation', 'kontakt', 'kontakte', 'fortsætte', 'annulleret', 'afhentning', 'omgående', 'legitimation', 'godkende', 'godkendelse', 'igangsat', 'beløb', 'beløbet', 'kunde', 'kunden', 'hilsen', 'øjeblikkeligt', 'login', 'nedenstående', 'netbank', 'kreditkort', 'desværre'];
  const UDEN_AEOEAA = /\b(\w*(?:bekraeft|paakraev|spaerr|foelg|modtag\w*loeb|beloeb|udloeb|noedvend|oejeblik|omgaaende|begraens|raadgiv|mistaenk|tilfoej|loebende|naeste|koersel|oekonomi|haandter|aendr|kaere|foer|vaere|forsaet|taet)\w*)\b/gi;
  let bloom = null;
  function ordbog() {
    if (bloom) return bloom; const o = globalThis.FupOrd && globalThis.FupOrd.da; if (!o) return null;
    const b = atob(o.b64), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i);
    return bloom = { a, k: o.k, bits: a.length * 8 };
  }
  const fnv = (s, h) => { for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822507) >>> 0; h ^= h >>> 13; return h >>> 0; };
  function iOrdbog(w) { const o = ordbog(); if (!o) return true; const a = fnv(w, 2166136261), c = (fnv(w, 84696351) | 1) >>> 0; for (let i = 0; i < o.k; i++) { const x = (a + i * c) % o.bits; if (!(o.a[x >> 3] & (1 << (x & 7)))) return false; } return true; }
  function erOrd(w) { w = w.toLowerCase(); if (!ordbog()) return false; if (iOrdbog(w)) return true; for (let i = 3; i <= w.length - 3; i++) if (iOrdbog(w.slice(0, i)) && (iOrdbog(w.slice(i)) || (/[se]/.test(w[i]) && w.length - i > 3 && iOrdbog(w.slice(i + 1))))) return true; return false; }
  function stavefejl(t) {
    const fejl = new Map(); if (!ordbog()) return [];
    const ren = t.replace(/https?:\/\/\S+|\S+@\S+|\b[\w-]+(\.[\w-]+)+\S*/g, ' ');
    for (const m of ren.matchAll(UDEN_AEOEAA)) fejl.set(m[1].toLowerCase(), m[1].toLowerCase().replace(/aa/g, 'å').replace(/ae/g, 'æ').replace(/oe/g, 'ø'));
    for (const m of ren.matchAll(/[\p{L}]{5,}/gu)) {
      const w = m[0].toLowerCase(); if (fejl.has(w) || VIGTIGE.includes(w) || iOrdbog(w)) continue;
      const max = w.length >= 9 ? 2 : 1; let bedst = null;
      for (const v of VIGTIGE) { const a = afstand(w, v, max); if (a <= max && (!bedst || a < bedst.a)) bedst = { a, v }; }
      if (bedst && !(bedst.a === 2 && erOrd(w)) && !(bedst.a === 1 && w.startsWith(bedst.v))) fejl.set(w, bedst.v);
    }
    return [...fejl].map(([f, r]) => ({ f, r }));
  }

  // ---------- mail med tekniske linjer (.eml) ----------
  const b64 = s => { try { return Uint8Array.from(atob(s.replace(/[^A-Za-z0-9+/=]/g, '')), c => c.charCodeAt(0)); } catch { return new Uint8Array(); } };
  const tegn = (bytes, cs = 'utf-8') => { try { return new TextDecoder(cs).decode(bytes); } catch { return new TextDecoder().decode(bytes); } };
  const qp = (s, cs) => tegn(Uint8Array.from([...s.replace(/=\r?\n/g, '').replace(/=([0-9A-F]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))].flatMap(c => c.charCodeAt(0) < 256 ? [c.charCodeAt(0)] : [...new TextEncoder().encode(c)])), cs);
  const ordAf = s => s.replace(/\?=\s+=\?/g, '?==?').replace(/=\?([^?]+)\?([bq])\?([^?]*)\?=/gi, (_, cs, k, v) => k.toLowerCase() === 'b' ? tegn(b64(v), cs) : qp(v.replace(/_/g, ' '), cs));
  function hoved(t) { // -> {felter:{navn:[...]}, krop}
    const i = t.search(/\r?\n\r?\n/), h = (i < 0 ? t : t.slice(0, i)).replace(/\r?\n[ \t]+/g, ' '), f = {};
    for (const l of h.split(/\r?\n/)) { const m = l.match(/^([A-Za-z][A-Za-z0-9-]*):\s*(.*)$/); if (m) (f[m[1].toLowerCase()] ||= []).push(m[2]); }
    return { f, krop: i < 0 ? '' : t.slice(i).replace(/^\s*\n/, '') };
  }
  function dele(t, dyb = 0) { // MIME -> {tekst, html, filer}
    const { f, krop } = hoved(t), ct = (f['content-type'] || ['text/plain'])[0], cte = (f['content-transfer-encoding'] || [''])[0].toLowerCase(), g = ct.match(/boundary="?([^";]+)"?/i), ud = { tekst: '', html: '', filer: [] };
    if (g && dyb < 6) { for (const d of krop.split('--' + g[1]).slice(1)) { if (d.startsWith('--')) break; const x = dele(d.replace(/^\r?\n/, ''), dyb + 1); ud.tekst += x.tekst; ud.html += x.html; ud.filer.push(...x.filer); } return ud; }
    const fil = ((f['content-disposition'] || [''])[0] + ' ' + ct).match(/(?:file)?name="?([^";]+)"?/i); if (fil) { ud.filer.push(ordAf(fil[1])); return ud; }
    const cs = (ct.match(/charset="?([^";\s]+)/i) || [, 'utf-8'])[1], s = cte.includes('base64') ? tegn(b64(krop), cs) : cte.includes('quoted') ? qp(krop, cs) : krop;
    if (/text\/html/i.test(ct)) ud.html = s; else if (/^text\//i.test(ct)) ud.tekst = s; return ud;
  }
  const HTMLT = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' ', aelig: 'æ', oslash: 'ø', aring: 'å', AElig: 'Æ', Oslash: 'Ø', Aring: 'Å' };
  const afHtml = h => h.replace(/<(style|script|head)[\s\S]*?<\/\1>/gi, ' ').replace(/<br|<\/(p|div|tr|h\d|li)>/gi, m => '\n' + m).replace(/<[^>]*>/g, ' ').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Math.min(+n, 0x10ffff))).replace(/&(\w+);/g, (m, n) => HTMLT[n] ?? m).replace(/[ \t]+/g, ' ');
  const adresse = s => { const m = String(s || '').match(/^\s*"?([^"<]*?)"?\s*<([^<>\s]+@[^<>\s]+)>/) || String(s || '').match(/^()\s*([^\s<>]+@[^\s<>]+)/); return m ? { navn: ordAf(m[1]).trim(), mail: m[2].toLowerCase(), dom: domaene(m[2].split('@')[1].toLowerCase().replace(/[>\s].*$/, '')) } : null; };

  // ---------- beskeder ----------
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const naevnt = (t, s) => new RegExp(`(?<![\\p{L}\\d@./-])${esc(s)}(?![\\p{L}\\d@]|[.-][\\p{L}])`, s === s.toUpperCase() && s.length <= 4 ? 'u' : 'iu').test(t);
  function paastaaet(t, fraNavn) { // hvem siger beskeden, den er fra?
    const linjer = t.trim().split(/\n/).filter(Boolean), start = (linjer[0] || '').slice(0, 60), slut = linjer.slice(-4).join('\n'); let bedst = null;
    for (const b of K.brands) for (const s of b.s) {
      let v = 0;
      if (fraNavn && naevnt(fraNavn, s)) v = 5;
      else if (naevnt(t, s)) {
        const e = esc(s);
        v = 1;
        if (new RegExp(`^\\W*${e}\\s*[:\\-–!,]`, 'iu').test(start)) v = 4;
        else if (new RegExp(`(hilsen|mvh|regards)[^\\n]{0,20}\\n?[^\\n]{0,40}${e}`, 'iu').test(slut) || naevnt(linjer.at(-1) || '', s) && linjer.length > 1 && (linjer.at(-1).length < 45)) v = 4;
        else if (new RegExp(`(dette er|det er|her er|du taler med|jeg ringer fra|vi er) (fra )?${e}`, 'iu').test(t)) v = 4;
        else if (new RegExp(`(fra|hos|team|kære|din|dit|dine|jeres|i)\\s+${e}`, 'iu').test(t)) v = 3;
        else if (naevnt(start, s)) v = 2;
        if (b.svag && v < 4) v = Math.min(v, 1);
      }
      if (v && (!bedst || v > bedst.v)) bedst = { b, v };
    }
    return bedst;
  }
  const NEJ = /\b(aldrig|never|ikke|undlad|pas på|vær opmærksom på)\b/i;
  const MOENSTRE = [
    [70, 'Beskeden ligner "hej mor/far"-svindel. Ring til dit barn på det nummer, du plejer at bruge.', t => /\b(hej|hey|kære)?\s*\b(mor|far|mormor|morfar|farmor|farfar|mum|dad)\b/i.test(t.slice(0, 80)) && /(nyt?|andet|midlertidigt?) (nummer|nr|telefon|mobil)|(telefon|mobil)\w* (er|gik|blev) (gået )?(i stykker|tabt|ødelagt|smadret|væk)|tabt? min (telefon|mobil)|mistet min|new number/i.test(t), 1],
    [70, 'Nogen vil have dig til at flytte penge til en "sikker konto". Det beder banken eller politiet aldrig om.', t => /(sikker|sikkerheds|beskyttet|midlertidig|ny)\s?-?konto\b/i.test(t) && /(overfør|flyt|send|indsæt)/i.test(t), 1],
    [70, 'Nogen vil komme og hente dit kort, din kode eller penge. Lad dem aldrig gøre det.', t => /(hente|afhente|afhenter|henter|kommer forbi|udlever\w*)[^.\n]{0,50}(kort|betalingskort|dankort|kontanter|smykker|kode|værdier)/i.test(t) && /(bank|politi|kurer|medarbejder|kollega|betjent)/i.test(t), 1],
    [45, 'Den vil have dig til at hente et program, så andre kan styre din maskine.', t => K.fjernNavne.some(n => t.toLowerCase().includes(n)) || /fjern(styr|adgang|support|hjælp)/i.test(t)],
    [50, 'Den beder dig købe gavekort og sende koden. Det er altid svindel.', t => /gavekort|gift ?card|steam ?kort|paysafe/i.test(t) && /(send|foto|billede|kode|skrab|køb\w* .{0,30}(til mig|for mig)|scratch)/i.test(t)],
    [60, 'Den truer med hemmelige billeder og vil have penge. Det er næsten altid opdigtet. Betal ikke.', t => /(bitcoin|btc|krypto|wallet)/i.test(t) && /(webcam|kamera|optage|video|porno|recorded|masturb|dine kontakter|your contacts)/i.test(t), 1],
    [30, 'Den vil have en kode, et kortnummer eller en godkendelse i MitID.', (t, f) => f(/(indtast|oplys|bekræft|bekraeft|opdater|godkend|send|verific|svar med|udfyld|afgiv|confirm|enter|verify|log ?ind|log på|giv)[^.\n]{0,70}(mitid|nemid|adgangskode|password|pinkode|pin-kode|engangskode|kode\b|cpr|kortnummer|kortoplysning|betalingskort|kreditkort|betalingsoplysning|kontooplysning|personlige oplysninger|identitet|card (number|details)|credentials)/i) || f(/(mitid|adgangskode|betalingsmetode|betalingskort|kortoplysninger|kort)[^.\n]{0,30}(udløb|spærre|bekræft|opdater|fornye|suspender)/i)],
    [18, 'Den truer med, at noget bliver lukket, spærret eller sendt til inkasso.', (t, f) => f(/\b(spærre[st]?|spærring|lukke[st]|lukning|suspender\w*|begrænse[st]|deaktiver\w*|blokere[st]|inkasso|retssag|udpantning|anholdt|suspended|locked|terminated|slettes|annulleres|returneres|sendes retur|stoppe[st])\b/i)],
    [14, 'Den prøver at stresse dig. Svindlere vil have, at du skynder dig.', (t, f) => f(/(inden (for )?\d+ (timer|minutter|dage)|inden for (de )?næste|straks|omgående|øjeblikkelig|hurtigst muligt|med det samme|sidste (varsel|chance|påmindelse|frist|advarsel)|haster|senest i dag|i dag inden|handling påkrævet|handling kræves|immediately|urgent|within \d+ hours|action required)/i)],
    [16, 'Den lokker med penge, gevinst eller et lille gebyr.', (t, f) => f(/(tilbagebetaling|refusion|refunder\w*|du har vundet|vinder af|gevinst|udvalgt som|gratis (iphone|gave|præmie)|til gode|penge tilbage|ubetalt (gebyr|told|faktura|regning)|manglende (porto|told|betaling|gebyr)|(told|porto|leverings|ekspeditions)?gebyr|uafhentet|kunne ikke (leveres|afleveres)|mislykke\w* levering|refund|you have won|prize)/i)],
    [42, 'Den lover hurtig fortjeneste. Rigtige investeringer lover ikke sikker gevinst.', t => /(garantere\w* (afkast|gevinst|profit)|passiv indkomst|dobl\w+ (dine|din) (penge|investering)|tjen (op til )?[\d.]+ ?(kr|dkk|usd|euro)|krypto\w* (investering|platform)|trading ?bot|100 ?% (afkast|sikker))/i.test(t)],
    [18, 'Den vil have dig til at holde det hemmeligt. Det er et klart faretegn.', t => /(sig (det )?ikke (det )?til|fortæl ikke|må ikke (sige|fortælle|tale)|hold det (hemmeligt|for dig selv)|strengt fortroligt|tal ikke med (banken|din familie|nogen))/i.test(t)],
    [20, 'Den vil have dig over på WhatsApp eller Telegram.', t => /(skriv|kontakt|send|svar|tilføj)[^.\n]{0,40}(whatsapp|telegram|wa\.me)/i.test(t)],
    [16, 'Den nævner dit CPR-nummer. At nogen kender det, beviser ikke, hvem de er – mange CPR-numre er lækket.', t => /(vi har|dit|med|på) (dit )?cpr(-| )?(nr|nummer)?/i.test(t) && !/aldrig/i.test(t)]
  ];
  const NYHED = /(afmeld|frameld|unsubscribe|nyhedsbrev|newsletter|modtager denne (mail|e-mail)|får denne (mail|e-mail)|list-unsubscribe|administrer (dine )?præferencer|opt out|stop til \d{4})/i;

  function besked(raa, valg = {}) {
    let t = String(raa || '').replace(/\u200b|\u200c|\u200d|\ufeff|\u00ad/g, ''); const r = samler(), links = [], ekstra = {}; const start = t.trim();
    // Kun et link?
    if (/^\S+$/.test(start) && !start.includes('@') && (/^https?:\/\//i.test(start) || /^[\w-]+(\.[\w-]+)+(\/|\?|$)/.test(start))) { const x = link(start); return { ...x, slags: 'link', links: [x], sted: sted(x.udgiver || x.firma) }; }
    // Kun et telefonnummer?
    if (/^(\+|00)?[\d ().-]{6,18}$/.test(start)) { const n = rensNr(start), b = K.brands.find(b => b.t && b.t.includes(n)); r.add(b ? 0 : /^\+/.test(n) ? 25 : 0, b ? tjekNummer(n, b).t : tjekNummer(n).t); return r.slut({ slags: 'nummer', numre: [n], firma: b && b.n, ring: b && b.ring, sted: b && sted(b.n), links: [] }); }

    let fra = null, svarTil = null, html = '', filer = [], tekn = null;
    const harHoved = /^(received|return-path|delivered-to|authentication-results|mime-version|dkim-signature|arc-seal|message-id):/im.test(t.slice(0, 6000)) && /^from:/im.test(t);
    if (harHoved) {
      const { f } = hoved(t.trimStart()), d = dele(t.trimStart()); fra = adresse((f.from || [])[0]); svarTil = adresse((f['reply-to'] || [])[0]); const retur = adresse((f['return-path'] || [])[0]);
      const auth = (f['authentication-results'] || f['arc-authentication-results'] || [''])[0].toLowerCase(), hv = k => (auth.match(new RegExp('\\b' + k + '=(\\w+)')) || [])[1] || (k === 'spf' ? ((f['received-spf'] || [''])[0].match(/^\w+/) || [''])[0].toLowerCase() : '');
      const srv = ((f.received || []).map(x => (x.match(/from\s+(\S+)/i) || [])[1]).filter(Boolean)); tekn = { spf: hv('spf'), dkim: hv('dkim'), dmarc: hv('dmarc'), retur: retur && retur.dom, servere: srv.slice(0, 4), listUnsub: !!f['list-unsubscribe'] };
      const emne = ordAf((f.subject || [''])[0]); html = d.html; filer = d.filer; t = emne + '\n' + (d.tekst.trim() || afHtml(d.html)); ekstra.emne = emne;
      if (tekn.listUnsub) t += '\nlist-unsubscribe';
    } else {
      const m = t.match(/^\s*(?:fra|from|afsender)\s*:\s*(.+)$/im); if (m) fra = adresse(m[1]) || { navn: m[1].trim(), mail: '', dom: '' };
      const s = t.match(/^\s*(?:svar til|reply-to)\s*:\s*(.+)$/im); if (s) svarTil = adresse(s[1]);
      if (/<a\s[^>]*href/i.test(t)) { html = t; t = afHtml(t); }
      if (!fra) { const a = t.match(/^\s*([^<\n]{2,60}?)\s*<([^<>\s]+@[^<>\s]+)>/m); if (a) fra = adresse(a[0]); }
      if (!fra) { const l = t.split('\n').map(x => x.trim()).filter(Boolean).slice(0, 7), i = l.findIndex(x => /[\w.+-]+@[\w-]+\.[\w.-]+/.test(x) && x.length < 90); if (i >= 0) { const m2 = l[i].match(/^(.*?)[<(\s·•|-]*([\w.+-]+@[\w-]+(?:\.[\w-]+)+)/), nv = (m2[1] || '').replace(/^(fra|from|afsender|til|to)\b:?/i, '').trim() || (l[i - 1] || ''); if (!/^(til|to)\b/i.test(l[i])) fra = adresse(`${nv} <${m2[2]}>`); } }
    }
    if (valg.billede) t = t.replace(/(https?:\/\/\S+|\b[\w-]+\.[\w-]{2,}\/\S*|\S+-)\n(\S*[./]\S*)/g, '$1$2');
    if (valg.fra) fra = adresse(valg.fra) || { navn: valg.fra, mail: '', dom: '' };
    if (valg.html) html = valg.html;

    // Skjulte fremmede bogstaver
    const blandet = [...t.matchAll(/[\p{L}]+/gu)].map(m => m[0]).filter(w => /[a-zæøå]/i.test(w) && /[\u0400-\u04ff\u0370-\u03ff]/.test(w));
    if (blandet.length) { r.add(45, `Ordet "${blandet[0]}" har fremmede bogstaver gemt i sig. Det gør man for at snyde filtre.`); t = [...t].map(c => ENS[c] || c).join(''); }

    const p = paastaaet(t, fra && fra.navn), firma = p && p.v >= 3 ? p.b : null, fd = fra && fra.dom, fraKendt = fd ? kendtFirma(fd) : null;

    // Afsender
    if (fra && fd) {
      if (firma && p.v >= 4 && !(fraKendt && fraKendt === firma) && !(fraKendt && p.v < 5)) {
        if (S.mail.has(fd)) r.add(60, `Den siger, den er fra ${firma.n}, men er sendt fra en privat mail (${fra.mail}).`, { haard: true });
        else r.add(p.v === 5 ? 50 : 38, `Den siger, den er fra ${firma.n}, men adressen er ${fra.mail}. Vi kender ikke ${fd} som en af deres.`);
      }
      const x = link('https://' + fra.mail.split('@')[1]); if (x.point >= PAS && !fraKendt && !(firma && p.v >= 4)) r.add(Math.min(40, x.point), x.grunde[0].t.replace('Adressen', 'Mailadressen').replace('Siden', 'Mailadressen'));
      if (svarTil && svarTil.dom !== fd && !(kendtFirma(svarTil.dom) && kendtFirma(svarTil.dom) === fraKendt)) r.add(firma || S.mail.has(svarTil.dom) ? 25 : 8, `Svarer du, går svaret til en anden adresse: ${svarTil.mail}.`);
    }
    if (tekn) {
      const fejl = ['spf', 'dkim', 'dmarc'].filter(k => /^(fail|softfail|permerror)$/.test(tekn[k])), forfalsket = tekn.dmarc === 'fail' || (fejl.includes('spf') && tekn.dkim !== 'pass' && !tekn.dmarc);
      if (forfalsket) r.add(fraKendt ? 65 : 35, `Mailen er ikke sendt fra ${fd || 'den adresse'}s egen server. Afsenderen ser ud til at være forfalsket.`, { haard: !!fraKendt });
      else if (fejl.length) r.add(12, 'En af de tekniske kontroller af afsenderen fejlede.');
      if (tekn.retur && fd && tekn.retur !== fd && firma && !fraKendt) r.add(12, `Mailen kommer i virkeligheden fra ${tekn.retur}.`);
      if (fraKendt && tekn.dmarc === 'pass') { ekstra.bekraeftet = fraKendt.n; r.add(-20, `Mailen er sendt fra ${fraKendt.n}s egen server.`); }
    }

    // Links
    const urls = new Map(), laeg = (u, vis) => { try { const h = new URL(/^https?:/i.test(u) ? u : 'https://' + u).href; if (!urls.has(h) || vis) urls.set(h, vis || ''); } catch { } };
    for (const m of html.matchAll(/<a\s[^>]*?href\s*=\s*["']?([^"'\s>]+)["']?[^>]*>([\s\S]*?)<\/a>/gi)) if (/^https?:/i.test(m[1])) laeg(m[1].replace(/&amp;/g, '&'), afHtml(m[2]).trim());
    for (const m of t.matchAll(/https?:\/\/[^\s<>"')\]]+/gi)) laeg(m[0].replace(/[.,;:!?]+$/, ''));
    for (const m of t.replace(/https?:\/\/\S+|\S+@\S+/gi, ' ').matchAll(/(?<![\w@./-])((?:[a-zæøå0-9-]+\.)+(?:dk|com|net|org|info|eu|top|xyz|click|icu|cfd|sbs|shop|site|online|live|vip|app|dev|io|me|cc|co|link|store|help|support|ly|gd|ru|cn|se|no|de|biz|pro|club|space|website|life|world|today|bond|cyou|buzz|rest|lol|tk|ml|ga|cf|gq))(\/[^\s<>"')\]]*)?(?![\w@])/giu)) laeg(m[0].replace(/[.,;:!?]+$/, ''));
    for (const [u, vis] of [...urls].slice(0, 40)) {
      const x = link(u); links.push(x);
      if (/^https?:|^www\.|^[\w-]+(\.[\w-]+)+(\/|$)/i.test(vis)) { let h; try { h = domaene(new URL(/^https?:/i.test(vis) ? vis : 'https://' + vis).hostname); } catch { } if (h && h !== x.dom && !(kendtFirma(h) && kendtFirma(h) === kendtFirma(x.dom))) r.add(NYHED.test(t) && !kendtFirma(h) ? 10 : 45, `Teksten på linket siger ${h}, men det åbner ${x.host}.`); }
    }
    const vaerst = links.slice().sort((a, b) => b.point - a.point)[0];
    if (vaerst && vaerst.point >= PAS) for (const g of vaerst.grunde.slice(0, 3)) r.add(g.p, g.t.replace(/^Adressen/, `Linket (${vaerst.host})`).replace(/^Siden/, 'Siden bag linket'), { haard: vaerst.point >= 75 });
    if (firma && !(tekn && tekn.dmarc === 'pass' && fraKendt)) { const fremmed = links.find(x => !x.firma && !S.besk.has(x.dom)); if (fremmed) r.add(p.v >= 4 ? 40 : 25, `Den siger, den er fra ${firma.n}, men linket går til ${fremmed.host}.`); }

    // Telefonnumre
    const numre = findNumre(t.replace(/https?:\/\/\S+/g, ' ')), ringOrd = /(ring|kontakt|opkald|tlf|telefon|call)/i.test(t);
    if (firma) for (const n of numre.slice(0, 4)) { const x = tjekNummer(n, firma); if (x.svar === 'udland') r.add(45, x.t); else if (x.svar === 'andet') r.add(ringOrd ? (['bank', 'politi', 'stat'].includes(firma.type) ? 42 : 30) : 20, x.t); else if (x.svar === 'ens') r.add(ringOrd ? 20 : 0, x.t); }
    else if (numre.some(n => /^\+/.test(n)) && ringOrd) r.add(12, 'Den vil have dig til at ringe til et udenlandsk nummer.');
    if (firma && firma.type !== 'butik' && /(ring|kald) (os |straks |til os |nu )?/i.test(t) && numre.length && p.v >= 4) r.add(8, 'Ring aldrig til et nummer, der står i selve beskeden. Find nummeret selv.');

    // Ord og tone. En sætning med "aldrig"/"ikke" er tit en ægte advarsel og tæller ikke.
    const saetn = t.split(/(?<=[.!?\n])\s+|\n/), f = rx => saetn.some(s => rx.test(s) && !NEJ.test(s));
    for (const [pt, tekst, test, haard] of MOENSTRE) if (test(t, f)) r.add(pt, tekst, { haard: !!haard });

    // Stavning
    const stav = stavefejl(t); if (stav.length && (!valg.billede || stav.length > 2)) r.add(valg.billede ? 8 : Math.min(30, 10 + 6 * (stav.length - 1)) + (firma ? 6 : 0), `Der er stavefejl: ${stav.slice(0, 3).map(s => `"${s.f}" (${s.r})`).join(', ')}.`);
    for (const m of new Set([...t.replace(/\S+@\S+|https?:\/\/\S+|\b[\w-]+(\.[\w-]+)+/g, ' ').matchAll(/[\p{L}\d]{5,}/gu)].map(m => m[0].toLowerCase()))) {
      const b = K.brands.find(b => b.k.some(k => k.length >= 6 && !k.includes('-') && m !== k && m[0] === tal2bog(k)[0] && ((tal2bog(m) === k && /\d/.test(m)) || (afstand(m, k, 1) === 1 && !m.startsWith(k)))));
      if (b && !valg.billede && ordbog() && !erOrd(m) && !b.s.includes(m)) { r.add(40, `Navnet ${b.n} er stavet forkert ("${m}").`); break; }
    }
    if (filer.some(x => /\.(exe|scr|js|vbs|bat|cmd|iso|img|lnk|html?|hta|jar|apk|zip|rar|7z|xlsm|docm)$/i.test(x))) r.add(30, `Der er en fil med, som kan være farlig: ${filer.find(x => /\.(exe|scr|js|vbs|bat|cmd|iso|img|lnk|html?|hta|jar|apk|zip|rar|7z|xlsm|docm)$/i.test(x))}. Åbn den ikke.`);

    const ud = r.slut({ slags: harHoved ? 'mail' : 'besked', links, numre, firma: firma && firma.n, ring: firma && firma.ring, fra: fra && (fra.mail || fra.navn), tekn, stav, ...ekstra });
    const nam = ud.firma || (vaerst && vaerst.point >= PAS && vaerst.udgiver) || (p && !p.b.svag && p.b.n) || (EMNER.find(([rx]) => rx.test(t)) || [])[1] || (p && p.b.n); if (nam) { ud.sted = sted(nam); ud.ring ||= ud.sted.ring; }
    if (ud.niveau === 'ukendt' && NYHED.test(t)) ud.niveau = 'spam';
    return ud;
  }

  // ---------- opkald ----------
  const BEDT = {
    mitid: [80, 'De ville have dig til at bruge MitID eller give en kode. Gør det aldrig, når det er dem, der ringer op.'],
    flyt: [80, 'De vil have dig til at flytte penge. Banken og politiet beder dig aldrig om det.'],
    hent: [80, 'De vil komme hjem til dig eller sende en, der henter dit kort eller penge. Det er altid svindel.'],
    fjern: [80, 'De vil styre din computer eller telefon. Så kan de se og bruge din netbank.'],
    kort: [70, 'De vil have dit kortnummer eller din pinkode.'],
    hemmelig: [60, 'Du må ikke sige det til nogen. Det siger kun svindlere.'],
    skynd: [35, 'De presser dig til at skynde dig.'],
    cpr: [20, 'De kender dit CPR-nummer eller din adresse. Det beviser ingenting. Oplysninger om millioner af danskere er lækket.']
  };
  function opkald({ hvem = '', nummer = '', bedt = [] } = {}) {
    const r = samler(), b = K.brands.find(b => b.n === hvem) || null; for (const x of bedt) if (BEDT[x]) r.add(BEDT[x][0], BEDT[x][1], { haard: BEDT[x][0] >= 70 });
    if (nummer) { const x = tjekNummer(nummer, b); if (x) r.add({ ens: 0, udland: b ? 45 : 25, andet: 26, ukendt: 0 }[x.svar], x.t); }
    const ud = r.slut({ slags: 'opkald', firma: b && b.n, ring: b && b.ring, numre: nummer ? [rensNr(nummer)] : [], links: [], sted: b && sted(b.n) });
    if (ud.niveau === 'ukendt') { ud.niveau = 'pas'; ud.point = PAS; } // et uventet opkald får aldrig grønt lys
    return ud;
  }

  const Fup = globalThis.Fup = { sted, alleSteder, link, besked, opkald, domaene, kendtFirma, beskyttet, tjekNummer, visNr, rensNr, erOrd, stavefejl, afstand, puny, adresse, BEDT, FARLIG, PAS, version: '0.1' };
})();
