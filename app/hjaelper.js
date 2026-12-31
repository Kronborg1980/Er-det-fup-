/* Hjælperen: det, der er fælles for appen og serveren.
   - rens():      fjerner CPR, kortnumre og koder, før noget bliver sendt
   - regelsvar(): svarer uden AI. Bruges, når der ikke er net, eller når AI'en ikke kan svare
   - vask():      AI'ens svar går altid gennem de her regler, før et menneske ser det */
(() => {
  const RANG = { kendt: 0, ukendt: 0, spam: 0, uklart: 0, pas: 1, farlig: 2 };
  // Det eneste, hjælperen kan vise som knapper. Numrene står i appen og kommer aldrig fra AI'en.
  const HANDLINGER = ['ingen', 'laeg_paa', 'slet', 'ring_selv', 'bank', 'mitid', 'kort', 'sluk', 'penge', 'alarm'];

  const rens = t => String(t || '')
    .replace(/(https?:\/\/[^\s\/?#]+)[\/?#]\S+/gi, '$1/…') // resten af et link kan indeholde personlige oplysninger
    .replace(/\b\d{6}[- ]?\d{4}\b/g, '[CPR fjernet]')
    .replace(/\b(?:\d[ -]?){13,19}\b/g, '[kortnummer fjernet]')
    .replace(/((?:kode|pinkode|pin|adgangskode|password|engangskode|mitid)\w*\s*(?:er|var|:|=)?\s*)["']?(?=\S*\d)[^\s,.]{3,20}["']?/gi, '$1[kode fjernet]');

  // Er skaden allerede sket? Det afgør vi selv, så det aldrig afhænger af AI'en.
  const NEJ = /\b(ikke|aldrig|nej|undgik|nåede ikke)\b/i;
  function sket(t) {
    t = String(t || '').toLowerCase(); const s = t.split(/[.!?\n]| men /).filter(x => !NEJ.test(x)).join('. ');
    if (/(vil dø|tage mit liv|selvmord|slår mig|er i min lejlighed|er inde i huset|truer mig med vold|kan ikke få vejret)/.test(t)) return 'alarm';
    if (/(styrer|styrede|overtaget|anydesk|teamviewer|fjernstyr|hentede? (et|deres) program|installere(t|de))/.test(s) && /(jeg|min|mig|de|han|hun)/.test(s)) return 'sluk';
    if (/(sendt|overført|overførte|betalte|betalt|sendte|hævet|hævede|givet dem penge|gavekort)/.test(s) && /(penge|kr|kroner|beløb|konto|dem|ham|hende|gavekort|mobilepay)/.test(s) && /\b(jeg|har|vi|ja)\b/.test(s)) return 'penge';
    if (/(gav|givet|oplyst|oplyste|sagde|sagt|skrev|skrevet|indtastet|indtastede|godkendt|godkendte|brugte|brugt|swipe\w*|logge(t|de) ind)/.test(s) && /(mitid|nemid|kode|pinkode|password|adgangskode)/.test(s)) return 'mitid';
    if (/(gav|givet|oplyst|oplyste|skrev|skrevet|indtastet|indtastede|sagde)/.test(s) && /(kort|dankort|visa|mastercard)/.test(s)) return 'kort';
    return null;
  }
  const SKET = {
    alarm: 'Er du i fare lige nu, så ring 112 med det samme.',
    sluk: 'Sluk for maskinen eller internettet nu. Ring så til din bank fra en anden telefon. Det var godt, du sagde det.',
    penge: 'Ring til din bank med det samme. Nogle gange kan de nå at stoppe pengene. Du har ikke gjort noget dumt. De her folk er professionelle.',
    mitid: 'Ring til din bank nu, og spær dit MitID. Det går hurtigt, og det er ikke din skyld.',
    kort: 'Spær dit kort nu, og ring til din bank. Det går hurtigt, og det er ikke din skyld.'
  };
  const HVAD = ['Nej', 'Ja, jeg gav en kode', 'Ja, jeg sendte penge', 'De styrer min maskine'];

  /* sag: {niveau, firma, slags}   tidligere: antal svar, hjælperen allerede har givet */
  function regelsvar(tekst, sag = {}, tidligere = 0) {
    const s = sket(tekst); if (s) return { svar: SKET[s], niveau: 'farlig', handling: s, valg: [], kilde: 'regler' };
    const t = String(tekst || '').trim(), x = globalThis.Fup ? globalThis.Fup.besked(t) : { niveau: 'ukendt' }, niv = RANG[x.niveau] > (RANG[sag.niveau] || 0) ? x.niveau : sag.niveau || x.niveau, opk = /(\bring(er|ede|et|t)?\b|telefonen|røret|opkald)/i.test(t) || sag.slags === 'opkald';
    const beder = /\b(kode|mitid|pinkode|kortnummer|flytte? (mine |dine )?penge|overføre|gavekort|sikker konto|hente (mit|dit) kort|anydesk|teamviewer)\b/i.test(t) && !/^(nej|ingen)\b/i.test(t);
    if (niv === 'farlig' || beder || (tidligere && /^ja\b/i.test(t))) return { svar: `${opk ? 'Er de i røret, så læg på. Ring ikke tilbage.' : 'Stop. Det ligner fup, så tryk ikke på noget.'} Har du allerede givet dem noget?`, niveau: 'farlig', handling: opk ? 'laeg_paa' : 'slet', valg: HVAD, kilde: 'regler' };
    if (tidligere && /^nej\b/i.test(t)) return { svar: sag.niveau === 'farlig' ? 'Godt. Så er der ikke sket noget. Slet beskeden, eller læg på, og gør ikke mere.' : 'Godt. Er du stadig i tvivl, så gør ingenting. Ring selv til firmaet på det rigtige nummer.', niveau: sag.niveau || 'uklart', handling: 'ring_selv', valg: [], kilde: 'regler' };
    if (/\b(barn|søn|datter|barnebarn|mor|far)\b[\s\S]*\b(nyt|nye|andet|nummer|penge|telefon)\b/i.test(t) && niv !== 'pas') return { svar: 'Det kan godt være fup. Ring til dem på det nummer, du plejer at bruge, og bed om familiens kodeord. Har de bedt om penge?', niveau: 'pas', handling: 'ingen', valg: ['Ja', 'Nej'], kilde: 'regler' };
    if (/\b(bank\w*|politi\w*|skat|microsoft|nets)\b/i.test(t) && opk) return { svar: 'Svindlere ringer tit og siger, at de er fra banken eller politiet. Er de i røret, så læg på. Vil de have en kode, dit MitID eller penge?', niveau: 'pas', handling: 'laeg_paa', valg: ['Ja', 'Nej', 'Det ved jeg ikke'], kilde: 'regler' };
    if (niv === 'pas') return { svar: 'Noget er mistænkeligt. Gør ingenting i beskeden. Ring selv til firmaet på det rigtige nummer. Beder de om en kode eller penge?', niveau: 'pas', handling: 'ring_selv', valg: ['Ja', 'Nej', 'Det ved jeg ikke'], kilde: 'regler' };
    if (/^(det )?ved (jeg )?ikke/i.test(t)) return { svar: 'Så gør ingenting lige nu. Der er ikke noget, der haster. Ring selv til firmaet på det rigtige nummer.', niveau: 'pas', handling: 'ring_selv', valg: [], kilde: 'regler' };
    return { svar: tidligere ? 'Jeg ser ingen tydelige tegn på fup. Men jeg kan tage fejl. Vil de have en kode, dit MitID eller penge?' : 'Det skal vi nok finde ud af sammen. Vil de have en kode, dit MitID eller penge?', niveau: 'uklart', handling: 'ingen', valg: ['Ja', 'Nej', 'Det ved jeg ikke'], kilde: 'regler' };
  }

  const LOVER = /\b(er|virker|ser ud til at være|lyder)\s+(helt\s+|fuldstændig\s+|100\s?%\s+)?(sikker|sikkert|ægte|ufarlig|ufarligt|tryg|trygt|legitim|legitimt|i orden|pålidelig\w*)\b/i;
  const FJERN = t => t.replace(/https?:\/\/\S+|\bwww\.\S+|\S+@\S+\.\w+/gi, '').replace(/\b[\w-]+\.(dk|com|net|org|eu|info)\b(\/\S*)?/gi, 'deres egen side').replace(/(?:\+|00)?\d(?:[ .-]?\d){7,}/g, 'det rigtige nummer').replace(/\s{2,}/g, ' ').replace(/ ([,.!?])/g, '$1').trim();

  /** AI'ens svar -> det, mennesket må se. Kan kun gøre et svar mere forsigtigt, aldrig mindre. */
  function vask(ai, sag = {}, tekst = '', tidligere = 0) {
    const reserve = regelsvar(tekst, sag, tidligere); if (!ai || typeof ai.svar !== 'string') return reserve;
    let svar = FJERN(ai.svar.replace(/[*_#`<>]/g, '')).slice(0, 420), niveau = ['farlig', 'pas', 'uklart'].includes(ai.niveau) ? ai.niveau : 'uklart', handling = HANDLINGER.includes(ai.handling) ? ai.handling : 'ingen';
    const s = sket(tekst); if (s) return { ...reserve, svar: svar.length > 20 && !LOVER.test(svar) && ai.niveau === 'farlig' && s !== 'alarm' ? svar : SKET[s], kilde: 'ai' };
    if (RANG[sag.niveau] > RANG[niveau]) niveau = sag.niveau;
    if (reserve.niveau === 'farlig' && RANG[niveau] < 2) return reserve; // de faste regler ser fare, AI'en gør ikke: reglerne vinder
    const uden = svar.split(/(?<=[.!?])\s+/).filter(x => !(LOVER.test(x) && !NEJ.test(x))).join(' ');
    if (uden !== svar) svar = `${uden} Jeg kan ikke love, at det er ægte. Er du i tvivl, så ring selv til firmaet.`.trim();
    if (svar.split(/(?<=[.!?])\s+/).some(x => !NEJ.test(x) && /\b(skriv|oplys|send|giv|indtast|fortæl|hvad er)\b[^.?!]{0,25}\b(din|dit|dine)\b[^.?!]{0,12}(kode|cpr|kortnummer|pinkode|adgangskode|mitid)/i.test(x))) return reserve; // må aldrig bede om hemmeligheder
    if (svar.length < 8) return reserve; if (niveau === 'farlig' && handling === 'ingen') handling = reserve.handling === 'ingen' ? 'slet' : reserve.handling;
    const valg = (Array.isArray(ai.valg) ? ai.valg : []).filter(v => typeof v === 'string').map(v => FJERN(v).slice(0, 32)).filter(Boolean).slice(0, 4);
    return { svar, niveau, handling, valg, kilde: 'ai' };
  }
  globalThis.FupHjaelp = { rens, regelsvar, vask, sket, HANDLINGER };
})();
