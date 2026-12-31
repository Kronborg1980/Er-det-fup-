/* Kører på hver side: stopper klik på farlige links, advarer om kodeord på mistænkelige sider og ser på den mail, der er åben i Gmail og Outlook. */
(() => {
  if (window !== top && !/mail\.google|outlook/.test(location.host)) return;
  const spoerg = m => new Promise(ok => { try { chrome.runtime.sendMessage(m, r => ok(chrome.runtime.lastError ? null : r)); } catch { ok(null); } });
  const STIL = 'all:initial;position:fixed;inset:0;z-index:2147483647;display:grid;place-items:center;background:rgba(4,20,26,.82);font-family:Verdana,sans-serif';
  const lav = (t, stil, tekst) => { const x = document.createElement(t); if (stil) x.style.cssText = stil; if (tekst) x.textContent = tekst; return x; };
  function kasse({ farlig, titel, grunde, sted, videre }) {
    const h = lav('div', STIL), r = h.attachShadow({ mode: 'closed' }), k = lav('div', `box-sizing:border-box;width:min(560px,92vw);max-height:92vh;overflow:auto;padding:28px;border-radius:30px;font:20px/1.45 Verdana,sans-serif;background:${farlig ? 'linear-gradient(165deg,#b10f31,#4a0315)' : 'linear-gradient(165deg,#ffdf80,#ffa412)'};color:${farlig ? '#fff' : '#08222a'};border:2.5px solid ${farlig ? '#ff5470' : '#fff3c4'};box-shadow:0 0 90px -8px ${farlig ? '#ff5470' : '#ffb31f'}`); k.setAttribute('role', 'alertdialog'); k.setAttribute('aria-label', titel);
    k.append(lav('div', 'font-weight:700;font-size:34px;line-height:1.1;margin-bottom:14px', titel)); for (const g of grunde.slice(0, 3)) k.append(lav('div', 'margin-bottom:10px;overflow-wrap:anywhere', g.t));
    const knap = 'box-sizing:border-box;display:block;width:100%;min-height:60px;margin-top:12px;padding:14px;border:0;border-radius:14px;font:700 20px Verdana,sans-serif;text-align:center;text-decoration:none;cursor:pointer;'; const luk = () => h.remove();
    if (sted) { const a = lav('a', knap + 'background:#08222a;color:#fff', `Gå til den rigtige ${sted.n}`); a.href = sted.login || sted.url; a.rel = 'noopener noreferrer'; k.append(a); if (sted.ring) k.append(lav('div', 'margin-top:12px;font-weight:700', `Eller ring til ${sted.n}: ${sted.ring}`)); }
    const b = lav('button', knap + 'background:#fff;color:#08222a', 'Bliv her'); b.onclick = luk; k.append(b);
    if (videre) { const v = lav('button', 'display:block;margin:16px auto 0;padding:10px;border:0;background:none;font:16px Verdana,sans-serif;text-decoration:underline;cursor:pointer;color:inherit', 'Åbn alligevel'); v.onclick = e => { if (e.isTrusted) { luk(); videre(); } }; k.append(v); }
    r.append(k); document.documentElement.append(h); b.focus(); return luk;
  }
  const DOM = /^(?:https?:\/\/)?((?:[a-z0-9æøå-]+\.)+[a-z]{2,})(?:[/?#]|$)/i, uden = h => h.toLowerCase().replace(/^www\./, '');
  let ok = null;
  document.addEventListener('click', e => {
    const a = e.target.closest?.('a[href]') || e.composedPath?.().find(x => x.tagName === 'A' && x.href); if (!a || !/^https?:/.test(a.href) || e.button !== 0 || ok === a) { ok = null; return; }
    const u = new URL(a.href); if (u.host === location.host && !u.searchParams.size) return;
    e.preventDefault(); e.stopImmediatePropagation(); const ny = a.target === '_blank' || e.ctrlKey || e.metaKey;
    const videre = () => { if (ny) { ok = a; a.target = '_blank'; a.click(); } else { ok = a; a.click(); } };
    spoerg({ k: 'link', url: a.href }).then(x => {
      if (!x) return videre(); const t = (a.textContent.trim().match(DOM) || [])[1], snyd = t && x.host && !uden(x.host).endsWith(uden(t)) && !uden(t).endsWith(uden(x.host)) && !x.firma && x.niveau !== 'kendt' && !/google\.|bing\.|duckduckgo/.test(location.host);
      if (snyd) x.grunde.unshift({ t: `Der står ${t} på linket, men det åbner ${x.host}.` });
      if (x.niveau === 'farlig' || (x.niveau === 'pas') || snyd) kasse({ farlig: x.niveau === 'farlig', titel: x.niveau === 'farlig' ? 'Stop! Linket ligner fup.' : 'Pas på det her link.', grunde: x.grunde, sted: x.sted, videre }); else videre();
    });
  }, true);
  // Kodeord eller kortnummer på en mistænkelig side
  let spurgt = false; document.addEventListener('focusin', e => {
    const i = e.target; if (spurgt || !i.matches?.('input[type=password],input[autocomplete^="cc-"],input[name*="card" i],input[name*="kort" i],input[name*="cpr" i],input[name*="pin" i]')) return; spurgt = true;
    spoerg({ k: 'link', url: location.href }).then(x => { if (x && ['pas', 'farlig'].includes(x.niveau)) { i.blur(); kasse({ farlig: true, titel: 'Stop! Skriv ikke noget her.', grunde: [{ t: `Siden ${x.host} beder om din kode eller dit kort, og den ser mistænkelig ud.` }, ...x.grunde], sted: x.sted }); } });
  }, true);
  // Mail, der er åben i Gmail eller Outlook på nettet
  if (/^(mail\.google\.com|outlook\.(live|office|office365)\.com|outlook\.cloud\.microsoft)$/.test(location.host) || document.documentElement.dataset.fupTest) {
    const set = new WeakSet(); let venter;
    const se = () => { venter = 0;
      const mails = [...document.querySelectorAll('.adn')].map(m => { const f = m.querySelector('.gD[email]'), k = m.querySelector('.a3s'); return f && k && { k, fra: `"${f.getAttribute('name') || ''}" <${f.getAttribute('email')}>` }; }).filter(Boolean);
      if (!mails.length) { const k = document.querySelector('[id^="UniqueMessageBody"],[aria-label="Message body"],[aria-label="Meddelelsestekst"]'), f = [...document.querySelectorAll('[role=main] span,[role=main] div')].find(x => !x.children.length && /^.{0,80}<[^<>\s]+@[^<>\s]+>$/.test(x.textContent.trim())); if (k && f) mails.push({ k, fra: f.textContent.trim() }); }
      for (const m of mails) { if (set.has(m.k)) continue; set.add(m.k); spoerg({ k: 'mail', tekst: m.k.innerText.slice(0, 20000), html: m.k.innerHTML.slice(0, 200000), fra: m.fra }).then(x => {
        if (!x || !['farlig', 'pas'].includes(x.niveau)) return; const f = x.niveau === 'farlig', b = lav('div', `all:initial;display:block;box-sizing:border-box;margin:0 0 16px;padding:18px 20px;border-radius:16px;font:18px/1.45 Verdana,sans-serif;background:${f ? 'linear-gradient(165deg,#b10f31,#4a0315)' : 'linear-gradient(165deg,#ffdf80,#ffa412)'};box-shadow:0 0 34px -8px ${f ? '#ff5470' : '#ffb31f'};color:${f ? '#fff' : '#08222a'}`);
        b.append(lav('div', 'font-weight:700;font-size:26px;margin-bottom:8px', f ? 'Stop! Mailen ligner fup.' : 'Pas på. Noget er mistænkeligt.')); for (const g of x.grunde.filter(g => g.p > 0).slice(0, 3)) b.append(lav('div', 'margin-bottom:6px;overflow-wrap:anywhere', g.t));
        if (x.sted) { const a = lav('a', 'display:inline-block;margin-top:10px;padding:12px 18px;border-radius:12px;background:#08222a;color:#fff;font-weight:700;text-decoration:none', `Gå til den rigtige ${x.sted.n}${x.sted.ring ? ' (tlf. ' + x.sted.ring + ')' : ''}`); a.href = x.sted.login || x.sted.url; a.target = '_blank'; a.rel = 'noopener noreferrer'; b.append(a); }
        m.k.before(b); }); } };
    new MutationObserver(() => { venter ||= setTimeout(se, 400); }).observe(document, { childList: true, subtree: true }); addEventListener('load', se);
  }
})();
