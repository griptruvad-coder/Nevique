// Optional `mrp` (integer paise): the original price. When it is higher than `price`, the site shows it struck through with the % off.
// Only set an original price the piece is genuinely sold at or labelled with — an invented "was" price is misleading under Indian consumer law.
// `price` here is what customers are charged: seed() copies it to the database, so change prices in this file.
// New Year offer (owner's price list, 31 Dec 2026): 30% off all necklaces. To end it, set `price` back to `mrp`, delete `mrp`, and empty offerStrip in site.config.mjs.
// Every piece: stainless steel with an anti-tarnish polished finish (not precious metal), hypoallergenic per the owner. Override `material` per piece if one differs.
// TODO(owner): ids 12–44 are NEVIQUE's own photographed pieces; names, prices and materials are placeholders to confirm.
// Ids 0–11 (stock-photo samples) were retired in Dec 2026; seed() deactivates any product row not listed here.
export const catalogue = [
  {
    "id": 12,
    "form": "stud",
    "look": "statement",
    "tones": [],
    "feature": {"en":"a five-petal polished bloom","hl":"paanch petals wala polished phool","hi":"पाँच पंखुड़ियों वाला चमकदार फूल"},
    "name": "The Petal Bloom Studs",
    "category": "Earrings",
    "price": 129900,
    "image": "nv-petal",
    "gallery": [
      "nv-petal",
      "nv-petal-model",
      "nv-petal-look",
      "nv-petal-box"
    ],
    "label": "THE NEVIQUE EDIT",
    "tagline": "Elegance in full bloom.",
    "description": "Five beautifully curved petals come together in a luminous floral silhouette. The polished surface reflects light across each petal, bringing a touch of romance to modern dressing.",
    "styleWith": "A silk saree, floral dress or an elegant evening outfit.",
    "slug": "petal-bloom-studs",
    "finish": "Warm tone",
    "occasions": [
      "party",
      "festive",
      "wedding"
    ],
    "stock": 20,
    "sku": "NV-ER-013",
    "badge": "Signature"
  },
  {
    "id": 13,
    "form": "stud",
    "look": "statement",
    "tones": [],
    "feature": {"en":"a rippled disc, half polished, half hammered","hl":"aadha polished, aadha hammered disc","hi":"आधी चमकदार, आधी हैमर्ड डिस्क"},
    "name": "The Molten Disc Studs",
    "category": "Earrings",
    "price": 149900,
    "image": "nv-disc",
    "gallery": [
      "nv-disc",
      "nv-disc-model",
      "nv-disc-look",
      "nv-disc-box"
    ],
    "label": "THE NEVIQUE EDIT",
    "tagline": "Wear a little work of art.",
    "description": "An expressive disc silhouette with contrasting polished and textured surfaces. Inspired by the organic appearance of molten metal, these earrings turn simplicity into something extraordinary.",
    "styleWith": "Neutral tailoring, monochrome outfits and clean necklines.",
    "slug": "molten-disc-studs",
    "finish": "Warm tone",
    "occasions": [
      "daily",
      "office",
      "party"
    ],
    "stock": 20,
    "sku": "NV-ER-014",
    "badge": "Signature"
  },
  {
    "id": 14,
    "form": "stud",
    "look": "balanced",
    "tones": [],
    "feature": {"en":"two plump polished domes","hl":"do chikne domes","hi":"दो चिकने डोम"},
    "name": "The Twin Dome Studs",
    "category": "Earrings",
    "price": 119900,
    "image": "nv-dome",
    "gallery": [
      "nv-dome",
      "nv-dome-model",
      "nv-dome-look",
      "nv-dome-box"
    ],
    "label": "THE NEVIQUE EDIT",
    "tagline": "Double the dimension.",
    "description": "Two rounded, polished forms create a bold yet beautifully balanced silhouette. A contemporary statement for days when your jewellery deserves to do the talking.",
    "styleWith": "Oversized shirts, structured blazers and minimal accessories.",
    "slug": "twin-dome-studs",
    "finish": "Warm tone",
    "occasions": [
      "daily",
      "office",
      "party"
    ],
    "stock": 20,
    "sku": "NV-ER-015",
    "badge": "New in"
  },
  {
    "id": 15,
    "form": "drop",
    "look": "statement",
    "tones": [],
    "feature": {"en":"a rounded tab with a swinging frame","hl":"gol tab ke neeche jhoolta frame","hi":"गोल टैब के नीचे झूलता फ्रेम"},
    "name": "The Doorknocker Drops",
    "category": "Earrings",
    "price": 159900,
    "image": "nv-knocker",
    "gallery": [
      "nv-knocker",
      "nv-knocker-model",
      "nv-knocker-look",
      "nv-knocker-box"
    ],
    "label": "THE NEVIQUE EDIT",
    "tagline": "Made to make an entrance.",
    "description": "A sculptural frame suspended from a rounded polished top creates an expressive silhouette with graceful movement. A modern interpretation of vintage statement jewellery.",
    "styleWith": "An off-shoulder dress, sleek bun or evening saree.",
    "slug": "doorknocker-drops",
    "finish": "Warm tone",
    "occasions": [
      "party",
      "festive",
      "wedding"
    ],
    "stock": 20,
    "sku": "NV-ER-016",
    "badge": "Signature"
  },
  {
    "id": 16,
    "form": "stud",
    "look": "subtle",
    "tones": [],
    "feature": {"en":"a small puffed heart","hl":"chhota sa phoola hua heart","hi":"छोटा सा फूला हुआ हार्ट"},
    "name": "The Puffed Heart Studs",
    "category": "Earrings",
    "price": 99900,
    "image": "nv-heart",
    "gallery": [
      "nv-heart",
      "nv-heart-model",
      "nv-heart-look",
      "nv-heart-box"
    ],
    "label": "THE NEVIQUE EDIT",
    "tagline": "A little love, just for you.",
    "description": "Soft curves and a dimensional heart silhouette meet a radiant polished finish. Playful, romantic and unmistakably charming — a beautiful reminder that love begins with yourself.",
    "styleWith": "A casual dress, soft knits or your favourite date-night outfit.",
    "slug": "puffed-heart-studs",
    "finish": "Warm tone",
    "occasions": [
      "daily",
      "office",
      "party"
    ],
    "stock": 20,
    "sku": "NV-ER-017",
    "badge": "New in"
  },
  {
    "id": 17,
    "form": "stud",
    "look": "balanced",
    "tones": [],
    "feature": {"en":"a hand-hammered rectangle","hl":"hammered texture wala rectangle","hi":"हैमर्ड टेक्सचर वाला रेक्टैंगल"},
    "name": "The Hammered Leaf Studs",
    "category": "Earrings",
    "price": 139900,
    "image": "nv-crumple",
    "gallery": [
      "nv-crumple",
      "nv-crumple-model",
      "nv-crumple-look",
      "nv-crumple-box"
    ],
    "label": "THE NEVIQUE EDIT",
    "tagline": "Beauty beyond perfection.",
    "description": "An organic silhouette with irregular edges and a beautifully textured surface. These expressive studs celebrate the beauty of unexpected details and individuality.",
    "styleWith": "Earthy tones, linen co-ords and minimalist evening wear.",
    "slug": "hammered-leaf-studs",
    "finish": "Warm tone",
    "occasions": [
      "daily",
      "party",
      "festive"
    ],
    "stock": 20,
    "sku": "NV-ER-018",
    "badge": "New in"
  },
  {
    "id": 18,
    "form": "drop",
    "look": "statement",
    "tones": ["aqua"],
    "feature": {"en":"a hoop of aqua crystals and a mint blossom","hl":"aqua crystals aur mint phool wala hoop","hi":"एक्वा क्रिस्टल और मिंट फूल वाला हूप"},
    "name": "The Aqua Garden Drops",
    "category": "Earrings",
    "price": 149900,
    "image": "nv-teal-circle",
    "gallery": [
      "nv-teal-circle",
      "nv-teal-circle-model",
      "nv-teal-circle-look",
      "nv-teal-circle-box"
    ],
    "label": "THE NEVIQUE EDIT",
    "tagline": "A garden in full bloom.",
    "description": "A hammered hoop set with faceted aqua crystals, sparkling stones and a soft mint blossom, hung from a round crystal stud.",
    "styleWith": "A white kurta, a linen dress or a pastel saree.",
    "slug": "aqua-garden-drops",
    "finish": "Warm tone",
    "occasions": [
      "party",
      "festive",
      "wedding"
    ],
    "stock": 20,
    "sku": "NV-ER-019",
    "badge": "Signature",
    "material": "Stainless steel, anti-tarnish polished finish with glass crystal and enamel accents"
  },
  {
    "id": 19,
    "form": "drop",
    "look": "statement",
    "tones": ["pearl"],
    "feature": {"en":"an open-wire flower with a pearl and trailing chains","hl":"pearl wala open-wire phool aur latakti chains","hi":"मोती वाला ओपन-वायर फूल और लटकती चेन"},
    "name": "The Filigree Bloom Drops",
    "category": "Earrings",
    "price": 179900,
    "image": "nv-filigree",
    "gallery": [
      "nv-filigree",
      "nv-filigree-model",
      "nv-filigree-look",
      "nv-filigree-box"
    ],
    "label": "THE NEVIQUE EDIT",
    "tagline": "Light as a petal, impossible to miss.",
    "description": "An open-wire flower with a pearl centre, trailing two fine chains of smaller blossoms that move as you do.",
    "styleWith": "Hair swept up, a bare neckline and a festive drape.",
    "slug": "filigree-bloom-drops",
    "finish": "Warm tone",
    "occasions": [
      "festive",
      "wedding",
      "party"
    ],
    "stock": 20,
    "sku": "NV-ER-020",
    "badge": "Signature",
    "material": "Stainless steel, anti-tarnish polished finish"
  },
  {
    "id": 20,
    "form": "drop",
    "look": "statement",
    "tones": ["green"],
    "feature": {"en":"a faceted green crystal heart under a heart frame","hl":"frame ke neeche faceted green crystal heart","hi":"फ्रेम के नीचे हरा क्रिस्टल हार्ट"},
    "name": "The Emerald Heart Drops",
    "category": "Earrings",
    "price": 139900,
    "image": "nv-green-heart",
    "gallery": [
      "nv-green-heart",
      "nv-green-heart-model",
      "nv-green-heart-look",
      "nv-green-heart-box"
    ],
    "label": "THE NEVIQUE EDIT",
    "tagline": "A little romance in green.",
    "description": "An open heart with a green crystal butterfly, a shell-finish flower and a tiny pearl, finished with a faceted green crystal heart.",
    "styleWith": "Ivory, black or deep green, worn with your hair tucked back.",
    "slug": "emerald-heart-drops",
    "finish": "Warm tone",
    "occasions": [
      "party",
      "festive",
      "wedding"
    ],
    "stock": 20,
    "sku": "NV-ER-021",
    "badge": "New in",
    "material": "Stainless steel, anti-tarnish polished finish with glass crystal and enamel accents"
  },
  {
    "id": 21,
    "form": "drop",
    "look": "balanced",
    "tones": ["aqua","pearl"],
    "feature": {"en":"an aqua crystal stud with pearl leaves and small blossoms","hl":"aqua crystal stud, pearl leaves aur chhote phool","hi":"एक्वा क्रिस्टल, मोती जैसी पत्तियाँ और छोटे फूल"},
    "name": "The Aqua Petal Drops",
    "category": "Earrings",
    "price": 129900,
    "image": "nv-teal-square",
    "gallery": [
      "nv-teal-square",
      "nv-teal-square-model",
      "nv-teal-square-look",
      "nv-teal-square-box"
    ],
    "label": "THE NEVIQUE EDIT",
    "tagline": "Spring, in three tiers.",
    "description": "A cushion-cut aqua crystal stud above pearl-finish leaves, a shimmering shell flower and a matte mint blossom.",
    "styleWith": "Pastels, florals and a low bun.",
    "slug": "aqua-petal-drops",
    "finish": "Warm tone",
    "occasions": [
      "daily",
      "party",
      "festive"
    ],
    "stock": 20,
    "sku": "NV-ER-022",
    "badge": "New in",
    "material": "Stainless steel, anti-tarnish polished finish with glass crystal and enamel accents"
  },
  {
    "id": 22,
    "form": "drop",
    "look": "statement",
    "tones": ["blue"],
    "feature": {"en":"a deep blue crystal heart under a heart frame","hl":"frame ke neeche gehra neela crystal heart","hi":"फ्रेम के नीचे गहरा नीला क्रिस्टल हार्ट"},
    "name": "The Sapphire Heart Drops",
    "category": "Earrings",
    "price": 139900,
    "image": "nv-blue-heart",
    "gallery": [
      "nv-blue-heart",
      "nv-blue-heart-model",
      "nv-blue-heart-look",
      "nv-blue-heart-box"
    ],
    "label": "THE NEVIQUE EDIT",
    "tagline": "Deep blue, lightly worn.",
    "description": "An open heart with a blue crystal butterfly, a shell-finish flower and a pearl, finished with a faceted midnight-blue crystal heart.",
    "styleWith": "Navy, white or silver-grey, for evenings out.",
    "slug": "sapphire-heart-drops",
    "finish": "Warm tone",
    "occasions": [
      "party",
      "festive",
      "wedding"
    ],
    "stock": 20,
    "sku": "NV-ER-023",
    "badge": "New in",
    "material": "Stainless steel, anti-tarnish polished finish with glass crystal and enamel accents"
  },
  {
    "id": 23,
    "form": "drop",
    "look": "subtle",
    "tones": ["clear"],
    "feature": {"en":"a slender vine with a small sparkling bow","hl":"patli bel aur chhota chamakta bow","hi":"पतली बेल और छोटा चमकता बो"},
    "name": "The Blossom Vine Drops",
    "category": "Earrings",
    "price": 119900,
    "image": "nv-cz-vine",
    "gallery": [
      "nv-cz-vine",
      "nv-cz-vine-model",
      "nv-cz-vine-look",
      "nv-cz-vine-box"
    ],
    "label": "THE NEVIQUE EDIT",
    "tagline": "Delicate, with a little sparkle.",
    "description": "A flower stud with a sparkling stone bow, a slender vine and a tiny bezel-set stone at the end.",
    "styleWith": "Office shirts, summer dresses and everyday kurtas.",
    "slug": "blossom-vine-drops",
    "finish": "Warm tone",
    "occasions": [
      "daily",
      "office",
      "party"
    ],
    "stock": 20,
    "sku": "NV-ER-024",
    "badge": "New in",
    "material": "Stainless steel, anti-tarnish polished finish"
  },
  {
    "id": 24,
    "form": "drop",
    "look": "statement",
    "tones": ["pearl"],
    "feature": {"en":"two brushed flowers with pearl centres","hl":"pearl centre wale do brushed phool","hi":"मोती वाले दो ब्रश्ड फूल"},
    "name": "The Pearl Petal Drops",
    "category": "Earrings",
    "price": 169900,
    "image": "nv-matte-flower",
    "gallery": [
      "nv-matte-flower",
      "nv-matte-flower-model",
      "nv-matte-flower-look",
      "nv-matte-flower-box"
    ],
    "label": "THE NEVIQUE EDIT",
    "tagline": "The flower that steals the room.",
    "description": "Two soft-brushed flowers, each with a pearl centre, one small and one large, for a bold floral statement.",
    "styleWith": "A solid colour outfit and nothing else at the neck.",
    "slug": "pearl-petal-drops",
    "finish": "Warm tone",
    "occasions": [
      "party",
      "festive",
      "wedding"
    ],
    "stock": 20,
    "sku": "NV-ER-025",
    "badge": "Signature",
    "material": "Stainless steel, anti-tarnish polished finish"
  },
  {
    "id": 25,
    "form": "drop",
    "look": "balanced",
    "tones": ["clear"],
    "feature": {"en":"an open teardrop with three swinging tassels","hl":"teen jhoolte tassels wala open teardrop","hi":"तीन झूलते टैसल वाला टियरड्रॉप"},
    "name": "The Teardrop Chandelier",
    "category": "Earrings",
    "price": 129900,
    "image": "nv-chandelier",
    "gallery": [
      "nv-chandelier",
      "nv-chandelier-model",
      "nv-chandelier-look",
      "nv-chandelier-box"
    ],
    "label": "THE NEVIQUE EDIT",
    "tagline": "Movement in every step.",
    "description": "An open teardrop frame with a sparkling stone at its heart and three wavy tassels that swing as you move.",
    "styleWith": "Lehengas, sarees and festive suits.",
    "slug": "teardrop-chandelier",
    "finish": "Warm tone",
    "occasions": [
      "festive",
      "wedding",
      "party"
    ],
    "stock": 20,
    "sku": "NV-ER-026",
    "badge": "Signature",
    "material": "Stainless steel, anti-tarnish polished finish"
  },
  {
    "id": 26,
    "form": "drop",
    "look": "balanced",
    "tones": ["clear"],
    "feature": {"en":"a cut-out branch of leaves with one sparkling stone","hl":"pattiyon ki daali aur ek chamakta stone","hi":"पत्तियों की डाली और एक चमकता स्टोन"},
    "name": "The Blossom Branch Drops",
    "category": "Earrings",
    "price": 119900,
    "image": "nv-leaf-branch",
    "gallery": [
      "nv-leaf-branch",
      "nv-leaf-branch-model",
      "nv-leaf-branch-look",
      "nv-leaf-branch-box"
    ],
    "label": "THE NEVIQUE EDIT",
    "tagline": "A branch from a secret garden.",
    "description": "A cut-out branch of leaves with a small flower and a sparkling pear-cut stone, hung below a round stud and textured beads.",
    "styleWith": "Earthy tones, cotton sarees and weekend dresses.",
    "slug": "blossom-branch-drops",
    "finish": "Warm tone",
    "occasions": [
      "daily",
      "party",
      "festive"
    ],
    "stock": 20,
    "sku": "NV-ER-027",
    "badge": "New in",
    "material": "Stainless steel, anti-tarnish polished finish"
  },
  {
    "id": 27,
    "form": "pendant",
    "look": "subtle",
    "tones": ["red"],
    "feature": {"en":"a small ruby-red stone heart on a fine chain","hl":"patli chain pe chhota ruby-red heart","hi":"पतली चेन पर छोटा रूबी-लाल हार्ट"},
    "name": "The Ruby Heart Pendant",
    "category": "Necklaces",
    "price": 55900,
    "mrp": 79900,
    "image": "nv-red-heart",
    "gallery": [
      "nv-red-heart",
      "nv-red-heart-model",
      "nv-red-heart-look",
      "nv-red-heart-full",
      "nv-red-heart-box"
    ],
    "label": "THE NEVIQUE EDIT",
    "tagline": "A small heart that says a lot.",
    "description": "A faceted ruby-red stone heart on a fine polished chain, with an extender so it sits just where you like it.",
    "styleWith": "Open necklines, everyday tees and date-night dresses.",
    "slug": "ruby-heart-pendant",
    "finish": "Warm tone",
    "occasions": [
      "daily",
      "office",
      "party"
    ],
    "stock": 20,
    "sku": "NV-NK-028",
    "badge": "Signature",
    "material": "Stainless steel, anti-tarnish polished finish"
  },
  {
    "id": 28,
    "form": "pendant",
    "look": "statement",
    "tones": ["pearl", "clear"],
    "feature": {"en":"a mother-of-pearl butterfly over a rose, ringed with crystals","hl":"gulab ke upar seep jaisi titli, chaaron taraf crystals","hi":"गुलाब के ऊपर सीप जैसी तितली, चारों ओर क्रिस्टल"},
    "name": "The Butterfly Rose Pendant",
    "category": "Necklaces",
    "price": 97900,
    "mrp": 139900,
    "image": "nv-butterfly-rose",
    "gallery": [
      "nv-butterfly-rose",
      "nv-butterfly-rose-model",
      "nv-butterfly-rose-look",
      "nv-butterfly-rose-full"
    ],
    "label": "THE NEVIQUE EDIT",
    "tagline": "Where the garden comes to rest.",
    "description": "A pearly white butterfly sits at the top of an open ring set with four sparkling crystals, with a sculpted rose at its base. It hangs from a bold paperclip-link chain with an extender.",
    "styleWith": "Pastel kurtas, summer dresses and a crisp white shirt.",
    "slug": "butterfly-rose-pendant",
    "finish": "Warm tone",
    "occasions": [
      "daily",
      "party",
      "festive"
    ],
    "stock": 20,
    "sku": "NV-NK-029",
    "badge": "New in",
    "material": "Stainless steel, anti-tarnish polished finish"
  },
  {
    "id": 29,
    "form": "pendant",
    "look": "subtle",
    "tones": ["green"],
    "feature": {"en":"a glossy green heart framed in a polished rim on a beaded chain","hl":"frame mein chamakta hara heart, beads wali chain","hi":"फ्रेम में चमकता हरा हार्ट, मोतियों वाली चेन"},
    "name": "The Evergreen Heart Pendant",
    "category": "Necklaces",
    "price": 90900,
    "mrp": 129900,
    "image": "nv-green-pendant",
    "gallery": [
      "nv-green-pendant",
      "nv-green-pendant-model",
      "nv-green-pendant-look",
      "nv-green-pendant-close"
    ],
    "label": "THE NEVIQUE EDIT",
    "tagline": "Keep it close. Keep it green.",
    "description": "A smooth, glossy green heart in a clean polished frame, hung on a fine snake chain dotted with tiny polished beads. Comes with an extender so you can set the length.",
    "styleWith": "White tees, ivory sarees and festive greens.",
    "slug": "evergreen-heart-pendant",
    "finish": "Warm tone",
    "occasions": [
      "daily",
      "office",
      "festive"
    ],
    "stock": 20,
    "sku": "NV-NK-030",
    "badge": "New in",
    "material": "Stainless steel, anti-tarnish polished finish"
  },
  {
    "id": 30,
    "form": "pendant",
    "look": "statement",
    "tones": [
      "clear"
    ],
    "feature": {
      "en": "two crystal tulips on a slider chain",
      "hl": "slider chain ke dono siron pe crystal tulip",
      "hi": "स्लाइडर चेन के दोनों सिरों पर क्रिस्टल ट्यूलिप"
    },
    "name": "The Tulip Lariat",
    "category": "Necklaces",
    "price": 76900,
    "mrp": 109900,
    "image": "nv-lariat",
    "gallery": [
      "nv-lariat",
      "nv-lariat-model",
      "nv-lariat-look",
      "nv-lariat-close"
    ],
    "label": "THE NEVIQUE EDIT",
    "tagline": "Slide it, style it, make it yours.",
    "description": "A liquid snake chain that slips through a small slider and falls into two uneven tails, each ending in a crystal tulip. The back closes with an extender.",
    "styleWith": "Deep necklines, an open-back dress or a plain silk saree.",
    "slug": "tulip-lariat",
    "finish": "Warm tone",
    "occasions": [
      "party",
      "festive",
      "wedding"
    ],
    "stock": 20,
    "sku": "NV-NK-031",
    "badge": "Signature",
    "material": "Stainless steel, anti-tarnish polished finish with crystal accents"
  },
  {
    "id": 31,
    "form": "pendant",
    "look": "statement",
    "tones": [
      "clear"
    ],
    "feature": {
      "en": "polished discs and tiny crystals along the chain",
      "hl": "poori chain pe chamakti discs aur chhote crystals",
      "hi": "पूरी चेन पर चमकती डिस्क और छोटे क्रिस्टल"
    },
    "name": "The Sunlit Coin Necklace",
    "category": "Necklaces",
    "price": 83900,
    "mrp": 119900,
    "image": "nv-coin",
    "gallery": [
      "nv-coin",
      "nv-coin-model",
      "nv-coin-look",
      "nv-coin-close"
    ],
    "label": "THE NEVIQUE EDIT",
    "tagline": "Catches the light from every side.",
    "description": "Six mirror-polished discs, growing larger towards the centre, alternate with tiny bezel-set crystals along a fine beaded chain. Comes with an extender.",
    "styleWith": "A white shirt, a boat-neck blouse or a plain kurta.",
    "slug": "sunlit-coin-necklace",
    "finish": "Warm tone",
    "occasions": [
      "party",
      "festive",
      "wedding"
    ],
    "stock": 20,
    "sku": "NV-NK-032",
    "badge": "Signature",
    "material": "Stainless steel, anti-tarnish polished finish with crystal accents"
  },
  {
    "id": 32,
    "form": "pendant",
    "look": "statement",
    "tones": [
      "red",
      "clear",
      "pearl"
    ],
    "feature": {
      "en": "a red enamel rose inside a sparkling heart",
      "hl": "chamakte heart ke andar laal gulab",
      "hi": "चमकते हार्ट के अंदर लाल गुलाब"
    },
    "name": "The Red Rose Heart Pendant",
    "category": "Necklaces",
    "price": 69900,
    "mrp": 99900,
    "image": "nv-rose",
    "gallery": [
      "nv-rose",
      "nv-rose-model",
      "nv-rose-look",
      "nv-rose-close"
    ],
    "label": "THE NEVIQUE EDIT",
    "tagline": "For the one who loves out loud.",
    "description": "A glossy red enamel rose climbs through an open heart lined with sparkling stones and three little pearl-finish beads, on a polished link chain.",
    "styleWith": "A little black dress, an ivory saree or date-night red.",
    "slug": "red-rose-heart-pendant",
    "finish": "Warm tone",
    "occasions": [
      "party",
      "festive",
      "wedding"
    ],
    "stock": 20,
    "sku": "NV-NK-033",
    "badge": "Signature",
    "material": "Stainless steel, anti-tarnish polished finish with enamel, crystal and pearl-finish accents"
  },
  {
    "id": 33,
    "form": "pendant",
    "look": "statement",
    "tones": [
      "blue",
      "clear"
    ],
    "feature": {
      "en": "a ringed blue planet, a crescent and a butterfly",
      "hl": "neela planet, chaand aur chhoti titli",
      "hi": "नीला ग्रह, चाँद और छोटी तितली"
    },
    "name": "The Starlit Planet Pendant",
    "category": "Necklaces",
    "price": 90900,
    "mrp": 129900,
    "image": "nv-galaxy",
    "gallery": [
      "nv-galaxy",
      "nv-galaxy-model",
      "nv-galaxy-look",
      "nv-galaxy-close"
    ],
    "label": "THE NEVIQUE EDIT",
    "tagline": "Your own small universe.",
    "description": "A deep blue ringed planet, a crescent and a pink-stoned butterfly orbit together beneath a sparkling star.",
    "styleWith": "Navy, black or soft lilac, day or night.",
    "slug": "starlit-planet-pendant",
    "finish": "Warm tone",
    "occasions": [
      "daily",
      "party",
      "festive"
    ],
    "stock": 20,
    "sku": "NV-NK-034",
    "badge": "Signature",
    "material": "Stainless steel, anti-tarnish polished finish with glass and crystal accents"
  },
  {
    "id": 34,
    "form": "pendant",
    "look": "statement",
    "tones": [
      "aqua",
      "pearl"
    ],
    "feature": {
      "en": "a dragonfly on pink and teal enamel",
      "hl": "pink aur teal enamel pe dragonfly",
      "hi": "गुलाबी और टील इनेमल पर ड्रैगनफ्लाई"
    },
    "name": "The Dragonfly Pond Pendant",
    "category": "Necklaces",
    "price": 69900,
    "mrp": 99900,
    "image": "nv-dragonfly",
    "gallery": [
      "nv-dragonfly",
      "nv-dragonfly-model",
      "nv-dragonfly-look",
      "nv-dragonfly-close"
    ],
    "label": "THE NEVIQUE EDIT",
    "tagline": "A quiet pond, painted in enamel.",
    "description": "A sculpted dragonfly rests over a pebble of pink and teal enamel, with a pearl-finish stone, a scatter of crystals and a stone-set bail.",
    "styleWith": "Pastel kurtas, white linen and summer dresses.",
    "slug": "dragonfly-pond-pendant",
    "finish": "Warm tone",
    "occasions": [
      "daily",
      "party",
      "festive"
    ],
    "stock": 20,
    "sku": "NV-NK-035",
    "badge": "New in",
    "material": "Stainless steel, anti-tarnish polished finish with enamel and crystal accents"
  },
  {
    "id": 35,
    "form": "pendant",
    "look": "balanced",
    "tones": [
      "green",
      "red"
    ],
    "feature": {
      "en": "a colour-shifting teardrop crystal",
      "hl": "rang badalta teardrop crystal",
      "hi": "रंग बदलता टियरड्रॉप क्रिस्टल"
    },
    "name": "The Rainbow Drop Pendant",
    "category": "Necklaces",
    "price": 69900,
    "mrp": 99900,
    "image": "nv-rainbow",
    "gallery": [
      "nv-rainbow",
      "nv-rainbow-model",
      "nv-rainbow-look",
      "nv-rainbow-close"
    ],
    "label": "THE NEVIQUE EDIT",
    "tagline": "Every colour, in one drop.",
    "description": "A faceted teardrop crystal that shifts from green to violet to amber as it moves, held in a smooth polished frame.",
    "styleWith": "Black, ivory or any solid colour that lets it shine.",
    "slug": "rainbow-drop-pendant",
    "finish": "Warm tone",
    "occasions": [
      "party",
      "festive",
      "wedding"
    ],
    "stock": 20,
    "sku": "NV-NK-036",
    "badge": "Signature",
    "material": "Stainless steel, anti-tarnish polished finish with glass crystal"
  },
  {
    "id": 36,
    "form": "pendant",
    "look": "balanced",
    "tones": [
      "pearl",
      "clear"
    ],
    "feature": {
      "en": "a shell-finish heart above a ring with one bright crystal",
      "hl": "seep jaise heart ke neeche ring aur bada crystal",
      "hi": "सीप जैसे हार्ट के नीचे रिंग और बड़ा क्रिस्टल"
    },
    "name": "The Heart Halo Pendant",
    "category": "Necklaces",
    "price": 125900,
    "mrp": 179900,
    "image": "nv-orbit",
    "gallery": [
      "nv-orbit",
      "nv-orbit-model",
      "nv-orbit-look",
      "nv-orbit-close"
    ],
    "label": "THE NEVIQUE EDIT",
    "tagline": "A promise, on a chain.",
    "description": "A shell-finish heart holds a double ring, with one large round crystal set at its edge.",
    "styleWith": "Open collars, soft knits and evening dresses.",
    "slug": "heart-halo-pendant",
    "finish": "Warm tone",
    "occasions": [
      "daily",
      "party",
      "festive"
    ],
    "stock": 20,
    "sku": "NV-NK-037",
    "badge": "New in",
    "material": "Stainless steel, anti-tarnish polished finish with shell-finish and crystal accents"
  },
  {
    "id": 37,
    "form": "pendant",
    "look": "balanced",
    "tones": [
      "clear"
    ],
    "feature": {
      "en": "a sparkling V with a large round crystal",
      "hl": "chamakta V aur uske neeche bada round crystal",
      "hi": "चमकता V और उसके नीचे बड़ा गोल क्रिस्टल"
    },
    "name": "The V Solitaire Pendant",
    "category": "Necklaces",
    "price": 76900,
    "mrp": 109900,
    "image": "nv-vsol",
    "gallery": [
      "nv-vsol",
      "nv-vsol-model",
      "nv-vsol-look",
      "nv-vsol-close"
    ],
    "label": "THE NEVIQUE EDIT",
    "tagline": "One letter. One bright stone.",
    "description": "A stone-set V holds a round brilliant-cut crystal in a bold four-prong setting that looks just as good from the side.",
    "styleWith": "A blazer, a V-neck or a cocktail dress.",
    "slug": "v-solitaire-pendant",
    "finish": "Warm tone",
    "occasions": [
      "office",
      "party",
      "wedding"
    ],
    "stock": 20,
    "sku": "NV-NK-038",
    "badge": "New in",
    "material": "Stainless steel, anti-tarnish polished finish with crystal accents"
  },
  {
    "id": 38,
    "form": "pendant",
    "look": "subtle",
    "tones": [
      "green"
    ],
    "feature": {
      "en": "a tiny tulip in deep green crystal",
      "hl": "gehre hare crystal ka chhota tulip",
      "hi": "गहरे हरे क्रिस्टल का छोटा ट्यूलिप"
    },
    "name": "The Green Tulip Pendant",
    "category": "Necklaces",
    "price": 69900,
    "mrp": 99900,
    "image": "nv-tulip",
    "gallery": [
      "nv-tulip",
      "nv-tulip-model",
      "nv-tulip-look",
      "nv-tulip-close"
    ],
    "label": "THE NEVIQUE EDIT",
    "tagline": "Always in season.",
    "description": "A small tulip with a deep green crystal bloom and two crystal leaves, on a fine polished chain.",
    "styleWith": "White shirts, ivory sarees and everyday kurtas.",
    "slug": "green-tulip-pendant",
    "finish": "Warm tone",
    "occasions": [
      "daily",
      "office",
      "festive"
    ],
    "stock": 20,
    "sku": "NV-NK-039",
    "badge": "New in",
    "material": "Stainless steel, anti-tarnish polished finish with glass crystal"
  },
  {
    "id": 39,
    "form": "pendant",
    "look": "subtle",
    "tones": [
      "clear"
    ],
    "feature": {
      "en": "a faceted clear crystal heart on a fine chain",
      "hl": "patli chain pe saaf chamakta crystal heart",
      "hi": "पतली चेन पर साफ़ चमकता क्रिस्टल हार्ट"
    },
    "name": "The Icy Heart Pendant",
    "category": "Necklaces",
    "price": 76900,
    "mrp": 109900,
    "image": "nv-clearheart",
    "gallery": [
      "nv-clearheart",
      "nv-clearheart-model",
      "nv-clearheart-look",
      "nv-clearheart-close"
    ],
    "label": "THE NEVIQUE EDIT",
    "tagline": "Clear about love.",
    "description": "A faceted, crystal-clear heart held by slim prongs, resting directly on a fine chain.",
    "styleWith": "Everyday tees, office shirts and date-night dresses.",
    "slug": "icy-heart-pendant",
    "finish": "Warm tone",
    "occasions": [
      "daily",
      "office",
      "party"
    ],
    "stock": 20,
    "sku": "NV-NK-040",
    "badge": "New in",
    "material": "Stainless steel, anti-tarnish polished finish with crystal"
  },
  {
    "id": 40,
    "form": "pendant",
    "look": "subtle",
    "tones": [],
    "feature": {
      "en": "a smooth open heart on a beaded chain",
      "hl": "beads wali chain pe khula heart",
      "hi": "मोतियों वाली चेन पर खुला हार्ट"
    },
    "name": "The Sculpted Heart Necklace",
    "category": "Necklaces",
    "price": 76900,
    "mrp": 109900,
    "image": "nv-openheart",
    "gallery": [
      "nv-openheart",
      "nv-openheart-model",
      "nv-openheart-look",
      "nv-openheart-close"
    ],
    "label": "THE NEVIQUE EDIT",
    "tagline": "An open heart, always.",
    "description": "A smooth, softly curved heart outline that sits in line with a fine chain dotted with polished beads.",
    "styleWith": "Crew necks, open collars and layered chains.",
    "slug": "sculpted-heart-necklace",
    "finish": "Warm tone",
    "occasions": [
      "daily",
      "office",
      "party"
    ],
    "stock": 20,
    "sku": "NV-NK-041",
    "badge": "New in",
    "material": "Stainless steel, anti-tarnish polished finish"
  },
  {
    "id": 41,
    "form": "pendant",
    "look": "balanced",
    "tones": [
      "clear"
    ],
    "feature": {
      "en": "a polished teardrop with one crystal",
      "hl": "chikna teardrop aur ek crystal",
      "hi": "चिकना टियरड्रॉप और एक क्रिस्टल"
    },
    "name": "The Spark Drop Pendant",
    "category": "Necklaces",
    "price": 111900,
    "mrp": 159900,
    "image": "nv-sparkdrop",
    "gallery": [
      "nv-sparkdrop",
      "nv-sparkdrop-model",
      "nv-sparkdrop-look",
      "nv-sparkdrop-close"
    ],
    "label": "THE NEVIQUE EDIT",
    "tagline": "Polished, with a single spark.",
    "description": "A softly hollowed, mirror-polished teardrop with one round crystal near its base, on a sleek snake chain.",
    "styleWith": "Monochrome outfits, blazers and plain silk.",
    "slug": "spark-drop-pendant",
    "finish": "Warm tone",
    "occasions": [
      "daily",
      "office",
      "party"
    ],
    "stock": 20,
    "sku": "NV-NK-042",
    "badge": "New in",
    "material": "Stainless steel, anti-tarnish polished finish with a crystal accent"
  },
  {
    "id": 42,
    "form": "pendant",
    "look": "subtle",
    "tones": [],
    "feature": {
      "en": "a smooth snake chain",
      "hl": "chikni snake chain",
      "hi": "चिकनी स्नेक चेन"
    },
    "name": "The Liquid Silk Chain",
    "category": "Necklaces",
    "price": 76900,
    "mrp": 109900,
    "image": "nv-snake",
    "gallery": [
      "nv-snake",
      "nv-snake-model",
      "nv-snake-look",
      "nv-snake-close"
    ],
    "label": "THE NEVIQUE EDIT",
    "tagline": "The one you never take off.",
    "description": "A smooth, fluid snake chain with a soft shine. Wear it alone or use it as the base for your layers.",
    "styleWith": "Anything with a neckline, and any pendant you love.",
    "slug": "liquid-silk-chain",
    "finish": "Warm tone",
    "occasions": [
      "daily",
      "office",
      "party"
    ],
    "stock": 20,
    "sku": "NV-NK-043",
    "badge": "New in",
    "material": "Stainless steel, anti-tarnish polished finish"
  },
  {
    "id": 43,
    "form": "drop",
    "look": "statement",
    "tones": ["aqua"],
    "feature": {"en":"a blue enamel orchid over a violet crystal flower","hl":"neela enamel orchid aur neeche violet crystal phool","hi":"नीला इनेमल ऑर्किड और नीचे बैंगनी क्रिस्टल फूल"},
    "name": "The Orchid Prism Drops",
    "category": "Earrings",
    "price": 149900,
    "image": "nv-orchid",
    "gallery": [
      "nv-orchid",
      "nv-orchid-model",
      "nv-orchid-look",
      "nv-orchid-box"
    ],
    "label": "THE NEVIQUE EDIT",
    "tagline": "An orchid that holds the light.",
    "description": "Layered enamel petals in mint, silver-blue and ocean blue, set with two aqua stones. Below them swings a faceted flower crystal that shifts from violet to sea green as you move.",
    "styleWith": "A pastel saree, a navy dress or a plain white kurta.",
    "slug": "orchid-prism-drops",
    "finish": "Warm tone",
    "occasions": [
      "party",
      "festive",
      "wedding"
    ],
    "stock": 20,
    "sku": "NV-ER-044",
    "badge": "New in",
    "material": "Stainless steel, anti-tarnish polished finish with glass crystal and enamel accents"
  },
  {
    "id": 44,
    "form": "drop",
    "look": "balanced",
    "tones": [],
    "feature": {"en":"a hinged hoop with two open ovals and a swinging starfish","hl":"hoop ke neeche do oval aur jhoolti starfish","hi":"हूप के नीचे दो ओवल और झूलती स्टारफ़िश"},
    "name": "The Starfish Drops",
    "category": "Earrings",
    "price": 129900,
    "image": "nv-starfish",
    "gallery": [
      "nv-starfish",
      "nv-starfish-model",
      "nv-starfish-look",
      "nv-starfish-box"
    ],
    "label": "THE NEVIQUE EDIT",
    "tagline": "Keep the seaside with you.",
    "description": "A snug hinged hoop, two softly brushed open ovals and a little starfish at the end. Long, light-catching and always in motion.",
    "styleWith": "Linen dresses, off-shoulder tops and holiday evenings.",
    "slug": "starfish-drops",
    "finish": "Warm tone",
    "occasions": [
      "daily",
      "party"
    ],
    "stock": 20,
    "sku": "NV-ER-045",
    "badge": "New in"
  }
].map(p => ({material: 'Stainless steel, anti-tarnish polished finish', ...p}));
