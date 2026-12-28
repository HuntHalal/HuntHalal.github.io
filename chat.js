/*
 * Hunt Halal website: chat helper ("Ask Hunt Halal").
 * One file, no keys and no paid services. Add it to any page with:
 *   <script src="/chat.js" defer></script>
 *
 * It answers from the same live place list the app uses (Supabase, public read-only key, like the homepage),
 * and from what we know about the app. It never makes up halal claims: every place it shows says how we
 * know it is halal (the same labels as the town pages), and reminds people to check with the business.
 */
(function () {
  'use strict';
  if (window.__hhChat) return;
  window.__hhChat = true;

  // ---------- settings ----------
  var APP_STORE = 'https://apps.apple.com/gb/app/hunt-halal/id6842270275';
  var PLAY = 'https://play.google.com/store/apps/details?id=com.hunthalal.app&referrer=utm_source%3Dhunthalal.com%26utm_medium%3Dwebsite%26utm_campaign%3Dchat';
  var EMAIL = 'contact@hunthalal.com';
  var API = 'https://fwqowkefvxrsqvrsxewt.supabase.co/rest/v1/places?select=id,name,category,cuisines,town,area,postcode_district,latitude,longitude,halal_scope,halal_basis,evidence,certifier,serves_alcohol,street_address&order=id';
  var KEY = 'sb_publishable_wgtCWCi-61nVFGvC1xKs_Q_fmbfm0BQ';
  var MAX_SHOWN = 5;
  // The AI helper (Supabase "chat" function, free AI only). If it's missing or busy, the chat works without it.
  var AI_URL = 'https://fwqowkefvxrsqvrsxewt.supabase.co/functions/v1/chat';

  // Town pages on this website (slug → name)
  var TOWN_PAGES = {
    "aberdeen": "Aberdeen",
    "accrington-hyndburn": "Accrington & Hyndburn",
    "ashford": "Ashford",
    "ashton-under-lyne-tameside": "Ashton-under-Lyne & Tameside",
    "aylesbury": "Aylesbury",
    "basildon": "Basildon",
    "basingstoke-and-deane": "Basingstoke & Deane",
    "bedford": "Bedford",
    "belfast": "Belfast",
    "birmingham": "Birmingham",
    "blackburn": "Blackburn",
    "blackpool": "Blackpool",
    "bolton": "Bolton",
    "bournemouth-poole": "Bournemouth & Poole",
    "bradford": "Bradford",
    "brentwood": "Brentwood",
    "brighton-hove": "Brighton & Hove",
    "bristol": "Bristol",
    "buckinghamshire": "Buckinghamshire",
    "burnley": "Burnley",
    "bury": "Bury",
    "cambridge": "Cambridge",
    "canterbury": "Canterbury",
    "cardiff": "Cardiff",
    "central-bedfordshire": "Central Bedfordshire",
    "charnwood": "Charnwood",
    "chelmsford": "Chelmsford",
    "cherwell": "Cherwell",
    "cheshire-east": "Cheshire East",
    "chorley": "Chorley",
    "colchester": "Colchester",
    "cornwall": "Cornwall",
    "county-durham": "County Durham",
    "coventry": "Coventry",
    "crawley": "Crawley",
    "cumberland": "Cumberland",
    "dacorum": "Dacorum",
    "dartford": "Dartford",
    "derby": "Derby",
    "doncaster": "Doncaster",
    "dudley": "Dudley",
    "dundee": "Dundee",
    "east-staffordshire": "East Staffordshire",
    "eastbourne": "Eastbourne",
    "edinburgh": "Edinburgh",
    "exeter": "Exeter",
    "fife": "Fife",
    "gateshead": "Gateshead",
    "glasgow": "Glasgow",
    "gloucester": "Gloucester",
    "gravesham": "Gravesham",
    "halifax-calderdale": "Halifax & Calderdale",
    "harlow": "Harlow",
    "high-wycombe": "High Wycombe",
    "huddersfield-dewsbury-batley": "Huddersfield, Dewsbury & Batley",
    "hull": "Hull",
    "ipswich": "Ipswich",
    "lancaster": "Lancaster",
    "leeds": "Leeds",
    "leicester": "Leicester",
    "lincoln": "Lincoln",
    "liverpool": "Liverpool",
    "london": "London",
    "luton": "Luton",
    "maidstone": "Maidstone",
    "manchester": "Manchester",
    "medway": "Medway",
    "middlesbrough": "Middlesbrough",
    "milton-keynes": "Milton Keynes",
    "nelson-pendle": "Nelson & Pendle",
    "newcastle-under-lyme": "Newcastle-under-Lyme",
    "newcastle-upon-tyne": "Newcastle upon Tyne",
    "newport": "Newport",
    "north-lanarkshire": "North Lanarkshire",
    "north-northamptonshire": "North Northamptonshire",
    "north-tyneside": "North Tyneside",
    "north-yorkshire": "North Yorkshire",
    "northampton": "Northampton",
    "norwich": "Norwich",
    "nottingham": "Nottingham",
    "oldham": "Oldham",
    "oxford": "Oxford",
    "peterborough": "Peterborough",
    "plymouth": "Plymouth",
    "portsmouth": "Portsmouth",
    "preston": "Preston",
    "reading": "Reading",
    "renfrewshire": "Renfrewshire",
    "rochdale": "Rochdale",
    "rossendale": "Rossendale",
    "rotherham": "Rotherham",
    "rugby": "Rugby",
    "rushmoor": "Rushmoor",
    "salford": "Salford",
    "sheffield": "Sheffield",
    "slough": "Slough",
    "solihull": "Solihull",
    "somerset": "Somerset",
    "south-gloucestershire": "South Gloucestershire",
    "south-lanarkshire": "South Lanarkshire",
    "south-oxfordshire": "South Oxfordshire",
    "southampton": "Southampton",
    "southend-on-sea": "Southend-on-Sea",
    "stevenage": "Stevenage",
    "stockport": "Stockport",
    "stockton-on-tees": "Stockton-on-Tees",
    "stoke-on-trent": "Stoke-on-Trent",
    "sunderland": "Sunderland",
    "swale": "Swale",
    "swansea": "Swansea",
    "swindon": "Swindon",
    "telford-and-wrekin": "Telford & Wrekin",
    "thurrock": "Thurrock",
    "trafford": "Trafford",
    "wakefield": "Wakefield",
    "walsall": "Walsall",
    "warrington": "Warrington",
    "watford": "Watford",
    "west-berkshire": "West Berkshire",
    "west-bromwich-smethwick": "West Bromwich & Smethwick",
    "windsor-and-maidenhead": "Windsor & Maidenhead",
    "wirral": "Wirral",
    "woking": "Woking",
    "wokingham": "Wokingham",
    "wolverhampton": "Wolverhampton",
    "worcester": "Worcester",
    "wrexham": "Wrexham",
    "york": "York"
  };

  // What people ask for → words to look for in a place's name, category and cuisines
  var FOODS = [
    { words: ['burger', 'burgers', 'smash'], find: ['burger'], label: 'burgers' },
    { words: ['pizza', 'pizzas'], find: ['pizza'], label: 'pizza' },
    { words: ['chicken', 'wings', 'fried chicken'], find: ['chicken', 'wings'], label: 'chicken' },
    { words: ['peri', 'peri peri', 'piri', 'nandos'], find: ['peri', 'piri'], label: 'peri peri' },
    { words: ['grill', 'bbq', 'barbecue'], find: ['grill', 'bbq', 'barbecue'], label: 'grills' },
    { words: ['steak', 'steakhouse'], find: ['steak'], label: 'steak' },
    { words: ['kebab', 'kebabs', 'doner', 'shawarma', 'shwarma'], find: ['kebab', 'doner', 'shawarma', 'turkish'], label: 'kebabs' },
    { words: ['curry', 'curries', 'biryani', 'karahi', 'balti'], find: ['curry', 'indian', 'pakistani', 'bangladeshi', 'biryani', 'balti', 'karahi'], label: 'curry' },
    { words: ['indian'], find: ['indian'], label: 'Indian food' },
    { words: ['pakistani', 'desi'], find: ['pakistani', 'desi'], label: 'Pakistani food' },
    { words: ['bangladeshi'], find: ['bangladeshi'], label: 'Bangladeshi food' },
    { words: ['turkish'], find: ['turkish'], label: 'Turkish food' },
    { words: ['lebanese', 'arabic', 'middle eastern', 'syrian', 'yemeni'], find: ['lebanese', 'arab', 'middle eastern', 'syrian', 'yemen', 'mandi'], label: 'Middle Eastern food' },
    { words: ['afghan'], find: ['afghan'], label: 'Afghan food' },
    { words: ['persian', 'iranian'], find: ['persian', 'iranian'], label: 'Persian food' },
    { words: ['chinese'], find: ['chinese'], label: 'Chinese food' },
    { words: ['japanese', 'sushi', 'ramen'], find: ['japanese', 'sushi', 'ramen'], label: 'Japanese food' },
    { words: ['thai'], find: ['thai'], label: 'Thai food' },
    { words: ['korean'], find: ['korean'], label: 'Korean food' },
    { words: ['malaysian', 'indonesian'], find: ['malaysian', 'indonesian'], label: 'Malaysian food' },
    { words: ['italian', 'pasta'], find: ['italian', 'pasta', 'pizza'], label: 'Italian food' },
    { words: ['mexican', 'tacos', 'burrito'], find: ['mexican', 'taco', 'burrito'], label: 'Mexican food' },
    { words: ['african', 'somali', 'nigerian'], find: ['african', 'somali', 'nigerian'], label: 'African food' },
    { words: ['fish', 'chips', 'chippy', 'fish and chips'], find: ['fish', 'chip'], label: 'fish and chips' },
    { words: ['breakfast', 'brunch'], find: ['breakfast', 'brunch', 'cafe'], label: 'breakfast' },
    { words: ['dessert', 'desserts', 'cake', 'cakes', 'waffle', 'waffles', 'ice cream', 'gelato', 'sweet', 'sweets'], find: ['dessert', 'cake', 'waffle', 'ice cream', 'gelato', 'sweet'], cat: 'dessert', label: 'desserts' },
    { words: ['cafe', 'café', 'coffee', 'chai', 'karak', 'tea'], find: ['cafe', 'coffee', 'chai', 'tea'], cat: 'cafe', label: 'cafés' },
    { words: ['butcher', 'butchers', 'meat', 'halal meat'], find: ['butcher', 'meat'], cat: 'butcher', label: 'halal butchers' },
    { words: ['takeaway', 'takeaways', 'fast food'], find: [], cat: 'fast_food', label: 'takeaways' },
    { words: ['restaurant', 'restaurants', 'dine in', 'sit down'], find: [], cat: 'restaurant', label: 'restaurants' },
    { words: ['food truck', 'street food', 'van'], find: ['street food'], cat: 'food_truck', label: 'street food' }
  ];
  var CAT_NAMES = { fast_food: 'Takeaway', restaurant: 'Restaurant', food_truck: 'Street food', dessert: 'Desserts', cafe: 'Café', butcher: 'Butcher' };
  var BASIS = { chain: 'Halal chain', name: 'Name says halal', listed: 'Listed as halal', tagged: 'Tagged halal' };
  var CERT = { hmc: 'HMC certified', hfa: 'HFA certified', other: 'Halal certificate' };

  // ---------- small helpers ----------
  function norm(s) {
    return String(s || '').toLowerCase().replace(/&/g, ' and ').replace(/[’']/g, '').replace(/[^a-z0-9à-ÿ ]+/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function has(text, word) {
    return (' ' + text + ' ').indexOf(' ' + word + ' ') !== -1;
  }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function km(a, b, c, d) {
    var r = Math.PI / 180, x = (c - a) * r, y = (d - b) * r;
    var h = Math.sin(x / 2) * Math.sin(x / 2) + Math.cos(a * r) * Math.cos(c * r) * Math.sin(y / 2) * Math.sin(y / 2);
    return 12742 * Math.asin(Math.sqrt(h));
  }
  function pick(list) { return list[Math.floor(Math.random() * list.length)]; }
  function isPhone() { return (window.innerWidth || 1000) < 720; }

  // ---------- the place list (loaded the first time the chat opens) ----------
  var places = null, loading = null;
  function loadPlaces() {
    if (places) return Promise.resolve(places);
    if (loading) return loading;
    var rows = [];
    var page = function (from) {
      return fetch(API, { headers: { apikey: KEY, Range: from + '-' + (from + 999), 'Range-Unit': 'items' } })
        .then(function (r) { if (!r.ok) throw new Error('status ' + r.status); return r.json(); });
    };
    var fromLive = function (from) {
      return Promise.all([page(from), page(from + 1000), page(from + 2000), page(from + 3000)]).then(function (pages) {
        var done = false;
        for (var i = 0; i < pages.length; i++) {
          for (var j = 0; j < pages[i].length; j++) rows.push(tidy(pages[i][j]));
          if (pages[i].length < 1000) { done = true; break; }
        }
        if (done || from > 60000) return rows;
        return fromLive(from + 4000);
      });
    };
    // If the live list can't be reached, use the copy saved with the website (no map points, no extra labels)
    var CAT_LIST = ['fast_food', 'restaurant', 'food_truck', 'dessert', 'cafe', 'butcher'];
    var BASIS_LIST = ['tagged', 'name', 'chain', 'listed'];
    var EVID_LIST = { 4: 'certified', 5: 'owner', 6: 'community' };
    var fromCopy = function () {
      return fetch('/places.json').then(function (r) { return r.json(); }).then(function (d) {
        return d.map(function (p) {
          return tidy({ name: p[0], category: CAT_LIST[p[1]], town: p[2], area: p[3], postcode_district: p[4], cuisines: String(p[5] || '').split(', ').filter(Boolean), halal_basis: BASIS_LIST[p[6]], evidence: EVID_LIST[p[6]], street_address: p[7] || '' });
        });
      });
    };
    loading = fromLive(0).then(function (r) { return r.length ? r : fromCopy(); }, fromCopy).then(function (r) {
      places = r;
      return r;
    });
    loading.catch(function () { loading = null; });
    return loading;
  }
  function tidy(p) {
    var cuisines = Array.isArray(p.cuisines) ? p.cuisines : [];
    return {
      id: p.id != null ? String(p.id) : '',
      name: p.name || '',
      category: p.category || 'restaurant',
      cuisines: cuisines,
      town: p.town || '',
      area: p.area || '',
      pc: String(p.postcode_district || '').toUpperCase(),
      lat: p.latitude != null ? Number(p.latitude) : NaN,
      lon: p.longitude != null ? Number(p.longitude) : NaN,
      scope: p.halal_scope || null,
      basis: p.halal_basis || null,
      evidence: p.evidence === 'owner_confirmed' ? 'owner' : p.evidence || null,
      certifier: p.certifier || null,
      alcohol: p.serves_alcohol === true,
      street: p.street_address || '',
      text: norm([p.name, p.category === 'fast_food' ? 'takeaway' : p.category, cuisines.join(' ')].join(' ')),
      nname: norm(p.name),
      ntown: norm(p.town),
      narea: norm(p.area)
    };
  }

  // How we know a place is halal, in the same words as the town pages
  function labels(p) {
    var out = [];
    if (p.certifier && CERT[p.certifier]) out.push({ t: CERT[p.certifier], k: 'good' });
    else if (p.evidence === 'certified') out.push({ t: 'Certified', k: 'good' });
    else if (p.evidence === 'owner') out.push({ t: 'Owner confirmed', k: 'good' });
    else if (p.evidence === 'community') out.push({ t: 'Community reported', k: 'good' });
    else if (p.basis && BASIS[p.basis]) out.push({ t: BASIS[p.basis], k: '' });
    else out.push({ t: 'Added by our community', k: '' });
    if (p.scope === 'full') out.push({ t: 'Fully halal', k: 'good' });
    if (p.scope === 'options') out.push({ t: 'Only some items halal', k: 'warn' });
    if (p.alcohol) out.push({ t: 'Serves alcohol', k: 'warn' });
    return out;
  }

  // ---------- reading the question ----------
  var townWords = null; // word → page slug
  function townIndex() {
    if (townWords) return townWords;
    townWords = {};
    Object.keys(TOWN_PAGES).forEach(function (slug) {
      TOWN_PAGES[slug].split(/\s*[&,]\s*/).forEach(function (part) {
        part = norm(part);
        if (part.length > 2) townWords[part] = slug;
      });
      townWords[norm(TOWN_PAGES[slug])] = slug;
    });
    return townWords;
  }
  function pageFor(town) {
    var t = norm(town);
    if (!t) return null;
    var idx = townIndex();
    return idx[t] || null;
  }

  // Towns and areas people can name: from the place list, plus the town pages
  function findPlaceWhere(q, list) {
    var pcm = q.toUpperCase().match(/\b([A-Z]{1,2}[0-9][0-9A-Z]?)(?:\s*[0-9][A-Z]{2})?\b/);
    if (pcm && /[0-9]/.test(pcm[1])) {
      var pc = pcm[1];
      if (list.some(function (p) { return p.pc === pc; })) return { kind: 'pc', value: pc, label: pc };
    }
    var nq = ' ' + norm(q) + ' ';
    // Towns first (longest name wins), then neighbourhoods, so "central London" means London
    for (var j = 0; j < 2; j++) {
      var best = null;
      var seen = {};
      for (var i = 0; i < list.length; i++) {
        var c = j === 0 ? list[i].ntown : list[i].narea;
        if (!c || c.length < (j === 0 ? 3 : 4) || seen[c] || (j === 1 && AREA_STOP.indexOf(' ' + c + ' ') !== -1)) continue;
        seen[c] = 1;
        if (nq.indexOf(' ' + c + ' ') !== -1 && (!best || c.length > best.value.length)) best = { kind: j === 0 ? 'town' : 'area', value: c, label: j === 0 ? list[i].town : list[i].area };
      }
      // A town with its own page on this website: use the same group of towns as that page
      if (best && j === 0 && pageFor(best.value)) return { kind: 'page', value: pageFor(best.value), label: best.label };
      if (best) return best;
    }
    var idx = townIndex();
    for (var w in idx) if (nq.indexOf(' ' + w + ' ') !== -1) return { kind: 'page', value: idx[w], label: TOWN_PAGES[idx[w]] };
    return null;
  }

  var RULING = /\b(machine|hand)[ -]?(slaughter|kill|cut)\w*|\bstun(ned|ning)?\b|\bgelatin|\brennet|\bE ?\d{3}\b|\b(seafood|prawns?|shellfish|crab|lobster|mussels?|squid|octopus)\b.*\b(halal|haram)|\b(halal|haram)\b.*\b(seafood|prawns?|shellfish|crab|lobster|mussels?|squid|octopus)\b|\b(permissible|allowed|makruh|mashbooh|doubtful)\b.*\b(islam|muslims?)\b|\b(halal|haram)\b.*\bin islam\b|\bis (it|this|that) (halal|haram)\b/i;
  var AREA_STOP = ' near food halal best good city town centre center central park north south east west the high street new old green hill ';
  function findFood(q) {
    var nq = norm(q);
    var hit = null;
    FOODS.forEach(function (f) {
      f.words.forEach(function (w) {
        if (has(nq, norm(w)) && (!hit || w.length > hit.w.length)) hit = { f: f, w: w };
      });
    });
    return hit ? hit.f : null;
  }
  function matchesFood(p, f) {
    if (!f) return true;
    if (f.cat && p.category === f.cat) return true;
    for (var i = 0; i < f.find.length; i++) if (p.text.indexOf(f.find[i]) !== -1) return true;
    return false;
  }

  // "Is Dixy Chicken halal?" → places whose names match the question
  var STOP = ' is are the a an in at of and or does do halal place restaurant takeaway shop near me any there what about how ' +
    'please can you tell food serve serves served sell sells their there it its this that on for to with from uk ';
  function findByName(q, list, strict) {
    var words = norm(q).split(' ').filter(function (w) { return w.length > 1 && STOP.indexOf(' ' + w + ' ') === -1; });
    if (!words.length) return [];
    var scored = [];
    for (var i = 0; i < list.length; i++) {
      var n = list[i].nname;
      var nwords = n.split(' ');
      var hits = 0;
      for (var j = 0; j < words.length; j++) if (has(n, words[j])) hits++;
      if (hits < words.length) continue; // every word they typed must be in the name
      var score = hits / Math.max(words.length, 1) + hits / Math.max(nwords.length, 1);
      if (n === words.join(' ')) score += 2;
      scored.push({ p: list[i], s: score });
    }
    if (!scored.length) return [];
    scored.sort(function (a, b) { return b.s - a.s; });
    var top = scored[0].s;
    if (top < (strict ? 1.6 : 1.3) || (strict && words.length < 2)) return [];
    return scored.filter(function (x) { return x.s >= top - 0.01; }).map(function (x) { return x.p; });
  }

  // ---------- answers about the app ----------
  var FAQ = [
    { test: /\b(free|cost|price|pay|subscription)\b/, say: 'Hunt Halal is free to download and use. There is no subscription.', apps: true },
    { test: /\b(how (do|does) (you|hunt halal) (know|check)|verif|trust|evidence|badge|how sure|certif|hmc|hfa)/, say: 'Every place shows how we know it is halal: confirmed by the business itself, reported by the Hunt Halal community, a known halal chain, or listed as halal in public map data. Places also show if they are fully halal or only have some halal items. Halal information can change, so always check with the business if you are unsure.' },
    { test: /\b(where.*(data|listings|places) come from|source|sources|openstreetmap|overture)\b/, say: 'Places come from open, public sources (OpenStreetMap, the Food Standards Agency register and Overture Maps) plus places suggested by people using the app. Suggestions are checked before they go live.' },
    { test: /\b(delete|remove) (my )?(account|data)\b/, say: 'In the app: Profile, then the cog, then Account Settings, then Delete account. Without the app, email ' + EMAIL + ' from the email address you signed up with. Full steps are on our delete account page.', link: { t: 'Delete account page', h: '/delete-account' } },
    { test: /\b(account|sign up|signup|register|log ?in|login|guest)\b/, say: 'You can browse as a guest straight away. Make an account when you want to save favourites, write reviews and earn Hunt Score points. You can sign in with Google or Apple.', apps: true },
    { test: /\b(missing|add a (place|spot|restaurant)|suggest|wrong|report|not halal|closed|incorrect|mistake)\b/, say: 'Use "Add a spot" in the app to suggest a missing place, or report a listing that looks wrong. A real person on the Hunt Halal team checks it.', apps: true },
    { test: /\b(usa|america|united states|us version|abroad|outside the uk|other countries|canada|europe)\b/, say: 'Hunt Halal covers the UK for now. The USA is coming soon, in sha Allah.' },
    { test: /\b(download|install|get the app|app store|play store|google play|iphone|android|ios|apple)\b/, say: 'Hunt Halal is free on the App Store and Google Play.', apps: true },
    { test: /\b(privacy|personal data|gdpr|cookies|tracking)\b/, say: 'You can read how we look after your data in our privacy policy.', link: { t: 'Privacy policy', h: '/privacy' } },
    { test: /\b(terms|rules|conditions)\b/, say: 'Our terms of use are here.', link: { t: 'Terms of use', h: '/terms' } },
    { test: /\b(contact|email|support|help ?desk|speak to|talk to (a )?(human|person|someone))\b/, say: 'You can email the Hunt Halal team at ' + EMAIL + '.', link: { t: 'Email us', h: 'mailto:' + EMAIL } },
    { test: /\b(owner|my (restaurant|business|takeaway|shop)|claim|list my|advertis|partner)\b/, say: 'Own a halal business? Find your place in the app and tap "Claim this place". Once we have checked it, you can update your details and show your halal supplier. If your place is missing, add it with "Add a spot".', apps: true },
    { test: /\b(mosque|mosques|masjid|prayer|pray|salah|namaz)\b/, say: 'The app has a mosque finder, so you can find a mosque near you as well as halal food.', apps: true },
    { test: /\b(pork|alcohol|drinks?|bar|beer|wine)\b/, say: 'If a place serves pork or alcohol, the app shows it up front on the place, so you know before you go. Places where only some items are halal are labelled "Only some items halal".' },
    { test: /\b(review|reviews|rating|ratings|hunt score|points)\b/, say: 'People in the app leave real reviews and say whether they found the food halal. You earn Hunt Score points for reviews, photos and new places.', apps: true },
    { test: /\b(who (are|made|owns|runs) (you|hunt halal|this)|about (you|hunt halal)|company)\b/, say: 'Hunt Halal is made by DTA Digital Studio Ltd, a UK company based in Accrington, Lancashire. It helps you find halal food you can trust near you.' },
    { test: /\b(how (does|do) (it|the app|hunt halal) work|what (is|does) (hunt halal|the app|this))\b/, say: 'Hunt Halal shows halal restaurants, takeaways, cafés, dessert spots and butchers across the UK on a map, with how we know each one is halal, real reviews, menus and opening hours. Ask me something like "halal burgers in Manchester".', apps: true }
  ];

  // ---------- the chat window ----------
  var CSS = [
    '.hhc-btn{position:fixed;right:18px;bottom:18px;z-index:60;width:64px;height:64px;border-radius:50%;border:0;padding:0;cursor:pointer;background:#D7263D;box-shadow:0 12px 30px rgba(215,38,61,.4);display:flex;align-items:center;justify-content:center;transition:transform .15s}',
    '.hhc-btn:hover{transform:scale(1.06)}.hhc-btn:focus-visible{outline:3px solid #F7963B;outline-offset:3px}',
    '.hhc-btn img{width:52px;height:52px;object-fit:contain;margin-top:6px}',
    '.hhc-tip{position:fixed;right:90px;bottom:32px;z-index:60;background:#fff;color:#1C1B29;font:600 14px/1.3 Poppins,system-ui,sans-serif;padding:10px 14px;border-radius:14px;box-shadow:0 10px 26px rgba(28,27,41,.18);border:1px solid #ECE7E2;cursor:pointer}',
    '.hhc-panel{position:fixed;right:18px;bottom:96px;z-index:61;width:380px;max-width:calc(100vw - 24px);height:560px;max-height:calc(100vh - 120px);background:#FAF8F6;border-radius:22px;box-shadow:0 24px 60px rgba(28,27,41,.3);display:flex;flex-direction:column;overflow:hidden;font-family:Poppins,system-ui,sans-serif;color:#1C1B29;border:1px solid #ECE7E2}',
    '.hhc-head{background:#D7263D;color:#fff;padding:12px 14px;display:flex;align-items:center;gap:10px}',
    '.hhc-head img{width:40px;height:40px;border-radius:50%;background:#fff;object-fit:contain;padding:2px}',
    '.hhc-head b{display:block;font-size:16px}.hhc-head span{font-size:12px;opacity:.9}',
    '.hhc-x{margin-left:auto;background:rgba(255,255,255,.18);color:#fff;border:0;width:34px;height:34px;border-radius:50%;font-size:20px;line-height:1;cursor:pointer}',
    '.hhc-log{flex:1;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:10px}',
    '.hhc-m{max-width:88%;padding:10px 13px;border-radius:16px;font-size:14px;line-height:1.45;white-space:pre-wrap;word-wrap:break-word}',
    '.hhc-bot{background:#fff;border:1px solid #ECE7E2;align-self:flex-start;border-bottom-left-radius:5px}',
    '.hhc-me{background:#1C1B29;color:#fff;align-self:flex-end;border-bottom-right-radius:5px}',
    '.hhc-card{background:#fff;border:1px solid #ECE7E2;border-radius:14px;padding:10px 12px;align-self:stretch;font-size:13px}',
    '.hhc-card b{font-size:14px;display:block}.hhc-card .hhc-sub{color:#6B6878;margin-top:2px}',
    '.hhc-pills{display:flex;flex-wrap:wrap;gap:5px;margin-top:6px}',
    '.hhc-pill{font-size:11.5px;font-weight:600;padding:3px 8px;border-radius:999px;background:#FCEFE2;color:#7A0A12}',
    '.hhc-pill.good{background:#E4F4EA;color:#17663A}.hhc-pill.warn{background:#FFF1D6;color:#8A4B00}',
    '.hhc-chips{display:flex;flex-wrap:wrap;gap:6px;align-self:flex-start}',
    '.hhc-chip{background:#fff;border:1px solid #D7263D;color:#D7263D;border-radius:999px;padding:6px 11px;font:600 12.5px Poppins,system-ui,sans-serif;cursor:pointer}',
    '.hhc-chip:hover{background:#D7263D;color:#fff}',
    '.hhc-links{display:flex;flex-wrap:wrap;gap:6px;align-self:flex-start}',
    '.hhc-link{display:inline-block;background:#D7263D;color:#fff;text-decoration:none;border-radius:999px;padding:7px 13px;font-size:13px;font-weight:700}',
    '.hhc-link.alt{background:#1C1B29}',
    '.hhc-form{display:flex;gap:8px;padding:10px;border-top:1px solid #ECE7E2;background:#fff}',
    '.hhc-in{flex:1;border:1px solid #ECE7E2;border-radius:999px;padding:11px 14px;font:15px Poppins,system-ui,sans-serif;outline:none;min-width:0}',
    '.hhc-in:focus{border-color:#D7263D}',
    '.hhc-send{background:#D7263D;color:#fff;border:0;border-radius:999px;padding:0 16px;font:700 14px Poppins,system-ui,sans-serif;cursor:pointer}',
    '.hhc-foot{font-size:11px;color:#6B6878;text-align:center;padding:0 10px 8px;background:#fff}',
    '.hhc-ai{font-size:11px;color:#6B6878;margin:-4px 0 0 4px;align-self:flex-start}',
    '.hhc-dots{display:inline-flex;gap:4px}.hhc-dots i{width:6px;height:6px;border-radius:50%;background:#AAA7B6;animation:hhcb 1s infinite}',
    '.hhc-dots i:nth-child(2){animation-delay:.15s}.hhc-dots i:nth-child(3){animation-delay:.3s}',
    '@keyframes hhcb{0%,60%,100%{opacity:.3}30%{opacity:1}}',
    '@media (max-width:719px){.hhc-btn.hhc-up{bottom:96px;bottom:calc(96px + env(safe-area-inset-bottom,0px))}.hhc-btn.hhc-hide{opacity:0;visibility:hidden;pointer-events:none}.hhc-btn{bottom:18px;right:14px;width:58px;height:58px}.hhc-btn img{width:46px;height:46px}.hhc-tip{display:none}',
    '.hhc-panel{right:0;left:0;bottom:0;top:0;width:auto;max-width:none;height:auto;max-height:none;border-radius:0}.hhc-in{font-size:16px}}',
    '@media (prefers-reduced-motion:reduce){.hhc-btn{transition:none}.hhc-dots i{animation:none}}'
  ].join('\n');

  var btn, tip, panel, log, input, opened = false, lastWhere = null, lastFood = null, lastResults = [], shownCount = 0;

  function build() {
    var style = el('style');
    style.textContent = CSS;
    document.head.appendChild(style);

    btn = el('button', 'hhc-btn');
    btn.type = 'button';
    btn.setAttribute('aria-label', 'Ask Hunt Halal: chat about halal food near you');
    var img = el('img');
    img.src = '/assets/mascot.png';
    img.alt = '';
    btn.appendChild(img);
    btn.addEventListener('click', toggle);
    document.body.appendChild(btn);
    // Home page on phones: the button waits until the search box has scrolled away, then sits above the app bar
    if (document.querySelector('.hh-mobilebar')) {
      btn.classList.add('hhc-up');
      var place = function () { btn.classList.toggle('hhc-hide', (window.scrollY || 0) <= 520); };
      window.addEventListener('scroll', place, { passive: true });
      place();
    }

    var seen = false;
    try { seen = sessionStorage.getItem('hhc-tip') === '1'; } catch (e) {}
    if (!seen) {
      tip = el('div', 'hhc-tip', 'Hungry? Ask me where to eat halal 🍗');
      tip.addEventListener('click', toggle);
      setTimeout(function () { if (!opened) document.body.appendChild(tip); }, 2500);
    }
  }

  function buildPanel() {
    panel = el('div', 'hhc-panel');
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Ask Hunt Halal');
    var head = el('div', 'hhc-head');
    var img = el('img');
    img.src = '/assets/mascot.png';
    img.alt = '';
    var t = el('div');
    t.appendChild(el('b', '', 'Ask Hunt Halal'));
    t.appendChild(el('span', '', 'Halal food finder · UK'));
    var x = el('button', 'hhc-x', '×');
    x.type = 'button';
    x.setAttribute('aria-label', 'Close chat');
    x.addEventListener('click', toggle);
    head.appendChild(img);
    head.appendChild(t);
    head.appendChild(x);

    log = el('div', 'hhc-log');
    log.setAttribute('aria-live', 'polite');

    var form = el('form', 'hhc-form');
    input = el('input', 'hhc-in');
    input.type = 'text';
    input.placeholder = 'e.g. halal burgers in Bolton';
    input.setAttribute('aria-label', 'Your question');
    input.maxLength = 200;
    input.autocomplete = 'off';
    var send = el('button', 'hhc-send', 'Send');
    send.type = 'submit';
    form.appendChild(input);
    form.appendChild(send);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var q = input.value.trim();
      if (!q) return;
      input.value = '';
      ask(q);
    });
    var foot = el('div', 'hhc-foot', 'Halal information can change, so always check with the business.');

    panel.appendChild(head);
    panel.appendChild(log);
    panel.appendChild(form);
    panel.appendChild(foot);
    panel.addEventListener('keydown', function (e) { if (e.key === 'Escape') toggle(); });
    document.body.appendChild(panel);

    bot('Assalamu alaikum! 👋 I can find halal restaurants, takeaways, cafés, desserts and butchers across the UK. What are you hungry for, and where?');
    chips(['Halal food near me', 'Burgers in Manchester', 'Is Dixy Chicken halal?', 'How do you check places?']);
    loadPlaces().catch(function () {});
  }

  function toggle() {
    opened = !opened;
    if (tip && tip.parentNode) tip.parentNode.removeChild(tip);
    try { sessionStorage.setItem('hhc-tip', '1'); } catch (e) {}
    if (opened) {
      if (!panel) buildPanel();
      panel.style.display = 'flex';
      btn.style.display = isPhone() ? 'none' : 'flex';
      btn.setAttribute('aria-expanded', 'true');
      if (!isPhone()) setTimeout(function () { input.focus(); }, 50);
    } else {
      if (panel) panel.style.display = 'none';
      btn.style.display = 'flex';
      btn.setAttribute('aria-expanded', 'false');
      btn.focus();
    }
  }

  function scroll() { log.scrollTop = log.scrollHeight; }
  function bot(text) { var m = el('div', 'hhc-m hhc-bot', text); log.appendChild(m); scroll(); return m; }
  function me(text) { log.appendChild(el('div', 'hhc-m hhc-me', text)); scroll(); }
  function chips(list) {
    var box = el('div', 'hhc-chips');
    list.forEach(function (c) {
      var b = el('button', 'hhc-chip', c);
      b.type = 'button';
      b.addEventListener('click', function () { if (box.parentNode) box.parentNode.removeChild(box); ask(c); });
      box.appendChild(b);
    });
    log.appendChild(box);
    scroll();
  }
  function links(list) {
    var box = el('div', 'hhc-links');
    list.forEach(function (l) {
      var a = el('a', 'hhc-link' + (l.alt ? ' alt' : ''), l.t);
      a.href = l.h;
      if (/^https?:/.test(l.h) && l.h.indexOf(location.host) === -1) { a.target = '_blank'; a.rel = 'noopener'; }
      box.appendChild(a);
    });
    log.appendChild(box);
    scroll();
  }
  function appLinks() {
    var ua = navigator.userAgent || '';
    if (/iPhone|iPad|iPod/i.test(ua)) links([{ t: 'Get it on the App Store', h: APP_STORE }]);
    else if (/Android/i.test(ua)) links([{ t: 'Get it on Google Play', h: PLAY }]);
    else links([{ t: 'App Store', h: APP_STORE }, { t: 'Google Play', h: PLAY, alt: true }]);
  }
  function card(p, dist) {
    var c = el('div', 'hhc-card');
    c.appendChild(el('b', '', p.name));
    var bits = [CAT_NAMES[p.category] || 'Restaurant'];
    if (p.area && norm(p.area) !== p.ntown) bits.push(p.area);
    if (p.town) bits.push(p.town);
    if (p.cuisines.length) bits.push(p.cuisines.slice(0, 3).join(', '));
    c.appendChild(el('div', 'hhc-sub', bits.join(' · ')));
    var where = p.street && p.pc && p.street.toUpperCase().indexOf(p.pc) !== -1 ? p.street : [p.street, p.pc].filter(Boolean).join(', ');
    if (dist != null) where = (where ? where + ' · ' : '') + (dist < 1 ? Math.round(dist * 1000) + ' m away' : dist.toFixed(1) + ' km away');
    if (where) c.appendChild(el('div', 'hhc-sub', where));
    var ls = labels(p);
    if (ls.length) {
      var pills = el('div', 'hhc-pills');
      ls.forEach(function (l) { pills.appendChild(el('span', 'hhc-pill ' + l.k, l.t)); });
      c.appendChild(pills);
    }
    log.appendChild(c);
    scroll();
  }
  function thinking() {
    var m = el('div', 'hhc-m hhc-bot');
    var d = el('span', 'hhc-dots');
    d.appendChild(el('i'));
    d.appendChild(el('i'));
    d.appendChild(el('i'));
    m.appendChild(d);
    log.appendChild(m);
    scroll();
    return m;
  }

  // ---------- the AI helper (only for questions the chat can't answer by itself) ----------
  function askAi(q, list, where) {
    if (!window.fetch) return Promise.resolve(null);
    var send = (list || []).filter(function (p) { return p.id; }).slice(0, 8);
    var ctrl = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 15000);
    return fetch(AI_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: KEY },
      body: JSON.stringify({ q: q, placeIds: send.map(function (p) { return p.id; }), town: where ? where.label : '' }),
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
      clearTimeout(timer);
      if (!d || !d.answer) return null;
      bot(d.answer);
      log.appendChild(el('div', 'hhc-ai', 'AI answer · can make mistakes'));
      // Show the places it talked about
      var said = norm(d.answer);
      var shown = send.filter(function (p) { return p.nname.length > 2 && said.indexOf(p.nname) !== -1; }).slice(0, 3);
      shown.forEach(function (p) { card(p, null); });
      chips(['Get the app']);
      return true;
    }).catch(function () { clearTimeout(timer); return null; });
  }
  function notUnderstood() {
    bot('I\'m not sure I understood that. I can find halal food by town or postcode, tell you if a place is on Hunt Halal, or answer questions about the app. Try one of these:');
    chips(['Halal food near me', 'Curry in Bradford', 'Is Chaiiwala halal?', 'Is Hunt Halal free?']);
  }

  // ---------- answering ----------
  function ask(q) {
    me(q);
    var wait = thinking();
    var done = function () { if (wait.parentNode) wait.parentNode.removeChild(wait); };
    setTimeout(function () {
      answer(q).then(done, function () {
        done();
        bot('Sorry, I couldn\'t load the place list just now. Please try again in a moment, or browse halal food by town.');
        links([{ t: 'Halal food by town', h: '/halal-food/' }]);
      });
    }, 350);
  }

  function answer(q) {
    var nq = norm(q);

    // Small talk
    if (/^(hi|hello|hey|salam|salaam|assalamu? ?alaikum|as salamu alaykum|aoa|slm|yo)\b/.test(nq) && nq.split(' ').length <= 4) {
      bot(/sal|aoa|slm/.test(nq) ? 'Wa alaikum assalam! What would you like to eat today?' : 'Hi! What are you hungry for, and where?');
      chips(['Halal food near me', 'Pizza in Birmingham', 'Desserts in London']);
      return Promise.resolve();
    }
    if (/\b(thanks|thank you|jazak|cheers|ta)\b/.test(nq) && nq.split(' ').length <= 5) {
      bot(pick(['You\'re welcome! Enjoy your food 😋', 'Any time. Enjoy!', 'Glad to help. Jazakallah khair for using Hunt Halal!']));
      return Promise.resolve();
    }
    if (/^(more|show more|next|more please|any more|others?)$/.test(nq)) {
      if (lastResults.length > shownCount) {
        showList(lastResults, shownCount, null);
      } else bot('That\'s all I have for that search. The app shows every place on a map, with reviews and menus.');
      return Promise.resolve();
    }

    // Is something halal in Islam? Never answered by the chat or the AI: scholars differ
    if (RULING.test(q)) {
      bot('That\'s a question for scholars, and they don\'t all agree, so please ask a local imam or scholar you trust. Hunt Halal shows how each place is halal where we know it (for example HMC or HFA certified, hand slaughtered, or confirmed by the owner), so you can choose places that fit your own standard.');
      return Promise.resolve();
    }
    var wantsNear = /\b(near me|nearby|close to me|around me|near here|closest|nearest|my area|local)\b/.test(nq);
    var food = findFood(q);
    var aboutUs = nq.replace(/\bhunt halal\b/g, 'it');
    var askingIs = !/\b(how|you|your|places|everything)\b/.test(aboutUs) && /\b(is|are)\b.*\bhalal\b|\b(is|are)\b.*\b(certified|hmc|hfa)\b/.test(aboutUs);

    // Questions about the app (unless they are clearly a food search or about one place)
    if (!food && !wantsNear && !askingIs) {
      for (var i = 0; i < FAQ.length; i++) {
        if (FAQ[i].test.test(nq)) {
          lastFood = null;
          bot(FAQ[i].say);
          if (FAQ[i].link) links([FAQ[i].link]);
          if (FAQ[i].apps) appLinks();
          return Promise.resolve();
        }
      }
    }

    return loadPlaces().then(function (list) {
      var where = findPlaceWhere(q, list);

      // "Is X halal?" or just a place name
      // A food word with no town might still be a place's name ("Toro's Steakhouse"): only if it clearly is
      var strictName = !!food && !where && !askingIs;
      if (!wantsNear && (askingIs || !food || strictName)) {
        var nameQ = where ? q.replace(new RegExp(where.label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), ' ') : q;
        // Look in the town they named first, then everywhere
        var named = where ? findByName(nameQ, list.filter(function (p) { return inWhere(p, where); })) : [];
        var inTown = named.length > 0;
        if (!named.length) named = findByName(nameQ, list, strictName);
        if (named.length) {
          var first = named[0];
          var sameName = named.every(function (p) { return p.nname === first.nname; });
          if (sameName && named.length > 1) {
            var chain = named.some(function (p) { return p.basis === 'chain'; });
            bot(first.name + ' is on Hunt Halal' + (chain ? ' as a halal chain' : '') + ', with ' + named.length + ' branches' + (where && inTown ? ' in ' + where.label : '') + '. Here\'s how we know each branch is halal:');
          } else {
            bot(named.length === 1 ? 'Here\'s what Hunt Halal has on ' + first.name + ':' : 'I found these on Hunt Halal:');
          }
          if (where && !inTown) bot('(None in ' + where.label + ', but here they are elsewhere.)');
          lastResults = named;
          lastFood = null;
          shownCount = 0;
          showList(named, 0, null);
          return;
        }
        if (!strictName && (askingIs || !where)) {
          if (!askingIs) return askAi(q, [], null).then(function (ok) { if (!ok) notUnderstood(); });
          bot('That place isn\'t on Hunt Halal, so I can\'t tell you it\'s halal. Please check with the business before you eat there. If you know it is halal, you can suggest it in the app with "Add a spot" and our team will check it.');
          appLinks();
          return;
        }
      }

      // Near me: use the phone's location, if they allow it
      if (wantsNear && !where) {
        return nearMe(list, food || (nq === 'near me' ? lastFood : null));
      }

      if (!where && food) {
        lastFood = food;
        bot('Where would you like ' + food.label + '? Type a town, city or postcode (like "Leeds" or "BB1"), or tap "Near me".');
        chips(['Near me', 'London', 'Manchester', 'Birmingham']);
        return;
      }
      if (where && !food && lastFood && nq.split(' ').length <= 3) food = lastFood;
      if (!where && !food) {
        if (nq === 'near me') return nearMe(list, lastFood);
        return askAi(q, [], null).then(function (ok) { if (!ok) notUnderstood(); });
      }

      lastWhere = where;
      lastFood = food;
      var found = list.filter(function (p) { return inWhere(p, where) && matchesFood(p, food); });
      found.sort(function (a, b) { return rank(b) - rank(a); });
      var what = food ? food.label : 'halal places';
      // A longer question ("somewhere good for a family meal in Bolton") goes to the AI with the real places
      if (found.length && nq.split(' ').length >= 7 && found[0].id) {
        return askAi(q, found, where).then(function (ok) {
          if (ok) { lastResults = found; shownCount = 0; pageLink(where); return; }
          listFound(found, food, what, where);
        });
      }
      if (!found.length) {
        var any = list.filter(function (p) { return inWhere(p, where); }).length;
        bot(any ? 'I couldn\'t find ' + what + ' in ' + where.label + ' on Hunt Halal yet. ' + (any === 1 ? 'There is 1 other halal place there.' : 'There are ' + any + ' other halal places there.') : 'I couldn\'t find halal places in ' + where.label + ' yet. Hunt Halal is adding new places all the time, and you can suggest one in the app.');
        if (any) chips(['All halal food in ' + where.label]);
        else pageLink(where);
        return;
      }
      listFound(found, food, what, where);
    });
  }

  function listFound(found, food, what, where) {
    bot('I found ' + found.length + (found.length === 1 ? ' place' : ' places') + (food ? ' for ' + what : '') + ' in ' + where.label + '. ' + (found.length > MAX_SHOWN ? 'Here are ' + MAX_SHOWN + ':' : found.length === 1 ? 'Here it is:' : 'Here they are:'));
    lastResults = found;
    shownCount = 0;
    showList(found, 0, null);
    pageLink(where);
  }

  function inWhere(p, w) {
    if (!w) return true;
    if (w.kind === 'pc') return p.pc === w.value;
    if (w.kind === 'town') return p.ntown === w.value;
    if (w.kind === 'area') return p.narea === w.value;
    return pageFor(p.town) === w.value;
  }
  // Stronger halal evidence first, then places that are fully halal
  function rank(p) {
    var r = 0;
    if (p.certifier && CERT[p.certifier]) r += 8;
    if (p.evidence === 'certified' || p.evidence === 'owner') r += 6;
    if (p.evidence === 'community') r += 4;
    if (p.basis === 'chain') r += 2;
    if (p.basis === 'tagged' || p.basis === 'name') r += 1;
    if (p.scope === 'full') r += 1;
    if (p.scope === 'options') r -= 2;
    if (p.alcohol) r -= 1;
    return r;
  }
  function showList(list, from, dists) {
    var to = Math.min(list.length, from + MAX_SHOWN);
    for (var i = from; i < to; i++) card(list[i], dists ? dists[i] : (list[i]._d != null ? list[i]._d : null));
    shownCount = to;
    var next = [];
    if (list.length > to) next.push('Show more');
    next.push('Get the app');
    chips(next);
  }
  function pageLink(where) {
    var slug = where.kind === 'page' ? where.value : pageFor(where.kind === 'pc' ? '' : where.label);
    if (slug && TOWN_PAGES[slug] && location.pathname.replace(/\.html$/, '') !== '/halal-food/' + slug) {
      links([{ t: 'All halal food in ' + TOWN_PAGES[slug], h: '/halal-food/' + slug, alt: true }]);
    }
  }

  function nearMe(list, food) {
    var withPoints = list.filter(function (p) { return isFinite(p.lat) && isFinite(p.lon) && matchesFood(p, food); });
    if (!navigator.geolocation || !withPoints.length) {
      bot('I can\'t use your location here. Type your town or postcode instead (like "Blackburn" or "M14").');
      return Promise.resolve();
    }
    bot('To find places near you, your browser will ask to share your location. It is only used to sort places by distance and is not saved or sent to us.');
    return new Promise(function (resolve) {
      navigator.geolocation.getCurrentPosition(function (pos) {
        var la = pos.coords.latitude, lo = pos.coords.longitude;
        var near = withPoints.map(function (p) { var c = Object.assign({}, p); c._d = km(la, lo, p.lat, p.lon); return c; }).filter(function (p) { return p._d <= 15; }).sort(function (a, b) { return a._d - b._d; });
        if (!near.length) bot('I couldn\'t find ' + (food ? food.label : 'halal places') + ' within 15 km of you yet. Try a nearby town name, or suggest a place in the app.');
        else {
          bot('Here are the ' + (food ? 'places for ' + food.label : 'halal places') + ' closest to you:');
          lastResults = near;
          shownCount = 0;
          showList(near, 0, null);
        }
        resolve();
      }, function () {
        bot('No problem. Type your town or postcode instead (like "Blackburn" or "M14").');
        resolve();
      }, { timeout: 10000, maximumAge: 300000 });
    });
  }

  // "Get the app" and "Show more" chips go through ask(); make "Get the app" answer straight away
  var realAsk = ask;
  ask = function (q) {
    if (q === 'Get the app') { me(q); bot('Hunt Halal is free. The app has every place on a map, with reviews, menus, opening hours and a mosque finder.'); appLinks(); return; }
    if (q === 'Show more') { me(q); if (lastResults.length > shownCount) showList(lastResults, shownCount, null); return; }
    realAsk(q);
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
})();
