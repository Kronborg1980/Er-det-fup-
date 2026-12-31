import fs from 'fs'; import { Fup } from './hent.mjs';
const D = 'data/'; const lin = f => fs.readFileSync(D + f, 'utf8').split('\n').map(s => s.trim()).filter(Boolean);
const maal = (navn, a, vis = 0, niv = ['farlig', 'pas']) => { const n = { farlig: 0, pas: 0, ukendt: 0, kendt: 0 }; const ex = []; for (const u of a) { const x = Fup.link(u); n[x.niveau]++; if (niv.includes(x.niveau)) ex.push([x.point, u.slice(0, 80), x.grunde[0]?.t.slice(0, 90)]); }
  console.log(navn, a.length, Object.entries(n).map(([k, v]) => `${k} ${(100 * v / a.length).toFixed(1)}%`).join('  ')); if (vis) ex.sort((a, b) => b[0] - a[0]).slice(0, vis).forEach(e => console.log('   ', ...e)); };
const top = lin('top.txt'), v = +process.argv[2] || 0;
maal('OpenPhish (fup)', lin('feed.txt'), v, ['ukendt', 'kendt']);
maal('Danske .dk-sider', top.filter(d => d.endsWith('.dk')), 30);
maal('Top 10.000 i verden', top.slice(0, 10000), v);
maal('Tilfældige 10.000', lin('random.txt'), v);
