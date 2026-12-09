// Comparable products found online on 2026-12-09 (web search snapshot of
// Dutch / Belgian shops). Prices are incl. VAT unless vatIncluded is false,
// excl. shipping. They go out of date: use "Refresh prices" in the app
// (needs the backend running) or check the links by hand.
//
// `excluded: true` keeps a listing visible but leaves it out of the stats
// (different size class, not personalised, suspicious price, ...).

const SNAPSHOT = '2026-12-09';

const c = (id, seller, title, price, url, extra = {}) => ({
  id,
  seller,
  title,
  price,
  url,
  qty: 1,
  shipping: 0,
  vatIncluded: true,
  excluded: false,
  notes: '',
  checkedAt: SNAPSHOT,
  ...extra,
});

export const MARKET_SEED = {
  tumbler: [
    c('t1', 'JF Design', 'Gepersonaliseerde tumbler 600 ml (dubbelwandig)', 17.95, 'https://www.jfdesign.nl/products/tumbler-gepersonaliseerd'),
    c('t2', 'Budgetboxer', 'Gepersonaliseerde metalen tumbler 600 ml', 17.5, 'https://www.budgetboxer-textielbedrukking.nl/gepersonaliseerde-tumbler', {
      notes: 'Personalisation may be print rather than engraving',
    }),
    c('t3', 'Just Becky', 'RVS tumbler met rietje en naam 600 ml', 17.99, 'https://justbecky.net/product/gepersonaliseerde-tumbler-met-rietje/'),
    c('t4', 'Just Becky', 'RVS tumbler met tuit en naam 600 ml', 17.99, 'https://justbecky.net/product/gepersonaliseerde-rvs-tumbler-met-tuit/'),
    c('t5', 'Personal Surprise', 'Thermosfles 500 ml graveren', 21.95, 'https://personalsurprise.nl/product/thermosfles-500ml-graveren'),
    c('t6', 'Dhr. Graveer', 'RVS thermosfles 500 ml, luxe gravering (Antonio Miró)', 24.95, 'https://www.dhrgraveer.nl/persoonlijke-cadeaus-online-kopen-dhr-graveer-shop/gepersonaliseerde-rvs-thermosfles-500ml-luxe-gravering-met-naam-tekst-of-logo-antonio-miro/', {
      notes: 'Includes gift box; volume discounts available',
    }),
    c('t7', 'LockLock', 'Thermosfles met gravering', 25.95, 'https://locklock.nl/shop/drinkflessen/thermosflessen-met-gravering/'),
    c('t8', 'Flaske (ANWB webwinkel)', 'Flaske 600 ml RVS drinkfles, naam graveren', 32.0, 'https://www.anwb.nl/webwinkel/p/156761/flaske-600ml-rvs-drinkfles', {
      notes: 'Branded bottle',
    }),
    c('t9', 'Giftable', 'Thermosfles graveren met ontwerp', 39.95, 'https://giftable.shop/gepersonaliseerd-cadeau/glazen/flessen/thermosfles-graveren-met-ontwerp/'),
    c('t10', 'PureLabels', 'Luxe RVS thermosfles te graveren (B2B, vanaf 8 st.)', 13.4, 'https://shop.purelabels.nl/kies-je-interesse/drinkwaren/mokken-en-bekers/thermosbekers/thermosbekers/luxe-thermosfles-rvs-te-graveren-in-gerecycled-verpakking', {
      vatIncluded: false,
      notes: 'B2B bulk price excl. VAT, minimum 8 pcs',
    }),
  ],
  board: [
    c('b1', 'Houtensnijplankenmetlogo', 'Snijplank graveren, Traditional Medium 31,5×16 cm', 25.95, 'https://www.houtensnijplankenmetlogo.nl/collections/snijplanken-met-eigen-tekst-of-logo-gravering'),
    c('b2', 'Houtensnijplankenmetlogo', 'Snijplank graveren, Javea 41,5×24 cm', 36.95, 'https://www.houtensnijplankenmetlogo.nl/collections/snijplanken-met-eigen-tekst-of-logo-gravering'),
    c('b3', 'MyCustomized', 'Gepersonaliseerde houten snijplank', 23.95, 'https://www.mycustomized.nl/products/snijplank-graveren'),
    c('b4', 'Fotofabriek', 'Beuken snijplank graveren 33×16 cm', 27.99, 'https://www.fotofabriek.nl/producten/cadeaus/planken/snijplank/'),
    c('b5', 'Fotofabriek', 'Beuken snijplank graveren 41×22 cm', 32.99, 'https://www.fotofabriek.nl/producten/cadeaus/planken/snijplank/'),
    c('b6', 'Woodcarve', 'Grote houten snijplank met naam', 7.95, 'https://www.woodcarve.be/product/grote-houten-snijplank-graveren-met-naam', {
      excluded: true,
      notes: 'Suspiciously low (sale or partial price?): verify before including',
    }),
    c('b7', 'Dhr. Graveer', 'XXL borrelplank 95 cm met gravure', 94.46, 'https://www.dhrgraveer.nl/serveer-snijplanken-en-tekstborden-graveren/', {
      excluded: true,
      notes: 'Different size class',
    }),
  ],
  'slate-coasters': [
    c('s1', 'Udesignit', 'Set van 4 leisteen onderzetters graveren 10×10', 14.95, 'https://www.udesignit.nl/onderzetters-leisteen-graveren/', { qty: 4 }),
    c('s2', 'JF Design', 'Leisteen onderzetters set van 4 (vast logo)', 14.95, 'https://www.jfdesign.nl/products/orcatex-leisteen-onderzetters', {
      qty: 4,
      notes: 'Fixed logo, not personalised',
    }),
    c('s3', 'Lovely Stones', 'Set van 4 getrommelde leisteen onderzetters met naam', 16.95, 'https://www.lovelystones.nl/onderzetters-met-naam.html', { qty: 4 }),
    c('s4', 'KLprint', 'Leistenen onderzetters set van 4, eigen tekst/afbeelding', 17.95, 'https://www.klprint.nl/product/10353386/leistenen-onderzetters-set-van-4', { qty: 4 }),
    c('s5', 'EliteGifts (BE)', 'Leistenen onderzetters 4 stuks gegraveerd', 18.95, 'https://www.elitegifts.be/leistenen-onderzetters-4-stuks-gegraveerd.html', { qty: 4 }),
    c('s6', 'Onlinegraveren', 'Set van vier gepersonaliseerde leistenen onderzetters', 19.95, 'https://onlinegraveren.nl/product/set-van-vier-gepersonaliseerde-leistenen-onderzetters/', {
      qty: 4,
      notes: 'Was out of stock at time of check',
    }),
    c('s7', 'Amikado', 'Set van 4 onderzetters graveren, leisteen', 23.9, 'https://www.amikado.nl/set-van-4-onderzetters-voor-glazen-graveren-leisteen-1279.html', { qty: 4 }),
    c('s8', 'Graveer het Snel', 'Stoere leistenen gepersonaliseerde onderzetters set van 4', 28.0, 'https://graveerhetsnel.nl/shop/stoere-leistenen-gepersonaliseerde-onderzetters-set-van-4/', { qty: 4 }),
  ],
  'wood-coasters': [
    c('w1', 'Stempelfun', 'Set van 4 onderzetters graveren', 7.5, 'https://www.stempelfun.nl/nl/product/-set-van-4-onderzetters-graveren/', {
      qty: 4,
      notes: 'Was out of stock at time of check',
    }),
    c('w2', 'EliteGifts (BE)', 'Houten onderzetters 4 stuks gegraveerd, met etui', 12.95, 'https://www.elitegifts.be/houten-onderzetters-4-stuks.html', { qty: 4 }),
    c('w3', 'Creheart (BE)', 'Gegraveerde onderzetters, 4× zelfde ontwerp', 12.0, 'https://www.creheart.be/gegraveerde-onderzetters/', { qty: 4 }),
    c('w4', 'Creheart (BE)', 'Gegraveerde onderzetters, 4 verschillende ontwerpen', 16.0, 'https://www.creheart.be/gegraveerde-onderzetters/', { qty: 4 }),
    c('w5', 'Graveeropmaat', 'Houten onderzetters graveren (licht hout)', 14.99, 'https://www.graveeropmaat.nl/product/onderzetters-hout-licht-hout/', { qty: 4 }),
    c('w6', 'Naamkado', 'Set van 4 bamboe onderzetters met tekst of naam', 19.95, 'https://naamkado.nl/onderzetters-met-tekst-of-naam', { qty: 4 }),
    c('w7', 'Kadoformule', 'Houten onderzetters set van 4, zelf ontwerpen (rond 10 cm)', 25.0, 'https://kadoformule.nl/product/set-van-4-onderzetters-zelf-ontwerpen/', { qty: 4 }),
    c('w8', 'WoodWideCities', 'Skyline onderzetters set van 4 met houder', 19.95, 'https://woodwidecities.com/en/products/skyline-onderzetters-houten', {
      qty: 4,
      excluded: true,
      notes: 'Not personalised (fixed design)',
    }),
  ],
  keychain: [
    c('k1', 'JouwSleutelhanger.nl (bol)', 'Sleutelhanger met naam, RVS', 5.95, 'https://www.bol.com/nl/nl/p/sleutelhanger-met-naam-tijn-rvs/9300000002894613/'),
    c('k2', 'MC Living (bol)', 'Sleutelhanger met naam, RVS 43×12 mm', 6.49, 'https://www.bol.com/nl/nl/p/sleutelhanger-met-naam-roel-rvs/9300000121909285/'),
    c('k3', 'bol.com partner', 'Sleutelhanger graveren (logo, naam of tekst)', 5.95, 'https://www.bol.com/nl/nl/p/sleutelhanger-graveren/9200000055584726/'),
    c('k4', 'bol.com partner', 'Sleutelhanger fluitje met naam (aluminium)', 11.95, 'https://www.bol.com/nl/nl/p/sleutelhanger-fluit-met-naam-george-roze-veiligheid/9300000189069196/', {
      notes: 'Whistle keychain, list price',
    }),
  ],
};
