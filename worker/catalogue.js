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
    "name": "The Petal Bloom Studs",
    "category": "Earrings",
    "price": 129900,
    "image": "nv-petal",
    "gallery": [
      "nv-petal",
      "nv-petal-model",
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
    "name": "The Molten Disc Studs",
    "category": "Earrings",
    "price": 149900,
    "image": "nv-disc",
    "gallery": [
      "nv-disc",
      "nv-disc-model",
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
    "name": "The Twin Dome Studs",
    "category": "Earrings",
    "price": 119900,
    "image": "nv-dome",
    "gallery": [
      "nv-dome",
      "nv-dome-model",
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
    "name": "The Doorknocker Drops",
    "category": "Earrings",
    "price": 159900,
    "image": "nv-knocker",
    "gallery": [
      "nv-knocker",
      "nv-knocker-model",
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
    "name": "The Puffed Heart Studs",
    "category": "Earrings",
    "price": 99900,
    "image": "nv-heart",
    "gallery": [
      "nv-heart",
      "nv-heart-model",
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
    "name": "The Hammered Leaf Studs",
    "category": "Earrings",
    "price": 139900,
    "image": "nv-crumple",
    "gallery": [
      "nv-crumple",
      "nv-crumple-model",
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
    "name": "The Aqua Garden Drops",
    "category": "Earrings",
    "price": 149900,
    "image": "nv-teal-circle",
    "gallery": [
      "nv-teal-circle",
      "nv-teal-circle-model",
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
    "name": "The Emerald Heart Drops",
    "category": "Earrings",
    "price": 139900,
    "image": "nv-green-heart",
    "gallery": [
      "nv-green-heart",
      "nv-green-heart-model",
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
    "name": "The Aqua Petal Drops",
    "category": "Earrings",
    "price": 129900,
    "image": "nv-teal-square",
    "gallery": [
      "nv-teal-square",
      "nv-teal-square-model",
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
    "name": "The Sapphire Heart Drops",
    "category": "Earrings",
    "price": 139900,
    "image": "nv-blue-heart",
    "gallery": [
      "nv-blue-heart",
      "nv-blue-heart-model",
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
    "name": "The Blossom Vine Drops",
    "category": "Earrings",
    "price": 119900,
    "image": "nv-cz-vine",
    "gallery": [
      "nv-cz-vine",
      "nv-cz-vine-model",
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
    "name": "The Teardrop Chandelier",
    "category": "Earrings",
    "price": 129900,
    "image": "nv-chandelier",
    "gallery": [
      "nv-chandelier",
      "nv-chandelier-model",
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
    "name": "The Golden Branch Drops",
    "category": "Earrings",
    "price": 119900,
    "image": "nv-leaf-branch",
    "gallery": [
      "nv-leaf-branch",
      "nv-leaf-branch-model",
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
    "name": "The Ruby Heart Pendant",
    "category": "Necklaces",
    "price": 109900,
    "image": "nv-red-heart",
    "gallery": [
      "nv-red-heart",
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
  }
].map(p => ({material: 'Stainless steel, anti-tarnish gold-tone finish', ...p}));
