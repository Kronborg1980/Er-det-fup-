/* Afstemningens regler. Ren funktion, så den er nem at teste og læse.
   Kun EN ting kan gøre noget "farligt": flere uafhængige mennesker, der hver for sig har oplevet noget farligt, OG et bevis udefra. */
export const HAENDELSER = {
  // hvad brugeren har oplevet -> hvad det tæller som
  kode: 'farlig', penge: 'farlig', udgiver: 'farlig', program: 'farlig', vare: 'farlig', trussel: 'farlig',
  reklame: 'spam', afmeld: 'spam',
  utilfreds: 'ingen', // dårlig service er ikke svindel og tæller aldrig med
  aegte: 'aegte'
};
export const KRAV = { mennesker: 5, enighed: 0.9, bevis: 25, dage: 2, spam: 3, aegte: 5 };

/* stemmer: [{haendelse, gruppe, vaegt, tid}]  gruppe = samme netværk samme dag tæller kun som én
   info: {beskyttet, bevis (0-100 fra motoren), udefra (findes på en ekstern svindelliste), laast (afgjort af et menneske)} */
export function afgoer(stemmer, info = {}, nu = Date.now()) {
  if (info.laast) return { status: info.laast, af: 'menneske', hvorfor: 'Kontrolleret af et menneske.' };
  const set = new Map(); // højst én stemme pr. gruppe
  for (const s of stemmer) { const k = HAENDELSER[s.haendelse]; if (!k || k === 'ingen') continue; const g = s.gruppe || Math.random().toString(); const f = set.get(g); if (!f || s.tid > f.tid) set.set(g, { ...s, k }); }
  const a = [...set.values()], sum = k => a.filter(s => s.k === k).reduce((n, s) => n + (s.vaegt ?? 1), 0), antal = k => a.filter(s => s.k === k).length;
  const farlig = sum('farlig'), aegte = sum('aegte'), spam = sum('spam'), enig = farlig / Math.max(0.001, farlig + aegte), tal = { farlig: antal('farlig'), spam: antal('spam'), aegte: antal('aegte') };
  const nok = tal.farlig >= KRAV.mennesker && farlig >= KRAV.mennesker * 0.6, dage = new Set(a.filter(s => s.k === 'farlig').map(s => Math.floor(s.tid / 864e5))).size, bevis = info.udefra || (info.bevis || 0) >= KRAV.bevis;

  if (info.beskyttet) { // kendte firmaer kan aldrig stemmes farlige
    if (tal.farlig >= KRAV.mennesker) return { status: 'kendt', tjek: true, tal, hvorfor: 'Kendt firma. Rapporterne bliver læst af et menneske, men ændrer ikke noget af sig selv.' };
    return { status: 'kendt', tal, hvorfor: 'Kendt firma.' };
  }
  if (nok && enig >= KRAV.enighed && bevis && (dage >= KRAV.dage || info.udefra)) return { status: 'farlig', tal, hvorfor: `${tal.farlig} mennesker har oplevet svindel, og de tekniske tegn passer.` };
  if (nok && enig >= KRAV.enighed) return { status: 'vurderes', tjek: true, tal, hvorfor: 'Mange har meldt den, men der mangler et bevis. Et menneske kigger på den.' };
  if (nok) return { status: 'uenighed', tjek: true, tal, hvorfor: 'Folk er uenige. Et menneske kigger på den.' };
  if (info.udefra) return { status: 'pas', tal, hvorfor: 'Står på en international liste over svindelsider.' };
  if (tal.farlig >= 1) return { status: 'vurderes', tal, hvorfor: `${tal.farlig} har meldt den. Der skal ${KRAV.mennesker} til.` };
  if (tal.spam >= KRAV.spam && spam > aegte) return { status: 'spam', tal, hvorfor: 'Irriterende reklame, men ikke farlig.' };
  if (tal.aegte >= KRAV.aegte && !bevis) return { status: 'aegte', tal, hvorfor: `${tal.aegte} siger, at den er ægte.` };
  return { status: 'ukendt', tal, hvorfor: '' };
}
/* Hvor meget din stemme vejer: nye brugere vejer mindre, og har du tit ret, vejer du mere. */
export const vaegt = b => Math.max(0.1, Math.min(1.5, (b.alder < 1 ? 0.3 : b.alder < 7 ? 0.7 : 1) + 0.05 * (b.ret || 0) - 0.25 * (b.forkert || 0)));
