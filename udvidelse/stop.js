const $ = i => document.getElementById(i), q = new URLSearchParams(location.search), sp = m => new Promise(ok => chrome.runtime.sendMessage(m, ok));
const knap = (t, f, k = 'b') => { const b = document.createElement('button'); b.className = k; b.textContent = t; b.onclick = f; $('k').append(b); return b; }, link = (t, u, k = 'b') => { const a = document.createElement('a'); a.className = k; a.textContent = t; a.href = u; $('k').append(a); };
const li = t => { const x = document.createElement('li'); x.textContent = t; $('g').append(x); };
(async () => {
  if (q.has('hent')) { const h = await sp({ k: 'hent' }); $('t').textContent = 'Stop! Er nogen i telefonen?'; $('p').textContent = h?.fjern ? 'Det program, du er ved at hente, lader andre styre din computer.' : 'Du er ved at hente et program fra en side, der ser mistænkelig ud.';
    li('Har nogen ringet og bedt dig hente det? Så læg på.'); li('Lad aldrig en, der ringer til dig, styre din computer.'); knap('Stop det', async () => { await sp({ k: 'hent', svar: 'nej' }); close(); }, 'b lys').focus(); knap('Jeg har selv valgt det. Hent det', async () => { await sp({ k: 'hent', svar: 'ja' }); close(); }, 'lille'); return; }
  const t = +q.get('t'), x = await sp({ k: 'stoppet', t }); if (!x) { $('p').textContent = 'Siden blev stoppet.'; link('Gå til Google', 'https://www.google.dk/'); return; }
  $('t').textContent = 'Stop! Siden ligner fup.'; $('p').textContent = 'Jeg har ikke åbnet ' + x.host + '.'; for (const g of x.grunde.slice(0, 3)) li(g.t);
  if (x.sted) { link(`Gå til den rigtige ${x.sted.n}`, x.sted.login || x.sted.url); if (x.sted.ring) link(`Ring til ${x.sted.n}: ${x.sted.ring}`, 'tel:+45' + x.sted.ring.replace(/\D/g, '')); }
  knap('Tilbage', () => { if (history.length > 2) history.go(-2); else location.href = 'https://www.google.dk/'; }, 'b lys').focus();
  let n = 0; const b = knap('Jeg er sikker. Åbn den alligevel', async () => { if (!n++) { b.textContent = 'Skriv aldrig kode eller kortnummer der. Tryk igen for at åbne'; return; } await sp({ k: 'lov', dom: x.dom }); location.replace(x.url); }, 'lille');
})();
