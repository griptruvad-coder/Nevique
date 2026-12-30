// Nivi's stylist brain: rules over the live catalogue, no LLM.
// Pure functions, no DOM: public/nivi.js renders what reply() returns, and tests/nivi.test.mjs runs it in Node.
//
// Ground rules (from the brief):
//  - Recommend at most 3 pieces, all in stock and inside the stated budget. Never go over budget quietly.
//  - Every fact shown comes from the catalogue (live /api/products + catalogue.json facets) or the published
//    shop policies passed in as `policy`. Weight, dimensions and delivery dates are never guessed.
//  - Ask at most one short question, and only when the answer would materially change the picks.
//  - Follow-ups ("more subtle", "under ₹1,200 instead") refine the same session instead of starting over.

export const MAX_PICKS = 3;

// ---------- Language ----------
const HINGLISH = /\b(hai|hain|ho|chahiye|chaiye|chahie|ke liye|kliye|dikhao|dikha|batao|bata|tak|mujhe|muje|mera|meri|mere|kuch|koi|wala|wali|wale|halka|halki|sasta|saste|kitna|kitne|kitni|nahi|nhi|kya|aur|lekin|bhi|accha|acha|achha|thoda|zyada|jyada|kam|se kam|pehen|pehna|pehnna|shaadi|shadi|kaun|kaunsa|konsa|behen|didi|mummy|maa|bhabhi|dost|tohfa|kaala|kala|kaali|laal|lal|safed|neela|hara|peela|gulabi|chhota|chhote|bada|bade|bhaari)\b/;
export function detectLang(text, previous = 'en') {
  if (/[\u0900-\u097F]/.test(text)) return 'hi';
  const t = text.toLowerCase();
  if (HINGLISH.test(t)) return 'hl';
  // Short replies ("1500", "black", "yes") keep the language the shopper started in.
  if (t.replace(/[^a-z]/g, '').length < 12) return previous;
  return 'en';
}

// ---------- Vocabulary ----------
const COLOURS = {
  black: /\b(black|kaala|kala|kaali|kali)\b|काला|काली|काले/,
  white: /\b(white|safed|sufaid|off[- ]?white)\b|सफेद|सफ़ेद/,
  ivory: /\b(ivory|cream|beige|nude|champagne)\b|क्रीम/,
  red: /\b(red|laal|lal|crimson)\b|लाल/,
  maroon: /\b(maroon|wine|burgundy|oxblood)\b|मरून/,
  pink: /\b(pink|gulabi|rani|fuchsia|blush)\b|गुलाबी/,
  blue: /\b(blue|neela|nila|navy|royal blue|sky blue|teal|turquoise)\b|नीला|नीली|नीले/,
  green: /\b(green|hara|hari|emerald|olive|bottle green|sage)\b|हरा|हरी|हरे/,
  yellow: /\b(yellow|peela|pila|mustard|haldi)\b|पीला|पीली/,
  orange: /\b(orange|kesari|saffron|rust)\b|नारंगी|केसरिया/,
  purple: /\b(purple|lavender|lilac|violet|baingani|jamuni)\b|बैंगनी/,
  pastel: /\b(pastel|mint|peach|powder blue|baby pink)\b/,
  grey: /\b(gr[ae]y|silver|charcoal|ash)\b|सिल्वर/,
  gold: /\b(gold|golden|sunehra|sunehri)\b|सुनहरा|सुनहरी/,
  print: /\b(printed|print|floral|multi ?colou?r|multicolou?red|patterned|bandhani|ikat)\b/,
};
const OUTFITS = {
  saree: /\b(sa+ree|sari|saadi|sadi)\b|साड़ी|साडी/,
  lehenga: /\b(lehe?nga|lengha|ghagra)\b|लहंगा|लहँगा/,
  suit: /\b(suit|salwar|anarkali|sharara|kurta set|churidar)\b|सूट|सलवार/,
  kurta: /\b(kurta|kurti)\b|कुर्ता|कुर्ती/,
  dress: /\b(dress|gown|maxi|midi|frock)\b|ड्रेस/,
  western: /\b(jeans|tee|t-?shirt|top|co-?ord|skirt|shorts|crop)\b/,
  formal: /\b(shirt|blazer|trousers|pantsuit|formals?)\b/,
};
const ETHNIC = new Set(['saree', 'lehenga', 'suit', 'kurta']);
const OCCASIONS = {
  wedding: /\b(wedding|shaadi|shadi|sangeet|mehendi|mehndi|haldi|reception|engagement|baraat|cocktail night)\b|शादी|संगीत|मेहंदी/,
  festive: /\b(festive|festival|diwali|deepavali|dussehra|navratri|garba|puja|pooja|eid|karwa|rakhi|raksha|holi|onam|pongal|teej|tyohar|tyohaar)\b|त्योहार|दिवाली|पूजा|नवरात्रि|ईद|राखी/,
  party: /\b(party|date|dinner|evening|night out|cocktail|birthday party|club|brunch)\b|पार्टी|डिनर/,
  office: /\b(office|work|meeting|interview|presentation|corporate|formal day)\b|ऑफिस|दफ्तर/,
  daily: /\b(daily|everyday|every day|roz|rozana|casual|college|day to day|regular)\b|रोज़|रोज|रोज़ाना|कॉलेज/,
};
const SUBTLE = /\b(subtle|minimal|minimalist|simple|small|tiny|delicate|light|lightweight|dainty|understated|sober|halka|halki|halke|chhota|chhoti|chhote|sada|less flashy|not too (?:big|heavy|loud|much))\b|हल्का|हल्की|हल्के|छोटा|छोटी|छोटे|सिंपल|सादा/;
const BOLD = /\b(bold|statement|heavy|big|large|grand|chunky|bhaari|bhari|bada|badi|bade|flashy|loud|eye[- ]catching|standout)\b|भारी|बड़ा|बड़ी|बड़े/;
const EARRINGS = /\b(earrings?|ear ?rings?|studs?|drops?|danglers?|dangles?|hoops?|jhumk[aie]s?|bali|baali|tops|kaan)\b|झुमक|ईयररिंग|कान|बाली/;
const NECKLACE = /\b(necklace|pendant|chain|haar|locket|neckpiece)\b|हार|पेंडेंट|चेन|गले/;
const STUD = /\b(studs?|tops)\b/; const DROP = /\b(drops?|danglers?|dangles?|jhumk[aie]s?|long)\b|झुमक|लंबे|लम्बे/;
const GIFT = /\b(gift|gifting|present|tohfa|surprise)\b|तोहफ|उपहार|गिफ्ट/;
const RECIPIENTS = {
  mother: /\b(mom|mum|mother|maa|mummy|mumma|amma)\b|माँ|मम्मी|मां/,
  sister: /\b(sister|sis|didi|behen|behan)\b|बहन|दीदी/,
  partner: /\b(wife|girlfriend|gf|fianc[eé]e?|partner|biwi|patni)\b|पत्नी|बीवी/,
  friend: /\b(friend|bestie|bff|dost|saheli)\b|दोस्त|सहेली/,
  colleague: /\b(colleague|coworker|co-worker|boss|manager|teacher|ma'?am)\b/,
  family: /\b(bhabhi|daughter|beti|niece|aunt|aunty|chachi|mami|nani|dadi|cousin)\b|भाभी|बेटी/,
};
const COMPARE = /\b(compare|comparison|vs\.?|versus|difference|farak|fark|better|which one|kaunsa|konsa|kaun sa|or the)\b|फ़र्क|फर्क|अंतर|तुलना/;
const MORE = /\b(more options|other options|something else|show more|more(?!\s+(?:subtle|bold|statement|grand|simple|minimal|delicate|halka|elegant|sparkle|colou?r))|aur dikhao|aur dikha|kuch aur|dusre|doosre|aur options|next)\b|और दिखाओ|कुछ और/;
const CHEAPER = /\b(cheaper|less expensive|lower price|sasta|saste|sasti|kam price|kam daam|budget kam)\b|सस्ता|सस्ते|सस्ती/;
const RESET = /\b(start over|reset|restart|new search|naya|shuru se)\b|शुरू से/;
const WEIGHT = /\b(weigh\w*|grams?|gm|wajan|vajan|wazan|kitna bhaari|how heavy|size|length|lambai|dimension\w*|mm|cm|inch(?:es)?|how (?:big|long))\b|वज़न|वजन|लंबाई|साइज़|साइज/;
const SKIN = /\b(allerg\w*|sensitive|itch\w*|rash|nickel|skin|hypo\w*|irritat\w*|reaction|kharish|khujli)\b|एलर्जी|खुजली|त्वचा/;
const MATERIAL = /\b(material|made of|metal|real gold|pure gold|plating|plated|stainless|brass|tarnish\w*|kaala pad|fade)\b|सोना|असली|धातु/;
const DELIVERY = /\b(deliver\w*|shipping|ship|dispatch\w*|kab (?:tak )?aay?ega|kab milega|when will|arrive|courier|cod|cash on delivery)\b|डिलीवरी|कब तक|कब मिलेगा/;
const RETURNS = /\b(return\w*|exchange\w*|refund\w*|wapas|badal)\b|वापस|बदल|रिफंड/;
const STOCK = /\b(in stock|available|stock|availability|milega)\b|स्टॉक|उपलब्ध/;

// ---------- Budget ----------
const NUM = '(?:₹|rs\\.?|inr|rupees?)?\\s*(\\d{1,3}(?:,\\d{3})+|\\d+(?:\\.\\d+)?)\\s*(k|thousand|hazaar|hazar|हज़ार|हजार)?';
const toPaise = (n, k) => Math.round(parseFloat(String(n).replace(/,/g, '')) * (k ? 1000 : 1) * 100);
export function parseBudget(raw) {
  const t = raw.toLowerCase().replace(/₹\s+/g, '₹');
  let m = t.match(new RegExp(`(?:between|from|btw)?\\s*${NUM}\\s*(?:-|–|to|se|and|aur)\\s*${NUM}`));
  if (m && /(₹|rs|inr|rupee|k\b|\d{3,})/.test(m[0]) && !/\d+\s*(?:-|–)\s*\d+\s*(?:day|din)/.test(m[0])) {
    const b = toPaise(m[3], m[4]), a = toPaise(m[1], m[2] || (m[4] && parseFloat(m[1].replace(/,/g, '')) < 100));
    if (a > 0 && b > a) return {min: a, max: b};
  }
  m = t.match(new RegExp(`(?:above|over|more than|min(?:imum)?|at least|starting|se (?:zyada|jyada|upar))\\s*${NUM}`));
  if (m) return {min: toPaise(m[1], m[2])};
  m = t.match(new RegExp(`${NUM}\\s*(?:se (?:zyada|jyada|upar)|से ज़्यादा|से ऊपर|\\+|plus)`));
  if (m && /[₹k]|rs|\d{3,}/.test(m[0])) return {min: toPaise(m[1], m[2])};
  m = t.match(new RegExp(`(?:under|below|within|upto|up to|max(?:imum)?|less than|budget(?: is| of)?|around|about|keep it under|no more than|<)\\s*${NUM}`));
  if (m) return {max: toPaise(m[1], m[2])};
  m = t.match(new RegExp(`${NUM}\\s*(?:tak|ke andar|ke under|se kam|se neeche|max|ka budget|budget|तक|से कम|के अंदर|के अन्दर)`));
  if (m) return {max: toPaise(m[1], m[2])};
  m = t.match(/(?:₹|rs\.?\s*|inr\s*)(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)\s*(k)?/);
  if (m) return {max: toPaise(m[1], m[2])};
  m = t.match(/^\s*(\d{3,5}|\d+(?:\.\d+)?\s*k)\s*(?:only|bas)?\s*$/);   // a bare "1500" or "1.5k" in reply to the budget question
  if (m) { const k = /k/.test(m[1]); return {max: toPaise(m[1].replace(/k/, ''), k)}; }
  return null;
}

// ---------- Parsing one message into intent + facts ----------
export function parse(text, catalog = []) {
  const t = ' ' + text.toLowerCase().replace(/[’']/g, "'") + ' ';
  const hits = (map) => Object.keys(map).filter(k => map[k].test(t));
  const out = {
    colours: hits(COLOURS), outfits: hits(OUTFITS), occasion: hits(OCCASIONS)[0] || null,
    look: SUBTLE.test(t) && !/\b(less|not|na|nahi)\s+(subtle|simple|halka)/.test(t) ? 'subtle' : BOLD.test(t) && !/\b(not|na|nahi|less)\s+(too\s+)?(bold|heavy|big|bhaari|bada)/.test(t) ? 'statement' : null,
    category: null, form: null, budget: parseBudget(text),
    gift: GIFT.test(t), recipient: hits(RECIPIENTS)[0] || null,
    compare: COMPARE.test(t), more: MORE.test(t), cheaper: CHEAPER.test(t), reset: RESET.test(t),
    asks: {weight: WEIGHT.test(t), skin: SKIN.test(t), material: MATERIAL.test(t), delivery: DELIVERY.test(t), returns: RETURNS.test(t), stock: STOCK.test(t)},
    products: findProducts(t, catalog), tones: wantedTones(t),
  };
  // A colour that describes the piece ("green earrings") is not the outfit colour.
  if (out.tones.length) out.colours = out.colours.filter(c => !out.tones.includes(c) && !(c === 'blue' && out.tones.includes('aqua')) && !(c === 'white' && out.tones.includes('pearl')));
  // "less subtle" / "bolder" / "more subtle" as refinements
  if (/\b(more subtle|subtler|smaller|lighter|less flashy|less bold|toned down|aur halka|aur chhota)\b/.test(t)) out.look = 'subtle';
  if (/\b(bolder|bigger|more statement|less subtle|more bold|more grand|aur bada|thoda bada)\b/.test(t)) out.look = 'statement';
  if (out.recipient) out.gift = true;
  const ear = EARRINGS.test(t), neck = NECKLACE.test(t);
  if (ear && !neck) out.category = 'Earrings';
  if (neck && !ear) out.category = 'Necklaces';
  if (STUD.test(t) && !DROP.test(t)) out.form = 'stud';
  if (DROP.test(t) && !STUD.test(t)) out.form = 'drop';
  if (out.colours.includes('gold') && out.colours.length > 1 && /\bgold(en)? (jewell?ery|earrings?|piece|tone)/.test(t)) out.colours = out.colours.filter(c => c !== 'gold');
  return out;
}

// The stone or finish the shopper wants on the piece itself ("pearl earrings", "green stone", "plain gold").
const PIECE_WORD = '(?:stones?|crystals?|earrings?|drops?|studs?|jhumk\\w*|pendant|necklace|piece|wal[ae]|wali)';
const TONE_WORDS = {aqua: 'aqua|teal|turquoise|firozi', green: 'green|emerald|hara|hari', blue: 'blue|sapphire|neela|navy', red: 'red|ruby|laal|lal', pearl: 'pearls?|moti'};
export function wantedTones(t) {
  const out = [];
  for (const [tone, words] of Object.entries(TONE_WORDS)) if (new RegExp(`\\b(?:${words})\\s+${PIECE_WORD}\\b|\\b(?:with|wala|wali|wale)\\s+(?:a\\s+)?(?:${words})\\b`).test(t)) out.push(tone);
  if (/\b(?:pearls?|moti)\b/.test(t) && !out.includes('pearl')) out.push('pearl');
  if (/\b(?:plain|only|all|pure|sirf)\s+gold(?:en)?\b|\bno stones?\b/.test(t)) out.push('gold');
  return out;
}

// Product names: each piece is found by its distinctive words ("aqua garden", "chandelier", "ruby").
const STOP = new Set(['the', 'drops', 'studs', 'pendant', 'heart', 'aqua', 'petal', 'gold', 'golden', 'chain', 'necklace']);
export function findProducts(t, catalog) {
  const found = [];
  for (const p of catalog) {
    const words = p.name.toLowerCase().replace(/^the /, '').split(/\s+/);
    const phrase = words.filter(w => !['drops', 'studs'].includes(w)).join(' ');
    const unique = words.filter(w => !STOP.has(w));
    const hit = t.includes(phrase) || unique.some(w => w.length > 3 && new RegExp(`\\b${w}\\b`).test(t) && catalog.filter(q => q.name.toLowerCase().includes(w)).length === 1);
    if (hit) found.push({id: p.id, at: t.indexOf(unique[0] || phrase)});
  }
  return found.sort((a, b) => a.at - b.at).map(f => f.id);
}

// ---------- Session ----------
export function createSession() {
  return {lang: 'en', flow: null, colours: [], tones: [], outfits: [], occasion: null, look: null, category: null, form: null,
    min: null, max: null, recipient: null, compare: [], shown: [], asked: [], turns: 0};
}

// ---------- Copy (English, Hinglish, Hindi) ----------
const L = {
  en: {
    ask_outfit: 'What are you wearing, and where to? (e.g. "black saree, a wedding")',
    ask_gift_budget: 'Lovely. What budget should I stay under?',
    ask_compare: 'Which two pieces? Tap two below, or type their names.',
    pick_second: n => `Got ${n}. Now pick the second piece.`,
    intro_outfit: s => `For ${s}, here ${s.includes(' and ') ? 'are' : 'are'} my picks:`,
    intro_plain: 'Here are my picks:',
    intro_gift: s => `Gift picks${s}:`,
    budget_note: b => ` · all under ${b}`,
    range_note: (a, b) => ` · ${a} to ${b}`,
    no_match: (what, b) => `Nothing in stock ${b} matches ${what}.`,
    closest: (n, p) => `The closest is ${n} at ${p}.`,
    flex: 'Which can flex: the budget or the style?',
    flex_budget: p => `Go up to ${p}`, flex_style: 'Any style in budget', flex_cat: c => `Show ${c.toLowerCase()} too`,
    none_left: 'Those are all the pieces that fit. Want to change the budget or the style?',
    weight: 'Weight and size are not listed for our pieces, so I won\'t guess. Message us on WhatsApp and we\'ll measure the exact piece for you.',
    whatsapp: 'Ask on WhatsApp',
    skin: m => `Here is what the shop lists for this: ${m}. If you react to metals, check with us on WhatsApp before you order.`,
    material: (m, note) => `Our listed material: ${m}. ${note}.`,
    delivery: (ship, disp) => `${ship} ${disp} I can't promise a specific date.`,
    returns: x => `Our policy is a ${x}: request it within 7 days of delivery for an unused piece in its original box. Full details are on the returns page.`,
    returns_link: 'Returns & exchange',
    stock_yes: n => `${n} is in stock right now.`, stock_no: n => `${n} is not in stock right now.`,
    unknown: 'Tell me the outfit or occasion, a budget, or two pieces to compare, and I\'ll pick for you.',
    compare_head: (a, b) => `${a} vs ${b}`,
    cheaper_none: p => `That's already the lowest price here (${p}).`,
    reset: 'Fresh start. What are we shopping for?',
    view: 'View product', tryon: 'Try it on', bag: 'Add to bag', added: 'Added ✓',
    chips: {subtle: 'Something more subtle', bold: 'Something bolder', cheaper: c => `Under ${c} instead`, more: 'More options', compare: 'Compare these', reset: 'Start over', necklaces: 'Show necklaces', earrings: 'Show earrings'},
  },
  hl: {
    ask_outfit: 'Kya pehen rahe ho, aur kahan jaana hai? (jaise "black saree, shaadi")',
    ask_gift_budget: 'Badhiya. Budget kitna rakhna hai?',
    ask_compare: 'Kaunse do pieces? Neeche se do chuno, ya naam likh do.',
    pick_second: n => `${n} le liya. Ab doosra piece chuno.`,
    intro_outfit: s => `${s.charAt(0).toUpperCase() + s.slice(1)} ke liye mere picks:`,
    intro_plain: 'Mere picks:',
    intro_gift: s => `Gift ke liye picks${s}:`,
    budget_note: b => ` · sab ${b} se kam`,
    range_note: (a, b) => ` · ${a} se ${b} ke beech`,
    no_match: (what, b) => `${b} ${what} wala koi piece abhi stock me nahi hai.`,
    closest: (n, p) => `Sabse paas ${n} hai, ${p} ka.`,
    flex: 'Kya badal sakte hain: budget ya style?',
    flex_budget: p => `${p} tak dikhao`, flex_style: 'Budget me koi bhi style', flex_cat: c => `${c} bhi dikhao`,
    none_left: 'Itne hi pieces fit ho rahe hain. Budget ya style badlein?',
    weight: 'Hamare pieces ka weight aur size listed nahi hai, isliye main andaaza nahi lagaungi. WhatsApp pe pooch lo, hum exact piece naap ke bata denge.',
    whatsapp: 'WhatsApp pe poochho',
    skin: m => `Shop pe iske liye ye listed hai: ${m}. Agar metal se reaction hota hai to order se pehle WhatsApp pe pooch lena.`,
    material: (m, note) => `Listed material: ${m}. ${note}.`,
    delivery: (ship, disp) => `${ship} ${disp} Main koi pakki date promise nahi kar sakti.`,
    returns: x => `Hamari policy ${x} hai: delivery ke 7 din ke andar request karo, piece unused aur original box me ho. Poori details returns page pe hain.`,
    returns_link: 'Returns aur exchange',
    stock_yes: n => `${n} abhi stock me hai.`, stock_no: n => `${n} abhi stock me nahi hai.`,
    unknown: 'Outfit ya occasion batao, budget batao, ya do pieces compare karne ko bolo. Main pick kar dungi.',
    compare_head: (a, b) => `${a} vs ${b}`,
    cheaper_none: p => `Ye already sabse kam price hai (${p}).`,
    reset: 'Naye sire se. Kya dhoondh rahe ho?',
    view: 'Product dekho', tryon: 'Try karo', bag: 'Bag me daalo', added: 'Daal diya ✓',
    chips: {subtle: 'Thoda aur halka', bold: 'Thoda bold', cheaper: c => `${c} se kam`, more: 'Aur options', compare: 'Inhe compare karo', reset: 'Shuru se', necklaces: 'Necklace dikhao', earrings: 'Earrings dikhao'},
  },
  hi: {
    ask_outfit: 'आप क्या पहन रही हैं, और कहाँ जाना है? (जैसे "काली साड़ी, शादी")',
    ask_gift_budget: 'बढ़िया। बजट कितना रखना है?',
    ask_compare: 'कौन से दो पीस? नीचे से दो चुनिए, या नाम लिखिए।',
    pick_second: n => `${n} चुन लिया। अब दूसरा पीस चुनिए।`,
    intro_outfit: s => `${s} के लिए मेरे सुझाव:`,
    intro_plain: 'मेरे सुझाव:',
    intro_gift: s => `गिफ्ट के लिए सुझाव${s}:`,
    budget_note: b => ` · सब ${b} से कम`,
    range_note: (a, b) => ` · ${a} से ${b} के बीच`,
    no_match: (what, b) => `${b} ${what} वाला कोई पीस अभी स्टॉक में नहीं है।`,
    closest: (n, p) => `सबसे पास ${n} है, ${p} का।`,
    flex: 'क्या बदल सकते हैं: बजट या स्टाइल?',
    flex_budget: p => `${p} तक दिखाओ`, flex_style: 'बजट में कोई भी स्टाइल', flex_cat: c => `${c} भी दिखाओ`,
    none_left: 'इतने ही पीस फिट हो रहे हैं। बजट या स्टाइल बदलें?',
    weight: 'हमारे पीस का वज़न और साइज़ लिस्टेड नहीं है, इसलिए मैं अंदाज़ा नहीं लगाऊँगी। WhatsApp पर पूछिए, हम उसी पीस को नाप कर बता देंगे।',
    whatsapp: 'WhatsApp पर पूछें',
    skin: m => `दुकान पर इसके लिए यह लिखा है: ${m}। अगर धातु से एलर्जी होती है तो ऑर्डर से पहले WhatsApp पर पूछ लें।`,
    material: (m, note) => `लिस्टेड मटीरियल: ${m}। ${note}।`,
    delivery: (ship, disp) => `${ship} ${disp} मैं कोई पक्की तारीख़ का वादा नहीं कर सकती।`,
    returns: x => `हमारी पॉलिसी ${x} की है: डिलीवरी के 7 दिन के अंदर रिक्वेस्ट करें, पीस इस्तेमाल न हुआ हो और ओरिजिनल बॉक्स में हो। पूरी जानकारी रिटर्न्स पेज पर है।`,
    returns_link: 'रिटर्न्स और एक्सचेंज',
    stock_yes: n => `${n} अभी स्टॉक में है।`, stock_no: n => `${n} अभी स्टॉक में नहीं है।`,
    unknown: 'आउटफ़िट या मौका बताइए, बजट बताइए, या दो पीस की तुलना करने को कहिए। मैं चुन दूँगी।',
    compare_head: (a, b) => `${a} बनाम ${b}`,
    cheaper_none: p => `यह पहले से सबसे कम दाम है (${p})।`,
    reset: 'नए सिरे से। क्या ढूँढ रही हैं?',
    view: 'प्रोडक्ट देखें', tryon: 'पहन कर देखें', bag: 'बैग में डालें', added: 'डाल दिया ✓',
    chips: {subtle: 'थोड़ा और हल्का', bold: 'थोड़ा बोल्ड', cheaper: c => `${c} से कम`, more: 'और विकल्प', compare: 'इनकी तुलना करें', reset: 'शुरू से', necklaces: 'नेकलेस दिखाओ', earrings: 'ईयररिंग्स दिखाओ'},
  },
};
const WORD = {
  en: {colour: {black: 'black', white: 'white', ivory: 'ivory', red: 'red', maroon: 'maroon', pink: 'pink', blue: 'blue', green: 'green', yellow: 'yellow', orange: 'orange', purple: 'purple', pastel: 'pastel', grey: 'grey', gold: 'champagne', print: 'printed'},
    outfit: {saree: 'saree', lehenga: 'lehenga', suit: 'suit', kurta: 'kurta', dress: 'dress', western: 'outfit', formal: 'formals'},
    occasion: {wedding: 'a wedding', festive: 'a festive day', party: 'an evening out', office: 'the office', daily: 'every day'},
    look: {subtle: 'subtle', balanced: '', statement: 'statement'}, cat: {Earrings: 'earrings', Necklaces: 'necklaces'}, piece: 'pieces',
    under: b => `under ${b}`, over: b => `above ${b}`, between: (a, b) => `between ${a} and ${b}`},
  hl: {colour: {black: 'black', white: 'white', ivory: 'ivory', red: 'red', maroon: 'maroon', pink: 'pink', blue: 'blue', green: 'green', yellow: 'yellow', orange: 'orange', purple: 'purple', pastel: 'pastel', grey: 'grey', gold: 'champagne', print: 'printed'},
    outfit: {saree: 'saree', lehenga: 'lehenga', suit: 'suit', kurta: 'kurta', dress: 'dress', western: 'outfit', formal: 'formals'},
    occasion: {wedding: 'shaadi', festive: 'tyohaar', party: 'party', office: 'office', daily: 'roz'},
    look: {subtle: 'halke', balanced: '', statement: 'statement'}, cat: {Earrings: 'earrings', Necklaces: 'necklace'}, piece: 'pieces',
    under: b => `${b} se kam me`, over: b => `${b} se upar`, between: (a, b) => `${a}–${b} me`},
  hi: {colour: {black: 'काली', white: 'सफ़ेद', ivory: 'आइवरी', red: 'लाल', maroon: 'मरून', pink: 'गुलाबी', blue: 'नीली', green: 'हरी', yellow: 'पीली', orange: 'नारंगी', purple: 'बैंगनी', pastel: 'पेस्टल', grey: 'ग्रे', gold: 'शैम्पेन', print: 'प्रिंटेड'},
    outfit: {saree: 'साड़ी', lehenga: 'लहंगा', suit: 'सूट', kurta: 'कुर्ता', dress: 'ड्रेस', western: 'आउटफ़िट', formal: 'फ़ॉर्मल'},
    occasion: {wedding: 'शादी', festive: 'त्योहार', party: 'पार्टी', office: 'ऑफिस', daily: 'रोज़'},
    look: {subtle: 'हल्के', balanced: '', statement: 'बोल्ड'}, cat: {Earrings: 'ईयररिंग्स', Necklaces: 'नेकलेस'}, piece: 'पीस',
    under: b => `${b} से कम में`, over: b => `${b} से ऊपर`, between: (a, b) => `${a}–${b} में`},
};
export const money = paise => '₹' + Math.round(paise / 100).toLocaleString('en-IN');

// ---------- Scoring ----------
const LOOK_RANK = {subtle: 0, balanced: 1, statement: 2};
// Coloured stones and the outfit colours they sit well with (gold-only pieces go with everything).
const TONE_PAIRS = {
  aqua: ['white', 'ivory', 'pastel', 'blue', 'grey', 'pink', 'yellow', 'black'],
  green: ['black', 'ivory', 'white', 'green', 'gold', 'maroon', 'pink', 'yellow'],
  blue: ['blue', 'white', 'ivory', 'grey', 'black', 'pastel', 'pink'],
  red: ['black', 'white', 'ivory', 'red', 'maroon', 'gold', 'pink', 'grey'],
  pearl: ['white', 'ivory', 'pastel', 'pink', 'black', 'grey', 'blue', 'maroon'],
  clear: ['black', 'white', 'ivory', 'grey', 'blue', 'pastel', 'maroon', 'red', 'green', 'pink'],
};
const TONE_CLASH = {aqua: ['red', 'orange', 'maroon'], green: ['orange', 'purple'], blue: ['orange', 'yellow', 'red'], red: ['orange', 'purple', 'green']};

function score(p, s) {
  let pts = 0; const why = [];
  const colourful = p.tones.filter(x => x !== 'clear' && x !== 'pearl');
  if (s.occasion) {
    const occ = s.occasion === 'wedding' ? ['wedding', 'festive'] : s.occasion === 'festive' ? ['festive', 'wedding'] : s.occasion === 'office' ? ['office', 'daily'] : s.occasion === 'daily' ? ['daily', 'office'] : [s.occasion];
    if (p.occasions.includes(occ[0])) { pts += 3; why.push('occasion'); } else if (p.occasions.includes(occ[1])) pts += 1.5; else pts -= 1.5;
  }
  const want = s.look || ({office: 'subtle', daily: 'subtle', wedding: 'statement', festive: 'statement'}[s.occasion]) || null;
  if (want) {
    const d = Math.abs(LOOK_RANK[p.look] - LOOK_RANK[want]);
    if (d === 0) { pts += s.look ? 6 : 1.5; if (s.look) why.push('look'); } else if (d === 1) pts += s.look ? 1 : 0.5; else pts -= s.look ? 6 : 1;
  }
  for (const c of s.colours) {
    if (c === 'gold' || c === 'print') continue;
    if (colourful.length && colourful.some(t => (TONE_PAIRS[t] || []).includes(c))) { pts += 2.5; why.push('colour'); }
    else if (colourful.some(t => (TONE_CLASH[t] || []).includes(c))) pts -= 3;
    else if (!colourful.length) { pts += 1; if (['black', 'white', 'ivory', 'maroon', 'red'].includes(c)) why.push('gold-on'); }
  }
  if (s.colours.includes('print') && colourful.length) pts -= 1.5;
  for (const t of s.tones || []) {
    if (t === 'gold') { if (!p.tones.length) { pts += 4; why.push('tone'); } else pts -= 3; }
    else if (p.tones.includes(t)) { pts += 5; why.push('tone'); } else pts -= 2;
  }
  if (s.outfits.some(o => ETHNIC.has(o))) { if (p.form === 'drop') pts += 1; }
  else if (s.outfits.some(o => o === 'formal' || o === 'western')) { if (p.form === 'stud') pts += 1; }
  if (s.form && p.form === s.form) pts += 2;
  if (s.flow === 'gift') {
    if (p.look !== 'statement') pts += 1; if (!colourful.length) { pts += 0.5; why.push('gift'); }
    if (s.recipient === 'mother' && !colourful.length) pts += 1; if (s.recipient === 'colleague' && p.look === 'subtle') pts += 1.5;
    why.push('gift');
  }
  return {pts, why};
}

function eligible(p, s, {ignoreBudget = false, ignoreCategory = false} = {}) {
  if (!p.inStock) return false;
  if (!ignoreCategory && s.category && p.category !== s.category) return false;
  if (!ignoreBudget && s.max != null && p.price > s.max) return false;
  if (!ignoreBudget && s.min != null && p.price < s.min) return false;
  return true;
}

function reasonFor(p, why, s, lang) {
  const W = WORD[lang], f = (p.feature && p.feature[lang]) || p.name;
  const colour = s.colours.find(c => !['gold', 'print'].includes(c));
  const outfit = s.outfits[0];
  const occ = why.includes('occasion') && s.occasion ? W.occasion[s.occasion] : null;
  const cw = colour && W.colour[colour], ow = outfit && W.outfit[outfit];
  const look = why.includes('look') ? s.look : null;
  const fit = cw && ow ? `${cw} ${ow}` : cw || ow || '';
  if (lang === 'hi') {
    if (why.includes('tone') && !fit) return `${f} — जैसा आपने कहा${occ ? `, ${occ} के लिए` : ''}।`;
    if (why.includes('colour') && fit) return `${f} ${fit} के साथ खूब खिलेगा।`;
    if (look === 'subtle') return `${f} — हल्का और सलीकेदार${occ ? `, ${occ} के लिए सही` : ''}।`;
    if (look === 'statement') return `${f} — अकेला ही पूरा लुक बना देता है${occ ? `, ${occ} के लिए` : ''}।`;
    if (why.includes('gold-on') && fit) return `${f}; सादा पॉलिश्ड ${fit} पर साफ़ उभरता है।`;
    if (s.flow === 'gift') return `${f} — ज़्यादातर कपड़ों के साथ चल जाता है, गिफ्ट के लिए आसान।`;
    if (occ) return `${f} — ${occ} के लिए बना है।`;
    return `${f}, आपके बजट में।`;
  }
  if (lang === 'hl') return cap(reasonHl(f, why, look, occ, fit, s));
  return reasonEn(f, why, look, occ, fit, s);
}
function reasonHl(f, why, look, occ, fit, s) {
  if (why.includes('tone') && !fit) return `${f}, bilkul ${s.tones.includes('gold') ? 'plain polished' : s.tones[0]} jaisa aapne bola${occ ? `, ${occ} ke liye` : ''}.`;
  {
    if (why.includes('colour') && fit) return `${f} ${fit} ke saath bahut khilega.`;
    if (look === 'subtle') return `${f}: halka aur classy${occ ? `, ${occ} ke liye perfect` : ''}.`;
    if (look === 'statement') return `${f}: akela hi poora look bana deta hai${occ ? `, ${occ} ke liye` : ''}.`;
    if (why.includes('gold-on') && fit) return `${f}; plain polished metal ${fit} pe saaf ubharta hai.`;
    if (s.flow === 'gift') return `${f}: zyadatar outfits ke saath chal jaata hai, gift ke liye easy.`;
    if (occ) return `${f}: ${occ} ke liye bana hai.`;
    return `${f}, aapke budget me.`;
  }
}
function reasonEn(f, why, look, occ, fit, s) {
  if (why.includes('tone') && !fit) return `${cap(f)}, just the ${s.tones.includes('gold') ? 'plain polished look' : s.tones[0] + ' you asked for'}${occ ? `, ${OCC_EN[s.occasion]}` : ''}.`;
  if (why.includes('colour') && fit) return `${cap(f)} that stands out against ${article(fit)}.`;
  if (look === 'subtle') return `${cap(f)}: understated${occ ? ` enough for ${occ}` : ''}, still catches the light.`;
  if (look === 'statement') return `${cap(f)}: makes the look on its own${occ ? ` at ${occ}` : ''}.`;
  if (why.includes('gold-on') && fit) return `${cap(f)}; polished metal reads clean against ${article(fit)}.`;
  if (s.flow === 'gift') return `${cap(f)}: goes with most outfits, so it's an easy gift.`;
  if (occ) return `${cap(f)}, made for ${occ}.`;
  return `${cap(f)}, inside your budget.`;
}
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

function describe(s, lang) {
  const W = WORD[lang];
  const parts = [];
  if (s.look && W.look[s.look]) parts.push(W.look[s.look]);
  parts.push(s.category ? W.cat[s.category] : W.piece);
  return parts.join(' ');
}
function budgetPhrase(s, lang) {
  const W = WORD[lang];
  if (s.min != null && s.max != null) return W.between(money(s.min), money(s.max));
  if (s.max != null) return W.under(money(s.max));
  if (s.min != null) return W.over(money(s.min));
  return '';
}
const article = p => (/^[aeiou]/i.test(p) ? 'an ' : 'a ') + p;
const OCC_EN = {wedding: 'for a wedding', festive: 'for a festive day', party: 'for an evening out', office: 'for the office', daily: 'for every day'};
function outfitPhrase(s, lang) {
  const W = WORD[lang];
  const colour = s.colours.find(c => !['gold', 'print'].includes(c)) || (s.colours.includes('print') ? 'print' : null);
  const outfit = s.outfits[0];
  if (!colour && !outfit) return '';
  return [colour && W.colour[colour], outfit ? W.outfit[outfit] : (lang === 'hi' ? 'आउटफ़िट' : 'outfit')].filter(Boolean).join(' ');
}
function introFor(s, lang, note) {
  const W = WORD[lang], o = outfitPhrase(s, lang), occ = s.occasion;
  const tail = note ? ` (${note.replace(/^ · /, '')})` : '';
  if (s.flow === 'gift') return L[lang].intro_gift(note);
  if (lang === 'en') {
    const bits = [o && 'with ' + article(o), occ && OCC_EN[occ]].filter(Boolean);
    return bits.length ? cap(bits.join(', ')) + `, I'd pick:` + tail : L.en.intro_plain + tail;
  }
  const bits = [o, occ && W.occasion[occ]].filter(Boolean);
  return bits.length ? L[lang].intro_outfit(bits.join(', ')) + tail : L[lang].intro_plain + tail;
}

// ---------- The reply ----------
/**
 * @param state   session from createSession() (mutated copy is returned)
 * @param input   {text} free text, or {action: 'start'|'pick'|'compare-pick', value}
 * @param catalog live pieces: {id, slug, sku, name, category, price (paise), inStock, occasions, form, look, tones, feature, tryOn}
 * @param policy  published shop policy strings: {material, materialNote, shippingLong, dispatchNote, exchangeShort, whatsapp}
 */
export function reply(state, input, catalog, policy = {}) {
  const s = JSON.parse(JSON.stringify(state || createSession()));
  const msgs = [];
  s.turns++;
  const text = (input.text || '').trim();
  if (text) s.lang = detectLang(text, s.lang);
  const T = L[s.lang];
  const done = (extraChips) => ({state: s, messages: msgs, chips: extraChips || followChips(s, T)});

  if (input.action === 'start') {
    Object.assign(s, createSession(), {lang: s.lang, flow: input.value, turns: s.turns});
    if (input.value === 'outfit') { s.asked.push('outfit'); msgs.push({type: 'text', text: T.ask_outfit}); return done([]); }
    if (input.value === 'gift') { s.asked.push('gift_budget'); msgs.push({type: 'text', text: T.ask_gift_budget}); return done(budgetChips(s, T, catalog)); }
    if (input.value === 'compare') { s.asked.push('compare'); msgs.push({type: 'text', text: T.ask_compare}); return done(compareChips(s, catalog)); }
  }
  if (input.action === 'compare-pick') {
    s.flow = 'compare';
    const id = Number(input.value);
    if (!s.compare.includes(id)) s.compare.push(id);
    if (s.compare.length < 2) { const p = catalog.find(x => x.id === id); msgs.push({type: 'text', text: T.pick_second(p ? p.name : '')}); return done(compareChips(s, catalog)); }
    return compareReply(s, catalog, T, msgs, done);
  }

  if (input.action === 'relax-style') { s.look = null; s.form = null; }
  if (input.action === 'relax-category') s.category = null;
  if (input.action === 'compare-shown' && s.shown.length >= 2) { s.flow = 'compare'; s.compare = s.shown.slice(0, 2); return compareReply(s, catalog, T, msgs, done); }
  const q = parse(text, catalog);
  if (q.reset) { Object.assign(s, createSession(), {lang: s.lang, turns: s.turns}); msgs.push({type: 'text', text: T.reset}); return done(startChips(s.lang)); }

  // ----- Fact questions answered from catalogue + published policy only -----
  const named = q.products.map(id => catalog.find(p => p.id === id)).filter(Boolean);
  if (q.asks.weight) { msgs.push({type: 'text', text: T.weight}); msgs.push({type: 'link', href: `https://wa.me/${policy.whatsapp || ''}`, label: T.whatsapp}); }
  if (q.asks.skin) msgs.push({type: 'text', text: T.skin(((named[0] && named[0].material) || policy.material || '') + (policy.hypoallergenic ? (s.lang === 'hi' ? ' (हाइपोएलर्जेनिक के रूप में लिस्टेड)' : ' (listed as hypoallergenic)') : ''))});
  else if (q.asks.material && !q.asks.weight) msgs.push({type: 'text', text: T.material((named[0] && named[0].material) || policy.material || '', policy.materialNote || '')});
  if (q.asks.delivery) msgs.push({type: 'text', text: T.delivery(policy.shippingLong || '', policy.dispatchNote || '')});
  if (q.asks.returns) { msgs.push({type: 'text', text: T.returns(policy.exchangeShort || '7-day exchange')}); msgs.push({type: 'link', href: 'refund.html', label: T.returns_link}); }
  if (q.asks.stock && named.length && !q.compare) named.forEach(p => msgs.push({type: 'text', text: p.inStock ? T.stock_yes(p.name) : T.stock_no(p.name)}));
  const factOnly = msgs.length && !q.budget && !q.colours.length && !q.outfits.length && !q.occasion && !q.look && !q.gift && !q.compare && !q.more && !q.cheaper && !q.category;
  if (factOnly) return done();

  // ----- Compare -----
  if (q.compare || (s.flow === 'compare' && named.length)) {
    s.flow = 'compare';
    for (const p of named) if (!s.compare.includes(p.id)) s.compare.push(p.id);
    if (s.compare.length > 2) s.compare = s.compare.slice(-2);
    if (s.compare.length < 2 && named.length === 0 && s.shown.length >= 2 && /\b(these|them|inhe|in dono|dono)\b|इन/.test(text.toLowerCase())) s.compare = s.shown.slice(0, 2);
    if (s.compare.length === 2) return compareReply(s, catalog, T, msgs, done);
    if (!s.asked.includes('compare')) s.asked.push('compare');
    msgs.push({type: 'text', text: s.compare.length ? T.pick_second(catalog.find(p => p.id === s.compare[0]).name) : T.ask_compare});
    return done(compareChips(s, catalog));
  }

  // ----- Fold this message into the session (follow-ups refine, they don't reset) -----
  const before = JSON.stringify([s.tones, s.colours, s.outfits, s.occasion, s.look, s.category, s.form, s.min, s.max, s.recipient]);
  if (q.colours.length) s.colours = q.colours;
  if (q.tones.length) s.tones = q.tones;
  if (q.outfits.length) s.outfits = q.outfits;
  if (q.occasion) s.occasion = q.occasion;
  if (q.look) s.look = q.look;
  if (q.category) { if (q.category !== s.category) s.form = null; s.category = q.category; }
  if (q.form) s.form = q.form;
  if (q.budget) { s.min = q.budget.min ?? null; s.max = q.budget.max ?? null; }
  if (q.gift) s.flow = 'gift';
  if (q.recipient) s.recipient = q.recipient;
  if (q.cheaper) {
    const shownPrices = s.shown.map(id => catalog.find(p => p.id === id)).filter(Boolean).map(p => p.price);
    const floor = shownPrices.length ? Math.min(...shownPrices) : null;
    const cheapest = Math.min(...catalog.filter(p => eligible(p, s, {ignoreBudget: true})).map(p => p.price));
    if (floor != null && floor <= cheapest) { msgs.push({type: 'text', text: T.cheaper_none(money(floor))}); return done(); }
    if (floor != null) { s.max = floor - 1; s.min = null; }
  }
  const changed = JSON.stringify([s.tones, s.colours, s.outfits, s.occasion, s.look, s.category, s.form, s.min, s.max, s.recipient]) !== before;
  if (!s.flow) s.flow = 'outfit';

  // Nothing usable in the message at all.
  const knowsSomething = s.tones.length || s.colours.length || s.outfits.length || s.occasion || s.look || s.category || s.max != null || s.min != null || s.recipient || s.flow === 'gift';
  if (!knowsSomething) {
    if (msgs.length) return done();
    if (!s.asked.includes('outfit')) { s.asked.push('outfit'); msgs.push({type: 'text', text: T.ask_outfit}); return done(startChips(s.lang)); }
    msgs.push({type: 'text', text: T.unknown}); return done(startChips(s.lang));
  }
  // Gift with no budget: one question, once. The answer changes every pick.
  if (s.flow === 'gift' && s.max == null && s.min == null && !s.asked.includes('gift_budget')) {
    s.asked.push('gift_budget'); msgs.push({type: 'text', text: T.ask_gift_budget}); return done(budgetChips(s, T, catalog));
  }

  // ----- Pick -----
  const exclude = q.more && !changed ? s.shown : [];
  const pool = catalog.filter(p => eligible(p, s) && !exclude.includes(p.id));
  if (!pool.length) {
    if (q.more && !changed && catalog.some(p => eligible(p, s))) { msgs.push({type: 'text', text: T.none_left}); return done(); }
    return noMatch(s, catalog, T, msgs, done);
  }
  const ranked = pool.map(p => ({p, ...score(p, s)})).sort((a, b) => b.pts - a.pts || a.p.price - b.p.price);
  const picks = ranked.slice(0, MAX_PICKS);
  s.shown = (q.more && !changed ? [...s.shown] : []).concat(picks.map(r => r.p.id));
  const note = s.max != null && s.min == null ? T.budget_note(money(s.max)) : s.min != null && s.max != null ? T.range_note(money(s.min), money(s.max)) : '';
  msgs.push({type: 'text', text: introFor(s, s.lang, note)});
  msgs.push({type: 'picks', items: picks.map(r => ({id: r.p.id, reason: reasonFor(r.p, r.why, s, s.lang)}))});
  return done();
}

function noMatch(s, catalog, T, msgs, done) {
  const W = WORD[s.lang];
  const what = describe(s, s.lang);
  const b = budgetPhrase(s, s.lang);
  msgs.push({type: 'text', text: T.no_match(what, b)});
  const chips = [];
  // Closest piece that keeps the style but breaks the budget: named honestly, not slipped into the picks.
  const overBudget = catalog.filter(p => eligible(p, s, {ignoreBudget: true})).map(p => ({p, ...score(p, s)}))
    .filter(r => s.look ? r.p.look === s.look || Math.abs(LOOK_RANK[r.p.look] - LOOK_RANK[s.look]) === 0 : true)
    .sort((a, b) => Math.abs(a.p.price - (s.max ?? s.min)) - Math.abs(b.p.price - (s.max ?? s.min)));
  if (overBudget.length && (s.max != null || s.min != null)) {
    const c = overBudget[0].p;
    msgs.push({type: 'text', text: T.closest(c.name, money(c.price))});
    if (s.max != null && c.price > s.max) chips.push({label: T.flex_budget(money(c.price)), text: s.lang === 'hi' ? `${money(c.price)} तक` : s.lang === 'hl' ? `${money(c.price)} tak` : `up to ${money(c.price)}`});
  }
  const styleFree = catalog.filter(p => p.inStock && (s.max == null || p.price <= s.max) && (s.min == null || p.price >= s.min));
  if (styleFree.length && (s.look || s.category)) chips.push({label: T.flex_style, action: 'relax-style'});
  if (s.category && catalog.some(p => p.inStock && p.category !== s.category && (s.max == null || p.price <= s.max))) {
    const other = s.category === 'Earrings' ? 'Necklaces' : 'Earrings';
    chips.push({label: T.flex_cat(W.cat[other]), action: 'relax-category'});
  }
  msgs.push({type: 'text', text: T.flex});
  return done(chips.concat([{label: T.chips.reset, text: 'start over'}]));
}

function compareReply(s, catalog, T, msgs, done) {
  const [a, b] = s.compare.map(id => catalog.find(p => p.id === id));
  if (!a || !b) { s.compare = []; msgs.push({type: 'text', text: T.ask_compare}); return done(compareChips(s, catalog)); }
  msgs.push({type: 'compare', a: a.id, b: b.id, text: tradeOff(a, b, s.lang)});
  s.shown = [a.id, b.id];
  s.compare = [];
  return done();
}

export function tradeOff(a, b, lang = 'en') {
  const diff = Math.abs(a.price - b.price);
  const cheaper = a.price <= b.price ? a : b;
  const quiet = LOOK_RANK[a.look] <= LOOK_RANK[b.look] ? a : b, loud = quiet === a ? b : a;
  const sameLook = a.look === b.look;
  const col = p => p.tones.filter(t => t !== 'clear' && t !== 'pearl');
  const lines = [];
  if (lang === 'hi') {
    if (!sameLook) lines.push(`${quiet.name} ज़्यादा हल्का और रोज़ पहनने लायक है; ${loud.name} ज़्यादा ध्यान खींचता है, ख़ास मौकों के लिए।`);
    else lines.push(`दोनों का लुक एक जैसा ${WORD.hi.look[a.look] || 'संतुलित'} है, फ़र्क डिज़ाइन में है।`);
    if (a.form !== b.form) { const st = a.form === 'stud' ? a : b.form === 'stud' ? b : null; if (st) lines.push(`${st.name} कान से सटा रहता है; दूसरा नीचे लटकता है और हिलता है।`); }
    if (col(a).length !== col(b).length) { const g = col(a).length ? b : a, c = g === a ? b : a; lines.push(`${g.name} सादा पॉलिश्ड है, हर रंग के साथ चलेगा; ${c.name} में रंगीन स्टोन है, कपड़ों से मिलाना होगा।`); }
    lines.push(diff ? `${cheaper.name} ${money(diff)} सस्ता है।` : 'दोनों का दाम बराबर है।');
    if (!sameLook) lines.push(`रोज़ के लिए ${quiet.name}; एक बड़े मौके के लिए ${loud.name}।`);
    else if (col(a).length !== col(b).length) { const g = col(a).length ? b : a, c = g === a ? b : a; lines.push(`हर कपड़े के लिए एक जोड़ी चाहिए तो ${g.name}; रंग पसंद है तो ${c.name}।`); }
    else lines.push(`जो डिज़ाइन ज़्यादा पसंद हो वो लें; ${cheaper.name} बजट पर हल्का है।`);
  } else if (lang === 'hl') {
    if (!sameLook) lines.push(`${quiet.name} zyada halka hai, roz pehen sakte ho; ${loud.name} zyada dhyaan kheenchta hai, khaas mauke ke liye.`);
    else lines.push(`Dono ka look ek jaisa hai, farak design me hai.`);
    if (a.form !== b.form) { const st = a.form === 'stud' ? a : b.form === 'stud' ? b : null; if (st) lines.push(`${st.name} kaan se chipka rehta hai; doosra latakta hai aur move karta hai.`); }
    if (col(a).length !== col(b).length) { const g = col(a).length ? b : a, c = g === a ? b : a; lines.push(`${g.name} plain polished hai, har rang ke saath chalega; ${c.name} me coloured stone hai, outfit se match karna padega.`); }
    lines.push(diff ? `${cheaper.name} ${money(diff)} sasta hai.` : 'Dono ka price same hai.');
    if (!sameLook) lines.push(`Roz ke liye ${quiet.name}; ek bade occasion ke liye ${loud.name}.`);
    else if (col(a).length !== col(b).length) { const g = col(a).length ? b : a, c = g === a ? b : a; lines.push(`Har outfit ke liye ek pair chahiye to ${g.name}; rang pasand hai to ${c.name}.`); }
    else lines.push(`Jo design zyada pasand ho wo lo; ${cheaper.name} budget pe halka hai.`);
  } else {
    if (!sameLook) lines.push(`${quiet.name} is the quieter, wear-it-weekly choice; ${loud.name} makes more of a statement and earns its place at bigger occasions.`);
    else lines.push(`Both sit at the same level of drama, so this is about design rather than volume.`);
    if (a.form !== b.form) { const st = a.form === 'stud' ? a : b.form === 'stud' ? b : null; if (st) lines.push(`${st.name} sits close to the ear; the other hangs and moves when you do.`); }
    if (col(a).length !== col(b).length) { const g = col(a).length ? b : a, c = g === a ? b : a; lines.push(`${g.name} is plain polished metal, so it goes with any outfit; ${c.name} has a coloured stone you'll want to match to what you wear.`); }
    lines.push(diff ? `${cheaper.name} costs ${money(diff)} less.` : 'They cost the same.');
    if (!sameLook) lines.push(`Pick ${quiet.name} if you'll reach for it often; pick ${loud.name} for one big day.`);
    else if (col(a).length !== col(b).length) { const g = col(a).length ? b : a, c = g === a ? b : a; lines.push(`Pick ${g.name} if you want one pair for everything; pick ${c.name} if you love the colour.`); }
    else lines.push(`Go with the design you like more; ${cheaper.name} is the easier spend.`);
  }
  return lines.join(' ');
}

// ---------- Chips ----------
export function startChips(lang = 'en') {
  const t = {en: ['Match my outfit', 'Find a gift', 'Compare two pieces'], hl: ['Outfit se match karo', 'Gift dhoondo', 'Do pieces compare karo'], hi: ['आउटफ़िट से मिलाओ', 'गिफ्ट ढूँढो', 'दो पीस की तुलना']}[lang];
  return [{label: t[0], action: 'start', value: 'outfit'}, {label: t[1], action: 'start', value: 'gift'}, {label: t[2], action: 'start', value: 'compare'}];
}
function budgetChips(s, T, catalog) {
  const prices = catalog.filter(p => p.inStock).map(p => p.price);
  if (!prices.length) return [];
  const lo = Math.min(...prices);
  const steps = [lo + 10000, lo + 30000, lo + 70000].map(v => Math.ceil(v / 50000) * 50000);
  return [...new Set(steps)].map(v => ({label: WORD[s.lang].under(money(v)), text: s.lang === 'en' ? `under ${money(v)}` : s.lang === 'hl' ? `${money(v)} tak` : `${money(v)} तक`}));
}
function compareChips(s, catalog) {
  return catalog.filter(p => p.inStock && !s.compare.includes(p.id)).map(p => ({label: p.name.replace(/^The /, ''), action: 'compare-pick', value: String(p.id)}));
}
function followChips(s, T) {
  const c = [];
  if (!s.shown.length) return c;
  if (s.look !== 'subtle') c.push({label: T.chips.subtle, text: s.lang === 'hi' ? 'थोड़ा और हल्का' : s.lang === 'hl' ? 'thoda aur halka' : 'something more subtle'});
  if (s.look !== 'statement') c.push({label: T.chips.bold, text: s.lang === 'hi' ? 'थोड़ा बोल्ड' : s.lang === 'hl' ? 'thoda bold' : 'something bolder'});
  c.push({label: T.chips.more, text: s.lang === 'hi' ? 'और दिखाओ' : s.lang === 'hl' ? 'aur dikhao' : 'more options'});
  if (s.shown.length >= 2 && s.flow !== 'compare') c.push({label: T.chips.compare, action: 'compare-shown'});
  c.push({label: T.chips.reset, text: 'start over'});
  return c;
}
