// Optional `mrp` (integer paise): the real printed MRP. When it is higher than `price`, the product page shows it struck through with the % off.
// Only set an MRP the piece is genuinely sold at or labelled with — an invented "was" price is misleading under Indian consumer law.
// Optional `mrp` (integer paise): the real printed MRP. When it is higher than `price`, the product page shows it struck through with the % off.
// Only set an MRP the piece is genuinely sold at or labelled with — an invented "was" price is misleading under Indian consumer law.
// Every piece: stainless steel with an anti-tarnish gold-tone finish (not solid gold), hypoallergenic per the owner. Override `material` per piece if one differs.
// TODO(owner): ids 12–27 are NEVIQUE's own photographed pieces; names, prices and materials are placeholders to confirm.
// Ids 0–11 (stock-photo samples) were retired in Dec 2026; seed() deactivates any product row not listed here.
export const catalogue = [
  {
    "id": 12,
    "form": "stud",
    "look": "statement",
    "tones": [],
    "feature": {"en":"a five-petal polished gold bloom","hl":"paanch petals wala polished gold phool","hi":"पाँच पंखुड़ियों वाला चमकदार गोल्ड फूल"},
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
    "description": "Five beautifully curved petals come together in a luminous floral silhouette. The polished golden surface reflects light across each petal, bringing a touch of romance to modern dressing.",
    "styleWith": "A silk saree, floral dress or an elegant evening outfit.",
    "slug": "petal-bloom-studs",
    "finish": "Gold tone",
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
    "feature": {"en":"a rippled gold disc, half polished, half hammered","hl":"aadha polished, aadha hammered gold disc","hi":"आधी चमकदार, आधी हैमर्ड गोल्ड डिस्क"},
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
    "finish": "Gold tone",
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
    "feature": {"en":"two plump polished gold domes","hl":"do chikne gold domes","hi":"दो चिकने गोल्ड डोम"},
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
    "finish": "Gold tone",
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
    "feature": {"en":"a rounded gold tab with a swinging frame","hl":"gol gold tab ke neeche jhoolta frame","hi":"गोल गोल्ड टैब के नीचे झूलता फ्रेम"},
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
    "description": "A sculptural frame suspended from a rounded golden top creates an expressive silhouette with graceful movement. A modern interpretation of vintage statement jewellery.",
    "styleWith": "An off-shoulder dress, sleek bun or evening saree.",
    "slug": "doorknocker-drops",
    "finish": "Gold tone",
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
    "feature": {"en":"a small puffed gold heart","hl":"chhota sa phoola hua gold heart","hi":"छोटा सा फूला हुआ गोल्ड हार्ट"},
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
    "description": "Soft curves and a dimensional heart silhouette meet a radiant golden finish. Playful, romantic and unmistakably charming — a beautiful reminder that love begins with yourself.",
    "styleWith": "A casual dress, soft knits or your favourite date-night outfit.",
    "slug": "puffed-heart-studs",
    "finish": "Gold tone",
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
    "feature": {"en":"a hand-hammered gold rectangle","hl":"hammered texture wala gold rectangle","hi":"हैमर्ड टेक्सचर वाला गोल्ड रेक्टैंगल"},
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
    "finish": "Gold tone",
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
    "feature": {"en":"a gold hoop of aqua crystals and a mint blossom","hl":"aqua crystals aur mint phool wala gold hoop","hi":"एक्वा क्रिस्टल और मिंट फूल वाला गोल्ड हूप"},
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
    "description": "A hammered gold-tone hoop set with faceted aqua crystals, sparkling stones and a soft mint blossom, hung from a round crystal stud.",
    "styleWith": "A white kurta, a linen dress or a pastel saree.",
    "slug": "aqua-garden-drops",
    "finish": "Gold tone",
    "occasions": [
      "party",
      "festive",
      "wedding"
    ],
    "stock": 20,
    "sku": "NV-ER-019",
    "badge": "Signature",
    "material": "Stainless steel, gold-tone finish with glass crystal and enamel accents"
  },
  {
    "id": 19,
    "form": "drop",
    "look": "statement",
    "tones": ["pearl"],
    "feature": {"en":"an open-wire gold flower with a pearl and trailing chains","hl":"pearl wala open-wire gold phool aur latakti chains","hi":"मोती वाला ओपन-वायर गोल्ड फूल और लटकती चेन"},
    "name": "The Filigree Bloom Drops",
    "category": "Earrings",
    "price": 179900,
    "image": "nv-filigree",
    "gallery": [
      "nv-filigree",
      "nv-filigree-box"
    ],
    "label": "THE NEVIQUE EDIT",
    "tagline": "Light as a petal, impossible to miss.",
    "description": "An open-wire gold flower with a pearl centre, trailing two fine chains of smaller blossoms that move as you do.",
    "styleWith": "Hair swept up, a bare neckline and a festive drape.",
    "slug": "filigree-bloom-drops",
    "finish": "Gold tone",
    "occasions": [
      "festive",
      "wedding",
      "party"
    ],
    "stock": 20,
    "sku": "NV-ER-020",
    "badge": "Signature",
    "material": "Stainless steel, anti-tarnish gold-tone finish"
  },
  {
    "id": 20,
    "form": "drop",
    "look": "statement",
    "tones": ["green"],
    "feature": {"en":"a faceted green crystal heart under a gold heart frame","hl":"gold frame ke neeche faceted green crystal heart","hi":"गोल्ड फ्रेम के नीचे हरा क्रिस्टल हार्ट"},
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
    "description": "An open gold heart with a green crystal butterfly, a shell-finish flower and a tiny pearl, finished with a faceted green crystal heart.",
    "styleWith": "Ivory, black or deep green, worn with your hair tucked back.",
    "slug": "emerald-heart-drops",
    "finish": "Gold tone",
    "occasions": [
      "party",
      "festive",
      "wedding"
    ],
    "stock": 20,
    "sku": "NV-ER-021",
    "badge": "New in",
    "material": "Stainless steel, gold-tone finish with glass crystal and enamel accents"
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
    "finish": "Gold tone",
    "occasions": [
      "daily",
      "party",
      "festive"
    ],
    "stock": 20,
    "sku": "NV-ER-022",
    "badge": "New in",
    "material": "Stainless steel, gold-tone finish with glass crystal and enamel accents"
  },
  {
    "id": 22,
    "form": "drop",
    "look": "statement",
    "tones": ["blue"],
    "feature": {"en":"a deep blue crystal heart under a gold heart frame","hl":"gold frame ke neeche gehra neela crystal heart","hi":"गोल्ड फ्रेम के नीचे गहरा नीला क्रिस्टल हार्ट"},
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
    "description": "An open gold heart with a blue crystal butterfly, a shell-finish flower and a pearl, finished with a faceted midnight-blue crystal heart.",
    "styleWith": "Navy, white or silver-grey, for evenings out.",
    "slug": "sapphire-heart-drops",
    "finish": "Gold tone",
    "occasions": [
      "party",
      "festive",
      "wedding"
    ],
    "stock": 20,
    "sku": "NV-ER-023",
    "badge": "New in",
    "material": "Stainless steel, gold-tone finish with glass crystal and enamel accents"
  },
  {
    "id": 23,
    "form": "drop",
    "look": "subtle",
    "tones": ["clear"],
    "feature": {"en":"a slender gold vine with a small sparkling bow","hl":"patli gold bel aur chhota chamakta bow","hi":"पतली गोल्ड बेल और छोटा चमकता बो"},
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
    "description": "A gold flower stud with a sparkling stone bow, a slender vine and a tiny bezel-set stone at the end.",
    "styleWith": "Office shirts, summer dresses and everyday kurtas.",
    "slug": "blossom-vine-drops",
    "finish": "Gold tone",
    "occasions": [
      "daily",
      "office",
      "party"
    ],
    "stock": 20,
    "sku": "NV-ER-024",
    "badge": "New in",
    "material": "Stainless steel, anti-tarnish gold-tone finish"
  },
  {
    "id": 24,
    "form": "drop",
    "look": "statement",
    "tones": ["pearl"],
    "feature": {"en":"two brushed gold flowers with pearl centres","hl":"pearl centre wale do brushed gold phool","hi":"मोती वाले दो ब्रश्ड गोल्ड फूल"},
    "name": "The Pearl Petal Drops",
    "category": "Earrings",
    "price": 169900,
    "image": "nv-matte-flower",
    "gallery": [
      "nv-matte-flower",
      "nv-matte-flower-box"
    ],
    "label": "THE NEVIQUE EDIT",
    "tagline": "The flower that steals the room.",
    "description": "Two soft-brushed gold flowers, each with a pearl centre, one small and one large, for a bold floral statement.",
    "styleWith": "A solid colour outfit and nothing else at the neck.",
    "slug": "pearl-petal-drops",
    "finish": "Gold tone",
    "occasions": [
      "party",
      "festive",
      "wedding"
    ],
    "stock": 20,
    "sku": "NV-ER-025",
    "badge": "Signature",
    "material": "Stainless steel, anti-tarnish gold-tone finish"
  },
  {
    "id": 25,
    "form": "drop",
    "look": "balanced",
    "tones": ["clear"],
    "feature": {"en":"an open gold teardrop with three swinging tassels","hl":"teen jhoolte tassels wala open gold teardrop","hi":"तीन झूलते टैसल वाला गोल्ड टियरड्रॉप"},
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
    "description": "An open teardrop frame with a sparkling stone at its heart and three wavy gold tassels that swing as you move.",
    "styleWith": "Lehengas, sarees and festive suits.",
    "slug": "teardrop-chandelier",
    "finish": "Gold tone",
    "occasions": [
      "festive",
      "wedding",
      "party"
    ],
    "stock": 20,
    "sku": "NV-ER-026",
    "badge": "Signature",
    "material": "Stainless steel, anti-tarnish gold-tone finish"
  },
  {
    "id": 26,
    "form": "drop",
    "look": "balanced",
    "tones": ["clear"],
    "feature": {"en":"a cut-out branch of gold leaves with one sparkling stone","hl":"gold pattiyon ki daali aur ek chamakta stone","hi":"सुनहरी पत्तियों की डाली और एक चमकता स्टोन"},
    "name": "The Golden Branch Drops",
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
    "tagline": "A branch from a golden garden.",
    "description": "A cut-out branch of gold leaves with a small flower and a sparkling pear-cut stone, hung below a round stud and textured beads.",
    "styleWith": "Earthy tones, cotton sarees and weekend dresses.",
    "slug": "golden-branch-drops",
    "finish": "Gold tone",
    "occasions": [
      "daily",
      "party",
      "festive"
    ],
    "stock": 20,
    "sku": "NV-ER-027",
    "badge": "New in",
    "material": "Stainless steel, anti-tarnish gold-tone finish"
  },
  {
    "id": 27,
    "form": "pendant",
    "look": "subtle",
    "tones": ["red"],
    "feature": {"en":"a small ruby-red stone heart on a fine chain","hl":"patli chain pe chhota ruby-red heart","hi":"पतली चेन पर छोटा रूबी-लाल हार्ट"},
    "name": "The Ruby Heart Pendant",
    "category": "Necklaces",
    "price": 109900,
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
    "description": "A faceted ruby-red stone heart on a fine gold-tone chain, with an extender so it sits just where you like it.",
    "styleWith": "Open necklines, everyday tees and date-night dresses.",
    "slug": "ruby-heart-pendant",
    "finish": "Gold tone",
    "occasions": [
      "daily",
      "office",
      "party"
    ],
    "stock": 20,
    "sku": "NV-NK-028",
    "badge": "Signature",
    "material": "Stainless steel, anti-tarnish gold-tone finish"
  },
  {
    "id": 28,
    "form": "pendant",
    "look": "statement",
    "tones": ["pearl", "clear"],
    "feature": {"en":"a mother-of-pearl butterfly over a gold rose, ringed with crystals","hl":"gold gulab ke upar seep jaisi titli, chaaron taraf crystals","hi":"सुनहरे गुलाब के ऊपर सीप जैसी तितली, चारों ओर क्रिस्टल"},
    "name": "The Butterfly Rose Pendant",
    "category": "Necklaces",
    "price": 129900,
    "image": "nv-butterfly-rose",
    "gallery": [
      "nv-butterfly-rose",
      "nv-butterfly-rose-model",
      "nv-butterfly-rose-look",
      "nv-butterfly-rose-full"
    ],
    "label": "THE NEVIQUE EDIT",
    "tagline": "Where the garden comes to rest.",
    "description": "A pearly white butterfly sits at the top of an open gold ring set with four sparkling crystals, with a sculpted gold rose at its base. It hangs from a bold paperclip-link chain with an extender.",
    "styleWith": "Pastel kurtas, summer dresses and a crisp white shirt.",
    "slug": "butterfly-rose-pendant",
    "finish": "Gold tone",
    "occasions": [
      "daily",
      "party",
      "festive"
    ],
    "stock": 20,
    "sku": "NV-NK-029",
    "badge": "New in",
    "material": "Stainless steel, anti-tarnish gold-tone finish"
  },
  {
    "id": 29,
    "form": "pendant",
    "look": "subtle",
    "tones": ["green"],
    "feature": {"en":"a glossy green heart framed in gold on a beaded chain","hl":"gold frame mein chamakta hara heart, beads wali chain","hi":"सुनहरे फ्रेम में चमकता हरा हार्ट, मोतियों वाली चेन"},
    "name": "The Evergreen Heart Pendant",
    "category": "Necklaces",
    "price": 109900,
    "image": "nv-green-pendant",
    "gallery": [
      "nv-green-pendant",
      "nv-green-pendant-model",
      "nv-green-pendant-look",
      "nv-green-pendant-close"
    ],
    "label": "THE NEVIQUE EDIT",
    "tagline": "Keep it close. Keep it green.",
    "description": "A smooth, glossy green heart in a clean gold frame, hung on a fine snake chain dotted with tiny gold beads. Comes with an extender so you can set the length.",
    "styleWith": "White tees, ivory sarees and festive greens.",
    "slug": "evergreen-heart-pendant",
    "finish": "Gold tone",
    "occasions": [
      "daily",
      "office",
      "festive"
    ],
    "stock": 20,
    "sku": "NV-NK-030",
    "badge": "New in",
    "material": "Stainless steel, anti-tarnish gold-tone finish"
  }
].map(p => ({material: 'Stainless steel, anti-tarnish gold-tone finish', ...p}));
