/* Kendte afsendere: navn, ord der bruges i svindel, rigtige hjemmesider og rigtige telefonnumre.
   k  = ord vi leder efter i links            d = virksomhedens egne domæner
   s  = hvordan navnet skrives i en besked    t = telefonnumre vi har fundet på officielle sider
   ring = nummeret vi viser til brugeren      kilde = hvor nummeret er tjekket (31-12-2026)
   Mangler t, siger appen ærligt, at den ikke har et bekræftet nummer. Tilføj kun numre fra virksomhedens egen side. */
globalThis.FupKendte = {
  brands: [
    { n: 'Nordea', type: 'bank', k: ['nordea'], s: ['nordea'], d: ['nordea.dk', 'nordea.com', 'nordeanetbank.dk', 'nordea.no', 'nordea.se', 'nordea.fi', 'nordeafunds.com', 'nordeaassetmanagement.com'], t: ['70333333', '70332249'], ring: '70 33 33 33', kilde: 'nordea.com/da/nyheder-indblik/presse/pressekontakter' },
    { n: 'Danske Bank', type: 'bank', k: ['danskebank', 'danske-bank'], s: ['danske bank', 'danskebank'], d: ['danskebank.dk', 'danskebank.com', 'danskebank.no', 'danskebank.se', 'danskebank.fi', 'danskebank.co.uk', 'danskeinvest.dk'], t: ['70123456', '70207020'], ring: '70 12 34 56', kilde: 'danskebank.dk/en/personal/help/call-us' },
    { n: 'Jyske Bank', type: 'bank', k: ['jyskebank', 'jyske-bank'], s: ['jyske bank', 'jyskebank'], d: ['jyskebank.dk', 'jyskebank.com', 'jyskefinans.dk', 'jyskeinvest.dk'], t: ['89898989'], ring: '89 89 89 89', kilde: 'jyskebank.dk/hjaelp' },
    { n: 'Nykredit', type: 'bank', k: ['nykredit'], s: ['nykredit'], d: ['nykredit.dk', 'nykredit.com', 'mitnykredit.dk', 'nykreditinvest.dk', 'totalkredit.dk'], t: ['70109000', '70109010'], ring: '70 10 90 00', kilde: 'nykredit.dk/en-gb/kundeservice/contact-nykredit-bank' },
    { n: 'Spar Nord', type: 'bank', k: ['sparnord', 'spar-nord'], s: ['spar nord', 'sparnord'], d: ['sparnord.dk', 'sparnord.com'], t: ['96344000', '96344003', '96344092'], ring: '96 34 40 00', kilde: 'media.sparnord.dk (forretningsbetingelser)' },
    { n: 'AL Sydbank', type: 'bank', k: ['sydbank', 'alsydbank', 'al-bank'], s: ['al sydbank', 'sydbank', 'arbejdernes landsbank', 'vestjysk bank'], d: ['sydbank.dk', 'sydbank.de', 'al-bank.dk', 'vestjyskbank.dk'] },
    { n: 'Lunar', type: 'bank', k: ['lunarbank'], s: ['lunar bank'], d: ['lunar.app'], t: ['70605454'], ring: '70 60 54 54', kilde: 'internationalstaff.au.dk (Banks in Denmark)' },
    { n: 'Nets / Dankort', type: 'bank', k: ['dankort', 'nets-dk'], s: ['nets', 'dankort'], svag: true, d: ['nets.eu', 'dankort.dk'], t: ['44892929', '44892750'], ring: '44 89 29 29', kilde: 'taenk.dk (identitetstyveri)' },
    { n: 'MobilePay', type: 'betaling', k: ['mobilepay'], s: ['mobilepay', 'mobile pay'], svag: true, d: ['mobilepay.dk', 'mobilepay.com', 'mobilepay.fi', 'vippsmobilepay.com'] },
    { n: 'MitID', type: 'stat', k: ['mitid', 'mit-id', 'nemid', 'nem-id'], s: ['mitid', 'mit id', 'nemid'], svag: true, d: ['mitid.dk', 'nemid.nu', 'nemlog-in.dk', 'mitid-erhverv.dk', 'digst.dk'], t: ['33980010'], ring: '33 98 00 10', kilde: 'mitid.dk/en-gb/help/mitid-support' },
    { n: 'Skattestyrelsen', type: 'stat', hel: true, k: ['skat', 'skattestyrelsen', 'skatterefusion'], s: ['skattestyrelsen', 'skat.dk', 'gældsstyrelsen', 'SKAT'], d: ['skat.dk', 'sktst.dk', 'gaeldst.dk', 'motorst.dk', 'vurderingsportalen.dk', 'vurdst.dk', 'skm.dk'], t: ['72222828', '72221818', '72222811', '72222810', '72221616'], ring: '72 22 28 28', kilde: 'skat.dk/kontakt/borger/personlige-skatteforhold' },
    { n: 'Toldstyrelsen', type: 'stat', hel: true, k: ['told', 'toldstyrelsen'], s: ['toldstyrelsen', 'tolden'], d: ['toldst.dk'] },
    { n: 'Borger.dk', type: 'stat', hel: true, k: ['borger', 'borgerdk', 'digitalpost', 'digital-post'], s: ['borger.dk', 'digital post', 'udbetaling danmark'], d: ['borger.dk', 'digitalpost.dk', 'virk.dk', 'atp.dk', 'nyidanmark.dk', 'cpr.dk'], t: ['70101881'], ring: '70 10 18 81', kilde: 'erhvervsstyrelsen.dk/70101881' },
    { n: 'e-Boks', type: 'stat', k: ['e-boks', 'eboks'], s: ['e-boks', 'eboks'], d: ['e-boks.dk', 'e-boks.com'] },
    { n: 'Politiet', type: 'politi', hel: true, k: ['politi', 'politiet'], s: ['politiet', 'rigspolitiet', 'politi.dk'], d: ['politi.dk'], t: ['114', '112'], ring: '114' },
    { n: 'Sundhedsvæsenet', type: 'stat', hel: true, k: ['sundhed', 'sundhedsstyrelsen', 'sygesikring', 'sundhedskort'], s: ['sundhedsstyrelsen', 'sundhed.dk', 'sygesikring', 'sundhedskort'], d: ['sundhed.dk', 'sst.dk', 'ssi.dk', 'sundhedsstyrelsen.dk', 'laegemiddelstyrelsen.dk', 'sundhedsdatastyrelsen.dk'] },
    { n: 'PostNord', type: 'pakke', k: ['postnord', 'post-nord', 'postdanmark'], s: ['postnord', 'post nord', 'postdanmark', 'post danmark'], d: ['postnord.dk', 'postnord.com', 'postnord.se', 'postnord.no', 'postnord.fi', 'postdanmark.dk'] },
    { n: 'GLS', type: 'pakke', k: ['gls'], s: ['GLS'], d: ['gls-group.com', 'gls-group.eu'] },
    { n: 'DAO', type: 'pakke', k: ['dao365'], s: ['DAO', 'dao365'], d: ['dao.as'] },
    { n: 'DHL', type: 'pakke', k: ['dhl'], s: ['DHL'], d: ['dhl.com', 'dhl.dk', 'dhl.de', 'dhl.express'] },
    { n: 'Bring', type: 'pakke', k: [], s: ['fra bring'], d: ['bring.dk', 'bring.com', 'bring.no', 'posten.no'] },
    { n: 'UPS', type: 'pakke', k: [], s: ['UPS'], d: ['ups.com'] },
    { n: 'FedEx', type: 'pakke', k: ['fedex'], s: ['fedex'], d: ['fedex.com'] },
    { n: 'YouSee', type: 'tele', k: ['yousee'], s: ['yousee'], d: ['yousee.dk', 'yousee.tv'] },
    { n: 'TDC', type: 'tele', k: ['tdcnet'], s: ['TDC'], d: ['tdc.dk', 'tdcnet.dk', 'tdcgroup.com', 'nuuday.dk', 'nuuday.com'] },
    { n: 'Telenor', type: 'tele', k: ['telenor'], s: ['telenor'], d: ['telenor.dk', 'telenor.com', 'telenor.no', 'telenor.se'] },
    { n: 'Norlys', type: 'tele', k: ['norlys'], s: ['norlys'], d: ['norlys.dk', 'stofa.dk', 'telia.dk'] },
    { n: 'Bilka', type: 'butik', k: ['bilka'], s: ['bilka'], d: ['bilka.dk', 'sallinggroup.com'] },
    { n: 'Føtex', type: 'butik', k: ['foetex', 'fotex', 'føtex'], s: ['føtex', 'foetex'], d: ['foetex.dk', 'føtex.dk'] },
    { n: 'Netto', type: 'butik', k: [], s: ['fra netto'], d: ['netto.dk'] },
    { n: 'Coop', type: 'butik', k: [], s: ['coop'], d: ['coop.dk', 'kvickly.dk', 'superbrugsen.dk', 'coopbank.dk'] },
    { n: 'Rema 1000', type: 'butik', k: ['rema1000'], s: ['rema 1000', 'rema1000'], d: ['rema1000.dk'] },
    { n: 'Elgiganten', type: 'butik', k: ['elgiganten'], s: ['elgiganten'], d: ['elgiganten.dk', 'elgiganten.se'] },
    { n: 'Matas', type: 'butik', k: ['matas'], s: ['matas'], d: ['matas.dk'] },
    { n: 'DBA', type: 'butik', k: ['dba-dk', 'dba-pay'], s: ['DBA', 'den blå avis'], d: ['dba.dk'] },
    { n: 'Zalando', type: 'butik', k: ['zalando'], s: ['zalando'], d: ['zalando.dk', 'zalando.com', 'zalando.de', 'zalando.se', 'zalando.no', 'zalando.fr', 'zalando.it', 'zalando.pl', 'zalando.nl', 'zalando.at', 'zalando.be', 'zalando.ch', 'zalando.es', 'zalando.co.uk', 'zalando.fi', 'zalando-lounge.dk', 'zalando-lounge.com'] },
    { n: 'DSB', type: 'rejse', k: [], s: ['DSB'], d: ['dsb.dk'] },
    { n: 'Rejsekort', type: 'rejse', k: ['rejsekort'], s: ['rejsekort'], d: ['rejsekort.dk', 'rejseplanen.dk'] },
    { n: 'Brobizz', type: 'rejse', k: ['brobizz', 'storebaelt', 'storebælt'], s: ['brobizz', 'storebælt'], d: ['brobizz.com', 'brobizz.dk', 'storebaelt.dk', 'oresundsbron.com'] },
    { n: 'Netflix', type: 'abonnement', k: ['netflix'], s: ['netflix'], d: ['netflix.com', 'netflix.net', 'nflxext.com'] },
    { n: 'Spotify', type: 'abonnement', k: ['spotify'], s: ['spotify'], d: ['spotify.com', 'spotify.link', 'scdn.co', 'spotify.net', 'spotifycdn.com'] },
    { n: 'Apple', type: 'konto', k: ['icloud', 'appleid', 'apple-id'], s: ['apple id', 'icloud', 'apple support'], d: ['apple.com', 'icloud.com', 'icloud-content.com', 'appleid.com', 'cdn-apple.com', 'me.com', 'mac.com'] },
    { n: 'Microsoft', type: 'konto', k: ['microsoft', 'office365', 'outlook365', 'onedrive', 'sharepoint', 'microsoftonline'], s: ['microsoft', 'office 365'], d: ['microsoft.com', 'live.com', 'office.com', 'outlook.com', 'microsoftonline.com', 'office365.com', 'sharepoint.com', 'windows.com', 'windows.net', 'azure.com', 'onedrive.com', 'office.net', 'microsoft365.com', 'cloud.microsoft', 'msn.com', 'hotmail.com', 'onedrive.live.com', 'microsoftstream.com', 'microsoftstore.com', 'windowsupdate.com', 'microsoftcasualgames.com', 'microsofttranslator.com', 'microsoftonline-p.com', 'microsoftonline-p.net'] },
    { n: 'Google', type: 'konto', k: ['google', 'gmail'], s: ['google', 'gmail'], svag: true, d: ['google.com', 'google.dk', 'gmail.com', 'youtube.com', 'goo.gl', 'google', 'googleapis.com', 'googleusercontent.com', 'googlesyndication.com', 'googletagmanager.com', 'google-analytics.com', 'googleadservices.com', 'googlevideo.com', 'googleblog.com', 'googlecode.com', 'googlesource.com', 'googlegroups.com', 'googlemail.com', 'googlezip.net'], alleTld: 'google' },
    { n: 'Facebook', type: 'konto', k: ['facebook', 'instagram', 'whatsapp', 'fb-login'], s: ['facebook', 'instagram'], svag: true, d: ['facebook.com', 'fb.com', 'fb.me', 'messenger.com', 'instagram.com', 'meta.com', 'whatsapp.com', 'whatsapp.net', 'wa.me', 'fbcdn.net', 'facebookmail.com', 'cdninstagram.com', 'facebook.net', 'fb.watch', 'threads.net', 'threads.com', 'facebookcorewwwi.onion', 'metamail.com'] },
    { n: 'PayPal', type: 'betaling', k: ['paypal'], s: ['paypal'], d: ['paypal.com', 'paypal.me', 'paypalobjects.com', 'paypal-community.com'] },
    { n: 'Amazon', type: 'butik', k: ['amazon'], s: ['amazon'], d: ['amazon.com', 'amazon.de', 'amazon.co.uk', 'amazon.se', 'amazon.fr', 'amazon.it', 'amazon.es', 'amazonaws.com', 'amazonses.com', 'amazonvideo.com', 'amazontrust.com', 'amazon.dev', 'amazon.jobs', 'amazon-adsystem.com', 'primevideo.com', 'media-amazon.com', 'ssl-images-amazon.com', 'images-amazon.com', 'amazonbrowserapp.com', 'amazoncrl.com'], alleTld: 'amazon' },
    { n: 'Steam', type: 'konto', k: ['steamcommunity', 'steampowered'], s: ['steam'], svag: true, d: ['steampowered.com', 'steamcommunity.com', 'steamstatic.com', 'steamcontent.com', 'steamgames.com', 'steamusercontent.com', 'steamserver.net'] }
    , ...[
      ['Booking.com', ['booking'], ['booking.com', 'bstatic.com', 'booking.dk']], ['Airbnb', ['airbnb'], ['airbnb.com', 'airbnb.dk', 'muscache.com']], ['Coinbase', ['coinbase'], ['coinbase.com']], ['Binance', ['binance'], ['binance.com']],
      ['Kraken', ['kraken'], ['kraken.com']], ['MetaMask', ['metamask'], ['metamask.io']], ['Ledger', ['ledger'], ['ledger.com']], ['Trezor', ['trezor'], ['trezor.io']], ['Trust Wallet', ['trustwallet'], ['trustwallet.com']],
      ['Roblox', ['roblox'], ['roblox.com', 'rbxcdn.com', 'robloxlabs.com']], ['Adobe', ['adobe'], ['adobe.com', 'adobe.io', 'adobelogin.com', 'adobesign.com']], ['DocuSign', ['docusign'], ['docusign.com', 'docusign.net']], ['Dropbox', ['dropbox'], ['dropbox.com', 'dropboxusercontent.com']],
      ['LinkedIn', ['linkedin'], ['linkedin.com', 'licdn.com', 'lnkd.in']], ['Telegram', ['telegram'], ['telegram.org', 't.me', 'telegram.me']], ['eBay', ['ebay'], ['ebay.com', 'ebay.de', 'ebay.co.uk', 'ebayimg.com', 'ebaystatic.com', 'ebay.fr', 'ebay.it', 'ebay.es']], ['Disney+', ['disneyplus'], ['disneyplus.com', 'disney.com']],
      ['Revolut', ['revolut'], ['revolut.com', 'revolut.me']], ['Klarna', ['klarna'], ['klarna.com', 'klarna.net']], ['Trustpilot', ['trustpilot'], ['trustpilot.com']], ['USPS', ['usps'], ['usps.com']], ['DPD', ['dpd'], ['dpd.com', 'dpd.dk', 'dpd.de', 'dpd.co.uk', 'dpdgroup.com']], ['Yahoo', ['yahoo'], ['yahoo.com', 'yahoo.net', 'yimg.com', 'yahoo.co.jp', 'yahoodns.net', 'yahooinc.com', 'yahooapis.com']]
    ].map(([n, k, d]) => ({ n, type: 'udland', k, s: [n.toLowerCase()], svag: true, d, alleTld: ['yahoo', 'ebay', 'airbnb', 'trustpilot', 'klarna'].includes(k[0]) ? k[0] : undefined }))
  ],
  // Andre sider, som mange danskere bruger. De kan aldrig blive stemt "farlige" af brugerne alene.
  beskyttede: ('dr.dk tv2.dk bt.dk ekstrabladet.dk politiken.dk jyllands-posten.dk berlingske.dk information.dk borsen.dk dmi.dk krak.dk degulesider.dk ' +
    'wikipedia.org github.com jobindex.dk jobnet.dk aula.dk lectio.dk ku.dk au.dk sdu.dk dtu.dk aau.dk kk.dk aarhus.dk hjoerring.dk frederikshavn.dk ' +
    'sikkerdigital.dk taenk.dk tjekpånettet.dk punktum.dk aeldresagen.dk forbrug.dk just-eat.dk wolt.com pricerunner.dk trustpilot.com boligsiden.dk boligportal.dk ' +
    'jysk.dk ikea.com power.dk proshop.dk komplett.dk bauhaus.dk silvan.dk jemogfix.dk harald-nyborg.dk thansen.dk imerco.dk magasin.dk hm.com boozt.com ' +
    'lidl.dk aldi.dk meny.dk apopro.dk apoteket.dk webapoteket.dk apotekeren.dk danskespil.dk viaplay.dk viaplay.com disneyplus.com hbomax.com max.com linkedin.com x.com reddit.com ' +
    'smyrilline.com smyrilline.dk smyrilline.fo dinero.dk e-conomic.dk tryg.dk topdanmark.dk alka.dk if.dk gjensidige.dk codan.dk falck.dk klarna.com revolut.com oister.dk 3.dk cbb.dk ' +
    'openai.com chatgpt.com claude.ai anthropic.com cloudflare.com yahoo.com bing.com duckduckgo.com dropbox.com zoom.us adobe.com booking.com airbnb.com airbnb.dk sas.dk flysas.com norwegian.com momondo.dk').split(' '),
  // Steder hvor mange lovlige små sider også ligger. De giver kun et lille udslag.
  mildt: 'github.io wordpress.com blogspot.com myshopify.com notion.site gitbook.io ghost.io wixsite.com'.split(' '),
  // Programmer til fjernstyring. De er lovlige, men de er svindlernes yndlingsværktøj.
  fjern: ('anydesk.com teamviewer.com rustdesk.com ultraviewer.net ammyy.com supremocontrol.com logmein.com logmeinrescue.com gotoassist.com getscreen.me aweray.com ' +
    'splashtop.com zohoassist.com iperiusremote.com hoptodesk.com dwservice.net remotepc.com alpemix.com screenconnect.com connectwise.com remotedesktop.google.com airdroid.com').split(' '),
  fjernNavne: ['anydesk', 'teamviewer', 'team viewer', 'any desk', 'rustdesk', 'ultraviewer', 'quicksupport', 'quick support', 'supremo', 'logmein', 'aweray', 'awesun', 'airdroid', 'screenconnect', 'hoptodesk', 'zoho assist', 'getscreen'],
  forkortere: 'bit.ly tinyurl.com t.co is.gd cutt.ly rebrand.ly ow.ly buff.ly rb.gy shorturl.at tiny.cc s.id t.ly v.gd qrco.de lnkd.in goo.su clck.ru u.to bl.ink short.gy tr.ee shorter.me kutt.it urlz.fr n9.cl dub.sh lnk.ink t2m.io'.split(' '),
  gratis: ('github.io workers.dev pages.dev web.app firebaseapp.com netlify.app vercel.app weebly.com wixsite.com wixstudio.com blogspot.com webflow.io glitch.me repl.co replit.app onrender.com herokuapp.com ' +
    '000webhostapp.com square.site godaddysites.com myshopify.com framer.app framer.website webador.com ngrok.io ngrok-free.app trycloudflare.com surge.sh azurewebsites.net r2.dev typedream.app carrd.co jimdosite.com ' +
    'mystrikingly.com duckdns.org ddns.net hopto.org zapto.org serveo.net loca.lt ghost.io wordpress.com notion.site gitbook.io lovable.app base44.app softr.app canva.site my.canva.site ipfs.io dweb.link edgeone.app edgeone.dev s3.amazonaws.com ionoscloud.com lovableproject.com bolt.host sviluppo.host plesk.page cprapid.com teemill.com').split(' '),
  farligeTld: 'top xyz click icu cfd sbs cyou vip live buzz rest lol bond zip mov monster quest beauty hair skin makeup autos boats homes mom pics fit gdn tk ml ga cf gq pw win loan men date racing review party trade stream download cam support help rip sbs ink wang ltd su qpon cc'.split(' '),
  toLeds: 'co.uk org.uk ac.uk gov.uk com.au net.au org.au co.nz co.jp com.br com.mx com.tr com.cn com.hk com.sg com.my com.ar com.co com.pe com.ua co.in co.za co.kr co.il com.pl com.ru com.vn com.ph co.id com.tw com.ng com.pk com.bd com.eg com.sa in.net uk.com us.com eu.com gb.net de.com sa.com za.com ru.com cn.com co.com jp.net se.net co.dk'.split(' '),
  gratisMail: 'gmail.com googlemail.com hotmail.com hotmail.dk outlook.com outlook.dk live.dk live.com yahoo.com yahoo.dk icloud.com me.com mail.com gmx.com gmx.net gmx.de proton.me protonmail.com aol.com yandex.com mail.ru jubii.dk mail.dk zoho.com tutanota.com msn.com'.split(' ')
};

/* Det rigtige sted. Bruges til knappen "Gå til den rigtige ...". Står her fast og hentes ALDRIG fra en besked.
   url = forsiden, login = hvor man logger ind, kontakt = hvor telefonnummeret står, app = nemmeste sikre vej */
globalThis.FupKendte.steder = {
  'Nordea': { url: 'https://www.nordea.dk/', app: 'Nordeas mobilbank' },
  'Danske Bank': { url: 'https://danskebank.dk/', kontakt: 'https://danskebank.dk/en/personal/help/call-us', app: 'Danske Mobilbank' },
  'Jyske Bank': { url: 'https://www.jyskebank.dk/', kontakt: 'https://www.jyskebank.dk/hjaelp' },
  'Nykredit': { url: 'https://www.nykredit.dk/' },
  'Spar Nord': { url: 'https://www.sparnord.dk/' },
  'AL Sydbank': { url: 'https://www.sydbank.dk/' },
  'Lunar': { url: 'https://lunar.app/' },
  'Nets / Dankort': { url: 'https://www.dankort.dk/' },
  'MobilePay': { url: 'https://www.mobilepay.dk/', app: 'MobilePay-appen' },
  'MitID': { url: 'https://www.mitid.dk/', app: 'MitID-appen' },
  'Skattestyrelsen': { url: 'https://skat.dk/', login: 'https://skat.dk/', kontakt: 'https://skat.dk/kontakt' },
  'Toldstyrelsen': { url: 'https://toldst.dk/', kontakt: 'https://toldst.dk/om-styrelsen/kontakt' },
  'Borger.dk': { url: 'https://www.borger.dk/' },
  'e-Boks': { url: 'https://www.e-boks.com/', app: 'e-Boks-appen' },
  'Politiet': { url: 'https://politi.dk/' },
  'Sundhedsvæsenet': { url: 'https://www.sundhed.dk/' },
  'PostNord': { url: 'https://www.postnord.dk/', kontakt: 'https://kundeservice.postnord.dk/s/?language=da', app: 'PostNord-appen' },
  'GLS': { url: 'https://gls-group.com/DK/da/privat/modtag/find-pakkeshop/' },
  'DAO': { url: 'https://www.dao.as/' },
  'DHL': { url: 'https://www.dhl.com/dk-da/home.html' },
  'Bring': { url: 'https://www.bring.dk/' },
  'UPS': { url: 'https://www.ups.com/dk/da/home' },
  'Netflix': { url: 'https://www.netflix.com/', login: 'https://www.netflix.com/login', app: 'Netflix-appen' },
  'Spotify': { url: 'https://www.spotify.com/dk-da/', login: 'https://accounts.spotify.com/login' },
  'Apple': { url: 'https://www.apple.com/dk/', login: 'https://account.apple.com/' },
  'Microsoft': { url: 'https://www.microsoft.com/da-dk/', login: 'https://account.microsoft.com/' },
  'Google': { url: 'https://www.google.dk/', login: 'https://myaccount.google.com/' },
  'Facebook': { url: 'https://www.facebook.com/' },
  'PayPal': { url: 'https://www.paypal.com/dk/home', login: 'https://www.paypal.com/signin' },
  'Amazon': { url: 'https://www.amazon.de/' },
  'Zalando': { url: 'https://www.zalando.dk/' },
  'Booking.com': { url: 'https://www.booking.com/' }
};
