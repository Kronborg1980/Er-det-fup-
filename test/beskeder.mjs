import { Fup } from './hent.mjs';
const T = [ // [forventet, navn, tekst]
 ['farlig','Nordea sms m. link','Nordea: Din konto er midlertidigt spærret. Bekræft dine oplysninger inden 24 timer her: https://nordea-sikkerhed.top/login'],
 ['farlig','Nordea ring til falsk nr','Hej. Vi har registreret en mistænkelig overførsel på 14.500 kr. Ring straks til din bankrådgiver på 12 34 56 78 for at stoppe den.\nHilsen Nordea'],
 ['pas','Nordea rigtigt nr','Nordea: Vi har forsøgt at kontakte dig. Ring til os på 70 33 33 33.'],
 ['farlig','PostNord stavefejl','PostNord: Din pake kunne ikke leveres. Betal gebyrret på 19 kr for ny leverring: postnord-levering.info/dk'],
 ['farlig','PostNord ascii','Kaere kunde, din forsendelse er paa vej. Bekraeft venligst din adresse foelgende sted http://bit.ly/3xYz inden 24 timer. PostNord'],
 ['farlig','Hej mor','Hej mor, jeg har tabt min telefon i toilettet. Det her er mit nye nummer. Skriv til mig på WhatsApp +4512345678'],
 ['farlig','Sikker konto','Dette er politiet. Din bankkonto er hacket. Overfør dine penge til en sikker konto med det samme. Sig det ikke til nogen.'],
 ['farlig','Kurer','Vores medarbejder kommer forbi og henter dit betalingskort og din kode i dag kl 14. Mvh Danske Bank'],
 ['farlig','MitID udløb','Dit MitID udløber i dag. Opdater dine oplysninger via mitid-fornyelse.com for at undgå spærring.'],
 ['farlig','SKAT refusion','Du har 2.384,50 kr. til gode i skat. Indtast dit kortnummer for at modtage tilbagebetalingen: https://skat-refusion.web.app\nSkattestyrelsen'],
 ['farlig','AnyDesk','Microsoft support: Din computer er inficeret med virus. Hent AnyDesk og ring til +44 20 7946 0000 straks.'],
 ['farlig','Gavekort','Hej, jeg sidder i møde. Kan du købe 5 gavekort og sende koderne til mig? Det haster. Mvh din chef'],
 ['farlig','Fra-felt gmail','Fra: Nordea Kundeservice <nordea.kunde247@gmail.com>\nEmne: Vigtig besked\n\nKære kunde. Log ind på din netbank for at læse beskeden.'],
 ['farlig','Netflix mail','Fra: Netflix <no-reply@netfIix-billing.com>\nDin betaling blev afvist. Opdater dine betalingsoplysninger inden 48 timer for at undgå at dit abonnement bliver lukket: https://netflix.account-update.click/dk'],
 ['farlig','Kyrillisk',"Din Nоrdeа konto er spærret. Log ind her: https://nоrdea.com"],
 ['farlig','Bilka konkurrence','Tillykke! Du er udvalgt som vinder af et Bilka gavekort på 5000 kr. Klik her og betal 15 kr i porto med dit betalingskort: bilka-vinder.shop'],
 ['farlig','HTML link snyd','<p>Kære kunde i Danske Bank</p><a href="https://dansk-bnk.ru/x">www.danskebank.dk/login</a>'],
 ['farlig','PostNrod','Hej fra postnrod. Bekræft din adresse på http://pakke-levering.click'],
 ['farlig','Parkeringsbøde','Du har en ubetalt parkeringsafgift. Betal inden for 24 timer for at undgå inkasso: https://parkering-betaling.top/dk'],
 // ægte beskeder: må IKKE være farlige, helst heller ikke "pas"
 ['ok','Ægte GLS','GLS: Din pakke fra Zalando er klar til afhentning i Spar Hjørring. Afhentningskode 4821. Se mere på https://gls-group.com/DK/da/privat/modtag/'],
 ['ok','Ægte PostNord','PostNord: Hej Anna. Din pakke er klar til afhentning. Følg den på https://www.postnord.dk/track?id=00370712345678901234'],
 ['ok','Ægte tandlæge','Husk din tid hos tandlægen i morgen kl. 10.15. Kan du ikke komme, så ring på 12 34 56 78. Hilsen Tandlægerne'],
 ['ok','Ægte bank-advarsel','Nordea: Pas på svindel. Vi beder dig aldrig om dine koder eller om at flytte penge. Læs mere på https://www.nordea.dk'],
 ['ok','Ægte familie','Hej mor, vi kommer kl 18 i morgen. Skal jeg tage dessert med? Knus Anna'],
 ['ok','Ægte familie 2','Hej far. Kan du hente børnene i dag? Jeg er forsinket. Ring på 12 34 56 78'],
 ['ok','Ægte e-Boks','Du har fået ny Digital Post fra Hjørring Kommune. Log på borger.dk eller e-Boks for at læse den.'],
 ['ok','Ægte frisør','Hej Birgit. Du har tid til klip d. 14/1 kl. 13.00. Afbud senest dagen før. Mvh Salon Saks, tlf. 12 34 56 78'],
 ['ok','Ægte skole','Kære forældre. Husk madpakke og regntøj i morgen, da vi tager i skoven. Venlig hilsen Lone og Peter, 2.B'],
 ['ok','Ægte Dankort-besked','Din ordre 48213377 er bekræftet. Beløbet 349,00 kr. er reserveret på dit Dankort. Tak for dit køb hos Imerco. https://imerco.dk/ordre'],
 ['ok','Ægte vagt','Husk vagtplanen for uge 2 ligger klar. Spørgsmål? Ring til Mona på 12 34 56 78.'],
 ['spam','Bilka nyhedsbrev','Fra: Bilka <nyhedsbrev@bilka.dk>\nUgens bedste tilbud er landet! Spar op til 50% på legetøj. Se avisen på https://www.bilka.dk\nDu modtager denne mail, fordi du er tilmeldt vores nyhedsbrev. Afmeld her.'],
 ['spam','Lille butik nyhedsbrev','Fra: Garnhuset <info@garnhuset-eksempel.dk>\nNyt garn på hylderne! Kig forbi butikken eller https://garnhuset-eksempel.dk\nØnsker du ikke flere mails? Afmeld nyhedsbrev her.'],
  // andet hold: skrevet efter motoren, for at se om den også klarer nye beskeder
 ['farlig','Told','Din pakke er tilbageholdt i tolden. Der mangler at blive betalt told på 24,95 kr. Betal her: https://told-dk.info/betal'],
 ['farlig','Danske Bank ny enhed','Danske Bank: En ny enhed er tilføjet din mobilbank. Var det ikke dig, så gå til https://danskebank-sikker.com/annuller'],
 ['farlig','E-Boks','Du har modtaget en vigtig meddelelse i e-Boks. Læs den inden den slettes: https://e-boks-dk.live'],
 ['farlig','Sygesikring','Dit sundhedskort udløber snart. Bestil et nyt her: https://sundhedskort-bestilling.com'],
 ['farlig','DBA køber','Hej, er varen stadig til salg? Jeg har betalt via DBA. Bekræft med dit kortnummer her for at modtage pengene: https://dba-dk.pay-order.icu/38271'],
 ['farlig','Engelsk Apple','Your Apple ID has been locked. Verify your account within 24 hours: https://appleid-verify.support/login'],
 ['farlig','Kryptoinvestering','Tjen 8.000 kr om dagen med vores krypto platform. Garanteret afkast! Skriv til os på Telegram i dag.'],
 ['farlig','Politi ringer','Dette er Rigspolitiet. Dit CPR-nummer er brugt i en straffesag. Ring omgående på +48 00 000 00 00 for at undgå anholdelse.'],
 ['ok','Engangskode','Din engangskode er 482913. Del den aldrig med nogen. Hilsen MitID'],
 ['ok','Lægehus','Lægehuset Sindal: Dine prøvesvar er klar. Ring til os mellem 8 og 12 på 12 34 56 78.'],
 ['ok','Bankmøde','Hej Anna. Tak for snakken i dag. Vi ses i afdelingen i Hjørring på tirsdag kl. 11. Husk lønsedler. Mvh Mette, Jyske Bank'],
 ['ok','Kollega konto','Hej alle. Vi mangler stadig at få betalt gaven til Mona. Overfør 50 kr på MobilePay til 12 34 56 78 inden fredag. Mvh Anna'],
 ['ok','Værksted','Din bil er klar til afhentning. Regningen er 2.340 kr. Vi har åbent til kl. 16. Mvh Autohuset, tlf. 12 34 56 78'],
 ['ok','Bibliotek','Hjørring Bibliotekerne: Dit reserverede materiale kan hentes senest 8/1. Hentenummer 214.'],
 ['ok','Elselskab','Din faktura fra Norlys på 1.204 kr. bliver trukket via Betalingsservice d. 2/1. Se den på norlys.dk'],
 ['ok','Booking bekræftelse','Din reservation er bekræftet. Hotel Phønix, 2 nætter, 14.-16. februar. Se den på https://www.booking.com/mytrips'],
];
let fejl = 0; for (const [f, n, t] of T) { const x = Fup.besked(t); const ok = f === 'ok' ? ['ukendt', 'kendt'].includes(x.niveau) : x.niveau === f; if (!ok) fejl++; if (!ok || process.argv[2]) { console.log(ok ? 'ok  ' : 'FEJL', n, '→', x.niveau, x.point, x.firma || ''); x.grunde.forEach(g => console.log('      ', g.p, g.t)); } }
// tekniske mail-linjer
const eml = (fra, auth, krop, retur = 'x@mailer.ru') => `Return-Path: <${retur}>\nReceived: from ${retur.split('@')[1]} (1.2.3.4) by mx.google.com\nAuthentication-Results: mx.google.com;\n ${auth}\nFrom: ${fra}\nSubject: =?UTF-8?B?${Buffer.from('Vigtig besked om din konto').toString('base64')}?=\nMIME-Version: 1.0\nContent-Type: text/html; charset=utf-8\nContent-Transfer-Encoding: base64\n\n${Buffer.from(krop).toString('base64')}\n`;
const E = [
 ['farlig', 'forfalsket nordea.dk', eml('"Nordea" <info@nordea.dk>', 'spf=fail smtp.mailfrom=mailer.ru; dkim=none; dmarc=fail header.from=nordea.dk', '<p>Kære kunde. Du har en ny besked.</p>')],
 ['ok', 'ægte nordea.dk', eml('"Nordea" <info@nordea.dk>', 'spf=pass; dkim=pass header.d=nordea.dk; dmarc=pass header.from=nordea.dk', '<p>Kære Anna. Din årsopgørelse er klar i netbank.</p><a href="https://www.nordea.dk/">nordea.dk</a>', 'bounce@nordea.dk')],
 ['farlig', 'nordea-navn, anden server', eml('=?utf-8?Q?Nordea_R=C3=A5dgiver?= <kunde@mail-service77.com>', 'spf=pass; dkim=pass; dmarc=pass', '<p>Bekræft dit MitID inden 24 timer</p><a href="https://mail-service77.com/n">Log ind</a>', 'kunde@mail-service77.com')],
];
for (const [f, n, t] of E) { const x = Fup.besked(t); const ok = f === 'ok' ? x.niveau === 'ukendt' : x.niveau === f; if (!ok) fejl++; if (!ok || process.argv[2]) { console.log(ok ? 'ok  ' : 'FEJL', n, '→', x.niveau, x.point, JSON.stringify(x.tekn), x.emne, x.fra); x.grunde.forEach(g => console.log('      ', g.p, g.t)); } }
// opkald
const O = [['farlig', { hvem: 'Nordea', nummer: '12 34 56 78', bedt: ['mitid'] }], ['pas', { hvem: 'Nordea', nummer: '+45 70 33 33 33', bedt: [] }], ['pas', { hvem: 'Nordea', nummer: '12345678', bedt: [] }], ['farlig', { hvem: 'Politiet', nummer: '114', bedt: ['flyt'] }], ['farlig', { hvem: 'Danske Bank', nummer: '0044 20 7946 0000', bedt: ['skynd'] }], ['pas', {}]];
for (const [f, o] of O) { const x = Fup.opkald(o); if (x.niveau !== f) { fejl++; console.log('FEJL opkald', o, x); } }
// det rigtige sted: knappen skal altid pege på firmaets eget domæne
import assert from 'assert';
for (const s of Fup.alleSteder()) for (const u of [s.url, s.login, s.kontakt].filter(Boolean)) if (Fup.kendtFirma(new URL(u).hostname)?.n !== s.n) { fejl++; console.log('FEJL sted', s.n, u); }
for (const [t, n] of [['Netflix: Din betaling fejlede. Log ind: https://netflix-dk.top/login', 'Netflix'], ['Din pakke er tilbageholdt. Der mangler told på 24 kr: https://betal-nu.icu', 'Toldstyrelsen'], ['Du har penge til gode i skat. Klik https://refund-dk.click', 'Skattestyrelsen'], ['https://nordea-login.top', 'Nordea']]) { const x = Fup.besked(t); if (x.sted?.n !== n) { fejl++; console.log('FEJL rigtigt sted', t, x.sted); } }
console.log(fejl ? fejl + ' FEJL' : 'Alle ' + (T.length + E.length + O.length) + ' beskeder og opkald er vurderet rigtigt'); process.exitCode = fejl ? 1 : 0;
